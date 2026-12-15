// >>> paas shared (generated from ../shared.js; edit that file and run sync-shared.py)
// Shared UI helpers for the tab plugins. Tabs are loaded through a Blob URL and cannot import siblings,
// so sync-shared.py pastes this block at the top of every index.js. Use: root element gets class "paas".
const PAAS_CSS = `
.paas{--s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:20px;--s6:24px;--s8:32px;--s10:40px;--s12:48px;
--r-sm:6px;--r-md:8px;--r:10px;--r-lg:12px;--r-full:999px;
--fs-xs:12px;--fs-sm:13px;--fs-md:14px;--fs-lg:16px;--fs-xl:18px;--fs-2xl:24px;--fs-3xl:28px;
--font:Inter,ui-sans-serif,system-ui,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
--c-ok:rgb(var(--ok,19 116 54));--c-warn:rgb(var(--warn,154 74 7));--c-bad:rgb(var(--bad,185 28 28));--c-info:rgb(var(--info,109 40 217));--c-off:rgb(var(--off,75 85 99));
--t-ok:rgb(var(--ok,19 116 54)/.12);--t-warn:rgb(var(--warn,154 74 7)/.12);--t-bad:rgb(var(--bad,185 28 28)/.12);--t-info:rgb(var(--info,109 40 217)/.12);--t-off:rgb(var(--off,75 85 99)/.12);
--measure:72ch;--ease:cubic-bezier(.2,.7,.3,1);
font:var(--fs-md)/1.5 var(--font);color:hsl(var(--foreground));padding:var(--s4) var(--s8) var(--s10);max-width:1120px;margin:0 auto;box-sizing:border-box}
.paas *,.paas *::before,.paas *::after{box-sizing:border-box}
.paas,.paas-modal,.paas-toasts,.paas-menu{--ease-out:cubic-bezier(.23,1,.32,1);--d-press:120ms;--d-hover:120ms;--d-tooltip:150ms;--d-popover:180ms;--d-dialog:220ms;--d-toast:300ms;--d-list:180ms;--d-popover-out:125ms;--d-dialog-out:150ms;--d-toast-out:200ms;--d-list-out:120ms;
--e1:0 1px 2px rgb(30 27 75/.06);--e2:0 1px 2px rgb(30 27 75/.06),0 8px 24px -10px rgb(30 27 75/.18);--e3:0 2px 4px rgb(30 27 75/.06),0 24px 56px -16px rgb(30 27 75/.28);--shadow-sm:var(--e1);--shadow-md:var(--e2);
--tonal:color-mix(in srgb,hsl(var(--primary)) 12%,hsl(var(--card)));--tonal-h:color-mix(in srgb,hsl(var(--primary)) 18%,hsl(var(--card)));--tonal-fg:color-mix(in srgb,hsl(var(--primary)) 80%,hsl(var(--foreground)));
--tx2:color-mix(in srgb,hsl(var(--foreground)) 45%,hsl(var(--muted-foreground)));--border-strong:color-mix(in srgb,hsl(var(--foreground)) 14%,hsl(var(--border)));--well:hsl(var(--card));--spectrum:var(--paas-gradient,hsl(var(--primary)))}
.dark .paas,.dark .paas-modal,.dark .paas-toasts,.dark .paas-menu{--e1:inset 0 1px 0 rgb(255 255 255/.04);--e2:inset 0 1px 0 rgb(255 255 255/.05),0 10px 30px -12px rgb(0 0 0/.6);--e3:inset 0 1px 0 rgb(255 255 255/.06),0 0 0 1px rgb(0 0 0/.4),0 28px 64px -20px rgb(0 0 0/.75);
--tonal-fg:hsl(var(--primary));--border-strong:color-mix(in srgb,hsl(var(--primary)) 28%,hsl(var(--border)));--well:hsl(var(--background));
--t-ok:rgb(var(--ok)/.14);--t-warn:rgb(var(--warn)/.14);--t-bad:rgb(var(--bad)/.14);--t-info:rgb(var(--info)/.14);--t-off:rgb(var(--off)/.14)}
.paas table,.paas .kv,.paas .count,.paas .tile,.paas .pill,.paas .tag,.paas time,.paas .num{font-variant-numeric:tabular-nums}
.paas h2{font-size:20px;font-weight:600;line-height:26px;letter-spacing:-.015em;margin:0}
.paas h3{font-size:15px;font-weight:600;line-height:20px;letter-spacing:-.008em;margin:0}
.paas .sub{color:var(--tx2);font-size:13px;line-height:18px}
.paas .head{display:flex;gap:8px 16px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:0 0 10px;margin-bottom:16px;border-bottom:1px solid hsl(var(--border))}
.paas .head>div:first-child{min-width:0;flex:1 1 320px;display:flex;gap:4px 12px;flex-wrap:wrap;align-items:baseline}.paas .head .sub{margin-top:0;max-width:70ch}
.paas .head .actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.paas .row{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center}
.paas .spread{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.paas .card{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:12px;padding:16px 20px;margin-top:16px;box-shadow:var(--e1);transition:border-color .12s,box-shadow .12s}
@media (hover:hover){.paas .card[data-id]:hover,.paas .grid .item:hover{border-color:var(--border-strong);box-shadow:var(--e2)}}
.paas .grid .item.have{border-color:hsl(var(--primary));background:var(--tonal)}
.paas .sec-label{margin:32px 0 8px;font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));letter-spacing:.01em}
.paas .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:0 16px;border:1px solid transparent;border-radius:10px;font:600 13.5px/1.4 var(--font);cursor:pointer;color:#0B0D1A;background:var(--spectrum);box-shadow:inset 0 1px 0 rgb(255 255 255/.35),0 6px 16px -8px rgb(129 140 248/.55);transition:filter .12s,background-color .12s,border-color .12s,color .12s,transform var(--d-press) var(--ease-out)}
.dark .paas .btn{box-shadow:inset 0 1px 0 rgb(255 255 255/.35)}
@media (hover:hover){.paas .btn:hover:not(:disabled){filter:brightness(1.06)}}
.paas .btn:active:not(:disabled){transform:scale(.97)}
.paas .btn:is(.ghost,.link,.tonal,.danger){box-shadow:none}@media (hover:hover){.paas .btn:is(.ghost,.link,.tonal,.danger):hover:not(:disabled){filter:none}}
.paas .btn.tonal{background:var(--tonal);color:var(--tonal-fg);border-color:transparent}
@media (hover:hover){.paas .btn.tonal:hover:not(:disabled){background:var(--tonal-h)}}
.paas .btn.ghost{background:none;color:hsl(var(--foreground));border-color:hsl(var(--border));font-weight:500}
@media (hover:hover){.paas .btn.ghost:hover:not(:disabled){background:hsl(var(--accent))}}
.paas .btn.link{background:none;border-color:transparent;color:hsl(var(--primary));font-weight:500;padding:0 8px}
@media (hover:hover){.paas .btn.link:hover:not(:disabled){background:hsl(var(--accent))}}
.paas .btn.danger{background:none;color:var(--c-bad);border-color:color-mix(in srgb,var(--c-bad) 55%,transparent)}
@media (hover:hover){.paas .btn.danger:hover:not(:disabled){background:var(--t-bad)}}
.paas .btn.danger.solid{background:var(--c-bad);color:#fff;border-color:transparent}
.dark .paas .btn.danger.solid{color:hsl(232 28% 7%)}
.paas .btn.sm{min-height:30px;padding:0 12px;font-size:12.5px}
.paas .btn.link.sm{padding:0 8px}
.paas .btn:disabled,.paas .btn[aria-busy=true]{opacity:.55;cursor:not-allowed}
.paas .btn:not(.ghost):not(.link):not(.tonal):not(.danger):disabled{background:hsl(var(--accent));color:hsl(var(--muted-foreground));box-shadow:none;opacity:1}
.paas .btn[aria-busy=true]{cursor:progress}
.paas .btn svg,.paas .ico{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.paas .field{display:flex;flex-direction:column;gap:6px;margin:0 0 12px}
.paas .field>label{font-weight:500;font-size:13px}
.paas .field input,.paas .field select,.paas .field textarea{width:100%;min-height:36px;padding:7px 12px;border:1px solid hsl(var(--input));border-radius:10px;background:var(--well);color:inherit;font:inherit;transition:border-color .12s,box-shadow .12s}
@media (hover:hover){.paas :is(.field input,.field select,.field textarea,.search>input):hover:not(:focus):not(:disabled){border-color:var(--tx2)}}
.paas .field textarea{min-height:90px;resize:vertical}
.paas .field .hint{font-size:12px;color:hsl(var(--muted-foreground))}
.paas .field.invalid input,.paas .field.invalid select,.paas .field.invalid textarea,.paas .field.invalid input:focus-visible,.paas .field.invalid textarea:focus-visible,.paas .field.invalid select:focus-visible{border-color:var(--c-bad)}
.paas .field .error,.paas .form-actions .error,.paas .err{font-size:12px;color:var(--c-bad)}
.paas .field .error:not(:empty)::before{content:'\\25B2';font-size:9px;margin-right:6px;vertical-align:1px}
.paas .tag,.paas .badge{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:500;line-height:18px;border-radius:6px;padding:0 7px;color:var(--tx2);background:none;border:1px solid hsl(var(--border));white-space:nowrap}
.paas .tags{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.paas .pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;line-height:22px;min-height:22px;border-radius:999px;padding:0 8px;letter-spacing:.01em;white-space:nowrap;color:hsl(var(--foreground));background:hsl(var(--muted))}
.paas .pill::before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}
.paas .pill.ok{color:var(--c-ok);background:var(--t-ok)}
.paas .pill.warn{color:var(--c-warn);background:var(--t-warn)}.paas .pill.warn::before{border-radius:2px}
.paas .pill.fail,.paas .pill.bad{color:var(--c-bad);background:var(--t-bad)}.paas .pill.fail::before,.paas .pill.bad::before{border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%)}
.paas .pill.info{color:var(--c-info);background:var(--t-info)}
.paas .pill.off{color:var(--c-off);background:var(--t-off)}.paas .pill.off::before{background:none;border:1.5px solid currentColor}
.paas .pill.plain::before{display:none}
.paas .table-wrap{overflow:auto;max-height:min(60vh,560px);-webkit-overflow-scrolling:touch}
.paas table{width:100%;border-collapse:collapse;font-size:14px}
.paas th,.paas td{padding:9px 12px;text-align:left;border-bottom:1px solid hsl(var(--border));vertical-align:middle}
.paas th{position:sticky;top:0;z-index:1;background:hsl(var(--card));color:hsl(var(--muted-foreground));font-weight:600;font-size:12px;letter-spacing:.01em;white-space:nowrap;border-bottom-color:var(--border-strong)}
.paas tr:last-child td{border-bottom:0}
.paas th.n,.paas td.n{text-align:right;font-variant-numeric:tabular-nums}
.paas .seg{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border:1px solid hsl(var(--border));border-radius:10px;padding:3px;background:hsl(var(--background));width:max-content;max-width:100%}
.paas .seg::-webkit-scrollbar,.paas .subtabs::-webkit-scrollbar{display:none}
.paas .seg button{flex:none;min-height:30px;padding:0 14px;border:0;border-radius:8px;background:none;color:var(--tx2);font:500 13px/1.4 var(--font);transition:color .12s,background-color .12s;cursor:pointer;white-space:nowrap}
@media (hover:hover){.paas .seg button:hover{color:hsl(var(--foreground))}}
.paas .seg button[aria-pressed=true],.paas .seg button[aria-selected=true]{background:hsl(var(--card));color:hsl(var(--foreground));font-weight:600;box-shadow:var(--e1),inset 0 0 0 1px hsl(var(--border))}
.paas .subtabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid hsl(var(--border));margin-bottom:16px}
.paas .subtabs button{position:relative;flex:none;min-height:40px;padding:0 14px;border:0;background:none;color:var(--tx2);font:500 14px/1.4 var(--font);cursor:pointer;white-space:nowrap;transition:color .12s}
@media (hover:hover){.paas .subtabs button:hover{color:hsl(var(--foreground))}}
.paas .subtabs button[aria-selected=true]{color:hsl(var(--foreground));font-weight:600}
.paas .subtabs button[aria-selected=true]::after{content:'';position:absolute;left:10px;right:10px;bottom:-1px;height:2px;border-radius:1px;background:var(--spectrum);animation:paas-line .2s var(--ease)}
@keyframes paas-line{from{transform:scaleX(.4);opacity:0}to{transform:none;opacity:1}}
.paas .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:16px}
.paas .tile{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:12px;padding:16px;min-width:0;box-shadow:var(--e1)}
.paas .tile .k{font-size:12px;line-height:16px;font-weight:600;color:hsl(var(--muted-foreground));letter-spacing:.01em}
.paas .tile .v{font-size:28px;line-height:32px;letter-spacing:-.02em;font-weight:600;margin-top:6px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.paas .tile .v.sm{font-size:18px;line-height:1.5}
.paas .tile .v small,.paas .tile .u{font-size:13px;font-weight:400;letter-spacing:0;color:var(--tx2)}
.paas .tile .sub{margin-top:4px}
.paas .tiles.strip{gap:0;border:1px solid hsl(var(--border));border-radius:12px;background:hsl(var(--card));box-shadow:var(--e1);overflow:hidden}
.paas .tiles.strip>.tile{border:0;border-radius:0;background:none;box-shadow:-1px 0 0 hsl(var(--border)),0 -1px 0 hsl(var(--border));padding:16px 20px}
.paas .tiles.strip>.tile.warn .k::after{content:' \\25A0';color:var(--c-warn)}.paas .tiles.strip>.tile.fail .k::after{content:' \\25B2';color:var(--c-bad)}
.paas .gauge{height:4px;border-radius:2px;background:hsl(var(--accent));margin-top:12px;overflow:hidden}
.paas .gauge i{display:block;height:100%;border-radius:2px;background:var(--spectrum)}
.paas .gauge.warn i{background:hsl(var(--foreground)/.55)}.paas .gauge.fail i{background:hsl(var(--destructive))}
.paas .live{min-height:20px;font-size:13px;color:hsl(var(--muted-foreground))}
.paas .live:empty{min-height:0}
.paas .live.err,.paas .alert{color:var(--c-bad)}
.paas .alert{border:1px solid color-mix(in srgb,var(--c-bad) 40%,transparent);background:var(--t-bad);border-radius:12px;padding:12px 16px;margin-top:16px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.paas .empty{padding:24px 0;margin-top:8px;text-align:left;color:var(--tx2);font-size:13px;line-height:18px;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.paas .empty>span:not(.ei):not(.et){max-width:52ch}
.paas .empty .ei{width:40px;height:40px;border-radius:12px;background:hsl(var(--card));border:1px solid hsl(var(--border));box-shadow:var(--e1);color:var(--tx2);display:grid;place-items:center;margin-bottom:8px}
.paas .empty .ei svg{width:20px;height:20px}
.paas .empty .et{font-size:15px;line-height:20px;font-weight:600;letter-spacing:-.008em;color:hsl(var(--foreground))}
.paas .empty .btn{margin-top:10px}
.paas .card>.empty:only-child,.paas .list>.empty{padding:8px 0 4px;margin:0}.paas .list>.empty{padding:16px}
.paas .skel{display:flex;flex-direction:column;gap:12px;margin-top:16px}
.paas .skel i{display:block;border-radius:8px;background:linear-gradient(90deg,hsl(var(--muted)) 25%,hsl(var(--muted-foreground)/.18) 50%,hsl(var(--muted)) 75%);background-size:200% 100%;animation:paas-shimmer 1.4s linear infinite}
.paas .skel .sk-card{border:1px solid hsl(var(--border));border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;background:hsl(var(--card))}
.paas .skel .sk-card i:nth-child(1){height:14px;width:34%}.paas .skel .sk-card i:nth-child(2){height:12px;width:82%}.paas .skel .sk-card i:nth-child(3){height:12px;width:56%}
.paas .skel .sk-row{height:36px}.paas .skel .sk-head{height:14px;width:100%;opacity:.7}
@keyframes paas-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.paas .confirm{border:1px solid hsl(var(--border));border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;background:hsl(var(--card))}
.paas .confirm.danger{border-color:var(--c-bad)}
.paas .confirm label{display:flex;gap:8px;align-items:flex-start;font-size:13px}
.paas .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.paas :focus-visible{outline:2px solid hsl(var(--ring));outline-offset:2px}
.paas a:not(.btn){color:hsl(var(--primary));text-decoration:underline;text-decoration-color:hsl(var(--primary)/.35);text-underline-offset:2px}
@media (hover:hover){.paas a:not(.btn):hover{text-decoration-color:currentColor}}
.paas code{font:500 .92em/1.4 var(--mono);background:hsl(var(--muted));border-radius:var(--r-sm);padding:1px 6px}
.paas kbd,.paas-menu kbd{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:5px;font:500 11px/20px var(--font);border:1px solid hsl(var(--border));border-bottom-width:2px;color:var(--tx2);background:hsl(var(--card));vertical-align:1px;white-space:nowrap}.paas .kbds,.paas-menu .kbds{display:inline-flex;gap:3px;align-items:center}
.paas pre,.paas .code{font:13px/1.55 var(--mono);background:hsl(var(--muted));border:1px solid hsl(var(--border));border-radius:var(--r);padding:var(--s3) var(--s4);margin:var(--s2) 0;overflow:auto;white-space:pre;max-height:420px}
.paas pre code{background:none;padding:0}
.paas .muted{color:hsl(var(--muted-foreground))}.paas .small{font-size:var(--fs-xs)}.paas .mono{font-family:var(--mono)}
.paas .truncate{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.paas .clamp2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.paas .stack{display:flex;flex-direction:column;gap:var(--s3)}.paas .stack.tight{gap:var(--s2)}.paas .stack.loose{gap:var(--s4)}
.paas .grow{flex:1 1 auto;min-width:0}
.paas .card>h3:first-child,.paas .card>.card-head:first-child{margin-bottom:var(--s1)}
.paas .card>h3+.sub{margin-bottom:var(--s3)}
.paas .card-head{display:flex;gap:var(--s2) var(--s3);flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:var(--s3)}
.paas .card-head>div:first-child{min-width:0;flex:1 1 240px}
.paas .card-head .sub{margin-top:2px}
.paas .card.flat{background:none}.paas .card.tight{padding:var(--s3) var(--s4)}
.paas .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:var(--s3);margin-top:var(--s4)}
.paas .cards>.card{margin-top:0;display:flex;flex-direction:column;gap:var(--s2);min-width:0}
.paas .cards>.card .foot{margin-top:auto;padding-top:var(--s2);display:flex;gap:var(--s2);flex-wrap:wrap;align-items:center}
.paas .toolbar{display:flex;gap:var(--s2) var(--s3);flex-wrap:wrap;align-items:center;margin:0 0 var(--s4)}
.paas .toolbar .search{flex:1 1 260px}
.paas .search{position:relative;display:block;min-width:0}
.paas .search>.ico{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:hsl(var(--muted-foreground));pointer-events:none}
.paas .search>input{width:100%;min-height:36px;padding:7px 12px 7px 36px;border:1px solid hsl(var(--input));border-radius:var(--r);background:hsl(var(--background));color:inherit;font:inherit}
.paas .field input:focus-visible,.paas .field select:focus-visible,.paas .field textarea:focus-visible,.paas .search>input:focus-visible,.paas input.input:focus-visible,.paas select.input:focus-visible{outline:none;border-color:hsl(var(--ring));box-shadow:0 0 0 3px hsl(var(--ring)/.22)}
.paas .field input::placeholder,.paas .field textarea::placeholder,.paas .search>input::placeholder{color:hsl(var(--muted-foreground)/.8)}
.paas .field .req{color:hsl(var(--destructive));margin-left:2px}
.paas .field>label .opt{font-weight:400;color:hsl(var(--muted-foreground));margin-left:4px}
.paas .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:0 var(--s4)}
.paas .form-actions{display:flex;gap:var(--s2);flex-wrap:wrap;align-items:center;margin-top:var(--s2)}
.paas .list{border:1px solid hsl(var(--border));border-radius:var(--r-lg);background:hsl(var(--card));box-shadow:var(--e1);margin-top:var(--s4);overflow:hidden}
.paas .list>.li{display:flex;gap:var(--s2) var(--s4);flex-wrap:wrap;align-items:center;padding:var(--s3) var(--s4);border-bottom:1px solid hsl(var(--border))}
.paas .list>.li:last-child{border-bottom:0}
.paas .list>.li>.main{flex:1 1 240px;min-width:0}
.paas .list>.li .t{font-weight:600;overflow-wrap:anywhere}
.paas .list>.li .actions{display:flex;gap:var(--s2);flex-wrap:wrap;align-items:center;margin-left:auto}
.paas .kv{display:grid;grid-template-columns:max-content 1fr;gap:var(--s2) var(--s4);margin:0;font-size:var(--fs-sm)}
.paas .kv dt{color:hsl(var(--muted-foreground))}.paas .kv dd{margin:0;min-width:0;overflow-wrap:anywhere}
.paas .callout{display:flex;gap:var(--s3);align-items:flex-start;border:1px solid hsl(var(--border));border-radius:var(--r);padding:var(--s3) var(--s4);margin-top:var(--s4);background:hsl(var(--card));font-size:var(--fs-sm)}
.paas .callout>.ico{margin-top:2px}
.paas .callout.info{border-color:color-mix(in srgb,var(--c-info) 30%,transparent);background:var(--t-info)}.paas .callout.info>.ico{color:var(--c-info)}
.paas .callout.ok{border-color:color-mix(in srgb,var(--c-ok) 30%,transparent);background:var(--t-ok)}.paas .callout.ok>.ico{color:var(--c-ok)}
.paas .callout.warn{border-color:color-mix(in srgb,var(--c-warn) 30%,transparent);background:var(--t-warn)}.paas .callout.warn>.ico{color:var(--c-warn)}
.paas .callout.bad{border-color:color-mix(in srgb,var(--c-bad) 30%,transparent);background:var(--t-bad)}.paas .callout.bad>.ico{color:var(--c-bad)}
.paas .switch{position:relative;flex:none;width:36px;height:20px;border-radius:var(--r-full);border:0;padding:0;background:hsl(var(--input));cursor:pointer;transition:background-color .15s}
.paas .switch::after{content:'';position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:hsl(var(--background));box-shadow:var(--shadow-sm);transition:transform .15s var(--ease)}
.paas .switch[aria-checked=true]{background:hsl(var(--primary))}.paas .switch::after{background:hsl(var(--card))}.dark .paas .switch[aria-checked=true]::after{background:hsl(var(--primary-foreground))}.paas .switch[aria-checked=true]::after{transform:translateX(16px)}
.paas .switch:disabled{opacity:.5;cursor:not-allowed}
.paas .chip{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 12px;border:1px solid hsl(var(--border));border-radius:var(--r-full);background:none;color:var(--tx2);transition:color .12s,background-color .12s,border-color .12s;font:500 var(--fs-sm)/1.4 var(--font);cursor:pointer;white-space:nowrap}
@media (hover:hover){.paas .chip:hover{color:hsl(var(--foreground));border-color:var(--border-strong)}}
.paas .chip[aria-pressed=true]{color:var(--tonal-fg);background:var(--tonal);border-color:transparent;font-weight:600}
.paas .divider{height:1px;background:hsl(var(--border));border:0;margin:var(--s4) 0}
.paas .count{display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 6px;border-radius:var(--r-full);background:hsl(var(--accent));color:var(--tx2);font:600 12px/1 var(--font);font-variant-numeric:tabular-nums}
.paas .icon-btn{display:inline-grid;place-items:center;width:32px;height:32px;border-radius:var(--r-md);border:1px solid transparent;background:none;color:var(--tx2);cursor:pointer;transition:background-color .12s,color .12s}
@media (hover:hover){.paas .icon-btn:hover:not(:disabled){background:hsl(var(--accent));color:hsl(var(--foreground))}}
.paas .tiles:not(.strip)>.tile.ok{border-color:rgb(var(--ok)/.45)}.paas .tiles:not(.strip)>.tile.warn{border-color:rgb(var(--warn)/.5)}.paas .tiles:not(.strip)>.tile.fail{border-color:rgb(var(--bad)/.5)}
.paas .gauge.warn i{background:var(--c-warn)}.paas .gauge.fail i{background:var(--c-bad)}
.paas-modal{border:1px solid hsl(var(--border));border-radius:14px;padding:0;overflow:hidden;background:hsl(var(--popover));color:hsl(var(--popover-foreground,var(--foreground)));box-shadow:var(--e3);width:min(560px,calc(100vw - 32px));max-height:min(86vh,760px);font:14px/1.5 Inter,ui-sans-serif,system-ui,sans-serif}
.paas-modal[open]{animation:paas-in var(--d-dialog) var(--ease-out)}
.paas-modal::before{content:'';display:block;height:2px;background:var(--spectrum)}
.paas-modal::backdrop{background:rgb(21 22 31/.32)}
.dark .paas-modal::backdrop{background:rgb(5 6 12/.62)}
.paas-modal .m-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px 14px 24px;border-bottom:1px solid hsl(var(--border))}
.paas-modal .m-head h2{font-size:16px;line-height:22px;letter-spacing:-.008em;margin:0}
@media (hover:hover){.paas-modal .pm-x:hover{background:hsl(var(--accent))}}
.paas-modal .m-body{padding:20px 24px;overflow:auto;max-height:calc(min(86vh,760px) - 130px)}
.paas-modal .m-foot{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding:14px 24px;border-top:1px solid hsl(var(--border))}
.paas-toasts{position:fixed;z-index:60;right:16px;bottom:16px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;max-width:min(420px,calc(100vw - 32px))}
.paas-toasts .toast{pointer-events:auto;display:flex;gap:10px;align-items:center;min-height:44px;padding:10px 14px;border-radius:12px;border:1px solid hsl(var(--border));background:hsl(var(--popover));color:hsl(var(--popover-foreground,var(--foreground)));box-shadow:var(--e3);font:400 14px/20px Inter,ui-sans-serif,system-ui,sans-serif;animation:paas-in var(--d-toast) var(--ease-out)}
.paas-toasts .toast .tg{flex:none;font-size:11px;line-height:1;color:var(--c,hsl(var(--primary)))}
.paas-toasts .toast.out{opacity:0;transform:translateY(4px);transition:opacity var(--d-toast-out) var(--ease),transform var(--d-toast-out) var(--ease)}
.paas-toasts .toast.ok{--c:rgb(var(--ok))}.paas-toasts .toast.bad{--c:rgb(var(--bad))}.paas-toasts .toast.warn{--c:rgb(var(--warn))}
@keyframes paas-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (max-width:640px){.paas-toasts{right:16px;left:16px;bottom:16px;max-width:none;align-items:center}}
@media (prefers-reduced-motion:reduce){.paas-modal,.paas-toasts .toast{animation:none!important;transition:none!important}}
@media (max-width:640px){.paas table.rwd thead{display:none}.paas table.rwd tr{display:block;padding:var(--s3) 0;border-bottom:1px solid hsl(var(--border))}.paas table.rwd tr:last-child{border-bottom:0}
.paas table.rwd td{display:flex;gap:var(--s3);justify-content:space-between;align-items:center;border:0;padding:4px 0;text-align:right}
.paas table.rwd td::before{content:attr(data-label);color:hsl(var(--muted-foreground));font-size:var(--fs-xs);font-weight:600;letter-spacing:.01em;text-align:left}
.paas table.rwd td:not([data-label])::before{display:none}.paas table.rwd td:not([data-label]){justify-content:flex-start}
.paas .head .actions{flex:0 1 auto}.paas .kv{grid-template-columns:1fr;gap:2px}.paas .kv dd{margin-bottom:var(--s2)}
.paas .toolbar>*{flex:1 1 100%}.paas .toolbar .seg{max-width:100%}}
.paas [hidden]{display:none!important}
.dark .paas input,.dark .paas select,.dark .paas textarea{color-scheme:dark}
.paas input[type=checkbox],.paas input[type=radio]{accent-color:hsl(var(--primary));width:16px;height:16px;margin:0;flex:none}
.paas .check{display:flex;gap:var(--s2);align-items:flex-start;font-size:var(--fs-sm);cursor:pointer}.paas .check input{margin-top:2px}
.paas fieldset{border:0;padding:0;margin:0 0 var(--s3);min-width:0}.paas legend{font-weight:600;font-size:var(--fs-sm);padding:0;margin-bottom:var(--s1)}
.paas mark{background:hsl(var(--primary)/.22);color:inherit;border-radius:3px;padding:0 1px}
.paas .chip .count{height:18px;min-width:18px;font-size:11px}.paas .chip[aria-pressed=true] .count{background:hsl(var(--card));color:var(--tonal-fg)}
.paas button.pill{border:0;cursor:pointer;white-space:nowrap;min-height:24px}@media (hover:hover){.paas button.pill:hover{box-shadow:0 0 0 2px hsl(var(--ring)/.3)}}
.paas details.fold>summary{list-style:none;cursor:pointer;display:flex;gap:var(--s2);align-items:center;font-weight:600;padding:var(--s2) 0}
.paas details.fold>summary::-webkit-details-marker{display:none}
.paas details.fold>summary::before{content:'';width:7px;height:7px;flex:none;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(-45deg);transition:transform .15s;margin:0 4px}
.paas details.fold[open]>summary::before{transform:rotate(45deg)}
.paas .sticky{position:sticky;bottom:0;z-index:2;background:hsl(var(--background));padding:var(--s3) 0;border-top:1px solid hsl(var(--border));display:flex;gap:var(--s2);flex-wrap:wrap;align-items:center}
.paas .card .sticky{background:hsl(var(--card))}
.paas .steps{list-style:none;padding:0;margin:var(--s3) 0;display:flex;flex-direction:column;gap:var(--s2)}.paas .steps>li{display:flex;gap:var(--s3);align-items:baseline}
.paas .subtabs.more{mask-image:linear-gradient(90deg,#000 calc(100% - 40px),transparent)}
.paas .list.rows>.li{flex-wrap:nowrap}.paas .list.rows>.li .pill{flex:none}
@media (pointer:coarse){.paas .btn,.paas .btn.sm,.paas .seg button,.paas .subtabs button,.paas .field input,.paas .field select{min-height:44px}.paas .confirm input[type=checkbox]{width:24px;height:24px}}
@media (max-width:640px){.paas{padding:var(--s3) var(--s4) var(--s8)}.paas .tiles{grid-template-columns:1fr 1fr;gap:10px}.paas .tiles.strip{gap:0}.paas .tiles.strip>.tile{padding:14px 16px}.paas .tile .v{font-size:24px;line-height:28px}.paas h2{font-size:18px;line-height:24px}}
.paas .empty.no-results{padding:16px 0;flex-direction:row;flex-wrap:wrap;gap:4px 8px;align-items:baseline}.paas .empty.no-results .btn{margin:0;min-height:0;padding:0 4px}
.paas .empty.error .eg{color:var(--c-bad);font-size:12px;margin-right:6px}.paas .empty.error .et{display:flex;align-items:baseline}.paas .empty.error details{margin-top:6px;max-width:100%}
.paas .empty.error summary{cursor:pointer;font-size:12px;color:var(--tx2)}.paas .empty.error pre{margin:6px 0 0;font-size:12px;max-height:200px;white-space:pre-wrap;overflow-wrap:anywhere}
.paas .refresh-line{position:absolute;z-index:3;left:0;right:0;top:0;height:2px;overflow:hidden;pointer-events:none;border-radius:1px;opacity:0;animation:paas-fade var(--d-popover) var(--ease) 150ms forwards}
.paas .refresh-line::before{content:'';position:absolute;inset:0;width:40%;background:var(--spectrum);animation:paas-slide 1.1s var(--ease) infinite}
@keyframes paas-fade{to{opacity:1}}@keyframes paas-slide{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.paas .enter{animation:paas-enter var(--d-list) var(--ease-out) both;animation-delay:calc(var(--i,0) * 30ms)}
@keyframes paas-enter{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.paas .hover-actions{display:flex;gap:var(--s1);align-items:center;transition:opacity var(--d-hover) var(--ease)}
@media (hover:hover){.paas .hover-actions{opacity:0}.paas :hover>.hover-actions,.paas :focus-within>.hover-actions,.paas .hover-actions:has([aria-expanded=true]){opacity:1}}
.paas-menu{position:fixed;z-index:70;min-width:180px;max-width:min(320px,calc(100vw - 16px));max-height:min(60vh,420px);overflow:auto;padding:4px;margin:0;border:1px solid hsl(var(--border));border-radius:10px;background:hsl(var(--popover));color:hsl(var(--popover-foreground,var(--foreground)));box-shadow:var(--e2);font:400 13.5px/20px Inter,ui-sans-serif,system-ui,sans-serif;transform-origin:top right;animation:paas-pop var(--d-popover) var(--ease-out)}
.paas-menu.up{transform-origin:bottom right}.paas-menu.out{opacity:0;transition:opacity var(--d-popover-out) var(--ease)}
.paas-menu [role=menuitem]{display:flex;width:100%;gap:8px;align-items:center;min-height:32px;padding:0 10px;margin:0;border:0;border-radius:6px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;white-space:nowrap}
.paas-menu [role=menuitem] .ico{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;color:var(--tx2,currentColor)}
.paas-menu [role=menuitem] .kbds{margin-left:auto;padding-left:16px}.paas-menu [role=menuitem]:focus{outline:none;background:hsl(var(--accent))}
.paas-menu [role=menuitem].danger,.paas-menu [role=menuitem].danger .ico{color:var(--c-bad,rgb(var(--bad)))}.paas-menu [role=menuitem].danger:focus{background:var(--t-bad,rgb(var(--bad)/.12))}
.paas-menu [role=menuitem][aria-disabled=true]{opacity:.5;cursor:not-allowed}
.paas-menu [role=separator]{height:1px;margin:4px -4px;background:hsl(var(--border))}
@media (hover:hover){.paas-menu [role=menuitem]:hover:not([aria-disabled=true]){background:hsl(var(--accent))}.paas-menu [role=menuitem].danger:hover{background:var(--t-bad,rgb(var(--bad)/.12))}}
@media (pointer:coarse){.paas-menu [role=menuitem]{min-height:44px}}
@keyframes paas-pop{from{opacity:0;transform:scale(.97) translateY(-4px)}to{opacity:1;transform:none}}
.paas .checklist{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:12px;padding:16px 20px;margin-top:16px;box-shadow:var(--e1)}
.paas .checklist .cl-head{display:flex;gap:8px 12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.paas .checklist .cl-meter{height:4px;border-radius:2px;background:hsl(var(--accent));margin:12px 0 8px;overflow:hidden}.paas .checklist .cl-meter i{display:block;height:100%;border-radius:2px;background:var(--spectrum);transition:width var(--d-dialog) var(--ease-out)}
.paas .checklist ol{list-style:none;margin:0;padding:0}.paas .checklist li{display:flex;gap:12px;align-items:center;min-height:44px;border-top:1px solid hsl(var(--border))}.paas .checklist li:first-child{border-top:0}
.paas .checklist .cl-dot{width:16px;height:16px;flex:none;border-radius:50%;border:1.5px solid var(--border-strong);display:grid;place-items:center}
.paas .checklist li.done .cl-dot{border-color:var(--c-ok);background:var(--c-ok)}.paas .checklist li.done .cl-dot::after{content:'';width:6px;height:6px;border-radius:50%;background:hsl(var(--card))}
.paas .checklist li.done .cl-label{color:var(--tx2);text-decoration:line-through;text-decoration-color:hsl(var(--border))}.paas .checklist li .btn{margin-left:auto}
@media (prefers-reduced-motion:reduce){.paas .enter,.paas-menu,.paas .refresh-line{animation:none!important;opacity:1}.paas .refresh-line::before{animation:none!important;width:100%;opacity:.5}}
@media (prefers-reduced-motion:reduce){.paas *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}`;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${(n / 1024).toFixed(0)} KB` : `${n} B`);
const fmtTime = (ms) => new Date(ms).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

// el('<div>..</div>') -> first element (html is trusted markup; pass user text through esc)
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

const ICONS = {
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  warning: '<path d="M12 3 2 21h20L12 3zM12 10v5M12 18h.01"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  external: '<path d="M14 4h6v6M20 4 10 14M18 14v6H4V6h6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7-2.6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  pause: '<path d="M8 4v16M16 4v16"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-5-5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 20a7 7 0 0 0-4-6.3"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
};
// icon('trash') -> inline SVG markup, decorative (put the words next to it)
const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;

// header('Reports', 'Files your agents made', '<button class="btn">..</button>') -> markup: title + subtitle left, actions (optional) right, hairline under
const header = (title, subtitle, actions) => `<div class="head"><div><h2>${esc(title)}</h2>${subtitle ? `<div class="sub">${esc(subtitle)}</div>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;

// errorBlock(message, onRetry) -> element: plain-words error with Try again
function errorBlock(message, onRetry) {
  const b = el(`<div class="alert" role="alert"><span>The UI server did not answer (${esc(message)})</span></div>`);
  if (onRetry) {
    const r = el(`<button type="button" class="btn tonal">${icon('refresh')}Try again</button>`);
    r.addEventListener('click', onRetry);
    b.append(r);
  }
  return b;
}

// skeleton('cards'|'table'|'list') -> markup: shimmering blocks shaped like the content (static under reduced motion)
function skeleton(kind = 'cards') {
  const rows = (n, c) => Array.from({ length: n }, () => `<i class="${c}"></i>`).join('');
  const body = kind === 'table' ? `<i class="sk-head"></i>${rows(5, 'sk-row')}`
    : kind === 'list' ? rows(6, 'sk-row') : Array.from({ length: 3 }, () => '<div class="sk-card"><i></i><i></i><i></i></div>').join('');
  return `<div class="skel" role="status" aria-busy="true"><span class="sr">Loading</span>${body}</div>`;
}

// tags(['a', ['b', 'tooltip'], 'c'], 2) -> markup: at most max quiet outline tags, then a "+n" with the rest in its tooltip
const tags = (list, max = 2) => {
  const l = list.filter(Boolean).map((t) => (Array.isArray(t) ? t : [t, '']));
  const one = ([t, tip]) => `<span class="tag"${tip ? ` title="${esc(tip)}"` : ''}>${esc(t)}</span>`;
  return `<span class="tags">${l.slice(0, max).map(one).join('')}${l.length > max ? `<span class="tag" title="${esc(l.slice(max).map((x) => x[0]).join(', '))}">+${l.length - max}</span>` : ''}</span>`;
};

// emptyBlock('One line of help', 'Refresh', fn, {icon:'inbox', title:'No reports yet'}) -> element; button only when both label and handler are given
// o.kind: 'first-use' (default: icon tile, title, one line, one tonal action), 'no-results' (one quiet line + a link-style
// action such as Clear filters; no icon), 'error' (▲ + what failed, Try again, o.detail in a collapsible mono block)
function emptyBlock(text, actionLabel, onAction, o = {}) {
  const kind = o.kind || 'first-use';
  const b = kind === 'no-results' ? el(`<div class="empty no-results" role="status"><span>${esc(text)}</span></div>`)
    : kind === 'error' ? el(`<div class="empty error" role="alert"><span class="et"><span class="eg" aria-hidden="true">▲</span>${esc(o.title || 'Could not load')}</span><span>${esc(text)}</span></div>`)
      : el(`<div class="empty"><span class="ei">${icon(o.icon || 'inbox')}</span>${o.title ? `<span class="et">${esc(o.title)}</span>` : ''}<span>${esc(text)}</span></div>`);
  if (actionLabel && onAction) {
    const a = el(`<button type="button" class="btn ${kind === 'no-results' ? 'link sm' : 'tonal'}">${kind === 'error' ? icon('refresh') : ''}${esc(actionLabel)}</button>`);
    a.addEventListener('click', onAction);
    b.append(a);
  }
  if (kind === 'error' && o.detail) {
    const d = el('<details><summary>Details</summary><pre class="mono"></pre></details>');
    d.querySelector('pre').textContent = String(o.detail);
    b.append(d);
  }
  return b;
}

// statusLine(container) -> {say(text), error(text)}; two live regions that stay in the page (polite status, assertive alert)
function statusLine(container) {
  const s = el('<div class="live" role="status" aria-live="polite"></div>');
  const a = el('<div class="live err" role="alert" aria-live="assertive"></div>');
  container.append(s, a);
  return { say: (t) => { a.textContent = ''; s.textContent = t || ''; }, error: (t) => { s.textContent = ''; a.textContent = t || ''; } };
}

// confirmInline(button, {title, text, confirmLabel, danger, checkbox}) -> Promise<{ok, checked}>
// hides the button and shows the question in its place; Cancel has focus, Escape cancels; checkbox is a label string, unchecked at start
function confirmInline(button, o = {}) {
  return new Promise((resolve) => {
    const box = el(`<div class="confirm${o.danger ? ' danger' : ''}" role="group" aria-label="${esc(o.title || 'Confirm')}">
      ${o.title ? `<b>${esc(o.title)}</b>` : ''}${o.text ? `<span class="sub">${esc(o.text)}</span>` : ''}
      ${o.checkbox ? `<label><input type="checkbox"> <span>${esc(o.checkbox)}</span></label>` : ''}
      <div class="row"><button type="button" class="btn ghost sm c-no">Cancel</button>
      <button type="button" class="btn sm c-yes${o.danger ? ' danger solid' : ''}">${esc(o.confirmLabel || 'Confirm')}</button></div></div>`);
    const done = (ok) => {
      const checked = !!box.querySelector('input')?.checked;
      box.remove(); button.hidden = false; button.focus(); resolve({ ok, checked });
    };
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } });
    box.querySelector('.c-no').addEventListener('click', () => done(false));
    box.querySelector('.c-yes').addEventListener('click', () => done(true));
    button.hidden = true;
    button.after(box);
    box.querySelector('.c-no').focus();
  });
}

// const restore = busy(btn, 'Saving...'); try { await work } finally { restore() }
function busy(button, label) {
  const html = button.innerHTML;
  button.disabled = true; button.setAttribute('aria-busy', 'true');
  if (label) button.textContent = label;
  return () => { button.disabled = false; button.removeAttribute('aria-busy'); button.innerHTML = html; };
}
// the modal and toast live on document.body, outside the tab: give them their styles once, in <head>, with low priority
function paasGlobalCss() {
  if (document.getElementById('paas-global-css')) return;
  const st = document.createElement('style');
  st.id = 'paas-global-css';
  st.textContent = `@layer paas-global{${PAAS_CSS}}`;
  document.head.append(st);
}

// modal({title, body: element|markup, actions: [{label, kind:'ghost'|'danger'|'', onClick(close)}], onClose}) -> {el, close}
// a native <dialog>: Escape and the X close it, focus returns to whatever had it. Use for forms that would crowd the page.
function modal(o = {}) {
  const prev = document.activeElement;
  const d = el(`<dialog class="paas-modal" aria-labelledby="pm-t"><div class="m-head"><h2 id="pm-t">${esc(o.title || '')}</h2>
    <button type="button" class="pm-x" aria-label="Close" style="border:0;background:none;cursor:pointer;color:inherit;padding:6px;border-radius:8px;display:grid">${icon('x').replace('class="ico"', 'class="ico" style="width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2"')}</button></div>
    <div class="m-body paas" style="padding:20px 24px;max-width:none"></div><div class="m-foot paas" style="padding:14px 24px;max-width:none;margin:0"></div></dialog>`);
  const body = d.querySelector('.m-body');
  if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.append(o.body);
  const foot = d.querySelector('.m-foot');
  const close = () => { if (d.open) d.close(); };
  d.addEventListener('close', () => { d.remove(); o.onClose?.(); prev?.focus?.(); });
  d.querySelector('.pm-x').addEventListener('click', close);
  (o.actions || [{ label: 'Close', kind: 'ghost' }]).forEach((a) => {
    const b = el(`<button type="button" class="btn ${a.kind || ''}">${esc(a.label)}</button>`);
    b.addEventListener('click', () => (a.onClick ? a.onClick(close, b) : close()));
    foot.append(b);
  });
  if (!foot.children.length) foot.remove();
  paasGlobalCss();
  document.body.append(d);
  d.showModal();
  (body.querySelector('input,select,textarea,button') || foot.querySelector('button'))?.focus();
  return { el: d, close };
}

// toast('Saved', 'ok'|'bad'|'warn'|'') -> a short note (bottom right; bottom centre on phones) with a status glyph; it goes
// away by itself after ms, waits while the pointer is on it, and is read out by screen readers
function toast(text, kind = '', ms = 4000) {
  let box = document.querySelector('.paas-toasts');
  if (!box) {
    box = el('<div class="paas-toasts" role="status" aria-live="polite"></div>');
    paasGlobalCss();
    document.body.append(box);
  }
  const g = { ok: '\u25CF', warn: '\u25A0', bad: '\u25B2' }[kind] || '\u25CF';
  const t = el(`<div class="toast ${kind}"><span class="tg" aria-hidden="true">${g}</span><span>${esc(text)}</span></div>`);
  box.append(t);
  let left = ms, from = 0, timer = 0;
  const out = () => { t.classList.add('out'); setTimeout(() => t.remove(), 210); };
  const run = () => { from = Date.now(); timer = setTimeout(out, left); };
  t.addEventListener('mouseenter', () => { clearTimeout(timer); left = Math.max(800, left - (Date.now() - from)); });
  t.addEventListener('mouseleave', run);
  run();
}

// searchBox('Search skills', value) -> markup: an input with a search icon; put it in a .toolbar
const searchBox = (label, value = '', cls = '') => `<label class="search ${cls}">${icon('search')}<span class="sr">${esc(label)}</span><input type="search" placeholder="${esc(label)}" value="${esc(value)}" autocomplete="off"></label>`;

// switchEl(on, label) -> markup: <button role=switch>; toggle aria-checked yourself on click
const switchEl = (on, label, attrs = '') => `<button type="button" class="switch" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(label)}" ${attrs}></button>`;

