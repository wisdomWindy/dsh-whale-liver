/**
 * B 站扫码登录（web 扫码）。
 *
 * 流程：
 *   1. start() 调 passport 生成二维码，拿到 qrcode_key 与扫码链接；
 *   2. poll(key) 轮询扫码状态：未扫/待确认 → waiting，过期 → expired，
 *      同意登录 → success，抽出 cookie 交给上层落盘。
 *
 * 凭据不在这里落盘；登录成功后由 http 层把 cookies 写进 configStore，
 * 再 reload 弹幕源。模块只维护一个最近的扫码会话。
 */
const GENERATE = 'https://passport.bilibili.com/x/passport-login/web/qrcode/generate';
const POLL = 'https://passport.bilibili.com/x/passport-login/web/qrcode/poll';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';
const TTL_MS = 3 * 60 * 1000;

// 只保留弹幕/登录态真正用到的 cookie 名
const KEEP_COOKIES = ['SESSDATA', 'bili_jct', 'buvid3', 'buvid4', 'DedeUserID', 'DedeUserID__ckMd5', 'sid'];

/** 扫码状态：0 成功；86101 未扫码；86090 已扫码待确认；86038 二维码过期。 */
const STATUS = {
  SUCCESS: 0,
  SCANNED: 86090,
  CONFIRM: 86086,
  EXPIRED: 86038,
};

let session = null; // { qrcodeKey, url, createdAt }

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { 'user-agent': UA, referer: 'https://passport.bilibili.com/' },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** 从成功响应里抽出 cookie。优先 body 的 cookie_info.cookies，兜底 Set-Cookie 头。 */
function extractCookies(body, response) {
  const out = {};
  const fromInfo = body?.data?.cookie_info?.cookies ?? [];
  for (const item of fromInfo) {
    if (item?.name && item?.value !== undefined) out[item.name] = String(item.value);
  }
  // 兜底：解析 set-cookie 响应头（Node 下可能是逗号分隔的一串）
  const setCookie = response?.headers?.get?.('set-cookie');
  if (setCookie && !out.SESSDATA) {
    for (const part of setCookie.split(/,(?=[^;]+=)/)) {
      const pair = part.trim().split(';')[0];
      const eq = pair.indexOf('=');
      if (eq > 0) out[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
    }
  }
  const picked = {};
  for (const name of KEEP_COOKIES) {
    if (out[name] !== undefined && out[name] !== '') picked[name] = out[name];
  }
  return picked;
}

export function createBiliLogin(logger = null) {
  async function start() {
    const body = await fetchJson(GENERATE);
    if (body?.code !== 0 || !body?.data?.qrcode_key) {
      throw new Error(body?.message || '获取 B 站扫码二维码失败');
    }
    session = { qrcodeKey: body.data.qrcode_key, url: body.data.url, createdAt: Date.now() };
    logger?.info?.(`whale-live: 已生成 B 站扫码二维码 ${session.qrcodeKey.slice(0, 8)}…`);
    return { qrcode_key: session.qrcodeKey, url: session.url };
  }

  async function poll(qrcodeKey) {
    if (!session || session.qrcodeKey !== qrcodeKey) {
      return { status: 'expired', message: '二维码已失效，请重新获取' };
    }
    if (Date.now() - session.createdAt > TTL_MS) {
      session = null;
      return { status: 'expired', message: '二维码已过期，请刷新' };
    }
    let response;
    let body;
    try {
      response = await fetch(`${POLL}?qrcode_key=${encodeURIComponent(qrcodeKey)}`, {
        headers: { 'user-agent': UA, referer: 'https://passport.bilibili.com/' },
        signal: AbortSignal.timeout(10000),
      });
      body = await response.json();
    } catch (error) {
      return { status: 'waiting', message: `状态查询中…（${error instanceof Error ? error.message : String(error)}）` };
    }
    if (body?.code !== 0) return { status: 'error', message: body?.message || '状态查询失败' };

    const inner = body.data?.code;
    const message = body.data?.message || '';

    if (inner === STATUS.SUCCESS) {
      const cookies = extractCookies(body, response);
      if (!cookies.SESSDATA) return { status: 'error', message: '登录成功但未取到 SESSDATA' };
      session = null;
      return { status: 'success', message: '登录成功', cookies };
    }
    if (inner === STATUS.EXPIRED) {
      session = null;
      return { status: 'expired', message: message || '二维码已过期' };
    }
    if (inner === STATUS.SCANNED || inner === STATUS.CONFIRM) {
      return { status: 'waiting', message: message || '已扫码，请在手机上确认' };
    }
    // 86101 未扫码及其它轮询态
    return { status: 'waiting', message: message || '等待扫码…' };
  }

  function reset() {
    session = null;
  }

  return { start, poll, reset };
}
