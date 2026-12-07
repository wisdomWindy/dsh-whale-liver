/**
 * 说话：合成 + 播放。
 *
 * 后端两种：
 *   - edge（默认）：spawn runtime/say.py，edge-tts 合成 + MCI 播放一体；
 *   - command：外部命令行脚本（如 qwen3-tts）先合成音频文件，再由 say.py
 *     的 --play-only 模式复用播放与嘴型。
 *
 * 皮套开着的话播放阶段顺便推嘴型（say.py 自己连 VTS；连不上就只出声）。
 * 一个时刻只允许一句在响；interrupt 就先掐断旧的再念新的。
 * 掐断靠杀进程 + 写 stop 文件；进程没了，MCI 设备跟着关，嘴上再归零一次。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SAY_SCRIPT = path.join(HERE, '..', 'runtime', 'say.py');
const RESET_SCRIPT = path.join(HERE, '..', 'runtime', 'vts_reset.py');
const QWEN3_SCRIPT = path.join(HERE, '..', 'runtime', 'qwen3_tts_cli.py');
const SERVER_SCRIPT = path.join(HERE, '..', 'runtime', 'qwen3_tts_server.py');
const MAX_TEXT = 300;

/** 把参数模板拆成 argv；支持双引号包裹的含空格片段。 */
function splitArgs(template) {
  const parts = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match;
  while ((match = re.exec(template)) !== null) {
    parts.push(match[1] ?? match[2] ?? match[3]);
  }
  return parts;
}

/** 模板占位替换：{text} {voice} {out} {rate} {pitch} {model} {language} {instruct}。 */
function fillTemplate(template, vars) {
  return String(template ?? '').replace(/\{(text|voice|out|rate|pitch|model|language|instruct)\}/g, (_m, key) => (
    vars[key] === undefined ? `{${key}}` : String(vars[key])
  ));
}

