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

// Marketplace tab: search the VM's skills, agents and MCP servers; add / remove / update them for yourself (data: server.js).
// Other marketplaces root added (paas-market source add) are their own sections, closed until clicked.
// Browse follows the Raycast store / VS Code gallery: a type tile, the human name (the /command in mono under it), one
// action per card (Add -> Added, the rest in a "..." menu), the details in a side sheet (a bottom sheet on phones).
const KIND = { skill: 'Skill', agent: 'Agent', mcp: 'MCP server', plugin: 'Plugin' };
const KIND_ICON = { skill: 'file', agent: 'users', mcp: 'globe', plugin: 'box' };
// type glyphs (Lucide shapes): skill = zap, agent = bot, MCP = plug, plugin = package, team plugin = users
const KIND_SVG = {
  skill: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  agent: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13v2M15 13v2M2 14h2M20 14h2"/>',
  mcp: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5"/>',
  plugin: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 20a7 7 0 0 0-4-6.3"/>',
};
const svg = (paths) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
const MORE = svg('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>');
const THUMB = svg('<path d="M7 10v11H4V10zM7 10l4-7c1.3 0 2.5 1 2.2 2.4L12.6 9H19a2 2 0 0 1 2 2.3l-1.4 7.8A2 2 0 0 1 17.6 21H7"/>');
const kindOf = (i) => (i.team && i.kind === 'plugin' ? 'team' : i.kind);
const tile = (i, cls = '') => `<span class="ki k-${kindOf(i)} ${cls}">${svg(KIND_SVG[kindOf(i)] || KIND_SVG.plugin)}</span>`;
const MODES = [['shared', 'One token for everyone'], ['personal', 'Each person their own'], ['none', 'No token']];
const TYPES = [['skill', 'Skill', 'A playbook Claude follows'], ['agent', 'Agent', 'A helper Claude hands tasks to'], ['mcp', 'MCP server', 'A live data source']];
const SORTS = [['used', 'Most used'], ['recent', 'Recently updated'], ['rated', 'Top rated'], ['name', 'Name']];
const FILTERS = [['all', 'All'], ['skill', 'Skills'], ['agent', 'Agents'], ['mcp', 'MCP servers'], ['plugin', 'Plugins']];
const NAME_RE = /^[a-z0-9][a-z0-9-]{1,40}$/;
const people = (n) => `${n} ${n === 1 ? 'person' : 'people'}`;
const day = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString([], { dateStyle: 'medium' }); };
const ACT_TEXT = { add: ['Adding...', 'Added'], remove: ['Removing...', 'Removed'], update: ['Updating...', 'Updated'], unshare: ['Unpublishing...', 'Unpublished'], toggle: ['Working...', 'Done'] };
const clean = (s) => String(s || '').replace(/^paas-market: /, '');
// "ui-ux-pro-max" -> "UI UX pro max", "mcp-builder" -> "MCP builder"; a real title or a CamelCase name stays as it is
const ACRO = { ui: 'UI', ux: 'UX', mcp: 'MCP', pr: 'PR', lsp: 'LSP', api: 'API', vm: 'VM', vms: 'VMs', ai: 'AI', sql: 'SQL', json: 'JSON', fastapi: 'FastAPI', devtools: 'DevTools', ssh: 'SSH', css: 'CSS', html: 'HTML', pdf: 'PDF' };
const base = (i) => String(i.name || '').split('@')[0];
const human = (i) => {
  const b = base(i);
  if (i.title && i.title !== b) return i.title;
  if (/[A-Z]/.test(b)) return b;
  const s = b.split(/[-_]+/).filter(Boolean).map((w) => ACRO[w] || w).join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const slug = (i) => `${i.kind === 'skill' ? '/' : ''}${base(i)}`;

// tab-specific rules only (tokens from PAAS_CSS); the rest comes from the shared classes
const M = ':is(.paas.mk,.paas .mk)';
const CSS = `
${M} [hidden]{display:none!important}
.mk,.mk-drawer{--k-skill:hsl(var(--primary));--k-agent:var(--c-ok);--k-mcp:#0369A1;--k-plugin:var(--c-warn);--k-team:var(--c-info)}
.dark .mk,.dark .mk-drawer{--k-mcp:#7DD3FC}
.mk .k-skill,.mk-drawer .k-skill{--k:var(--k-skill)}.mk .k-agent,.mk-drawer .k-agent{--k:var(--k-agent)}.mk .k-mcp,.mk-drawer .k-mcp{--k:var(--k-mcp)}
.mk .k-plugin,.mk-drawer .k-plugin{--k:var(--k-plugin)}.mk .k-team,.mk-drawer .k-team{--k:var(--k-team)}
:is(.mk,.mk-drawer) .ki{flex:none;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:var(--k);background:color-mix(in srgb,var(--k) 12%,hsl(var(--card)));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--k) 24%,transparent)}
:is(.mk,.mk-drawer) .ki .ico{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
:is(.mk,.mk-drawer) .ki.lg{width:44px;height:44px;border-radius:12px}:is(.mk,.mk-drawer) .ki.lg .ico{width:22px;height:22px}
${M} .bar{margin-bottom:var(--s3)}
${M} .bar .search{flex:1 1 240px}
${M} .filters{display:flex;gap:var(--s2);flex-wrap:wrap;align-items:center;margin:0 0 var(--s2)}
${M} .chip .count{margin-left:2px;height:18px;min-width:18px}
${M} .chip[aria-pressed=true] .count{background:hsl(var(--background))}
${M} .sortf{display:flex;gap:var(--s2);align-items:center;font-size:var(--fs-sm);color:hsl(var(--muted-foreground))}
${M} .sortf select{min-height:36px;padding:0 var(--s3);border:1px solid hsl(var(--input));border-radius:var(--r);background:hsl(var(--background));color:hsl(var(--foreground));font:inherit;font-size:var(--fs-sm);cursor:pointer}
${M} .sortf select:focus-visible{outline:none;border-color:hsl(var(--ring));box-shadow:0 0 0 3px hsl(var(--ring)/.22)}
${M} .cards{align-items:stretch;gap:var(--s4)}
${M} .cards>.card.item{padding:var(--s4);gap:10px;cursor:pointer;position:relative}
${M} .item .ch{display:flex;gap:var(--s3);align-items:flex-start;min-width:0}
${M} .item .cht{min-width:0;flex:1;padding-top:1px}
${M} .item .t{margin:0;font:600 15px/20px var(--font);letter-spacing:-.008em;overflow-wrap:anywhere;text-wrap:balance}
${M} .item .open{all:unset;cursor:pointer;color:inherit;border-radius:4px}
${M} .item .open:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:2px}
${M} .meta{display:flex;gap:0 6px;flex-wrap:wrap;align-items:center;font-size:12px;line-height:18px;color:hsl(var(--muted-foreground));margin-top:2px;font-variant-numeric:tabular-nums}
${M} .meta>*+*::before{content:'\\00B7';margin-right:6px;color:hsl(var(--muted-foreground))}
${M} .slug,.mk-drawer .slug{font:500 12px/18px var(--mono);color:var(--tx2);background:none;padding:0;border:0}
${M} .item .d{margin:0;color:var(--tx2);font-size:13px;line-height:19px;text-wrap:pretty;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
${M} .item .for{font-size:var(--fs-sm);color:var(--tx2)}
${M} .ihead{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
${M} .ihead .pill{line-height:20px;min-height:20px;padding:0 8px;font-size:var(--fs-xs)}
${M} .cards>.card .foot{border-top:0;margin-top:auto;padding-top:2px;flex-wrap:nowrap;justify-content:space-between;min-height:30px}
${M} .foot .tags{min-width:0;flex-wrap:nowrap;overflow:hidden}
${M} .foot .fa{margin-left:auto;display:flex;gap:4px;align-items:center;flex:none}
${M} .foot:has(>.confirm,>.live,>.setup){flex-wrap:wrap}
${M} .foot>.confirm,${M} .foot>.live,${M} .fa>.confirm{flex:1 1 100%}
${M} .fa:has(>.confirm){flex:1 1 100%;flex-wrap:wrap;justify-content:flex-end}
${M} .foot:has(.confirm){flex-wrap:wrap}
.mk-drawer .m-foot .btn.dg{color:var(--c-bad)}.mk-drawer .m-foot .added{margin-right:auto}
${M} .added,.mk-drawer .added{display:inline-flex;align-items:center;gap:4px;min-height:30px;padding:0 8px;font:600 12.5px/1 var(--font);color:var(--c-ok);white-space:nowrap}
${M} .added .ico,.mk-drawer .added .ico{width:14px;height:14px}
${M} .wait{font-size:12px;color:hsl(var(--muted-foreground));white-space:nowrap}
${M} .btn.more{width:30px;padding:0;border-color:transparent;color:hsl(var(--muted-foreground))}
${M} .btn.more:hover:not(:disabled),${M} .btn.more[aria-expanded=true]{color:hsl(var(--foreground));background:hsl(var(--accent))}
@media (hover:hover) and (pointer:fine){${M} .item .more{opacity:0;transition:opacity .12s}${M} .item:hover .more,${M} .item:focus-within .more,${M} .more[aria-expanded=true]{opacity:1}}
${M} .feat .cards{grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
@media (min-width:1000px){${M} .feat .cards{grid-template-columns:repeat(3,minmax(0,1fr))}}
${M} .cards>.card.item.big{padding:20px;gap:12px;background:linear-gradient(180deg,color-mix(in srgb,var(--k,hsl(var(--primary))) 6%,hsl(var(--card))),hsl(var(--card)) 70%)}
${M} .item.big .t{font-size:16px;line-height:22px}${M} .item.big .d{-webkit-line-clamp:3}
${M} .feat .sec-label,${M} .groups>.sec:first-child .sec-label{margin-top:var(--s2)}
${M} .td .ico{width:13px;height:13px}
${M} td .confirm{text-align:left}
${M} .btn.danger.solid{color:hsl(var(--destructive-foreground,0 0% 100%))}
${M} details.pc summary{cursor:pointer;font-size:var(--fs-sm);color:hsl(var(--muted-foreground))}
${M} details.pc .pcl,.mk-drawer .pcl{margin:var(--s2) 0 0;display:flex;flex-wrap:wrap;gap:var(--s1);align-items:center;font-size:var(--fs-sm)}
${M} details.pc .pcl b,.mk-drawer .pcl b{margin-right:var(--s1);min-width:84px}
${M} .setup{display:grid;gap:var(--s2);padding-top:var(--s3);border-top:1px solid hsl(var(--border));flex:1 1 100%;cursor:auto}
${M} .setup .field{margin:0}
${M} .types{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--s2);margin-bottom:var(--s4)}
${M} .types button{display:flex;gap:10px;align-items:flex-start;text-align:left;border:1px solid hsl(var(--border));border-radius:var(--r);background:hsl(var(--card));color:inherit;padding:var(--s3);cursor:pointer;font:inherit;min-height:44px;transition:border-color .12s,background-color .12s}
${M} .types button:hover{border-color:var(--border-strong)}
${M} .types .ki{width:30px;height:30px;border-radius:8px}${M} .types .ki .ico{width:16px;height:16px}
${M} .types button b{display:block;font-size:var(--fs-sm)}${M} .types .tx>span{display:block;color:hsl(var(--muted-foreground));font-size:var(--fs-xs);line-height:16px}
${M} .types button[aria-pressed=true]{border-color:hsl(var(--primary));background:var(--tonal);box-shadow:0 0 0 1px hsl(var(--primary))}
${M} .fields .wide{grid-column:1/-1}
${M} .grp{margin:0 0 var(--s3)}
${M} .grp>.gl{font-weight:600;font-size:var(--fs-sm);margin-bottom:var(--s1)}
${M} textarea.mono{font:12.5px/1.55 var(--mono);min-height:150px}
${M} .tm{display:flex;gap:var(--s2);flex-wrap:wrap}
${M} .tm button{border:1px solid hsl(var(--border));background:hsl(var(--card));color:inherit;border-radius:var(--r-md);padding:0 var(--s3);font:500 var(--fs-sm)/1.4 var(--font);cursor:pointer;min-height:36px}
${M} .tm button[aria-checked=true]{border-color:hsl(var(--primary));background:var(--tonal);color:var(--tonal-fg)}
${M} .tm button[aria-checked=true]::before{content:'\\2713  '}
${M} .sec{margin-bottom:var(--s4)}
${M} .sec>.sh{display:flex;align-items:center;gap:var(--s2) var(--s3);flex-wrap:wrap;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid hsl(var(--border));color:inherit;font:inherit;padding:var(--s2) var(--s1);cursor:pointer;min-height:44px;border-radius:0}
${M} .sec>.sh:hover b{color:hsl(var(--foreground))}
${M} .sec>.sh b{font:600 14px/20px var(--font);color:var(--tx2)}${M} .sec>.sh .sub{font-size:12px}
${M} .sec>.sh .car{display:inline-flex;transition:transform .15s var(--ease);color:hsl(var(--muted-foreground))}
${M} .sec.open>.sh .car{transform:rotate(90deg)}${M} .sec:not(.open)>.body{display:none}
${M} .sec .sec-label{margin-top:var(--s4)}
${M} .sec .none{padding:var(--s3) 0}
${M} .vmeta{margin-bottom:var(--s3)}
${M} .intro{display:flex;gap:var(--s2) var(--s4);align-items:flex-start;justify-content:space-between;flex-wrap:wrap;margin:0 0 var(--s4)}
${M} .intro .sub{flex:1 1 360px;max-width:var(--measure);color:var(--tx2)}
${M} .intro .row{flex:none;display:flex;gap:var(--s2)}
${M} .cx .nm,${M} .pub .nm{font-weight:600;overflow-wrap:anywhere}
${M} .cx td,${M} .pub td{vertical-align:middle}
${M} .nmc{display:flex;gap:var(--s3);align-items:center;min-width:0}${M} .nmc .ki{width:32px;height:32px;border-radius:9px}${M} .nmc .ki .ico{width:16px;height:16px}
${M} .nmc>div{min-width:0}
${M} .cx .addr{font:var(--fs-xs)/1.5 var(--mono);color:hsl(var(--muted-foreground));word-break:break-all;max-width:340px}
${M} .acts{display:flex;gap:var(--s1);flex-wrap:wrap;align-items:center;justify-content:flex-end}
${M} tr.tk td{padding-top:0}${M} .tkbox{display:flex;gap:var(--s2) var(--s3);align-items:flex-end;flex-wrap:wrap}${M} .tkbox .field{margin:0;flex:1 1 260px}
${M} .tkbox .acts{justify-content:flex-start}
${M} .gitc{margin:0 0 var(--s4)}${M} .gitc code{user-select:all;word-break:break-all}${M} .gitc .cmds{display:grid;gap:var(--s2);margin-top:var(--s2)}
${M} .gitc details{margin-top:var(--s3)}${M} .gitc summary{cursor:pointer;font-weight:600;font-size:var(--fs-sm)}
${M} .gitc .fields{margin-top:var(--s3)}
${M} .pub .d{-webkit-line-clamp:2;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;max-width:60ch}
${M} .pv{margin-top:0;margin-bottom:var(--s4)}
${M} .pv .files{max-height:260px;margin:var(--s1) 0 var(--s3)}${M} .pv .files td{padding:6px 10px;font-size:var(--fs-sm)}${M} .pv .files .p{font:12.5px/1.5 var(--mono);word-break:break-all}
${M} .pv .left td{color:hsl(var(--muted-foreground))}${M} .pv ul{margin:var(--s1) 0 0;padding-left:var(--s5)}
${M} .pv .form-actions,${M} .nfc .form-actions{margin-top:var(--s4)}
${M} .nfc{margin-top:0;margin-bottom:var(--s4)}
${M} .panel-empty{border:1px dashed var(--border-strong);border-radius:12px;padding:var(--s6);background:hsl(var(--card)/.5)}
${M} .panel-empty .empty{padding:0;margin:0}
${M} .mk-skel .cards{margin-top:0}
${M} .mk-skel .sk-card{padding:16px;gap:12px;min-height:150px}
${M} .mk-skel .sk-card .r{display:flex;gap:12px;align-items:flex-start}
${M} .mk-skel .sk-card .r>div{flex:1;display:flex;flex-direction:column;gap:8px;padding-top:2px}
.paas .mk-skel .sk-card i.sq{width:36px;height:36px;border-radius:10px;flex:none}
.paas .mk-skel .sk-card i.l1{height:14px;width:52%}.paas .mk-skel .sk-card i.l2{height:10px;width:30%}
.paas .mk-skel .sk-card i.l3{height:11px;width:92%}.paas .mk-skel .sk-card i.l4{height:11px;width:64%}
.paas .mk-skel .sk-card i.l5{height:28px;width:64px;align-self:flex-end;margin-top:auto;border-radius:8px}
/* "..." menu: fixed so table scrollers do not clip it */
.mk-menu{position:fixed;z-index:1000;min-width:184px;max-width:280px;padding:4px;border:1px solid hsl(var(--border));border-radius:10px;background:hsl(var(--popover));color:hsl(var(--popover-foreground,var(--foreground)));box-shadow:var(--e3);display:flex;flex-direction:column;animation:mk-pop .12s var(--ease)}
.mk-menu button{all:unset;box-sizing:border-box;display:flex;gap:10px;align-items:center;min-height:32px;padding:0 10px;border-radius:6px;font:500 13px/1.4 var(--font);color:hsl(var(--foreground));cursor:pointer;white-space:nowrap}
.mk-menu button .ico{width:15px;height:15px;color:hsl(var(--muted-foreground))}
.mk-menu button:hover,.mk-menu button:focus-visible{background:hsl(var(--accent))}
.mk-menu button.dn,.mk-menu button.dn .ico{color:var(--c-bad)}
.mk-menu hr{border:0;border-top:1px solid hsl(var(--border));margin:4px 2px;width:auto}
@keyframes mk-pop{from{opacity:0;transform:translateY(-4px) scale(.98)}}
/* details: a side sheet on desktop, a bottom sheet on phones */
.paas-modal.mk-drawer{margin:0 0 0 auto;inset:0 0 0 auto;width:min(480px,100vw);max-width:100vw;height:100dvh;max-height:100dvh;border-radius:14px 0 0 14px;border-width:0 0 0 1px}
.paas-modal.mk-drawer[open]{display:flex;flex-direction:column;animation:mk-in-r .22s var(--ease)}
.paas-modal.mk-drawer::backdrop{background:rgb(11 12 20/.4)}
.mk-drawer .m-head{align-items:flex-start;gap:12px;padding:20px 20px 16px 24px}
.mk-drawer .m-head .hd{display:flex;gap:12px;align-items:flex-start;min-width:0;flex:1}
.mk-drawer .m-head h2{font-size:18px;line-height:24px;letter-spacing:-.012em;overflow-wrap:anywhere;text-wrap:balance}
.mk-drawer .m-body{flex:1;min-height:0;max-height:none!important}
.mk-drawer .m-foot{justify-content:flex-start;flex-direction:row-reverse}
.mk-drawer .m-foot .btn:not(.ghost){flex:1 1 auto}
.mk-drawer .dsec{margin-top:24px}.mk-drawer .dsec:first-child{margin-top:0}
.mk-drawer .dl{font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));letter-spacing:.01em;margin:0 0 8px}
.mk-drawer .lead{font-size:14px;line-height:22px;color:var(--tx2);text-wrap:pretty;margin:0}
.mk-drawer .kv{font-size:13px}
.mk-drawer .rate{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mk-drawer .vote{gap:6px;font-variant-numeric:tabular-nums}
.mk-drawer .vote[aria-pressed=true]{border-color:hsl(var(--primary));background:var(--tonal);color:var(--tonal-fg)}
.mk-drawer .vote.dn .ico{transform:rotate(180deg)}
.mk-drawer .viewer{margin:0;max-height:420px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:12.5px/1.6 var(--mono);background:var(--well);color:var(--tx2);border:1px solid hsl(var(--border));border-radius:10px;padding:12px 16px}
.mk-drawer .viewer:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:2px}
.mk-drawer .vsk{display:flex;flex-direction:column;gap:8px;border:1px solid hsl(var(--border));border-radius:10px;padding:12px 16px}
.mk-drawer .vsk i{display:block;height:10px;border-radius:6px;background:hsl(var(--muted))}
.mk-drawer .vsk i:nth-child(2n){width:78%}.mk-drawer .vsk i:nth-child(3n){width:54%}
.mk-drawer .ihead{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.mk-drawer .slug{font:500 12.5px/18px var(--mono);color:var(--tx2)}
.mk-drawer .hmeta{font-size:12.5px;color:hsl(var(--muted-foreground));margin-top:2px;display:flex;gap:0 6px;flex-wrap:wrap}
.mk-drawer .hmeta>*+*::before{content:'\\00B7';margin-right:6px}
.mk-drawer .m-foot .confirm{flex:1 1 100%}
@keyframes mk-in-r{from{opacity:0;transform:translateX(32px)}}
@keyframes mk-in-u{from{opacity:.4;transform:translateY(40px)}}
@media (max-width:640px){
.paas-modal.mk-drawer{margin:auto 0 0;inset:auto 0 0 0;width:100vw;height:auto;max-height:90dvh;border-radius:16px 16px 0 0;border-width:1px 0 0}
.paas-modal.mk-drawer[open]{animation-name:mk-in-u}
.mk-drawer .m-head{padding:16px 16px 12px 20px}.mk-drawer .m-body{padding:16px 20px!important}.mk-drawer .m-foot{padding:12px 20px calc(12px + env(safe-area-inset-bottom))!important}
${M} .types{grid-template-columns:1fr}
${M} .filters{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:2px 0}
${M} .filters::-webkit-scrollbar{display:none}${M} .filters .chip{flex:none}
${M} .bar{flex-wrap:nowrap}${M} .bar .search{flex:1 1 0;min-width:0}
${M} .sortf .sl{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}${M} .bar>.sortf{flex:none}${M} .sortf select{max-width:116px}
${M} .head .new .lbl{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}${M} .head .new{width:40px;padding:0}
${M} .acts{justify-content:flex-start}${M} .cx .addr{max-width:none}${M} table.rwd td .acts{justify-content:flex-end}
${M} .panel-empty{padding:var(--s4)}}
@media (prefers-reduced-motion:reduce){.mk-menu,.paas-modal.mk-drawer[open]{animation:none}${M} .sec>.sh .car{transition:none}}
@media (pointer:coarse){${M} .tm button,${M} .sortf select,${M} .btn.more,.mk-menu button{min-height:44px}${M} .btn.more{width:44px}}`;

// My connections: the status of each MCP server, as paas-market connections reports it
const CX_PILL = { ok: ['ok', 'Connected'], needs_token: ['warn', 'Needs token'], unreachable: ['bad', 'Unreachable'], sign_in: ['warn', 'Sign in with /mcp'] };
const CX_NOTE = 'The MCP servers your Claude loads: from your team, from the Marketplace and your own. A token you add here is used by you only.';
const PUB_NOTE = 'Your own skills and agents. Publish one so everyone on this VM can add it from Browse; people who added it keep their copy if you unpublish. Anything that looks like a token, key or password blocks publishing.';
const BRAIN_NOTE = (b) => `Comes with your brain ${b}, added from the Brain tab. It is loaded while that brain is on; change or turn off brains in the Brain tab, not here.`;
const TEAM_NOTE = 'A team plugin is a whole brain profile: rules, skills, agents, MCP servers and a shared team memory. Turning one on makes it your team (see Brain, Team).';
let seq = 0;
// label + control with a real for/id pair; extra is the hint text (aria-describedby)
const field = (label, control, cls = '', hint = '') => { const id = `mk${++seq}`; return `<div class="field ${cls}"><label for="${id}">${label}</label>${control.replace(/^<(\w+)/, `<$1 id="${id}"${hint ? ` aria-describedby="${id}h"` : ''}`)}${hint ? `<span class="hint" id="${id}h">${hint}</span>` : ''}</div>`; };
const tmHtml = (cls, label) => `<div class="grp"><div class="gl" id="${cls}l">${label}</div><div class="tm ${cls}" role="radiogroup" aria-labelledby="${cls}l">${MODES.map(([m, l]) => `<button type="button" role="radio" aria-checked="false" data-m="${m}">${l}</button>`).join('')}</div></div>`;
// radio group: aria-checked on the picked one, roving tabindex, arrow keys move and pick
const setRadio = (root, m) => root.querySelectorAll('button[data-m]').forEach((x) => { const on = x.dataset.m === m; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; });
const radioKeys = (group, pick) => group.addEventListener('keydown', (e) => {
  const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!k) return;
  e.preventDefault();
  const bs = [...group.querySelectorAll('button[data-m]')];
  const n = bs.findIndex((b) => b.getAttribute('aria-checked') === 'true');
  const nx = bs[(n + k + bs.length) % bs.length];
  pick(nx.dataset.m); nx.focus();
});
const msgOf = (e) => ({ ok: false, out: String(e.message || e) });
const goTo = (n, block) => n.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block });
// mark a field invalid with a message under it; returns false so callers can `return bad(...)`
const bad = (input, msg) => {
  const f = input.closest('.field');
  f.classList.add('invalid'); input.setAttribute('aria-invalid', 'true');
  let er = f.querySelector('.error');
  if (!er) { er = el(`<span class="error" id="${input.id}e"></span>`); f.append(er); input.setAttribute('aria-describedby', `${input.getAttribute('aria-describedby') || ''} ${input.id}e`.trim()); }
  er.textContent = msg; input.focus();
  input.addEventListener('input', () => { f.classList.remove('invalid'); input.removeAttribute('aria-invalid'); er.textContent = ''; }, { once: true });
  return false;
};
// content-shaped loading cards: a type tile, a name, two lines and an action
const mkSkel = (n = 6) => `<div class="skel mk-skel" role="status" aria-busy="true"><span class="sr">Loading</span><div class="cards">${Array.from({ length: n }, () => '<div class="sk-card"><div class="r"><i class="sq"></i><div><i class="l1"></i><i class="l2"></i></div></div><i class="l3"></i><i class="l4"></i><i class="l5"></i></div>').join('')}</div></div>`;

