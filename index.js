/**
 * dsh-whale-liver — 直播台（Host 半）。
 *
 * 它只做四件事：
 *   1. 管两本人设文件（意识卡、观察日记）和每场的记录；
 *   2. 听 B 站弹幕（只读）；
 *   3. 用 edge-tts 把话念出来；
 *   4. 给左侧栏面板开一个同源 JSON API，并给你两个工具。
 *
 * 配置优先用面板填写并落到 <dataDir>/config.json，不再要求手改 yml。
 * 直播那个“她”的记忆全在这里，cortex 一个字都不碰。
 */
import { createConfigStore } from './lib/config.js';
import { createStore } from './lib/store.js';
import { createDanmaku } from './lib/bili.js';
import { createVoice } from './lib/voice.js';
import { createAvatar } from './lib/avatar.js';
import { createVts } from './lib/vts.js';
import { createStage } from './lib/stage.js';
import { diagnose } from './lib/diagnostics.js';
import { createTools } from './lib/tools.js';
import { createPetBridge } from './lib/petBridge.js';
import { createBiliLogin } from './lib/biliLogin.js';
import { registerHttp } from './lib/http.js';
import { resolvePython } from './lib/pythonResolve.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url));

export const name = 'whale-live';
export const inject = ['tools'];

export function apply(ctx, config = {}) {
  const configStore = createConfigStore(config);
  const settings = configStore.settings;

  // 探测可用 Python：配置 > 系统 Python > 插件内 .venv。探测在后台完成，
  // 不阻塞插件激活；结果回填到共享对象，运行时兜底与体检/前端读取最新值。
  const pythonResolved = { path: String(settings.pythonPath || ''), source: settings.pythonPath ? 'config' : 'none', version: '' };
  settings.__pythonResolved = pythonResolved;
  resolvePython(settings, PLUGIN_DIR)
    .then((resolved) => {
      pythonResolved.path = resolved.path;
      pythonResolved.source = resolved.source;
      pythonResolved.version = resolved.version;
      if (!String(settings.pythonPath || '').trim() && resolved.path) {
        try { configStore.save({ pythonPath: resolved.path }); } catch { /* 回填失败不阻断 */ }
      }
    })
    .catch(() => { /* 探测失败保持 none */ });

  const store = createStore(settings);
  store.ensure();
  const danmaku = createDanmaku(settings, ctx.logger);
  const avatar = createAvatar(settings, ctx.logger);
  const vts = createVts(settings, ctx.logger);
  const stage = createStage(settings, avatar, ctx.logger);
  const voice = createVoice(settings, store, ctx.logger, avatar);
  const petBridge = createPetBridge(settings, ctx.logger);
  const biliLogin = createBiliLogin(ctx.logger);
  const watchApi = {};

  /** 面板保存配置：写 config.json，并重读弹幕源（房号 / 凭据）。 */
  function updateSettings(partial) {
    const result = configStore.save(partial);
    if (result.saved) danmaku.reload();
    return result;
  }

  const tools = createTools({ ctx, store, danmaku, voice, avatar, vts, stage, diagnose, watchApi, petBridge, config: settings });

  ctx.effect(() => {
    const disposers = [];
    try {
      for (const tool of tools) disposers.push(ctx.tools.register(tool));
      const disposeHttp = registerHttp(ctx, {
        store, danmaku, voice, avatar, stage, watchApi, diagnose, petBridge,
        config: settings, configStore, updateSettings, biliLogin, logger: ctx.logger,
      });
      if (disposeHttp) disposers.push(disposeHttp);
      disposers.push(() => voice.dispose());
    } catch (error) {
      for (const dispose of disposers.reverse()) {
        try {
          dispose?.();
        } catch {
          /* 保留第一个错误 */
        }
      }
      throw error;
    }
    return () => {
      for (const dispose of disposers.reverse()) {
        try {
          dispose?.();
        } catch {
          /* 卸载时安静 */
        }
      }
    };
  }, 'whale-live: tools + api');

  ctx.logger?.info?.(`whale-live: 已就绪（房间 ${settings.roomId}，数据 ${store.paths.dataDir}，声音 ${settings.voice}）`);
}