// callout('info'|'ok'|'warn'|'bad', 'markup (trusted)') -> markup: a tinted note with an icon
const callout = (kind, html) => `<div class="callout ${kind}">${icon(kind === 'ok' ? 'check' : kind === 'info' ? 'info' : 'warning')}<div>${html}</div></div>`;
// const data = await loading(container, 'list', fetchJson(url)) -> the promise's value. Shows nothing for 200 ms, then
// skeleton(kind) (or kind as markup when it starts with '<') in the container; once shown, keeps it at least 400 ms so it
// never flickers; removes it when done (render after the await). Rejections pass through after the same wait.
async function loading(container, kind, promise) {
  let shown = 0, sk = null;
  const t = setTimeout(() => {
    sk = el(String(kind || '').startsWith('<') ? kind : skeleton(kind));
    container.replaceChildren(sk); shown = Date.now();
  }, 200);
  const finish = async () => {
    clearTimeout(t);
    if (shown) { const left = 400 - (Date.now() - shown); if (left > 0) await new Promise((r) => setTimeout(r, left)); sk?.remove(); }
  };
  try { const v = await promise; await finish(); return v; } catch (e) { await finish(); throw e; }
}

// refreshing(container, true|false): a 2 px spectrum line at the top of the container while a background refresh runs;
// the old content stays (never a skeleton over known data). It fades in after 150 ms, so fast refreshes show nothing.
function refreshing(container, on) {
  let line = container.querySelector(':scope>.refresh-line');
  if (on && !line) {
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    line = el('<div class="refresh-line" aria-hidden="true"></div>');
    container.prepend(line); container.setAttribute('aria-busy', 'true');
  } else if (!on && line) { line.remove(); container.removeAttribute('aria-busy'); }
}

