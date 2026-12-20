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

// Help tab: how to use this UI - chats, commands, modes, every tab, the terminal, the safety rules, common fixes.
// Plain content, searchable. The "Get started" card reads four cheap facts (brain on, a chat, a Marketplace add, a schedule).
const k = (s) => `<kbd>${s}</kbd>`;
const tab = (s) => `<span class="tb">${s}</span>`;

const SECTIONS = [
  { id: 'start', title: 'Start here', body: `
    <p>This is Claude, your assistant at work. Ask in plain words: it looks things up, checks your systems when you ask it
    to (through the brain you use), and writes reports, scripts and code for you.</p>
    <div class="grid">
      <div class="card"><h3>Knows your environment</h3><p>Through a <b>brain</b>: it adds skills, agents, rules and the MCP servers that reach your systems. Pick yours in ${tab('Brain')}.</p></div>
      <div class="card"><h3>Asks before changes</h3><p>Edits and commands ask first (see the modes). A brain can block more, e.g. any change to production.</p></div>
      <div class="card"><h3>Yours</h3><p>Your chats, files, reports and notes are your own. Nobody else sees them unless you share a chat.</p></div>
    </div>
    <h3>Try this first</h3>
    <ol><li>Press <b>New chat</b> in the left menu (${k('☰')} on a phone) and ask something, e.g. "what can my brain do?".</li>
    <li>Type ${k('/')} in the message box to see every command.</li>
    <li>Ask for "an Excel of this list, sorted by size" and find it in ${tab('Reports')}.</li>
    <li>Writing code? Create a <b>project</b> and set your Git name once (see <i>Projects</i>).</li>
    <li>Open ${tab('Status')} to see what Claude can reach.</li></ol>` },

  { id: 'words', title: 'Words used here', body: `
    <dl>
    <dt>Brain</dt><dd>A team's know-how for Claude: its rules, skills, agents and MCP servers. You use one brain at a time.</dd>
    <dt>Skill</dt><dd>A ready-made routine Claude follows, such as a health check or a weekly report. Each one is also a <code>/</code> command.</dd>
    <dt>Agent</dt><dd>A helper Claude hands part of a task to, such as a reviewer or a researcher.</dd>
    <dt>MCP server</dt><dd>A live link from Claude to a system or data source: a monitoring system, a ticket queue, a database. Claude queries your systems through these.</dd>
    <dt>Connection</dt><dd>Your own signed-in link to an MCP server, with your token. You manage yours in ${tab('Marketplace')} → My connections.</dd>
    <dt>Plugin</dt><dd>A bundle you add in one go: skills, agents, MCP servers and helpers together. A team plugin is a whole brain.</dd>
    </dl>` },

  { id: 'chatting', title: 'Writing to Claude', body: `
    <ul><li>${k('Enter')} sends, ${k('Shift')}+${k('Enter')} is a new line.</li>
    <li><b>📎</b> attaches files (logs, screenshots, exports, up to 50 MB). Type ${k('@')} to point at a file in your project.</li>
    <li>The answer appears <b>as it is written</b>. Steps Claude takes (searches, queries, commands) show as boxes: click one to see what it ran and what came back.</li>
    <li><b>Thinking</b> is folded away: click "Thinking" to read how it reasoned.</li>
    <li><b>Stop</b> (the square button) ends the answer. A note "No response requested" after it is normal.</li>
    <li>The chat follows the answer down. Scroll up to read and it stays where you are; scroll back down to follow again.</li>
    <li>Files Claude makes get a <b>↓ Download</b> button: one click and it is on your computer.</li></ul>
    <h3>Sending more while it is still answering</h3>
    <ul><li>Just send: your message waits in a <b>queue</b> above the box and goes out by itself when the answer ends.</li>
    <li><b>Edit</b> or <b>Delete</b> a queued message if you change your mind.</li>
    <li>Urgent? <b>Send now</b> stops the current answer and sends yours straight away.</li></ul>` },

  { id: 'asking', title: 'Getting good answers', body: `
    <ul><li><b>Name what you mean</b>: the system, host, service, ID or file. "Why is the orders API slow on app-02 since 9:00?" beats "it is slow".</li>
    <li><b>Say whether to check live.</b> "What does this error mean?" is answered from the docs. "Check which volumes are over 90%" makes Claude look at the systems.</li>
    <li>Answers start with the short answer, then the evidence, the findings and the <b>sources</b>. If something could not be checked, it says so: it does not guess.</li>
    <li>Long lists or trends: ask for "a chart", "Excel" or "CSV".</li>
    <li>Need a change made? Claude writes the steps <b>for you to run</b>, with checks before and after and how to undo it.</li>
    <li>Tell it a fact once ("our prod SVMs start with svm_p") and it remembers it for next time.</li>
    <li><b>Paste a log line, alert or code</b> and ask "explain this": Claude looks it up in the docs library and answers with sources.</li>
    <li><b>Open a document</b>: "show me the start of the backup runbook". <b>Ask several things at once</b>: Claude searches for all of them together.</li></ul>
    <h3>Ideas</h3>
    <ul class="ex"><li>What can my brain do?</li><li>Summarize this log and tell me what failed first.</li>
    <li>What does this error mean and what do I do?</li><li>Make an Excel of these numbers with a chart.</li>
    <li>Turn these notes into a runbook.</li><li>Build a FastAPI endpoint that lists orders, with tests.</li><li>Show me my app in the Browser tab.</li></ul>` },

  { id: 'commands', title: '/ commands', body: `
    <p>Type ${k('/')} in the message box (or press <b>/</b>). Keep typing to filter, ${k('↑')} ${k('↓')} and ${k('Enter')} to pick.</p>
    <h3>Ready-made routines</h3>
    <ul><li>Every skill of the brains you have on is a command: <code>/&lt;skill&gt;</code>. ${tab('Brain')} → Skills lists them, with what each does.</li>
    <li>Skills you add from the ${tab('Marketplace')}, and your own, are commands too.</li></ul>
    <p>You rarely have to type them: Claude picks the right one from your question.</p>
    <h3>Handy commands</h3>
    <ul><li><code>/clear</code> empties this chat and moves it to the archive (you can restore it). <code>/new</code> starts a new chat and keeps this one.</li>
    <li><code>/compact</code> a long chat: Claude summarises it and carries on, quicker and cheaper.</li>
    <li><code>/context</code> how full the chat is · <code>/cost</code> what it has used so far.</li>
    <li><code>/review</code> looks over code changes in a project.</li></ul>` },

  { id: 'chats', title: 'Chats', body: `
    <h3>In the left menu</h3>
    <ul><li><b>New chat</b> (the + at the top of the left menu, ${k('☰')} on a phone): a fresh conversation, for questions and investigations.</li>
    <li>The left menu lists your chats and projects, the chats answering right now, and the archive.</li>
    <li>Each chat's <b>⋯</b> menu: rename, archive or delete.</li>
    <li>Like a terminal better? Your chats are there too: <code>claude --resume</code> picks one up, and the other way round.</li></ul>
    <h3>Search your chats</h3>
    <p>${tab('Chats')} → <b>Search</b> finds anything you asked or Claude answered. Put <code>"quotes"</code> round a phrase.
    Narrow it by folder or dates, or tick <b>Search tool steps too</b> to look in commands and their output.</p>
    <h3>Share a chat</h3>
    <ol><li>Find the chat in Search and choose <b>Share</b>.</li>
    <li>Pick <b>Read it</b> (a read-only page) or <b>Copy it</b> (they can copy it to their own chats and carry on), and how long the link works.</li>
    <li>Untick any message you want to leave out, then copy the link and send it to a colleague.</li></ol>
    <p class="note">Passwords, tokens and keys are hidden before the link is made; the share tells you how many things it hid. Images and thinking are left out.</p>
    <h3>My shares</h3>
    <p>Every link you made, with how long it works. <b>Remove</b> a link and it stops working at once; copies people already made stay theirs.</p>
    <h3>Open a shared link</h3>
    <p>Got a link from a colleague? Open it, or paste it under <b>Open a shared link</b>. A "Copy it" share has <b>Copy to my chats</b>: it opens in ${tab('Chat')} and you can continue it.</p>` },

  { id: 'projects', title: 'Projects: code, files and Git', body: `
    <p>A <b>project</b> is a folder you work in with Claude: an API, a script collection, a Terraform repo. Its chats run in that folder,
    so Claude reads and edits the code there. A project also gets three more tabs: ${tab('Shell')}, ${tab('Files')} and ${tab('Source control')}.</p>
    <h3>Set up Git once</h3>
    <p>Before your first commit, tell Git who you are: <b>Settings → Git</b>, fill in your name and your GitLab e-mail, <b>Save</b>.
    (Or in ${tab('Shell')}: <code>git config --global user.name "Your Name"</code> and <code>git config --global user.email you@company.com</code>.)</p>
    <h3>Create a project</h3>
    <ol><li>Press the <b>folder</b> button at the top of the left menu (${k('☰')} on a phone).</li>
    <li><b>Existing workspace</b>: a folder you already have, e.g. <code>~/projects/orders-api</code>.
      <b>New workspace</b>: a new folder, empty or <b>cloned from a Git URL</b> (your GitLab repository).</li>
    <li>The repository needs a login? Clone it in a terminal first (<code>git clone https://gitlab.../group/repo.git</code>, it asks for your user and token), then add the folder as an existing workspace.</li></ol>
    <h3>${tab('Files')}</h3>
    <ul><li>The folder as a tree: search, open a file to read or edit it, save.</li>
    <li>Right-click (long-press on a phone): new file or folder, rename, delete, copy path, <b>Upload files</b>, <b>Download</b>.</li>
    <li>Simple, compact or detailed view (sizes, dates, permissions).</li></ul>
    <h3>${tab('Shell')}</h3>
    <p>A terminal in the project folder, as you: run tests, start your app (then see it in ${tab('Browser')}), use git or any tool.</p>
    <h3>${tab('Source control')}</h3>
    <ul><li><b>Changes</b>: every changed file with its diff; tick the files, write a message, <b>Commit</b>.</li>
    <li><b>Commits</b>: the history. <b>Compare</b>: two branches side by side. <b>Branches</b>: switch, create, delete.</li>
    <li><b>Fetch</b>, <b>Pull</b> and <b>Push</b> at the top, with how many commits are waiting each way.</li>
    <li>Not a Git folder yet? <b>Run git init</b> starts one.</li></ul>
    <p class="note">Or just ask in the project's chat: "commit this with a good message", "create a branch for the new endpoint", "what changed since yesterday?". Claude shows the diff and asks before it commits or pushes.</p>` },

  { id: 'modes', title: 'How much Claude may do on its own', body: `
    <p>Next to the send button: the <b>model</b> and the <b>approval mode</b>. ${k('Tab')} in the message box switches mode.</p>
    <div class="table-wrap"><table class="rwd"><thead><tr><th scope="col">Mode</th><th scope="col">Claude does on its own</th><th scope="col">Good for</th></tr></thead><tbody>
    <tr><td><b>Default</b></td><td data-label="Does on its own">Reading and looking things up; asks before anything else</td><td data-label="Good for">Everyday use</td></tr>
    <tr><td><b>Auto</b></td><td data-label="Does on its own">Each step is checked and allowed or refused for you, no questions</td><td data-label="Good for">Long investigations without clicking "allow"</td></tr>
    <tr><td><b>Accept edits</b></td><td data-label="Does on its own">Edits and commands inside your project</td><td data-label="Good for">Coding</td></tr>
    <tr><td><b>Plan</b></td><td data-label="Does on its own">Nothing: it only plans</td><td data-label="Good for">Thinking a change through first</td></tr>
    <tr><td><b>Bypass</b></td><td data-label="Does on its own">Everything on the server with no questions: files, installs, service restarts, cluster changes (oc / kubectl / helm), database writes, terraform</td><td data-label="Good for">When you trust the task and want no interruptions</td></tr></tbody></table></div>
    <p class="warn"><b>Bypass</b> runs everything on the server without asking, including restarts and database writes. Use it only for a task you trust.</p>
    <p class="note">Whatever the mode, a brain's guard (when one is on) can still block a step: Claude then gives you the step to run yourself.
    In the other modes, when Claude asks to run something, read it, then <b>Allow</b> or <b>Deny</b> (and say why).</p>` },

  { id: 'reports', title: 'Reports', body: `
    <p>${tab('Reports')} holds everything Claude saved for you: Excel, CSV, charts, write-ups. Newest first.</p>
    <ul><li>Click a file to preview it, <b>Download</b> to keep it. Filter by name at the top.</li>
    <li>Scheduled runs are in the <code>scheduled</code> folder. Files over 25 MB are listed but not previewed.</li>
    <li>Ask for one in any chat: "export this as Excel", "chart the latency for the last week".</li></ul>` },

  { id: 'browser', title: 'Browser', body: `
    <p>${tab('Browser')} shows web pages from your own work inside this page:</p>
    <ul><li>An app you are building: type its port and path in the address bar, e.g. <code>8000/docs</code>, and press <b>Open</b>.</li>
    <li>Your files and reports: <code>~/reports/</code>, an HTML report with its charts.</li>
    <li><b>Your apps</b> lists the ports where an app of yours is running. Choose one to open it.</li>
    <li>Back, forward and reload are next to the address bar. The ↗ button opens the page in its own browser tab.</li>
    <li>Nothing running yet? Ask Claude in a chat: "start my app and show it to me in the Browser tab". It starts the app and opens the page here.</li></ul>
    <p class="note">It shows your own apps and files only, not internet sites or other people's apps. To let Claude click through a page in a real Chrome, see <i>Chrome on your PC</i>.</p>` },

  { id: 'chrome', title: 'Chrome on your PC (DevTools)', body: `
    <p>With the <b>chrome-devtools</b> plugin (Marketplace → Add), Claude drives a Chrome window on <b>your</b> Windows PC:
    opens your app, clicks, types, takes screenshots, reads the console and network, checks speed and accessibility.</p>
    <ol><li>Ask Claude "connect my Chrome" (or run <code>paas-chrome windows</code>): it gives you one PowerShell line.</li>
    <li>Paste it into PowerShell on your PC and sign in. A separate Chrome window opens (its own empty profile, not your everyday Chrome). Keep the PowerShell window open; close it to disconnect.</li>
    <li>Ask: "open my app on port 8000 in Chrome and check the console", "test the login form", "why is this page slow?".</li></ol>
    <p class="note">Several people on the same account: each chat uses its own PC. If more than one PC is connected, Claude asks which one is yours.
    Switch a chat to another PC in the <b>Browser</b> tab ("Chrome on your PC") or just tell Claude.
    Claude may open any site except the hosts your admin blocked (<code>/etc/paas/chrome-blocked-hosts</code>).</p>` },

  { id: 'uiux', title: 'UI design (UI UX Pro Max)', body: `
    <p>The <b>ui-ux-pro-max</b> plugin (Marketplace → Add) helps Claude design and review pages.</p>
    <ul><li>Ask: "design a dashboard for our orders", "make this page look professional", "review this form's UX".</li>
    <li>Fonts are installed locally from your npm (<code>@fontsource/…</code>), nothing loads from the internet.</li>
    <li>AI image generation (logos from Gemini) is not available here: Claude draws logos and icons as SVG instead.</li></ul>` },

  { id: 'brain', title: 'Brain', body: `
    <p>${tab('Brain')} is what Claude knows and can use:</p>
    <ul><li><b>Docs library</b>: search the docs yourself (Claude uses the same search), or add your own: paste links to your wiki or upload PDFs and pages. Claude can search them a few seconds later.</li>
    <li><b>Team</b>: your team profile, with the team's shared memory.</li>
    <li><b>Brains</b>: pick the brain you use, one at a time. Picking another one replaces it; your chats and files stay. Root adds brains from git.</li>
    <li><b>Skills</b> and <b>Agents</b>: read, adjust or create your own. <b>Share with everyone</b> offers one to your colleagues.</li>
    <li><b>MCP &amp; hooks</b>: the MCP servers Claude can query (<b>Check MCP servers</b> shows which ones answer), and hooks: small helpers around Claude's steps, like docs hints or the Python check. Switch any hook off or on for your own chats; a required brain's guard stays on.</li>
    <li><b>Memory</b>: the facts Claude remembers for you.</li></ul>` },

  { id: 'schedule', title: 'Schedule', body: `
    <p>${tab('Schedule')} runs a question or a skill for you, without you there. Press <b>New schedule</b>, or start from an example.</p>
    <h3>At set times</h3>
    <ul><li>Every day, on weekdays, or once a week, at the time you pick.</li>
    <li>Example: every weekday at 07:00, "summarize what changed overnight and what needs my attention today".</li></ul>
    <h3>When GitLab calls (webhook)</h3>
    <ul><li>Choose <b>On a webhook call</b> and the events that start it: push, merge request, issue, comment, pipeline, or a monitoring alert.</li>
    <li>Narrow it if you like: a project, a branch, a label just added, or a status such as <code>failed</code>.</li>
    <li>After you save, copy the <b>Webhook URL</b> and the <b>secret token</b> into GitLab (Settings → Webhooks).</li>
    <li>Example: "review this merge request: list risky changes and missing tests" on every merge request.</li></ul>
    <p class="warn">The secret token is shown only once. Lost it? Make a new one and paste that into GitLab.</p>
    <h3>Runs and results</h3>
    <ul><li><b>Run now</b> tries it straight away. <b>Edit</b>, <b>Pause</b>/<b>Resume</b> or <b>Delete</b> it any time.</li>
    <li>Open a job's <b>run history</b> to see each run: when, whether it finished, what started it, and how long it took.</li>
    <li><b>View report</b> shows what it wrote (also in ${tab('Reports')}). <b>Continue in chat</b> opens the run as a chat so you can ask follow-up questions.</li>
    <li>Runs are unattended and cannot ask permission. Each run has a spending limit and stops after 30 minutes.</li></ul>` },

  { id: 'status', title: 'Status', body: `
    <h3>Health</h3>
    <ul><li>Is this VM in order: disk, memory, Claude Code, its sandbox and your brain, checked live. Problems come first, with how to fix them. <b>Run again</b> checks once more.</li>
    <li><b>MCP servers</b>: each one Claude can query, and whether it answers.</li></ul>
    <h3>Model</h3>
    <ul><li>The model card shows the <b>model profile</b> your new chats use, and why (your choice, your team brain's, or the VM default).</li>
    <li>Pick another under <b>Use for my chats</b> and press <b>Switch</b>. New chats use it; open chats keep theirs. <b>Automatic</b> goes back to your team brain's profile, else the VM default.</li>
    <li>The same setting is <b>Engine · model</b> in the <b>Tools on</b> menu of the message box. The model chip next to <b>Send</b> changes it for one chat only, within that setting.</li>
    <li><b>Test tool calls</b> asks the model server for a tool call, plain and streamed, to show it works. It can take up to a minute.</li></ul>
    <h3>Usage</h3>
    <p>Tokens and estimated cost (at API list prices, not a bill) for the last days: cost per day, by project, by model, and the most expensive sessions. Choose <b>Show 90 days</b> to look further back.</p>
    <p class="note">Claude says a system is unavailable? Look here first.</p>` },

  { id: 'market', title: 'Marketplace', body: `
    <p>${tab('Marketplace')} is what colleagues share: skills, agents, MCP servers and plugins.</p>
    <h3>Browse</h3>
    <ul><li>Search or filter by kind. <b>Add</b> what you like, <b>Update</b> when there is a newer version, <b>Remove</b> it again. What you add is for your own Claude only.</li>
    <li><b>Mine</b> shows what you added, what comes with your team, and your own.</li></ul>
    <h3>Publish</h3>
    <ul><li>Your own skills and agents. <b>New skill</b> makes one; <b>Publish</b> lets everyone on this VM add it from Browse.</li>
    <li><b>Update</b> publishes your changes; <b>Unpublish</b> takes it away (people who added it keep their copy).</li>
    <li>Anything that looks like a password, token or key blocks publishing: take it out first.</li></ul>
    <h3>My connections</h3>
    <ul><li>Every MCP server your Claude loads, from your team, the Marketplace or your own, with its status: <b>Connected</b>, <b>Needs token</b>, <b>Unreachable</b>, or <b>Sign in with /mcp</b>.</li>
    <li><b>Connect</b> adds your own token (used by you only); <b>Replace token</b> or <b>Disconnect</b> changes it. Start a new chat for it to take effect.</li>
    <li>Sign in with /mcp? Type <code>/mcp</code> in a chat and follow the steps.</li></ul>` },

  { id: 'users', title: 'Users (root only)', body: `
    <p>${tab('Users')} is only there when you sign in as root.</p>
    <ul><li><b>People</b>: who can sign in. <b>Add person</b>, change a password, lock, unlock or remove someone. Status shows whether their chat is running (Active), starts at their next sign-in (Idle), or is Locked.</li>
    <li><b>Models</b>: model profiles that point Claude Code at a model server (for example LiteLLM). Add, edit, <b>Check</b> or remove one, and set the <b>Default model for everyone</b>.</li>
    <li><b>Settings for everyone</b>: whether each person's settings still match the VM, the team brain and the model profile. A difference is "drift": it is fixed by itself every 15 minutes, or now with <b>Fix</b> or <b>Fix all</b>. "Needs you" means it cannot be fixed by itself.</li></ul>` },

  { id: 'settings', title: 'Settings (root only)', body: `
    <p>${tab('Settings')} is only there when you sign in as root. It is everything root sets for this VM, in one place.</p>
    <ul><li><b>Health</b>: what <code>paas doctor</code> reports (the settings file, the services, everyone's settings). <b>Check again</b> reads it anew.</li>
    <li><b>Add-ons</b>: a switch each (Headroom, rtk, Schedules, Sandbox, Login banner, Marketplace on 3443). Those marked <b>Needs paas apply</b> finish when you run <code>paas apply</code> in a terminal.</li>
    <li><b>Chat context window</b>: how many tokens a chat holds before Claude summarises it, for everyone.</li>
    <li><b>Settings file</b>: <code>/etc/paas/paas.yaml</code> itself. <b>Check</b> it, then <b>Save and apply</b>; nothing is saved unless the whole file is valid.</li></ul>
    <p>Your own account settings (theme, git sign-in, sign out) are under <b>Settings</b> at the bottom of the left menu, as for everyone.</p>` },

  { id: 'account', title: 'Account and settings', body: `
    <ul><li>Sign in with your usual user name and password. A sign-in lasts 12 hours. Forgot the password? Ask your admin.</li>
    <li><b>Sign out</b>: bottom of the left menu (${k('☰')} on a phone), next to your name.</li>
    <li><b>Quick settings</b> (the ‹ handle on the right edge of a computer screen): dark mode, language, show or hide thinking, send with ${k('Ctrl')}+${k('Enter')}. On a phone: ${k('☰')} → <b>Settings</b>.</li>
    <li>You can use it from several browsers or your phone at once: it is the same chats everywhere.</li></ul>` },

  { id: 'terminal', title: 'In a terminal', body: `
    <ul><li><code>claude</code> starts the same Claude in a terminal; <code>claude --resume</code> lists your chats.</li>
    <li><code>paas-open 8000/docs</code> shows a page in the Browser tab.</li>
    <li><code>add-docs</code> adds your own documents to the docs Claude searches.</li></ul>` },

  { id: 'safety', title: 'What Claude will and will not do', body: `
    <ul><li><b>What it may change depends on your brains</b>: a guard brain can keep systems read-only; then you get the steps to run yourself.</li>
    <li>Kubernetes / OpenShift changes, service restarts and database writes: it asks you first, except in <b>Bypass</b> mode.</li>
    <li>Your own code and apps: it builds, runs and tests them with you.</li>
    <li>Passwords and tokens never go into notes, reports or shared items.</li></ul>` },

  { id: 'trouble', title: 'Something is wrong', body: `
    <dl>
    <dt>Signed out after wrong passwords</dt><dd>5 wrong passwords, or too many tries from one shared address, lock sign-in for 10 minutes. Wait, then try again.</dd>
    <dt>The answer seems stuck</dt><dd>Press <b>Stop</b> and send again. Still stuck: reload the page, your chat is kept.</dd>
    <dt>You are back at the sign-in page</dt><dd>The 12 hours ended. Sign in again: nothing is lost.</dd>
    <dt>"System unavailable"</dt><dd>Check ${tab('Status')}. If an MCP server there is red, tell your admin.</dd>
    <dt>The chat got slow or forgets things</dt><dd>Run <code>/compact</code>, or start a new chat for a new topic.</dd>
    <dt>Too many "allow?" questions</dt><dd>Switch to <b>Auto</b>, or <b>Bypass</b> for no questions at all. A step a brain's guard blocks cannot be allowed in any mode: run it yourself.</dd>
    <dt>Browser tab: "Nothing of yours on port..."</dt><dd>The app is not running yet. Ask Claude in a chat to start it, then press <b>Reload</b>.</dd>
    </dl>
    <p>Anything else: ask Claude in a chat, e.g. "how do I schedule a daily report?"</p>` },
];

