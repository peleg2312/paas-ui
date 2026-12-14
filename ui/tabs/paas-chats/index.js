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

// Chats tab: search all of this person's chats (SQLite FTS5 index, data: server.js + chats.py), open one in Chat,
// share one with colleagues (a read-only link, or a copy they can continue), open a link shared with them.
const DAY = 86400000;
const SEEN = 'paas-chats:seen';         // links this person opened (a share folder cannot be listed)
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};
const appBase = () => (window.__ROUTER_BASENAME__ || window.location.pathname.replace(/\/session\/[^/]*\/?$/, '')).replace(/\/+$/, '');
// a chat in the main Chat: the app's own route /session/<id>, a full load with the Chat tab chosen (as Schedule does)
function openChat(session) {
  try { localStorage.setItem('activeTab', 'chat'); } catch { /* storage blocked: the app opens its last tab */ }
  window.location.assign(`${appBase()}/session/${encodeURIComponent(session)}`);
}
const shareLink = (id) => `${window.location.origin}${appBase()}/#share=${id}`;
const idFrom = (s) => (String(s || '').match(/(?:share=)?([0-9a-f]{32})\b/) || [])[1] || '';
const day = (ms) => (ms ? new Date(ms).toLocaleDateString([], { dateStyle: 'medium' }) : '');
const short = (p) => (p || '').replace(/^\/home\/[^/]+\//, '~/') || 'Unknown folder';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// snippet from the index: \u0002word\u0003 marks a hit; escaped first, then marked
const marked = (s) => esc(s).replace(/\u0002/g, '<mark>').replace(/\u0003/g, '</mark>');
const ROLE = { user: 'You', assistant: 'Claude', tool: 'Tool step' };

const CSS = `
.pc [hidden]{display:none!important}
.dark .pc input,.dark .pc select{color-scheme:dark}
.pc .chk{display:inline-flex;gap:var(--s2);align-items:center;font-size:var(--fs-sm);min-height:36px;cursor:pointer}
.pc .chk input{width:16px;height:16px;margin:0;accent-color:hsl(var(--primary))}
.pc .pc-bar{margin:0 0 var(--s2)}
.pc .pc-bar .search>input{min-height:40px;background:var(--well)}
.pc .pc-chips{display:flex;flex-wrap:wrap;gap:var(--s2);align-items:center;margin:0 0 var(--s3)}
.pc .pc-pw{position:relative}
.pc .chip .ico{width:14px;height:14px;transform:rotate(90deg);opacity:.7}
.pc .chip[aria-expanded=true]{color:hsl(var(--foreground));border-color:var(--border-strong)}
.pc .pc-st{margin-left:auto;font-size:var(--fs-xs);color:hsl(var(--muted-foreground));font-variant-numeric:tabular-nums}
.pc .pc-st .live{min-height:0;font-size:inherit}
.pc .pc-pop{position:absolute;top:calc(100% + 6px);left:0;z-index:30;width:max-content;min-width:220px;max-width:min(340px,calc(100vw - 32px));max-height:360px;overflow:auto;padding:4px;background:hsl(var(--popover));color:hsl(var(--popover-foreground,var(--foreground)));border:1px solid hsl(var(--border));border-radius:12px;box-shadow:var(--e3);transform-origin:top left;animation:pc-pop .18s cubic-bezier(.23,1,.32,1)}
@keyframes pc-pop{from{opacity:0;transform:scale(.97) translateY(-4px)}}
.pc .pc-opt{display:flex;width:100%;align-items:center;gap:var(--s2);min-height:34px;padding:0 10px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;font-size:var(--fs-sm);text-align:left;cursor:pointer;transition:background-color .12s}
.pc .pc-opt:hover,.pc .pc-opt:focus-visible{background:hsl(var(--accent));outline:none}
.pc .pc-opt .ico{width:14px;height:14px;flex:none;color:hsl(var(--primary));visibility:hidden}
.pc .pc-opt[aria-checked=true]{font-weight:600}.pc .pc-opt[aria-checked=true] .ico{visibility:visible}
.pc .pc-opt .count{margin-left:auto}
.pc .pc-pf{padding:4px 4px 6px}.pc .pc-pf .search>input{min-height:32px}
.pc .pc-none{padding:8px 10px;font-size:var(--fs-sm);color:hsl(var(--muted-foreground))}
.pc .pc-custom{border-top:1px solid hsl(var(--border));margin-top:4px;padding:8px 10px 6px}
.pc .pc-cl{font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));margin-bottom:6px}.pc .pc-cl.on{color:hsl(var(--primary))}
.pc .pc-dates{display:flex;gap:var(--s2)}
.pc .pc-dates label{display:flex;flex-direction:column;gap:2px;font-size:var(--fs-xs);color:var(--tx2);flex:1 1 0}
.pc .pc-dates input{min-height:32px;padding:0 8px;border:1px solid hsl(var(--input));border-radius:var(--r-md);background:var(--well);color:inherit;font:inherit;font-size:var(--fs-sm);font-variant-numeric:tabular-nums}
.pc .pc-res{position:relative}
.pc .pc-prog{position:absolute;left:0;right:0;top:-1px;height:2px;border-radius:1px;overflow:hidden;z-index:2}
.pc .pc-prog::after{content:'';position:absolute;inset:0;width:40%;background:var(--spectrum);animation:pc-prog 1s cubic-bezier(.4,0,.2,1) infinite}
@keyframes pc-prog{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.pc [aria-busy=true] .pc-list{opacity:.6;transition:opacity .12s}
.pc .pc-list{margin-top:0}
.pc .pc-g{padding:14px var(--s4) 6px;font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));border-bottom:1px solid hsl(var(--border));background:hsl(var(--card))}
.pc .pc-list>.pc-g:first-child{padding-top:10px}
.pc .pc-list>.li.res{flex-wrap:nowrap;align-items:center;min-height:56px;padding:var(--s2) var(--s4);cursor:pointer;transition:background-color .12s;animation:pc-in .16s cubic-bezier(.23,1,.32,1) both}
@keyframes pc-in{from{opacity:0;transform:translateY(4px)}}
.pc .pc-list>.li.res:hover{background:hsl(var(--accent)/.6)}
.pc .pc-list>.li.res:focus-within{background:hsl(var(--accent)/.6)}
.pc .res .main{flex:1 1 auto;min-width:0}
.pc .res .meta{display:flex;gap:6px;align-items:center;margin-top:2px;font-size:var(--fs-xs);color:hsl(var(--muted-foreground));font-variant-numeric:tabular-nums;min-width:0}
.pc .res .meta>.truncate{max-width:40ch}
.pc .res .actions{flex:none;flex-wrap:nowrap}
@media (hover:hover) and (pointer:fine){.pc .res .actions{opacity:0;transition:opacity .12s}.pc .res:hover .actions,.pc .res:focus-within .actions{opacity:1}}
.pc .res.stub .t{color:var(--tx2)}
.pc .res .snip{font-size:var(--fs-sm);color:var(--tx2);margin-top:var(--s1);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pc .res .snip b{font-weight:600;color:hsl(var(--foreground));margin-right:var(--s2)}
.pc mark{background:var(--tonal);color:var(--tonal-fg);border-radius:3px;padding:0 2px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.pc .pc-nores{display:flex;flex-wrap:wrap;gap:var(--s2);align-items:center;padding:var(--s5) var(--s4);border:1px dashed hsl(var(--border));border-radius:var(--r-lg);font-size:var(--fs-sm);color:var(--tx2)}
.pc .li .btn.link.t{display:block;max-width:100%;padding:0;min-height:0;font-size:var(--fs-md);font-weight:500;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:hsl(var(--foreground));text-decoration:none}.pc .li .btn.link.t:hover{background:none;text-decoration:none}
.pc .li .btn.link.t:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:2px;border-radius:4px}
@media (prefers-reduced-motion:reduce){.pc .pc-pop,.pc .pc-list>.li.res{animation:none}.pc .pc-prog::after{animation:none;width:100%;opacity:.6}}
.pc .li .confirm{flex:1 1 100%}
.pc .card>.card-head:first-child{margin-bottom:var(--s4)}
.pc .more{display:flex;justify-content:center;margin-top:var(--s4)}
.pc .back .ico{transform:rotate(180deg)}
.pc fieldset{border:0;margin:0 0 var(--s3);padding:0;min-width:0}
.pc legend{font-weight:600;font-size:var(--fs-sm);padding:0;margin-bottom:var(--s1)}
.pc .opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:0 var(--s6);margin-top:var(--s3)}
.pc .radio{display:flex;flex-direction:column;gap:var(--s1)}.pc .radio .chk{align-items:flex-start;min-height:28px}.pc .radio .chk input{margin-top:3px}
.pc .link{display:flex;gap:var(--s2);align-items:center;flex-wrap:wrap}.pc .link input{flex:1 1 260px}
.pc .msgs{margin-top:var(--s2)}
.pc .msg{border-left:3px solid hsl(var(--border));padding:var(--s1) 0 var(--s1) var(--s3);margin:var(--s3) 0}
.pc .msg.user{border-left-color:hsl(var(--primary))}
.pc .msg .who{font-size:var(--fs-xs);font-weight:600;color:hsl(var(--muted-foreground));letter-spacing:.01em;display:flex;gap:var(--s2);align-items:center}
.pc .msg .who .muted{font-weight:400;text-transform:none;letter-spacing:0}
.pc .msg .txt{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:var(--s1)}
.pc .msg.off .txt,.pc .msg.off details{opacity:.45}.pc .msg.off{border-left-style:dashed}
.pc details.tool{margin-top:var(--s2);font-size:var(--fs-sm)}.pc details.tool summary{cursor:pointer;color:hsl(var(--muted-foreground))}
.pc details.tool pre{white-space:pre-wrap;word-break:break-word;font-size:var(--fs-xs);max-height:320px}
.pc .note{font-size:var(--fs-xs);color:hsl(var(--muted-foreground));font-style:italic;margin-top:var(--s1)}
@media (max-width:640px){.pc .link .btn{flex:1 1 100%}.pc .open-row .btn{flex:1 1 100%}.pc .pc-st{flex:1 1 100%;margin-left:0}.pc .res .actions .btn.sm{padding:0 10px}.pc .res .meta>.truncate{max-width:18ch}}`;

export function mount(container, api) {
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas pc">${header('Chats', 'Search everything you asked and Claude answered, and share a chat with colleagues.')}
    <div class="subtabs" role="tablist" aria-label="Chats sections">
      <button type="button" role="tab" id="pc-t-search" data-v="search" aria-selected="true" aria-controls="pc-panel">Search</button>
      <button type="button" role="tab" id="pc-t-mine" data-v="mine" aria-selected="false" aria-controls="pc-panel" tabindex="-1">My shares</button>
      <button type="button" role="tab" id="pc-t-open" data-v="open" aria-selected="false" aria-controls="pc-panel" tabindex="-1">Open a shared link</button></div>
    <div data-body id="pc-panel" role="tabpanel" aria-labelledby="pc-t-search"></div></div>`;
  const body = container.querySelector('[data-body]');
  const tabs = [...container.querySelectorAll('[role=tab]')];
  // each view puts its own status line next to what it is about (set by the view; this one only until then)
  let st = { say() {}, error() {} };
  const statusIn = (box) => { st = statusLine(box); return st; };
  // chats.py errors come back as {error}: the host drops the body of a failed answer, so the server answers 200
  const call = async (method, p, b) => { const r = await api.rpc(method, p, b); if (r && r.error) throw new Error(r.error); return r; };
  const state = { q: '', folder: '', from: '', to: '', tools: false, folders: null, view: 'search' };
  const cleanups = [];
  let offDoc = null;
  cleanups.push(() => offDoc?.());
  container._pcCleanup = () => cleanups.splice(0).forEach((f) => f());
  let gen = 0;

  function mark(v) {
    tabs.forEach((t) => { const on = t.dataset.v === v; t.setAttribute('aria-selected', String(on)); t.tabIndex = on || (!v && t.dataset.v === 'search') ? 0 : -1; });
    const cur = tabs.find((t) => t.dataset.v === v);
    if (cur) body.setAttribute('aria-labelledby', cur.id);
  }
  function select(v) {
    state.view = v;
    mark(v);
    if (v === 'search') renderSearch();
    else if (v === 'mine') renderMine();
    else renderOpen();
  }
  const clearHash = () => { if (location.hash.includes('share=')) history.replaceState(null, '', location.pathname + location.search); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { clearHash(); select(t.dataset.v); });
    t.addEventListener('keydown', (e) => {
      const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k == null) return;
      e.preventDefault();
      const n = tabs[(k + tabs.length) % tabs.length];
      n.focus(); clearHash(); select(n.dataset.v);
    });
  });

  // ---------------------------------------------------------------- search and the chat list
  // one toolbar: the search box, then filter chips (Folder, Date, Tool steps) that open a small menu; the list below
  // shows the recent chats until something is typed, then the matches with the words highlighted
  const DATES = [['', 'Any time'], ['0', 'Today'], ['7', 'Last 7 days'], ['30', 'Last 30 days']];
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
  const preset = () => DATES.find(([n]) => n && state.from === ago(Number(n)) && !state.to);
  const dateLabel = () => {
    if (!state.from && !state.to) return '';
    const p = preset(); if (p) return p[1];
    const f = (v) => new Date(`${v}T00:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' });
    return state.from && state.to ? `${f(state.from)} – ${f(state.to)}` : state.from ? `From ${f(state.from)}` : `Until ${f(state.to)}`;
  };
  const filtered = () => !!(state.folder || state.from || state.to || state.tools);

  function renderSearch() {
    body.innerHTML = `<form class="pc-bar" role="search">${searchBox('Search your chats', state.q)}</form>
      <div class="pc-chips" role="group" aria-label="Filters">
        <div class="pc-pw"><button type="button" class="chip" data-fc="folder" aria-haspopup="true" aria-expanded="false"></button></div>
        <div class="pc-pw"><button type="button" class="chip" data-fc="date" aria-haspopup="true" aria-expanded="false"></button></div>
        <button type="button" class="chip" data-fc="tools" aria-pressed="false" title="Also search the commands Claude ran and their short outputs">Tool steps</button>
        <button type="button" class="btn link sm" data-clear hidden>Clear filters</button>
        <span class="pc-st" data-st></span></div>
      <div class="pc-res"><div class="pc-prog" hidden></div><div data-list></div></div>`;
    const q = body.querySelector('.search input'); q.id = 'pc-q'; q.placeholder = 'Search chats: words or “a phrase”';
    q.setAttribute('aria-keyshortcuts', '/');
    const fc = (k) => body.querySelector(`[data-fc=${k}]`);
    const clear = body.querySelector('[data-clear]');
    statusIn(body.querySelector('[data-st]'));
    const sync = () => {
      const fo = state.folder ? short(state.folder).replace(/^~\//, '') : '';
      fc('folder').innerHTML = `${esc(fo ? `Folder: ${fo}` : 'Folder')}${icon('chevron')}`;
      fc('folder').setAttribute('aria-pressed', String(!!fo)); fc('folder').title = fo ? state.folder : 'Only chats from one folder';
      const dl = dateLabel();
      fc('date').innerHTML = `${esc(dl || 'Date')}${icon('chevron')}`;
      fc('date').setAttribute('aria-pressed', String(!!dl));
      fc('tools').setAttribute('aria-pressed', String(state.tools));
      clear.hidden = !filtered();
    };
    // a small menu under its chip: Escape or a click outside closes it, focus goes back to the chip
    let open = null;
    const close = (focus) => { if (!open) return; const { pop, chip } = open; open = null; pop.remove(); chip.setAttribute('aria-expanded', 'false'); if (focus) chip.focus(); };
    const popOpen = (chip, html, wire) => {
      const was = open && open.chip === chip; close(false); if (was) return;
      const pop = el(`<div class="pc-pop" role="dialog" aria-label="${esc(chip.textContent)}">${html}</div>`);
      chip.after(pop); chip.setAttribute('aria-expanded', 'true'); open = { pop, chip };
      pop.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
        const opts = [...pop.querySelectorAll('.pc-opt')]; const i = opts.indexOf(document.activeElement);
        if (i >= 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); opts[(i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length].focus(); }
      });
      wire(pop);
      (pop.querySelector('[aria-checked=true]') || pop.querySelector('input,button'))?.focus();
    };
    const onDoc = (e) => { if (open && !open.pop.contains(e.target) && e.target !== open.chip && !open.chip.contains(e.target)) close(false); };
    offDoc?.();
    document.addEventListener('pointerdown', onDoc, true);
    offDoc = () => document.removeEventListener('pointerdown', onDoc, true);
    const opt = (v, label, on, extra = '') => `<button type="button" class="pc-opt" role="menuitemradio" aria-checked="${on}" data-val="${esc(v)}">${icon('check')}<span class="truncate">${esc(label)}</span>${extra}</button>`;
    fc('folder').addEventListener('click', () => {
      const fs = state.folders || [];
      popOpen(fc('folder'), `${fs.length > 8 ? `<div class="pc-pf">${searchBox('Find a folder')}</div>` : ''}<div class="pc-opts" role="menu">${opt('', 'All folders', !state.folder)}
        ${fs.map((x) => opt(x.folder, short(x.folder), state.folder === x.folder, `<span class="count">${x.chats}</span>`)).join('')}
        ${state.folders ? '' : '<div class="pc-none">Loading folders…</div>'}</div>`, (pop) => {
        pop.querySelectorAll('.pc-opt').forEach((b) => b.addEventListener('click', () => { state.folder = b.dataset.val; sync(); close(true); run(); }));
        const fi = pop.querySelector('.pc-pf input');
        fi?.addEventListener('input', () => { const t = fi.value.trim().toLowerCase(); pop.querySelectorAll('.pc-opt').forEach((b) => { b.hidden = !!t && !!b.dataset.val && !b.dataset.val.toLowerCase().includes(t); }); });
      });
    });
    fc('date').addEventListener('click', () => {
      const p = preset(); const custom = !!(state.from || state.to) && !p;
      popOpen(fc('date'), `<div class="pc-opts" role="menu">${DATES.map(([n, l]) => opt(n, l, n ? p?.[0] === n : !state.from && !state.to)).join('')}</div>
        <div class="pc-custom"><div class="pc-cl${custom ? ' on' : ''}">Custom range</div><div class="pc-dates">
        <label><span>From</span><input type="date" class="input" id="pc-from" value="${esc(state.from)}"></label>
        <label><span>To</span><input type="date" class="input" id="pc-to" value="${esc(state.to)}"></label></div></div>`, (pop) => {
        pop.querySelectorAll('.pc-opt').forEach((b) => b.addEventListener('click', () => {
          state.from = b.dataset.val ? ago(Number(b.dataset.val)) : ''; state.to = ''; sync(); close(true); run();
        }));
        const from = pop.querySelector('#pc-from'); const to = pop.querySelector('#pc-to');
        const lim = () => { to.min = from.value; from.max = to.value; };
        lim();
        from.addEventListener('change', () => { state.from = from.value; lim(); sync(); run(); });
        to.addEventListener('change', () => { state.to = to.value; lim(); sync(); run(); });
      });
    });
    fc('tools').addEventListener('click', () => { state.tools = !state.tools; sync(); if (state.q.trim()) run(); });
    clear.addEventListener('click', () => { Object.assign(state, { folder: '', from: '', to: '', tools: false }); close(false); sync(); run(); q.focus(); });
    if (!state.folders) call('GET', 'folders').then((r) => { state.folders = r.folders || []; }).catch(() => { state.folders = []; });
    let timer;
    const go = () => { clearTimeout(timer); timer = setTimeout(run, 200); };
    q.addEventListener('input', () => { state.q = q.value; go(); });
    q.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && q.value) { e.preventDefault(); q.value = ''; state.q = ''; clearTimeout(timer); run(); }
      if (e.key === 'ArrowDown') { const t = body.querySelector('.res .t'); if (t) { e.preventDefault(); t.focus(); } }
    });
    body.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); run(); });
    sync();
    run();
    q.focus();
  }
  // "/" jumps to the search box (outside fields), arrows move between results, as in a mail list
  const onKey = (e) => {
    if (state.view !== 'search' || !container.isConnected) return;
    const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (e.key === '/' && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) { const q = body.querySelector('#pc-q'); if (q) { e.preventDefault(); q.focus(); q.select(); } return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.matches?.('.res .t')) {
      const ts = [...body.querySelectorAll('.res .t')]; const i = ts.indexOf(e.target);
      e.preventDefault();
      if (e.key === 'ArrowUp' && i === 0) body.querySelector('#pc-q')?.focus(); else ts[Math.max(0, Math.min(ts.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
    }
  };
  document.addEventListener('keydown', onKey);
  cleanups.push(() => document.removeEventListener('keydown', onKey));

  function params(extra = {}) {
    const p = new URLSearchParams();
    if (state.q.trim()) p.set('q', state.q.trim());
    if (state.folder) p.set('folder', state.folder);
    if (state.from) p.set('from', String(new Date(`${state.from}T00:00:00`).getTime()));
    if (state.to) p.set('to', String(new Date(`${state.to}T00:00:00`).getTime() + DAY - 1));
    if (state.tools) p.set('tools', '1');
    for (const [k, v] of Object.entries(extra)) p.set(k, String(v));
    return p.toString();
  }

  // the words of the query (a "phrase" counts as one), to mark them in titles
  const words = () => (state.q.match(/"[^"]+"|\S+/g) || []).map((w) => w.replace(/^"|"$/g, '').replace(/[*^]/g, '')).filter((w) => w.length > 1);
  const hl = (text, ws) => {
    if (!ws.length) return esc(text);
    const re = new RegExp(`(${ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    return String(text).split(re).map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join('');
  };
  const group = (ms) => {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0); const t = t0.getTime();
    return !ms ? 'Earlier' : ms >= t ? 'Today' : ms >= t - DAY ? 'Yesterday' : ms >= t - 6 * DAY ? 'Previous 7 days' : ms >= t - 29 * DAY ? 'Previous 30 days' : 'Earlier';
  };

  async function run(more) {
    const list = body.querySelector('[data-list]');
    if (!list) return;
    const my = ++gen;
    const searching = !!state.q.trim();
    const shown = more ? list.querySelectorAll('.res').length : 0;
    const moreBtn = list.querySelector('[data-more] button');
    const restore = more && moreBtn ? busy(moreBtn, 'Loading…') : null;
    // known content stays while the next answer comes (a thin line shows work); a skeleton only on a first, slow load
    const prog = body.querySelector('.pc-prog');
    const had = !!list.querySelector('.res, .pc-nores');
    let skel = null;
    if (!more) {
      if (had) { prog.hidden = false; list.setAttribute('aria-busy', 'true'); } else if (!list.querySelector('.skel')) skel = setTimeout(() => { if (my === gen) list.innerHTML = skeleton('list'); }, 200);
    }
    const doneLoading = () => { clearTimeout(skel); prog.hidden = true; list.removeAttribute('aria-busy'); };
    let r;
    try {
      if (searching) {
        // chats the index has not reached yet (or whose file is gone) can still match by their title
        const [hits, titled] = await Promise.all([call('GET', `search?${params()}`), call('GET', `chats?${params({ title: state.q.trim(), limit: 20 })}`).catch(() => null)]);
        r = hits;
        const have = new Set((r.results || []).map((x) => x.id));
        const extra = ((titled && titled.chats) || []).filter((x) => x.unindexed && !have.has(x.id));
        if (extra.length) r = { ...r, results: [...(r.results || []), ...extra] };
      } else r = await call('GET', `chats?${params({ offset: shown, limit: 50 })}`);
    } catch (e) {
      if (my !== gen) return;
      doneLoading();
      if (restore) { restore(); st.error(`Could not load more chats: ${e.message || e}`); return; }
      list.innerHTML = ''; list.append(errorBlock(e.message || e, () => { list.innerHTML = ''; run(); }));
      return;
    }
    if (my !== gen) return;
    doneLoading();
    const items = (searching ? r.results : r.chats) || [];
    if (!more) list.innerHTML = '';
    list.querySelector('[data-more]')?.remove();
    if (!items.length && !more) {
      st.say('');
      if (searching || filtered()) {
        // no results: one line in the list area, the toolbar stays as it is
        const nr = el(`<div class="pc-nores" role="status"><span>${searching ? `No chats match “${esc(state.q.trim())}”${filtered() ? ' with these filters' : ''}.` : 'No chats in this folder or date range.'}</span>
          ${filtered() ? '<button type="button" class="btn link sm">Clear filters</button>' : searching ? '<span class="muted">Try fewer or shorter words.</span>' : ''}</div>`);
        nr.querySelector('button')?.addEventListener('click', () => body.querySelector('[data-clear]')?.click());
        list.append(nr);
      } else if (r.complete === false) {
        list.append(emptyBlock('Building the search index. Your chats show up here in a moment.', '', null, { icon: 'clock', title: 'Getting your chats ready' }));
      } else {
        list.append(emptyBlock('Everything you ask Claude in the Chat tab shows up here, ready to search and share.', 'Start a chat', () => { try { localStorage.setItem('activeTab', 'chat'); } catch { /* blocked */ } window.location.assign(`${appBase()}/`); }, { icon: 'inbox', title: 'No chats yet' }));
      }
      if (r.complete === false) setTimeout(() => { if (my === gen && state.view === 'search') run(); }, 3000);   // look again while the index fills
      return;
    }
    let ul = list.querySelector('.list');
    if (!ul) { ul = el(`<div class="list pc-list" role="list" aria-label="${searching ? 'Matching chats' : 'Recent chats'}"></div>`); list.append(ul); }
    const ws = searching ? words() : [];
    let last = ul.dataset.g || '';
    items.forEach((c, i) => {
      if (!searching) {
        const g = group(c.last);
        if (g !== last) { ul.append(el(`<div class="pc-g" role="presentation">${g}</div>`)); last = g; }
      }
      const row = card(c, searching, ws);
      if (!more && !had && i < 6) row.style.animationDelay = `${i * 30}ms`;
      ul.append(row);
    });
    ul.dataset.g = last;
    const n = ul.querySelectorAll('.res').length;
    const stubs = ul.querySelectorAll('.res.stub').length;
    st.say(searching ? `${plural(items.length, 'chat')}${r.mode === 'scan' ? ' (slow search: this server cannot index)' : ''}${r.complete === false ? ' · still indexing' : ''}`
      : `${n < r.total ? `${n} of ` : ''}${plural(r.total, 'chat')}${r.complete === false ? ' · still indexing' : ''}${stubs ? ` · ${stubs} not searchable yet` : ''}`);
    if (!searching && n < r.total) {
      const b = el(`<div data-more class="more"><button type="button" class="btn ghost">Show ${Math.min(50, r.total - n)} more</button></div>`);
      b.querySelector('button').addEventListener('click', () => run(true));
      list.append(b);
    }
  }

  // relative time, short (2h, Yesterday, Dec 3); the full time in the tooltip
  const rel = (ms) => {
    if (!ms) return '';
    const d = Date.now() - ms;
    if (d < 60000) return 'Just now';
    if (d < 3600000) return `${Math.floor(d / 60000)}m`;
    const g = group(ms);
    if (g === 'Today') return `${Math.floor(d / 3600000)}h`;
    if (g === 'Yesterday') return 'Yesterday';
    const dt = new Date(ms);
    return dt.toLocaleDateString([], dt.getFullYear() === new Date().getFullYear() ? { month: 'short', day: 'numeric' } : { dateStyle: 'medium' });
  };

  function card(c, searching, ws = []) {
    const snips = (c.snippets || []).slice(0, 2).map((s) => `<div class="snip"><b>${esc(ROLE[s.role] || s.role)}</b>${marked(s.text)}</div>`).join('');
    const folder = c.folder ? short(c.folder) : '';
    const meta = [folder && `<span class="truncate" title="${esc(c.folder)}">${esc(folder)}</span>`,
      c.last && `<time datetime="${esc(new Date(c.last).toISOString())}" title="${esc(fmtTime(c.last))}">${esc(rel(c.last))}</time>`,
      searching ? (c.unindexed ? '<span>Title match</span>' : `<span>${c.hits} match${c.hits === 1 ? '' : 'es'}</span>`) : c.messages ? `<span>${plural(c.messages, 'message')}</span>` : '',
].filter(Boolean).join('<span aria-hidden="true">·</span>');
    const d = el(`<article class="li res${c.unindexed ? ' stub' : ''}" role="listitem"${c.unindexed ? ' title="Not in the search index yet: search does not find its words"' : ''}><div class="main">
      <button type="button" class="btn link t" data-o title="Open in Chat">${hl(c.title, ws)}</button>
      <div class="meta">${meta}</div>${snips}</div>
      <div class="actions">${c.unindexed ? '' : `<button type="button" class="btn ghost sm" data-s aria-label="Share ${esc(c.title)}">${icon('share')}Share</button>`}
      <button type="button" class="icon-btn" data-o2 aria-label="Open ${esc(c.title)} in Chat" title="Open in Chat">${icon('external')}</button></div></article>`);
    d.querySelector('[data-o]').addEventListener('click', () => openChat(c.id));
    d.querySelector('[data-o2]').addEventListener('click', () => openChat(c.id));
    d.querySelector('[data-s]')?.addEventListener('click', () => renderShare(c));
    // a click on the row's empty space opens it too (not when selecting text)
    d.addEventListener('click', (e) => { if (e.target.closest('button, a, details') || String(window.getSelection?.() || '')) return; openChat(c.id); });
    return d;
  }

  // ---------------------------------------------------------------- making a share
  async function renderShare(c) {
    mark('');
    state.view = 'share';
    body.innerHTML = `<div class="row"><button type="button" class="btn link sm back" data-back>${icon('chevron')}Back to search</button></div>
      <section class="card" style="margin-top:var(--s2)"><div class="card-head"><div><h3>Share “${esc(c.title)}”</h3>
      <div class="sub">Colleagues who sign in to this server can open the link. They see only the messages below, not your files.</div></div></div>
      <div class="field"><label for="pc-title">Title they see</label><input id="pc-title" maxlength="200"></div>
      <div class="opts">
        <fieldset><legend>They can</legend><div class="radio">
          <label class="chk"><input type="radio" name="pc-mode" value="view" checked> <span><b>Read it</b> on a read-only page</span></label>
          <label class="chk"><input type="radio" name="pc-mode" value="copy"> <span><b>Copy it</b> to their chats and continue it</span></label></div></fieldset>
        <div class="field"><label for="pc-exp">Link works for</label><select id="pc-exp"><option value="0">Until I remove it</option><option value="1">1 day</option><option value="7" selected>7 days</option><option value="30">30 days</option></select></div>
        <fieldset><legend>Tool steps</legend><label class="chk"><input type="checkbox" id="pc-tl"> Include commands and short outputs</label>
          <div class="hint small muted">Outputs over 4 KB and steps that touch private files are always left out.</div></fieldset></div>
      <div data-warn></div>
      <div data-sum class="sub" aria-live="polite"></div>
      <div class="form-actions" style="margin-top:var(--s3)"><button type="button" class="btn" data-go>${icon('link')}Create link</button></div>
      <div data-st style="margin-top:var(--s2)"></div><div data-out></div></section>
      <div class="sec-label">Preview</div><div class="sub">Untick a message to leave it out of the share.</div><div data-prev class="msgs">${skeleton('list')}</div>`;
    body.querySelector('[data-back]').addEventListener('click', () => select('search'));
    statusIn(body.querySelector('[data-st]'));
    const titleIn = body.querySelector('#pc-title'); titleIn.value = c.title;
    const tl = body.querySelector('#pc-tl'); const prev = body.querySelector('[data-prev]'); const sum = body.querySelector('[data-sum]');
    const go = body.querySelector('[data-go]'); const out = body.querySelector('[data-out]'); const warn = body.querySelector('[data-warn]');
    const excluded = new Set();
    let total = 0;
    const sayCount = (bits = []) => {
      const left = excluded.size;
      sum.textContent = `${plural(total - left, 'message')} will be shared${left ? ` (${left} left out)` : ''}. ${bits.join('; ')}${bits.length ? '.' : ''}`;
      if (!out.children.length) go.disabled = sharingOff || total - left === 0;
    };
    let sharingOff = false; let lastBits = [];
    async function preview() {
      let r;
      try { r = await call('GET', `preview?session=${encodeURIComponent(c.id)}&tools=${tl.checked ? 1 : 0}`); } catch (e) {
        prev.innerHTML = ''; prev.append(errorBlock(e.message || e, () => { prev.innerHTML = skeleton('list'); preview(); })); return;
      }
      if (r.shareDir !== 'ok') {
        sharingOff = true;
        warn.innerHTML = callout('warn', `Sharing is not set up on this server yet (${r.shareDir === 'missing' ? 'there is no shared chats folder' : 'the shared chats folder is not open to you'}). Ask your admin to run the installer again.`);
      }
      const s = r.stats;
      lastBits = [s.redacted && `${plural(s.redacted, 'secret')} (keys, passwords, tokens) hidden`,
        s.private && `${plural(s.private, 'step')} that touch private files left out`,
        s.outputsDropped && `${plural(s.outputsDropped, 'long output')} left out`,
        !tl.checked && s.toolsDropped && `${plural(s.toolsDropped, 'tool step')} not included`].filter(Boolean);
      total = r.messages.length;
      prev.innerHTML = '';
      for (const m of r.messages) {
        const d = transcriptMsg(m, true);
        const cb = d.querySelector('input');
        cb.checked = !excluded.has(m.i); d.classList.toggle('off', !cb.checked);
        cb.addEventListener('change', () => { if (cb.checked) excluded.delete(m.i); else excluded.add(m.i); d.classList.toggle('off', !cb.checked); sayCount(lastBits); });
        prev.append(d);
      }
      sayCount(lastBits);
    }
    tl.addEventListener('change', () => { prev.innerHTML = skeleton('list'); preview(); });
    go.addEventListener('click', async () => {
      const restore = busy(go, 'Creating link…');
      let r;
      try {
        r = await call('POST', 'share', { session: c.id, title: titleIn.value, mode: body.querySelector('[name=pc-mode]:checked').value,
          expiresDays: Number(body.querySelector('#pc-exp').value), tools: tl.checked, exclude: [...excluded] });
      } catch (e) { restore(); st.error(`Could not create the link: ${e.message || e}`); return; }
      restore();
      go.hidden = true;
      body.querySelectorAll('.card input:not(#pc-link), .card select, [data-prev] input').forEach((x) => { x.disabled = true; });
      out.innerHTML = `${callout('ok', `<b>Link created</b> (${r.mode === 'copy' ? 'they can copy it' : 'read-only'}${r.expires ? `, works until ${esc(day(r.expires))}` : ''}). Send it in chat or mail; you can remove it any time under My shares.`)}
        <div class="field" style="margin-top:var(--s3)"><label for="pc-link">Link</label>
        <div class="link"><input id="pc-link" readonly value="${esc(shareLink(r.id))}"><button type="button" class="btn" data-cp>${icon('copy')}Copy link</button></div></div>`;
      const inp = out.querySelector('input');
      out.querySelector('[data-cp]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(inp.value); st.say('Link copied'); toast('Link copied', 'ok'); } catch { inp.select(); st.say('Press Ctrl+C to copy the link'); }
      });
      inp.focus(); inp.select();
      st.say('');
    });
    preview();
  }

  function transcriptMsg(m, withBox) {
    const parts = m.parts.map((p) => {
      if (p.t === 'text') return `<div class="txt">${esc(p.text)}</div>`;
      if (p.t === 'note') return `<div class="note">${esc(p.text)}</div>`;
      return `<details class="tool"><summary>${esc(p.name)}${p.error ? ' (failed)' : ''}</summary><pre>${esc(p.input)}</pre>${p.output != null ? `<pre>${esc(p.output)}</pre>` : p.outputNote ? `<div class="note">${esc(p.outputNote)}</div>` : ''}</details>`;
    }).join('');
    const who = `${esc(ROLE[m.role] || m.role)}${m.ts ? ` <span class="muted">· ${esc(fmtTime(m.ts))}</span>` : ''}`;
    return el(`<div class="msg ${m.role === 'user' ? 'user' : ''}"><div class="who">${withBox ? `<label class="chk" style="min-height:0"><input type="checkbox" aria-label="Include this message from ${esc(ROLE[m.role] || m.role)}">${who}</label>` : who}</div>${parts}</div>`);
  }

  // ---------------------------------------------------------------- my shares
  async function renderMine() {
    body.innerHTML = skeleton('list');
    let r;
    try { r = await call('GET', 'myshares'); } catch (e) { if (state.view !== 'mine') return; body.innerHTML = ''; body.append(errorBlock(e.message || e, renderMine)); return; }
    if (state.view !== 'mine') return;
    const empty = () => {
      body.innerHTML = '';
      body.append(emptyBlock('Find a chat in Search and choose Share. The links you make are listed here, and you can remove them any time.', 'Go to Search', () => select('search'), { icon: 'share', title: 'You have not shared a chat' }));
    };
    if (!r.shares.length) { empty(); return; }
    body.innerHTML = '<div data-st></div><div class="list" role="list" aria-label="Links you shared" data-shares style="margin-top:var(--s2)"></div>';
    statusIn(body.querySelector('[data-st]'));
    const box = body.querySelector('[data-shares]');
    const count = () => box.querySelectorAll('.li').length;
    st.say(`${plural(count() || r.shares.length, 'link')} you shared`);
    for (const s of r.shares) {
      const li = el(`<div class="li" role="listitem"><div class="main"><button type="button" class="btn link t" data-v title="See what they see">${esc(s.title)}</button>
        <div class="tags" style="margin-top:var(--s1)"><span class="tag">${s.mode === 'copy' ? 'They can read and copy it' : 'Read-only'}</span><span class="tag">Shared ${esc(day(s.created))}</span><span class="tag">${s.expires ? `Works until ${esc(day(s.expires))}` : 'Works until you remove it'}</span></div></div>
        <div class="actions"><button type="button" class="btn ghost sm" data-cp>${icon('copy')}Copy link</button><button type="button" class="btn danger sm" data-rm>${icon('trash')}Remove</button></div></div>`);
      li.querySelector('[data-cp]').setAttribute('aria-label', `Copy link to ${s.title}`);
      li.querySelector('[data-rm]').setAttribute('aria-label', `Remove link to ${s.title}`);
      li.querySelector('[data-cp]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(shareLink(s.id)); st.say(`Link to "${s.title}" copied`); toast('Link copied', 'ok'); } catch { st.say(`Copy this link: ${shareLink(s.id)}`); }
      });
      li.querySelector('[data-v]').addEventListener('click', () => renderShared(s.id));
      const rm = li.querySelector('[data-rm]');
      rm.addEventListener('click', async () => {
        const a = await confirmInline(rm, { title: 'Remove this link?', text: 'People who open it will see that it is gone. Copies they already made stay theirs.', confirmLabel: 'Remove link', danger: true });
        if (!a.ok) return;
        const restore = busy(rm, 'Removing…');
        try {
          await call('POST', 'revoke', { id: s.id });
          li.remove(); toast(`Removed the link to "${s.title}"`, 'ok');
          if (!count()) empty(); else st.say(`${plural(count(), 'link')} you shared`);
        } catch (e) { restore(); st.error(`Could not remove the link: ${e.message || e}`); }
      });
      box.append(li);
    }
  }

  // ---------------------------------------------------------------- opening a link
  function renderOpen() {
    const seen = store.get(SEEN, []);
    body.innerHTML = `<form class="card" style="margin-top:0" novalidate><div class="field" style="margin:0"><label for="pc-l">Shared link</label>
      <div class="link open-row"><input id="pc-l" placeholder="Paste the link a colleague sent you" autocomplete="off" aria-describedby="pc-l-h pc-l-e"><button type="submit" class="btn">${icon('external')}Open</button></div>
      <span class="hint" id="pc-l-h">It ends in #share= and 32 letters and digits.</span><span class="error" id="pc-l-e" role="alert"></span></div></form>
      ${seen.length ? '<div class="sec-label">Opened before</div><div class="list" role="list" aria-label="Links opened before" style="margin-top:0" data-seen></div>' : ''}`;
    const inp = body.querySelector('#pc-l'); const fld = inp.closest('.field'); const err = body.querySelector('#pc-l-e');
    inp.addEventListener('input', () => { fld.classList.remove('invalid'); err.textContent = ''; inp.removeAttribute('aria-invalid'); });
    body.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = idFrom(inp.value);
      if (!id) {
        fld.classList.add('invalid'); inp.setAttribute('aria-invalid', 'true');
        err.textContent = inp.value.trim() ? 'That is not a Chats share link. Copy the whole link and paste it again.' : 'Paste a link first.';
        inp.focus(); return;
      }
      renderShared(id);
    });
    const box = body.querySelector('[data-seen]');
    for (const s of seen) {
      const b = el(`<div class="li" role="listitem"><div class="main"><div class="t">${esc(s.title)}</div><div class="sub">Shared by ${esc(s.from)} · opened ${esc(day(s.at))}</div></div><div class="actions"><button type="button" class="btn ghost sm">Open</button></div></div>`);
      b.querySelector('button').setAttribute('aria-label', `Open ${s.title}`);
      b.querySelector('button').addEventListener('click', () => renderShared(s.id));
      box?.append(b);
    }
    inp.focus();
  }

  async function renderShared(id) {
    mark('');
    state.view = 'shared';
    body.innerHTML = skeleton('list');
    let d;
    try { d = await call('GET', `shared?id=${id}`); } catch (e) {
      body.innerHTML = '';
      body.append(emptyBlock(String(e.message || e), 'Open another link', () => { clearHash(); select('open'); }, { icon: 'warning', title: 'This shared chat cannot be opened' }));
      store.set(SEEN, store.get(SEEN, []).filter((x) => x.id !== id));
      return;
    }
    store.set(SEEN, [{ id, title: d.title, from: d.fromName || d.from, at: Date.now() }, ...store.get(SEEN, []).filter((x) => x.id !== id)].slice(0, 20));
    const canCopy = d.mode === 'copy' || d.mine;
    body.innerHTML = `<div class="row"><button type="button" class="btn link sm back" data-back>${icon('chevron')}Back</button></div>
      <section class="card" style="margin-top:var(--s2)"><div class="card-head" style="margin-bottom:0"><div><h3>${esc(d.title)}</h3>
      <div class="sub">Shared by ${esc(d.fromName ? `${d.fromName} (${d.from})` : d.from)} on ${esc(day(d.created))}${d.expires ? `, link works until ${esc(day(d.expires))}` : ''}</div>
      <div class="tags" style="margin-top:var(--s2)"><span class="tag">${d.mode === 'copy' ? 'You can copy it' : 'Read-only'}</span>${d.mine ? '<span class="tag">Shared by you</span>' : ''}<span class="tag">${plural(d.messages.length, 'message')}</span></div></div>
      ${canCopy ? `<div class="actions row"><button type="button" class="btn" data-copy>${icon('copy')}Copy to my chats</button></div>` : ''}</div>
      ${canCopy ? '<div class="sub" style="margin-top:var(--s3)">The copy is a new chat of yours. Claude continues it from what is shown here, without the files it used.</div>' : ''}<div data-st style="margin-top:var(--s2)"></div></section><div data-t class="msgs"></div>`;
    body.querySelector('[data-back]').addEventListener('click', () => { clearHash(); select(d.mine ? 'mine' : 'open'); });
    statusIn(body.querySelector('[data-st]'));
    const t = body.querySelector('[data-t]');
    for (const m of d.messages) t.append(transcriptMsg(m, false));
    const cp = body.querySelector('[data-copy]');
    cp?.addEventListener('click', async () => {
      const restore = busy(cp, 'Copying…');
      try {
        const r = await call('POST', 'copy', { id });
        st.say(`Copied as "${r.title}". Opening it in Chat…`);
        setTimeout(() => openChat(r.session), 1200);    // the app notices the new chat file first
      } catch (e) { restore(); st.error(`Could not copy: ${e.message || e}`); }
    });
  }

  // the app's startup keeps the id in sessionStorage 'paas-share' in case its router drops the hash; use it once
  const fromStore = () => {
    let v = '';
    try { v = sessionStorage.getItem('paas-share') || ''; sessionStorage.removeItem('paas-share'); } catch { /* storage blocked */ }
    return (String(v).match(/[0-9a-f]{32}/) || [])[0];
  };
  const fromHash = () => (location.hash.match(/share=([0-9a-f]{32})/) || [])[1] || fromStore();
  const onHash = () => { const id = fromHash(); if (id) renderShared(id); return id; };
  window.addEventListener('hashchange', onHash);
  container._pcOff = () => { window.removeEventListener('hashchange', onHash); container._pcCleanup(); };
  if (!onHash()) select('search');
}

export function unmount(container) { container._pcOff?.(); container.innerHTML = ''; }