// "..." menu: items [{label, icon, danger, sep, run()}]; arrow keys move, Escape / Tab / a click outside close it, focus goes back
function menu(btn, list, host) {
  document.querySelector('.mk-menu')?.__close?.();
  const m = el(`<div class="mk-menu" role="menu">${list.map((x, n) => `${x.sep ? '<hr>' : ''}<button type="button" role="menuitem" tabindex="-1" data-n="${n}"${x.danger ? ' class="dn"' : ''}>${x.icon ? icon(x.icon) : ''}<span>${esc(x.label)}</span></button>`).join('')}</div>`);
  const its = [...m.querySelectorAll('[role=menuitem]')];
  const close = (refocus) => {
    if (!m.isConnected) return;
    m.remove(); btn.setAttribute('aria-expanded', 'false');
    removeEventListener('pointerdown', outside, true); removeEventListener('scroll', onScroll, true); removeEventListener('resize', onScroll);
    if (refocus) btn.focus();
  };
  const outside = (e) => { if (!m.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(false); };
  const onScroll = (e) => { if (!m.contains(e.target)) close(false); };
  m.__close = () => close(false);
  m.addEventListener('click', (e) => {
    const b = e.target.closest('[role=menuitem]');
    if (!b) return;
    close(false);
    list[+b.dataset.n].run();
  });
  m.addEventListener('keydown', (e) => {
    const i = its.indexOf(document.activeElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: its.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); its[(to + its.length) % its.length].focus(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } else if (e.key === 'Tab') close(false);
  });
  host.append(m);
  const r = btn.getBoundingClientRect();
  const w = m.offsetWidth; const h = m.offsetHeight;
  const below = r.bottom + 4 + h <= innerHeight - 8;
  m.style.top = `${Math.max(8, below ? r.bottom + 4 : r.top - 4 - h)}px`;
  m.style.left = `${Math.min(innerWidth - w - 8, Math.max(8, r.right - w))}px`;
  btn.setAttribute('aria-expanded', 'true');
  addEventListener('pointerdown', outside, true); addEventListener('scroll', onScroll, true); addEventListener('resize', onScroll);
  its[0]?.focus();
  return close;
}

export function mount(container, api) {
  let items = [];
  let root = false;
  let me = '';
  let kind = 'all';
  let mineOnly = false;                 // "Mine": what is added, comes with your team, or is yours; combines with the type
  let sort = 'used';
  let drawer = null;                    // the open details sheet: {id, refresh(), close(), error()}
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas mk">${header('Marketplace', 'Skills, agents, MCP servers and plugins on this VM. What you add goes into your own Claude only.', '<span class="slot"></span>')}
    <div class="subtabs" role="tablist" aria-label="Marketplace sections"><button type="button" role="tab" id="mkt-b" aria-controls="mkp-b" aria-selected="true" data-p="b">Browse</button><button type="button" role="tab" id="mkt-p" aria-controls="mkp-p" aria-selected="false" tabindex="-1" data-p="p">Publish</button><button type="button" role="tab" id="mkt-c" aria-controls="mkp-c" aria-selected="false" tabindex="-1" data-p="c">My connections</button></div>
    <div class="stwrap"></div>
    <div class="pane-c" id="mkp-c" role="tabpanel" aria-labelledby="mkt-c" hidden></div>
    <div class="pane-p" id="mkp-p" role="tabpanel" aria-labelledby="mkt-p" hidden></div>
    <div class="pane-b" id="mkp-b" role="tabpanel" aria-labelledby="mkt-b">
    <div class="toolbar bar">${searchBox('Search the marketplace')}
    <label class="sortf"><span class="sl">Sort</span><select class="sort">${SORTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label></div>
    <div class="filters" role="group" aria-label="Filters">${FILTERS.map(([v, l]) => `<button type="button" class="chip" data-k="${v}" aria-pressed="${v === kind}">${l}<span class="count" data-n="${v}" hidden></span></button>`).join('')}
    <button type="button" class="chip mine" aria-pressed="false" title="Only what you added, what comes with your team, and your own">Mine<span class="count" hidden></span></button></div>
    <div class="groups" aria-live="off"></div></div></div>`;
  container.querySelector('.actions').insertAdjacentHTML('beforeend', `<button type="button" class="btn ghost upd-all" hidden>${icon('refresh')}<span>Update all</span></button><button type="button" class="btn new" aria-label="Create and share">${icon('plus')}<span class="lbl">Create</span></button>`);
  const mkRoot = container.querySelector('.paas.mk');
  const st = statusLine(container.querySelector('.stwrap'));
  const grid = container.querySelector('.groups');
  const opened = new Set(['']);
  const q = container.querySelector('.bar input[type=search]');
  const updAll = container.querySelector('.upd-all');
  const newBtn = container.querySelector('.new');
  const isMine = (i) => !!(i.added || i.team || (i.author && i.author === me));
  // success: a toast (seen wherever you are scrolled) and the status line cleared; errors stay in the status line
  const done = (text) => { st.say(''); toast(text, 'ok'); };

  // stale-while-revalidate: the host mounts the tab afresh on every visit, so the last list (kept on the page for
  // this session) is shown at once and replaced when paas-market answers (it takes about half a second)
  const swr = (globalThis.__paasSWR ||= new Map());
  let shown = false;
  // the loading cards only appear when the answer takes longer than 200 ms (no flash on a fast answer)
  const skelSoon = () => setTimeout(() => { if (!shown && !grid.children.length) grid.innerHTML = mkSkel(); }, 200);
  async function load() {
    const last = !shown && swr.get('paas-market:list');
    if (last) show(last);
    const r = await api.rpc('GET', 'list').catch(msgOf);
    if (!r.ok) { if (shown) st.error(r.out); else grid.replaceChildren(errorBlock(r.out, () => { grid.innerHTML = ''; skelSoon(); load(); })); return; }
    swr.set('paas-market:list', r);
    if (!last || JSON.stringify(r) !== JSON.stringify(last)) show(r);   // unchanged: no second render
    drawer?.refresh();
  }
  function show(r) {
    shown = true;
    items = r.items; root = r.root; me = r.me;
    const n = items.filter((i) => i.update).length;
    const setCount = (c, v) => { c.textContent = v; c.hidden = !v; };
    setCount(container.querySelector('.mine .count'), items.filter(isMine).length);
    FILTERS.forEach(([v]) => setCount(container.querySelector(`.count[data-n="${v}"]`), v === 'all' ? items.length : items.filter((i) => i.kind === v).length));
    updAll.hidden = !n || container.querySelector('.pane-b').hidden;
    updAll.querySelector('span').textContent = `Update all (${n})`;
    render();
  }

  const byWho = (i) => (i.author && i.author === me ? 'you' : i.author || (i.by && i.by !== 'platform' && i.by !== i.source ? i.by : ''));
  // "/algorithmic-art · by alice · 3 people · 5 up": the zeros and the date (the same on every card) stay out
  const metaHtml = (i) => {
    const who = byWho(i);
    const bits = [i.kind === 'skill' ? `<code class="slug">${esc(slug(i))}</code>` : `<span>${esc(i.brain && i.kind === 'plugin' ? 'Brain plugin' : i.team && i.kind === 'plugin' ? 'Team plugin' : KIND[i.kind])}</span>`,
      who ? `<span>by ${esc(who)}</span>` : '', i.users ? `<span title="Added by ${people(i.users)}">${people(i.users)}</span>` : '',
      i.up ? `<span title="${people(i.up)} found it useful">${i.up} up</span>` : ''].filter(Boolean);
    return `<div class="meta">${bits.join('')}</div>`;
  };
  // status pills only for exceptions (Added is the action button's job)
  const badges = (i) => {
    const mine = !!(i.author && i.author === me); const teamItem = !!i.team && i.kind !== 'plugin'; const teamPlug = !!i.team && i.kind === 'plugin';
    const p = (cls, t, tip = '') => `<span class="pill ${cls}"${tip ? ` title="${esc(tip)}"` : ''}>${esc(t)}</span>`;
    const t = (x, tip = '') => `<span class="tag"${tip ? ` title="${esc(tip)}"` : ''}>${esc(x)}</span>`;
    const out = [];
    if (i.brain) out.push(p('ok', `Brain · added from Brain tab`, BRAIN_NOTE(i.brain)));
    if (teamPlug && i.enabled) out.push(p('ok', 'Your team'));
    else if (teamItem) out.push(p('ok', 'From your team', `Comes with the ${i.team} team plugin`));
    if (i.update && !teamItem && !i.brain) out.push(p('info', 'Update available', 'A newer version is available'));
    if (!i.ready) out.push(i.kind === 'plugin' ? p('off', 'Needs internet', 'This VM is offline, so plugins cannot be fetched') : p('off', 'Waiting for admin', 'An admin has to enter the server address first'));
    if (i.risky) out.push(p('warn', 'Can run commands', i.risky));
    if (mine) out.push(t('Yours'));
    if (!teamItem && !teamPlug && (i.teams || []).length) out.push(t(`In team ${i.teams.map((x) => x.toUpperCase()).join(', ')}`, 'Part of that team plugin: it comes with the team when the team is on'));
    if (i.token_mode === 'personal') out.push(t('Asks for your token', 'Each person uses their own token'));
    return out;
  };
  const CHECK = icon('check');
  // the one visible action of a card (or a quiet state), as markup
  const mainHtml = (i) => {
    const mine = !!(i.author && i.author === me);
    if (mine) return '<button type="button" class="btn ghost sm" data-a="edit">Edit</button>';
    if (i.team && i.kind === 'plugin') return i.enabled ? `<span class="added">${CHECK}On</span>` : i.added ? '<button type="button" class="btn tonal sm" data-a="toggle" data-on="1">Turn on</button>' : i.ready ? '<button type="button" class="btn tonal sm" data-a="add">Add</button>' : '';
    if (i.team) return `<span class="added">${CHECK}From your team</span>`;
    if (i.brain) return `<span class="added" title="${esc(BRAIN_NOTE(i.brain))}">${CHECK}From your brain</span>`;
    if (i.added && i.update) return '<button type="button" class="btn tonal sm" data-a="add" data-upd="1">Update</button>';
    if (i.added && i.kind === 'plugin' && !i.enabled) return '<button type="button" class="btn tonal sm" data-a="toggle" data-on="1">Turn on</button>';
    if (i.added) return `<span class="added">${CHECK}Added</span>`;
    if (i.ready) return '<button type="button" class="btn tonal sm" data-a="add">Add</button>';
    if (root && i.kind === 'mcp' && !i.author && !i.local) return '<button type="button" class="btn tonal sm" data-a="setup">Set up</button>';
    return `<span class="wait">${i.kind === 'plugin' ? 'Needs internet' : 'Ask root to set it up'}</span>`;
  };
  // everything else, in the "..." menu: [{a, label, icon, danger, on, upd}]
  const moreList = (i) => {
    const mine = !!(i.author && i.author === me);
    const main = mainHtml(i);
    const out = [{ a: 'view', label: 'Details', icon: 'info' }];
    if (mine) { out.push({ a: 'unshare', label: 'Unpublish', icon: 'x', danger: true, sep: true }); return out; }
    if (i.brain) return out;                       // the Brain tab turns it on and off, never the Marketplace
    if (i.update && i.added && !i.team && !main.includes('data-upd')) out.push({ a: 'add', label: 'Update', icon: 'refresh', upd: '1' });
    if (i.added && i.kind === 'plugin' && !main.includes('data-on')) out.push({ a: 'toggle', label: i.enabled ? 'Turn off' : 'Turn on', icon: i.enabled ? 'pause' : 'play', on: i.enabled ? '0' : '1' });
    if (root && i.kind === 'mcp' && !i.author && !i.local && !main.includes('data-a="setup"')) out.push({ a: 'setup', label: i.ready ? 'Change address' : 'Set up', icon: 'settings' });
    if (i.added && !i.team) out.push({ a: 'remove', label: 'Remove', icon: 'trash', danger: true, sep: true });
    return out;
  };
  const card = (i, big = false) => {
    const pills = badges(i);
    const tg = (i.tags || []).length ? tags(i.tags.map((x) => `#${x}`), big ? 3 : 2) : '';
    return `<article class="card item${big ? ' big' : ''} k-${kindOf(i)}${i.added || i.team ? ' have' : ''}" data-id="${esc(i.id)}">
      <div class="ch">${tile(i, big ? 'lg' : '')}<div class="cht"><h3 class="t"><button type="button" class="open" data-a="view" aria-haspopup="dialog">${esc(human(i))}</button></h3>${metaHtml(i)}</div></div>
      <p class="d">${esc(i.summary || i.description || 'No description yet.')}</p>
      ${pills.length ? `<div class="ihead">${pills.join('')}</div>` : ''}
      <div class="foot">${tg}<div class="fa"><button type="button" class="btn ghost sm more" aria-haspopup="menu" aria-expanded="false" aria-label="More for ${esc(human(i))}">${MORE}</button>${mainHtml(i)}</div></div>
    </article>`;
  };
  // a curated first row: what people use most, else one of each kind with the richest description
  const featured = () => {
    const ok = items.filter((i) => i.ready && !(i.team && i.kind === 'plugin') && (i.description || '').length > 40);
    const score = (i) => (i.users || 0) * 10 + (i.up || 0) * 3 - (i.down || 0) * 3 + (i.added ? -5 : 0);
    const ranked = [...ok].sort((a, b) => score(b) - score(a) || (b.description || '').length - (a.description || '').length);
    const pick = []; const kinds = new Set();
    for (const i of ranked) { if (pick.length < 3 && !kinds.has(i.kind)) { pick.push(i); kinds.add(i.kind); } }
    for (const i of ranked) { if (pick.length < 3 && !pick.includes(i)) pick.push(i); }
    return { list: pick, popular: pick.length === 3 && pick.every((i) => i.users > 0) };
  };

  function render() {
    document.querySelector('.mk-menu')?.__close?.();
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const shown0 = items.filter((i) => (kind === 'all' || i.kind === kind) && (!mineOnly || isMine(i))
      && words.every((w) => `${i.name} ${human(i)} ${i.title || ''} ${i.description} ${KIND[i.kind]} ${i.source_title || ''} ${i.summary || ''} ${(i.tags || []).join(' ')}`.toLowerCase().includes(w)));
    const nm = (i) => human(i).toLowerCase();
    const by = { used: (x, y) => (y.users || 0) - (x.users || 0), recent: (x, y) => String(y.updated || '').localeCompare(String(x.updated || '')),
      rated: (x, y) => ((y.up || 0) - (y.down || 0)) - ((x.up || 0) - (x.down || 0)) || (y.up || 0) - (x.up || 0) || (y.users || 0) - (x.users || 0),
      name: (x, y) => nm(x).localeCompare(nm(y)) }[sort];
    if (by) shown0.sort(by);      // stable: ties keep the marketplace's own order
    const secs = [...new Set(['', ...items.map((i) => i.source || '')])];
    const title = (s) => (s ? (items.find((i) => i.source === s) || {}).source_title || s : 'This VM');
    const filtered = words.length || kind !== 'all' || mineOnly;
    const f = !filtered && items.length > 6 ? featured() : { list: [] };
    const feat = f.list.length === 3 ? `<section class="feat" aria-labelledby="mk-feat"><div class="sec-label" id="mk-feat">${f.popular ? 'Popular on this VM' : 'Featured'}</div><div class="cards">${f.list.map((i) => card(i, true)).join('')}</div></section>` : '';
    grid.innerHTML = shown0.length || !filtered ? feat + secs.map((s) => {
      const shown = shown0.filter((i) => (i.source || '') === s);
      const total = items.filter((i) => (i.source || '') === s).length;
      if (!shown.length && filtered) return '';
      const open = opened.has(s) || (filtered && shown.length);
      const added = shown.filter((i) => i.added).length;
      return `<section class="sec${open ? ' open' : ''}" data-s="${esc(s)}"><button type="button" class="sh" aria-expanded="${!!open}"><span class="car" aria-hidden="true">${icon('chevron')}</span><b>${esc(title(s))}</b>
        <span class="sub">${shown.length === total ? total : `${shown.length} of ${total}`}${added ? ` · ${added} added` : ''}${s && s !== title(s) ? ` · ${esc(s)}` : ''}</span></button>
        <div class="body">${(() => {
          const plugs = shown.filter((i) => i.team && i.kind === 'plugin'); const rest = shown.filter((i) => !(i.team && i.kind === 'plugin'));
          if (!shown.length) return `<div class="sub none">${total ? 'Nothing here matches.' : 'Nothing in this marketplace yet.'}</div>`;
          return `${plugs.length ? `<div class="sec-label">Team plugins</div><div class="sub">${esc(TEAM_NOTE)}</div><div class="cards">${plugs.map((i) => card(i)).join('')}</div>` : ''}
            ${rest.length ? `${plugs.length ? '<div class="sec-label">Skills, agents and MCP servers</div>' : ''}<div class="cards">${rest.map((i) => card(i)).join('')}</div>` : ''}`;
        })()}</div></section>`;
    }).join('') : '';
    if (!grid.children.length) {
      const what = words.length ? `No results for “${q.value.trim()}”` : mineOnly ? 'Nothing added yet' : 'Nothing here yet';
      const help = mineOnly && !words.length ? 'Add something from All, and it shows up here.'
        : `Try fewer or different words${kind !== 'all' || mineOnly ? ', or show all types' : ''}. Search looks at names, descriptions and tags.`;
      grid.replaceChildren(emptyBlock(help, 'Clear search and filters', () => {
        q.value = ''; kind = 'all'; mineOnly = false;
        container.querySelectorAll('.filters [data-k]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.k === 'all')));
        container.querySelector('.mine').setAttribute('aria-pressed', 'false');
        render(); q.focus();
      }, { icon: 'search', title: what }));
    }
  }
  const cardOf = (id) => grid.querySelector(`.item[data-id="${window.CSS.escape(id)}"]`);
  // one listener for the whole grid: buttons, the "..." menu, section headers, and a click anywhere else on a card
  grid.addEventListener('click', (e) => {
    const sh = e.target.closest('.sec>.sh');
    if (sh) {
      const sec = sh.parentElement; const s = sec.dataset.s;
      const o = sec.classList.toggle('open');
      if (o) opened.add(s); else opened.delete(s);
      sh.setAttribute('aria-expanded', String(o));
      return;
    }
    const c = e.target.closest('.item');
    if (!c) return;
    const id = c.dataset.id;
    const more = e.target.closest('.more');
    if (more) {
      if (more.getAttribute('aria-expanded') === 'true') { document.querySelector('.mk-menu')?.__close?.(); return; }
      const it = items.find((x) => x.id === id) || {};
      menu(more, moreList(it).map((x) => ({ ...x, run: () => act(id, x.a, more, x) })), mkRoot);
      return;
    }
    const b = e.target.closest('[data-a]');
    if (b) { act(id, b.dataset.a, b, b.dataset); return; }
    if (e.target.closest('button,a,input,select,textarea,label,summary,details,.setup,.confirm,.live')) return;
    if (getSelection()?.toString()) return;       // selecting text is not a click
    details(id);
  });

  // reload the list but keep the page where it was, and put focus back on the card that was acted on
  async function reload(focusId) {
    const y = window.scrollY; await load(); window.scrollTo(0, y);
    if (focusId && !drawer) cardOf(focusId)?.querySelector('.fa button')?.focus({ preventScroll: true });
  }
  // an error that belongs to one card: shown in the card, read out at once
  const cardErr = (c, text) => {
    let e = c.querySelector('.foot>.live');
    if (!e) { e = el('<div class="live err" role="alert"></div>'); c.querySelector('.foot').append(e); }
    e.textContent = clean(text);
  };
  // after a change, the card shows the new state at once; the list reload confirms it
  const repaint = (id) => {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    grid.querySelectorAll(`.item[data-id="${window.CSS.escape(id)}"]`).forEach((c) => c.replaceWith(el(card(it, c.classList.contains('big')))));
  };

  // the details sheet: what it is, who shares it, ratings, what Claude reads; the same actions as the card
  function details(id) {
    const it0 = items.find((x) => x.id === id);
    if (!it0) return;
    document.querySelector('.mk-menu')?.__close?.();
    let it = it0;
    let text = null;                       // what Claude reads (null: loading, {ok, out})
    const body = el('<div class="mk"><div class="live err dst" role="alert"></div><div class="dbody"></div></div>');
    const mv = modal({ title: human(it), body, actions: [], onClose: () => { drawer = null; setTimeout(() => cardOf(id)?.querySelector('.open')?.focus({ preventScroll: true })); } });
    const d = mv.el;
    d.classList.add('mk-drawer');
    d.setAttribute('aria-describedby', 'mkd-lead');
    const h2 = d.querySelector('.m-head h2');
    const hd = el(`<div class="hd">${tile(it, 'lg')}<div style="min-width:0"></div></div>`);
    h2.replaceWith(hd); hd.lastChild.append(h2);
    hd.lastChild.insertAdjacentHTML('beforeend', '<div class="hmeta"></div>');
    let foot = d.querySelector('.m-foot');
    if (!foot) { foot = el('<div class="m-foot paas" style="padding:14px 24px;max-width:none;margin:0"></div>'); d.append(foot); }
    const dst = body.querySelector('.dst');
    const paint = () => {
      it = items.find((x) => x.id === id) || it;
      h2.textContent = human(it);
      const who = byWho(it);
      d.querySelector('.hmeta').innerHTML = [it.kind === 'skill' ? `<code class="slug">${esc(slug(it))}</code>` : `<span>${esc(it.brain && it.kind === 'plugin' ? 'Brain plugin' : it.team && it.kind === 'plugin' ? 'Team plugin' : KIND[it.kind])}</span>`, who ? `<span>by ${esc(who)}</span>` : ''].filter(Boolean).join('');
      const facts = [['Type', KIND[it.kind]], ['Command', it.kind === 'skill' ? slug(it) : ''], ['Name', it.kind !== 'skill' && human(it) !== base(it) ? base(it) : ''],
        ['Shared by', it.author || (it.by && it.by !== 'platform' ? it.by : '')], ['From', it.source_title || it.source || 'This VM'],
        ['Used by', it.users ? people(it.users) : ''], ['Updated', day(it.updated)], ['Address', it.kind === 'mcp' ? it.url || '' : '']].filter((f) => f[1]);
      const pills = badges(it);
      const teamPlug = !!it.team && it.kind === 'plugin';
      const list = (l, pre = '') => (l || []).map((s) => `<span class="tag">${pre}${esc(s)}</span>`).join(' ') || '<span class="muted">none</span>';
      body.querySelector('.dbody').innerHTML = `
        ${pills.length ? `<div class="ihead">${pills.join('')}</div>` : ''}
        <div class="dsec"><p class="lead" id="mkd-lead">${esc(it.description || 'No description yet.')}</p>${it.summary ? `<p class="lead" style="margin-top:8px"><b>For:</b> ${esc(it.summary)}</p>` : ''}
        ${(it.tags || []).length ? `<div style="margin-top:12px">${tags(it.tags.map((x) => `#${x}`), 8)}</div>` : ''}</div>
        ${it.risky ? callout('warn', `Runs commands or uses tools without asking (${esc(it.risky)}). Read it before you add it.`) : ''}
        ${teamPlug || it.kind === 'plugin' && ((it.skills || []).length || (it.agents || []).length || (it.mcp || []).length) ? `<div class="dsec"><div class="dl">What is inside</div>
          <div class="pcl"><b>Skills</b> ${list(it.skills, '/')}</div><div class="pcl"><b>Agents</b> ${list(it.agents)}</div><div class="pcl"><b>MCP servers</b> ${list(it.mcp)}</div>
          ${teamPlug ? `<p class="sub" style="margin-top:8px">${esc(TEAM_NOTE)}</p>` : ''}</div>` : ''}
        ${it.brain ? `<div class="dsec"><p class="sub">${esc(BRAIN_NOTE(it.brain))}</p></div>` : ''}
        <div class="dsec"><div class="dl">About</div><dl class="kv">${facts.map(([k, x]) => `<dt>${esc(k)}</dt><dd>${k === 'Command' || k === 'Name' || k === 'Address' ? `<code>${esc(x)}</code>` : esc(x)}</dd>`).join('')}</dl></div>
        <div class="dsec"><div class="dl" id="mkd-rl">Useful?</div><div class="rate" role="group" aria-labelledby="mkd-rl">${['up', 'down'].map((v) => `<button type="button" class="btn ghost sm vote${v === 'down' ? ' dn' : ''}" data-v="${v}" aria-pressed="${it.mine === v}" aria-label="${esc(`${v === 'up' ? 'Thumbs up' : 'Thumbs down'}: ${people(it[v] || 0)}${it.mine === v ? ', including you' : ''}`)}" title="${it.mine === v ? 'Take back your vote' : v === 'up' ? 'Thumbs up' : 'Thumbs down'}">${THUMB}${it[v] ? `<span aria-hidden="true">${it[v]}</span>` : ""}</button>`).join('')}
          <span class="sub rst" role="status"></span></div></div>
        ${it.kind !== 'plugin' ? `<div class="dsec"><div class="dl">What Claude reads</div>${text === null ? '<div class="vsk" aria-busy="true"><span class="sr">Loading</span><i></i><i></i><i></i><i></i><i></i><i></i></div>'
          : text.ok ? '<pre class="viewer" tabindex="0" aria-label="What Claude reads"></pre>' : `<div class="alert" role="alert">${esc(clean(text.out) || 'Could not read it')}</div>`}</div>` : ''}`;
      if (text?.ok) body.querySelector('.viewer').textContent = text.out;
      body.querySelectorAll('.vote').forEach((b) => b.addEventListener('click', () => rate(b)));
      // footer: the main action, then the rest as quiet buttons (Remove etc.)
      const main = mainHtml(it);
      const acts = [];
      const mm = main.match(/data-a="(\w+)"(?: data-(upd|on)="(\d)")?[^>]*>([^<]+)</);
      if (mm) acts.push({ a: mm[1], label: mm[4], primary: true, [mm[2] || 'x']: mm[3] });
      moreList(it).filter((x) => x.a !== 'view').forEach((x) => acts.push(x));
      foot.replaceChildren(...acts.map((x) => {
        const b = el(`<button type="button" class="btn ${x.primary ? '' : x.danger ? 'ghost dg' : 'ghost'}">${x.primary ? '' : x.icon ? icon(x.icon) : ''}${esc(x.label)}</button>`);
        b.addEventListener('click', () => act(id, x.a, b, x, drawer));
        return b;
      }));
      if (!acts.length) foot.append(Object.assign(el('<button type="button" class="btn ghost">Close</button>'), { onclick: () => mv.close() }));
      if (main.startsWith('<span')) foot.append(el(main));
    };
    const rate = async (btn) => {
      const vote = it.mine === btn.dataset.v ? 'clear' : btn.dataset.v;
      const restore = busy(btn);
      const r = await api.rpc('POST', 'rate', { ids: [id], vote }).catch(msgOf);
      restore();
      if (!r.ok) { dst.textContent = clean(r.out); return; }
      if (it.mine) it[it.mine] = Math.max(0, (it[it.mine] || 0) - 1);      // the vote moves here, no full reload
      it.mine = vote === 'clear' ? '' : vote;
      if (it.mine) it[it.mine] = (it[it.mine] || 0) + 1;
      const y = d.querySelector('.m-body').scrollTop;
      paint(); repaint(id);
      d.querySelector('.m-body').scrollTop = y;
      body.querySelector(`.vote[data-v="${btn.dataset.v}"]`)?.focus();
      body.querySelector('.rst').textContent = vote === 'clear' ? 'Vote taken back.' : 'Thanks, noted.';
    };
    drawer = { id, refresh: () => { if (d.open) { const y = d.querySelector('.m-body').scrollTop; paint(); d.querySelector('.m-body').scrollTop = y; } }, close: () => mv.close(), error: (t) => { dst.textContent = t; } };
    paint();
    d.querySelector('.m-body').scrollTop = 0;
    (foot.querySelector('.btn:not(.ghost)') || d.querySelector('.pm-x')).focus();
    dst.textContent = '';
    if (it.kind !== 'plugin') {
      api.rpc('POST', 'view', { id }).catch(msgOf).then((v) => { text = v; if (d.open) drawer?.refresh(); });
    }
  }

  async function act(id, a, btn, dd = {}, dr = null) {
    const it = items.find((x) => x.id === id) || {};
    const nm = human(it);
    if (a === 'view') { details(id); return; }
    // the forms that live in the card: leave the sheet and open them there
    if (dr && (a === 'setup' || a === 'edit' || (a === 'add' && it.token_mode === 'personal' && !it.added))) {
      dr.close();
      const c = cardOf(id);
      if (!c) return;
      const sec = c.closest('.sec');
      if (sec && !sec.classList.contains('open')) sec.querySelector('.sh').click();
      goTo(c, 'center');
      btn = c.querySelector('.fa .more');
      dr = null;
    }
    const card = cardOf(id);
    const fail = (t) => { if (dr) dr.error(clean(t)); else if (card) cardErr(card, t); else st.error(clean(t)); };
    card?.querySelector('.foot>.live')?.remove();
    if (a === 'setup') {
      if (!card) return;
      if (card.querySelector('.setup')) { card.querySelector('.setup input').focus(); return; }
      let mode = it.token_mode === 'none' || it.token_mode === 'personal' ? it.token_mode : 'shared';
      card.querySelector('.foot').insertAdjacentHTML('beforeend', `<div class="setup">${field('Address', `<input class="u" autocomplete="off" placeholder="http://host:8000/mcp" value="${esc(it.url || '')}">`)}
        ${tmHtml(`tm${seq}`, 'Token')}
        ${field('Token (shared by everyone)', '<input class="tk" type="password" autocomplete="new-password">', 'tkf')}
        <div class="form-actions"><button type="button" class="btn sm s">Save</button><button type="button" class="btn ghost sm cx">Cancel</button></div><div class="live err st" role="alert"></div></div>`);
      const box = card.querySelector('.setup');
      const tk = card.querySelector('.tk');
      const pick = (m) => { mode = m; setRadio(box, mode); box.querySelector('.tkf').hidden = mode !== 'shared'; };
      box.querySelectorAll('.tm button').forEach((x) => x.addEventListener('click', (e) => { e.stopPropagation(); pick(x.dataset.m); }));
      radioKeys(box.querySelector('.tm'), pick);
      pick(mode);
      const close = () => { box.remove(); (btn?.isConnected ? btn : card.querySelector('.fa button'))?.focus(); };
      const save = async () => {
        const sb = box.querySelector('.s');
        if (sb.disabled) return;
        const u = box.querySelector('.u');
        if (!u.value.trim()) { bad(u, 'Enter the server address.'); return; }
        const restore = busy(sb, 'Saving...');
        const r = await api.rpc('POST', 'setup-mcp', { name: id.split('/')[1], url: u.value.trim(), mode, token: mode === 'shared' ? tk.value.trim() : '' }).catch(msgOf);
        restore();
        if (!r.ok) { box.querySelector('.st').textContent = clean(r.out); return; }
        done(`Saved the address for ${nm}.`);
        reload(id);
      };
      box.querySelector('.s').addEventListener('click', (e) => { e.stopPropagation(); save(); });
      box.querySelector('.cx').addEventListener('click', (e) => { e.stopPropagation(); close(); });
      box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Enter' && e.target.matches('input')) save(); });
      box.querySelector('.u').focus();
      return;
    }
    if (a === 'add' && it.token_mode === 'personal' && !it.added) {
      if (!card) return;
      if (card.querySelector('.setup')) { card.querySelector('.setup input').focus(); return; }
      card.querySelector('.foot').insertAdjacentHTML('beforeend', `<div class="setup">${field('Your token <span class="opt">optional</span>', '<input class="ptk" type="password" autocomplete="new-password">', '', 'Only you use it. You can add it later in My connections.')}
        <div class="form-actions"><button type="button" class="btn sm pa">Add</button><button type="button" class="btn ghost sm cx">Cancel</button></div><div class="live err st" role="alert"></div></div>`);
      const box = card.querySelector('.setup');
      const close = () => { box.remove(); (btn?.isConnected ? btn : card.querySelector('.fa button'))?.focus(); };
      const add = async () => {
        const pb = box.querySelector('.pa');
        if (pb.disabled) return;
        const restore = busy(pb, 'Adding...');
        const r = await api.rpc('POST', 'add', { ids: [id], token: box.querySelector('.ptk').value.trim() }).catch(msgOf);
        restore();
        if (!r.ok) { box.querySelector('.st').textContent = clean(r.out); return; }
        done(`Added ${nm}. Start a new chat to use it.`);
        reload(id);
      };
      box.querySelector('.pa').addEventListener('click', (e) => { e.stopPropagation(); add(); });
      box.querySelector('.cx').addEventListener('click', (e) => { e.stopPropagation(); close(); });
      box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Enter' && e.target.matches('input')) add(); });
      box.querySelector('.ptk').focus();
      return;
    }
    if (a === 'edit') { const restore = busy(btn, 'Opening...'); await editForm(id, card); restore(); return; }
    // confirmations (inline, next to the button that asked; no native dialogs)
    let ask = null;
    if (a === 'remove' && it.kind === 'mcp' && it.token_mode === 'personal') ask = { title: `Remove ${nm}?`, text: 'Your copy and your token are deleted. You can add it again, but you will need to enter the token again.', confirmLabel: 'Remove', danger: true };
    else if (a === 'remove') ask = { title: `Remove ${nm}?`, text: 'It leaves your own Claude. You can add it again any time.', confirmLabel: 'Remove', danger: true };
    else if (a === 'add' && it.author && it.author !== me && !dd.upd) ask = { title: `Add ${nm}?`, text: `Shared by ${it.author}${it.risky ? `. It runs commands or uses tools without asking (${it.risky})` : ''}. It works with your permissions.`, confirmLabel: 'Add' };
    else if (a === 'unshare') ask = { title: `Unpublish ${nm}?`, text: 'It leaves the Marketplace. Your own copy stays, and people who added it keep theirs.', confirmLabel: 'Unpublish', danger: true };
    if (ask && !(await confirmInline(btn, ask)).ok) return;
    const [doing, did] = ACT_TEXT[a] || ACT_TEXT.toggle;
    const upd = a === 'add' && !!dd.upd;
    const on = String(dd.on) === '1';
    const restore = busy(btn, upd ? 'Updating...' : doing);
    const r = await api.rpc('POST', a, { ids: [id], on }).catch(msgOf);
    if (btn.isConnected) restore();
    if (!r.ok) { fail(r.out); return; }
    // show the new state now (Add -> Added); the reload below confirms it
    if (a === 'add') { if (!it.added && !upd) it.users = (it.users || 0) + 1; it.added = true; it.update = false; if (it.kind === 'plugin') it.enabled = true; }
    else if (a === 'remove') { it.added = false; it.users = Math.max(0, (it.users || 0) - 1); if (it.kind === 'plugin') it.enabled = false; }
    else if (a === 'toggle') it.enabled = on;
    repaint(id); dr?.refresh();
    done(a === 'toggle' ? `Turned ${on ? 'on' : 'off'} ${nm}. The next chat uses it.` : `${upd ? 'Updated' : did} ${nm}.${a === 'add' ? ' Start a new chat to use it.' : ''}`);
    if (!dr) cardOf(id)?.querySelector('.fa .more')?.focus({ preventScroll: true });
    await reload(dr ? null : id);
    if (a === 'unshare' && pubRows) loadPub();
  }

  // Create (header): a dialog, so the form does not push the list down
  function newForm() {
    const body = el(`<div class="mk"><style>${CSS}</style>
      <div class="sub" style="margin-bottom:var(--s3)">Added to your own Claude and shared in the Marketplace, where everyone can add it.</div>
      <div class="types" role="group" aria-label="What are you creating">${TYPES.map(([k, t, d]) => `<button type="button" data-t="${k}" aria-pressed="${k === 'skill'}">${tile({ kind: k })}<span class="tx"><b>${t}</b><span>${d}</span></span></button>`).join('')}</div>
      <div class="fields">
        ${field('Name <span class="req" aria-hidden="true">*</span>', '<input class="nn" autocomplete="off" spellcheck="false" placeholder="e.g. vm-patching" aria-required="true">', '', 'Lower-case letters, digits and dashes.')}
        ${field('Description', '<input class="nd" autocomplete="off" placeholder="What it does and when to use it">')}
        ${field('Trigger phrases <span class="opt">optional</span>', '<input class="nw" autocomplete="off" placeholder="e.g. patch the vms, vm patching">', 'wide f-skill')}
        ${field('Tools <span class="opt">optional</span>', '<input class="nt" autocomplete="off" placeholder="e.g. Read, Grep, Bash">', 'f-agent')}
        ${field('Model <span class="opt">optional</span>', '<input class="nm" autocomplete="off" placeholder="sonnet, opus or haiku">', 'f-agent', 'Default: same as yours.')}
        ${field('Address <span class="req" aria-hidden="true">*</span>', '<input class="nu" autocomplete="off" placeholder="http://host:8000/mcp">', 'wide f-mcp')}
        <div class="wide f-mcp">${tmHtml('ntm', 'Token')}</div>
        ${field('<span class="ntl">The token everyone uses</span>', '<input class="ntk" type="password" autocomplete="new-password">', 'wide f-mcp f-tok')}
        ${field('Instructions (Markdown)', '<textarea class="nb mono" rows="8" placeholder="Steps, commands, checks, what to report"></textarea>', 'wide f-body')}
      </div><div class="nst"></div></div>`);
    const s = statusLine(body.querySelector('.nst'));
    let nk = 'skill';
    let ntm = 'shared';
    const tokLabel = { shared: 'The token everyone uses', personal: 'Your own token (optional, only you use it)' };
    const tmVis = () => {
      setRadio(body.querySelector('.ntm'), ntm);
      body.querySelector('.f-tok').hidden = !(nk === 'mcp' && ntm !== 'none');
      body.querySelector('.ntl').textContent = tokLabel[ntm] || '';
    };
    const v = (c) => body.querySelector(c).value;
    const kindVis = () => {
      const show = { skill: ['f-skill', 'f-body'], agent: ['f-agent', 'f-body'], mcp: ['f-mcp'] }[nk];
      body.querySelectorAll('.f-skill,.f-agent,.f-mcp,.f-body').forEach((n) => { n.hidden = !show.some((c) => n.classList.contains(c)); });
      body.querySelectorAll('.types button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.t === nk)));
    };
    body.querySelectorAll('.types button').forEach((x) => x.addEventListener('click', () => { nk = x.dataset.t; kindVis(); tmVis(); }));
    body.querySelectorAll('.ntm button').forEach((x) => x.addEventListener('click', () => { ntm = x.dataset.m; tmVis(); }));
    radioKeys(body.querySelector('.ntm'), (m) => { ntm = m; tmVis(); });
    kindVis();
    tmVis();
    const create = async (close, nb) => {
      if (nb.disabled) return;
      const nm = v('.nn').trim();
      if (!NAME_RE.test(nm)) { bad(body.querySelector('.nn'), 'Use 2 to 41 lower-case letters, digits and dashes, e.g. vm-patching.'); return; }
      if (nk === 'mcp' && !v('.nu').trim()) { bad(body.querySelector('.nu'), 'Enter the server address.'); return; }
      const restore = busy(nb, 'Creating...');
      const r = await api.rpc('POST', 'new', { kind: nk, name: nm, description: v('.nd'), when: v('.nw'), tools: v('.nt'),
        model: v('.nm').trim(), url: v('.nu').trim(), token: ntm === 'none' ? '' : v('.ntk').trim(), token_mode: ntm, body: v('.nb') }).catch(msgOf);
      restore();
      if (!r.ok) { s.error(clean(r.out)); return; }
      close();
      done(`Created and shared ${nm}. Start a new chat to use it.`);
      reload(`${nk}/${nm}`);
    };
    const m = modal({ title: 'Create and share', body, actions: [{ label: 'Cancel', kind: 'ghost' }, { label: 'Create and share', onClick: create }] });
    const primary = m.el.querySelector('.m-foot .btn:not(.ghost)');
    body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); create(m.close, primary); } });
    body.querySelector('.nn').focus();
  }

  async function editForm(id, card) {
    const r = await api.rpc('POST', 'show', { id }).catch(msgOf);
    if (!r.ok) { if (card) cardErr(card, r.out); else st.error(clean(r.out)); return; }
    const mcp = id.startsWith('mcp/');
    const m = mcp ? JSON.parse(r.out) : null;
    const body = el(`<div class="mk"><style>${CSS}</style>
      <div class="sub" style="margin-bottom:var(--s3)">Saved to your own Claude and to the Marketplace. People who added it see an update.</div>
      <div class="fields">${mcp ? `
        ${field('Description', `<input class="ed" value="${esc(m.description)}">`, 'wide')}
        ${field('Address', `<input class="eu" autocomplete="off" value="${esc(m.url)}">`, 'wide')}
        <div class="wide">${tmHtml('etm', 'Token')}</div>
        ${field('Token', '<input class="et" type="password" autocomplete="new-password">', 'wide e-tok', m.has_token ? 'Leave blank to keep the current one.' : 'Optional.')}`
        : field('The file: a header (name, description) between the --- lines, then the instructions', '<textarea class="ex mono" rows="18" spellcheck="false"></textarea>', 'wide')}
      </div><div class="nst"></div></div>`);
    const s = statusLine(body.querySelector('.nst'));
    if (!mcp) body.querySelector('.ex').value = r.out;
    let etm = mcp ? m.token_mode : '';
    const etmVis = () => {
      if (!mcp) return;
      setRadio(body.querySelector('.etm'), etm);
      body.querySelector('.e-tok').hidden = etm === 'none';
    };
    body.querySelectorAll('.etm button').forEach((x) => x.addEventListener('click', () => { etm = x.dataset.m; etmVis(); }));
    if (mcp) radioKeys(body.querySelector('.etm'), (x) => { etm = x; etmVis(); });
    etmVis();
    const save = async (close, b) => {
      if (b.disabled) return;
      const restore = busy(b, 'Saving...');
      const v = (c) => body.querySelector(c).value;
      const payload = mcp ? { id, description: v('.ed'), url: v('.eu').trim(), token: etm === 'none' ? '' : v('.et').trim(), token_mode: etm } : { id, text: v('.ex') };
      const x = await api.rpc('POST', 'edit', payload).catch(msgOf);
      restore();
      if (!x.ok) { s.error(clean(x.out)); return; }
      close();
      done(`Saved ${id.split('/').pop()}. People who added it see an update.`);
      reload(id);
    };
    modal({ title: `Edit ${id.replace('skill/', '/').replace(/^(agent|mcp)\//, '')}`, body, actions: [{ label: 'Cancel', kind: 'ghost' }, { label: 'Save', onClick: save }] });
  }
  newBtn.addEventListener('click', newForm);

  // do not rebuild the list under an open setup form
  q.addEventListener('input', () => { if (!grid.querySelector('.setup')) render(); });
  q.addEventListener('keydown', (e) => { if (e.key === 'Escape' && q.value) { e.stopPropagation(); q.value = ''; render(); } });
  container.querySelectorAll('.filters [data-k]').forEach((b) => b.addEventListener('click', () => {
    kind = b.dataset.k;
    container.querySelectorAll('.filters [data-k]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
  }));
  container.querySelector('.sort').addEventListener('change', (e) => { sort = e.target.value; if (!grid.querySelector('.setup')) render(); });
  container.querySelector('.mine').addEventListener('click', (e) => {
    mineOnly = !mineOnly;
    e.currentTarget.setAttribute('aria-pressed', String(mineOnly));
    render();
  });
  updAll.addEventListener('click', async () => {
    const restore = busy(updAll, 'Updating...');
    const r = await api.rpc('POST', 'update', {}).catch(msgOf);
    restore();
    if (!r.ok) { st.error(clean(r.out)); return; }
    done('Updated everything that had a newer version. Start a new chat to use them.');
    reload();
  });

  // ---- My connections (paas-market connections / connect / disconnect; tokens go in the POST body only) ----
  const paneB = container.querySelector('.pane-b');
  const paneC = container.querySelector('.pane-c');
  const paneP = container.querySelector('.pane-p');
  const tabs = [...container.querySelectorAll('.subtabs [role=tab]')];
  let cxRows = null;
  paneC.innerHTML = `<div class="intro"><div class="sub">${esc(CX_NOTE)}</div><div class="row"><button type="button" class="btn ghost sm cx-ref">${icon('refresh')}Check again</button></div></div><div class="cx-body">${skeleton('table')}</div>`;
  const cxBody = paneC.querySelector('.cx-body');
  const cxRef = paneC.querySelector('.cx-ref');
  function showPane(p, focus) {
    tabs.forEach((t) => { const on = t.dataset.p === p; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    paneB.hidden = p !== 'b'; paneC.hidden = p !== 'c'; paneP.hidden = p !== 'p';
    newBtn.hidden = p !== 'b';
    updAll.hidden = p !== 'b' || !items.some((i) => i.update);
    st.say('');
    if (p === 'c' && !cxRows) loadCx(false);
    if (p === 'p' && !pubRows) loadPub();
  }
  tabs.forEach((t, n) => {
    t.addEventListener('click', () => showPane(t.dataset.p));
    t.addEventListener('keydown', (e) => {
      const to = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); showPane(tabs[(to + tabs.length) % tabs.length].dataset.p, true); }
    });
  });

  async function loadCx(fresh) {
    if (!cxRows) cxBody.innerHTML = skeleton('table');
    const restore = busy(cxRef, 'Checking...');
    const r = await api.rpc('POST', 'connections', { fresh }).catch(msgOf);
    restore();
    if (!r.ok) { cxBody.replaceChildren(errorBlock(r.out, () => loadCx(true))); return; }
    cxRows = r.rows || [];
    renderCx();
  }

  function renderCx() {
    if (!cxRows.length) {
      const box = el('<div class="panel-empty"></div>');
      box.append(emptyBlock('Add an MCP server in Browse, or turn on a team in the Brain tab. It shows up here with its status, and you can add your own token.', 'Browse MCP servers', () => {
        showPane('b', true); container.querySelector('.filters [data-k=mcp]').click();
      }, { icon: 'globe', title: 'No MCP servers yet' }));
      cxBody.replaceChildren(box);
      return;
    }
    const order = { needs_token: 0, sign_in: 1, unreachable: 2, ok: 3 };
    const rows = [...cxRows].sort((a, b) => (order[a.status] ?? 4) - (order[b.status] ?? 4) || a.name.localeCompare(b.name));
    const acts = (c) => {
      if (c.status === 'sign_in' && !c.token_set) return '<span class="sub">Sign in from a chat with <code>/mcp</code></span>';
      const b = [];
      const more = [];
      if (c.can_connect && c.token_set) more.push('connect');
      else if (c.can_connect && (c.needs_token || c.status === 'needs_token')) b.push('<button type="button" class="btn tonal sm" data-x="connect">Connect</button>');
      if (c.can_disconnect) more.push('disconnect');
      if (more.length) b.push(`<button type="button" class="btn ghost sm more" data-more="${more.join(' ')}" aria-haspopup="menu" aria-expanded="false" aria-label="More for ${esc(c.name)}">${MORE}</button>`);
      if (!b.length && c.status === 'needs_token') b.push(`<span class="sub">${c.scope === 'project' ? 'Added for one folder: change it there' : 'Ask the admin or the team brain owner'}</span>`);
      return b.join('');
    };
    cxBody.innerHTML = `<div class="table-wrap"><table class="cx rwd"><thead><tr><th scope="col">Name</th><th scope="col">From</th><th scope="col">Status</th><th scope="col">Address</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>${rows.map((c) => {
      const [cls, label] = CX_PILL[c.status] || ['warn', c.status];
      const tok = c.token_set ? 'your token is set' : c.needs_token ? 'needs a token' : '';
      return `<tr data-id="${esc(c.id)}"><td data-label="Name"><div class="nmc">${tile({ kind: 'mcp' })}<div><div class="nm">${esc(c.name)}</div><div class="sub">${esc(c.transport)}${tok ? ` · ${esc(tok)}` : ''}</div></div></div></td>
        <td data-label="From">${esc(c.from)}</td><td data-label="Status"><div><span class="pill ${cls}">${esc(label)}</span>${c.detail ? `<div class="sub">${esc(c.detail)}</div>` : ''}</div></td>
        <td data-label="Address"><div class="addr" title="${esc(c.address)}">${esc(c.address)}</div></td><td><div class="acts">${acts(c)}</div></td></tr>`;
    }).join('')}</tbody></table></div>`;
    cxBody.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => cxAct(b.closest('tr'), b.dataset.x, b)));
    const CXM = { connect: { label: 'Replace token', icon: 'key' }, disconnect: { label: 'Disconnect', icon: 'x', danger: true } };
    cxBody.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', () => {
      if (b.getAttribute('aria-expanded') === 'true') { document.querySelector('.mk-menu')?.__close?.(); return; }
      menu(b, b.dataset.more.split(' ').map((x) => ({ ...CXM[x], run: () => cxAct(b.closest('tr'), x, b) })), mkRoot);
    }));
  }

  async function cxAct(tr, x, btn) {
    const c = cxRows.find((r) => r.id === tr.dataset.id) || {};
    if (x === 'disconnect') {
      if (!(await confirmInline(btn, { title: `Disconnect ${c.name}?`, text: 'Your token is removed (only yours). You can connect again with a token.', confirmLabel: 'Disconnect', danger: true })).ok) return;
      const restore = busy(btn, 'Disconnecting...');
      const r = await api.rpc('POST', 'disconnect', { id: c.id }).catch(msgOf);
      restore();
      if (!r.ok) { st.error(clean(r.out)); return; }
      done(`Disconnected ${c.name}. Start a new chat for it to take effect.`);
      loadCx(true);
      return;
    }
    if (tr.nextElementSibling?.classList.contains('tk')) { tr.nextElementSibling.querySelector('input').focus(); return; }
    const row = el(`<table><tbody><tr class="tk"><td colspan="5"><div class="tkbox">${field(`Your token for ${esc(c.name)}`, '<input class="ctk" type="password" autocomplete="new-password" spellcheck="false">', '', esc(`Stored in ${c.stored || 'your own settings'}; used by you only.`))}
      <div class="acts"><button type="button" class="btn sm cs">Save</button><button type="button" class="btn ghost sm cc">Cancel</button></div></div><div class="live err st" role="alert"></div></td></tr></tbody></table>`).querySelector('tr');
    tr.after(row);
    const inp = row.querySelector('.ctk');
    const close = () => { row.remove(); btn.focus(); };
    const save = async () => {
      const sb = row.querySelector('.cs');
      if (sb.disabled) return;
      if (!inp.value.trim()) { bad(inp, 'Enter the token first.'); return; }
      const restore = busy(sb, 'Saving...');
      const r = await api.rpc('POST', 'connect', { id: c.id, token: inp.value }).catch(msgOf);
      restore();
      inp.value = '';
      if (!r.ok) { row.querySelector('.st').textContent = clean(r.out); inp.focus(); return; }
      done(`Connected ${c.name}. Start a new chat to use it.`);
      loadCx(true);
    };
    row.querySelector('.cs').addEventListener('click', save);
    row.querySelector('.cc').addEventListener('click', close);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); else if (e.key === 'Escape') close(); });
    inp.focus();
  }

  // ---- Publish: your own skills / agents into the Marketplace (paas-market mine / preview / share / unshare) ----
  let pubRows = null;
  paneP.innerHTML = `<div class="intro"><div class="sub">${esc(PUB_NOTE)}</div><div class="row"><button type="button" class="btn sm pub-new">${icon('plus')}New skill</button><button type="button" class="btn ghost sm pub-ref">${icon('refresh')}Refresh</button></div></div>
    <div class="pub-slot"></div><div class="pub-body">${skeleton('table')}</div><div class="pub-git"></div>`;
  const pubBody = paneP.querySelector('.pub-body');
  const pubSlot = paneP.querySelector('.pub-slot');
  const pubRef = paneP.querySelector('.pub-ref');
  const pubGit = paneP.querySelector('.pub-git');
  let gitSt = {};

  // the Marketplace in git: where it is, how people outside the VM add it (Claude Code and omp); root sets it up here
  async function loadGit() {
    const r = await api.rpc('GET', 'git').catch(msgOf);
    gitSt = r.ok ? r.git || {} : {};
    const isRoot = !!r.root;
    if (!gitSt.url && !isRoot) { pubGit.innerHTML = ''; return; }
    const mk = gitSt.name || 'paas';
    const wasOpen = pubGit.querySelector('details')?.open;
    pubGit.innerHTML = `<div class="sec-label">Outside this VM</div><div class="card gitc">${gitSt.url ? `<div class="card-head"><div><h3>Shared in git</h3><div class="sub">Branch ${esc(gitSt.branch || 'main')}${gitSt.synced ? ` · last synced ${esc(day(gitSt.synced))} ${esc(new Date(gitSt.synced).toLocaleTimeString([], { timeStyle: 'short' }))}` : ''}</div></div>
      <span class="pill ${gitSt.error ? 'bad' : 'ok'}">${gitSt.error ? 'Sync failed' : 'In sync'}</span></div>
      <div class="sub">Everything published here is also in <code>${esc(gitSt.url)}</code>, a standard plugin marketplace. People outside this VM add it like any other:</div>
      <div class="cmds"><div class="sub">Claude Code: <code>/plugin marketplace add ${esc(gitSt.url)}</code> then <code>/plugin install &lt;name&gt;@${esc(mk)}</code></div>
      <div class="sub">omp: <code>omp plugin marketplace add ${esc(gitSt.url)}</code> then <code>omp plugin install &lt;name&gt;@${esc(mk)}</code></div></div>
      ${gitSt.error ? callout('bad', `<b>The last sync failed.</b> ${esc(gitSt.error)}`) : ''}
      ${(gitSt.conflicts || []).length ? callout('warn', `<b>Not in git</b> (the name is taken there):<ul>${gitSt.conflicts.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`) : ''}`
      : '<h3>Keep the Marketplace in git</h3><div class="sub">Give an empty GitLab project (or an existing plugin marketplace). Everything published here is committed there as the person who published it, and people outside the VM can add it to Claude Code or omp.</div>'}
      ${isRoot ? `<details${gitSt.url && !wasOpen ? '' : ' open'}><summary>${gitSt.url ? 'Change the repository' : 'Set it up'}</summary><div class="fields">
        ${field('Repository URL', `<input class="gu" type="url" placeholder="https://gitlab.example/ai/marketplace.git" value="${esc(gitSt.url || '')}">`, 'wide')}
        ${field('Branch', `<input class="gb" value="${esc(gitSt.branch || 'main')}">`)}
        ${field('Token that may push <span class="opt">optional</span>', '<input class="gt" type="password" autocomplete="new-password" placeholder="Kept from before when blank">', '', 'Blank: the token stored for this GitLab host is used.')}
        </div><div class="form-actions"><button type="button" class="btn sm gs">Save and sync</button>${gitSt.url ? '<button type="button" class="btn ghost sm gn">Sync now</button>' : ''}</div><div class="gst"></div></details>` : ''}</div>`;
    const gs = pubGit.querySelector('.gst') ? statusLine(pubGit.querySelector('.gst')) : null;
    const go = async (btn, path, body) => {
      const restore = busy(btn, 'Syncing...');
      const x = await api.rpc('POST', path, body).catch(msgOf);
      restore();
      if (!x.ok) { gs.error(clean(x.out) || 'The sync failed.'); return; }
      done('Synced the Marketplace with git.');
      await loadGit(); loadPub();
    };
    pubGit.querySelector('.gs')?.addEventListener('click', (e) => {
      const u = pubGit.querySelector('.gu');
      if (!u.value.trim()) { bad(u, 'Enter the repository URL.'); return; }
      go(e.currentTarget, 'git-setup', { url: u.value.trim(), branch: pubGit.querySelector('.gb').value.trim(), token: pubGit.querySelector('.gt').value });
    });
    pubGit.querySelector('.gn')?.addEventListener('click', (e) => go(e.currentTarget, 'git-sync', {}));
  }

  async function loadPub() {
    const restore = busy(pubRef, 'Loading...');
    loadGit();
    const r = await api.rpc('GET', 'mine').catch(msgOf);
    restore();
    if (!r.ok) { pubBody.replaceChildren(errorBlock(r.out, loadPub)); return; }
    pubRows = r.rows || [];
    renderPub();
  }

  const pubState = (m) => (m.taken_by ? ['bad', `Name taken by ${m.taken_by}`] : m.published && m.changed ? ['warn', 'Changed since published']
    : m.published ? ['ok', 'Published'] : ['off', 'Not published']);

  function renderPub(focusId) {
    if (!pubRows.length) {
      const box = el('<div class="panel-empty"></div>');
      box.append(emptyBlock('Write one here, or ask Claude in a chat to write one for you. Skills live in ~/.claude/skills and agents in ~/.claude/agents; publish one and everyone on this VM can add it.', 'New skill', newSkill, { icon: 'box', title: 'Nothing of your own yet' }));
      box.querySelector('.btn').className = 'btn';                 // the one primary action of this view
      box.querySelector('.btn').prepend(el(icon('plus')));
      pubBody.replaceChildren(box);
      paneP.querySelector('.pub-new').hidden = true;
      return;
    }
    paneP.querySelector('.pub-new').hidden = false;
    const moreB = (m) => `<button type="button" class="btn ghost sm more" data-pm="1" aria-haspopup="menu" aria-expanded="false" aria-label="More for ${esc(m.name)}">${MORE}</button>`;
    const acts = (m) => {
      if (m.taken_by) return '<span class="sub">Rename yours to publish it</span>';
      if (!m.published) return '<button type="button" class="btn tonal sm" data-p="publish">Publish</button>';
      return `${m.changed ? '<button type="button" class="btn tonal sm" data-p="publish">Update</button>' : '<button type="button" class="btn ghost sm" data-p="publish">Details</button>'}${moreB(m)}`;
    };
    pubBody.innerHTML = `<div class="table-wrap"><table class="pub rwd"><thead><tr><th scope="col">Name</th><th scope="col">Status</th><th scope="col" class="n">Files</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>${pubRows.map((m) => {
      const [cls, label] = pubState(m);
      return `<tr data-id="${esc(m.id)}"><td><div class="nmc">${tile(m)}<div class="stack tight"><div class="row"><span class="nm">${esc(human(m))}</span><span class="slug">${esc(slug(m))}</span></div>
        <div class="sub d" title="${esc(m.description)}">${esc(m.description || 'No description')}</div>${m.summary ? `<div class="sub"><b>For:</b> ${esc(m.summary)}</div>` : ''}</div></div></td>
        <td data-label="Status"><div class="stack tight" style="align-items:flex-start"><span class="pill ${cls}">${esc(label)}</span>${m.published && m.updated ? `<div class="sub">${esc(day(m.updated))}</div>` : ''}${m.secrets ? '<div class="sub">Contains what looks like a secret</div>' : ''}${m.git === 'in git' && !m.changed ? '<div class="sub">In git</div>' : m.git ? '<div class="sub" title="Sent to the git marketplace within a minute">Going to git...</div>' : ''}</div></td>
        <td class="n" data-label="Files">${m.files} · ${fmtSize(m.total || 0)}</td><td><div class="acts">${acts(m)}</div></td></tr>`;
    }).join('')}</tbody></table></div>`;
    pubBody.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => pubAct(b.closest('tr').dataset.id, b.dataset.p, b)));
    pubBody.querySelectorAll('[data-pm]').forEach((b) => b.addEventListener('click', () => {
      if (b.getAttribute('aria-expanded') === 'true') { document.querySelector('.mk-menu')?.__close?.(); return; }
      menu(b, [{ label: 'Unpublish', icon: 'x', danger: true, run: () => pubAct(b.closest('tr').dataset.id, 'unpublish', b) }], mkRoot);
    }));
    if (focusId) pubBody.querySelector(`tr[data-id="${window.CSS.escape(focusId)}"] .acts button`)?.focus({ preventScroll: true });
  }

  async function pubAct(id, a, btn) {
    const m = pubRows.find((r) => r.id === id) || {};
    if (a === 'unpublish') {
      if (!(await confirmInline(btn, { title: `Unpublish ${m.name}?`, text: 'It leaves the Marketplace. Your own copy stays, and people who added it keep theirs.', confirmLabel: 'Unpublish', danger: true })).ok) return;
      const restore = busy(btn, 'Unpublishing...');
      const r = await api.rpc('POST', 'unshare', { ids: [id] }).catch(msgOf);
      restore();
      if (!r.ok) { st.error(clean(r.out)); return; }
      done(`Unpublished ${m.name}. Your own copy stays.`);
      pubSlot.innerHTML = '';
      await loadPub(); renderPub(id); load();
      return;
    }
    const restore = busy(btn, 'Checking...');
    const r = await api.rpc('POST', 'preview', { id }).catch(msgOf);
    restore();
    if (!r.ok) { st.error(clean(r.out)); return; }
    previewForm(r.preview, btn);
  }

  // what publishing takes, before it happens: files in / left out, warnings, secrets (blocked), what it's for, tags
  function previewForm(p, back, note = '') {
    const verb = p.published ? (p.changed ? 'Update' : 'Save') : 'Publish';
    const blocked = p.secrets.length || p.taken_by;
    const inc = p.files.filter((f) => f.included);
    const left = p.files.length - inc.length;
    pubSlot.innerHTML = `<section class="card pv" aria-labelledby="mkpv-t"><div class="card-head"><div><h3 id="mkpv-t">${verb} ${p.kind === 'skill' ? '/' : ''}${esc(p.name)}</h3>
      <div class="sub">${esc(p.description || 'No description in its header.')}</div></div><span class="tag">${icon(KIND_ICON[p.kind])}${KIND[p.kind]}</span></div>
      ${note ? callout('ok', esc(note)) : ''}
      ${p.taken_by ? callout('bad', `<b>The name is taken.</b> ${esc(p.taken_by)} already has a ${esc(KIND[p.kind].toLowerCase())} called ${esc(p.name)} in the Marketplace. Rename yours (folder or file, and name: in its header) to publish it.`) : ''}
      ${p.secrets.length ? callout('bad', `<b>Publishing is blocked: this looks like it contains a secret.</b> Everyone on the VM could read it. Take it out (use a placeholder such as &lt;your-token&gt;, or read it from an environment variable), then check again.
        <ul>${p.secrets.slice(0, 20).map((x) => `<li>${esc(x.file)}, line ${x.line}: ${esc(x.what)}</li>`).join('')}</ul>`) : ''}
      ${p.warnings.length ? callout('warn', `<b>Check before publishing</b><ul>${p.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>`) : ''}
      <div class="fields" style="margin-top:var(--s4)">
        ${field('What it is for <span class="opt">optional</span>', `<input class="ps" maxlength="200" autocomplete="off" placeholder="One line, e.g. Morning health check of the VMs" value="${esc(p.summary)}">`, '', 'Shown on its card in Browse.')}
        ${field('Tags <span class="opt">optional</span>', `<input class="pt" autocomplete="off" placeholder="ops, vm, reports" value="${esc((p.tags || []).join(', '))}">`, '', 'Comma-separated, up to 8. People find it by them.')}
      </div>
      <details${left || blocked ? ' open' : ''}><summary class="sub"><b>Files</b>: ${inc.length} included${left ? `, ${left} left out` : ''} · ${fmtSize(p.total)} of ${fmtSize(p.limit)}</summary>
      <div class="table-wrap files"><table><thead><tr><th scope="col">File</th><th scope="col" class="n">Size</th><th scope="col">In it</th></tr></thead><tbody>${p.files.map((f) => `<tr class="${f.included ? '' : 'left'}"><td class="p">${esc(f.path)}</td><td class="n">${fmtSize(f.size)}</td><td>${f.included ? 'Included' : `Left out: ${esc(f.why)}`}</td></tr>`).join('')}</tbody></table></div></details>
      <div class="form-actions"><button type="button" class="btn pp"${blocked ? ' disabled' : ''}>${verb}</button><button type="button" class="btn ghost pc">${note ? 'Keep it to myself' : 'Cancel'}</button></div><div class="pst"></div></section>`;
    const s = statusLine(pubSlot.querySelector('.pst'));
    if (blocked) s.say(`${verb} is turned off until the problem above is fixed.`);
    const close = () => { pubSlot.innerHTML = ''; pubSlot.onkeydown = null; if (back?.isConnected) back.focus(); };
    pubSlot.querySelector('.pc').addEventListener('click', close);
    pubSlot.onkeydown = (e) => { if (e.key === 'Escape') close(); };
    const go = async () => {
      const b = pubSlot.querySelector('.pp');
      if (b.disabled) return;
      const restore = busy(b, `${verb === 'Publish' ? 'Publishing' : 'Saving'}...`);
      s.say(verb === 'Publish' ? 'Publishing: checking the files and copying them to the Marketplace...' : 'Saving your changes to the Marketplace...');
      const r = await api.rpc('POST', 'share', { id: p.id, summary: pubSlot.querySelector('.ps').value, tags: pubSlot.querySelector('.pt').value }).catch(msgOf);
      restore();
      if (!r.ok) { s.error(clean(r.out)); return; }
      pubSlot.innerHTML = ''; pubSlot.onkeydown = null;
      const msg = verb === 'Publish' ? `Published ${p.name}. Everyone can add it from Browse.` : `Updated ${p.name} in the Marketplace.`;
      done(msg);
      await loadPub(); renderPub(p.id); load();
    };
    pubSlot.querySelector('.pp').addEventListener('click', go);
    pubSlot.querySelectorAll('input').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } }));
    goTo(pubSlot, 'start');
    (blocked ? pubSlot.querySelector('.pc') : pubSlot.querySelector('.ps')).focus({ preventScroll: true });
  }

  // New skill: created in your own Claude only, then the preview offers to publish it
  function newSkill() {
    pubSlot.innerHTML = `<section class="card nfc" aria-labelledby="mkns-t"><h3 id="mkns-t">New skill</h3><div class="sub">Created in your own Claude only. Publishing it is the next step, and optional.</div>
      <div class="fields" style="margin-top:var(--s3)">
        ${field('Name <span class="req" aria-hidden="true">*</span>', '<input class="sn" autocomplete="off" spellcheck="false" placeholder="e.g. vm-patching" aria-required="true">', '', 'Lower-case letters, digits and dashes. You run it as /name.')}
        ${field('Description', '<input class="sd" autocomplete="off" placeholder="What it does and when to use it">', '', 'Claude reads this to know when to use it.')}
        ${field('Instructions (Markdown)', '<textarea class="sb mono" rows="8" placeholder="Steps, commands, checks, what to report"></textarea>', 'wide')}
      </div>
      <div class="form-actions"><button type="button" class="btn sc">Create</button><button type="button" class="btn ghost sx">Cancel</button></div><div class="sst"></div></section>`;
    const s = statusLine(pubSlot.querySelector('.sst'));
    const v = (c) => pubSlot.querySelector(c).value;
    const close = () => { pubSlot.innerHTML = ''; pubSlot.onkeydown = null; paneP.querySelector('.pub-new').focus(); };
    pubSlot.querySelector('.sx').addEventListener('click', close);
    const create = async () => {
      const b = pubSlot.querySelector('.sc');
      if (b.disabled) return;
      const name = v('.sn').trim();
      if (!NAME_RE.test(name)) { bad(pubSlot.querySelector('.sn'), 'Use 2 to 41 lower-case letters, digits and dashes, e.g. vm-patching.'); return; }
      const restore = busy(b, 'Creating...');
      const r = await api.rpc('POST', 'new', { kind: 'skill', local: true, name, description: v('.sd'), body: v('.sb') }).catch(msgOf);
      restore();
      if (!r.ok) { s.error(clean(r.out)); return; }
      await loadPub();
      const p = await api.rpc('POST', 'preview', { id: `skill/${name}` }).catch(msgOf);
      if (!p.ok) { close(); done(`Created /${name}. Start a new chat to use it.`); return; }
      previewForm(p.preview, paneP.querySelector('.pub-new'), `Created /${name} in your own Claude. Publish it so others can add it, or keep it to yourself.`);
    };
    pubSlot.querySelector('.sc').addEventListener('click', create);
    pubSlot.onkeydown = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); create(); }
    };
    goTo(pubSlot, 'start');
    pubSlot.querySelector('.sn').focus({ preventScroll: true });
  }
  paneP.querySelector('.pub-new').addEventListener('click', newSkill);
  pubRef.addEventListener('click', loadPub);
  cxRef.addEventListener('click', () => loadCx(true));
  skelSoon();
  load();
}

export function unmount(container) { container.innerHTML = ''; }
