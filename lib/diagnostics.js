/**
 * 开播前体检：不装任何东西，只如实报告「少了什么、去哪补」。
 * 每个检查项带 blocking（是否阻断开播）、field（对应面板表单字段）、
 * fix（引导动作：fill 填写 / install 安装 / launch 拉起）。
 *
 * 软件（OBS / VTube Studio / 直播姬）需要人自己装；Python 依赖给 pip 提示。
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function run(file, args, timeoutMs = 12000) {
  return new Promise((resolve) => {
    execFile(file, args, { timeout: timeoutMs, windowsHide: true }, (error, stdout, stderr) => {
      resolve({ ok: !error, out: String(stdout ?? '').trim(), err: String(stderr ?? '').trim(), error: error ? error.message : null });
    });
  });
}

function check(id, label, ok, detail, hint = '', options = {}) {
  const { optional = false, blocking = false, field = '', fix = '' } = options;
  return {
    id, label, ok: Boolean(ok), detail: String(detail ?? ''), hint: String(hint ?? ''),
    optional, blocking, field, fix,
  };
}

export async function diagnose({ store, danmaku, avatar, stage, config }) {
  const checks = [];

  try {
    fs.accessSync(store.paths.dataDir, fs.constants.W_OK);
    checks.push(check('data', '数据目录', true, store.paths.dataDir, '', { blocking: true }));
  } catch (error) {
    checks.push(check('data', '数据目录', false, String(error?.message ?? error), '把数据目录改到可写目录', { blocking: true }));
  }

  const pythonPath = String(config.pythonPath || '');
  const isCommand = config.ttsBackend === 'command';
  if (!pythonPath) {
    checks.push(check('python', isCommand ? 'Python（播放）' : 'Python / edge-tts', false, '还没选 Python 解释器', isCommand ? '播放脚本需要 Python；先选 python.exe 路径' : '先装 Python，再 pip install edge-tts；缺了也能静音开播', { optional: true, field: 'pythonPath', fix: 'install' }));
  } else if (!fs.existsSync(pythonPath)) {
    checks.push(check('python', isCommand ? 'Python（播放）' : 'Python / edge-tts', false, `找不到 ${pythonPath}`, '检查 Python 路径', { optional: true, field: 'pythonPath', fix: 'fill' }));
  } else if (isCommand) {
    checks.push(check('python', 'Python（播放）', true, pythonPath, '', { optional: true, field: 'pythonPath' }));
  } else {
    const r = await run(pythonPath, ['-c', 'import edge_tts; print(getattr(edge_tts, "__version__", "ok"))']);
    checks.push(check('python', 'Python / edge-tts', r.ok, r.ok ? `edge-tts ${r.out}` : (r.err || r.error || '导入失败'), r.ok ? '' : 'pip install edge-tts', { optional: true, field: 'pythonPath', fix: 'install' }));
  }

  if (config.ttsBackend === 'command') {
    const cmd = String(config.ttsCommand || '').trim();
    const hasPath = cmd.includes('\\') || cmd.includes('/') || /\.[a-z0-9]+$/i.test(cmd);
    if (!cmd) {
      checks.push(check('ttsCmd', '命令行 TTS', false, '还没填 TTS 脚本/命令路径', '在语音卡片选 command 后端并填脚本路径', { optional: true, field: 'ttsCommand', fix: 'fill' }));
    } else if (hasPath && !fs.existsSync(cmd)) {
      checks.push(check('ttsCmd', '命令行 TTS', false, `找不到 ${cmd}`, '检查脚本路径', { optional: true, field: 'ttsCommand', fix: 'fill' }));
    } else {
      checks.push(check('ttsCmd', '命令行 TTS', true, cmd, '', { optional: true, field: 'ttsCommand' }));
    }

    const model = String(config.ttsModel || '').trim();
    const looksLocal = model && !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(model);
    if (!model) {
      checks.push(check('ttsModel', 'TTS 模型', false, '还没填模型目录或仓库 id', '填本地模型目录，或 ModelScope/HF 仓库 id（首次会下载）', { optional: true, field: 'ttsModel', fix: 'fill' }));
    } else if (looksLocal && !fs.existsSync(model)) {
      checks.push(check('ttsModel', 'TTS 模型', false, `找不到模型目录 ${model}`, '检查模型路径，或填仓库 id 让其在线下载', { optional: true, field: 'ttsModel', fix: 'fill' }));
    } else {
      checks.push(check('ttsModel', 'TTS 模型', true, model, '', { optional: true, field: 'ttsModel' }));
    }

    const serverUrl = String(config.ttsServerUrl || '').trim();
    const serverPy = String(config.ttsServerPy || '').trim();
    let serverUp = false;
    if (serverUrl) {
      try {
        const res = await fetch(`${serverUrl.replace(/\/$/, '')}/health`, { signal: AbortSignal.timeout(2000) });
        serverUp = res.ok;
      } catch {
        serverUp = false;
      }
    }
    if (!serverUrl) {
      checks.push(check('ttsServer', 'TTS 常驻服务', false, '还没填服务地址', '一般默认 127.0.0.1:8799', { optional: true, field: 'ttsServerUrl', fix: 'fill' }));
    } else if (serverUp) {
      checks.push(check('ttsServer', 'TTS 常驻服务', true, serverUrl, '', { optional: true, field: 'ttsServerUrl' }));
    } else if (!serverPy) {
      checks.push(check('ttsServer', 'TTS 常驻服务', false, '服务未启动，且未填服务解释器', '填装了 qwen-tts 依赖的 venv python.exe；开播会自动拉起', { optional: true, field: 'ttsServerPy', fix: 'fill' }));
    } else if (!fs.existsSync(serverPy)) {
      checks.push(check('ttsServer', 'TTS 常驻服务', false, `找不到 ${serverPy}`, '检查服务解释器路径', { optional: true, field: 'ttsServerPy', fix: 'fill' }));
    } else {
      checks.push(check('ttsServer', 'TTS 常驻服务', false, '服务未启动（开播时自动拉起）', '首次拉起需加载模型，稍候片刻', { optional: true, field: 'ttsServerPy', fix: 'launch' }));
    }
  }

  const credentialFile = String(config.credentialFile || '');
  if (!credentialFile) {
    checks.push(check('cred', 'B站凭据', false, '还没填登录凭据', '粘贴 B 站 cookie JSON；不填就读不到弹幕，不影响开播', { optional: true, field: 'credentialJson', fix: 'fill' }));
  } else if (!fs.existsSync(credentialFile)) {
    checks.push(check('cred', 'B站凭据', false, `找不到 ${credentialFile}`, '检查凭据文件路径', { optional: true, field: 'credentialJson', fix: 'fill' }));
  } else {
    try {
      const data = JSON.parse(fs.readFileSync(credentialFile, 'utf8'));
      const has = (...keys) => keys.some((key) => data[key] !== undefined && data[key] !== null && String(data[key]) !== '');
      const groups = [
        ['SESSDATA', 'SESSDATA', 'sessdata'],
        ['bili_jct', 'bili_jct'],
        ['buvid3', 'buvid3'],
        ['DedeUserID', 'DedeUserID', 'dedeuserid'],
      ];
      const missing = groups.filter(([, ...keys]) => !has(...keys)).map(([label]) => label);
      checks.push(check('cred', 'B站凭据', missing.length === 0, missing.length ? `缺 ${missing.join(',')}` : '字段齐全', '', { optional: true, field: 'credentialJson', fix: 'fill' }));
    } catch {
      checks.push(check('cred', 'B站凭据', false, 'JSON 解析失败', '重新导出 cookie', { optional: true, field: 'credentialJson', fix: 'fill' }));
    }
  }

  const room = await danmaku.roomInfo();
  if (room?.roomId) {
    checks.push(check('room', '直播间', true, `${room.title || '(无标题)'} · ${room.liveStatus ? '直播中' : '未开播'} · 在线 ${room.online ?? '?'}`, '', { blocking: true, field: 'roomId', fix: 'fill' }));
  } else {
    checks.push(check('room', '直播间', false, '房号没填或接口不可达', '填你的 B 站直播间号；检查网络', { blocking: true, field: 'roomId', fix: 'fill' }));
  }

  const skin = await avatar.status();
  checks.push(check('vts', 'VTube Studio', skin.up, skin.up ? `${config.vtsPort || 8001} 端口可用` : '还没开', '面板点「拉起皮套」会自动启动', { optional: true, field: 'vtsPath', fix: 'launch' }));

  const vtubeDir = String(config.vtubeDir || '');
  if (!vtubeDir) {
    checks.push(check('bridge', 'VTS 嘴型驱动', false, '还没填嘴型驱动目录', '可选：有驱动目录皮套才会动嘴', { optional: true, field: 'vtubeDir', fix: 'fill' }));
  } else {
    const missing = ['vts_speak.py', 'vts_client.py'].filter((file) => !fs.existsSync(path.join(vtubeDir, file)));
    checks.push(check('bridge', 'VTS 嘴型驱动', missing.length === 0, missing.length ? `缺 ${missing.join(',')}` : '就绪', '', { optional: true, field: 'vtubeDir', fix: 'fill' }));
  }

  const apps = await stage.appStatus();
  checks.push(check('obs', 'OBS', apps.obs.running || (apps.obs.configured && apps.obs.exists),
    apps.obs.running ? '运行中' : apps.obs.configured ? (apps.obs.exists ? '没运行（架设备时会拉起）' : '路径不存在') : '没填 OBS 路径',
    '可选；填 obs64.exe 路径', { optional: true, field: 'obsPath', fix: 'fill' }));
  checks.push(check('livehime', '直播姬', apps.livehime.running || (apps.livehime.configured && apps.livehime.exists),
    apps.livehime.running ? '运行中' : apps.livehime.configured ? (apps.livehime.exists ? '没运行（需要管理员权限，请手动打开）' : '路径不存在') : '没填直播姬路径',
    '可选；填 livehime.exe 路径（需手动启动，插件不自动拉起）', { optional: true, field: 'livehimePath', fix: 'fill' }));

  if (config.petBridgeEnabled) {
    const petId = String(config.petId || 'main').trim() || 'main';
    const configured = String(config.petBridgeUrl || '').trim().replace(/\/+$/, '');
    const base = configured || 'http://127.0.0.1';
    let petOk = false;
    let detail = `目标桌宠 ${petId}`;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2000);
      const res = await fetch(`${base}/dsh-pet-7340/config`, { signal: ctrl.signal });
      clearTimeout(timer);
      petOk = res.ok;
      detail += res.ok ? '，桥接可达' : `，dsh-pet 返回 ${res.status}（未激活或不可达）`;
    } catch (error) {
      detail += `，不可达：${error instanceof Error ? error.message : String(error)}`;
    }
    checks.push(check('pet', 'dsh-pet 桥接', petOk, detail,
      petOk ? '' : '确认 dsh-pet 已在插件管理器启用；地址留空走同源，必要时填完整 origin',
      { optional: true, field: 'petBridgeUrl', fix: 'fill' }));
  }

  const ok = checks.filter((item) => item.ok).length;
  const failed = checks.filter((item) => !item.ok && item.blocking).length;
  const warned = checks.filter((item) => !item.ok && item.optional).length;
  return { checks, summary: { total: checks.length, ok, failed, warned, blockingFailed: failed } };
}