// The nav groups, in order; each section sits in one. `tab` = the top tab its "Try it" link opens (only when that tab is there).
const GROUPS = [
  ['Getting started', ['start', 'words', 'chatting', 'asking', 'commands', 'modes']],
  ['Tabs', ['chats', 'projects', 'brain', 'market', 'schedule', 'reports', 'browser', 'chrome', 'uiux', 'status']],
  ['Admin', ['users', 'settings', 'account', 'terminal']],
  ['Troubleshooting', ['safety', 'trouble']],
];
const TRY = { chatting: 'Chat', asking: 'Chat', commands: 'Chat', modes: 'Chat', chats: 'Chats', brain: 'Brain', market: 'Marketplace', schedule: 'Schedule', reports: 'Reports', browser: 'Browser', chrome: 'Browser', status: 'Status', users: 'Users', settings: 'Settings' };
const BY_ID = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));
const ORDER = GROUPS.flatMap(([, ids]) => ids).filter((id) => BY_ID[id]).concat(SECTIONS.map((s) => s.id).filter((id) => !GROUPS.some(([, ids]) => ids.includes(id))));
const groupOf = (id) => (GROUPS.find(([, ids]) => ids.includes(id)) || ['More'])[0];
const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

// "Get started" checklist: each step ticks itself from a cheap read of the real state, or by hand (kept per person in this browser)
const STEPS = [
  { id: 'brain', title: 'Pick your brain', text: 'The know-how and systems Claude works with.', tab: 'Brain', action: 'Open Brain' },
  { id: 'chat', title: 'Start a chat', text: 'Ask anything in plain words.', tab: 'Chat', action: 'New chat' },
  { id: 'market', title: 'Add something from the Marketplace', text: 'A skill, an agent or a connection a colleague shared.', tab: 'Marketplace', action: 'Browse' },
  { id: 'schedule', title: 'Set up a schedule', text: 'A report or check that runs without you.', tab: 'Schedule', action: 'New schedule' },
];

