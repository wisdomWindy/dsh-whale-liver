/**
 * dsh-whale-liver · client.theme.js
 * 分包 chunk：蓝紫科技玻璃主题样式表（纯字符串）。
 */
window.__ModuleLoader__.load({
  id: 'dsh-whale-liver',
  chunk: 'client.theme.js',
  factory(require) {
    const CSS = `/* ── 蓝紫科技玻璃主题 ─────────────────────────────── */
.wl-root{
  --wl-bg-1:rgba(28,35,72,.55);
  --wl-bg-2:rgba(44,54,102,.42);
  --wl-line:rgba(139,160,255,.16);
  --wl-line-2:rgba(139,160,255,.32);
  --wl-text:#e9edff;
  --wl-text-2:#a3b0e0;
  --wl-text-3:#8695c8;
  --wl-brand:#6d8bff;
  --wl-brand-2:#a06bff;
  --wl-cyan:#38d6f0;
  --wl-grad:linear-gradient(135deg,#5b8cff 0%,#8b5cf6 55%,#c084fc 100%);
  --wl-glow:0 0 18px rgba(109,139,255,.35);
  --wl-danger:#ff5d7a;
  --wl-success:#34d399;
  --wl-warn:#fbbf5c;
  height:100%;overflow:auto;box-sizing:border-box;padding:20px 24px 40px;color:var(--wl-text);max-width:1100px;margin:0 auto;width:100%;
  background:
    radial-gradient(1200px 600px at 110% -10%,rgba(139,92,246,.22),transparent 60%),
    radial-gradient(900px 500px at -10% 20%,rgba(56,189,248,.16),transparent 55%),
    radial-gradient(800px 600px at 50% 120%,rgba(91,140,255,.18),transparent 60%),
    linear-gradient(160deg,#0b1028 0%,#0d1230 50%,#0a0e24 100%);
  background-attachment:fixed;
  font:13px/1.55 "Segoe UI","Microsoft YaHei",system-ui,sans-serif;
  display:flex;flex-direction:column;gap:16px;position:relative;
}
.wl-root::-webkit-scrollbar{width:9px;height:9px}
.wl-root::-webkit-scrollbar-thumb{background:rgba(139,160,255,.28);border-radius:999px;border:2px solid transparent;background-clip:padding-box}
.wl-root::-webkit-scrollbar-thumb:hover{background:rgba(139,160,255,.45);background-clip:padding-box}
.wl-root::-webkit-scrollbar-track{background:transparent}

.wl-topbar{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.wl-brand{display:flex;align-items:center;gap:10px;min-width:0}
.wl-title{margin:0;font-size:17px;font-weight:650;letter-spacing:.3px;background:var(--wl-grad);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 12px rgba(139,92,246,.35))}
.wl-sub{margin:2px 0 0;color:var(--wl-text-2);font-size:11px}
.wl-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}

/* ── 按钮：水晶玻璃 + 渐变 + 扫光 ── */
.wl-btn{position:relative;overflow:hidden;appearance:none;border:1px solid var(--wl-line-2);background:var(--wl-bg-2);backdrop-filter:blur(10px);color:var(--wl-text);border-radius:10px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer;line-height:1.5;display:inline-flex;align-items:center;gap:6px;transition:border-color .18s,color .18s,background .18s,box-shadow .18s,transform .12s}
.wl-btn::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(120deg,transparent 30%,rgba(255,255,255,.2) 50%,transparent 70%);transform:translateX(-130%);transition:transform .55s ease}
.wl-btn:hover:not(:disabled){border-color:var(--wl-brand);color:var(--wl-text);box-shadow:0 0 14px rgba(109,139,255,.25)}
.wl-btn:hover:not(:disabled)::after{transform:translateX(130%)}
.wl-btn:active:not(:disabled){transform:translateY(1px)}
.wl-btn.primary{background:var(--wl-grad);border-color:transparent;color:#fff;font-weight:600;box-shadow:var(--wl-glow),inset 0 1px 0 rgba(255,255,255,.2)}
.wl-btn.primary:hover:not(:disabled){filter:brightness(1.1);color:#fff;box-shadow:0 0 22px rgba(139,92,246,.45),inset 0 1px 0 rgba(255,255,255,.2)}
.wl-btn.danger{background:linear-gradient(135deg,#ff5d7a,#e0355f);border-color:transparent;color:#fff;box-shadow:0 0 16px rgba(255,93,122,.32),inset 0 1px 0 rgba(255,255,255,.18)}
.wl-btn.danger:hover:not(:disabled){filter:brightness(1.07);color:#fff}
.wl-btn.active{border-color:var(--wl-brand);color:var(--wl-text);background:color-mix(in srgb,var(--wl-brand) 16%,transparent);box-shadow:inset 0 0 12px rgba(109,139,255,.18)}
.wl-btn.sm{padding:4px 10px;font-size:11px;border-radius:8px}
.wl-btn.icon-only{padding:6px 8px}
.wl-btn:disabled{opacity:.42;cursor:not-allowed}
.wl-btn:focus-visible,.wl-tab:focus-visible,.wl-input:focus-visible{outline:2px solid var(--wl-brand);outline-offset:2px}

/* ── 概览面板 ── */
.wl-overview{display:flex;align-items:stretch;gap:12px;flex-wrap:wrap;padding:14px 16px;border:1px solid var(--wl-line);background:var(--wl-bg-1);backdrop-filter:blur(14px);border-radius:16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 10px 30px rgba(3,6,20,.35)}
.wl-status{display:flex;align-items:center;gap:10px;padding-right:14px;border-right:1px solid var(--wl-line)}
.wl-dot{width:10px;height:10px;border-radius:999px;background:var(--wl-text-3);flex:none}
.wl-status.live .wl-dot{background:var(--wl-cyan);box-shadow:0 0 10px var(--wl-cyan);animation:wl-pulse 1.8s ease-in-out infinite}
.wl-status-title{font-size:13px;font-weight:600}
.wl-status-meta{font-size:11px;color:var(--wl-text-2);margin-top:1px}
.wl-stats{display:flex;gap:10px}
.wl-stat{min-width:64px;padding:6px 12px;border-radius:10px;background:var(--wl-bg-2);border:1px solid var(--wl-line);display:flex;flex-direction:column;align-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
.wl-stat-value{font-size:18px;font-weight:650;font-variant-numeric:tabular-nums}
.wl-stat-label{font-size:10px;color:var(--wl-text-2)}
.wl-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
.wl-chip{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--wl-line-2);background:var(--wl-bg-2);border-radius:999px;padding:2px 9px;font-size:11px;color:var(--wl-text-2)}
.wl-chip.on{color:#c9d6ff;border-color:var(--wl-brand);background:color-mix(in srgb,var(--wl-brand) 16%,transparent);box-shadow:0 0 12px rgba(109,139,255,.22)}
.wl-chip.warn{color:var(--wl-warn);border-color:color-mix(in srgb,var(--wl-warn) 50%,transparent)}

/* ── 标签页：玻璃分段控件 ── */
.wl-tabs{display:flex;gap:4px;border-bottom:1px solid var(--wl-line);overflow-x:auto;background:color-mix(in srgb,var(--wl-bg-1) 70%,transparent);border:1px solid var(--wl-line);border-radius:14px;padding:4px;backdrop-filter:blur(10px)}
.wl-tab{appearance:none;border:0;background:transparent;color:var(--wl-text-2);padding:8px 12px;border-bottom:0;border-radius:10px;font:inherit;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;transition:color .15s,background .15s,box-shadow .15s}
.wl-tab.on{color:#fff;background:var(--wl-grad);font-weight:600;box-shadow:var(--wl-glow),inset 0 1px 0 rgba(255,255,255,.18)}
.wl-tab-badge{min-width:17px;height:17px;padding:0 5px;border-radius:999px;background:var(--wl-grad);color:#fff;font-size:10px;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 10px rgba(139,92,246,.4)}
.wl-body{min-height:180px;display:flex;flex-direction:column;gap:12px}

/* ── 卡片与表单 ── */
.wl-setup{display:flex;flex-direction:column;gap:14px}
.wl-card{border:1px solid var(--wl-line);background:var(--wl-bg-1);backdrop-filter:blur(14px);border-radius:16px;padding:16px 18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 10px 30px rgba(3,6,20,.32)}
.wl-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px}
.wl-card-title{margin:0;font-size:14px;font-weight:600;color:var(--wl-text);letter-spacing:.2px}
.wl-card-desc{margin:3px 0 0;color:var(--wl-text-2);font-size:11px;line-height:1.5}
.wl-card-body{display:flex;flex-direction:column;gap:12px}
.wl-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
.wl-field{display:flex;flex-direction:column;gap:5px}
.wl-field.wl-check{flex-direction:row;align-items:center;gap:8px}
.wl-field.wl-check input{width:auto;accent-color:var(--wl-brand)}
.wl-field-label{font-size:11px;color:var(--wl-text-2);font-weight:500}
.wl-input{box-sizing:border-box;border:1px solid var(--wl-line);background:rgba(13,18,44,.6);color:var(--wl-text);border-radius:10px;padding:10px 11px;font:inherit;font-size:13px;width:100%;transition:border-color .15s,box-shadow .15s;color-scheme:dark}
.wl-input::placeholder{color:var(--wl-text-3)}
.wl-input:hover:not(:disabled):not([readonly]){border-color:var(--wl-line-2)}
.wl-path-row{display:flex;gap:8px;align-items:center}
.wl-path-row .wl-input{flex:1;min-width:0}
.wl-path-row .wl-btn{flex:none}
.wl-input:focus{border-color:var(--wl-brand);box-shadow:0 0 0 3px rgba(109,139,255,.18),0 0 14px rgba(109,139,255,.22);outline:none}
.wl-input[readonly]{background:rgba(9,13,32,.5);color:var(--wl-text-2);cursor:default}
.wl-textarea{resize:vertical;font-family:inherit;line-height:1.6}
.wl-cred-state{font-size:12px;border-radius:9px;padding:7px 10px;border:1px solid transparent}
.wl-room-info{margin-top:10px;display:flex;flex-direction:column;gap:4px;padding:9px 11px;border:1px solid var(--wl-line);border-radius:10px;background:rgba(13,18,44,.4)}
.wl-room-info-title{font-size:13px;color:var(--wl-text);font-weight:600}
.wl-room-info .wl-muted{font-size:11px;color:var(--wl-text-2)}
.wl-cred-state.ok{color:var(--wl-success);background:color-mix(in srgb,var(--wl-success) 12%,transparent)}
.wl-cred-state.warn{color:var(--wl-warn);background:color-mix(in srgb,var(--wl-warn) 12%,transparent)}

/* ── 扫码二维码区 ── */
.wl-qr{display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 0}
.wl-qr-row{display:flex;justify-content:flex-start}
.wl-qr-box{background:#fff;border-radius:14px;padding:12px;line-height:0;box-shadow:0 0 22px rgba(139,92,246,.3),inset 0 0 0 1px rgba(139,160,255,.2)}
.wl-qr-box svg{display:block}
.wl-qr-msg{font-size:12px;color:var(--wl-text)}
.wl-qr-msg-warn{color:var(--wl-warn)}
.wl-qr-status{font-size:12px;color:var(--wl-text-2);padding:14px 0;text-align:center}

.wl-summary{margin:2px 0;color:var(--wl-text-2);font-size:12px}
.wl-check-groups{display:flex;flex-direction:column;gap:14px}
.wl-check-group-title{font-size:11px;font-weight:600;color:var(--wl-text-2);margin-bottom:6px}
.wl-checks{display:flex;flex-direction:column;gap:6px}
.wl-check{display:grid;grid-template-columns:22px 1fr auto;gap:4px 10px;padding:9px 11px;border:1px solid var(--wl-line);border-radius:12px;background:var(--wl-bg-1);backdrop-filter:blur(10px);font-size:12px;align-items:center}
.wl-check-mark{font-weight:700;text-align:center;line-height:1.5}
.wl-check.ok .wl-check-mark{color:var(--wl-success)}
.wl-check.warn .wl-check-mark{color:var(--wl-warn)}
.wl-check.fail .wl-check-mark{color:var(--wl-danger)}
.wl-check-main{min-width:0}
.wl-check-label{font-weight:600;display:flex;align-items:center;gap:8px}
.wl-check-tag{font-size:10px;font-weight:500;border-radius:999px;padding:0 7px}
.wl-check-tag.req{color:var(--wl-danger);border:1px solid currentColor}
.wl-check-tag.opt{color:var(--wl-text-2);border:1px solid var(--wl-line-2)}
.wl-check-detail{color:var(--wl-text-2);word-break:break-word;font-size:11px;margin-top:1px}
.wl-check-hint{color:var(--wl-warn);font-size:11px;margin-top:2px}

/* ── 流水 ── */
.wl-live{display:flex;flex-direction:column;gap:8px}
.wl-composer{display:flex;gap:8px;align-items:center}
.wl-hint{margin:0;color:var(--wl-text-2);font-size:11px;line-height:1.5}
.wl-feed{display:flex;flex-direction:column;gap:8px;border:1px solid var(--wl-line);border-radius:14px;padding:10px;background:var(--wl-bg-1);backdrop-filter:blur(12px);max-height:52vh;overflow:auto}
.wl-msg{border-radius:10px;padding:9px 11px;background:var(--wl-bg-2);border:1px solid var(--wl-line)}
.wl-msg-head{display:flex;align-items:center;gap:8px;margin-bottom:3px}
.wl-msg-kind{font-size:10px;color:var(--wl-text-2);border:1px solid var(--wl-line-2);border-radius:999px;padding:0 7px}
.wl-msg-time{font-size:10px;color:var(--wl-text-3);font-variant-numeric:tabular-nums}
.wl-msg-body{min-width:0;word-break:break-word;font-size:13px;line-height:1.55}
.wl-msg-say{background:color-mix(in srgb,var(--wl-brand) 14%,transparent);border-color:color-mix(in srgb,var(--wl-brand) 30%,transparent)}
.wl-msg-say .wl-msg-kind{color:#c9d6ff;border-color:var(--wl-brand)}
.wl-msg-say .wl-msg-body{color:#dce6ff}
.wl-msg-note{background:color-mix(in srgb,var(--wl-warn) 12%,transparent);border-color:color-mix(in srgb,var(--wl-warn) 22%,transparent)}
.wl-msg-mood{background:color-mix(in srgb,#a78bfa 16%,transparent);border-color:color-mix(in srgb,#a78bfa 28%,transparent)}
.wl-sys{display:flex;align-items:center;gap:10px;color:var(--wl-text-3);font-size:11px}
.wl-sys::before,.wl-sys::after{content:"";height:1px;flex:1;background:var(--wl-line)}
.wl-sys-time{font-variant-numeric:tabular-nums}

.wl-prepare{display:flex;flex-direction:column;gap:10px}

/* ── 候选 ── */
.wl-cands{display:flex;flex-direction:column;gap:10px}
.wl-cand-group{display:flex;flex-direction:column;gap:8px}
.wl-cand{border:1px solid var(--wl-line);background:var(--wl-bg-1);backdrop-filter:blur(12px);border-radius:14px;padding:11px 13px;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
.wl-cand.rejected{opacity:.62}
.wl-cand-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.wl-badge{font-size:10px;border-radius:999px;padding:1px 8px;border:1px solid var(--wl-line-2);color:var(--wl-text-2)}
.wl-badge.pending{color:var(--wl-warn);border-color:color-mix(in srgb,var(--wl-warn) 50%,transparent)}
.wl-badge.committed{color:var(--wl-success);border-color:color-mix(in srgb,var(--wl-success) 50%,transparent)}
.wl-badge.rejected{color:var(--wl-danger);border-color:color-mix(in srgb,var(--wl-danger) 50%,transparent)}
.wl-cand-meta{color:var(--wl-text-2);font-size:11px}
.wl-cand-imp{margin-left:auto;font-size:11px;color:var(--wl-text-2)}
.wl-imp-bar{height:4px;border-radius:999px;background:var(--wl-bg-2);margin:7px 0 4px;overflow:hidden}
.wl-imp-bar span{display:block;height:100%;border-radius:999px;background:var(--wl-grad);box-shadow:0 0 10px rgba(139,92,246,.5)}
.wl-cand-text{margin:6px 0 4px;font-size:13px;line-height:1.55;word-break:break-word}
.wl-cand .wl-actions{margin-top:8px}

.wl-docpage{display:flex;flex-direction:column;gap:8px}
.wl-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.wl-doc{margin:0;white-space:pre-wrap;word-break:break-word;background:rgba(13,18,44,.55);border:1px solid var(--wl-line);border-radius:14px;padding:14px 16px;font:12px/1.7 "Cascadia Code","Consolas","Microsoft YaHei",monospace;max-height:58vh;overflow:auto;color:var(--wl-text)}

.wl-empty{border:1px dashed var(--wl-line-2);border-radius:16px;padding:30px 22px;text-align:center;color:var(--wl-text-2);font-size:12px;line-height:1.6}
.wl-muted{color:var(--wl-text-2);font-size:11px;margin:4px 0}
.wl-error{border:1px solid color-mix(in srgb,var(--wl-danger) 50%,transparent);color:var(--wl-danger);border-radius:10px;padding:8px 11px;font-size:12px;word-break:break-word;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:color-mix(in srgb,var(--wl-danger) 10%,transparent)}
.wl-foot{margin:6px 0 0;padding-top:10px;border-top:1px solid var(--wl-line);color:var(--wl-text-2);font-size:11px;line-height:1.6}
.wl-notice{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;border:1px solid var(--wl-line-2);background:var(--wl-bg-1);backdrop-filter:blur(14px);border-radius:12px;padding:8px 11px;font-size:12px;box-shadow:0 6px 22px rgba(3,6,20,.4);word-break:break-word}
.wl-notice.success{border-color:color-mix(in srgb,var(--wl-success) 40%,transparent);color:var(--wl-success)}
.wl-notice.error{border-color:var(--wl-danger);color:var(--wl-danger)}
.wl-notice.warn{border-color:color-mix(in srgb,var(--wl-warn) 40%,transparent);color:var(--wl-warn)}
.wl-notice-x{margin-left:auto;appearance:none;border:0;background:transparent;color:inherit;cursor:pointer;font-size:15px;line-height:1;padding:2px 4px;border-radius:6px}
.wl-notice-x:hover{background:rgba(127,127,127,.18)}

@keyframes wl-pulse{0%,100%{box-shadow:0 0 8px rgba(56,214,240,.7),0 0 0 4px rgba(56,214,240,.16)}50%{box-shadow:0 0 16px rgba(56,214,240,.9),0 0 0 6px rgba(56,214,240,.05)}}

@media (prefers-reduced-motion: reduce){.wl-btn,.wl-tab{transition:none}.wl-status.live .wl-dot{animation:none}}
`;
    return { CSS };
  },
});
