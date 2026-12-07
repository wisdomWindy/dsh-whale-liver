/**
 * dsh-pet 形象桥接（可选）。
 *
 * 对接 dsh-pet 现成的宿主 HTTP 端点 `POST /dsh-pet-7340/broadcast`（同宿主 webServer 回环），
 * 把开播 / 下播 / 弹幕 / 播报气泡推给本机桌宠。无需改 dsh-pet 源码、不 fork。
 *
 * 地址解析顺序（端口跟随宿主，不写死）：
 *   1. 配置 petBridgeUrl（完整 origin，用户手填覆盖）；
 *   2. 前端回传的运行期 origin（同源，前端加载时上报）；
 *   3. 兜底 http://127.0.0.1（仅极端兜底；前端未回传时可能不可达，失败只记日志）。
 *
 * 事件 → broadcast 入参：
 *   open / close / danmaku：只弹气泡、不联动动作、不出声；
 *   say：弹气泡 + 联动动作；不出声（本插件 TTS 已念出来，避免重复朗读）。
 * 失败只记录、不打断直播主链路。
 */

const PET_PREFIX = '/dsh-pet-7340';

export function createPetBridge(config = {}, logger = null) {
  let lastError = null;
  let lastAt = null;
  let runtimeOrigin = '';

  function petId() {
    return String(config.petId || 'main').trim() || 'main';
  }

  function baseUrl() {
    const configured = String(config.petBridgeUrl || '').trim().replace(/\/+$/, '');
    if (configured) return configured;
    if (runtimeOrigin) return runtimeOrigin.replace(/\/+$/, '');
    return 'http://127.0.0.1';
  }

  function status() {
    return {
      enabled: Boolean(config.petBridgeEnabled),
      url: baseUrl(),
      petId: petId(),
      lastError,
      lastAt,
    };
  }

  /** 前端把宿主页面 origin 回传进来（同源，端口跟随宿主）。 */
  function setOrigin(origin) {
    const value = String(origin || '').trim();
    if (value) runtimeOrigin = value;
  }

  /** 把内部事件映射成 dsh-pet broadcast 入参；无可发内容回 null。 */
  function payloadFor(event, payload = {}) {
    switch (event) {
      case 'open': {
        const room = String(payload.roomName || '').trim();
        return { text: room ? `开播了：${room}` : '开播了', anim: false, speak: false, duration: 6000 };
      }
      case 'close': {
        const text = String(payload.text || '').trim() || '下播了';
        return { text, anim: false, speak: false, duration: 6000 };
      }
      case 'danmaku': {
        const user = String(payload.user || '观众').trim();
        const text = String(payload.text || '').trim();
        if (!text) return null;
        return { text: `${user}：${text}`, anim: false, speak: false, duration: 5000 };
      }
      case 'say': {
        const text = String(payload.text || '').trim();
        if (!text) return null;
        const duration = Math.min(15000, Math.max(4000, text.length * 280));
        return { text, anim: true, speak: false, duration };
      }
      default:
        return null;
    }
  }

  async function emit(event, payload = {}) {
    if (!config.petBridgeEnabled) return { sent: false, reason: 'disabled' };
    const body = payloadFor(event, payload);
    if (!body) return { sent: false, reason: 'empty' };

    const base = baseUrl();
    const url = `${base}${PET_PREFIX}/broadcast?pet=${encodeURIComponent(petId())}`;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      lastError = null;
      lastAt = new Date().toISOString();
      return { sent: true };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      logger?.warn?.(`whale-live: pet 桥接发送失败（${event}）：${lastError}`);
      return { sent: false, error: lastError };
    }
  }

  return { emit, status, setOrigin };
}