// "<p class="note|warn">…</p>" in the content -> the shared callouts
const toCallouts = (html) => html.replace(/<p class="(note|warn)">([\s\S]*?)<\/p>/g, (_, k2, inner) => callout(k2 === 'warn' ? 'warn' : 'info', inner));

const CSS = `
.paas.ph{height:100%;min-height:0;max-width:1320px;padding:0 var(--s8);display:grid;grid-template-columns:240px minmax(0,1fr);gap:var(--s8);line-height:1.6}
.ph .nav{display:flex;flex-direction:column;gap:var(--s4);min-height:0;overflow:auto;padding:var(--s6) var(--s4) var(--s6) 0;border-right:1px solid hsl(var(--border));scrollbar-width:thin}
.ph .nav .search{flex:none}
.ph .nav .search>input{background:var(--well)}
.ph .nav .search::after{content:'/';position:absolute;right:8px;top:50%;transform:translateY(-50%);min-width:20px;height:20px;padding:0 5px;border-radius:5px;font:500 11px/18px var(--font);text-align:center;border:1px solid hsl(var(--border));border-bottom-width:2px;color:var(--tx2);background:hsl(var(--card));pointer-events:none;transition:opacity .12s}
.ph .nav .search:focus-within::after,.ph .nav .search.has::after{opacity:0}
.ph .jump{display:none}
.ph .grp[hidden]{display:none}
.ph .gl{font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));letter-spacing:.01em;padding:0 var(--s3);margin:0 0 var(--s1)}
.ph .toc{display:flex;flex-direction:column;gap:1px;margin:0;padding:0;list-style:none}
.ph .toc a{display:flex;align-items:center;gap:var(--s2);min-height:30px;padding:4px var(--s3);border-radius:var(--r-md);color:var(--tx2);text-decoration:none;font-size:var(--fs-sm);line-height:1.4;transition:background-color .12s,color .12s}
.ph .toc a>span:first-child{flex:1;min-width:0}
.ph .toc a .count{flex:none;height:18px;min-width:18px;font-size:11px}
.ph .toc a:hover{background:hsl(var(--accent));color:hsl(var(--foreground))}
.ph .toc a[aria-current=true]{color:var(--tonal-fg);font-weight:600;background:var(--tonal)}
.ph .toc li[hidden]{display:none}
.ph .nav .found{font-size:var(--fs-xs);color:hsl(var(--muted-foreground));padding:0 var(--s3);margin-top:calc(var(--s2) * -1)}
.ph main{min-height:0;overflow:auto;padding:var(--s6) 0 var(--s12);scroll-padding-top:var(--s4);container-type:inline-size;scrollbar-gutter:stable}
.ph .doc{display:grid;grid-template-columns:minmax(0,var(--measure));gap:var(--s10);justify-content:start}
.ph .rail{display:none}
@container (min-width:800px){.ph .doc{grid-template-columns:minmax(0,var(--measure)) 184px;gap:var(--s8)}.ph .rail{display:block}}
.ph .in{min-width:0}
.ph .head{border-bottom:0;margin-bottom:var(--s5);padding-bottom:0}
.ph .head h2{font-size:24px;line-height:30px;letter-spacing:-.02em;text-wrap:balance}
.ph .head>div:first-child{flex-direction:column;align-items:flex-start;gap:var(--s1)}
.ph .head .sub{font-size:var(--fs-md);line-height:22px}
.ph section{padding:var(--s10) 0 var(--s2);border-top:1px solid hsl(var(--border));scroll-margin-top:var(--s2)}
.ph .gs+section,.ph .head+section{border-top:0;padding-top:var(--s4)}
.ph section[hidden]{display:none}
.ph .crumb{font:500 12px/16px var(--font);color:hsl(var(--muted-foreground));margin:0 0 var(--s1)}
.ph section>h2{position:relative;display:flex;align-items:center;gap:var(--s2);font-size:22px;line-height:28px;letter-spacing:-.015em;margin:0 0 var(--s3);outline:none;text-wrap:balance}
.ph .cl{opacity:0;width:28px;height:28px;transition:opacity .12s,background-color .12s,color .12s}
.ph .cl .ico{width:15px;height:15px}
.ph section>h2:hover .cl,.ph h3:hover .cl,.ph .cl:focus-visible{opacity:1}
@media (hover:none){.ph .cl{opacity:.6}}
.ph section h3{display:flex;align-items:center;gap:var(--s1);font-size:var(--fs-lg);line-height:24px;font-weight:600;margin:var(--s6) 0 var(--s2);scroll-margin-top:var(--s4)}
.ph section p{margin:0 0 var(--s3);text-wrap:pretty}
.ph section ul,.ph section ol{margin:0 0 var(--s3);padding-left:var(--s5)}
.ph section ul{list-style:disc}.ph section ol{list-style:decimal}
.ph section li{margin:var(--s1) 0;padding-left:2px;text-wrap:pretty}
.ph section li::marker{color:hsl(var(--muted-foreground))}
.ph section ol>li::marker{font-weight:600;font-variant-numeric:tabular-nums}
.ph .tb{display:inline-flex;align-items:center;font:600 .92em/1.45 var(--font);border:1px solid hsl(var(--border));background:hsl(var(--card));color:hsl(var(--foreground));border-radius:var(--r-sm);padding:0 6px;vertical-align:1px;box-shadow:var(--e1)}
.ph button.tb{cursor:pointer;transition:border-color .12s,color .12s,background-color .12s}
.ph button.tb:hover{border-color:hsl(var(--primary)/.6);color:var(--tonal-fg);background:var(--tonal)}
.ph kbd{display:inline-block;min-width:20px;height:20px;padding:0 5px;border-radius:5px;font:500 11px/18px var(--font);text-align:center;vertical-align:1px;border:1px solid hsl(var(--border));border-bottom-width:2px;color:var(--tx2);background:hsl(var(--card))}
.ph code{font:500 12.5px/18px var(--mono);background:hsl(var(--accent));border-radius:var(--r-sm);padding:1px 5px;overflow-wrap:anywhere}
.ph .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:var(--s3);margin:var(--s4) 0 var(--s5)}
.ph .grid .card{margin:0;padding:var(--s4)}
.ph .grid .card h3{margin:0 0 var(--s1);font-size:var(--fs-md)}.ph .grid .card p{margin:0;font-size:var(--fs-sm);line-height:20px;color:var(--tx2)}
.ph .callout{margin:var(--s4) 0;line-height:20px;border-radius:var(--r)}
.ph .callout>div{color:var(--tx2)}.ph .callout b{color:hsl(var(--foreground))}
.ph .callout.info{background:color-mix(in srgb,var(--c-info) 7%,transparent);border-color:color-mix(in srgb,var(--c-info) 26%,transparent)}
.ph .callout.warn{background:color-mix(in srgb,var(--c-warn) 7%,transparent);border-color:color-mix(in srgb,var(--c-warn) 28%,transparent)}
.ph .table-wrap{max-height:none;margin:var(--s2) 0 var(--s4);border:1px solid hsl(var(--border));border-radius:var(--r-lg);background:hsl(var(--card));box-shadow:var(--e1)}
.ph table{font-size:var(--fs-sm)}.ph td{vertical-align:top;line-height:20px}.ph th{background:hsl(var(--card))}
.ph dl{margin:0 0 var(--s3)}
.ph dt{font-weight:600;margin-top:var(--s4)}.ph dt:first-child{margin-top:0}
.ph dd{margin:var(--s1) 0 0;color:var(--tx2)}
.ph .ex{list-style:none!important;padding:0!important;display:flex;flex-wrap:wrap;gap:var(--s2)}
.ph .ex li{margin:0;padding:4px var(--s3);border:1px solid hsl(var(--border));border-radius:var(--r-full);background:hsl(var(--card));font-size:var(--fs-sm);line-height:20px;color:var(--tx2)}
.ph .ex li::before{content:'\\201C'}.ph .ex li::after{content:'\\201D'}
.ph .try{display:flex;justify-content:flex-end;margin-top:var(--s2)}
.ph .try .btn .ico{transition:transform .12s}
.ph .try .btn:hover .ico{transform:translateX(2px)}
.ph mark{background:color-mix(in srgb,hsl(var(--primary)) 24%,transparent);color:inherit;border-radius:3px;padding:0 1px;box-shadow:0 1px 0 hsl(var(--primary)/.5)}
.ph .rail{position:sticky;top:0;align-self:start;max-height:calc(100vh - 140px);overflow:auto;padding-top:var(--s1);font-size:var(--fs-sm)}
.ph .rail .rt{font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));letter-spacing:.01em;margin:0 0 var(--s2)}
.ph .rail ol{list-style:none;margin:0;padding:0;border-left:1px solid hsl(var(--border))}
.ph .rail a{position:relative;display:block;padding:4px 0 4px var(--s3);margin-left:-1px;border-left:1px solid transparent;color:hsl(var(--muted-foreground));text-decoration:none;line-height:1.4;transition:color .12s,border-color .12s}
.ph .rail a.sub{padding-left:var(--s6);font-size:var(--fs-xs)}
.ph .rail a:hover{color:hsl(var(--foreground))}
.ph .rail a[aria-current=true]{color:hsl(var(--foreground));font-weight:500;border-left-color:hsl(var(--primary))}
.ph .rail .ra{margin-top:var(--s4);padding-top:var(--s3);border-top:1px solid hsl(var(--border));display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.ph .rail .ra .btn{padding:0 var(--s2);margin-left:calc(var(--s2) * -1);color:hsl(var(--muted-foreground));font-size:var(--fs-xs)}
.ph .rail .ra .btn:hover{color:hsl(var(--foreground))}
.ph .gs{border:1px solid hsl(var(--border));border-radius:var(--r-lg);background:hsl(var(--card));box-shadow:var(--e1);margin:0 0 var(--s6);overflow:hidden;transition:opacity .2s,transform .2s var(--ease)}
.ph .gs.out{opacity:0;transform:translateY(-4px)}
.ph .gs-h{display:flex;gap:var(--s3);align-items:flex-start;justify-content:space-between;padding:var(--s4) var(--s5) var(--s3)}
.ph .gs-h h3{margin:0;font-size:15px;line-height:20px}
.ph .gs-h .sub{margin-top:2px}
.ph .gs-m{height:4px;border-radius:2px;background:hsl(var(--accent));margin:0 var(--s5) var(--s2);overflow:hidden}
.ph .gs-m i{display:block;height:100%;border-radius:2px;background:var(--spectrum);transform-origin:left;transition:transform .3s var(--ease)}
.ph .gs ol{list-style:none;margin:0;padding:0 var(--s2) var(--s2)}
.ph .gs li{display:flex;gap:var(--s3);align-items:center;min-height:52px;padding:var(--s2) var(--s3);border-radius:var(--r-md);transition:background-color .12s}
.ph .gs li:hover{background:hsl(var(--accent)/.55)}
.ph .gs li+li{box-shadow:0 -1px 0 hsl(var(--border)/.7)}
.ph .gs .tick{flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;border:1.5px solid hsl(var(--input));background:none;color:transparent;cursor:pointer;padding:0;transition:background-color .15s,border-color .15s,color .15s}
.ph .gs .tick:hover{border-color:var(--c-ok)}
.ph .gs .tick:disabled{opacity:1;cursor:default}
.ph .gs .tick .ico{width:12px;height:12px;stroke-width:3}
.ph .gs li.done .tick{background:var(--c-ok);border-color:var(--c-ok);color:hsl(var(--card))}
.ph .gs li .tx{flex:1;min-width:0;display:flex;flex-direction:column}
.ph .gs li .tx b{font-weight:500;font-size:var(--fs-md);line-height:20px}
.ph .gs li .tx span{font-size:var(--fs-sm);line-height:18px;color:hsl(var(--muted-foreground))}
.ph .gs li.done .tx b{color:var(--tx2);text-decoration:line-through;text-decoration-color:hsl(var(--muted-foreground)/.6)}
.ph .gs li.done .btn{visibility:hidden}
.ph .gs li .auto{font-size:var(--fs-xs);color:var(--c-ok);font-weight:500;white-space:nowrap}
.ph .none{padding:var(--s6) 0}
.ph .again{margin-top:var(--s1)}
@media (max-width:760px){
.paas.ph{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:0;padding:0}
.ph .nav{flex-direction:row;flex-wrap:wrap;gap:var(--s2);overflow:visible;border-right:0;border-bottom:1px solid hsl(var(--border));padding:var(--s3) var(--s4)}
.ph .nav .search{flex:1 1 150px}
.ph .nav .search::after,.ph .grp,.ph .nav .found{display:none}
.ph .jump{display:block;position:relative;flex:1 1 150px;min-width:0}
.ph .jump select{appearance:none;width:100%;min-height:36px;padding:7px var(--s8) 7px var(--s3);border:1px solid hsl(var(--input));border-radius:var(--r);background:var(--well);color:inherit;font:inherit;text-overflow:ellipsis}
.ph .jump select:focus-visible{outline:none;border-color:hsl(var(--ring));box-shadow:0 0 0 3px hsl(var(--ring)/.22)}
.ph .jump>.ico{position:absolute;right:var(--s3);top:50%;transform:translateY(-50%) rotate(90deg);color:hsl(var(--muted-foreground));pointer-events:none}
.ph main{padding:var(--s4) var(--s4) var(--s10)}
.ph .head h2{font-size:20px;line-height:26px}
.ph section{padding-top:var(--s8)}
.ph section>h2{font-size:19px;line-height:26px}
.ph .gs-h{padding:var(--s3) var(--s4) var(--s2)}.ph .gs-m{margin:0 var(--s4) var(--s2)}
.ph .gs li{flex-wrap:wrap;padding:var(--s2)}.ph .gs-x,.ph .gs li.done .tx span{display:none}.ph .gs li.done{min-height:40px}.ph .gs li.done .btn{display:none}.ph .gs li .btn{margin-left:32px}
.ph table.rwd td{display:block;text-align:left;padding:2px 0}
.ph table.rwd td::before{display:block;margin-bottom:2px}
.ph .table-wrap{border:0;border-radius:0;background:none;box-shadow:none}}
@media (pointer:coarse){.ph .jump select,.ph .search>input{min-height:44px}.ph .toc a{min-height:40px}.ph .gs .tick{width:28px;height:28px}}`;

