/**
 * 面板可写配置层。
 *
 * 出厂默认来自 cordis.patch.yml（patchConfig）；用户在面板里改的值落到
 * <dataDir>/config.json，运行时合并覆盖。全程不需要手改配置文件。
 *
 * 凭据（B 站登录态）两种录入：
 *   - credentialFile：指向已有 cookie JSON 文件；
 *   - credentialJson：面板粘贴的 cookie JSON 文本，后端落盘成
 *     <dataDir>/credential.json，并把 credentialFile 指向它。
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const CONFIG_DEFAULTS = {
  roomId: 0,
  roomName: '',
  credentialFile: '',
  pythonPath: '',
  vtubeDir: '',
  vtsPort: 8001,
  vtsSteamApp: '1325860',
  obsPath: '',
  livehimePath: '',
  vtsPath: '',
  stageWaitSec: 90,
  openRoomPage: true,
  voice: 'zh-CN-XiaoyiNeural',
  rate: '+8%',
  pitch: '+4Hz',
  listenWaitSec: 45,
  persona: '',
  // TTS 后端：edge（默认，零配置）/ command（外部命令行脚本，如 qwen3-tts）
  ttsBackend: 'edge',
  ttsCommand: '',
  ttsArgs: '',
  ttsStdin: false,
  ttsOutFormat: 'auto',
  // qwen3-tts 专用：模型目录/仓库 id、语言、风格指令（instruct）
  ttsModel: '',
  ttsLanguage: 'Chinese',
  ttsInstruct: '',
  // qwen3-tts 常驻服务：地址 + 拉起服务用的 python 解释器（venv）
  ttsServerUrl: 'http://127.0.0.1:8799',
  ttsServerPy: '',
  // dsh-pet 形象桥接：把开播/弹幕/播报事件转发给本机桌宠
  petBridgeEnabled: false,
  // 桌宠目标 id（dsh-pet 配置里的 pets[].id，默认主宠物 main）；空 = main
  petId: 'main',
  // 宿主 webServer 根 origin；留空 = 同源（前端回传当前页面 origin，端口跟随宿主）
  petBridgeUrl: '',
  // 弹幕加固：过滤本人发言、短时去重、同一用户被叫醒的最小间隔
  filterSelf: true,
  dedupeSeconds: 8,
  replyGapSec: 6,
};

const STRING_FIELDS = [
  'roomName', 'credentialFile', 'pythonPath', 'vtubeDir', 'obsPath',
  'livehimePath', 'vtsPath', 'voice', 'rate', 'pitch', 'persona', 'vtsSteamApp',
  'ttsBackend', 'ttsCommand', 'ttsArgs', 'ttsOutFormat', 'petBridgeUrl', 'petId',
  'ttsModel', 'ttsLanguage', 'ttsInstruct',
  'ttsServerUrl', 'ttsServerPy',
];
const NUMBER_FIELDS = ['roomId', 'vtsPort', 'stageWaitSec', 'listenWaitSec', 'dedupeSeconds', 'replyGapSec'];
const BOOL_FIELDS = ['openRoomPage', 'ttsStdin', 'petBridgeEnabled', 'filterSelf'];

// 面板可编辑的字段白名单；其余字段（dataDir 等）不允许从面板写入。
export const EDITABLE_FIELDS = [...STRING_FIELDS, ...NUMBER_FIELDS, ...BOOL_FIELDS];

function defaultDataDir() {
  return path.join(os.homedir(), '.dsh', 'whale-live');
}

function readJsonSafe(file, fallback) {
  try {
    const raw = fs.readFileSync(file, 'utf8').trim();
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function atomicWriteJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, file);
}

function normalizeField(key, value) {
  if (STRING_FIELDS.includes(key)) return String(value ?? '').trim();
  if (BOOL_FIELDS.includes(key)) return value === true;
  if (NUMBER_FIELDS.includes(key)) {
    const num = Number(value);
    return Number.isFinite(num) ? num : CONFIG_DEFAULTS[key];
  }
  return undefined;
}

export function createConfigStore(patchConfig = {}) {
  const dataDir = path.resolve(patchConfig.dataDir || defaultDataDir());
  const filePath = path.join(dataDir, 'config.json');
  const credentialPath = path.join(dataDir, 'credential.json');

  function readOverrides() {
    const raw = readJsonSafe(filePath, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  }

  // 出厂默认 ← patch.yml 传入 ← 用户覆盖（config.json）
  const settings = { ...CONFIG_DEFAULTS, ...patchConfig, ...readOverrides() };
  if (!Number(settings.roomId)) settings.roomId = 0;

  /** 校验并归一一段面板提交的配置。返回 { values, errors }。 */
  function normalize(partial = {}) {
    const values = {};
    const errors = [];
    for (const [key, raw] of Object.entries(partial)) {
      if (key === 'credentialJson') continue; // 单独处理
      if (!EDITABLE_FIELDS.includes(key)) continue;
      const normalized = normalizeField(key, raw);
      if (normalized === undefined) continue;
      values[key] = normalized;
    }
    if (partial.roomId !== undefined) {
      const id = Number(partial.roomId);
      if (partial.roomId !== '' && (!Number.isFinite(id) || id <= 0)) {
        errors.push('房号要是正整数（B 站直播间号）');
      }
    }
    return { values, errors };
  }

  /**
   * 保存面板提交的配置。
   * @param {object} partial 面板表单值（含可选 credentialJson）
   * @returns {{ settings: object, errors: string[], saved: boolean }}
   */
  function save(partial = {}) {
    const { values, errors } = normalize(partial);

    // 凭据文本录入：落盘成文件，再把 credentialFile 指过去。
    if (Object.prototype.hasOwnProperty.call(partial, 'credentialJson')) {
      const text = String(partial.credentialJson ?? '').trim();
      if (text) {
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch {
          errors.push('凭据不是合法 JSON');
          parsed = null;
        }
        if (parsed && typeof parsed === 'object') {
          atomicWriteJson(credentialPath, parsed);
          values.credentialFile = credentialPath;
        }
      } else if (settings.credentialFile === credentialPath) {
        // 主动清空粘贴的凭据
        values.credentialFile = '';
        try { fs.rmSync(credentialPath, { force: true }); } catch { /* 忽略 */ }
      }
    }

    if (errors.length) return { settings: toPublic(), errors, saved: false };

    Object.assign(settings, values);
    if (!Number(settings.roomId)) settings.roomId = 0;

    // 只持久化用户改过的可编辑字段；出厂默认不写回。
    const overrides = {};
    for (const key of EDITABLE_FIELDS) {
      if (JSON.stringify(settings[key]) !== JSON.stringify(CONFIG_DEFAULTS[key])) {
        overrides[key] = settings[key];
      }
    }
    try {
      atomicWriteJson(filePath, overrides);
    } catch (error) {
      errors.push(`写配置失败：${error instanceof Error ? error.message : String(error)}`);
      return { settings: toPublic(), errors, saved: false };
    }
    return { settings: toPublic(), errors, saved: true };
  }

  /** 对外暴露的配置（不回显凭据文本本身，只给路径与是否存在）。 */
  function toPublic() {
    return {
      roomId: settings.roomId,
      roomName: settings.roomName,
      credentialFile: settings.credentialFile,
      hasCredentialFile: Boolean(settings.credentialFile) && fs.existsSync(settings.credentialFile),
      pythonPath: settings.pythonPath,
      vtubeDir: settings.vtubeDir,
      vtsPort: settings.vtsPort,
      vtsSteamApp: settings.vtsSteamApp,
      obsPath: settings.obsPath,
      livehimePath: settings.livehimePath,
      vtsPath: settings.vtsPath,
      stageWaitSec: settings.stageWaitSec,
      openRoomPage: settings.openRoomPage,
      voice: settings.voice,
      rate: settings.rate,
      pitch: settings.pitch,
      listenWaitSec: settings.listenWaitSec,
      persona: settings.persona,
      ttsBackend: settings.ttsBackend,
      ttsCommand: settings.ttsCommand,
      ttsArgs: settings.ttsArgs,
      ttsStdin: settings.ttsStdin,
      ttsOutFormat: settings.ttsOutFormat,
      ttsModel: settings.ttsModel,
      ttsLanguage: settings.ttsLanguage,
      ttsInstruct: settings.ttsInstruct,
      ttsServerUrl: settings.ttsServerUrl,
      ttsServerPy: settings.ttsServerPy,
      petBridgeEnabled: settings.petBridgeEnabled,
      petBridgeUrl: settings.petBridgeUrl,
      petId: settings.petId,
      filterSelf: settings.filterSelf,
      dedupeSeconds: settings.dedupeSeconds,
      replyGapSec: settings.replyGapSec,
      dataDir,
      configFile: filePath,
    };
  }

  /**
   * 扫码登录成功后落盘凭据：把解析好的 cookie 对象写入 credential.json，
   * 并把 credentialFile 指向它。凭据只存本机磁盘，不回显明文。
   */
  function saveCredential(parsed = {}) {
    const clean = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value !== undefined && value !== null && String(value) !== '') clean[key] = String(value);
    }
    if (!clean.SESSDATA && !clean.sessdata) {
      return { settings: toPublic(), errors: ['登录成功但缺少 SESSDATA'], saved: false };
    }
    try {
      atomicWriteJson(credentialPath, clean);
    } catch (error) {
      return { settings: toPublic(), errors: [`写凭据失败：${error instanceof Error ? error.message : String(error)}`], saved: false };
    }
    settings.credentialFile = credentialPath;
    // 凭据路径随配置持久化
    const overrides = {};
    for (const key of EDITABLE_FIELDS) {
      if (JSON.stringify(settings[key]) !== JSON.stringify(CONFIG_DEFAULTS[key])) overrides[key] = settings[key];
    }
    overrides.credentialFile = credentialPath;
    try {
      atomicWriteJson(filePath, overrides);
    } catch (error) {
      return { settings: toPublic(), errors: [`写配置失败：${error instanceof Error ? error.message : String(error)}`], saved: false };
    }
    return { settings: toPublic(), errors: [], saved: true };
  }

  /** 主动清空已保存的凭据（扫码登录退出/重登前可调用）。 */
  function clearCredential() {
    if (settings.credentialFile === credentialPath) {
      settings.credentialFile = '';
      try { fs.rmSync(credentialPath, { force: true }); } catch { /* 忽略 */ }
    }
    const overrides = {};
    for (const key of EDITABLE_FIELDS) {
      if (JSON.stringify(settings[key]) !== JSON.stringify(CONFIG_DEFAULTS[key])) overrides[key] = settings[key];
    }
    try { atomicWriteJson(filePath, overrides); } catch { /* 忽略 */ }
  }

  return { settings, dataDir, filePath, save, saveCredential, clearCredential, toPublic, credentialPath };
}
