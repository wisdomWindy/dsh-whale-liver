/**
 * dsh-whale-liver · client.widgets.js
 * 分包 chunk：格式化/请求工具、图标组件与流水事件行组件。
 * 依赖基座 seed 的 react；不引用主入口闭包变量。
 */
window.__ModuleLoader__.load({
  id: 'dsh-whale-liver',
  chunk: 'client.widgets.js',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const API = '/api/whale-live';
    function pad2(n) { return String(n).padStart(2, '0'); }

    function fmtTime(iso) {
      if (!iso) return '';
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
    }

    function fmtDay(iso) {
      if (!iso) return '';
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      return `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
    }

    function fmtDuration(startedAt) {
      if (!startedAt) return '';
      const start = new Date(startedAt).getTime();
      if (Number.isNaN(start)) return '';
      const sec = Math.max(0, Math.floor((Date.now() - start) / 1000));
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
    }

    function fill(template, values) {
      return String(template ?? '').replace(/\{(\w+)\}/g, (_m, key) => (values[key] === undefined ? `{${key}}` : String(values[key])));
    }

    async function getJson(path) {
      const response = await fetch(`${API}${path}`, { cache: 'no-store', credentials: 'same-origin' });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) throw new Error(body?.error || `HTTP ${response.status}`);
      return body.data;
    }

    async function postAction(action, payload = {}) {
      const response = await fetch(`${API}/action`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', 'x-whale-live': '1' },
        body: JSON.stringify({ action, ...payload }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) throw new Error(body?.error || `HTTP ${response.status}`);
      return body.data;
    }

    async function postConfig(partial) {
      const response = await fetch(`${API}/config`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', 'x-whale-live': '1' },
        body: JSON.stringify({ partial }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) throw new Error(body?.error || body?.errors?.join('；') || `HTTP ${response.status}`);
      return body.data;
    }

    /* ── 图标 ─────────────────────────────────────────────── */

    function WhaleIcon({ size = 18, active = false }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, fill: 'none', 'aria-hidden': true,
        style: { display: 'block', color: active ? 'var(--dsw-alias-brand-primary,#2f6fed)' : 'currentColor' },
      }, [
        h('path', { key: 'body', d: 'M2.6 12.9c0-2.9 2.7-5 6.4-5 2.4 0 4.4.6 5.7 1.6.7.5 1.5.7 2.4.7h.4c1 0 1.8.7 1.8 1.7s-.8 1.7-1.8 1.7h-.6c-.5 2.3-3 3.9-6.4 3.9-3.9 0-7.9-1.3-7.9-4.6Z', fill: 'currentColor' }),
        h('path', { key: 'tail', d: 'M16.2 10.6c1.1-.9 2.4-1.6 3.7-1.9-.1 1.2-.6 2.2-1.3 3 .7.8 1.2 1.8 1.3 3-1.3-.3-2.6-1-3.7-1.9.7-.7.9-1.6 0-2.2Z', fill: 'currentColor' }),
        h('circle', { key: 'eye', cx: 5.6, cy: 11.6, r: 1.05, fill: 'var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-base, #fff))' }),
        h('path', { key: 'spout', d: 'M7.4 6.5c.6-.7.9-1.5.9-2.4M10 6.9c1.2-.4 2-1.1 2.4-2.1', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }),
      ]);
    }

    function IconGlyph({ name, size = 14 }) {
      const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true };
      if (name === 'play') return h('svg', common, [h('path', { d: 'M8 5.5v13l11-6.5-11-6.5Z', fill: 'currentColor' })]);
      if (name === 'stop') return h('svg', common, [h('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2, fill: 'currentColor' })]);
      if (name === 'refresh') return h('svg', common, [h('path', { d: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' })]);
      if (name === 'avatar') return h('svg', common, [h('circle', { cx: 12, cy: 8, r: 3.4, stroke: 'currentColor', strokeWidth: 1.6 }), h('path', { d: 'M5 19c1.4-3 4.1-4.5 7-4.5s5.6 1.5 7 4.5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' })]);
      if (name === 'chat') return h('svg', common, [h('path', { d: 'M4 5h16v11H9l-5 4V5Z', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' })]);
      if (name === 'inbox') return h('svg', common, [h('path', { d: 'M4 13 6.5 6h11L20 13v5H4v-5Z', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' }), h('path', { d: 'M4 13h5l1.2 2h3.6L15 13h5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' })]);
      if (name === 'heart') return h('svg', common, [h('path', { d: 'M12 20s-7-4.3-9-8.6C1.6 8 3.4 5 6.5 5c1.9 0 3.3 1 4.5 2.6C12.2 6 13.6 5 15.5 5 18.6 5 20.4 8 19 11.4 17 15.7 12 20 12 20Z', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' })]);
      if (name === 'book') return h('svg', common, [h('path', { d: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' }), h('path', { d: 'M8 8h7M8 12h5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' })]);
      if (name === 'gear') return h('svg', common, [h('circle', { cx: 12, cy: 12, r: 3.2, stroke: 'currentColor', strokeWidth: 1.6 }), h('path', { d: 'M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' })]);
      return null;
    }

    /* ── 流水事件 ────────────────────────────────────────── */

    function EventRow({ row, t }) {
      const kind = row.kind || 'note';
      const labelMap = {
        danmaku: t('kindDanmaku'), gift: t('kindGift'), say: t('kindSay'),
        note: t('kindNote'), mood: t('kindMood'), open: t('kindOpen'), close: t('kindClose'),
      };
      const body = kind === 'danmaku' || kind === 'gift'
        ? `${row.user || '观众'}：${row.text || ''}`
        : row.text || '';

      if (kind === 'open' || kind === 'close') {
        return h('div', { className: `wl-sys wl-sys-${kind}` }, [
          h('span', { key: 't', className: 'wl-sys-time' }, fmtTime(row.ts)),
          h('span', { key: 'x', className: 'wl-sys-text' }, body || labelMap[kind]),
        ]);
      }

      return h('div', { className: `wl-msg wl-msg-${kind}` }, [
        h('div', { key: 'head', className: 'wl-msg-head' }, [
          h('span', { key: 'k', className: 'wl-msg-kind' }, labelMap[kind] || kind),
          h('span', { key: 't', className: 'wl-msg-time' }, fmtTime(row.ts)),
        ]),
        h('div', { key: 'b', className: 'wl-msg-body' }, body),
      ]);
    }
    return {
      pad2, fmtTime, fmtDay, fmtDuration, fill,
      getJson, postAction, postConfig,
      WhaleIcon, IconGlyph, EventRow,
    };
  },
});