// the host's own top tabs (outside any tab plugin): name -> element
function hostTabs() {
  const m = new Map();
  document.querySelectorAll('[role=tablist] [role=tab]').forEach((t) => {
    if (t.closest('.paas') || t.closest('[role=dialog]')) return;
    const n = (t.innerText || '').trim() || t.getAttribute('aria-label') || t.getAttribute('title') || '';
    if (n && !m.has(n)) m.set(n, t);
  });
  return m;
}
const openTab = (name) => { const t = hostTabs().get(name); if (t) { t.click(); return true; } return false; };

// who is signed in (for a per-person checklist); the token is the UI's own, read here only for its user name
function me() {
  try {
    const t = localStorage.getItem('auth-token') || '';
    return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).username || '';
  } catch { return ''; }
}
async function getJson(url) {
  let token = '';
  try { token = localStorage.getItem('auth-token') || ''; } catch { /* storage blocked */ }
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(url, { cache: 'no-store', signal: ctl.signal, headers: token ? { Authorization: `Bearer ${token}` } : {} });
    return r.ok ? await r.json() : null;
  } catch { return null; } finally { clearTimeout(t); }
}
// each step's cheap check; null = could not tell (the person ticks it by hand)
const DETECT = {
  brain: async () => { const r = await getJson('/api/plugins/paas-brain/rpc/brains-list'); return r && Array.isArray(r.brains) ? r.brains.some((b) => b.on && !b.required) : null; },
  chat: async () => { const r = await getJson('/api/providers/sessions/recent?limit=1&offset=0'); const d = r && r.data; return d ? (d.total || (d.conversations || []).length) > 0 : null; },
  market: async () => { const r = await getJson('/api/plugins/paas-market/rpc/list'); return r && Array.isArray(r.items) ? r.items.some((i) => i.added) : null; },
  schedule: async () => { const r = await getJson('/api/plugins/paas-schedule/rpc/jobs'); return r && Array.isArray(r.jobs) ? r.jobs.length > 0 : null; },
};

