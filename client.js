/**
 * dsh-whale-liver · 直播台面板（一键开播向导版）
 *
 * 后端契约：API 前缀 /api/whale-live；配置经面板填写并落到 <dataDir>/config.json，
 * 不再要求手改 yml。本文件只做前端呈现。
 *
 * 渲染器契约：
 *   window.__ModuleLoader__.load({ id, factory(require) })
 *   ctx.slots.inject('sidebar.panellist', …) / ctx.slots.inject('main', …)
 */
window.__ModuleLoader__.load({
  id: 'dsh-whale-liver',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const API = '/api/whale-live';
    const NS = 'dsh-whale-liver';

    const VOICE_PRESETS = [
      'zh-CN-XiaoyiNeural', 'zh-CN-XiaoyouNeural', 'zh-CN-XiaoxiaoNeural',
      'zh-CN-YunxiNeural', 'zh-CN-YunyangNeural', 'zh-CN-YunjianNeural',
      'zh-CN-XiaomoNeural', 'zh-CN-XiaoruiNeural', 'zh-CN-XiaochenNeural',
      'zh-CN-XiaohanNeural', 'zh-CN-XiaomengNeural', 'zh-CN-XiaoshuangNeural',
      'zh-CN-XiaoxuanNeural', 'zh-CN-XiaozhenNeural', 'zh-CN-XiaozhuangNeural',
      'zh-CN-YunxiaNeural', 'zh-CN-YunzeNeural', 'zh-CN-YunfengNeural',
      'zh-CN-YunhaoNeural', 'zh-CN-YunjieNeural', 'zh-CN-YunliNeural',
      'zh-CN-YunnaNeural', 'zh-CN-YunpengNeural', 'zh-CN-YunqingNeural',
    ];

    const DICT = {
      zh: {
        navLabel: '直播台',
        title: '鲸鱼直播台',
        subtitle: '房间 {room} · 音色 {voice}',
        open: '一键开播',
        close: '下播',
        stop: '停止播报',
        avatar: '拉起皮套',
        avatarOn: '皮套在线',
        refresh: '刷新',
        setupTitle: '开播向导',
        setupDesc: '点「一键开播」前先把必需项补齐；可选项缺了也能开播，面板会引导你补。',
        missingBlocking: '还有必需项未完成',
        save: '保存',
        saved: '已保存',
        sectionRoom: '直播间（必需）',
        sectionCred: 'B 站凭据（可选）',
        sectionVoice: '语音（可选）',
        sectionGear: '皮套与推流（可选）',
        sectionPersona: '角色人设',
        fieldRoomId: '直播间号',
        fieldRoomName: '直播间名',
        fieldCredJson: '凭据 Cookie JSON',
        credSaved: '已保存凭据',
        credNone: '未填凭据，读不到弹幕',
        fieldPython: 'Python 路径',
        fieldVoice: '音色',
        fieldRate: '语速',
        fieldPitch: '音调',
        fieldVtubeDir: '嘴型驱动目录',
        fieldVtsPath: 'VTS 程序路径',
        fieldObsPath: 'OBS 路径',
        fieldLivehimePath: '直播姬路径',
        fieldPersona: '人设设定',
        sectionLink: '联动与监听（可选）',
        fieldTtsBackend: '语音后端',
        ttsEdge: 'edge-tts（默认）',
        ttsCommand: '命令行脚本（qwen3-tts）',
        fieldTtsCommand: 'TTS 解释器',
        fieldTtsArgs: '参数模板',
        ttsArgsHint: '占位 {text} {voice} {out} {model} {language} {rate} {pitch}；文本走 stdin 时不传 {text}',
        fieldTtsStdin: '文本走 stdin',
        fieldTtsOutFormat: '输出格式',
        fieldTtsModel: 'TTS 模型',
        fieldTtsLanguage: '语言',
        fieldTtsInstruct: '风格指令',
        fieldTtsServerUrl: '常驻服务地址',
        fieldTtsServerPy: '服务解释器',
        fieldPetEnabled: '联动 dsh-pet 桌宠',
        fieldPetId: '桌宠 id',
        fieldPetUrl: '桌宠地址（高级）',
        fieldPetUrlHint: '留空 = 同源跟随宿主；填完整 origin 覆盖',
        fieldFilterSelf: '过滤本人发言',
        fieldDedupe: '去重窗口（秒）',
        fieldReplyGap: '同人间隔（秒）',
        linkHint: '桥接失败不打断直播；事件只转发到本机桌宠。',
        launchGear: '拉起设备',
        checkRequired: '必需',
        checkOptional: '可选',
        fill: '去填写',
        refreshSetup: '重新检测',
        pipHint: '缺 edge-tts：在 Python 环境里执行 pip install edge-tts',
        credHint: '浏览器登录 B 站后导出 cookie（SESSDATA / bili_jct / buvid3 / DedeUserID），粘贴到这里。',
        stateLive: '直播中',
        stateIdle: '未开播',
        since: '{time} 开播',
        statSays: '说话',
        statDanmaku: '弹幕',
        statNotes: '笔记',
        chipPending: '候选 {n}',
        chipAvatar: '皮套在线',
        chipSpeaking: '播报中',
        chipWatching: '监听中',
        chipDanmakuErr: '弹幕源异常',
        chipPetErr: '桌宠桥接异常',
        tabLive: '本场流水',
        tabPrepare: '准备台',
        tabCandidates: '记忆候选',
        tabConsciousness: '意识卡',
        tabDiary: '观察日记',
        tabSetup: '设置',
        sayPlaceholder: '让她念一句话……',
        sayButton: '念出来',
        sayHint: '念出的话只记进本场，不会自动进入长期记忆。',
        emptyLiveTitle: '还没开播',
        emptyLiveBody: '补齐必需项后点「一键开播」，她会监听弹幕、说话、记笔记。',
        noEvents: '这一场还没有动静。',
        kindDanmaku: '弹幕',
        kindGift: '礼物',
        kindSay: '角色',
        kindNote: '笔记',
        kindMood: '心情',
        kindOpen: '开播',
        kindClose: '下播',
        prepareHint: '开播前把设备架好：VTube Studio / OBS / 直播间页面。只准备，不推流。',
        stageBtn: '拉起设备',
        diagnoseBtn: '刷新自检',
        watchStart: '监听弹幕',
        watchStop: '停止监听',
        prepareSummary: '{ok}/{total} 通过 · {failed} 项待修 · {warned} 项可选',
        stageDone: '设备已拉起（没有自动推流）。',
        groupRequired: '必备项',
        groupOptional: '可选项',
        candNote: '这里只改变候选状态；真正写进长期记忆，需要她自己再写一遍。',
        candEmpty: '还没有记忆候选。下播后挑出来的事会先排在这里。',
        candPending: '待定',
        candCommitted: '已留存',
        candRejected: '已退回',
        candCommit: '留存',
        candReject: '退回',
        candGroupDone: '已处理',
        candImportance: '重要度',
        docChars: '{chars} 字 · {time}',
        emptyDoc: '（这份还空着）',
        loading: '正在读……',
        failed: '读取失败',
        retry: '再试一次',
        said: '念完了。',
        sayFailed: '没念出来',
        actionFailed: '操作没成功',
        hint: '直播里的一切只活在 whale-live 数据目录：意识卡、观察日记、每场记录。长期记忆只收亲手挑过的那几件。',
      },
      en: {
        navLabel: 'Live desk',
        title: 'Whale live desk',
        subtitle: 'Room {room} · voice {voice}',
        open: 'Go live',
        close: 'End stream',
        stop: 'Hush',
        avatar: 'Launch avatar',
        avatarOn: 'Avatar on',
        refresh: 'Refresh',
        setupTitle: 'Setup',
        setupDesc: 'Complete required items before going live. Optional items can be filled later.',
        missingBlocking: 'Required items are still missing',
        save: 'Save',
        saved: 'Saved',
        sectionRoom: 'Room (required)',
        sectionCred: 'Bilibili credential (optional)',
        sectionVoice: 'Voice (optional)',
        sectionGear: 'Avatar & streaming (optional)',
        sectionPersona: 'Persona',
        fieldRoomId: 'Room ID',
        fieldRoomName: 'Room name',
        fieldCredJson: 'Cookie JSON',
        credSaved: 'Credential saved',
        credNone: 'No credential, danmaku unavailable',
        fieldPython: 'Python path',
        fieldVoice: 'Voice',
        fieldRate: 'Rate',
        fieldPitch: 'Pitch',
        fieldVtubeDir: 'Mouth bridge dir',
        fieldVtsPath: 'VTS app path',
        fieldObsPath: 'OBS path',
        fieldLivehimePath: 'Livehime path',
        fieldPersona: 'Persona',
        sectionLink: 'Bridge & watch (optional)',
        fieldTtsBackend: 'TTS backend',
        ttsEdge: 'edge-tts (default)',
        ttsCommand: 'Command script (qwen3-tts)',
        fieldTtsCommand: 'TTS interpreter',
        fieldTtsArgs: 'Argument template',
        ttsArgsHint: 'Placeholders {text} {voice} {out} {model} {language} {rate} {pitch}; omit {text} when using stdin',
        fieldTtsStdin: 'Pass text via stdin',
        fieldTtsOutFormat: 'Output format',
        fieldTtsModel: 'TTS model',
        fieldTtsLanguage: 'Language',
        fieldTtsInstruct: 'Style instruct',
        fieldTtsServerUrl: 'Server URL',
        fieldTtsServerPy: 'Server interpreter',
        fieldPetEnabled: 'Bridge to dsh-pet',
        fieldPetId: 'Pet id',
        fieldPetUrl: 'Pet endpoint (advanced)',
        fieldPetUrlHint: 'Leave blank for same-origin; set a full origin to override',
        fieldFilterSelf: 'Filter own messages',
        fieldDedupe: 'Dedupe window (s)',
        fieldReplyGap: 'Per-user gap (s)',
        linkHint: 'Bridge failures never block the stream; events go to the local pet only.',
        launchGear: 'Launch gear',
        checkRequired: 'Required',
        checkOptional: 'Optional',
        fill: 'Fill in',
        refreshSetup: 'Re-check',
        pipHint: 'Missing edge-tts: run pip install edge-tts in your Python env',
        credHint: 'Export cookies after logging in (SESSDATA / bili_jct / buvid3 / DedeUserID) and paste here.',
        stateLive: 'Live',
        stateIdle: 'Off air',
        since: 'since {time}',
        statSays: 'Spoken',
        statDanmaku: 'Danmaku',
        statNotes: 'Notes',
        chipPending: '{n} pending',
        chipAvatar: 'Avatar on',
        chipSpeaking: 'Speaking',
        chipWatching: 'Watching',
        chipDanmakuErr: 'Chat source error',
        chipPetErr: 'Pet bridge error',
        tabLive: 'Stream',
        tabPrepare: 'Prepare',
        tabCandidates: 'Inbox',
        tabConsciousness: 'Consciousness',
        tabDiary: 'Diary',
        tabSetup: 'Settings',
        sayPlaceholder: 'Make her say something…',
        sayButton: 'Speak',
        sayHint: 'Spoken lines only enter this stream log; they never enter memory by themselves.',
        emptyLiveTitle: 'Not on air',
        emptyLiveBody: 'Complete required items, then hit Go live. She will listen, speak and take notes.',
        noEvents: 'Nothing has happened in this stream yet.',
        kindDanmaku: 'Danmaku',
        kindGift: 'Gift',
        kindSay: 'Role',
        kindNote: 'Note',
        kindMood: 'Mood',
        kindOpen: 'Go live',
        kindClose: 'End',
        prepareHint: 'Set the gear up before going live: VTube Studio, OBS and the room page. Preparation only — nothing starts streaming.',
        stageBtn: 'Set up gear',
        diagnoseBtn: 'Re-check',
        watchStart: 'Watch chat',
        watchStop: 'Stop watching',
        prepareSummary: '{ok}/{total} passed · {failed} required · {warned} optional',
        stageDone: 'Gear is up (streaming was not started).',
        groupRequired: 'Required',
        groupOptional: 'Optional',
        candNote: 'This only changes the candidate state; writing to long-term memory is a separate step.',
        candEmpty: 'No memory candidates yet. After a stream, the few things picked land here first.',
        candPending: 'Pending',
        candCommitted: 'Filed',
        candRejected: 'Dropped',
        candCommit: 'Keep',
        candReject: 'Drop',
        candGroupDone: 'Processed',
        candImportance: 'Importance',
        docChars: '{chars} chars · {time}',
        emptyDoc: '(empty)',
        loading: 'Reading…',
        failed: 'Could not read',
        retry: 'Try again',
        said: 'Said it.',
        sayFailed: 'Could not speak',
        actionFailed: 'Action failed',
        hint: 'Everything live stays inside the whale-live data folder. Long-term memory only receives the few things hand-picked afterwards.',
      },
    };

    /* ── 工具 ─────────────────────────────────────────────── */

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

    /* ── 主面板 ───────────────────────────────────────────── */

    function Panel({ ctx }) {
      const t = useMemo(() => ctx.locale.bind(NS), [ctx]);
      const [state, setState] = useState(null);
      const [setup, setSetup] = useState(null);
      const [error, setError] = useState('');
      const [tab, setTab] = useState('setup');
      const [busy, setBusy] = useState('');
      const [notice, setNotice] = useState(null);
      const [draft, setDraft] = useState({});
      const [doc, setDoc] = useState({ kind: '', text: '', loading: false, error: '' });
      const [docTick, setDocTick] = useState(0);
      const alive = useRef(true);
      const feedRef = useRef(null);

      useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

      function draftFromConfig(config = {}) {
        return {
          roomId: config.roomId ?? 0,
          roomName: config.roomName ?? '',
          pythonPath: config.pythonPath ?? '',
          voice: config.voice ?? '',
          rate: config.rate ?? '',
          pitch: config.pitch ?? '',
          vtubeDir: config.vtubeDir ?? '',
          vtsPath: config.vtsPath ?? '',
          obsPath: config.obsPath ?? '',
          livehimePath: config.livehimePath ?? '',
          persona: config.persona ?? '',
          ttsBackend: config.ttsBackend ?? 'edge',
          ttsCommand: config.ttsCommand ?? '',
          ttsArgs: config.ttsArgs ?? '',
          ttsStdin: config.ttsStdin === true,
          ttsOutFormat: config.ttsOutFormat ?? 'auto',
          ttsModel: config.ttsModel ?? '',
          ttsLanguage: config.ttsLanguage ?? 'Chinese',
          ttsInstruct: config.ttsInstruct ?? '',
          ttsServerUrl: config.ttsServerUrl ?? 'http://127.0.0.1:8799',
          ttsServerPy: config.ttsServerPy ?? '',
          petBridgeEnabled: config.petBridgeEnabled === true,
          petBridgeUrl: config.petBridgeUrl ?? '',
          petId: config.petId ?? 'main',
          filterSelf: config.filterSelf !== false,
          dedupeSeconds: config.dedupeSeconds ?? 8,
          replyGapSec: config.replyGapSec ?? 6,
        };
      }

      const reloadState = useCallback(async () => {
        try {
          const data = await getJson('/state');
          if (!alive.current) return;
          setState(data);
          setError('');
        } catch (cause) {
          if (!alive.current) return;
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      }, []);

      const reloadSetup = useCallback(async () => {
        try {
          const data = await getJson('/setup');
          if (!alive.current) return;
          setSetup(data);
          setDraft((prev) => ({ ...draftFromConfig(data.config), ...prev }));
          // 回传宿主页面 origin：后端桥接桌宠走同源，端口跟随宿主不写死。
          postAction('pet-origin', { origin: window.location.origin }).catch(() => {});
        } catch {
          /* 体检失败不打断主流程 */
        }
      }, []);

      useEffect(() => {
        reloadState();
        reloadSetup();
        const timer = setInterval(() => {
          if (document.visibilityState === 'visible') reloadState();
        }, 6000);
        return () => clearInterval(timer);
      }, [reloadState, reloadSetup]);

      // 人设 / 日记文档回读
      useEffect(() => {
        if (tab !== 'consciousness' && tab !== 'diary') return;
        let cancelled = false;
        setDoc((prev) => ({ ...prev, kind: tab, loading: true, error: '' }));
        getJson(`/doc?kind=${tab}&chars=60000`)
          .then((data) => { if (!cancelled) setDoc({ kind: tab, text: data.text || '', loading: false, error: '' }); })
          .catch((cause) => { if (!cancelled) setDoc({ kind: tab, text: '', loading: false, error: cause instanceof Error ? cause.message : String(cause) }); });
        return () => { cancelled = true; };
      }, [tab, docTick]);

      const flash = useCallback((message, type = 'success') => {
        setNotice({ type, msg: message });
        setTimeout(() => { if (alive.current) setNotice(null); }, 3200);
      }, []);

      const run = useCallback(async (name, action, payload) => {
        setBusy(name);
        try {
          const result = await postAction(action, payload);
          if (result?.state) setState(result.state);
          return result;
        } catch (cause) {
          flash(`${t('actionFailed')}：${cause instanceof Error ? cause.message : String(cause)}`, 'error');
          return null;
        } finally {
          setBusy('');
        }
      }, [flash, t]);

      const saveSection = useCallback(async (fields, sectionKey) => {
        setBusy(`save-${sectionKey}`);
        try {
          const result = await postConfig(fields);
          if (alive.current) {
            setSetup(result);
            setState((prev) => (prev ? { ...prev, config: result.config } : prev));
            setDraft((prev) => ({ ...prev, ...draftFromConfig(result.config) }));
          }
          flash(t('saved'));
        } catch (cause) {
          flash(cause instanceof Error ? cause.message : String(cause), 'error');
        } finally {
          setBusy('');
        }
      }, [flash, t]);

      const onSay = useCallback(async () => {
        const text = (draft.sayText ?? '').trim();
        if (!text) return;
        const result = await run('say', 'say', { text });
        if (result?.voice?.ok) {
          setDraft((prev) => ({ ...prev, sayText: '' }));
          flash(t('said'));
        } else if (result?.voice) {
          flash(`${t('sayFailed')}：${result.voice.error}`, 'error');
        }
      }, [draft.sayText, flash, run, t]);

      // 流水自动滚到底
      useEffect(() => {
        const feed = feedRef.current;
        if (feed) feed.scrollTop = feed.scrollHeight;
      }, [state?.recent, tab]);

      const session = state?.session ?? null;
      const config = setup?.config ?? state?.config ?? {};
      const diagnose = setup?.diagnose ?? null;
      const candidates = state?.candidates ?? [];
      const pending = state?.pendingCount ?? 0;
      const events = state?.recent ?? [];
      const voice = state?.voice ?? {};
      const avatar = state?.avatar ?? null;
      const watch = state?.watch ?? null;
      const danmaku = state?.danmaku ?? {};
      const pet = state?.pet ?? null;

      const blockingFailed = diagnose?.summary?.blockingFailed ?? 0;
      const canStart = !session && blockingFailed === 0;

      const pendingCands = candidates.filter((item) => item.status === 'pending')
        .slice().sort((a, b) => (b.importance ?? 0.6) - (a.importance ?? 0.6));
      const doneCands = candidates.filter((item) => item.status !== 'pending');

      /* ── 表单字段控件 ── */
      const setField = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

      const textField = (key, label, placeholder, type = 'text') => h('label', { key, className: 'wl-field' }, [
        h('span', { key: 'l', className: 'wl-field-label' }, label),
        h('input', {
          key: 'i', type, className: 'wl-input', value: draft[key] ?? '',
          placeholder, onChange: (e) => setField(key, e.target.value),
        }),
      ]);

      const selectField = (key, label, options) => h('label', { key, className: 'wl-field' }, [
        h('span', { key: 'l', className: 'wl-field-label' }, label),
        h('select', {
          key: 'i', className: 'wl-input', value: draft[key] ?? '',
          onChange: (e) => setField(key, e.target.value),
        }, options.map(([value, labelText]) => h('option', { key: value, value }, labelText))),
      ]);

      const checkField = (key, label) => h('label', { key, className: 'wl-field wl-check' }, [
        h('input', {
          key: 'i', type: 'checkbox', checked: draft[key] === true,
          onChange: (e) => setField(key, e.target.checked),
        }),
        h('span', { key: 'l' }, label),
      ]);

      /* ── 体检检查行 ── */
      const jumpField = (field) => {
        if (!field) return;
        const cardMap = { roomId: 'card-room', credentialJson: 'card-cred', pythonPath: 'card-voice', ttsCommand: 'card-voice', ttsModel: 'card-voice', ttsLanguage: 'card-voice', ttsInstruct: 'card-voice', ttsServerUrl: 'card-voice', ttsServerPy: 'card-voice', vtsPath: 'card-gear', vtubeDir: 'card-gear', obsPath: 'card-gear', livehimePath: 'card-gear', petBridgeUrl: 'card-link', filterSelf: 'card-link', dedupeSeconds: 'card-link', replyGapSec: 'card-link' };
        const el = document.getElementById(cardMap[field]);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };

      const checkRow = (item) => {
        const mark = item.ok ? '✓' : item.blocking ? '✗' : '!';
        const cls = item.ok ? 'ok' : item.blocking ? 'fail' : 'warn';
        return h('div', { key: item.id, className: `wl-check ${cls}` }, [
          h('span', { key: 'mark', className: 'wl-check-mark' }, mark),
          h('div', { key: 'main', className: 'wl-check-main' }, [
            h('div', { key: 'label', className: 'wl-check-label' }, [
              h('span', { key: 'txt' }, item.label),
              h('span', { key: 'tag', className: `wl-check-tag ${item.blocking ? 'req' : 'opt'}` }, item.blocking ? t('checkRequired') : t('checkOptional')),
            ]),
            h('div', { key: 'detail', className: 'wl-check-detail' }, item.detail),
            item.hint ? h('div', { key: 'hint', className: 'wl-check-hint' }, item.hint) : null,
          ]),
          !item.ok && item.field ? h('button', {
            key: 'jump', type: 'button', className: 'wl-btn sm', onClick: () => jumpField(item.field),
          }, t('fill')) : null,
        ]);
      };

      /* ── 配置卡片 ── */
      const sectionCard = (id, title, desc, children, saveFields, sectionKey) => h('section', { key: id, id, className: 'wl-card' }, [
        h('div', { key: 'head', className: 'wl-card-head' }, [
          h('div', { key: 'titles' }, [
            h('h3', { key: 't', className: 'wl-card-title' }, title),
            desc ? h('p', { key: 'd', className: 'wl-card-desc' }, desc) : null,
          ]),
          saveFields ? h('button', {
            key: 'save', type: 'button', className: 'wl-btn primary sm',
            disabled: busy === `save-${sectionKey}`,
            onClick: () => saveSection(saveFields, sectionKey),
          }, busy === `save-${sectionKey}` ? '…' : t('save')) : null,
        ]),
        h('div', { key: 'body', className: 'wl-card-body' }, children),
      ]);

      /* ── 顶栏 ── */
      const topbar = h('div', { className: 'wl-topbar' }, [
        h('div', { key: 'brand', className: 'wl-brand' }, [
          h(WhaleIcon, { key: 'icon', size: 22, active: Boolean(session) }),
          h('div', { key: 'titles' }, [
            h('h1', { key: 'h', className: 'wl-title' }, t('title')),
            h('p', { key: 's', className: 'wl-sub' }, fill(t('subtitle'), {
              room: config.roomName || config.roomId || '—',
              voice: config.voice || '—',
            })),
          ]),
        ]),
        h('div', { key: 'actions', className: 'wl-actions' }, [
          h('button', {
            key: 'session', type: 'button',
            className: `wl-btn ${session ? 'danger' : 'primary'}`,
            disabled: busy !== '' || (!session && !canStart),
            title: !session && !canStart ? t('missingBlocking') : '',
            onClick: () => run('session', session ? 'close' : 'open'),
          }, [
            h(IconGlyph, { key: 'ic', name: session ? 'stop' : 'play', size: 14 }),
            h('span', { key: 'tx' }, session ? t('close') : t('open')),
          ]),
          h('button', {
            key: 'stop', type: 'button', className: 'wl-btn',
            disabled: busy !== '' || !voice.speaking, title: t('stop'),
            onClick: () => run('stop', 'stop'),
          }, [h(IconGlyph, { key: 'ic', name: 'stop', size: 14 }), h('span', { key: 'tx' }, t('stop'))]),
          h('button', {
            key: 'avatar', type: 'button', className: 'wl-btn',
            disabled: busy !== '' || Boolean(avatar?.up), title: t('avatar'),
            onClick: () => run('avatar', 'avatar', { step: 'open' }),
          }, [h(IconGlyph, { key: 'ic', name: 'avatar', size: 14 }), h('span', { key: 'tx' }, avatar?.up ? t('avatarOn') : t('avatar'))]),
          h('button', {
            key: 'refresh', type: 'button', className: 'wl-btn icon-only',
            disabled: busy !== '', title: t('refresh'),
            onClick: () => { reloadState(); reloadSetup(); },
          }, h(IconGlyph, { name: 'refresh', size: 15 })),
        ]),
      ]);

      /* ── 概览 ── */
      const statCards = [
        ['says', t('statSays'), session?.says ?? 0],
        ['danmaku', t('statDanmaku'), session?.danmaku ?? 0],
        ['notes', t('statNotes'), session?.notes ?? 0],
      ].map(([key, label, value]) => h('div', { key, className: 'wl-stat' }, [
        h('div', { key: 'v', className: 'wl-stat-value' }, value),
        h('div', { key: 'l', className: 'wl-stat-label' }, label),
      ]));

      const chips = [];
      if (pending > 0) chips.push(h('span', { key: 'pending', className: 'wl-chip' }, fill(t('chipPending'), { n: pending })));
      if (avatar?.up) chips.push(h('span', { key: 'avatar', className: 'wl-chip on' }, t('chipAvatar')));
      if (voice.speaking) chips.push(h('span', { key: 'voice', className: 'wl-chip on' }, `♪ ${t('chipSpeaking')}`));
      if (watch?.running) chips.push(h('span', { key: 'watch', className: 'wl-chip on' }, t('chipWatching')));
      if (danmaku.lastError) chips.push(h('span', { key: 'derr', className: 'wl-chip warn' }, t('chipDanmakuErr')));
      if (pet?.enabled && pet.lastError) chips.push(h('span', { key: 'pet', className: 'wl-chip warn' }, t('chipPetErr')));

      const overview = session ? h('div', { className: 'wl-overview' }, [
        h('div', { key: 'status', className: 'wl-status live' }, [
          h('span', { key: 'dot', className: 'wl-dot' }),
          h('div', { key: 'txt' }, [
            h('div', { key: 'st', className: 'wl-status-title' }, t('stateLive')),
            h('div', { key: 'meta', className: 'wl-status-meta' }, `${fill(t('since'), { time: fmtTime(session.startedAt) })} · ${fmtDuration(session.startedAt)}`),
          ]),
        ]),
        h('div', { key: 'stats', className: 'wl-stats' }, statCards),
        chips.length ? h('div', { key: 'chips', className: 'wl-chips' }, chips) : null,
      ]) : null;

      /* ── 页签 ── */
      const tabs = session ? [
        ['live', t('tabLive'), 'chat', 0],
        ['prepare', t('tabPrepare'), 'gear', 0],
        ['candidates', t('tabCandidates'), 'inbox', pending],
        ['consciousness', t('tabConsciousness'), 'heart', 0],
        ['diary', t('tabDiary'), 'book', 0],
        ['setup', t('tabSetup'), 'gear', 0],
      ] : [
        ['setup', t('setupTitle'), 'gear', 0],
      ];

      const tabRow = h('div', { key: 'tabs', className: 'wl-tabs', role: 'tablist' }, tabs.map(([key, label, icon, badge]) => h('button', {
        key, type: 'button', role: 'tab', 'aria-selected': tab === key,
        className: `wl-tab${tab === key ? ' on' : ''}`, onClick: () => setTab(key),
      }, [
        h(IconGlyph, { key: 'ic', name: icon, size: 14 }),
        h('span', { key: 'tx' }, label),
        badge > 0 ? h('span', { key: 'b', className: 'wl-tab-badge' }, badge) : null,
      ])));

      /* ── 配置向导页 ── */
      const setupChecks = diagnose?.checks ?? [];
      const setupBody = h('div', { className: 'wl-setup' }, [
        h('p', { key: 'desc', className: 'wl-hint' }, t('setupDesc')),
        diagnose ? h('div', { key: 'summary', className: 'wl-summary' }, fill(t('prepareSummary'), diagnose.summary)) : null,
        h('div', { key: 'checks', className: 'wl-checks' }, setupChecks.map(checkRow)),

        sectionCard('card-room', t('sectionRoom'), '', [
          h('div', { key: 'row', className: 'wl-fields' }, [
            textField('roomId', t('fieldRoomId'), '例如 1234567', 'number'),
            textField('roomName', t('fieldRoomName'), '直播标题（可选）'),
          ]),
        ], { roomId: draft.roomId, roomName: draft.roomName }, 'room'),

        sectionCard('card-cred', t('sectionCred'), t('credHint'), [
          config.hasCredentialFile
            ? h('div', { key: 'state', className: 'wl-cred-state ok' }, t('credSaved'))
            : h('div', { key: 'state', className: 'wl-cred-state warn' }, t('credNone')),
          h('label', { key: 'cred', className: 'wl-field' }, [
            h('span', { key: 'l', className: 'wl-field-label' }, t('fieldCredJson')),
            h('textarea', {
              key: 'ta', className: 'wl-input wl-textarea', rows: 5,
              placeholder: '{\n  "SESSDATA": "...",\n  "bili_jct": "...",\n  "buvid3": "...",\n  "DedeUserID": "..."\n}',
              onChange: (e) => setField('credentialJson', e.target.value),
            }),
          ]),
        ], { credentialJson: draft.credentialJson ?? '' }, 'cred'),

        sectionCard('card-voice', t('sectionVoice'), t('pipHint'), [
          h('div', { key: 'row', className: 'wl-fields' }, [
            selectField('ttsBackend', t('fieldTtsBackend'), [['edge', t('ttsEdge')], ['command', t('ttsCommand')]]),
            h('label', { key: 'voice', className: 'wl-field' }, [
              h('span', { key: 'l', className: 'wl-field-label' }, t('fieldVoice')),
              h('input', {
                key: 'i', className: 'wl-input', list: 'wl-voice-presets',
                value: draft.voice ?? '', placeholder: 'zh-CN-XiaoyiNeural',
                onChange: (e) => setField('voice', e.target.value),
              }),
              h('datalist', { key: 'dl', id: 'wl-voice-presets' }, VOICE_PRESETS.map((v) => h('option', { key: v, value: v }))),
            ]),
            textField('rate', t('fieldRate'), '+8%'),
            textField('pitch', t('fieldPitch'), '+4Hz'),
          ]),
          draft.ttsBackend === 'command' ? h('div', { key: 'cmd', className: 'wl-fields' }, [
            textField('ttsCommand', t('fieldTtsCommand'), 'qwen3-tts 用的 python.exe 完整路径'),
            selectField('ttsOutFormat', t('fieldTtsOutFormat'), [['auto', 'auto'], ['mp3', 'mp3'], ['wav', 'wav']]),
            textField('ttsModel', t('fieldTtsModel'), '模型本地目录或 ModelScope/HF 仓库 id'),
            textField('ttsLanguage', t('fieldTtsLanguage'), 'Chinese'),
            textField('ttsServerUrl', t('fieldTtsServerUrl'), 'http://127.0.0.1:8799'),
            textField('ttsServerPy', t('fieldTtsServerPy'), '装了 qwen-tts 依赖的 venv python.exe（用于自动拉起常驻服务）'),
            h('label', { key: 'args', className: 'wl-field' }, [
              h('span', { key: 'l', className: 'wl-field-label' }, t('fieldTtsArgs')),
              h('input', {
                key: 'i', className: 'wl-input', value: draft.ttsArgs ?? '',
                placeholder: '<脚本> --model {model} --speaker {voice} --language {language} --out {out} --text {text}',
                onChange: (e) => setField('ttsArgs', e.target.value),
              }),
              h('span', { key: 'hint', className: 'wl-muted' }, t('ttsArgsHint')),
            ]),
            textField('ttsInstruct', t('fieldTtsInstruct'), '可选：音色/情绪风格描述（仅 1.7B 模型支持）'),
            checkField('ttsStdin', t('fieldTtsStdin')),
          ]) : textField('pythonPath', t('fieldPython'), 'python.exe 完整路径'),
        ], {
          ttsBackend: draft.ttsBackend, voice: draft.voice, rate: draft.rate, pitch: draft.pitch,
          pythonPath: draft.pythonPath, ttsCommand: draft.ttsCommand, ttsArgs: draft.ttsArgs,
          ttsStdin: draft.ttsStdin, ttsOutFormat: draft.ttsOutFormat,
          ttsModel: draft.ttsModel, ttsLanguage: draft.ttsLanguage, ttsInstruct: draft.ttsInstruct,
          ttsServerUrl: draft.ttsServerUrl, ttsServerPy: draft.ttsServerPy,
        }, 'voice'),

        sectionCard('card-gear', t('sectionGear'), '', [
          h('div', { key: 'row', className: 'wl-fields' }, [
            textField('vtubeDir', t('fieldVtubeDir'), '嘴型驱动脚本目录'),
            textField('vtsPath', t('fieldVtsPath'), 'VTube Studio 程序路径'),
            textField('obsPath', t('fieldObsPath'), 'obs64.exe 路径'),
            textField('livehimePath', t('fieldLivehimePath'), 'livehime.exe 路径'),
          ]),
          h('div', { key: 'actions', className: 'wl-actions' }, [
            h('button', {
              key: 'stage', type: 'button', className: 'wl-btn',
              disabled: busy === 'stage',
              onClick: async () => {
                const result = await run('stage', 'stage');
                if (result) { flash(t('stageDone')); reloadSetup(); }
              },
            }, busy === 'stage' ? '…' : t('stageBtn')),
          ]),
        ], null, 'gear'),

        sectionCard('card-link', t('sectionLink'), t('linkHint'), [
          h('div', { key: 'row', className: 'wl-fields' }, [
            checkField('petBridgeEnabled', t('fieldPetEnabled')),
            draft.petBridgeEnabled ? textField('petId', t('fieldPetId'), 'main') : null,
            draft.petBridgeEnabled ? textField('petBridgeUrl', t('fieldPetUrl'), t('fieldPetUrlHint')) : null,
            checkField('filterSelf', t('fieldFilterSelf')),
            textField('dedupeSeconds', t('fieldDedupe'), '8', 'number'),
            textField('replyGapSec', t('fieldReplyGap'), '6', 'number'),
          ]),
        ], {
          petBridgeEnabled: draft.petBridgeEnabled, petBridgeUrl: draft.petBridgeUrl, petId: draft.petId,
          filterSelf: draft.filterSelf, dedupeSeconds: draft.dedupeSeconds, replyGapSec: draft.replyGapSec,
        }, 'link'),

        sectionCard('card-persona', t('sectionPersona'), '', [
          h('label', { key: 'p', className: 'wl-field' }, [
            h('span', { key: 'l', className: 'wl-field-label' }, t('fieldPersona')),
            h('textarea', {
              key: 'ta', className: 'wl-input wl-textarea', rows: 4,
              placeholder: '名字、称呼、说话方式、边界……',
              value: draft.persona ?? '',
              onChange: (e) => setField('persona', e.target.value),
            }),
          ]),
        ], { persona: draft.persona }, 'persona'),
      ]);

      /* ── 各页内容 ── */
      let body = null;

      if (tab === 'setup') {
        body = setupBody;
      } else if (tab === 'live') {
        body = h('div', { className: 'wl-live' }, [
          h('div', { key: 'composer', className: 'wl-composer' }, [
            h('input', {
              key: 'input', className: 'wl-input', value: draft.sayText ?? '',
              placeholder: t('sayPlaceholder'),
              onChange: (e) => setField('sayText', e.target.value),
              onKeyDown: (e) => { if (e.key === 'Enter' && !e.nativeEvent?.isComposing) { e.preventDefault(); onSay(); } },
            }),
            h('button', { key: 'send', type: 'button', className: 'wl-btn primary', disabled: busy !== '' || !(draft.sayText ?? '').trim(), onClick: onSay }, busy === 'say' ? '…' : t('sayButton')),
          ]),
          h('p', { key: 'hint', className: 'wl-hint' }, t('sayHint')),
          h('div', { key: 'feed', ref: feedRef, className: 'wl-feed' }, events.length
            ? events.map((row, index) => h(EventRow, { key: `${row.ts}-${index}`, row, t }))
            : h('p', { key: 'none', className: 'wl-muted' }, t('noEvents'))),
        ]);
      } else if (tab === 'prepare') {
        const required = diagnose?.checks?.filter((item) => !item.optional) ?? [];
        const optional = diagnose?.checks?.filter((item) => item.optional) ?? [];
        body = h('div', { className: 'wl-prepare' }, [
          h('p', { key: 'hint', className: 'wl-hint' }, t('prepareHint')),
          h('div', { key: 'actions', className: 'wl-actions' }, [
            h('button', {
              key: 'stage', type: 'button', className: 'wl-btn primary', disabled: busy !== '',
              onClick: async () => { const r = await run('stage', 'stage'); if (r) { flash(t('stageDone')); reloadSetup(); } },
            }, t('stageBtn')),
            h('button', {
              key: 'watch', type: 'button', className: `wl-btn ${watch?.running ? 'active' : ''}`,
              disabled: busy !== '' || !session,
              onClick: () => run('watch', 'watch', { step: watch?.running ? 'stop' : 'start' }),
            }, watch?.running ? t('watchStop') : t('watchStart')),
            h('button', { key: 'diag', type: 'button', className: 'wl-btn', disabled: !diagnose, onClick: reloadSetup }, t('diagnoseBtn')),
          ]),
          diagnose ? h('p', { key: 'sum', className: 'wl-summary' }, fill(t('prepareSummary'), diagnose.summary)) : null,
          h('div', { key: 'groups', className: 'wl-check-groups' }, [
            required.length ? h('div', { key: 'req', className: 'wl-check-group' }, [
              h('div', { key: 'gh', className: 'wl-check-group-title' }, t('groupRequired')),
              h('div', { key: 'list', className: 'wl-checks' }, required.map(checkRow)),
            ]) : null,
            optional.length ? h('div', { key: 'opt', className: 'wl-check-group' }, [
              h('div', { key: 'gh', className: 'wl-check-group-title' }, t('groupOptional')),
              h('div', { key: 'list', className: 'wl-checks' }, optional.map(checkRow)),
            ]) : null,
          ]),
        ]);
      } else if (tab === 'candidates') {
        const renderCand = (row) => {
          const statusLabel = row.status === 'pending' ? t('candPending') : row.status === 'committed' ? t('candCommitted') : t('candRejected');
          const importance = Math.round((row.importance ?? 0.6) * 100);
          return h('div', { key: row.id, className: `wl-cand ${row.status}` }, [
            h('div', { key: 'head', className: 'wl-cand-head' }, [
              h('span', { key: 'k', className: `wl-badge ${row.status}` }, statusLabel),
              h('span', { key: 'meta', className: 'wl-cand-meta' }, `${row.kind || 'observation'} · ${fmtDay(row.createdAt)}`),
              h('span', { key: 'imp', className: 'wl-cand-imp' }, `${t('candImportance')} ${importance}%`),
            ]),
            h('div', { key: 'bar', className: 'wl-imp-bar' }, h('span', { style: { width: `${importance}%` } })),
            h('p', { key: 'text', className: 'wl-cand-text' }, row.text),
            row.reason ? h('p', { key: 'reason', className: 'wl-muted' }, `↳ ${row.reason}`) : null,
            row.status === 'pending' ? h('div', { key: 'actions', className: 'wl-actions' }, [
              h('button', { key: 'keep', type: 'button', className: 'wl-btn primary sm', disabled: busy !== '', onClick: () => run(`cand-${row.id}`, 'candidate', { id: row.id, decision: 'commit' }) }, t('candCommit')),
              h('button', { key: 'drop', type: 'button', className: 'wl-btn sm', disabled: busy !== '', onClick: () => run(`cand-${row.id}`, 'candidate', { id: row.id, decision: 'reject' }) }, t('candReject')),
            ]) : null,
          ]);
        };
        body = h('div', { className: 'wl-cands' }, [
          h('p', { key: 'note', className: 'wl-hint' }, t('candNote')),
          !candidates.length
            ? h('div', { key: 'empty', className: 'wl-empty' }, t('candEmpty'))
            : h('div', { key: 'list' }, [
                pendingCands.length ? h('div', { key: 'pg', className: 'wl-cand-group' }, [
                  h('div', { key: 'gh', className: 'wl-check-group-title' }, `${t('candPending')} · ${pendingCands.length}`),
                  pendingCands.map(renderCand),
                ]) : null,
                doneCands.length ? h('div', { key: 'dg', className: 'wl-cand-group' }, [
                  h('div', { key: 'gh', className: 'wl-check-group-title' }, `${t('candGroupDone')} · ${doneCands.length}`),
                  doneCands.map(renderCand),
                ]) : null,
              ]),
        ]);
      } else {
        const kind = tab;
        const current = doc.kind === kind ? doc : null;
        const meta = state?.docs?.[kind];
        body = h('div', { className: 'wl-docpage' }, [
          h('div', { key: 'bar', className: 'wl-toolbar' }, [
            h('span', { key: 'meta', className: 'wl-muted' }, meta ? fill(t('docChars'), { chars: meta.chars, time: fmtDay(meta.updatedAt) }) : ''),
            h('button', { key: 'reload', type: 'button', className: 'wl-btn sm', onClick: () => setDocTick((v) => v + 1) }, t('refresh')),
          ]),
          !current || current.loading
            ? h('p', { key: 'loading', className: 'wl-muted' }, t('loading'))
            : current.error
              ? h('div', { key: 'err', className: 'wl-error' }, [
                  h('span', {}, `${t('failed')}：${current.error}`),
                  h('button', { key: 'retry', type: 'button', className: 'wl-btn sm', onClick: () => setDocTick((v) => v + 1) }, t('retry')),
                ])
              : h('pre', { key: 'doc', className: 'wl-doc' }, current.text || t('emptyDoc')),
        ]);
      }

      return h('div', { className: 'wl-root' }, [
        notice ? h('div', { key: 'notice', className: `wl-notice ${notice.type}` }, [
          h('span', { key: 'msg' }, notice.msg),
          h('button', { key: 'x', type: 'button', className: 'wl-notice-x', 'aria-label': '关闭', onClick: () => setNotice(null) }, '×'),
        ]) : null,
        topbar,
        overview,
        error ? h('div', { key: 'err', className: 'wl-error' }, `${t('failed')}：${error}`) : null,
        tabRow,
        h('div', { key: 'body', className: 'wl-body', role: 'tabpanel' }, body),
        h('p', { key: 'foot', className: 'wl-foot' }, t('hint')),
      ]);
    }

    /* ── 样式 ─────────────────────────────────────────────── */

    const CSS = `
.wl-root{height:100%;overflow:auto;box-sizing:border-box;padding:18px 22px 36px;color:var(--dsw-alias-label-primary,#1f2329);background:var(--dsw-alias-bg-base,#fff);font:13px/1.55 "Segoe UI","Microsoft YaHei",system-ui,sans-serif;display:flex;flex-direction:column;gap:14px}
.wl-topbar{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.wl-brand{display:flex;align-items:center;gap:10px;min-width:0}
.wl-title{margin:0;font-size:17px;font-weight:650;letter-spacing:.2px}
.wl-sub{margin:2px 0 0;color:var(--dsw-alias-label-secondary,#6b7280);font-size:11px}
.wl-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.wl-btn{appearance:none;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1f2329);border-radius:9px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer;line-height:1.5;display:inline-flex;align-items:center;gap:6px;transition:border-color .15s,color .15s,background .15s}
.wl-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary,#2f6fed);color:var(--dsw-alias-brand-primary,#2f6fed)}
.wl-btn.primary{background:var(--dsw-alias-brand-primary,#2f6fed);border-color:var(--dsw-alias-brand-primary,#2f6fed);color:#fff}
.wl-btn.primary:hover:not(:disabled){filter:brightness(1.06);color:#fff}
.wl-btn.danger{background:var(--dsw-alias-state-error-primary,#d33);border-color:var(--dsw-alias-state-error-primary,#d33);color:#fff}
.wl-btn.danger:hover:not(:disabled){filter:brightness(1.05);color:#fff}
.wl-btn.active{border-color:var(--dsw-alias-brand-primary,#2f6fed);color:var(--dsw-alias-brand-primary,#2f6fed);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2f6fed) 8%,transparent)}
.wl-btn.sm{padding:4px 10px;font-size:11px;border-radius:8px}
.wl-btn.icon-only{padding:6px 8px}
.wl-btn:disabled{opacity:.45;cursor:not-allowed}
.wl-btn:focus-visible,.wl-tab:focus-visible,.wl-input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#2f6fed);outline-offset:2px}

.wl-overview{display:flex;align-items:stretch;gap:12px;flex-wrap:wrap;padding:12px 14px;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:14px}
.wl-status{display:flex;align-items:center;gap:10px;padding-right:14px;border-right:1px solid var(--dsw-alias-border-l1,#e5e7eb)}
.wl-dot{width:10px;height:10px;border-radius:999px;background:var(--dsw-alias-state-idle-primary,#9ca3af);flex:none}
.wl-status.live .wl-dot{background:var(--dsw-alias-state-success-primary,#15803d);box-shadow:0 0 0 4px color-mix(in srgb,var(--dsw-alias-state-success-primary,#15803d) 18%,transparent)}
.wl-status-title{font-size:13px;font-weight:600}
.wl-status-meta{font-size:11px;color:var(--dsw-alias-label-secondary,#6b7280);margin-top:1px}
.wl-stats{display:flex;gap:10px}
.wl-stat{min-width:64px;padding:4px 12px;border-radius:10px;background:var(--dsw-alias-bg-layer-2,#f7f8fa);display:flex;flex-direction:column;align-items:center}
.wl-stat-value{font-size:18px;font-weight:650;font-variant-numeric:tabular-nums}
.wl-stat-label{font-size:10px;color:var(--dsw-alias-label-secondary,#6b7280)}
.wl-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
.wl-chip{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f7f8fa);border-radius:999px;padding:2px 9px;font-size:11px;color:var(--dsw-alias-label-secondary,#6b7280)}
.wl-chip.on{color:var(--dsw-alias-brand-primary,#2f6fed);border-color:var(--dsw-alias-brand-primary,#2f6fed)}
.wl-chip.warn{color:var(--dsw-alias-state-warn-primary,#b45309);border-color:var(--dsw-alias-state-warn-primary,#b45309)}

.wl-tabs{display:flex;gap:2px;border-bottom:1px solid var(--dsw-alias-border-l1,#e5e7eb);overflow-x:auto}
.wl-tab{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);padding:8px 12px;border-bottom:2px solid transparent;font:inherit;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
.wl-tab.on{color:var(--dsw-alias-brand-primary,#2f6fed);border-bottom-color:var(--dsw-alias-brand-primary,#2f6fed);font-weight:600}
.wl-tab-badge{min-width:17px;height:17px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-brand-primary,#2f6fed);color:#fff;font-size:10px;display:inline-flex;align-items:center;justify-content:center}
.wl-body{min-height:180px;display:flex;flex-direction:column;gap:12px}

.wl-setup{display:flex;flex-direction:column;gap:14px}
.wl-card{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:14px;padding:14px 16px}
.wl-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:10px}
.wl-card-title{margin:0;font-size:14px;font-weight:600}
.wl-card-desc{margin:3px 0 0;color:var(--dsw-alias-label-secondary,#6b7280);font-size:11px;line-height:1.5}
.wl-card-body{display:flex;flex-direction:column;gap:10px}
.wl-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.wl-field{display:flex;flex-direction:column;gap:4px}
.wl-field.wl-check{flex-direction:row;align-items:center;gap:8px}
.wl-field.wl-check input{width:auto}
.wl-field-label{font-size:11px;color:var(--dsw-alias-label-secondary,#6b7280)}
.wl-input{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);color:inherit;border-radius:10px;padding:9px 11px;font:inherit;font-size:13px;width:100%}
.wl-textarea{resize:vertical;font-family:inherit;line-height:1.6}
.wl-cred-state{font-size:12px;border-radius:9px;padding:7px 10px}
.wl-cred-state.ok{color:var(--dsw-alias-state-success-primary,#15803d);background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#15803d) 10%,transparent)}
.wl-cred-state.warn{color:var(--dsw-alias-state-warn-primary,#b45309);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#b45309) 10%,transparent)}

.wl-summary{margin:2px 0;color:var(--dsw-alias-label-secondary,#6b7280);font-size:12px}
.wl-check-groups{display:flex;flex-direction:column;gap:14px}
.wl-check-group-title{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary,#6b7280);margin-bottom:6px}
.wl-checks{display:flex;flex-direction:column;gap:6px}
.wl-check{display:grid;grid-template-columns:22px 1fr auto;gap:4px 10px;padding:9px 11px;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#fff);font-size:12px;align-items:center}
.wl-check-mark{font-weight:700;text-align:center;line-height:1.5}
.wl-check.ok .wl-check-mark{color:var(--dsw-alias-state-success-primary,#15803d)}
.wl-check.warn .wl-check-mark{color:var(--dsw-alias-state-warn-primary,#b45309)}
.wl-check.fail .wl-check-mark{color:var(--dsw-alias-state-error-primary,#d33)}
.wl-check-main{min-width:0}
.wl-check-label{font-weight:600;display:flex;align-items:center;gap:8px}
.wl-check-tag{font-size:10px;font-weight:500;border-radius:999px;padding:0 7px}
.wl-check-tag.req{color:var(--dsw-alias-state-error-primary,#d33);border:1px solid currentColor}
.wl-check-tag.opt{color:var(--dsw-alias-label-secondary,#6b7280);border:1px solid var(--dsw-alias-border-l1,#e5e7eb)}
.wl-check-detail{color:var(--dsw-alias-label-secondary,#6b7280);word-break:break-word;font-size:11px;margin-top:1px}
.wl-check-hint{color:var(--dsw-alias-state-warn-primary,#b45309);font-size:11px;margin-top:2px}

.wl-live{display:flex;flex-direction:column;gap:8px}
.wl-composer{display:flex;gap:8px;align-items:center}
.wl-hint{margin:0;color:var(--dsw-alias-label-secondary,#6b7280);font-size:11px;line-height:1.5}
.wl-feed{display:flex;flex-direction:column;gap:8px;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);border-radius:12px;padding:10px;background:var(--dsw-alias-bg-layer-1,#fff);max-height:52vh;overflow:auto}
.wl-msg{border-radius:10px;padding:8px 10px;background:var(--dsw-alias-bg-layer-2,#f7f8fa)}
.wl-msg-head{display:flex;align-items:center;gap:8px;margin-bottom:3px}
.wl-msg-kind{font-size:10px;color:var(--dsw-alias-label-secondary,#6b7280);border:1px solid var(--dsw-alias-border-l1,#e5e7eb);border-radius:999px;padding:0 7px}
.wl-msg-time{font-size:10px;color:var(--dsw-alias-label-secondary,#9ca3af);font-variant-numeric:tabular-nums}
.wl-msg-body{min-width:0;word-break:break-word;font-size:13px;line-height:1.55}
.wl-msg-say{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2f6fed) 9%,transparent)}
.wl-msg-say .wl-msg-kind{color:var(--dsw-alias-brand-primary,#2f6fed);border-color:var(--dsw-alias-brand-primary,#2f6fed)}
.wl-msg-say .wl-msg-body{color:var(--dsw-alias-brand-primary,#2f6fed)}
.wl-msg-note{background:color-mix(in srgb,#f5c66b 14%,transparent)}
.wl-msg-mood{background:color-mix(in srgb,#a78bfa 14%,transparent)}
.wl-sys{display:flex;align-items:center;gap:10px;color:var(--dsw-alias-label-secondary,#9ca3af);font-size:11px}
.wl-sys::before,.wl-sys::after{content:"";height:1px;flex:1;background:var(--dsw-alias-border-l1,#e5e7eb)}
.wl-sys-time{font-variant-numeric:tabular-nums}

.wl-prepare{display:flex;flex-direction:column;gap:10px}

.wl-cands{display:flex;flex-direction:column;gap:10px}
.wl-cand-group{display:flex;flex-direction:column;gap:8px}
.wl-cand{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:12px;padding:11px 13px}
.wl-cand.rejected{opacity:.62}
.wl-cand-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.wl-badge{font-size:10px;border-radius:999px;padding:1px 8px;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);color:var(--dsw-alias-label-secondary,#6b7280)}
.wl-badge.pending{color:var(--dsw-alias-state-warn-primary,#b45309);border-color:var(--dsw-alias-state-warn-primary,#b45309)}
.wl-badge.committed{color:var(--dsw-alias-state-success-primary,#15803d);border-color:var(--dsw-alias-state-success-primary,#15803d)}
.wl-badge.rejected{color:var(--dsw-alias-state-error-primary,#d33);border-color:var(--dsw-alias-state-error-primary,#d33)}
.wl-cand-meta{color:var(--dsw-alias-label-secondary,#6b7280);font-size:11px}
.wl-cand-imp{margin-left:auto;font-size:11px;color:var(--dsw-alias-label-secondary,#6b7280)}
.wl-imp-bar{height:4px;border-radius:999px;background:var(--dsw-alias-bg-layer-2,#f7f8fa);margin:7px 0 4px;overflow:hidden}
.wl-imp-bar span{display:block;height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary,#2f6fed)}
.wl-cand-text{margin:6px 0 4px;font-size:13px;line-height:1.55;word-break:break-word}
.wl-cand .wl-actions{margin-top:8px}

.wl-docpage{display:flex;flex-direction:column;gap:8px}
.wl-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.wl-doc{margin:0;white-space:pre-wrap;word-break:break-word;background:var(--dsw-alias-bg-layer-2,#f7f8fa);border:1px solid var(--dsw-alias-border-l1,#e5e7eb);border-radius:12px;padding:14px 16px;font:12px/1.7 "Cascadia Code","Consolas","Microsoft YaHei",monospace;max-height:58vh;overflow:auto}

.wl-empty{border:1px dashed var(--dsw-alias-border-l2,#d1d5db);border-radius:14px;padding:30px 22px;text-align:center;color:var(--dsw-alias-label-secondary,#6b7280);font-size:12px;line-height:1.6}
.wl-muted{color:var(--dsw-alias-label-secondary,#6b7280);font-size:11px;margin:4px 0}
.wl-error{border:1px solid var(--dsw-alias-state-error-primary,#d33);color:var(--dsw-alias-state-error-primary,#d33);border-radius:10px;padding:8px 11px;font-size:12px;word-break:break-word;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.wl-foot{margin:6px 0 0;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1,#e5e7eb);color:var(--dsw-alias-label-secondary,#6b7280);font-size:11px;line-height:1.6}
.wl-notice{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-overlay,#fff);border-radius:10px;padding:8px 11px;font-size:12px;box-shadow:0 2px 12px rgba(0,0,0,.08);word-break:break-word}
.wl-notice.success{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#15803d) 40%,transparent);color:var(--dsw-alias-state-success-primary,#15803d)}
.wl-notice.error{border-color:var(--dsw-alias-state-error-primary,#d33);color:var(--dsw-alias-state-error-primary,#d33)}
.wl-notice.warn{border-color:var(--dsw-alias-state-warn-primary,#b45309);color:var(--dsw-alias-state-warn-primary,#b45309)}
.wl-notice-x{margin-left:auto;appearance:none;border:0;background:transparent;color:inherit;cursor:pointer;font-size:15px;line-height:1;padding:2px 4px;border-radius:6px}
.wl-notice-x:hover{background:rgba(127,127,127,.12)}

@media (prefers-reduced-motion: reduce){.wl-btn,.wl-tab{transition:none}}
`;

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const zh = ctx.locale.register(NS, 'zh', DICT.zh);
          const en = ctx.locale.register(NS, 'en', DICT.en);
          return () => { en(); zh(); };
        }, 'whale-live: locale');

        ctx.effect(() => {
          const style = document.createElement('style');
          style.id = 'dsh-whale-liver-style';
          style.textContent = CSS;
          document.head.appendChild(style);
          return () => style.remove();
        }, 'whale-live: style');

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'whale-live',
          order: 7,
          label: () => ctx.locale.bind(NS)('navLabel'),
        }, (owner) => h(WhaleIcon, { size: owner?.size ?? 18, active: owner?.active === true })));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'whale-live',
        }, () => h(Panel, { ctx })));
      },
    };
  },
});