// enterRows(root, '[data-id]') after each render: items whose data-id root has not shown before fade up 4 px (180 ms,
// first load staggers 30 ms for up to 6 items); items already seen do not animate again on a re-render. Keep root stable.
const paasSeen = new WeakMap();
function enterRows(root, selector = '[data-id]', key = 'data-id') {
  const first = !paasSeen.has(root);
  const seen = paasSeen.get(root) || new Set();
  paasSeen.set(root, seen);
  let i = 0;
  root.querySelectorAll(selector).forEach((n) => {
    const k = n.getAttribute(key);
    if (k == null || seen.has(k)) return;
    seen.add(k);
    n.style.setProperty('--i', first ? Math.min(i++, 6) : 0);
    n.classList.add('enter');
    n.addEventListener('animationend', () => n.classList.remove('enter'), { once: true });
  });
}

// kbd('Mod+K') -> markup: key chips; Mod is ⌘ on a Mac and Ctrl elsewhere ('Shift', 'Alt', 'Enter', 'Esc' get symbols on a Mac)
function kbd(combo) {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  const sym = mac ? { Mod: '⌘', Shift: '⇧', Alt: '⌥', Enter: '↵', Ctrl: '⌃' } : { Mod: 'Ctrl' };
  return `<span class="kbds">${String(combo).split('+').map((k) => `<kbd>${esc(sym[k] || k)}</kbd>`).join('')}</span>`;
}

// moreButton('Report name') -> markup: the 32 px "…" icon-btn for a row; wire it with rowMenu(button, items)
const moreButton = (what = '') => `<button type="button" class="icon-btn more" aria-label="${esc(what ? `More actions for ${what}` : 'More actions')}">${icon('more')}</button>`;

// rowMenu(button, items | () => items) -> {open, close}: the button opens a small menu under it (on body, so lists with
// overflow do not clip it). items: [{label, icon, kbd, onClick, danger, disabled}] or '-' for a divider; danger items go
// last behind a divider. Keyboard: Enter/Space/↓ open on the first item, ↑ on the last; ↑ ↓ Home End move; Enter runs;
// Escape closes and focuses the button; Tab or a click outside closes.
function rowMenu(button, items) {
  let m = null;
  button.setAttribute('aria-haspopup', 'menu'); button.setAttribute('aria-expanded', 'false');
  const all = () => [...m.querySelectorAll('[role=menuitem]')];
  const move = (d) => { const l = all(); const i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length]?.focus(); };
  const outside = (e) => { if (m && !m.contains(e.target) && !button.contains(e.target)) close(false); };
  const away = () => close(false);
  function close(refocus = true) {
    if (!m) return;
    const old = m; m = null;
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
    removeEventListener('resize', away); document.removeEventListener('scroll', away, true);
    old.classList.add('out'); setTimeout(() => old.remove(), 130);
    if (refocus) button.focus();
  }
  function open(at = 0) {
    if (m) return;
    let list = (typeof items === 'function' ? items() : items) || [];
    list = [...list.filter((x) => x === '-' || !x.danger), ...list.filter((x) => x !== '-' && x.danger)];
    m = el('<div class="paas-menu" role="menu"></div>');
    m.setAttribute('aria-label', button.getAttribute('aria-label') || 'Actions');
    let prevDanger = false;
    list.forEach((it, n) => {
      if (it === '-' || (it.danger && !prevDanger && n > 0 && m.lastChild?.getAttribute('role') !== 'separator')) m.append(el('<div role="separator"></div>'));
      if (it === '-') return;
      prevDanger = !!it.danger;
      const b = el(`<button type="button" role="menuitem" tabindex="-1" class="${it.danger ? 'danger' : ''}"${it.disabled ? ' aria-disabled="true"' : ''}>${it.icon ? icon(it.icon) : ''}<span>${esc(it.label)}</span>${it.kbd ? kbd(it.kbd) : ''}</button>`);
      b.addEventListener('click', () => { if (it.disabled) return; close(); it.onClick?.(); });
      m.append(b);
    });
    m.addEventListener('keydown', (e) => {
      const k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); move(k === 'ArrowDown' ? 1 : -1); }
      else if (k === 'Home' || k === 'End') { e.preventDefault(); const l = all(); l[k === 'Home' ? 0 : l.length - 1]?.focus(); }
      else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === 'Tab') close(false);
    });
    paasGlobalCss();
    document.body.append(m);
    const r = button.getBoundingClientRect(), h = m.offsetHeight, w = m.offsetWidth;
    const up = r.bottom + 4 + h > innerHeight && r.top - 4 - h > 0;
    m.classList.toggle('up', up);
    m.style.top = `${up ? r.top - 4 - h : r.bottom + 4}px`;
    m.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.right - w))}px`;
    button.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', outside, true);
    addEventListener('resize', away); document.addEventListener('scroll', away, true);
    const l = all(); l[at < 0 ? l.length - 1 : 0]?.focus();
  }
  button.addEventListener('click', () => (m ? close() : open()));
  button.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(e.key === 'ArrowUp' ? -1 : 0); }
  });
  return { open, close };
}

// checklist({id, title, steps:[{label, done, action:{label, onClick} | fn}], onDismiss}) -> element: a "Get started" card
// with "2 of 4 done", a 4 px meter and Dismiss (remembered in localStorage under id). Mark steps done from real events,
// never from a click on the step. When every step is done it returns a hidden element and toasts "You're set up" once.
function checklist(o = {}) {
  const key = `paas-checklist:${o.id || o.title || 'get-started'}`;
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
  const steps = o.steps || [];
  const n = steps.filter((x) => x.done).length;
  if (get(key) === 'dismissed' || (steps.length && n === steps.length)) {
    if (steps.length && n === steps.length && get(key) !== 'dismissed' && get(key) !== 'done') { set(key, 'done'); toast("You're set up", 'ok'); }
    return el('<section class="checklist" hidden></section>');
  }
  const c = el(`<section class="checklist" aria-label="${esc(o.title || 'Get started')}"><div class="cl-head"><div><h3>${esc(o.title || 'Get started')}</h3>
    <div class="sub">${n} of ${steps.length} done</div></div><button type="button" class="btn ghost sm cl-x">Dismiss</button></div>
    <div class="cl-meter" role="progressbar" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="${n}" aria-label="${n} of ${steps.length} done"><i style="width:${steps.length ? (n / steps.length) * 100 : 0}%"></i></div><ol></ol></section>`);
  const ol = c.querySelector('ol');
  steps.forEach((st) => {
    const li = el(`<li class="${st.done ? 'done' : ''}"><span class="cl-dot" aria-hidden="true"></span><span class="cl-label">${esc(st.label)}</span><span class="sr">${st.done ? 'done' : 'to do'}</span></li>`);
    const a = typeof st.action === 'function' ? { label: 'Start', onClick: st.action } : st.action;
    if (a && !st.done) {
      const b = el(`<button type="button" class="btn tonal sm">${esc(a.label || 'Start')}</button>`);
      b.addEventListener('click', a.onClick);
      li.append(b);
    }
    ol.append(li);
  });
  c.querySelector('.cl-x').addEventListener('click', () => { set(key, 'dismissed'); c.hidden = true; o.onDismiss?.(); });
  return c;
}
// sub-tab strips that scroll sideways on a phone fade at the right edge while more tabs are hidden (runs once per page)
if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__paasSubtabs) {
  window.__paasSubtabs = true;
  const mark = () => document.querySelectorAll('.paas .subtabs').forEach((t) => t.classList.toggle('more', t.scrollWidth - t.clientWidth - t.scrollLeft > 4));
  let q = 0;
  const soon = () => { if (!q) q = requestAnimationFrame(() => { q = 0; mark(); }); };
  addEventListener('resize', soon);
  document.addEventListener('scroll', soon, true);
  new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true });
}
// <<< paas shared

// Brain tab: search and grow the offline docs library, and see what this Claude knows and can do
// (skills, agents, MCP servers, hooks, memory files). Data: server.js.

const CSS = `
.paas [hidden]{display:none!important}
.paas .syncbar{display:flex;flex-direction:column;gap:6px;margin:0 0 var(--s3)}
.paas .sb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:var(--fs-sm);line-height:1.4;padding:7px 10px;border:1px solid hsl(var(--border));border-radius:8px;background:hsl(var(--card))}
.paas .sb.ok{border-color:transparent;background:none;padding:0 2px;color:hsl(var(--muted-foreground))}
.paas .sb.warn{border-color:color-mix(in srgb,var(--c-warn) 35%,hsl(var(--border)));background:color-mix(in srgb,var(--c-warn) 7%,hsl(var(--card)))}
.paas .sb.bad{border-color:color-mix(in srgb,var(--c-bad) 35%,hsl(var(--border)));background:color-mix(in srgb,var(--c-bad) 7%,hsl(var(--card)))}
.paas .sb .dot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--c-ok)}
.paas .sb.warn .dot{background:var(--c-warn)}.paas .sb.bad .dot{background:var(--c-bad)}
.paas .sb .sbt{flex:1 1 240px;min-width:0}.paas .sb .sbt b{font-weight:600;color:hsl(var(--foreground))}
.paas .sb details{flex-basis:100%;margin:0 0 0 16px}.paas .sb details code{font-size:12px;word-break:break-word}
.paas .head .sub{font-variant-numeric:tabular-nums}
.paas .cap-seg{margin:0 0 var(--s4)}
.paas .list>.li.cap-row{flex-wrap:nowrap;align-items:center;transition:background-color .12s}
.paas .list>.li.cap-row:hover{background:hsl(var(--accent)/.5)}
.paas .cap-row .t.mono{font:500 13px/20px var(--mono)}
.paas .cap-row .actions{flex:none;flex-wrap:nowrap}.paas .list>.li.cap-row:has(.confirm){flex-wrap:wrap}.paas .cap-row:has(.confirm) .actions{flex:1 1 100%;flex-wrap:wrap}
@media (hover:hover) and (pointer:fine){.paas .cap-row .actions>.btn{opacity:0;transition:opacity .12s}.paas .cap-row:hover .actions>.btn,.paas .cap-row:focus-within .actions>.btn{opacity:1}}
@media (max-width:640px){.paas .list>.li.cap-row{flex-wrap:wrap}.paas .cap-row .actions{margin-left:0}}
.paas .cap-seg .count{margin-left:6px;height:18px;min-width:18px;font-size:11px}
.paas .dq{display:flex;gap:var(--s2);flex-wrap:wrap;align-items:center;margin:0 0 var(--s4)}
.paas .dq .search{flex:1 1 320px}.paas .dq .search>input{min-height:40px;background:var(--well)}
.paas .dq .vend{flex:0 1 180px;min-height:40px;padding:0 12px;border:1px solid hsl(var(--input));border-radius:var(--r);background:var(--well);color:inherit;font:inherit}
.paas .dq .vend:focus-visible{outline:none;border-color:hsl(var(--ring));box-shadow:0 0 0 3px hsl(var(--ring)/.22)}
.paas .dq-hint{font-size:var(--fs-xs);color:hsl(var(--muted-foreground));margin:0 0 var(--s4)}
.paas .dq-hint kbd{font-size:11px}
.paas .d-out{position:relative;margin:0 0 var(--s6)}
.paas .d-out:empty{display:none}
.paas .d-res .li{display:block}
.paas .d-res .t a{color:hsl(var(--foreground));text-decoration:none}.paas .d-res .t a:hover{color:hsl(var(--primary));text-decoration:underline;text-underline-offset:2px}
.paas .d-res .meta{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:2px;font-size:var(--fs-xs);color:hsl(var(--muted-foreground))}
.paas .d-res mark,.paas .d-res .snip b{background:var(--tonal);color:var(--tonal-fg);border-radius:3px;padding:0 2px;font-weight:500}
.paas .d-res .snip{font-size:var(--fs-sm);color:var(--tx2);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.paas .d-nores{display:flex;gap:var(--s2);flex-wrap:wrap;align-items:center;padding:var(--s5) var(--s4);border:1px dashed hsl(var(--border));border-radius:var(--r-lg);font-size:var(--fs-sm);color:var(--tx2)}
.paas .d-prog{position:absolute;left:0;right:0;top:-1px;height:2px;overflow:hidden;border-radius:1px;z-index:2}
.paas .d-prog::after{content:'';position:absolute;inset:0;width:40%;background:var(--spectrum);animation:bq-prog 1s cubic-bezier(.4,0,.2,1) infinite}
@keyframes bq-prog{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.paas .d-mine.over{border-color:hsl(var(--ring));box-shadow:0 0 0 3px hsl(var(--ring)/.18)}
.paas .d-mine .card-head{margin-bottom:var(--s3)}
.paas .d-mine .card-head .actions,.paas .card-head .acts{display:flex;gap:var(--s2);flex-wrap:wrap}
.paas .drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--s2)}
@media (hover:none){.paas .d-drophint{display:none!important}}
.paas .d-drophint{display:flex;gap:var(--s2);align-items:center;margin-top:var(--s3);font-size:var(--fs-xs);color:hsl(var(--muted-foreground))}
@media (prefers-reduced-motion:reduce){.paas .d-prog::after{animation:none;width:100%;opacity:.6}}
.paas details.fold>summary{cursor:pointer;list-style:none;display:flex;gap:var(--s2);align-items:center;min-height:32px}
.paas details.fold>summary::-webkit-details-marker{display:none}
.paas details.fold>summary::before{content:'';flex:none;width:7px;height:7px;margin:0 var(--s1);border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(-45deg);transition:transform .15s var(--ease)}
.paas details.fold[open]>summary::before{transform:rotate(45deg)}
.paas details.fold>summary h3{display:inline}
.paas details.fold details.fold{margin-top:var(--s3)}
.paas .lead{margin:0 0 var(--s3);max-width:var(--measure)}
.paas .gap-t{margin-top:var(--s3)}
.paas .card.on{border-color:hsl(var(--primary))}
.paas .card-head.nowrap{flex-wrap:nowrap;align-items:flex-start;margin:0}.paas .card-head.nowrap>div:first-child{flex:1 1 auto}.paas .card-head.nowrap>:last-child{flex:none}
.paas .bx-admin{margin-top:auto;padding-top:var(--s3);border-top:1px solid hsl(var(--border))}
.paas .list>.li.on{background:hsl(var(--accent)/.5)}
.paas .list.flush{margin-top:var(--s2)}
.paas .err{color:var(--c-bad)}
.paas .steps{display:flex;flex-wrap:wrap;gap:var(--s2) var(--s5);margin:var(--s3) 0 0;padding:0;list-style:none;font-size:var(--fs-sm);color:hsl(var(--muted-foreground))}
.paas .steps li{display:flex;gap:var(--s2);align-items:center}
.paas .det ul,.paas ul.bullets{margin:var(--s2) 0;padding-left:var(--s5);list-style:disc}.paas ul.bullets li{margin:var(--s1) 0}
.paas .snip{white-space:pre-wrap;margin-top:var(--s1)}.paas .snip b{color:hsl(var(--foreground))}
.paas .qrow{align-items:flex-end}.paas .qrow .field{margin:0}
.paas .drop{border:2px dashed hsl(var(--border));border-radius:var(--r-lg);padding:var(--s6) var(--s4);text-align:center;color:hsl(var(--muted-foreground));cursor:pointer}
.paas .drop:hover,.paas .drop.over{border-color:hsl(var(--ring));background:hsl(var(--accent))}.paas .drop[aria-disabled=true]{opacity:.55;cursor:progress}
.paas pre.log{white-space:pre-wrap;max-height:320px}
.paas .field textarea.mt{min-height:min(60vh,420px)}
.paas .field textarea.mono,.paas .field textarea.mt{font:var(--fs-sm)/1.55 var(--mono)}
.paas .sticky{position:sticky;bottom:0;z-index:2;background:hsl(var(--background));padding:var(--s3) 0;margin-top:var(--s2)}.paas .card .sticky{background:hsl(var(--card))}
.paas .check{display:inline-flex;gap:var(--s2);align-items:center;font-size:var(--fs-sm);cursor:pointer}
.paas input[type=checkbox],.paas input[type=radio]{width:16px;height:16px;min-height:0;padding:0;margin:0;flex:none;accent-color:hsl(var(--primary))}
.paas .ted td input:not([type=checkbox]),.paas .ted .t-filter{width:100%;min-width:110px;min-height:32px;padding:var(--s1) var(--s3);border:1px solid hsl(var(--input));border-radius:var(--r);background:hsl(var(--background));color:inherit;font:inherit}
.paas .ted td input.m-url{min-width:220px}.paas .ted .t-filter{margin-bottom:var(--s2)}
.paas .t-list{max-height:220px;overflow:auto;border:1px solid hsl(var(--border));border-radius:var(--r);padding:var(--s1) var(--s3)}
.paas .t-list label{display:flex;gap:var(--s2);align-items:center;padding:var(--s1) 0;font-weight:400}.paas .t-list label .tag,.paas .t-list label .sub{margin-left:auto}
@media (max-width:640px){.paas .ted td input.m-url{min-width:0}.paas pre{max-height:none}}`;

const TABS = [['docs', 'Docs library'], ['team', 'Team'], ['brains', 'Brains'], ['skills', 'Skills'], ['agents', 'Agents'], ['mcp', 'MCP & hooks'], ['memory', 'Memory']];
// Skills, Agents and MCP & hooks share one sub-tab, "Capabilities", with a switch on top (their deep links still work)
const CAPS = ['skills', 'agents', 'mcp'];
const SHOWN = [['docs', 'Docs library'], ['brains', 'Brains'], ['caps', 'Capabilities'], ['memory', 'Memory'], ['team', 'Team']];
const shownKey = (k) => (CAPS.includes(k) ? 'caps' : k);
const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
// a labelled field: the label points at the first input/textarea/select in `input` (an id is added when it has none); hint under it
let fieldSeq = 0;
const field = (label, input, hint) => {
  const own = input.match(/^\s*<(?:input|textarea|select)\b[^>]*\sid="([^"]+)"/);
  const id = own ? own[1] : `bf-${++fieldSeq}`;
  const inp = own ? input : input.replace(/^(\s*<(?:input|textarea|select))\b/, `$1 id="${id}"`);
  const linked = own || inp !== input;
  return `<div class="field"><label${linked ? ` for="${id}"` : ''}>${label}</label>${inp}${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
};