export function mount(container) {
  const KEY = `paas-help-start:${me()}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window */ } };
  const first = !load().seen;      // never shown in this browser: wait for the checks, so a set-up person never sees it flash
  let gs = { auto: {}, hand: {}, dismissed: false, ...load() };
  let checked = !first;
  const isDone = (id) => !!(gs.auto[id] || gs.hand[id]);
  const allDone = () => STEPS.every((s) => isDone(s.id));

  const tabs = hostTabs();
  const tabRef = (html) => html.replace(/<span class="tb">([^<]+)<\/span>/g, (m, name) => (tabs.has(name)
    ? `<button type="button" class="tb" data-tab="${name}" title="Open ${name}">${name}</button>` : m));
  const linkBtn = (label) => `<button type="button" class="icon-btn cl" data-copy aria-label="Copy link to ${esc(label)}" title="Copy link">${icon('link')}</button>`;
  const h3s = (id, html) => html.replace(/(?<!<div class="card">)<h3>([\s\S]*?)<\/h3>/g, (_, t) => `<h3 id="ph-${id}--${slug(t)}">${t}${linkBtn(t.replace(/<[^>]+>/g, ''))}</h3>`);
  const sectionHtml = (s) => {
    const t = TRY[s.id];
    return `<section id="ph-${s.id}" aria-labelledby="ph-${s.id}-t"><div class="crumb">${esc(groupOf(s.id))}</div>
      <h2 id="ph-${s.id}-t" tabindex="-1">${esc(s.title)}${linkBtn(s.title)}</h2>${h3s(s.id, tabRef(toCallouts(s.body)))}
      ${t && tabs.has(t) ? `<div class="try"><button type="button" class="btn link sm" data-tab="${t}">${t === 'Chat' ? 'Try it in a chat' : `Open ${t}`}${icon('chevron')}</button></div>` : ''}</section>`;
  };

  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas ph">
    <nav class="nav" aria-label="Help sections">
      ${searchBox('Search help')}
      <label class="jump"><span class="sr">Go to section</span><select></select>${icon('chevron')}</label>
      <div class="found" hidden></div>
      ${GROUPS.map(([g, ids]) => `<div class="grp"><div class="gl" id="ph-g-${slug(g)}">${esc(g)}</div><ol class="toc" aria-labelledby="ph-g-${slug(g)}">${ids.filter((id) => BY_ID[id]).map((id) => `<li><a href="#help-${id}" data-s="${id}"><span>${esc(BY_ID[id].title)}</span></a></li>`).join('')}</ol></div>`).join('')}
      <div class="sr" role="status" aria-live="polite"></div>
    </nav>
    <main tabindex="-1"><div class="doc"><div class="in">${header('How to use PaaS UI', 'What every part does, and how to get the most out of it.')}
    <div class="gs" hidden></div>
    ${ORDER.map((id) => sectionHtml(BY_ID[id])).join('')}
    <div class="none" hidden></div></div>
    <aside class="rail" aria-label="On this page"></aside></div></main></div>`;

  const main = container.querySelector('main');
  const links = [...container.querySelectorAll('.toc a')];
  const secs = [...container.querySelectorAll('section')];
  const orig = secs.map((s) => s.innerHTML);
  const titles = links.map((a) => a.firstElementChild.textContent);
  const groups = [...container.querySelectorAll('.grp')];
  const none = container.querySelector('.none');
  const found = container.querySelector('.found');
  const live = container.querySelector('.nav .sr');
  const jump = container.querySelector('.jump select');
  const input = container.querySelector('.nav .search input');
  const rail = container.querySelector('.rail');
  const gsBox = container.querySelector('.gs');
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = ORDER[0];
  let sub = '';

  const shownSec = (id) => { const e = container.querySelector(`#ph-${id}`); return !!e && !e.hidden; };
  // --- "On this page": the current group's sections, with the open section's sub-headings
  let railSig = '';
  function drawRail() {
    if (!container.isConnected) return;
    const g = groupOf(current);
    const ids = (GROUPS.find(([n]) => n === g) || [g, ORDER])[1].filter((id) => BY_ID[id] && shownSec(id));
    const sig = `${g}|${ids.join()}|${current}|${input.value}`;
    if (sig !== railSig) {
      railSig = sig;
      const subs = [...container.querySelectorAll(`#ph-${current} h3[id]`)];
      rail.innerHTML = `<div class="rt">On this page</div><ol>${ids.map((id) => `<li><a href="#help-${id}" data-s="${id}">${esc(BY_ID[id].title)}</a>${id === current && subs.length
        ? `<ol>${subs.map((h) => `<li><a class="sub" href="#help-${h.id.slice(3)}" data-h="${h.id}">${esc(h.textContent)}</a></li>`).join('')}</ol>` : ''}</li>`).join('')}</ol>
        <div class="ra"><button type="button" class="btn link sm" data-copy-sec>${icon('link')}Copy link to this section</button>
        <button type="button" class="btn link sm" data-top>${icon('chevron').replace('class="ico"', 'class="ico" style="transform:rotate(-90deg)"')}Back to top</button></div>`;
    }
    rail.querySelectorAll('a').forEach((a) => {
      const on = a.dataset.h ? a.dataset.h === sub : (a.dataset.s === current && !sub);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  function setHash(h) {
    const want = `#help-${h}`;
    if (location.hash !== want) { try { history.replaceState(history.state, '', `${location.pathname}${location.search}${want}`); } catch { /* sandboxed */ } }
  }
  function mark(id, h = '') {
    const changed = id !== current || h !== sub;
    current = id; sub = h;
    links.forEach((a) => {
      const on = a.dataset.s === id;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      if (on && changed && a.offsetParent) {
        const n = a.closest('.nav'); const r = a.getBoundingClientRect(); const nr = n.getBoundingClientRect();
        if (r.top < nr.top + 40 || r.bottom > nr.bottom - 8) n.scrollTop += r.top - nr.top - nr.height / 3;
      }
    });
    if (jump.value !== id && [...jump.options].some((o) => o.value === id)) jump.value = id;
    drawRail();
  }
  function fillJump() {           // the phone menu lists the sections that are shown (all, or those that match the search)
    const shown = ORDER.filter((id) => shownSec(id));
    jump.innerHTML = GROUPS.map(([g, ids]) => {
      const o = ids.filter((id) => shown.includes(id)).map((id) => `<option value="${id}">${esc(BY_ID[id].title)}</option>`).join('');
      return o ? `<optgroup label="${esc(g)}">${o}</optgroup>` : '';
    }).join('') || '<option>No matching sections</option>';
    jump.disabled = !shown.length;
    if (shown.includes(current)) jump.value = current;
  }
  function go(target, focus, instant) {
    const [id, h] = target.split('--');
    const s = container.querySelector(`#ph-${id}`);
    if (!s || s.hidden) return;
    const el2 = (h && container.querySelector(`#ph-${target}`)) || s;
    lock = Date.now() + 1200;              // the scrollspy waits until this scroll ends (no flicker through the sections passed)
    el2.scrollIntoView({ behavior: instant || reduce() ? 'auto' : 'smooth', block: 'start' });
    mark(id, h ? `ph-${target}` : '');
    setHash(target);
    if (focus) s.querySelector('h2').focus({ preventScroll: true });   // keyboard and screen readers land on the section
  }

  async function copyLink(target) {
    setHash(target);
    const url = `${location.origin}${location.pathname}#help-${target}`;
    try { await navigator.clipboard.writeText(url); toast('Link copied', 'ok'); } catch { toast('The link is in the address bar now: copy it from there'); }
  }

  container.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-s],a[data-h]');
    if (a) { e.preventDefault(); go(a.dataset.h ? a.dataset.h.slice(3) : a.dataset.s, !a.dataset.h && !a.closest('.rail')); return; }
    const t = e.target.closest('[data-tab]');
    if (t && !t.closest('.gs')) { if (!openTab(t.dataset.tab)) toast(`${t.dataset.tab} is not open here`, 'warn'); return; }
    const c = e.target.closest('[data-copy]');
    if (c) { const h = c.closest('h2,h3'); const sec = c.closest('section'); copyLink(h.tagName === 'H3' ? h.id.slice(3) : sec.id.slice(3)); return; }
    if (e.target.closest('[data-copy-sec]')) { copyLink(sub ? sub.slice(3) : current); return; }
    if (e.target.closest('[data-top]')) { main.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' }); main.focus({ preventScroll: true }); }
  });
  jump.addEventListener('change', () => go(jump.value, false));

  // scrollspy: the section (and sub-heading) at the top of the reading pane is the one marked
  let ticking = false;
  let lock = 0;
  main.addEventListener('scrollend', () => { lock = 0; });
  main.addEventListener('scroll', () => {
    if (ticking || Date.now() < lock) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const top = main.getBoundingClientRect().top + 64;
      const vis = secs.filter((s) => !s.hidden);
      const atEnd = main.scrollTop + main.clientHeight >= main.scrollHeight - 4;
      const cur = atEnd ? vis[vis.length - 1] : vis.filter((s) => s.getBoundingClientRect().top <= top).pop() || vis[0];
      if (!cur) return;
      const h = [...cur.querySelectorAll('h3[id]')].filter((x) => x.getBoundingClientRect().top <= top).pop();
      const id = cur.id.slice(3);
      if (id !== current || (h ? h.id : '') !== sub) { mark(id, h ? h.id : ''); if (main.scrollTop > 8) setHash(h ? h.id.slice(3) : id); }
    });
  }, { passive: true });

  // search: every word must appear in the section; matches are highlighted in the text and counted in the menu
  const reOf = (words) => new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  function highlight(root, re) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('button.cl,.crumb') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    const nodes = [];
    while (walk.nextNode()) { re.lastIndex = 0; if (re.test(walk.currentNode.nodeValue)) nodes.push(walk.currentNode); }
    let n = 0;
    nodes.forEach((t) => {
      const f = document.createDocumentFragment();
      t.nodeValue.split(re).forEach((part, i) => {
        if (!part) return;
        if (i % 2) { const m = document.createElement('mark'); m.textContent = part; f.append(m); n++; } else f.append(part);
      });
      t.replaceWith(f);
    });
    return n;
  }
  function search() {
    const q = input.value.trim();
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const re = words.length ? reOf(words) : null;
    input.closest('.search').classList.toggle('has', !!q);
    let shown = 0;
    secs.forEach((s, i) => {
      s.innerHTML = orig[i];
      const text = s.textContent.toLowerCase();
      const hit = words.every((w) => text.includes(w));
      s.hidden = !hit; shown += hit;
      const a = links.find((l) => l.dataset.s === s.id.slice(3));
      a.parentElement.hidden = !hit;
      const label = a.firstElementChild;
      label.textContent = titles[links.indexOf(a)];
      a.querySelector('.count')?.remove();
      if (hit && re) {
        const n = highlight(s, re);
        highlight(label, re);
        if (n) a.insertAdjacentHTML('beforeend', `<span class="count" aria-label="${n} matches">${n}</span>`);
      }
    });
    groups.forEach((g) => { g.hidden = ![...g.querySelectorAll('li')].some((li) => !li.hidden); });
    gsBox.hidden = !!words.length || !showCard();
    container.querySelector('.ph .head').hidden = !!words.length;
    none.hidden = shown > 0;
    none.replaceChildren();
    if (!shown) {
      const b = emptyBlock('Try fewer or other words. Or ask Claude: it knows this guide and your setup.', tabs.has('Chat') ? 'Ask in a chat' : '', () => openTab('Chat'), { icon: 'search', title: `No matches for “${q}”` });
      const c = el('<button type="button" class="btn link sm again">Clear search</button>');
      c.addEventListener('click', clear);
      b.append(c);
      none.append(b);
    }
    found.hidden = !words.length;
    found.textContent = words.length ? `${shown} of ${SECTIONS.length} sections` : '';
    live.textContent = words.length ? `${shown} of ${SECTIONS.length} sections match` : '';
    fillJump();
    main.scrollTop = 0;
    railSig = '';
    const first = secs.find((s) => !s.hidden);
    if (first) mark(first.id.slice(3)); else rail.innerHTML = '';
    drawAgain();
  }
  function clear() { input.value = ''; search(); input.focus(); }
  input.addEventListener('input', search);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && input.value) { e.preventDefault(); e.stopPropagation(); clear(); }
    if (e.key === 'Enter') { e.preventDefault(); const first = secs.find((s) => !s.hidden); if (first) go(first.id.slice(3), true); }
  });
  // "/" puts the cursor in the search, as on most docs sites (not while typing somewhere)
  const onKey = (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !container.isConnected || !main.offsetParent) return;
    const a = document.activeElement;
    if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
    e.preventDefault(); input.focus(); input.select();
  };
  document.addEventListener('keydown', onKey);

  // --- Get started card
  function showCard() { return checked && !gs.dismissed && !allDone(); }
  function drawCard() {
    if (!showCard()) { gsBox.hidden = true; gsBox.replaceChildren(); return; }
    const n = STEPS.filter((s) => isDone(s.id)).length;
    if (!gs.seen) { gs.seen = 1; save(gs); }
    gsBox.hidden = !!input.value.trim();
    gsBox.innerHTML = `<div class="gs-h"><div><h3>Get started</h3><div class="sub">${n} of ${STEPS.length} done<span class="gs-x"> · four steps to make Claude yours</span></div></div>
      <button type="button" class="btn ghost sm" data-dismiss>Dismiss</button></div>
      <div class="gs-m" role="progressbar" aria-label="Get started" aria-valuemin="0" aria-valuemax="${STEPS.length}" aria-valuenow="${n}"><i style="transform:scaleX(${n / STEPS.length})"></i></div>
      <ol>${STEPS.map((s) => {
    const d = isDone(s.id);
    return `<li class="${d ? 'done' : ''}" data-step="${s.id}"><button type="button" class="tick" role="checkbox" aria-checked="${d}" aria-label="${esc(s.title)}: ${d ? 'done' : 'not done'}"
        ${gs.auto[s.id] ? 'disabled title="Done"' : `title="${d ? 'Mark as not done' : 'Mark as done'}"`}>${icon('check')}</button>
      <span class="tx"><b>${esc(s.title)}</b><span>${esc(s.text)}</span></span>
      ${tabs.has(s.tab) ? `<button type="button" class="btn tonal sm" data-tab="${s.tab}">${esc(s.action)}</button>` : ''}</li>`;
  }).join('')}</ol>`;
  }
  function finish() {
    toast('You’re set up. Everything else is below.', 'ok');
    if (reduce()) { drawCard(); return; }
    gsBox.classList.add('out');
    setTimeout(() => { gsBox.classList.remove('out'); drawCard(); }, 200);
  }
  gsBox.addEventListener('click', (e) => {
    const t = e.target.closest('.tick');
    if (t && !t.disabled) {
      const id = t.closest('li').dataset.step;
      if (gs.hand[id]) delete gs.hand[id]; else gs.hand[id] = 1;
      save(gs);
      if (allDone()) { finish(); return; }
      drawCard();
      gsBox.querySelector(`[data-step="${id}"] .tick`)?.focus();
      return;
    }
    const b = e.target.closest('[data-tab]');
    if (b) { if (!openTab(b.dataset.tab)) toast(`${b.dataset.tab} is not open here`, 'warn'); return; }
    if (e.target.closest('[data-dismiss]')) {
      gs.dismissed = true; save(gs); drawCard();
      toast('Checklist hidden. Help → Start here brings it back.');
      drawAgain();
    }
  });
  // a dismissed, unfinished checklist can come back from "Start here"
  function drawAgain() {
    const s = container.querySelector('#ph-start');
    s.querySelector('.again')?.remove();
    if (!gs.dismissed || allDone()) return;
    const b = el('<button type="button" class="btn link sm again">Show the Get started checklist</button>');
    b.addEventListener('click', () => { gs.dismissed = false; save(gs); drawCard(); b.remove(); gsBox.scrollIntoView({ block: 'nearest' }); gsBox.querySelector('button')?.focus(); });
    s.querySelector('h2').after(b);
  }
  let stopped = false;
  async function detect() {
    const todo = STEPS.filter((s) => !gs.auto[s.id]);
    if (!todo.length || gs.dismissed) return;
    const wasDone = allDone() || !gs.seen;   // "You're set up" only for someone who saw the list unfinished
    const res = await Promise.all(todo.map((s) => DETECT[s.id]().catch(() => null)));
    if (stopped) return;
    gs = { ...gs, ...load(), auto: { ...gs.auto } };
    todo.forEach((s, i) => { if (res[i]) gs.auto[s.id] = 1; });
    checked = true;
    save(gs);
    if (!wasDone && allDone()) finish(); else drawCard();
  }

  drawCard();
  drawAgain();
  fillJump();
  // the app's startup keeps a #help-<section> link's section in sessionStorage 'paas-help' in case its router drops the hash
  let hs = ''; try { hs = sessionStorage.getItem('paas-help') || ''; sessionStorage.removeItem('paas-help'); } catch { /* storage blocked */ }
  const h0 = /^#help-([\w-]+)$/.exec(location.hash) || /^([\w-]{1,120})$/.exec(hs);
  if (h0 && BY_ID[h0[1].split('--')[0]]) requestAnimationFrame(() => go(h0[1], false, true)); else mark(current);
  detect();
  container._phStop = () => { stopped = true; document.removeEventListener('keydown', onKey); };
}

export function unmount(container) {
  container._phStop?.();
  if (/^#help-/.test(location.hash)) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch { /* sandboxed */ } }
  container.innerHTML = '';
}