export function createVoice(config = {}, store = null, logger = null, avatar = null) {
  const audioDir = path.join(store?.paths?.dataDir ?? process.cwd(), '音频');
  const tmpDir = path.join(store?.paths?.dataDir ?? process.cwd(), 'tmp');
  const stopFile = path.join(tmpDir, 'stop.flag');

  /** 实际用于 spawn 的 Python：配置优先，其次启动时探测到的系统 Python / 内置 .venv。 */
  const resolvePy = () => String(config.pythonPath || config.__pythonResolved?.path || '');

  let current = null;
  let serverChild = null;

  /** 探测常驻 TTS 服务是否健康。 */
  async function healthOk(url) {
    try {
      const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(2000) });
      return res.ok;
    } catch {
      return false;
    }
  }

  /** 轮询等待常驻服务就绪。 */
  function waitReady(url, timeoutMs = 120_000) {
    const deadline = Date.now() + timeoutMs;
    return new Promise((resolve) => {
      const tick = async () => {
        if (await healthOk(url)) return resolve({ ok: true, started: true });
        if (Date.now() > deadline) return resolve({ ok: false, error: '等待 TTS 常驻服务就绪超时' });
        setTimeout(tick, 1000);
      };
      tick();
    });
  }

  /** 确保常驻 TTS 服务在跑；不在跑就用 ttsServerPy 拉起。 */
  async function ensureServer() {
    const url = String(config.ttsServerUrl || '').trim().replace(/\/$/, '');
    if (!url) return { ok: false, error: '未配置 TTS 服务地址' };
    if (await healthOk(url)) return { ok: true, reused: true };

    const py = String(config.ttsServerPy || '').trim();
    if (!py) return { ok: false, error: '常驻服务未启动，且未填服务解释器（ttsServerPy）' };
    if (serverChild && !serverChild.killed) return waitReady(url);

    let u;
    try {
      u = new URL(url);
    } catch {
      return { ok: false, error: 'TTS 服务地址非法' };
    }

    const args = [
      SERVER_SCRIPT,
      '--model', config.ttsModel || '',
      '--host', u.hostname,
      '--port', u.port || '8799',
      '--device', 'cuda:0',
    ];
    let child;
    try {
      child = spawn(py, args, {
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
      });
    } catch (error) {
      return { ok: false, error: `拉起 TTS 服务失败：${error.message}` };
    }
    serverChild = child;
    child.on('error', (error) => logger?.warn?.(`whale-live: TTS 服务错误：${error?.message ?? error}`));
    child.on('close', () => { serverChild = null; });
    return waitReady(url);
  }

  /** 调常驻服务合成，返回落盘后的音频路径。 */
  async function synthViaServer(text, voiceName, outPath) {
    const url = String(config.ttsServerUrl || '').trim().replace(/\/$/, '');
    const body = {
      text,
      speaker: voiceName || config.voice || 'Vivian',
      language: config.ttsLanguage || 'Chinese',
      instruct: config.ttsInstruct || '',
    };
    let res;
    try {
      res = await fetch(`${url}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(180_000),
      });
    } catch (error) {
      return { ok: false, error: `调用 TTS 服务失败：${error.message}` };
    }
    let json;
    try {
      json = await res.json();
    } catch {
      return { ok: false, error: 'TTS 服务返回非 JSON' };
    }
    if (!json.ok) return { ok: false, error: json.error || 'TTS 服务合成失败' };
    try {
      fs.writeFileSync(outPath, Buffer.from(json.wav_b64, 'base64'));
    } catch (error) {
      return { ok: false, error: `写音频文件失败：${error.message}` };
    }
    return { ok: true, path: outPath };
  }

  function cleanup() {
    try {
      fs.rmSync(stopFile, { force: true });
    } catch {
      /* 清不掉就算 */
    }
  }

  function resetMouth() {
    const vtubeDir = config.vtubeDir ?? '';
    const pythonPath = resolvePy();
    if (!vtubeDir || !pythonPath || !fs.existsSync(RESET_SCRIPT)) return;
    try {
      const child = spawn(pythonPath, [RESET_SCRIPT, '--vts-dir', vtubeDir], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
      });
      // spawn 失败是异步 'error' 事件，try/catch 抓不到；不接住会打死宿主。
      child.on('error', (error) => {
        logger?.warn?.(`whale-live: 复位口型失败：${error?.message ?? error}`);
      });
      child.unref();
    } catch {
      /* 皮套没开就算了 */
    }
  }

  function stop() {
    if (!current) return false;
    try {
      fs.mkdirSync(tmpDir, { recursive: true });
      fs.writeFileSync(stopFile, '1', 'utf8');
    } catch {
      /* 写不进 stop 文件就只杀进程 */
    }
    try {
      current.child.kill();
    } catch {
      /* 已经退出 */
    }
    current = null;
    resetMouth();
    return true;
  }

  /** 等一个子进程退出并收集 stdout/stderr。 */
  function runChild(child, label, timeoutMs) {
    let stdout = '';
    let stderr = '';
    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk) => {
      stdout += chunk;
      if (stdout.length > 64_000) stdout = stdout.slice(-64_000);
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
      if (stderr.length > 16_000) stderr = stderr.slice(-16_000);
    });
    const killer = setTimeout(() => {
      logger?.warn?.(`whale-live: ${label}超时，掐断`);
      try { child.kill(); } catch { /* 已退出 */ }
    }, timeoutMs);
    return new Promise((resolve) => {
      child.on('error', (error) => {
        clearTimeout(killer);
        resolve({ ok: false, error: `启动 ${label} 失败：${error.message}`, stdout, stderr });
      });
      child.on('close', (code) => {
        clearTimeout(killer);
        resolve({ ok: code === 0, code, stdout, stderr });
      });
    });
  }

  /** 命令行后端：调外部脚本合成音频，返回产物路径。 */
  function synthViaCommand(text, voiceName, outPath) {
    // 命令留空时回退到已探测的 Python；合成脚本固定用插件内置的 qwen3_tts_cli.py。
    const command = String(config.ttsCommand || '').trim() || resolvePy();
    if (!command) return Promise.resolve({ ok: false, error: '命令行 TTS 未配置解释器，且未探测到可用 Python' });

    const hasPath = command.includes('\\') || command.includes('/') || /\.[a-z0-9]+$/i.test(command);
    if (hasPath && !fs.existsSync(command)) {
      return Promise.resolve({ ok: false, error: `找不到 TTS 命令：${command}` });
    }

    const vars = {
      voice: voiceName || config.voice || '',
      out: outPath,
      rate: config.rate || '',
      pitch: config.pitch || '',
      model: config.ttsModel || '',
      language: config.ttsLanguage || 'Chinese',
      instruct: config.ttsInstruct || '',
    };
    const template = String(config.ttsArgs || '').trim() || `"${QWEN3_SCRIPT}" --model {model} --speaker {voice} --language {language} --out {out} --text {text}`;
    let args = splitArgs(fillTemplate(template, vars));
    // 清理空值选项：取值类标志后面跟空串时，把标志和空值一起去掉。
    const VALUE_FLAGS = new Set(['--model', '--speaker', '--voice', '--language', '--instruct', '--rate', '--pitch']);
    const cleaned = [];
    for (let i = 0; i < args.length; i += 1) {
      if (VALUE_FLAGS.has(args[i]) && (args[i + 1] === '' || args[i + 1] === undefined)) {
        i += 1; // 跳过空值
        continue;
      }
      if (args[i] !== '') cleaned.push(args[i]);
    }
    args = cleaned;
    if (config.ttsStdin) {
      // 文本走 stdin；参数里不允许出现 {text} 占位或真实文本。
      args = args.filter((arg) => arg !== '{text}');
    } else {
      args = args.map((arg) => arg === '{text}' ? text : arg);
    }

    const env = { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };
    let child;
    try {
      child = spawn(command, args, { cwd: audioDir, windowsHide: true, env });
    } catch (error) {
      return Promise.resolve({ ok: false, error: `启动 TTS 命令失败：${error.message}` });
    }
    if (config.ttsStdin) {
      child.stdin?.setEncoding('utf8');
      child.stdin?.on('error', () => {});
      try { child.stdin?.write(text); child.stdin?.end(); } catch { /* 管道已关 */ }
    }

    return runChild(child, 'TTS 合成', Math.min(180_000, 30_000 + text.length * 500)).then((result) => {
      if (!result.ok) {
        return { ok: false, error: result.error || result.stderr.trim().slice(-400) || `TTS 进程退出（code=${result.code}）` };
      }
      if (!fs.existsSync(outPath) || fs.statSync(outPath).size <= 0) {
        // 模板没给 {out} 时，在音频目录里找最新的同类产物兜底。
        const fallback = latestAudio(audioDir, extOf(config.ttsOutFormat));
        if (fallback) return { ok: true, path: fallback };
        return { ok: false, error: '外部 TTS 没产出音频文件（检查参数模板里的 {out} 路径）', stdout: result.stdout, stderr: result.stderr };
      }
      return { ok: true, path: outPath };
    });
  }

  function extOf(format) {
    const f = String(format || 'auto').toLowerCase();
    if (f === 'wav') return '.wav';
    if (f === 'mp3') return '.mp3';
    return '';
  }

  function latestAudio(dir, ext) {
    try {
      const entries = fs.readdirSync(dir)
        .filter((name) => (!ext || name.toLowerCase().endsWith(ext)))
        .map((name) => ({ name, mtime: fs.statSync(path.join(dir, name)).mtimeMs }))
        .sort((a, b) => b.mtime - a.mtime);
      return entries[0] ? path.join(dir, entries[0].name) : '';
    } catch {
      return '';
    }
  }

  /** 播放已合成的音频（复用 say.py 的 MCI 播放 + VTS 嘴型）。 */
  function spawnPlayback(audioPath, text, startedAt, useVts) {
    const args = [
      SAY_SCRIPT,
      '--play-only', audioPath,
      '--voice', config.voice || 'zh-CN-XiaoyiNeural',
      '--out-dir', audioDir,
      '--stop-file', stopFile,
      '--max-sec', String(config.maxSec || 60),
    ];
    if (useVts) args.push('--vts-dir', config.vtubeDir);

    const playbackPy = resolvePy();
    if (!playbackPy) {
      return Promise.resolve({ ok: false, error: '找不到可用的 Python 解释器（未配置且系统/内置 .venv 均未探测到）' });
    }

    let child;
    try {
      child = spawn(playbackPy, args, {
        cwd: audioDir,
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
      });
    } catch (error) {
      return Promise.resolve({ ok: false, error: `启动播放失败：${error.message}` });
    }
    const entry = { child, text, startedAt: startedAt, vts: useVts };
    current = entry;

    let stdout = '';
    let stderr = '';
    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk) => {
      stdout += chunk;
      if (stdout.length > 64_000) stdout = stdout.slice(-64_000);
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
      if (stderr.length > 16_000) stderr = stderr.slice(-16_000);
    });

    return new Promise((resolve) => {
      const killer = setTimeout(() => {
        logger?.warn?.('whale-live: 说话超时，掐断');
        try { child.kill(); } catch { /* 已退出 */ }
      }, Math.min(120_000, 20_000 + text.length * 500));

      child.on('error', (error) => {
        clearTimeout(killer);
        if (current === entry) current = null;
        resolve({ ok: false, error: `启动播放失败：${error.message}` });
      });
      child.on('close', (code) => {
        clearTimeout(killer);
        if (current === entry) current = null;
        cleanup();
        let payload = null;
        for (const line of stdout.split(/\r?\n/).reverse()) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('{')) continue;
          try {
            payload = JSON.parse(trimmed);
            break;
          } catch {
            /* 继续往前找 */
          }
        }
        if (payload?.ok) {
          resolve({
            ok: true,
            path: payload.path,
            ms: payload.ms ?? Date.now() - startedAt,
            interrupted: payload.interrupted === true,
            avatar: payload.avatar === true,
            vtsError: payload.avatar === true ? '' : stderr.trim().slice(-240),
            text,
          });
          return;
        }
        resolve({
          ok: false,
          error: payload?.error || stderr.trim().slice(-400) || `播放进程退出（code=${code}）`,
          text,
        });
      });
    });
  }

  async function say(rawText, options = {}) {
    const text = String(rawText ?? '').replace(/\s+/g, ' ').trim();
    if (!text) return { ok: false, error: '没有要念的字' };
    if (text.length > MAX_TEXT) {
      return { ok: false, error: `这句太长（${text.length} 字，上限 ${MAX_TEXT}）` };
    }
    if (options.interrupt !== false) stop();
    if (current) {
      return { ok: false, busy: true, error: '上一句还在说（要打断请带 interrupt）' };
    }

    cleanup();
    fs.mkdirSync(audioDir, { recursive: true });
    fs.mkdirSync(tmpDir, { recursive: true });

    const started = Date.now();
    const useVts = Boolean(config.vtubeDir) && fs.existsSync(path.join(config.vtubeDir, 'vts_speak.py'));

    // 命令行后端：优先常驻服务（模型只加载一次），不可用再回退命令行脚本。
    if (config.ttsBackend === 'command') {
      const ext = extOf(config.ttsOutFormat) || '.wav';
      const stamp = `${new Date().toISOString().replace(/[-:T.Z]/g, '')}`;
      const outPath = path.join(audioDir, `say-${stamp}-${process.pid}${ext}`);

      const server = await ensureServer();
      if (server.ok) {
        const synth = await synthViaServer(text, config.voice, outPath);
        if (synth.ok) return spawnPlayback(synth.path, text, started, useVts);
        logger?.warn?.(`whale-live: 常驻 TTS 失败，回退命令行：${synth.error}`);
      } else {
        logger?.warn?.(`whale-live: TTS 常驻服务不可用：${server.error}`);
      }

      const synth = await synthViaCommand(text, config.voice, outPath);
      if (!synth.ok) return { ok: false, error: synth.error };
      return spawnPlayback(synth.path, text, started, useVts);
    }

    // 默认 edge / 火山：say.py 合成 + 播放一体（原链路）。
    const pythonPath = resolvePy();
    if (!pythonPath || !fs.existsSync(pythonPath)) {
      return { ok: false, error: '找不到可用的 Python 解释器（未配置且系统/内置 .venv 均未探测到）' };
    }

    const args = [
      SAY_SCRIPT,
      '--text', text,
      '--voice', config.voice || 'zh-CN-XiaoyiNeural',
      '--rate', config.rate || '+0%',
      '--pitch', config.pitch || '+0Hz',
      '--out-dir', audioDir,
      '--stop-file', stopFile,
      '--max-sec', String(config.maxSec || 60),
    ];
    if (useVts) args.push('--vts-dir', config.vtubeDir);

    const child = spawn(pythonPath, args, {
      cwd: audioDir,
      windowsHide: true,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
    });
    const entry = { child, text, startedAt: started, vts: useVts };
    current = entry;

    let stdout = '';
    let stderr = '';
    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk) => {
      stdout += chunk;
      if (stdout.length > 64_000) stdout = stdout.slice(-64_000);
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
      if (stderr.length > 16_000) stderr = stderr.slice(-16_000);
    });

    const killer = setTimeout(() => {
      logger?.warn?.('whale-live: 说话超时，掐断');
      try { child.kill(); } catch { /* 已退出 */ }
    }, Math.min(120_000, 20_000 + text.length * 500));

    return new Promise((resolve) => {
      child.on('error', (error) => {
        clearTimeout(killer);
        if (current === entry) current = null;
        resolve({ ok: false, error: `启动 python 失败：${error.message}` });
      });
      child.on('close', (code) => {
        clearTimeout(killer);
        if (current === entry) current = null;
        cleanup();
        let payload = null;
        for (const line of stdout.split(/\r?\n/).reverse()) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('{')) continue;
          try {
            payload = JSON.parse(trimmed);
            break;
          } catch {
            /* 继续往前找 */
          }
        }
        if (payload?.ok) {
          resolve({
            ok: true,
            path: payload.path,
            ms: payload.ms ?? Date.now() - started,
            interrupted: payload.interrupted === true,
            avatar: payload.avatar === true,
            vtsError: payload.avatar === true ? '' : stderr.trim().slice(-240),
            text,
          });
          return;
        }
        resolve({
          ok: false,
          error: payload?.error || stderr.trim().slice(-400) || `播放进程退出（code=${code}）`,
          text,
        });
      });
    });
  }

  function killServer() {
    if (serverChild) {
      try { serverChild.kill(); } catch { /* 已退出 */ }
      serverChild = null;
    }
  }

  return {
    say,
    stop,
    dispose: () => { stop(); killServer(); },
    status: () => ({ speaking: Boolean(current), text: current?.text ?? null, since: current?.startedAt ?? null, avatar: current?.vts ?? false, server: Boolean(serverChild) }),
  };
}
