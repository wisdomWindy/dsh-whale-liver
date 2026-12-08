/**
 * dsh-whale-liver · 直播台面板（一键开播向导版）
 *
 * 后端契约：API 前缀 /api/whale-live；配置经面板填写并落到 <dataDir>/config.json，
 * 不再要求手改 yml。本文件只做前端呈现。
 *
 * 渲染器契约：
 *   window.__ModuleLoader__.load({ id, factory(require) })
 *   ctx.slots.inject('sidebar.panellist', …) / ctx.slots.inject('main', …)
 *
 * 代码组织：可独立的纯算法 / 数据 / 样式 / 工具与子组件拆为同级 chunk
 *   client.qrcode.js · client.locale.js · client.theme.js · client.widgets.js
 * 主入口在 apply 内经 require.async 异步物化后再注册面板。
 */
window.__ModuleLoader__.load({
  id: 'dsh-whale-liver',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const API = '/api/whale-live';
    const NS = 'dsh-whale-liver';

    /* ── 异步 chunk 绑定：apply 物化 chunk 后填充，Panel 渲染时才读取 ── */
    let renderQrSvg;
    let VOICE_PRESETS, DICT, CSS;
    let WhaleIcon, IconGlyph, EventRow;
    let fill, fmtTime, fmtDay, fmtDuration, getJson, postAction, postConfig;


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
      const [qr, setQr] = useState({ qrcodeKey: '', url: '', status: 'idle', message: '' });
      const [roomInfo, setRoomInfo] = useState(null);
      const qrTimer = useRef(null);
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

      const flash = useCallback((message, type = 'success') => {
        setNotice({ type, msg: message });
        setTimeout(() => { if (alive.current) setNotice(null); }, 3200);
      }, []);

      const stopQrPolling = useCallback(() => {
        if (qrTimer.current) { clearInterval(qrTimer.current); qrTimer.current = null; }
      }, []);

      const config = setup?.config ?? state?.config ?? {};

      const loadRoomInfo = useCallback(async () => {
        if (!config.roomId) { setRoomInfo(null); return; }
        try {
          const data = await getJson('/room');
          if (alive.current) setRoomInfo(data);
        } catch { /* 拉不到不打断 */ }
      }, [config.roomId]);

      const pollQr = useCallback(async (key) => {
        try {
          const data = await getJson(`/bili/qrcode/status?qrcode_key=${encodeURIComponent(key)}`);
          if (!alive.current) return;
          if (data.status === 'success') {
            stopQrPolling();
            setQr((prev) => ({ ...prev, status: 'success', message: data.message || t('qrSuccess') }));
            reloadSetup();
            reloadState();
            loadRoomInfo();
            flash(t('qrSuccess'), 'success');
          } else if (data.status === 'expired' || data.status === 'error') {
            stopQrPolling();
            setQr((prev) => ({ ...prev, status: data.status, message: data.message || '' }));
          } else {
            setQr((prev) => ({ ...prev, message: data.message || '' }));
          }
        } catch { /* 单次轮询失败，下一轮再试 */ }
      }, [reloadSetup, reloadState, loadRoomInfo, stopQrPolling, flash, t]);

      const loadQr = useCallback(async () => {
        stopQrPolling();
        setQr((prev) => ({ ...prev, status: 'loading', message: '' }));
        try {
          const data = await getJson('/bili/qrcode');
          if (!alive.current) return;
          setQr({ qrcodeKey: data.qrcode_key, url: data.url, status: 'waiting', message: t('qrWaiting') });
          stopQrPolling();
          qrTimer.current = setInterval(() => pollQr(data.qrcode_key), 2500);
        } catch (cause) {
          if (alive.current) setQr({ qrcodeKey: '', url: '', status: 'error', message: cause instanceof Error ? cause.message : String(cause) });
        }
      }, [pollQr, stopQrPolling, t]);

      useEffect(() => () => { stopQrPolling(); }, [stopQrPolling]);

      useEffect(() => { loadRoomInfo(); }, [loadRoomInfo]);

      useEffect(() => {
        if (tab !== 'setup') { stopQrPolling(); return; }
        if (config.hasCredentialFile) return;
        if (qr.status === 'idle' || qr.status === 'error' || qr.status === 'expired') loadQr();
      }, [tab, config.hasCredentialFile, qr.status, loadQr, stopQrPolling]);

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
      const diagnose = setup?.diagnose ?? null;
      const candidates = state?.candidates ?? [];
      const pending = state?.pendingCount ?? 0;
      const events = state?.recent ?? [];
      const voice = state?.voice ?? {};
      const avatar = state?.avatar ?? null;
      const watch = state?.watch ?? null;
      const danmaku = state?.danmaku ?? {};
      const pet = state?.pet ?? null;
      const pyResolved = state?.pythonResolved ?? null;
      const PY_SOURCE = { system: '系统 Python', venv: '内置 .venv', config: '手动配置', none: '未检测到' };

      const blockingFailed = diagnose?.summary?.blockingFailed ?? 0;
      const canStart = !session && blockingFailed === 0;

      const pendingCands = candidates.filter((item) => item.status === 'pending')
        .slice().sort((a, b) => (b.importance ?? 0.6) - (a.importance ?? 0.6));
      const doneCands = candidates.filter((item) => item.status !== 'pending');

      /* ── 表单字段控件 ── */
      const setField = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

      const textField = (key, label, placeholder, type = 'text', readOnly = false) => h('label', { key, className: 'wl-field' }, [
        h('span', { key: 'l', className: 'wl-field-label' }, label),
        h('input', {
          key: 'i', type, className: 'wl-input', value: draft[key] ?? '',
          placeholder, readOnly, onChange: (e) => setField(key, e.target.value),
        }),
      ]);

      const pathField = (key, label, placeholder, mode) => {
        const picking = busy === `pick-${key}`;
        async function onBrowse() {
          setBusy(`pick-${key}`);
          try {
            const result = await postAction('pick-path', { mode, title: label });
            if (result?.picked?.path) setField(key, result.picked.path);
          } catch (cause) {
            flash(`${t('pickFailed')}：${cause instanceof Error ? cause.message : String(cause)}`, 'error');
          } finally {
            setBusy('');
          }
        }
        return h('label', { key, className: 'wl-field wl-path' }, [
          h('span', { key: 'l', className: 'wl-field-label' }, label),
          h('span', { key: 'row', className: 'wl-path-row' }, [
            h('input', {
              key: 'i', type: 'text', className: 'wl-input', value: draft[key] ?? '',
              placeholder, readOnly: true, onChange: (e) => setField(key, e.target.value),
            }),
            h('button', { key: 'b', type: 'button', className: 'wl-btn sm', disabled: picking, onClick: onBrowse }, picking ? '…' : t('browse')),
          ]),
        ]);
      };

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

      const renderCredQr = () => {
        if (config.hasCredentialFile) {
          return h('div', { key: 'cred', className: 'wl-qr-row' }, [
            h('button', { key: 're', type: 'button', className: 'wl-btn sm', onClick: loadQr }, t('qrReauth')),
          ]);
        }
        if (qr.status === 'loading') {
          return h('div', { key: 'cred', className: 'wl-qr-status' }, t('qrLoading'));
        }
        if (qr.status === 'waiting' && qr.url) {
          return h('div', { key: 'cred', className: 'wl-qr' }, [
            h('div', { key: 'box', className: 'wl-qr-box', dangerouslySetInnerHTML: { __html: renderQrSvg(qr.url, 180) } }),
            h('div', { key: 'msg', className: 'wl-qr-msg' }, qr.message || t('qrWaiting')),
            h('div', { key: 'tip', className: 'wl-muted' }, t('qrScanTip')),
            h('button', { key: 'rl', type: 'button', className: 'wl-btn sm', onClick: loadQr }, t('qrReload')),
          ]);
        }
        return h('div', { key: 'cred', className: 'wl-qr' }, [
          h('div', { key: 'msg', className: 'wl-qr-msg wl-qr-msg-warn' }, qr.message || t('qrExpired')),
          h('button', { key: 're', type: 'button', className: 'wl-btn sm', onClick: loadQr }, t('qrRetry')),
        ]);
      };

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
      const setupBody = h('div', { className: 'wl-setup' }, [
        h('p', { key: 'desc', className: 'wl-hint' }, t('setupDesc')),

        sectionCard('card-room', t('sectionRoom'), '', [
          h('div', { key: 'row', className: 'wl-fields' }, [
            textField('roomId', t('fieldRoomId'), '例如 1234567', 'number', true),
            textField('roomName', t('fieldRoomName'), '直播标题（可选）', '', true),
          ]),
          roomInfo ? h('div', { key: 'info', className: 'wl-room-info' }, [
            h('div', { key: 'title', className: 'wl-room-info-title' }, roomInfo.title || '（无标题）'),
            h('div', { key: 'meta', className: 'wl-muted' }, [
              `${t('roomOwner')} ${roomInfo.owner ?? '—'}`,
              `${t('roomOnline')} ${roomInfo.online ?? 0}`,
              roomInfo.area || '—',
              roomInfo.liveStatus ? t('roomLive') : t('roomOffline'),
            ].join(' · ')),
          ]) : null,
        ], { roomId: draft.roomId, roomName: draft.roomName }, 'room'),

        sectionCard('card-cred', t('sectionCred'), t('credHint'), [
          config.hasCredentialFile
            ? h('div', { key: 'state', className: 'wl-cred-state ok' }, t('credSaved'))
            : qr.status === 'success'
              ? h('div', { key: 'state', className: 'wl-cred-state ok' }, t('qrSuccess'))
              : null,
          renderCredQr(),
        ], null, 'cred'),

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
            textField('ttsCommand', t('fieldTtsCommand'), '可选：留空自动用内置脚本与已探测 Python'),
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
          ]) : h('label', { key: 'py', className: 'wl-field' }, [
            h('span', { key: 'l', className: 'wl-field-label' }, t('fieldPython')),
            h('input', {
              key: 'i', className: 'wl-input', value: draft.pythonPath ?? '',
              placeholder: 'python.exe 完整路径', onChange: (e) => setField('pythonPath', e.target.value),
            }),
            pyResolved?.path ? h('span', { key: 'auto', className: 'wl-muted' }, `${t('pythonAuto')}：${pyResolved.path}（${PY_SOURCE[pyResolved.source] || pyResolved.source}）`) : null,
          ]),
        ], {
          ttsBackend: draft.ttsBackend, voice: draft.voice, rate: draft.rate, pitch: draft.pitch,
          pythonPath: draft.pythonPath, ttsCommand: draft.ttsCommand, ttsArgs: draft.ttsArgs,
          ttsStdin: draft.ttsStdin, ttsOutFormat: draft.ttsOutFormat,
          ttsModel: draft.ttsModel, ttsLanguage: draft.ttsLanguage, ttsInstruct: draft.ttsInstruct,
          ttsServerUrl: draft.ttsServerUrl, ttsServerPy: draft.ttsServerPy,
        }, 'voice'),

        sectionCard('card-gear', t('sectionGear'), '', [
          h('div', { key: 'row', className: 'wl-fields' }, [
            pathField('vtubeDir', t('fieldVtubeDir'), '嘴型驱动脚本目录', 'dir'),
            pathField('vtsPath', t('fieldVtsPath'), 'VTube Studio 程序路径', 'file'),
            pathField('obsPath', t('fieldObsPath'), 'obs64.exe 路径', 'file'),
            pathField('livehimePath', t('fieldLivehimePath'), 'livehime.exe 路径', 'file'),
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
        ], {
          vtubeDir: draft.vtubeDir, vtsPath: draft.vtsPath,
          obsPath: draft.obsPath, livehimePath: draft.livehimePath,
        }, 'gear'),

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
        session ? tabRow : null,
        h('div', { key: 'body', className: 'wl-body', role: 'tabpanel' }, body),
        h('p', { key: 'foot', className: 'wl-foot' }, t('hint')),
      ]);
    }

    return {
      inject: ['slots', 'locale'],
      async apply(ctx) {
        const [qr, locale, theme, widgets] = await Promise.all([
          require.async('./client.qrcode.js'),
          require.async('./client.locale.js'),
          require.async('./client.theme.js'),
          require.async('./client.widgets.js'),
        ]);
        renderQrSvg = qr.renderQrSvg;
        VOICE_PRESETS = locale.VOICE_PRESETS;
        DICT = locale.DICT;
        CSS = theme.CSS;
        ({ WhaleIcon, IconGlyph, EventRow, fill, fmtTime, fmtDay, fmtDuration, getJson, postAction, postConfig } = widgets);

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