export function mount(container, api) {
  let data = null;
  let onSlashRef = null;
  let dirty = false;
  const keys = TABS.map((t) => t[0]);
  // deep links: #brain-brains (what this tab writes) or the short #brains
  const fromHash = () => { const k = location.hash.replace(/^#(brain-)?/, ''); return keys.includes(k) ? k : null; };
  const stored = () => { try { const k = sessionStorage.getItem('paas-brain-tab'); return keys.includes(k) ? k : null; } catch { return null; } };
  const linked = fromHash();
  let tab = linked || stored() || 'docs';
  // first run: a person with no brain in use opens on Brains (once per browser session, so a later pick of another
  // section sticks). Asked in parallel with the overview; renderBrains re-uses this first answer.
  let brainsFirst = null;
  let firstRunSeen = false;
  try { firstRunSeen = sessionStorage.getItem('paas-brain-firstrun') === '1'; } catch { /* storage blocked */ }
  if (!linked && !firstRunSeen) brainsFirst = api.rpc('GET', 'brains-list').catch((e) => ({ ok: false, out: String(e.message || e) }));
  const noBrainInUse = (r) => !!(r && r.ok && Array.isArray(r.brains) && !r.brains.some((b) => b.on && !b.required));
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas">${header('Brain', 'Loading…')}
    <div class="syncbar" role="status" aria-live="polite" hidden></div>
    <div class="subtabs tabs" role="tablist" aria-label="Brain sections">${SHOWN.map(([k, l]) =>
      `<button type="button" role="tab" id="brain-tab-${k}" aria-controls="brain-pane" data-k="${k}" aria-selected="${k === shownKey(tab)}" tabindex="${k === shownKey(tab) ? 0 : -1}">${l}</button>`).join('')}</div>
    <div class="guard"></div><div class="pane" id="brain-pane" role="tabpanel" aria-labelledby="brain-tab-${shownKey(tab)}">${skeleton('cards')}</div></div>`;
  const pane = container.querySelector('.pane');
  const tabBtns = [...container.querySelectorAll('.tabs button')];
  const sub = container.querySelector('.head .sub');
  const SUB = 'Search the docs library and see what this Claude knows and can do.';
  // page-level messages (share, delete, hooks) as a toast, so they show wherever the page is scrolled
  const say = (ok, t) => toast(t, ok ? 'ok' : 'bad', ok ? 3600 : 7000);

  let lastCap = CAPS.includes(tab) ? tab : 'skills';
  async function setTab(k, focus) {
    if (k === 'caps') k = lastCap;
    if (k === tab) return;
    if (dirty) {
      const g = container.querySelector('.guard');
      const b = el('<button class="btn ghost sm" type="button">Switch section</button>');
      g.append(b);
      const r = await confirmInline(b, { title: 'Discard unsaved changes?', text: 'What you typed here has not been saved.', confirmLabel: 'Discard', danger: true });
      g.innerHTML = '';
      if (!r.ok) { tabBtns.find((x) => x.dataset.k === tab)?.focus(); return; }
    }
    select(k, focus);
    render();
  }
  function select(k, focus) {
    tab = k; dirty = false; teamSynced = false;
    if (CAPS.includes(k)) lastCap = k;
    const sk = shownKey(k);
    tabBtns.forEach((x) => { const on = x.dataset.k === sk; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; if (on && focus) x.focus(); });
    pane.setAttribute('aria-labelledby', `brain-tab-${sk}`);
    try { history.replaceState(null, '', `#brain-${k}`); sessionStorage.setItem('paas-brain-tab', k); } catch { /* storage or history blocked */ }
  }
  tabBtns.forEach((b) => b.addEventListener('click', () => setTab(b.dataset.k)));
  container.querySelector('.tabs').addEventListener('keydown', (e) => {
    const ks = SHOWN.map((x) => x[0]);
    const i = ks.indexOf(shownKey(tab));
    const j = { ArrowRight: (i + 1) % ks.length, ArrowLeft: (i + ks.length - 1) % ks.length, Home: 0, End: ks.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault(); setTab(ks[j], true);
  });
  const onHash = () => { const k = fromHash(); if (k) setTab(k, false); };
  window.addEventListener('hashchange', onHash);
  container._brainCleanup = () => { window.removeEventListener('hashchange', onHash); document.removeEventListener('keydown', onSlashRef); };
  pane.addEventListener('input', (e) => { if (e.target.matches('.mt,.f-name,.f-desc,.f-when,.f-body')) dirty = true; });

  // stale-while-revalidate: the host mounts the tab afresh on every visit, so the last overview (kept on the page for
  // this session) is drawn at once and drawn again only if the server's answer differs and nothing is being typed
  const swr = (globalThis.__paasSWR ||= new Map());
  async function refresh() {
    const last = !data && swr.get('paas-brain:overview');
    if (last) { data = last; await paint(); }
    let fresh;
    try { fresh = await api.rpc('GET', 'overview'); } catch (e) {
      if (last) return;
      sub.textContent = SUB;
      pane.replaceChildren(errorBlock(e.message || String(e), () => { sub.textContent = 'Loading…'; pane.innerHTML = skeleton('cards'); refresh(); }));
      return;
    }
    swr.set('paas-brain:overview', fresh);
    data = fresh;
    if (last && (dirty || JSON.stringify(fresh) === JSON.stringify(last))) return;   // typing, or nothing new: no second draw
    await paint();
  }
  async function paint() {
    const docs = ((data.library.sources || '').split('\n')[0].match(/([\d,]+) documents/) || [])[1];
    // one quiet line of facts instead of a strip of tiles: only what is there (no zeros)
    const nn = (k, w, pl) => (k ? `${k.toLocaleString()} ${k === 1 ? w : pl || `${w}s`}` : '');
    const ndocs = Number(String(docs || '').replace(/,/g, '')) || 0;
    const lib = data.library.team ? (data.library.built ? `Team library ${data.library.team}` : `Team library ${data.library.team} not built yet`)
      : data.library.version ? '' : 'No docs library on this VM';
    const hooksOn = data.hooks.filter((h) => h.on).length;
    const facts = [lib, nn(ndocs, 'document'), nn(data.skills.length, 'skill'), nn(data.agents.length, 'agent'), nn(data.mcp.length, 'MCP server'), hooksOn ? `${hooksOn} hook${hooksOn === 1 ? '' : 's'} on` : ''].filter(Boolean);
    sub.textContent = facts.join(' · ') || SUB;
    sub.title = data.library.version ? `Docs library ${data.library.version}` : '';
    capCounts = { skills: data.skills.length, agents: data.agents.length, mcp: data.mcp.length + data.hooks.length };
    if (brainsFirst && !firstRunSeen) {
      firstRunSeen = true;
      const r = await brainsFirst;
      if (noBrainInUse(r) && tab !== 'brains') {
        select('brains', false);
        try { sessionStorage.setItem('paas-brain-firstrun', '1'); } catch { /* storage blocked */ }
      }
      if (tab !== 'brains') brainsFirst = null;               // stale by the time Brains is opened
    }
    render();
  }

  // is the brain in step with git: one line when it is, a warning with the fix when it is not (GET sync-status)
  const syncBox = container.querySelector('.syncbar');
  const SYNC_ACT = { sync: 'Sync now', apply: 'Update my copy', pull: 'Pull now' };
  async function loadSync(fetchIt) {
    const r = await api.rpc('GET', `sync-status${fetchIt ? '?fetch=1' : ''}`).catch(() => null);
    if (container.isConnected && r?.ok && Array.isArray(r.items)) paintSync(r);
  }
  function paintSync(r) {
    syncBox.hidden = !r.items.length;
    syncBox.innerHTML = r.items.map((x, i) => `<div class="sb ${x.level}"><span class="dot" aria-hidden="true"></span>
      <span class="sbt"><b>${esc(x.title)}</b> · ${esc(x.text)}</span>
      ${x.action ? `<button type="button" class="btn ${x.level === 'ok' ? 'ghost' : 'tonal'} sm sba" data-i="${i}">${icon('refresh')}${SYNC_ACT[x.action]}</button>` : ''}
      ${x.detail ? `<details><summary class="sub">Details</summary><code>${esc(x.detail)}</code></details>` : ''}</div>`).join('');
    syncBox.querySelectorAll('.sba').forEach((b) => b.addEventListener('click', async () => {
      const x = r.items[+b.dataset.i];
      const done = busy(b, x.action === 'sync' ? 'Syncing…' : 'Updating…');
      const res = x.action === 'sync' ? await runSync()
        : await api.rpc('POST', x.action === 'apply' ? 'brains-sync' : 'brains-update', { name: x.name }).catch((e) => ({ out: String(e.message || e) }));
      done();
      if (!res.ok) say(false, `${SYNC_ACT[x.action]}: ${res.out || 'failed'}`);
      else if (x.action === 'apply') say(true, 'Updated. Start a new chat to use the new version.');
      loadSync(false);
    }));
  }
  loadSync(false).then(() => loadSync(true));

  let capCounts = {};
  // the switch on top of Capabilities: Skills · Agents · MCP & hooks, each with its count (hidden when 0)
  function capSeg() {
    const b = el(`<div class="seg cap-seg" role="group" aria-label="Capabilities">${CAPS.map((k) => `<button type="button" data-cap="${k}" aria-pressed="${k === tab}">${TABS.find((t) => t[0] === k)[1]}${capCounts[k] ? `<span class="count">${capCounts[k]}</span>` : ''}</button>`).join('')}</div>`);
    b.querySelectorAll('button').forEach((x) => x.addEventListener('click', () => setTab(x.dataset.cap)));
    return b;
  }
  function render() {
    if (!data) return;
    dirty = false;
    renderInner();
  }
  const addSeg = () => { if (CAPS.includes(tab) && !pane.querySelector(':scope > .cap-seg')) pane.prepend(capSeg()); };
  function renderInner() {
    if (tab === 'docs') return renderDocs();
    if (tab === 'team') return renderTeamTab();
    if (tab === 'brains') return renderBrains();
    if (tab === 'skills') return renderSkills();
    if (tab === 'agents') return renderAgents();
    if (tab === 'memory') return renderMemory();
    renderMcp();
  }

  function renderMcp() {
    const teamN = data.mcp.filter((m) => m.source === 'team').length;
    const origin = (m) => (m.source === 'team' ? ` <span class="tag" title="Comes with your team: it leaves when you switch team (Team tab)">team ${esc(String(data.pluginTeam || '').toUpperCase())}</span>`
      : m.source === 'plugin' ? ` <span class="tag" title="Comes with the ${esc(m.plugin || '')} plugin">plugin ${esc(m.plugin || '')}</span>` : '');
    const hookSrc = (h) => (h.source === 'shared' ? 'shared' : /^(plugin|team) /.test(String(h.source || '')) ? h.source : 'yours');
    const hookFixed = (h) => (h.source === 'shared' && !h.on ? 'Your team\'s own copy runs instead' : String(h.source || '').startsWith('team ') ? 'From your team\'s git repository'
      : h.id === 'block-write-tools' ? 'On for chats without a team: keeps your storage read-only' : String(h.source || '').startsWith('plugin ') ? 'Comes with the plugin' : 'Set by root');
    pane.innerHTML = `<div class="card"><div class="card-head"><div><h3>MCP servers</h3><div class="sub">${data.mcp.length} MCP server${data.mcp.length === 1 ? '' : 's'}${teamN ? ` (${teamN} from your team)` : ''}. Check them to see which ones answer.</div></div>
        <button type="button" class="btn ghost sm chk">${icon('play')}Check MCP servers</button></div>${data.mcp.length
      ? `<div class="table-wrap"><table class="rwd"><thead><tr><th>Name</th><th>Type</th><th>Runs</th>${data.canShare ? '<th><span class="sr">Actions</span></th>' : ''}</tr></thead><tbody>${data.mcp.map((m) => `<tr><td data-label="Name"><span><b>${esc(m.name)}</b>${origin(m)}</span></td><td data-label="Type">${esc(m.type)}</td><td data-label="Runs"><code>${esc(m.target)}</code></td>
        ${data.canShare ? `<td><button type="button" class="btn link sm" data-share="mcp:${esc(m.name)}:0">${icon('share')}Share with everyone</button></td>` : ''}</tr>`).join('')}</tbody></table></div>`
      : emptyBlock('Add one from the Marketplace above, or ask your admin to add one.', '', null, { icon: 'box', title: 'No MCP servers yet' }).outerHTML}
      <pre class="st log" role="status" hidden></pre></div>
      <div class="card"><h3>Hooks</h3><div class="sub lead">Small helpers that run around Claude's steps. Switching one off applies to your chats only.</div>${data.hooks.length ? `<div class="list flush">${data.hooks.map((h) => `<div class="li">
        <div class="main"><div class="row"><span class="t">${esc(h.title)}</span><span class="tag">${esc(hookSrc(h))}</span></div>
        <div class="sub">${esc(h.about || h.command)}</div><div class="sub">${esc(h.when)}${h.matcher !== '*' ? ` · <code>${esc(h.matcher)}</code>` : ''}</div></div>
        <div class="actions">${h.canToggle ? `<span class="sub" aria-hidden="true">${h.on ? 'On' : 'Off'}</span>${switchEl(h.on, h.title, `data-hk="${esc(h.id)}"`)}` : `<span class="sub">${esc(hookFixed(h))}</span>`}</div></div>`).join('')}</div>`
        : emptyBlock('Hooks run small checks before or after Claude\'s steps. None are set up for you.', '', null, { icon: 'play', title: 'No hooks yet' }).outerHTML}</div>`;
    wireShare(renderMcp);
    pane.querySelectorAll('[data-hk]').forEach((sw) => sw.addEventListener('click', async () => {
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on)); sw.disabled = true;
      try {
        data.hooks = (await api.rpc('POST', 'hooks', { id: sw.dataset.hk, on })).hooks;
        say(true, `${data.hooks.find((h) => h.id === sw.dataset.hk)?.title || 'Hook'} is ${on ? 'on' : 'off'} for your new chats.`);
      } catch (e) { say(false, `Could not change it: ${e.message || e}`); }
      renderMcp();
      pane.querySelector(`[data-hk="${window.CSS.escape(sw.dataset.hk)}"]`)?.focus();
    }));
    pane.querySelector('.chk').addEventListener('click', async (e) => {
      const b = e.currentTarget; const pre = pane.querySelector('.st'); const done = busy(b, 'Checking…');
      pre.hidden = false; pre.textContent = 'Checking every server (this can take a minute)…';
      const r = await api.rpc('GET', 'mcp-status').catch((x) => ({ out: String(x) }));
      pre.textContent = r.out || 'No answer from the check.'; done();
    });
    pane.prepend(marketPicker(['mcp'], 'MCP servers'));
    addSeg();
  }


  // Brains: every brain root added to this VM (paas-brain). Each person uses ONE brain at a time, picked as a single choice
  // (Use this brain replaces the current one; Stop using it leaves none). Root adds brains from git, updates and removes
  // them, picks the one default brain (new people start with it) and marks brains required (on for everyone).
  async function renderBrains() {
    pane.innerHTML = skeleton('cards');
    const call = (m, p, b) => api.rpc(m, p, b).catch((e) => ({ ok: false, out: String(e.message || e) }));
    let r;
    if (brainsFirst) { r = await brainsFirst; brainsFirst = null; } else r = await call('GET', 'brains-list');
    if (tab !== 'brains') return;
    pane.innerHTML = '';
    if (!r.ok) { pane.append(errorBlock(r.out || 'brains are not set up on this VM', renderBrains)); return; }
    const root = !!r.root;
    const using = r.brains.filter((b) => b.on && !b.required);
    const always = r.brains.filter((b) => b.required);
    const none = !using.length;
    // first run (no brain in use): say what a brain is and that one is used at a time, then the cards to pick from
    if (none && r.brains.length) {
      pane.append(el(`<div class="bx-first">${callout('info', `<b>Pick your brain to get started.</b> A brain gives Claude your team's skills, tools and rules.
        You use one brain at a time: choose <b>Use this brain</b> on one of the cards below. You can switch later.`)}</div>`));
    }
    pane.append(el(`<div class="card"><h3>${none ? 'Pick your brain' : 'Your brain'}</h3>
        ${none ? '' : '<div class="sub lead">A brain is a team\'s know-how for Claude: its skills, helper agents, rules and MCP servers. You use one brain at a time: picking another one replaces it. Your chats, files and notes stay as they are.</div>'}
        <div>${using.length ? `Now using <b class="bx-now">${esc(using.map((b) => b.title).join(', '))}</b>` : '<span class="muted">No brain in use yet.</span>'}</div>
        ${none ? `<ol class="steps"><li><span class="count">1</span><span><b>Pick</b> the brain for your work.</span></li><li><span class="count">2</span><span><b>Start a new chat</b>: it has that brain's skills and agents.</span></li><li><span class="count">3</span><span><b>Switch</b> any time.</span></li></ol>` : ''}
        ${always.length ? `<div class="sub gap-t">Always on for everyone on this VM: ${always.map((b) => `<b>${esc(b.title)}</b>`).join(', ')}.</div>` : ''}</div>`));
    const st = statusLine(pane);
    // the server's answer in plain words: its last line or two, short
    const plain = (t) => String(t || 'no answer from the server').trim().split('\n').map((l) => l.trim()).filter(Boolean).slice(-2).join(' ').slice(0, 300);
    // success as a toast (most actions re-draw this section), errors stay in the section's alert line
    const said = (x, okText) => { if (x.ok) { st.say(''); toast(okText || x.out || 'Done', 'ok'); } else st.error(`That did not work: ${plain(x.out)}`); };
    if (!r.brains.length) pane.append(emptyBlock(root ? 'Add the first brain from git below.' : 'Ask your admin to add a brain to this VM.', null, null, { title: 'No brains yet', icon: 'box' }));
    const list = (title, xs) => (xs && xs.length ? `<div><b>${esc(title)}</b><ul>${xs.map((x) =>
      `<li><code>${esc(x.name || x)}</code>${x.description ? ` <span class="sub">${esc(x.description)}</span>` : ''}</li>`).join('')}</ul></div>` : '');
    const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
    const grid = el('<div class="cards" role="group" aria-label="Brains: you use one at a time"></div>');
    pane.append(grid);
    const brains = [...r.brains].sort((x, y) => (y.on - x.on) || (x.required - y.required) || String(x.title).localeCompare(y.title));
    const titleOf = (o) => (o ? o.title || o.name : '');
    // the radios show what the server holds (after a cancel or a failed change)
    const syncRadios = () => pane.querySelectorAll('.bx-admin .d').forEach((x) => { x.checked = !!r.brains.find((o) => o.name === x.dataset.name)?.default; });
    const lockDefault = (on) => pane.querySelectorAll('.bx-admin .d, .bx-admin .dclr').forEach((x) => { x.disabled = on; });
    // the one default brain: making one the default clears it on the others. If a step fails, the steps already done
    // are undone so the VM keeps its previous default, and the error shows in `out`.
    const setDefault = async (name, out) => {
      lockDefault(true);
      const done = [];
      for (const o of r.brains) {
        const want = o.name === name;
        if (!!o.default === want) continue;
        const x = await call('POST', 'brains-set', { name: o.name, default: want, required: !!o.required });
        if (!x.ok) {
          for (const u of done.reverse()) {
            const y = await call('POST', 'brains-set', { name: u.o.name, default: !u.want, required: !!u.o.required });
            if (y.ok) u.o.default = !u.want;
          }
          lockDefault(false); syncRadios();
          (out || st).error(`Could not change the default brain, so it stays as it was. The server said: ${plain(x.out)}`);
          return false;
        }
        o.default = want; done.push({ o, want });
      }
      lockDefault(false);
      const b = r.brains.find((o) => o.name === name);
      toast(b ? `${titleOf(b)} is now the default brain for new people.` : 'No default brain now: new people start without one.', 'ok');
      renderBrains();
      return true;
    };
    for (const b of brains) {
      const act = b.required ? '<span class="tag" title="On for everyone on this VM">Always on</span>'
        : b.on ? '<span class="pill ok">In use</span>' : `<button type="button" class="btn sm tonal use" aria-label="${none ? `Use ${esc(b.title)}` : `Switch to ${esc(b.title)} (replaces the brain you use now)`}">${none ? 'Use this brain' : 'Switch to this'}</button>`;
      const c = el(`<div class="card ${b.on ? 'on' : ''}" data-brain="${esc(b.name)}">
        <div class="card-head nowrap"><div class="bx-name"><h3>${esc(b.title)}</h3>${b.title === b.name ? '' : `<code class="small">${esc(b.name)}</code>`}</div>${act}</div>
        ${b.default ? '<div class="tags"><span class="tag" title="New people start with it">Default for new people</span></div>' : ''}
        <div class="sub desc"></div>
        <div class="sub bx-counts" aria-live="polite">Reading what it holds…</div>
        <details class="fold"><summary class="sub">What it holds</summary><div class="det sub"></div></details>
        ${b.on && !b.required ? '<div class="foot"><button type="button" class="btn ghost sm stop">Stop using it</button></div>' : ''}</div>`);
      const show = call('GET', `brains-show?name=${encodeURIComponent(b.name)}`);
      show.then((x) => {
        if (!x.ok) { c.querySelector('.bx-counts').innerHTML = `<span class="err">${esc(x.out || 'Could not read what it holds.')}</span>`; return; }
        if (b.title === b.name && x.description && x.description.length < 60) {
          c.querySelector('h3').textContent = x.description.replace(/ brain$/, '');
          if (b.on && !b.required) { const nb = pane.querySelector('.bx-now'); if (nb && nb.textContent === b.title) nb.textContent = c.querySelector('h3').textContent; }
          c.querySelector('.bx-name').insertAdjacentHTML('beforeend', `<code class="small">${esc(b.name)}</code>`);
        } else c.querySelector('.desc').textContent = x.description || '';
        const sum = (k) => x.plugins.reduce((t, p) => t + (p[k] || []).length, 0);
        const parts = [[sum('skills'), 'skill'], [sum('agents'), 'agent'], [sum('commands'), 'command'], [sum('mcp'), 'MCP server']].filter((q) => q[0]).map((q) => n(q[0], q[1]));
        if (x.rules) parts.push('rules');
        if (x.tabs.length) parts.push(n(x.tabs.length, 'tab'));
        c.querySelector('.bx-counts').textContent = parts.join(' · ') || 'Empty so far';
        c.querySelector('.det').innerHTML = x.plugins.map((p) => `<div class="gap-t"><b>${esc(p.name)}</b>${list('Skills', p.skills)}${list('Agents', p.agents)}${list('Commands', p.commands)}${list('MCP servers', (p.mcp || []).map((name) => ({ name })))}${p.hooks ? '<div>Has hooks: they run in every chat while the brain is in use.</div>' : ''}</div>`).join('')
          + `<div class="gap-t">Rules (CLAUDE.md): ${x.rules ? 'yes' : 'no'} · Tabs: ${esc(x.tabs.join(', ') || 'none')} · Version ${esc(x.version || '?')}${x.url ? ` · ${esc(x.url)}` : ''}</div>`;
      });
      const go = async (btn, path, busyText, okText) => {
        const done = busy(btn, busyText);
        grid.querySelectorAll('.use, .stop').forEach((x) => { x.disabled = true; });
        const x = await call('POST', path, { name: b.name });
        done(); said(x, okText);
        if (x.ok) await refresh(); else grid.querySelectorAll('.use, .stop').forEach((y) => { y.disabled = false; });
      };
      c.querySelector('.use')?.addEventListener('click', (e) => go(e.currentTarget, 'brains-use', 'Switching…', `Now using ${b.title}. Start a new chat to use it (reload the page for its own tabs).`));
      c.querySelector('.stop')?.addEventListener('click', (e) => go(e.currentTarget, 'brains-off', 'Stopping…', `${b.title} is off. New chats have no brain until you pick one.`));
      if (root) {
        // root's switches change things for everyone: each one asks first, and a failed change is put back and explained
        const a = el(`<div class="bx-admin stack tight" role="group" aria-label="Admin settings of ${esc(b.title)}">
          <div class="row"><label class="check" title="The brain new people start with (one brain only)"><input type="radio" name="bx-default" class="d" data-name="${esc(b.name)}" ${b.default ? 'checked' : ''}> Default for new people</label>
          ${b.default ? '<button type="button" class="btn link sm dclr" aria-label="Clear the default brain">Clear</button>' : ''}</div>
          <label class="check" title="On for everyone next to their own brain; people cannot switch it off"><input type="checkbox" class="q" ${b.required ? 'checked' : ''}> Always on for everyone</label>
          <div class="row"><button type="button" class="btn ghost sm up">${icon('refresh')}Update</button>
          <button type="button" class="btn danger sm rm">${icon('trash')}Remove</button></div></div>`);
        c.append(a);
        const ast = statusLine(a);
        const d = a.querySelector('.d');
        d.addEventListener('change', async () => {
          if (!d.checked) return;
          ast.error('');
          const prev = r.brains.find((o) => o.default && o.name !== b.name);
          const ok = await confirmInline(d.closest('label'), { title: `Make ${b.title} the default brain?`,
            text: `Everyone who signs in for the first time from now on starts with ${b.title}${prev ? ` instead of ${titleOf(prev)}` : ''}.`, confirmLabel: 'Make it the default' });
          if (!ok.ok) { syncRadios(); d.focus(); return; }
          if (!(await setDefault(b.name, ast))) d.focus();
        });
        a.querySelector('.dclr')?.addEventListener('click', async (e) => {
          const btn = e.currentTarget; ast.error('');
          const ok = await confirmInline(btn, { title: 'Clear the default brain?', text: 'Everyone who signs in for the first time from now on starts with no brain and picks one here.', confirmLabel: 'Clear the default' });
          if (!ok.ok) return;
          const restore = busy(btn, 'Clearing…');
          const fine = await setDefault(null, ast);
          if (!fine) { restore(); btn.focus(); }
        });
        const q = a.querySelector('.q');
        q.addEventListener('change', async () => {
          const want = q.checked; ast.error('');
          const ok = await confirmInline(q.closest('label'), want
            ? { title: `Turn ${b.title} on for everyone?`, text: `Everyone who signs in gets ${b.title} next to their own brain, and cannot switch it off.`, confirmLabel: 'Turn on for everyone' }
            : { title: `Stop ${b.title} being always on?`, text: `Everyone who signs in no longer gets ${b.title} automatically; people who want it pick it here.`, confirmLabel: 'Turn off for everyone' });
          if (!ok.ok) { q.checked = !want; q.focus(); return; }
          q.disabled = true;
          const x = await call('POST', 'brains-set', { name: b.name, default: !!b.default, required: want });
          q.disabled = false;
          if (!x.ok) { q.checked = !want; q.focus(); ast.error(`Could not change ${b.title}, so it stays as it was. The server said: ${plain(x.out)}`); return; }
          b.required = want;
          toast(`${b.title}: ${want ? 'always on for everyone' : 'no longer always on'}.`, 'ok');
          renderBrains();
        });
        a.querySelector('.up').addEventListener('click', async (e) => {
          const btn = e.currentTarget; ast.error('');
          const ok = await confirmInline(btn, { title: `Update ${b.title} from git?`, text: `Everyone who uses ${b.title} gets the new version at their next sign-in (or now, with Apply now below).`, confirmLabel: 'Update' });
          if (!ok.ok) return;
          const done = busy(btn, 'Updating…'); const x = await call('POST', 'brains-update', { name: b.name }); done();
          if (x.ok) toast(plain(x.out) || `${b.title} is up to date.`, 'ok');
          else { btn.focus(); ast.error(`Could not update ${b.title}; the version in use stays. The server said: ${plain(x.out)}`); }
        });
        a.querySelector('.rm').addEventListener('click', async (e) => {
          const btn = e.currentTarget; ast.error('');
          const ok = await confirmInline(btn, { title: `Remove ${b.title}?`, text: 'Everyone who uses it loses it, and it is deleted from this VM (its git repository is not touched).', confirmLabel: 'Remove', danger: true });
          if (!ok.ok) return;
          const done = busy(btn, 'Removing…'); const x = await call('POST', 'brains-remove', { name: b.name }); done();
          if (x.ok) { toast(`Removed ${b.title}.`, 'ok'); renderBrains(); } else { btn.focus(); ast.error(`Could not remove ${b.title}, so it stays. The server said: ${plain(x.out)}`); }
        });
      }
      grid.append(c);
    }
    if (!root) return;
    const f = el(`<form class="card" autocomplete="off"><h3>Add a brain</h3>
      <div class="sub lead">Any git repository with Claude Code content: a plugin marketplace, a plugin, skills/ and agents/ folders, or a .claude/ folder, with an optional CLAUDE.md of rules. Nothing in it is changed; its skills and agents also appear in the Marketplace.</div>
      <div class="fields">${field('Name', '<input class="bn" required pattern="[a-z][a-z0-9_\\-]{0,31}" placeholder="team-x" spellcheck="false">', 'lower-case letters, digits, dashes')}
      ${field('Git url or folder', '<input class="bu" required placeholder="https://gitlab.example.com/group/brain.git" spellcheck="false">')}</div>
      <div class="form-actions"><label class="check"><input type="checkbox" class="bd"> Make it the default for new people</label>
        <label class="check"><input type="checkbox" class="br"> Always on for everyone</label>
        <span class="grow"></span><button class="btn" type="submit">${icon('plus')}Add brain</button></div></form>`);
    const fst = statusLine(f);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const sb = f.querySelector('[type=submit]'); fst.error('');
      const name = f.querySelector('.bn').value.trim(); const def = f.querySelector('.bd').checked; const req = f.querySelector('.br').checked;
      if (def || req) {
        const what = [def && 'everyone who signs in for the first time starts with it', req && 'everyone who signs in gets it next to their own brain'].filter(Boolean).join(', and ');
        const ok = await confirmInline(sb, { title: `Add ${name} for everyone?`, text: `Everyone is affected: ${what}.`, confirmLabel: 'Add brain' });
        if (!ok.ok) return;
      }
      const done = busy(sb, 'Cloning…');
      const x = await call('POST', 'brains-add', { name, url: f.querySelector('.bu').value.trim(), default: def, required: req });
      done();
      if (!x.ok) { sb.focus(); fst.error(`Could not add ${name}. The server said: ${plain(x.out)}`); return; }
      toast(`Added ${name}.`, 'ok');
      if (def) { r.brains.push({ name, default: true }); await setDefault(name, fst); } else renderBrains();
    });
    pane.append(f);
    const ap = el(`<div class="card"><div class="card-head"><div><h3>Apply to everyone</h3><div class="sub">Updates, a new default and always-on brains reach each person at their next sign-in; this applies them now.</div></div>
      <button type="button" class="btn ghost">${icon('users')}Apply now</button></div></div>`);
    const apst = statusLine(ap);
    ap.querySelector('button').addEventListener('click', async (e) => {
      const btn = e.currentTarget; apst.error('');
      const ok = await confirmInline(btn, { title: 'Apply to everyone now?', text: 'Everyone who has an account gets the current brains now (updates, the default and always-on brains) instead of at their next sign-in. It can take a few minutes.', confirmLabel: 'Apply now' });
      if (!ok.ok) return;
      const done = busy(btn, 'Applying…'); const x = await call('POST', 'brains-apply'); done();
      if (x.ok) toast('Applied to everyone.', 'ok'); else { btn.focus(); apst.error(`Could not apply to everyone. The server said: ${plain(x.out)}`); }
    });
    pane.append(ap);
  }

  // Team tab: what a team is, which one this chat uses (one click switches), what each team carries, sync and editing
  function renderTeamTab() {
    pane.innerHTML = `<div class="teambox" data-explain="1">${skeleton('cards')}</div>`;
    renderTeam(pane.querySelector('.teambox'));
  }
  const explainOpen = () => { try { return localStorage.getItem('paas-team-explain') !== 'closed'; } catch { return true; } };
  const EXPLAIN = `<div class="card"><details class="fold texp" ${explainOpen() ? 'open' : ''}><summary><h3>What a team is</h3></summary>
        <div class="sub gap-t">A team is a complete brain profile that you switch on with one click:</div>
        <ul class="sub bullets">
          <li><b>Rules</b>: the persona and the rules Claude follows for that team's work.</li>
          <li><b>Skills and agents</b>: the team's playbooks and helpers, listed in the Skills and Agents tabs with a <span class="tag">team</span> label.</li>
          <li><b>MCP servers</b>: the team's MCP servers, set up for you automatically.</li>
          <li><b>Shared memory</b>: notes, environment and tool map that every member writes and reads, kept in the team's git repository and synced at every save and every session start.</li>
          <li><b>Other brains</b>: any other Claude Code brain in git (More, Add) works too, kept exactly as its owners publish it: its skills, agents, hooks and servers, and its own way of saving knowledge (for example merge requests).</li>
        </ul>
        <div class="sub">One team at a time; <b>No team</b> means your own rules, skills and notes. After a switch, start a new chat.</div></details></div>`;

  // Team card: which team profile this chat uses, switch it, sync its knowledge (GET/POST team, team-sync)
  let teamMsg = null;
  let teamSynced = false;                                   // the quiet background sync runs once per opening of Memory
  let syncing = null;                                       // the one in-flight team-sync promise (git clone is shared)
  function runSync() {
    if (syncing) return syncing;
    syncing = api.rpc('POST', 'team-sync').catch((x) => ({ out: x.message || String(x) })).finally(() => { syncing = null; });
    return syncing;
  }
  async function renderTeam(box) {
    const t = await api.rpc('GET', 'team').catch((e) => ({ installed: true, error: e.message || String(e) }));
    if (!box.isConnected) return;
    if (!t.installed) { box.replaceChildren(emptyBlock('Ask your admin to set up team profiles on this VM.', '', null, { icon: 'users', title: 'Teams are not set up here' })); return; }
    const teams = [...(t.teams || [])].sort((a, b) => Number(!!b.local) - Number(!!a.local));
    const cur = teams.find((x) => x.name === t.active);
    const mcpTags = (x) => (x.mcp || []).map((m) => (x.mcp_added || []).includes(m) ? `<span class="tag">${esc(m)}</span>` : `<span class="tag" title="No address or token yet: More, Edit a team">${esc(m)}: not set up</span>`).join(' ');
    const teamSkills = (data.skills || []).filter((x) => x.source === 'team');
    const teamAgents = (data.agents || []).filter((x) => x.source === 'team');
    const row = (x) => `<div class="li trow${x.name === t.active ? ' on' : ''}"><div class="main">
        <div class="row"><span class="t">${esc(x.title || x.name)}</span> <span class="sub" title="${esc(x.version || '')}">(${esc(x.name)}${x.version ? `, ${esc(String(x.version).split('-')[0])}` : ''})</span>${x.name === t.active ? ' <span class="pill ok">your team now</span>' : x.local ? '' : ' <span class="tag" title="Cloned from the team repository at the first click">not added yet</span>'}</div>
        ${x.description ? `<div class="sub">${esc(x.description)}</div>` : ''}
        <div class="sub">${esc(x.skills ?? 0)} skills, ${esc(x.agents ?? 0)} agents · MCP: ${mcpTags(x) || 'none'}${x.remote ? ` · shared memory in <code>${esc(x.remote)}</code>` : ' · shared memory on this VM'}</div>
        ${x.name === t.active && (teamSkills.length || teamAgents.length) ? `<div class="tags gap-t"><b class="small">Skills</b> ${teamSkills.map((k) => `<span class="tag" title="${esc(k.description)}">/${esc(k.name)}</span>`).join(' ') || '<span class="sub">none</span>'}</div>
        <div class="tags gap-t"><b class="small">Agents</b> ${teamAgents.map((k) => `<span class="tag" title="${esc(k.description)}">${esc(k.name)}</span>`).join(' ') || '<span class="sub">none</span>'}</div>` : ''}</div>
        ${x.name === t.active ? '' : `<div class="actions"><button type="button" class="btn ghost sm tuse" data-team="${esc(x.name)}">Switch to ${esc(x.title || x.name)}</button></div>`}</div>`;
    const need = (cur?.settings || []).filter((x) => !x.set && !x.optional).length;
    box.innerHTML = `<div class="card"><h3>Your team</h3>${t.error ? `${callout('bad', esc(t.error))}</div>` : `
      <div class="sub lead">Pick one; the next chat uses it, and one click brings you back.</div>
      <div class="seg tseg" role="group" aria-label="Team"><button type="button" data-team="none" aria-pressed="${!t.active}">No team</button>${teams.map((x) => `<button type="button" data-team="${esc(x.name)}" aria-pressed="${x.name === t.active}" title="${esc(x.description || x.name)}">${esc(x.title || x.name)}</button>`).join('')}</div>
      <div class="sub tline gap-t">${cur
        ? `<b>${esc(cur.title || cur.name)}</b>: ${cur.description ? `${esc(cur.description)} · ` : ''}${esc(cur.skills ?? 0)} skills, ${esc(cur.agents ?? 0)} agents, shared memory${cur.external && cur.plugin ? ` (its skills: /${esc(cur.plugin)}:&lt;skill&gt;)` : ''}.`
        : `Your own rules and skills, no shared team memory.${teams.length ? ' Click a team to use its brain.' : ''}`}</div>
      <div class="row"><span class="tanchor"></span><span class="stbox"></span></div></div>
      ${box.dataset.explain ? EXPLAIN : ''}
      <div class="card"><h3>Teams on this VM</h3>${teams.length ? `<div class="list flush">${teams.map(row).join('')}</div>` : emptyBlock('Add one under More below, or root publishes one into /opt/paas/teams.', '', null, { icon: 'users', title: 'No teams on this VM yet' }).outerHTML}</div>
      <div class="card">
      <details class="fold tmore"><summary><b>More: sync, git, add or edit a team</b></summary>
        <div class="row gap-t"><span class="sub grow">${cur ? (cur.remote ? `Git remote: <code>${esc(cur.remote)}</code>` : 'No git remote: the knowledge stays on this VM.') : 'No team in use.'}</span>${cur?.remote ? `<button type="button" class="btn ghost sm tcp">${icon('copy')}Copy</button>` : ''}${cur ? `<button type="button" class="btn ghost sm tsy">${icon('refresh')}Sync knowledge</button>` : ''}</div>
        <details class="fold tadd"><summary>Add a team, or any other Claude Code brain, from a git url</summary>
          <div class="sub lead gap-t">A team repository, or another brain (a plugin marketplace, a plugin folder, or skills/ and agents/): it is cloned as it is and switched like a team.</div>
          <div class="fields">${field('Name <span class="opt">optional</span>', '<input class="ta-name" placeholder="from the url" autocomplete="off" spellcheck="false">', 'lower-case letters, digits, dashes; empty: the repository\'s name')}
          ${field('Git url', '<input class="ta-url" placeholder="https://gitlab.example.com/team/brain.git" autocomplete="off" spellcheck="false">')}</div>
          <div class="form-actions"><button type="button" class="btn tonal ta-go">${icon('plus')}Add team</button></div></details>
        ${cur?.external ? `<details class="fold tenv" ${need ? 'open' : ''}><summary><span>Settings of ${esc(cur.title || cur.name)} (server addresses, tokens)${need ? ` <span class="pill warn">${need} needed</span>` : ''}</span></summary>
          <div class="sub lead gap-t">What its servers and hooks read (found in its files, or named in its brain.json). Filled values are kept for you only and never shown again; leave a field empty to keep it.</div>
          ${(cur.settings || []).map((x) => field(`${esc(x.name)}${x.optional ? ' <span class="opt">optional</span>' : ''}${x.set ? ' <span class="tag">set</span>' : ''}`,
            `<input class="te-f" data-k="${esc(x.name)}" type="${x.secret ? 'password' : 'text'}" placeholder="${esc(x.set ? (x.secret ? '•••••• (set: type to replace)' : 'set: type to replace') : (x.about || ''))}" autocomplete="off" spellcheck="false">`,
            x.about ? esc(x.about) : '')).join('')}
          <details class="fold" ${(cur.settings || []).length ? '' : 'open'}><summary class="sub">Something else, or remove one</summary>
          ${field('KEY=VALUE, one per line', '<textarea class="te-pairs mono" rows="3" placeholder="SOME_URL=https://..." spellcheck="false"></textarea>', 'KEY= with nothing after it removes that setting')}</details>
          <div class="form-actions"><button type="button" class="btn te-go">Save settings</button></div></details>` : ''}
        <details class="fold ted"><summary>Edit a team (for the whole team)</summary>
          <div class="gap-t">${field('Team to edit', `<select class="tsel">${teams.filter((x) => !x.external).map((x) => `<option value="${esc(x.name)}" ${x.name === (cur && !cur.external ? t.active : teams.find((y) => !y.external)?.name) ? 'selected' : ''}>${esc(x.title || x.name)} (${esc(x.name)})</option>`).join('') || '<option value="none">No team available</option>'}</select>`)}</div>
          <div class="ted-body"></div></details>
      </details></div>`}`;
    if (t.error) return;
    box.querySelector('.texp')?.addEventListener('toggle', (e) => { try { localStorage.setItem('paas-team-explain', e.target.open ? 'open' : 'closed'); } catch { /* storage blocked */ } });
    const st = statusLine(box.querySelector('.stbox'));
    const lead = teamMsg ? `${teamMsg} ` : '';
    if (teamMsg) { st.say(teamMsg); teamMsg = null; }
    // one click switches; the only question is about edits below that would be lost
    const switchTo = async (name, b) => {
      const x = teams.find((y) => y.name === name) || { local: true, title: '' };
      if (name === (t.active || 'none')) return;
      if (dirty) {
        const r0 = await confirmInline(box.querySelector('.tanchor'), { title: 'Switch and drop the unsaved edits?', text: 'Something below is edited and not saved.', confirmLabel: 'Switch' });
        if (!r0.ok) return;
      }
      const done = busy(b, x.local ? 'Switching…' : 'Adding…'); st.say('');
      if (syncing) await syncing;                          // never run two git operations in the same clone
      const r = await api.rpc('POST', 'team', { name }).catch((e) => ({ out: String(e) }));
      done();
      if (!r.ok) { st.error(`Not switched: ${r.out || 'unknown error'}`); return; }
      teamMsg = name === 'none' ? 'No team now. Start a new chat to work with your own rules.' : `Now on ${x.title || name}. Start a new chat to use it.`;
      teamSynced = false;
      refresh();
    };
    box.querySelectorAll('.tseg button, .trow .tuse').forEach((b) => b.addEventListener('click', () => switchTo(b.dataset.team, b)));
    box.querySelector('.tsy')?.addEventListener('click', async (e) => {
      const done = busy(e.currentTarget, 'Syncing…'); st.say('');
      const r = await runSync();
      done();
      if (r.ok) st.say(r.out || 'Synced.'); else st.error(`Not synced: ${r.out || 'unknown error'}`);
      loadSync(false);
    });
    box.querySelector('.tcp')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(cur.remote); st.say('Copied'); } catch { st.say('Could not copy: select the url and copy it by hand.'); }
    });
    box.querySelector('.ta-go')?.addEventListener('click', async (e) => {
      const name = box.querySelector('.ta-name').value.trim(); const url = box.querySelector('.ta-url').value.trim();
      if (!url) { st.error('Give the git url.'); return; }
      const done = busy(e.currentTarget, 'Cloning…'); st.say('');
      const r = await api.rpc('POST', 'team-add', { name, url }).catch((x) => ({ out: String(x) }));
      done();
      if (!r.ok) { st.error(`Not added: ${r.out || 'unknown error'}`); return; }
      teamMsg = `Added ${r.name || name}: click it above to switch.`;
      renderTeam(box);
    });
    box.querySelector('.te-go')?.addEventListener('click', async (e) => {
      const pairs = [...box.querySelectorAll('.te-f')].filter((i) => i.value.trim()).map((i) => `${i.dataset.k}=${i.value.trim()}`)
        .concat(box.querySelector('.te-pairs').value.split('\n').map((l) => l.trim()).filter(Boolean));
      if (!pairs.length) { st.error('Fill in a field, or one KEY=VALUE per line.'); return; }
      const done = busy(e.currentTarget, 'Saving…'); st.say('');
      const r = await api.rpc('POST', 'team-env', { name: cur.name, pairs }).catch((x) => ({ out: String(x) }));
      done();
      if (!r.ok) { st.error(`Not saved: ${r.out || 'unknown error'}`); return; }
      teamMsg = `${String(r.out || 'Saved').split('\n').filter(Boolean).pop()}. Start a new chat to use them.`;
      renderTeam(box);
    });
    teamEditor(box, t.active, st);
    if (t.active && !teamSynced && !syncing) {           // quiet background sync: no spinner, no dialog
      teamSynced = true;
      runSync().then((r) => {
        if (!box.isConnected) return;
        const line = (String(r.out || '').split('\n').filter(Boolean).pop() || (r.ok ? 'in sync' : 'no answer')).replace(/^brain: /, '');
        st.say(`${lead}Sync: ${line}`);
      });
    }
  }

  // Edit team (inside the Team card): load one team (GET team-show), edit its text, skills, agents and MCP servers,
  // send only what changed (POST team-edit). Tokens travel in the request body only and are never shown again.
  function teamEditor(box, active, st) {
    const det = box.querySelector('.ted'); const body = det.querySelector('.ted-body'); const sel = box.querySelector('.tsel');
    let seq = 0;
    let edDirty = false;                                   // this editor has edits that mark the pane dirty
    const clean = () => { if (edDirty) { edDirty = false; dirty = false; } };
    async function load() {
      const name = sel.value; const my = ++seq;
      clean();                                             // fresh data replaces whatever was typed
      if (!name || name === 'none') { body.innerHTML = '<div class="sub">No team to edit here: brains from git are changed in their own repository.</div>'; return; }
      body.innerHTML = skeleton('list');
      const r = await api.rpc('GET', `team-show?name=${encodeURIComponent(name)}`).catch((e) => ({ ok: false, out: e.message || String(e) }));
      if (my !== seq || !box.isConnected) return;
      if (!r.ok) { body.innerHTML = `<div role="alert">${callout('bad', esc(r.out || 'Could not load the team. Close and open this again.'))}</div>`; return; }
      form(name, r);
    }
    det.addEventListener('toggle', () => { if (det.open) load(); else clean(); });
    // another team picked while the editor holds edits: ask first; "keep" puts the dropdown back on the edited team
    let shown = sel.value;
    sel.addEventListener('change', async () => {
      if (!det.open) { shown = sel.value; return; }
      if (edDirty) {
        const picked = sel.value;
        const r = await confirmInline(sel, { title: 'Discard the unsaved team edits?', text: 'You changed this team in the editor and did not save. Switching the dropdown throws those edits away.', confirmLabel: 'Discard' });
        if (!r.ok) { sel.value = shown; return; }
        sel.value = picked;
      }
      shown = sel.value;
      load();
    });

    function form(name, d) {
      const text = (k, label, hint, rows) => field(label, `<textarea class="mono" data-k="${k}" rows="${rows}" spellcheck="false" aria-label="${esc(label)}">${esc(d[k] || '')}</textarea>`, hint);
      const pick = (kind, have, avail) => {
        const src = new Map((avail || []).map((x) => [x.name, x.source]));
        const names = [...new Set([...src.keys(), ...have])].sort((a, b) => (have.includes(b) - have.includes(a)) || a.localeCompare(b));   // chosen first
        return field(`${kind === 'skills' ? 'Skills' : 'Agents'} <span class="sub t-count" data-count="${kind}">${have.length} of ${names.length} chosen</span>`, `<input type="text" class="t-filter" data-for="${kind}" placeholder="Filter" aria-label="Filter ${kind}" autocomplete="off" spellcheck="false">
          <div class="t-list" data-list="${kind}" role="group" aria-label="${kind === 'skills' ? 'Skills' : 'Agents'} of the team">${names.length ? names.map((n) => `<label data-n="${esc(n)}"><input type="checkbox" value="${esc(n)}" ${have.includes(n) ? 'checked' : ''}> <span>${esc(n)}</span>${src.has(n) ? ` <span class="tag">${esc(src.get(n))}</span>` : ' <span class="sub">(in the team only)</span>'}</label>`).join('') : '<div class="sub">None available.</div>'}</div>`);
      };
      const servers = Object.entries(d.mcp_servers || {});
      const mrow = ([n, s]) => {
        const web = s.type === 'http' || s.type === 'sse';
        return `<tr data-m="${esc(n)}"><td data-label="Name"><b>${esc(n)}</b></td><td data-label="Type">${esc(s.type || '')}</td>
          <td data-label="URL"><input type="text" class="m-url" aria-label="URL of ${esc(n)}" value="${esc(web ? s.url || '' : s.command || '')}" ${web ? '' : 'disabled'} autocomplete="off" spellcheck="false"></td>
          <td data-label="Token">${web ? `<span class="stack tight"><input type="password" class="m-tok" aria-label="Token of ${esc(n)}" placeholder="${s.token_set ? 'token kept' : 'no token'}" autocomplete="new-password">${s.token_set ? '<label class="check sub"><input type="checkbox" class="m-clr"> Remove token</label>' : ''}</span>` : ''}</td>
          <td data-label="Set up">${s.configured ? '<span class="pill ok">yes</span>' : '<span class="pill off">no</span>'}</td><td><button type="button" class="btn danger sm m-rm" aria-pressed="false">Remove</button></td></tr>`;
      };
      body.innerHTML = `<div class="t-form">${field('Title', `<input type="text" data-k="title" value="${esc(d.title || '')}" aria-label="Title" autocomplete="off">`)}
        ${field('Description', `<input type="text" data-k="description" value="${esc(d.description || '')}" aria-label="Description" autocomplete="off">`)}
        ${text('persona', 'Persona', 'Who you work for', 6)}${text('main', 'Golden rules (main.md)', 'loaded in every session of every member: keep it short', 12)}${text('rules', 'Team rules (storage.md)', 'the team\'s domain rules file', 8)}${text('coding', 'Coding rules (coding.md)', 'read before code work', 6)}${text('environment', 'Environment template', 'the template a new member starts from', 10)}
        ${pick('skills', d.skills || [], d.available_skills)}${pick('agents', d.agents || [], d.available_agents)}
        <div class="field"><label>MCP servers</label><div class="table-wrap"><table class="rwd"><thead><tr><th>Name</th><th>Type</th><th>URL</th><th>Token</th><th>Set up</th><th><span class="sr">Actions</span></th></tr></thead><tbody>
          ${servers.map(mrow).join('')}
          <tr class="m-new"><td data-label="New"><input type="text" class="n-name" aria-label="New server name" placeholder="Add server: name" autocomplete="off" spellcheck="false"></td><td data-label="Type">http</td>
          <td data-label="URL"><input type="text" class="n-url" aria-label="New server URL" placeholder="https://..." autocomplete="off" spellcheck="false"></td>
          <td data-label="Token"><input type="password" class="n-tok" aria-label="New server token" placeholder="no token" autocomplete="new-password"></td><td></td><td></td></tr></tbody></table></div>
          <span class="hint">Tokens are stored in the team repository and visible to everyone with access to it; use read-only tokens.</span></div>
        <div class="form-actions sticky"><button type="button" class="btn t-save">Save team</button><button type="button" class="btn ghost t-cancel">Cancel</button></div></div>`;
      const root = body.firstElementChild;
      const mark = (e) => {
        if (e.target.matches('.t-filter')) return;
        edDirty = true; dirty = true;
        const list = e.target.closest('.t-list');                                                 // the "n of m chosen" count follows the boxes
        if (list) { const c = root.querySelector(`.t-count[data-count="${list.dataset.list}"]`); if (c) c.textContent = `${list.querySelectorAll('input:checked').length} of ${list.querySelectorAll('input').length} chosen`; }
      };   // filtering is not an edit
      root.addEventListener('input', mark); root.addEventListener('change', mark);

      body.querySelectorAll('.t-filter').forEach((f) => f.addEventListener('input', () => {
        const q = f.value.trim().toLowerCase();
        body.querySelectorAll(`[data-list="${f.dataset.for}"] label`).forEach((l) => { l.hidden = !!q && !l.dataset.n.toLowerCase().includes(q); });
      }));
      body.querySelectorAll('.m-rm').forEach((b) => b.addEventListener('click', () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Undo remove' : 'Remove';
        b.closest('tr').style.textDecoration = on ? 'line-through' : '';
      }));
      body.querySelector('.t-cancel').addEventListener('click', () => { clean(); det.open = false; det.querySelector('summary').focus(); });

      const checked = (kind) => [...body.querySelectorAll(`[data-list="${kind}"] input:checked`)].map((i) => i.value);
      const same = (a, b) => a.length === b.length && [...a].sort().every((x, i) => x === [...b].sort()[i]);
      const save = body.querySelector('.t-save');
      save.addEventListener('click', async () => {
        const change = {};
        for (const k of ['title', 'description', 'persona', 'main', 'rules', 'coding', 'environment']) {
          const v = body.querySelector(`[data-k="${k}"]`).value;
          if (v !== (d[k] || '')) change[k] = v;
        }
        for (const k of ['skills', 'agents']) { const c = checked(k); if (!same(c, d[k] || [])) change[k] = c; }
        const mcp = {}; const rm = [];
        for (const tr of body.querySelectorAll('tr[data-m]')) {
          const n = tr.dataset.m; const s = d.mcp_servers[n];
          if (tr.querySelector('.m-rm').getAttribute('aria-pressed') === 'true') { rm.push(n); continue; }
          const tok = tr.querySelector('.m-tok')?.value || ''; const clr = !!tr.querySelector('.m-clr')?.checked;
          const url = tr.querySelector('.m-url').value.trim();
          if (!tr.querySelector('.m-tok')) continue;
          if (url === (s.url || '') && !tok && !clr) continue;
          if (!url) { st.error(`Not saved: ${n} needs a URL.`); return; }
          mcp[n] = { url, type: s.type === 'sse' ? 'sse' : 'http' };
          if (tok) mcp[n].token = tok; else if (clr) mcp[n].token = '';
        }
        const nn = body.querySelector('.n-name').value.trim(); const nu = body.querySelector('.n-url').value.trim(); const nt = body.querySelector('.n-tok').value;
        if (nn || nu || nt) {
          if (!/^[a-z0-9][\w.-]{0,40}$/i.test(nn) || !/^https?:\/\/\S+$/.test(nu)) { st.error('Not saved: a new server needs a name and an http(s) URL.'); return; }
          if (d.mcp_servers[nn] || mcp[nn]) { st.error(`Not saved: ${nn} already exists.`); return; }
          mcp[nn] = { url: nu, type: 'http' };
          if (nt) mcp[nn].token = nt;
        }
        if (Object.keys(mcp).length) change.mcp_servers = mcp;
        if (rm.length) change.remove_mcp = rm;
        if (!Object.keys(change).length) { st.say('Nothing changed.'); return; }
        if (name === active || change.skills || change.agents || change.mcp_servers || change.remove_mcp) {
          const c = await confirmInline(save, { title: 'Save changes to this team?', text: 'This changes the team for everyone who uses it; teammates get it at their next sync.', confirmLabel: 'Save' });
          if (!c.ok) return;
        }
        const done = busy(save, 'Saving…'); st.say('');
        if (syncing) await syncing;                        // never run two git operations in the same clone
        const r = await api.rpc('POST', 'team-edit', { name, change }).catch((e) => ({ ok: false, out: e.message || String(e) }));
        done();
        if (!r.ok) { st.error(`Not saved: ${r.out || 'unknown error'}`); return; }
        teamMsg = String(r.out || '').split('\n').filter(Boolean).pop() || 'Saved.';
        clean();
        renderTeam(box);
      });
    }
    if (det.open) load();
  }

  // Memory: notes.md / environment.md / tool-map.md are yours (kept by every install); CLAUDE.md is your own copy too
  // an external brain's knowledge (its own folders in its git repository): browse, read, propose a change (a branch and a
  // merge request in its GitLab, reviewed by its team) or a new page; the person's own notes stay one click away
  let memOwn = false;
  function renderExtMemory(view = { kind: 'list' }) {
    const x = data.external;
    const saveWord = x.save === 'push' ? 'Save to its main branch' : 'Send for review (merge request)';
    const how = x.save === 'push' ? 'Changes are saved straight to its main branch (its brain.json says so).'
      : 'Changes go to it as merge requests: its team reviews them before they reach everyone.';
    const top = `<div class="sub lead"><b>${esc(x.title || x.team)}</b> keeps its knowledge in its own git repository (${x.folders.map((f) => `<code>${esc(f)}</code>`).join(', ') || 'no knowledge folder found'}${x.inbox ? `, inbox <code>${esc(x.inbox)}</code>` : ''}). ${how}</div>
      <div class="toolbar"><button type="button" class="btn ghost sm em-new">${icon('plus')}New page</button><button type="button" class="btn link sm em-own">Your own notes</button><span class="stbox"></span></div>`;
    if (view.kind === 'list') {
      const groups = new Map();
      for (const pg of x.pages) { const g = pg.path.split('/')[0] + (pg.area ? ` / ${pg.area}` : ''); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(pg); }
      const row = (pg) => `<div class="li em-row" data-path="${esc(pg.path)}" data-s="${esc(`${pg.title} ${pg.path}`.toLowerCase())}"><div class="main"><div class="t">${esc(pg.title)}</div><div class="sub truncate">${esc(pg.path)} · ${esc(new Date(pg.mtime).toLocaleDateString())}</div></div><div class="actions"><button type="button" class="btn ghost sm em-open" data-path="${esc(pg.path)}">Open</button></div></div>`;
      const rows = (xs) => `<div class="list flush">${xs.map(row).join('')}</div>`;
      pane.innerHTML = `${top}<div class="toolbar">${searchBox('Find a page by title or path', '', 'em-find')}${x.index ? `<button type="button" class="btn ghost sm em-open" data-path="${esc(x.index)}">${icon('file')}Open ${esc(x.index)}</button>` : ''}</div>
        ${x.pages.length ? [...groups.entries()].map(([g, list]) => `<div class="sec-label">${esc(g)} <span class="count">${list.length}</span></div>${rows(list)}`).join('') : emptyBlock('Add the first one with New page.', '', null, { icon: 'file', title: 'No pages yet' }).outerHTML}
        ${x.inbox ? `<div class="sec-label">Inbox: waiting to be curated (${x.inboxPages.length})</div>${x.inboxPages.length ? rows(x.inboxPages) : '<div class="sub">Empty.</div>'}` : ''}
        ${(x.rulesPages || []).length ? `<div class="sec-label">Its rules: what Claude follows in every chat (${x.rulesPages.length})</div>${rows(x.rulesPages)}` : ''}`;
      pane.querySelector('.em-find input').classList.add('em-q');
      pane.querySelector('.em-q').addEventListener('input', (e) => {
        const q = e.target.value.trim().toLowerCase();
        pane.querySelectorAll('.em-row').forEach((r) => { r.style.display = !q || r.dataset.s.includes(q) ? '' : 'none'; });
      });
    } else if (view.kind === 'page') {
      pane.innerHTML = `${top}<div class="sub lead"><code>${esc(view.path)}</code>${view.edit ? '' : ' <span class="tag">read only</span>'}</div>
        ${field('Page', `<textarea class="mt em-text" spellcheck="false" ${view.edit ? '' : 'readonly'}>${esc(view.text)}</textarea>`)}
        ${view.edit ? field('What you changed (the merge request title)', `<input class="em-title" aria-label="Change title" placeholder="brain(${esc(view.path.split('/')[1] || 'knowledge')}): what was learned" autocomplete="off">`) : ''}
        <div class="form-actions sticky">${view.edit ? `<button type="button" class="btn em-send">${esc(saveWord)}</button>` : view.path === x.index ? '' : `<button type="button" class="btn em-edit">${icon('edit')}Propose a change</button>`}<button type="button" class="btn ghost em-back">Back to the list</button><span class="stbox"></span></div><div class="em-result"></div>`;
    } else {
      const dirs = [...x.folders, ...(x.inbox ? [x.inbox] : [])];
      pane.innerHTML = `${top}${field('Folder', `<select class="em-dir">${dirs.map((d) => `<option>${esc(d)}</option>`).join('')}</select>`, 'a sub-folder can be added in the file name: networking/my-page.md')}
        ${field('File name', '<input class="em-file" placeholder="area/short-name.md" autocomplete="off" spellcheck="false">')}
        ${x.templatePages.length ? field('Start from a template', `<select class="em-tpl"><option value="">(empty page)</option>${x.templatePages.map((t) => `<option value="${esc(t.path)}">${esc(t.title)} (${esc(t.path)})</option>`).join('')}</select>`) : ''}
        ${field('Page', '<textarea class="mt em-text" spellcheck="false"></textarea>')}
        ${field('What it is about (the merge request title)', '<input class="em-title" aria-label="Change title" autocomplete="off">')}
        <div class="form-actions sticky"><button type="button" class="btn em-send">${esc(saveWord)}</button><button type="button" class="btn ghost em-back">Back to the list</button><span class="stbox"></span></div><div class="em-result"></div>`;
      pane.querySelector('.em-tpl')?.addEventListener('change', async (e) => {
        if (!e.target.value) return;
        const r = await api.rpc('GET', `ext-page?path=${encodeURIComponent(e.target.value)}`).catch(() => ({}));
        if (r.ok) pane.querySelector('.em-text').value = r.text;
      });
    }
    const st = statusLine(pane.querySelector('.stbox'));
    pane.querySelector('.em-own').addEventListener('click', () => { memOwn = true; renderMemory(); });
    pane.querySelector('.em-new').addEventListener('click', () => renderExtMemory({ kind: 'new' }));
    pane.querySelector('.em-back')?.addEventListener('click', () => { dirty = false; renderExtMemory(); });
    pane.querySelectorAll('.em-open').forEach((b) => b.addEventListener('click', async () => {
      const r = await api.rpc('GET', `ext-page?path=${encodeURIComponent(b.dataset.path)}`).catch((e) => ({ out: String(e) }));
      if (!r.ok) { st.error(r.out || 'Could not open it'); return; }
      renderExtMemory({ kind: 'page', path: r.path, text: r.text });
    }));
    pane.querySelector('.em-edit')?.addEventListener('click', () => renderExtMemory({ ...view, edit: true }));
    pane.querySelector('.em-text')?.addEventListener('input', () => { dirty = true; });
    pane.querySelector('.em-send')?.addEventListener('click', async (e) => {
      const text = pane.querySelector('.em-text').value;
      const title = pane.querySelector('.em-title')?.value.trim() || '';
      let rel = view.path;
      if (view.kind === 'new') {
        const f = pane.querySelector('.em-file').value.trim().replace(/^\/+/, '');
        if (!f) { st.error('Give the file name.'); return; }
        rel = `${pane.querySelector('.em-dir').value}/${f.endsWith('.md') ? f : `${f}.md`}`;
      }
      if (!text.trim()) { st.error('The page is empty.'); return; }
      const done = busy(e.currentTarget, x.save === 'push' ? 'Saving…' : 'Opening the merge request…'); st.say('');
      const r = await api.rpc('POST', 'ext-propose', { path: rel, text, title, create: view.kind === 'new' }).catch((er) => ({ out: String(er) }));
      done();
      if (!r.ok) { st.error(r.out || 'Not sent'); return; }
      dirty = false;
      pane.querySelector('.em-result').innerHTML = callout('ok', `<b>${esc(r.out)}</b>${r.url ? ` <a href="${esc(r.url)}" target="_blank" rel="noopener">Open it</a>` : ''}<div>${x.save === 'push' ? 'Everyone gets it at their next sync.' : 'Its team reviews it; once merged, everyone gets it at their next sync.'}</div>`);
    });
  }

  // what a memory file is, in one line above it
  function memHint(m) {
    const team = data.pluginTeam ? data.pluginTeam.toUpperCase() : '';
    const what = { 'rules/main.md': 'the golden rules', 'rules/persona.md': 'who Claude is for the team', 'rules/storage.md': 'the storage rules',
      'rules/coding.md': 'the coding rules (read before code changes)', 'persona.md': 'who Claude is', 'storage.md': 'the team\'s domain rules', 'coding.md': 'the coding rules (read before code changes)' }[m.name];
    if (m.rules === 'team') {
      return `${what ? `${what[0].toUpperCase()}${what.slice(1)} of team <b>${esc(team)}</b>. ` : `A rules file of team <b>${esc(team)}</b>. `}`
        + (m.editable ? 'Shared with the whole team: a save is committed and pushed to the team repository, and every member gets it at their next chat. Claude itself cannot change the rules. History shows every version.'
          : 'Not writable for you.');
    }
    if (m.rules === 'plugin') return `${what ? `${what[0].toUpperCase()}${what.slice(1)} of team <b>${esc(team)}</b>, ` : ''}from its plugin (paas-brain-${esc(data.pluginTeam || '')}/brain/: the team repository's older layout). To change the rules here, move the team to the new layout once (publish.py: its rules/ folder), or change them in Team, More, Edit a team.`;
    if (!m.editable) return 'Shared file: only root changes it.';
    if (m.rules === 'own') return `${what ? `${what[0].toUpperCase()}${what.slice(1)}. ` : ''}Your own copy: a brain update may replace it. Edit and save; the previous version is kept as a .bak file.`;
    if (m.name === 'CLAUDE.md') return data.pluginTeam && data.memory.some((x) => x.name === 'rules/main.md')
      ? 'Your own lines only, below the line that loads the team\'s rules (keep that line). The rules themselves are in rules/main.md, rules/persona.md, rules/storage.md and rules/coding.md here.'
      : `What Claude reads at the start of every session.${data.pluginTeam ? '' : ' A brain update replaces this file: keep lasting facts in notes.md.'} The previous version is kept as a .bak file.`;
    return 'What Claude reads at the start of every session. Edit and save; the previous version is kept as a .bak file.';
  }

  function renderMemory(i = 0, cap = null) {
    if (data.external && !memOwn && !cap) return renderExtMemory();
    const m = cap || data.memory[i];
    if (!m) { pane.replaceChildren(emptyBlock('Claude creates them the first time it saves a note.', '', null, { icon: 'file', title: 'No memory files found' })); return; }
    dirty = false;
    const capRow = (c, k) => `<div class="li"><div class="main"><div class="t">${esc(c.name)}</div><div class="sub truncate">${esc(new Date(c.mtime).toLocaleDateString())} · ${esc(c.text.split('\n')[0].replace(/^#+\s*/, '').slice(0, 80))}</div></div>
        <div class="actions"><button type="button" class="btn ghost sm" data-open="${k}">Open</button><button type="button" class="btn danger sm" data-drop="${k}">${icon('trash')}Discard</button></div></div>`;
    pane.innerHTML = `${cap ? '' : `<div class="sub lead">${data.pluginTeam ? `Team <b>${esc(data.pluginTeam.toUpperCase())}</b>: notes, environment and tool map are the team's shared memory${data.memory.some((x) => x.rules === 'team') ? ', and rules/ its rules' : ''}, synced through the team repository at every save. Switch in the Team tab.` : 'Your own memory files. Pick a team in the Team tab to share notes, environment and tool map with that team.'}</div>`}
      ${cap ? `<div class="toolbar"><button type="button" class="btn ghost sm cap-back">Back to memory files</button><span class="sub">Capture <code>${esc(m.name)}</code></span></div>` : `<div class="seg" role="group" aria-label="Memory file">${data.memory.map((x, k) => `<button type="button" data-i="${k}" aria-pressed="${k === i}">${esc(x.name)}</button>`).join('')}</div>`}
      <div class="sub gap-t lead">${cap ? 'What Claude wrote down for later. Edit it, save it, or discard it from the list.' : memHint(m)}</div>
      ${m.editable ? `${field(`${esc(m.name)}`, `<textarea class="mt" spellcheck="false">${esc(m.text)}</textarea>`)}
        <div class="form-actions sticky"><button type="button" class="btn save">Save</button><button type="button" class="btn ghost hist">${icon('clock')}History</button><span class="stbox"></span></div><div class="histbox"></div>` : `<pre>${esc(m.text)}</pre>`}
      ${cap ? '' : `<div class="sec-label">Captures <span class="count">${(data.captures || []).length}</span></div><div class="sub">What Claude wrote down for later curation (ask it to "curate the captures").</div>
      ${(data.captures || []).length ? `<div class="list flush">${data.captures.map(capRow).join('')}</div>`
        : '<div class="sub gap-t">Nothing captured yet. Claude writes a capture when it solves something worth keeping.</div>'}`}`;
    pane.querySelector('.cap-back')?.addEventListener('click', () => renderMemory(0));
    if (data.external && !cap) {
      const back = el(`<div class="toolbar"><button type="button" class="btn ghost sm em-kb">${esc(data.external.title || data.external.team)}: its knowledge</button><span class="sub">You are looking at your own notes (they are not part of ${esc(data.external.title || data.external.team)}).</span></div>`);
      pane.prepend(back);
      back.querySelector('.em-kb').addEventListener('click', () => { memOwn = false; renderMemory(); });
    }
    pane.querySelectorAll('.seg:not(.tseg) button').forEach((b) => b.addEventListener('click', () => renderMemory(Number(b.dataset.i))));
    pane.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
      const c = data.captures[Number(b.dataset.open)]; renderMemory(0, { name: `captures/${c.name}`, editable: true, text: c.text });
    }));
    pane.querySelectorAll('[data-drop]').forEach((b) => b.addEventListener('click', async () => {
      const c = data.captures[Number(b.dataset.drop)];
      const r0 = await confirmInline(b, { title: `Discard capture ${c.name}?`, text: 'It is deleted; Claude will not see it again.', confirmLabel: 'Discard', danger: true });
      if (!r0.ok) return;
      const r = await api.rpc('POST', 'memory', { name: `captures/${c.name}`, remove: true }).catch((x) => ({ out: String(x) }));
      if (!r.ok) { say(false, r.out || 'Could not discard it'); return; }
      data.captures.splice(Number(b.dataset.drop), 1); say(true, `Discarded ${c.name}`); renderMemory(i);
    }));
    const box = pane.querySelector('.stbox');
    if (!box) return;
    const st = statusLine(box);
    pane.querySelector('.mt').addEventListener('input', () => st.say('Unsaved changes'));
    pane.querySelector('.hist').addEventListener('click', async () => {
      const hb = pane.querySelector('.histbox');
      const r = await api.rpc('GET', `history?name=${encodeURIComponent(m.name)}`).catch((x) => ({ error: String(x) }));
      if (r.error) { st.error(`No history: ${r.error}`); return; }
      if (!r.repo) { hb.innerHTML = callout('info', 'No history yet: this memory is not kept in git. Ask your admin to re-run the brain install on the VM.'); return; }
      hb.innerHTML = r.entries.length ? r.entries.map((x, k) => { const d = new Date(x.when * 1000).toLocaleString();
        return `<div class="li"><div class="main"><div class="t">${esc(d)}</div><div class="sub">${esc(x.subject)}${x.author ? ` · by ${esc(x.author)}` : ''}</div></div><div class="actions"><button type="button" class="btn ghost sm" data-sha="${k}">Restore</button></div></div>`; }).join('')
        : '<div class="sub">No changes recorded yet.</div>';
      if (r.entries.length) hb.innerHTML = `<div class="sec-label">History of ${esc(m.name)}</div><div class="list flush">${hb.innerHTML}</div>`;
      hb.querySelectorAll('[data-sha]').forEach((b) => b.addEventListener('click', async () => {
        const x = r.entries[Number(b.dataset.sha)]; const d = new Date(x.when * 1000).toLocaleString();
        if (!(await confirmInline(b, { title: `Restore ${m.name} from ${d}?`, text: 'The current text is kept in history.', confirmLabel: 'Restore' })).ok) return;
        const q = await api.rpc('POST', 'restore', { name: m.name, sha: x.sha }).catch((e) => ({ out: String(e) }));
        if (!q.ok) { st.error(`Not restored: ${q.out || 'unknown error'}`); return; }
        m.text = q.text; pane.querySelector('.mt').value = q.text; dirty = false; hb.replaceChildren();
        const c = cap && data.captures.find((y) => `captures/${y.name}` === m.name); if (c) c.text = q.text;
        st.say('Restored');
      }));
    });
    pane.querySelector('.save').addEventListener('click', async (e) => {
      const text = pane.querySelector('.mt').value; const done = busy(e.currentTarget, 'Saving…');
      const r = await api.rpc('POST', 'memory', { name: m.name, text }).catch((x) => ({ out: String(x) }));
      done();
      if (r.ok) { m.text = text; if (cap) { const c = data.captures.find((x) => `captures/${x.name}` === m.name); if (c) c.text = text; } dirty = false; st.say(`Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`); } else st.error(`Not saved: ${r.out || 'unknown error'}`);
    });
  }

  // a quiet tag for where a skill or agent came from (nothing for the brain's own); "mine" reads "yours" like the rest of this tab
  const srcTag = (x) => { if (x.source === 'plugin') return ` <span class="tag" title="Comes with the ${esc(x.plugin || '')} plugin (installed with claude plugin install or the Market); read-only here">plugin ${esc(x.plugin || '')}</span>`;
    const l = { team: [data?.pluginTeam ? `team ${data.pluginTeam.toUpperCase()}` : 'team', 'Comes with your team: it leaves when you switch team (Team tab)'], market: ['market', 'Added from the Market tab'], mine: ['yours', ''] }[x.source || (x.mine ? 'mine' : '')];
    return l ? ` <span class="tag"${l[1] ? ` title="${esc(l[1])}"` : ''}>${l[0]}</span>` : ''; };
  const actions = (kind, id, o) => o.source === 'plugin' ? '<span class="sub">From a plugin: change it in the plugin itself</span>' : `<button type="button" class="btn ghost sm" data-edit="${esc(id)}">${icon('edit')}Edit</button>${o.mine && data.canShare ? `<button type="button" class="btn link sm" data-share="${kind}:${esc(id)}:${o.shared ? 1 : 0}">${o.shared ? 'Unshare' : `${icon('share')}Share with everyone`}</button>` : ''}${o.mine ? `<button type="button" class="btn danger sm" data-del="${esc(id)}">${icon('trash')}Delete</button>` : ''}`;

  function wireDelete(kind, rpcName, back) {
    pane.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      const name = b.dataset.del;
      const r0 = await confirmInline(b, { title: `Delete your ${kind} ${kind === 'skill' ? '/' : ''}${name}?`, text: 'Others who added it keep their copy.', confirmLabel: 'Delete', danger: true });
      if (!r0.ok) return;
      const r = await api.rpc('POST', rpcName, { name }).catch((x) => ({ out: String(x) }));
      if (!r.ok) { say(false, r.out || 'Could not delete it'); return; }
      say(true, `Deleted ${kind} ${name}`);
      await refresh(); back();
    }));
  }

  // Skills: edit any (whole file); create and delete yours (never touched by an install)
  // Add from the Marketplace, inside the section it fills: search, one click, it is in your own Claude (new chats)
  let marketCache = null;
  let mkKeep = null;                                         // re-opened after an add re-renders the section
  function marketPicker(kinds, what) {
    const box = el(`<details class="card fold mk"><summary><span><b>Add ${esc(what)} from the Marketplace</b> <span class="sub">to your own Claude, in one click</span></span></summary>
      <div class="gap-t">${searchBox(`Search ${what}`, '', 'mk-s')}</div>
      <div class="mk-list">${skeleton('list')}</div><div class="mk-st"></div></details>`);
    box.querySelector('.mk-s input').classList.add('mk-q');
    const st = statusLine(box.querySelector('.mk-st'));
    const draw = () => {
      const q = box.querySelector('.mk-q').value.trim().toLowerCase();
      const xs = (marketCache.items || []).filter((x) => kinds.includes(x.kind) && !x.added && (!q || `${x.name} ${x.description}`.toLowerCase().includes(q)));
      box.querySelector('.mk-list').innerHTML = xs.length ? `<div class="list flush">${xs.slice(0, 8).map((x) => `<div class="li"><div class="main"><div class="row"><span class="t">${esc(x.kind === 'skill' ? '/' : '')}${esc(x.name.split('@')[0])}</span><span class="tag">${esc(x.kind)}</span>${x.source ? `<span class="sub">from ${esc(x.source)}</span>` : ''}</div><div class="sub clamp2">${esc(x.description)}</div></div>
        <div class="actions"><button type="button" class="btn tonal sm mk-add" data-id="${esc(x.id)}">${icon('plus')}Add</button></div></div>`).join('')}</div>` + (xs.length > 8 ? `<div class="sub gap-t">${xs.length - 8} more: search to narrow it down, or open the Marketplace tab.</div>` : '')
        : `<div class="sub gap-t">${q ? 'Nothing matches. Try another word.' : 'Everything here is already added.'}</div>`;
      box.querySelectorAll('.mk-add').forEach((b) => b.addEventListener('click', async () => {
        const done = busy(b, 'Adding…');
        const r = await api.rpc('POST', 'market-add', { id: b.dataset.id }).catch((e) => ({ ok: false, out: String(e.message || e) }));
        done();
        if (!r.ok) { st.error(r.out || 'Not added'); return; }
        const it = marketCache.items.find((x) => x.id === b.dataset.id); if (it) it.added = true;
        mkKeep = { what, at: Date.now(), q: box.querySelector('.mk-q').value, msg: `Added ${b.dataset.id.split('/')[1].split('@')[0]}. Start a new chat to use it.` };
        await refresh(); render();
      }));
    };
    box.addEventListener('toggle', async () => {
      if (!box.open) return;
      if (!marketCache) marketCache = await api.rpc('GET', 'market').catch((e) => ({ ok: false, out: String(e.message || e) }));
      if (!marketCache.ok) { box.querySelector('.mk-list').innerHTML = callout('bad', `${esc(marketCache.out || 'The Marketplace did not answer.')} Close and open this again to retry.`); marketCache = null; return; }
      draw();
    });
    box.querySelector('.mk-q').addEventListener('input', () => marketCache && draw());
    if (mkKeep && mkKeep.what === what && Date.now() - mkKeep.at < 8000) {   // every render in the next seconds (refresh renders too)
      const k = mkKeep;
      box.querySelector('.mk-q').value = k.q; box.open = true; setTimeout(() => st.say(k.msg), 0);   // open: the toggle handler lists again
    }
    return box;
  }

  function renderSkills(editing = null) {
    dirty = false;
    const mine = data.skills.filter((x) => x.mine);
    const ro = editing && editing.name ? 'readonly' : '';
    const form = editing ? `<div class="card"><h3>${editing.name ? `Edit /${esc(editing.name)}` : 'New skill'}</h3>
      <div class="sub lead">A skill is a playbook Claude loads by itself when your request matches its description.</div>
      ${field('Name', `<input class="f-name" placeholder="vm-patching" value="${esc(editing.name || '')}" ${ro} spellcheck="false">`, ro ? '' : 'lower-case letters, digits and dashes; you call it as /name')}
      ${field('Description', `<input class="f-desc" placeholder="Monthly RHEL patching of the storage VMs: pre-checks, order, rollback" value="${esc(editing.description || '')}">`, 'what it does and when to use it')}
      ${field('Trigger phrases <span class="opt">optional</span>', `<input class="f-when" placeholder="&quot;patch the vms&quot;, &quot;monthly patching&quot;" value="${esc(editing.when || '')}">`, 'phrases that should bring this skill in')}
      ${field('Instructions', `<textarea class="f-body mono" rows="10" placeholder="## Steps&#10;1. ...">${esc(editing.body || '')}</textarea>`, 'Markdown: steps, commands, checks, what to report')}
      <div class="form-actions sticky"><button type="button" class="btn f-save">Save skill</button><button type="button" class="btn ghost f-cancel">Cancel</button><span class="f-stbox"></span></div></div>` : '';
    const card = (x) => `<div class="li cap-row" role="listitem"><div class="main"><div class="row"><span class="t mono">/${esc(x.name)}</span>${srcTag(x)}</div>
      <div class="sub clamp2" title="${esc(x.description)}">${esc(x.description)}</div></div><div class="actions">${actions('skill', x.dir, x)}</div></div>`;
    const others = data.skills.filter((x) => !x.mine);
    pane.innerHTML = `<div class="spread"><div><div><b>${data.skills.length}</b> skill${data.skills.length === 1 ? '' : 's'}${mine.length ? ` <span class="sub">· ${mine.length} of them yours</span>` : ''}</div>
      <div class="sub">Team skills come and go with the team; your own and Marketplace skills stay.${data.pluginName ? ` In Claude they are called /${esc(data.pluginName)}:&lt;skill&gt;.` : ''}</div></div>
      ${editing ? '' : `<button type="button" class="btn new">${icon('plus')}New skill</button>`}</div>${form}<div class="mk-slot"></div>
      ${mine.length ? `<div class="sec-label">Your skills</div><div class="list flush" role="list">${mine.map(card).join('')}</div>` : ''}
      ${others.length ? `<div class="sec-label">${data.pluginTeam ? `From your team (${esc(data.pluginTeam.toUpperCase())})` : mine.length ? 'Built in' : 'Skills'}</div><div class="list flush" role="list">${others.map(card).join('')}</div>` : ''}
      ${data.skills.length ? '' : emptyBlock('Write one with New skill, or add one from the Marketplace above.', '', null, { icon: 'file', title: 'No skills yet' }).outerHTML}`;
    if (!editing) pane.querySelector('.mk-slot').replaceWith(marketPicker(['skill', 'plugin'], 'skills and plugins'));
    pane.querySelector('.new')?.addEventListener('click', () => renderSkills({}));
    pane.querySelector('.f-cancel')?.addEventListener('click', () => renderSkills());
    const fst = pane.querySelector('.f-stbox') ? statusLine(pane.querySelector('.f-stbox')) : null;
    pane.querySelector('.f-save')?.addEventListener('click', async (e) => {
      const v = (c) => pane.querySelector(c).value; const done = busy(e.currentTarget, 'Saving…');
      const r = await api.rpc('POST', 'skill', { name: v('.f-name').trim(), description: v('.f-desc'), when: v('.f-when'), body: v('.f-body') }).catch((x) => ({ out: String(x) }));
      done();
      if (!r.ok) { fst.error(`Not saved: ${r.out || 'unknown error'}`); return; }
      await refresh(); renderSkills();
    });
    pane.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => editFile('skill', b.dataset.edit, false, renderSkills)));
    wireShare(renderSkills);
    wireDelete('skill', 'skill-delete', renderSkills);
    addSeg();
  }

  // Agents: the brain's own and yours; edit any of them, add and delete yours
  function renderAgents() {
    dirty = false;
    const card = (a) => `<div class="li cap-row" role="listitem"><div class="main"><div class="row"><span class="t">${esc(a.name)}</span>${srcTag(a)}${a.model ? `<span class="tag">${esc(a.model)}</span>` : ''}</div><div class="sub clamp2" title="${esc(a.description)}">${esc(a.description)}</div>
      ${a.tools ? `<div class="sub truncate small" title="${esc(a.tools)}">Tools: ${esc(a.tools)}</div>` : ''}</div>
      <div class="actions">${actions('agent', a.file, a)}</div></div>`;
    pane.innerHTML = `<div class="spread"><div><div><b>${data.agents.length}</b> agent${data.agents.length === 1 ? '' : 's'}</div><div class="sub">Helpers Claude hands a task to; they run with their own instructions and tools.</div></div>
      <button type="button" class="btn new">${icon('plus')}New agent</button></div><div class="mk-slot"></div>${data.agents.length ? `<div class="list flush" role="list">${data.agents.map(card).join('')}</div>`
      : emptyBlock('Add a helper Claude can hand a task to with New agent, or from the Marketplace above.', '', null, { icon: 'box', title: 'No agents yet' }).outerHTML}`;
    pane.querySelector('.mk-slot').replaceWith(marketPicker(['agent'], 'agents'));
    pane.querySelector('.new').addEventListener('click', () => editFile('agent', '', true, renderAgents));
    pane.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => editFile('agent', b.dataset.edit, false, renderAgents)));
    wireShare(renderAgents);
    wireDelete('agent', 'agent-delete', renderAgents);
    addSeg();
  }

  // asks for a short description inline (no browser prompt); resolves to the text or null when cancelled
  function askText(btn, label) {
    return new Promise((resolve) => {
      const box = el(`<div class="confirm" role="group" aria-label="Describe it">${field(esc(label), '<input class="d-in" autocomplete="off">')}
        <div class="row"><button type="button" class="btn ghost sm d-no">Cancel</button><button type="button" class="btn sm d-yes">Share</button></div></div>`);
      const done = (v) => { box.remove(); btn.hidden = false; btn.focus(); resolve(v); };
      box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } });
      box.querySelector('.d-no').addEventListener('click', () => done(null));
      box.querySelector('.d-yes').addEventListener('click', () => done(box.querySelector('.d-in').value));
      btn.hidden = true; btn.after(box); box.querySelector('.d-in').focus();
    });
  }

  // Share with everyone / Unshare (the marketplace: others see it with your name and can add it)
  function wireShare(rerender) {
    pane.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', async () => {
      const [kind, name, on] = b.dataset.share.split(':');
      const unshare = on === '1';
      let description = '';
      if (kind === 'mcp' && !unshare) {
        description = await askText(b, `Describe ${name} for the marketplace (what it gives Claude)`);
        if (description === null) return;
      }
      if (unshare && !(await confirmInline(b, { title: `Take ${kind} ${name} out of the marketplace?`, text: 'People who added it keep their copy.', confirmLabel: 'Remove' })).ok) return;
      const done = busy(b, unshare ? 'Removing…' : 'Sharing…');
      const r = await api.rpc('POST', 'share', { kind, name, unshare, description }).catch((x) => ({ out: String(x) }));
      done();
      say(!!r.ok, r.ok ? (unshare ? `Removed ${name} from the marketplace` : `Shared ${name}`) : (r.out || 'Could not do that'));
      await refresh(); rerender();
    }));
  }

  const AGENT_TEMPLATE = (name) => `---\nname: ${name || 'my-agent'}\ndescription: "What this agent does and when Claude should hand a task to it"\n`
    + 'tools: Read, Grep, Glob, Bash\nmodel: sonnet\n---\nYou are ... Your job: ...\n\n## Steps\n1. ...\n\n## Report\nReturn a short summary with ...\n';

  // the whole file of a skill or agent in an editor (header + instructions)
  async function editFile(kind, name, create, back) {
    let text = AGENT_TEMPLATE('');
    let builtin = false;
    if (!create) {
      const r = await api.rpc('GET', `file?kind=${kind}&name=${encodeURIComponent(name)}`).catch((x) => ({ out: String(x) }));
      if (!r.ok) { say(false, r.out || 'Could not open it'); return; }
      ({ text, builtin } = r);
    }
    dirty = false;
    pane.innerHTML = `<div class="card"><h3>${create ? `New ${kind}` : `Edit ${kind === 'skill' ? '/' : ''}${esc(name)}`}</h3>
      <div class="sub lead">The header between the --- lines needs <code>name:</code> and <code>description:</code> (Claude picks it by the description); below it, the instructions in Markdown.</div>
      ${builtin ? callout('info', 'Built in: a brain re-install puts the original back. Your previous version is kept as a .bak file.') : ''}
      ${create ? field('Name', '<input class="f-name" placeholder="vm-patching" spellcheck="false">', 'lower-case letters, digits and dashes') : ''}
      ${field(create ? 'File' : esc(name), `<textarea class="mt" spellcheck="false">${esc(text)}</textarea>`)}
      <div class="form-actions sticky"><button type="button" class="btn f-save">Save ${esc(kind)}</button><button type="button" class="btn ghost f-cancel">Cancel</button><span class="f-stbox"></span></div></div>`;
    const ta = pane.querySelector('.mt');
    const fst = statusLine(pane.querySelector('.f-stbox'));
    pane.querySelector('.f-name')?.addEventListener('input', (e) => { ta.value = ta.value.replace(/^name: .*$/m, `name: ${e.target.value.trim() || 'my-agent'}`); });
    pane.querySelector('.f-cancel').addEventListener('click', () => back());
    pane.querySelector('.f-save').addEventListener('click', async (e) => {
      const n = create ? pane.querySelector('.f-name').value.trim() : name; const done = busy(e.currentTarget, 'Saving…');
      const r = await api.rpc('POST', 'file', { kind, name: n, text: ta.value, create }).catch((x) => ({ out: String(x) }));
      done();
      if (!r.ok) { fst.error(`Not saved: ${r.out || 'unknown error'}`); return; }
      say(true, r.team ? 'Saved for the whole team (pushed)' : 'Saved');
      await refresh(); back();
    });
  }

  // Docs library: search on top (live, as you type), then your own documents with the one main action, Upload;
  // "Add from URL" and the upload itself open in a dialog, and files dropped on the documents card upload too
  let docsQ = ''; let docsV = '';
  function renderDocs() {
    const canAdd = data.canAddDocs !== false;
    const inbox = data.inbox.length ? `<div class="table-wrap"><table class="rwd"><thead><tr><th>File</th><th class="n">Size</th><th class="n">Added</th></tr></thead><tbody>${data.inbox.map((f) => `<tr><td data-label="File"><code>${esc(f.path)}</code></td><td class="n" data-label="Size">${kb(f.size)}</td><td class="n" data-label="Added"><time title="${esc(new Date(f.mtime).toLocaleString())}">${new Date(f.mtime).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</time></td></tr>`).join('')}</tbody></table></div>`
      : emptyBlock(canAdd ? 'Upload runbooks, PDFs or notes, or add pages by web address. Claude searches them with the rest of the library.' : '', '', null, { icon: 'file', title: 'No documents of yours yet' }).outerHTML;
    pane.innerHTML = `
      <form class="dq" role="search">${searchBox('Search the docs', docsQ)}<label class="sr" for="bv">Vendor</label><input id="bv" class="v vend" placeholder="Any vendor" value="${esc(docsV)}" autocomplete="off" spellcheck="false" title="Only one vendor's documents (optional)"></form>
      <div class="d-out" aria-live="polite"></div>
      ${canAdd ? `<section class="card d-mine" aria-label="Your added documents"><div class="card-head"><div><h3>Your documents</h3><div class="sub">PDF, HTML, Markdown or text, up to 35&nbsp;MB each. Claude can add pages too: “add this to your docs: …”</div></div>
          <div class="acts"><button type="button" class="btn tonal add">${icon('link')}Add from URL</button><button type="button" class="btn up">${icon('plus')}Upload files</button></div></div>
          ${inbox}<div class="d-drophint">${icon('download')}<span>Drop files anywhere on this card to upload them.</span></div></section>`
        : `<div class="card"><h3>Add documents</h3><div class="sub">${data.library.team ? `Your team searches its own library, <b>${esc(data.library.team)}</b>, plus the team's knowledge pages. Root adds documents to it with <code>paas-library add ${esc(data.library.team)} &lt;files&gt; --to &lt;vendor&gt;/&lt;product&gt;</code>.` : 'The docs library is shared by everyone on this VM: root adds documents to it (root\'s Brain tab).'}</div></div>`}`;
    const q = pane.querySelector('.dq .search input'); q.id = 'bq'; q.classList.add('q');
    q.placeholder = 'Search the docs: an error, an event, an API, a task…'; q.title = 'Results appear as you type. Press / to come back here.'; q.setAttribute('aria-keyshortcuts', '/');
    const vin = pane.querySelector('.v');
    const out = pane.querySelector('.d-out');
    let gen = 0; let timer = 0;
    const search = async () => {
      const term = q.value.trim(); docsQ = q.value; docsV = vin.value;
      const my = ++gen;
      if (!term) { out.innerHTML = ''; return; }
      const had = !!out.querySelector('.d-res, .d-nores');
      let skel = 0;
      if (had) out.insertAdjacentHTML('afterbegin', '<div class="d-prog"></div>');
      else skel = setTimeout(() => { if (my === gen) out.innerHTML = skeleton('list'); }, 200);
      const v = vin.value.trim();
      const r = await api.rpc('GET', `search?q=${encodeURIComponent(term)}${v ? `&vendor=${encodeURIComponent(v)}` : ''}`).catch((e) => ({ error: String(e.message || e) }));
      clearTimeout(skel);
      if (my !== gen) return;
      if (r.error) {
        out.innerHTML = '';
        const eb = errorBlock(r.error, () => search());
        eb.querySelector('span').textContent = `The search did not work: ${r.error}`;
        out.append(eb); return;
      }
      const res = r.results || [];
      const hi = (t) => esc(t).replace(/«(.*?)»/g, '<mark>$1</mark>');
      out.innerHTML = res.length ? `<div class="list flush d-res" role="list" aria-label="${res.length} results">${res.map((x) => `<div class="li" role="listitem">
        <div class="t">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>` : esc(x.title)}</div>
        <div class="meta"><span class="tag">${esc(x.vendor)}/${esc(x.product)}</span>${x.section ? `<span class="truncate">${esc(x.section)}</span>` : ''}</div>
        ${x.snippet ? `<div class="snip gap-t">${hi((x.snippet || '').slice(0, 420))}</div>` : ''}</div>`).join('')}</div>`
        : `<div class="d-nores" role="status">No documents match “${esc(term)}”${v ? ` from ${esc(v)}` : ''}. ${v ? '<button type="button" class="btn link sm d-anyv">Search every vendor</button>' : `<span class="muted">Try fewer words or a product name${canAdd ? ', or upload the document below' : ''}.</span>`}</div>`;
      out.querySelector('.d-anyv')?.addEventListener('click', () => { vin.value = ''; search(); q.focus(); });
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(search, 300); };
    q.addEventListener('input', later); vin.addEventListener('input', later);
    q.addEventListener('keydown', (e) => { if (e.key === 'Escape' && q.value) { e.preventDefault(); q.value = ''; search(); } });
    pane.querySelector('.dq').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); search(); });
    if (docsQ.trim()) search();
    if (!canAdd) return;

    // Add from URL: a dialog with the addresses and where to put them
    pane.querySelector('.add').addEventListener('click', () => {
      const m = modal({ title: 'Add pages by web address', body: `<div class="sub lead">Any address this VM can reach: wiki pages, docs sites, PDFs.</div>
          ${field('Web addresses', '<textarea class="urls" rows="4" placeholder="https://wiki.example.com/team/runbook" spellcheck="false"></textarea>', 'one per line')}
          ${field('Put it under <span class="opt">optional</span>', '<input class="to" placeholder="handbook/onboarding" spellcheck="false">', 'vendor/product')}
          <pre class="addout log" role="status" hidden></pre>`,
      actions: [{ label: 'Cancel', kind: 'ghost' }, { label: 'Add pages', kind: '', onClick: async (close, btn) => {
        const box = m.el; const pre = box.querySelector('.addout'); const urls = box.querySelector('.urls').value;
        if (!urls.trim()) { box.querySelector('.urls').focus(); return; }
        const done = busy(btn, 'Adding…');
        pre.hidden = false; pre.classList.remove('err'); pre.textContent = 'Fetching and indexing…';
        const r = await api.rpc('POST', 'add-url', { urls, to: box.querySelector('.to').value.trim() }).catch((x) => ({ out: String(x) }));
        done();
        if (r.ok) { close(); toast('Pages added to your documents.', 'ok'); refreshInbox(); return; }
        pre.textContent = `Not added: check that this VM can reach the address.\n${r.out || ''}`; pre.classList.add('err');
      } }] });
    });

    // Upload: a dialog with the drop zone, where to put the files, and the progress of each file
    let working = false;
    const uploadDialog = (files) => {
      const m = modal({ title: 'Upload files', body: `<div class="drop" tabindex="0" role="button" aria-label="Choose files to upload">${icon('download')} Drop files here or click to choose<input type="file" multiple hidden accept=".pdf,.html,.htm,.md,.markdown,.txt,.adoc,.rst"></div>
          <div class="sub gap-t">PDF, HTML, Markdown or text, up to 35&nbsp;MB each.</div>
          <div class="gap-t">${field('Put it under <span class="opt">optional</span>', '<input class="to2" placeholder="local/uploads" spellcheck="false">', 'vendor/product; empty: local/uploads')}</div>
          <pre class="upout log" role="status" hidden></pre>`, actions: [{ label: 'Done', kind: 'ghost' }] });
      const box = m.el; const drop = box.querySelector('.drop'); const input = drop.querySelector('input');
      const upload = async (fs) => {
        if (working || !fs.length) return;
        working = true; drop.setAttribute('aria-disabled', 'true');
        const pre = box.querySelector('.upout');
        pre.hidden = false; pre.textContent = '';
        let ok = 0; let fail = 0;
        try {
          for (const [i, f] of fs.entries()) {
            const tag = `(${i + 1}/${fs.length}) ${f.name}`;
            if (f.size > 35 * 1048576) { pre.textContent += `${tag}: too large (35 MB max)\n`; fail++; continue; }
            pre.textContent += `${tag}: uploading…\n`;
            const b64 = await new Promise((res) => { const rd = new FileReader(); rd.onload = () => res(String(rd.result).split(',')[1] || ''); rd.readAsDataURL(f); });
            const r = await api.rpc('POST', 'upload', { name: f.name, to: box.querySelector('.to2').value.trim(), data: b64 }).catch((x) => ({ out: String(x) }));
            if (r.ok) ok++; else fail++;
            pre.textContent += r.ok ? `${tag}: saved ${r.saved}\n` : `${tag}: ${r.out}\n`;
          }
          pre.textContent += 'Indexing…\n';
          const r = await api.rpc('POST', 'index').catch((x) => ({ out: String(x) }));
          pre.textContent += `${ok} saved, ${fail} failed. ${r.out || ''}\n`;
        } finally { working = false; drop.removeAttribute('aria-disabled'); }
        if (ok) toast(`${ok} file${ok === 1 ? '' : 's'} added to your documents.`, fail ? 'warn' : 'ok');
        refreshInbox();
      };
      drop.addEventListener('click', () => { if (!working) input.click(); });
      drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drop.click(); } });
      input.addEventListener('change', () => upload([...input.files]));
      drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('over'));
      drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); upload([...e.dataTransfer.files]); });
      if (files && files.length) upload(files);
    };
    pane.querySelector('.up').addEventListener('click', () => uploadDialog());
    const mine = pane.querySelector('.d-mine');
    mine.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); mine.classList.add('over'); } });
    mine.addEventListener('dragleave', (e) => { if (!mine.contains(e.relatedTarget)) mine.classList.remove('over'); });
    mine.addEventListener('drop', (e) => { e.preventDefault(); mine.classList.remove('over'); uploadDialog([...e.dataTransfer.files]); });
  }
  // "/" jumps to the docs search (outside fields)
  const onSlash = (e) => {
    if (e.key !== '/' || tab !== 'docs' || !container.isConnected || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || document.querySelector('dialog[open]')) return;
    const q = pane.querySelector('#bq'); if (q) { e.preventDefault(); q.focus(); q.select(); }
  };
  document.addEventListener('keydown', onSlash);
  onSlashRef = onSlash;

  async function refreshInbox() { await refresh(); }
  refresh();
}

export function unmount(container) { container._brainCleanup?.(); container.innerHTML = ''; }
