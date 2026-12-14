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

// Schedule tab: jobs that run a prompt or skill at set times or on a webhook, their next run and run history (data: server.js).
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEK = [1, 2, 3, 4, 5, 6, 0];   // the day picker starts on Monday
const WHY = { scheduled: 'On schedule', 'run now': 'Run by you', webhook: 'Webhook' };
// webhook triggers (docs/TRIGGERS.md): the kinds the gate tells apart, as the form offers them
const EVENTS = [['push', 'Push'], ['merge_request', 'Merge request'], ['issue', 'Issue'], ['note', 'Comment'], ['pipeline', 'Pipeline'], ['alert', 'Monitoring alert (any JSON)']];
const evName = (k) => (EVENTS.find((e) => e[0] === k) || [k, k])[1];
const REPEATS = [['daily', 'Every day'], ['weekdays', 'Weekdays'], ['weekly', 'Weekly']];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const FOLDER_RE = /^(~|\/)[\w./ -]*$/;
// the same words the server answers with (server.js clean()), so a message reads the same wherever it comes from
const MSG = { name: 'Give the schedule a name.', prompt: 'Write what Claude should do: a question, or a skill such as /morning-check.',
  events: 'Pick at least one event that starts this job.', time: 'Pick a time, for example 07:00.', folder: 'Folder must start with ~ or /, for example ~/chats.' };
// icons only this tab uses (Lucide shapes, same stroke as the shared set)
const OWN_ICONS = {
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  sunrise: '<path d="M12 2v6M4.9 10.9l1.4 1.4M2 18h2M20 18h2M17.7 12.3l1.4-1.4M22 22H2M16 18a4 4 0 0 0-8 0M8 6l4-4 4 4"/>',
  chart: '<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/>',
  pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  merge: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7M6 9v12"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  flag: '<path d="M4 22V4a1 1 0 0 1 1-1h12l-2 5 2 5H5"/>',
  chevdown: '<path d="m6 9 6 6 6-6"/>',
};
const ico = (name) => (OWN_ICONS[name] ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${OWN_ICONS[name]}</svg>` : icon(name));
// first-use templates: each fills the form; nothing is saved until the person presses Create
const EXAMPLES = [
  { name: 'Morning summary', icon: 'sunrise', prompt: 'Summarize what changed overnight and what needs my attention today.', repeat: 'weekdays', time: '07:00' },
  { name: 'Weekly report', icon: 'chart', prompt: 'Make the weekly report as an Excel file.', repeat: 'weekly', day: 1, time: '07:00' },
  { name: 'Daily health check', icon: 'pulse', prompt: 'Check disk space, failed services and recent errors on this machine. List only what needs action.', repeat: 'daily', time: '08:30' },
  { name: 'Friday wrap-up', icon: 'flag', prompt: 'Write a short summary of this week’s work from my recent conversations, and list the open items for next week.', repeat: 'weekly', day: 5, time: '16:00' },
  { name: 'Review new merge requests', icon: 'merge', prompt: 'Review this merge request: list risky changes and missing tests.', trigger: 'webhook', hook: { events: ['merge_request'] } },
  { name: 'Explain failed pipelines', icon: 'alert', prompt: 'Look at this failed pipeline, find the failing job and explain the likely cause and a fix.', trigger: 'webhook', hook: { events: ['pipeline'], status: 'failed' } },
];
function copyText(text, btn) {
  const ok = () => { if (btn) { const h = btn.innerHTML; btn.textContent = 'Copied'; setTimeout(() => { btn.innerHTML = h; }, 1500); } toast('Copied', 'ok', 1800); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(ok, () => fallback());
  else fallback();
  function fallback() {
    const i = btn?.parentElement?.querySelector('input');
    if (i) { i.focus(); i.select(); try { document.execCommand('copy'); ok(); } catch { /* the text stays selected */ } }
    else toast('Could not copy: your browser blocked it', 'bad');
  }
}
const dur = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`);
// a run's conversation in the main Chat: the app's own route /session/<id> (it finds the project from the id);
// a full page load with the Chat tab chosen, as a tab cannot reach the app's router
function openChat(session) {
  try { localStorage.setItem('activeTab', 'chat'); } catch { /* storage blocked: the app opens its last tab */ }
  const base = (window.__ROUTER_BASENAME__ || window.location.pathname.replace(/\/session\/[^/]*\/?$/, '')).replace(/\/+$/, '');
  window.location.assign(`${base}/session/${encodeURIComponent(session)}`);
}
const whenText = (j) => (j.trigger === 'webhook'
  ? `On ${(j.hook?.events || []).map((e) => evName(e).toLowerCase()).join(', ') || 'no events'}${j.hook?.project ? ` in ${j.hook.project}` : ''}${j.hook?.branch ? `, branch ${j.hook.branch}` : ''}${j.hook?.label ? `, when label ${j.hook.label} is added` : ''}${j.hook?.status ? `, status ${j.hook.status}` : ''}`
  : j.repeat === 'weekly' ? `Every ${DAYS[j.day]} at ${j.time}` : j.repeat === 'weekdays' ? `Weekdays at ${j.time}` : `Every day at ${j.time}`);

// short relative time: "in 5h", "in 20 min", "Mon 07:00" (future); "just now", "2h ago", "Yesterday", "Dec 3" (past)
function rel(iso, tz) {
  if (!iso) return '';
  const t = new Date(iso).getTime(); const s = Math.round((t - Date.now()) / 1000);
  const o = tz ? { timeZone: tz } : {};
  if (s > 0) {
    if (s < 60) return 'in under a minute';
    if (s < 3600) return `in ${Math.round(s / 60)} min`;
    if (s < 86400) return `in ${Math.round(s / 3600)}h`;
    if (s < 6 * 86400) return new Date(t).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', ...o });
    return new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', ...o });
  }
  const a = -s;
  if (a < 60) return 'just now';
  if (a < 3600) return `${Math.round(a / 60)} min ago`;
  if (a < 86400) return `${Math.round(a / 3600)}h ago`;
  if (a < 2 * 86400) return 'Yesterday';
  if (a < 6 * 86400) return new Date(t).toLocaleDateString([], { weekday: 'long', ...o });
  return new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', ...o });
}
// the next n wall-clock runs of a time job in the schedule's time zone, worked out here so the form can show them live
function nextRuns(repeat, day, time, tz, n = 3) {
  let p;
  try {
    p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz || undefined, year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
  } catch { return []; }
  const now = `${String(p.hour).padStart(2, '0').replace(/^24/, '00')}:${p.minute}`;
  const out = [];
  for (let d = 0; d < 29 && out.length < n; d++) {
    const dt = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + d));
    const wd = dt.getUTCDay();
    if (repeat === 'weekdays' && (wd === 0 || wd === 6)) continue;
    if (repeat === 'weekly' && wd !== Number(day)) continue;
    if (d === 0 && time <= now) continue;
    const date = d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : dt.toLocaleDateString([], { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
    out.push({ date, time, full: `${dt.toLocaleDateString([], { timeZone: 'UTC', dateStyle: 'full' })} ${time}` });
  }
  return out;
}
const tzShort = (tz) => (tz ? tz.split('/').pop().replace(/_/g, ' ') : '');

const TAB_CSS = `
.ps [hidden]{display:none!important}
.ps .live.err{color:var(--c-bad)}
.ps .btn.danger{color:var(--c-bad);border-color:var(--c-bad)}.ps .btn.danger.solid{background:var(--c-bad);color:hsl(var(--background))}
.ps .ex-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:var(--s4);margin-top:var(--s2)}
.ps .ex{display:flex;flex-direction:column;gap:var(--s2);border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:var(--r-lg);padding:var(--s4);box-shadow:var(--e1);transition:border-color .12s,box-shadow .12s;min-width:0}
@media (hover:hover) and (pointer:fine){.ps .ex:hover{border-color:var(--border-strong);box-shadow:var(--e2)}}
.ps .ex .top{display:flex;gap:var(--s3);align-items:center;min-width:0}
.ps .tile32{flex:none;width:32px;height:32px;border-radius:var(--r-md);background:hsl(var(--accent));color:var(--tx2);display:grid;place-items:center}
.ps .ex h3{font-size:15px;line-height:20px;text-wrap:balance}
.ps .ex .when{display:flex;gap:6px;align-items:center;font-size:12px;line-height:16px;color:hsl(var(--muted-foreground))}
.ps .ex .when .ico{width:14px;height:14px}
.ps .ex p{margin:0;font-size:13px;line-height:19px;color:var(--tx2);text-wrap:pretty}
.ps .ex .foot{margin-top:auto;padding-top:var(--s2);display:flex;justify-content:flex-end}
.ps .first{display:flex;gap:var(--s4);align-items:flex-start;padding:var(--s2) 0 var(--s6)}
.ps .first .ei{width:40px;height:40px;border-radius:12px;background:hsl(var(--card));border:1px solid hsl(var(--border));box-shadow:var(--e1);color:var(--tx2);display:grid;place-items:center;flex:none}
.ps .first .ei svg{width:20px;height:20px}
.ps .first .et{font-size:15px;line-height:20px;font-weight:600;margin:2px 0 4px}
.ps .first p{margin:0;max-width:60ch;color:var(--tx2);font-size:13px;line-height:19px}
/* schedule rows */
.ps .jobs{border:1px solid hsl(var(--border));border-radius:var(--r-lg);background:hsl(var(--card));box-shadow:var(--e1)}
.ps .jobs-head{display:grid;grid-template-columns:32px minmax(0,1fr) 128px 168px 36px 32px;gap:var(--s4);align-items:center;padding:0 var(--s4);height:32px;border-bottom:1px solid var(--border-strong);font:600 12px/16px var(--font);color:hsl(var(--muted-foreground))}
.ps .job{border-bottom:1px solid hsl(var(--border))}.ps .job:last-child{border-bottom:0}
.ps .job:first-of-type .jrow{border-top-left-radius:var(--r-lg);border-top-right-radius:var(--r-lg)}
.ps .job:last-child .jrow:not([data-open=true]){border-bottom-left-radius:var(--r-lg);border-bottom-right-radius:var(--r-lg)}
.ps .jrow{position:relative;display:grid;grid-template-columns:32px minmax(0,1fr) 128px 168px 36px 32px;grid-template-areas:"ic main next last sw more";gap:var(--s2) var(--s4);align-items:center;padding:var(--s3) var(--s4);min-height:64px;transition:background-color .12s}
@media (hover:hover) and (pointer:fine){.ps .jrow:hover{background:color-mix(in srgb,hsl(var(--accent)) 55%,transparent)}}
.ps .jrow[data-open=true]{background:color-mix(in srgb,hsl(var(--accent)) 40%,transparent)}
.ps .jrow .tile32{grid-area:ic}
.ps .jrow.off .tile32,.ps .jrow.off .jt,.ps .jrow.off .js{opacity:.62}
.ps .jmain{grid-area:main;display:flex;flex-direction:column;gap:2px;min-width:0;text-align:left;background:none;border:0;padding:2px 0;margin:0;color:inherit;font:inherit;cursor:pointer;border-radius:var(--r-sm)}
.ps .jmain:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:4px}
.ps .jt{display:flex;gap:var(--s2);align-items:center;font-size:14px;line-height:20px;font-weight:600;min-width:0}
.ps .jt>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ps .jt .chev{flex:none;width:14px;height:14px;color:hsl(var(--muted-foreground));transition:transform .16s var(--ease)}
.ps .jrow[data-open=true] .jt .chev{transform:rotate(180deg)}
.ps .js{font-size:13px;line-height:18px;color:var(--tx2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ps .jp{font-size:12px;line-height:16px;color:hsl(var(--muted-foreground));overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ps .jnext{grid-area:next}.ps .jlast{grid-area:last}
.ps .jnext,.ps .jlast{display:flex;flex-direction:column;gap:2px;font-size:13px;line-height:18px;min-width:0;font-variant-numeric:tabular-nums}
.ps .jnext .k,.ps .jlast .k{display:none}
.ps .jnext .v,.ps .jlast .v{display:flex;gap:6px;align-items:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ps .quiet{color:hsl(var(--muted-foreground))}
.ps .dot{flex:none;width:7px;height:7px;border-radius:50%;background:currentColor}
.ps .st-ok{color:var(--c-ok)}.ps .st-bad{color:var(--c-bad)}.ps .st-info{color:var(--c-info)}.ps .st-off{color:hsl(var(--muted-foreground))}
.ps .st-bad .dot{border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%);width:9px;height:8px}
.ps .st-off .dot{background:none;border:1.5px solid currentColor}
.ps .st-info .dot{animation:ps-pulse 1.2s ease-in-out infinite}
@keyframes ps-pulse{50%{opacity:.35}}
.ps .jlast .lbl{color:hsl(var(--foreground))}.ps .jlast .st-bad+.lbl,.ps .jlast .lbl.bad{color:var(--c-bad);font-weight:500}
.ps .jrow .switch{grid-area:sw;justify-self:center}
.ps .jrow .more{grid-area:more}
.ps .icon-btn[aria-expanded=true]{background:hsl(var(--accent));color:hsl(var(--foreground))}
.ps .icon-btn .ico{width:16px;height:16px}
/* overflow menu */
.ps .pmenu{position:absolute;right:var(--s4);top:calc(100% - 8px);z-index:20;min-width:208px;padding:4px;border:1px solid hsl(var(--border));border-radius:var(--r);background:hsl(var(--popover));box-shadow:var(--e2);transform-origin:top right;animation:ps-menu .16s cubic-bezier(.23,1,.32,1)}
.ps .pmenu.up{top:auto;bottom:calc(100% - 8px);transform-origin:bottom right}
.ps .pmenu button{display:flex;gap:10px;align-items:center;width:100%;min-height:32px;padding:0 10px;border:0;border-radius:var(--r-sm);background:none;color:hsl(var(--foreground));font:400 13.5px/1.3 var(--font);text-align:left;cursor:pointer}
.ps .pmenu button .ico{width:16px;height:16px;color:var(--tx2)}
.ps .pmenu button:hover:not(:disabled),.ps .pmenu button:focus-visible{background:hsl(var(--accent));outline:none}
.ps .pmenu button:disabled{color:hsl(var(--muted-foreground));cursor:not-allowed}
.ps .pmenu button.bad,.ps .pmenu button.bad .ico{color:var(--c-bad)}
.ps .pmenu hr{border:0;height:1px;background:hsl(var(--border));margin:4px -4px}
@keyframes ps-menu{from{opacity:0;transform:scale(.97) translateY(-4px)}to{opacity:1;transform:none}}
/* details under a row */
.ps .jdet{padding:var(--s2) var(--s4) var(--s5) calc(var(--s4) + 32px + var(--s4));display:flex;flex-direction:column;gap:var(--s4);animation:ps-in .16s cubic-bezier(.23,1,.32,1)}
@keyframes ps-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.ps .jdet .callout{margin:0}
.ps .prompt{margin:0;font-size:14px;line-height:21px;white-space:pre-wrap;overflow-wrap:anywhere;max-width:var(--measure);color:hsl(var(--foreground))}
.ps .facts{display:flex;gap:var(--s2) var(--s8);flex-wrap:wrap;font-size:13px;line-height:18px}
.ps .facts>div{display:flex;flex-direction:column;gap:2px;min-width:0}
.ps .facts .k{font-size:12px;font-weight:600;color:hsl(var(--muted-foreground))}
.ps .facts code{font-size:12.5px;background:hsl(var(--accent))}
.ps .dlabel{font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));margin:0 0 6px}
.ps .hook{display:flex;flex-direction:column;gap:var(--s2)}
.ps .hook .field{margin:0}
.ps .hook .row input{flex:1 1 280px;width:auto;min-width:0;font:12.5px/1.5 var(--mono)}
.ps .hook .callout{margin-top:0}
.ps .runs .table-wrap{border:1px solid hsl(var(--border));border-radius:var(--r);max-height:340px}
.ps .runs td,.ps .runs th{padding:8px 12px}
.ps .runs td .row{gap:0;flex-wrap:nowrap;justify-content:flex-end}
.ps .rep pre{white-space:pre-wrap;word-break:break-word;font:13px/1.6 var(--mono);margin:8px 0 0}
/* the form */
.ps form{max-width:760px}
.ps .card.form{margin-top:0;padding:var(--s5) var(--s6)}
.ps .card.form>.card-head:first-child{margin-bottom:var(--s4)}
.ps .field .error,.ps fieldset .error{color:var(--c-bad)}.ps .field.invalid input,.ps .field.invalid textarea{border-color:var(--c-bad)}
.ps fieldset{border:0;padding:0;margin:0 0 var(--s4);min-width:0}
.ps legend,.ps .flabel{font-weight:500;font-size:13px;padding:0;margin-bottom:6px;display:block}
.ps .seg button{display:inline-flex;align-items:center;gap:var(--s2)}
.ps .seg button[aria-checked=true]{background:hsl(var(--card));color:hsl(var(--foreground));font-weight:600;box-shadow:var(--e1),inset 0 0 0 1px hsl(var(--border))}
.ps .seg.days button{min-width:44px;padding:0 10px;justify-content:center}
.ps .when-grid{display:flex;gap:var(--s4);flex-wrap:wrap;align-items:flex-end;margin-bottom:var(--s3)}
.ps .when-grid .field{margin:0}
.ps .when-grid input[type=time]{width:132px;font-variant-numeric:tabular-nums}
.ps .preview{border:1px solid hsl(var(--border));background:hsl(var(--background));border-radius:var(--r);padding:var(--s3) var(--s4);margin:0 0 var(--s4);display:flex;flex-direction:column;gap:var(--s2)}
.ps .preview .sentence{display:flex;gap:var(--s2);align-items:center;font-size:14px;font-weight:500}
.ps .preview .sentence .ico{color:hsl(var(--primary))}
.ps .preview ol{list-style:none;margin:0;padding:0;display:flex;gap:var(--s2);flex-wrap:wrap}
.ps .preview li{display:inline-flex;gap:6px;align-items:center;min-height:26px;padding:0 10px;border-radius:var(--r-full);background:hsl(var(--card));border:1px solid hsl(var(--border));font-size:12.5px;font-variant-numeric:tabular-nums;color:var(--tx2)}
.ps .preview li b{font-weight:600;color:hsl(var(--foreground))}
.ps .preview .k{font-size:12px;color:hsl(var(--muted-foreground))}
.ps .checks{display:flex;gap:var(--s2);flex-wrap:wrap}
.ps .checks label{display:inline-flex;gap:var(--s2);align-items:center;min-height:32px;padding:0 var(--s3);border:1px solid hsl(var(--border));border-radius:var(--r-full);font-size:var(--fs-sm);cursor:pointer;transition:background-color .12s,border-color .12s}
.ps .checks label:has(input:checked){border-color:transparent;background:var(--tonal);color:var(--tonal-fg);font-weight:500}
.ps .checks input{margin:0;accent-color:hsl(var(--primary))}
.ps fieldset.invalid .checks label{border-color:var(--c-bad)}
.ps fieldset .error,.ps fieldset .hint{font-size:var(--fs-xs);margin-top:var(--s1)}
.ps fieldset .hint{color:hsl(var(--muted-foreground))}
.ps .field textarea{font:14px/1.55 var(--font);min-height:104px}
.ps .form .callout{margin:0 0 var(--s4)}
.ps .opt-label{font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));margin:var(--s2) 0 var(--s2)}
/* loading */
.ps .jsk{border:1px solid hsl(var(--border));border-radius:var(--r-lg);background:hsl(var(--card));gap:0;margin-top:0}
.ps .jsk>div{display:flex;gap:var(--s4);align-items:center;padding:var(--s3) var(--s4);height:64px;border-bottom:1px solid hsl(var(--border))}.ps .jsk>div:last-child{border-bottom:0}
.ps .jsk .a{width:32px;height:32px;flex:none}.ps .jsk .b{height:12px;width:32%}.ps .jsk .c{height:10px;width:52%;margin-top:8px}
@media (max-width:760px){
.ps .jobs-head{display:none}
.ps .jrow{grid-template-columns:32px minmax(0,1fr) auto auto;grid-template-areas:"ic main sw more" ". meta meta meta";row-gap:6px}
.ps .jnext,.ps .jlast{flex-direction:row;gap:6px;font-size:12px}
.ps .jnext .k,.ps .jlast .k{display:inline;color:hsl(var(--muted-foreground))}
.ps .jrow .jnext{grid-area:meta;justify-self:start}.ps .jrow .jlast{grid-area:meta;justify-self:end}
.ps .jdet{padding:0 var(--s4) var(--s4)}
.ps .card.form{padding:var(--s4)}
.ps .seg.days button{min-width:38px;padding:0 6px}
.ps .runs td .row{justify-content:flex-end}}
@media (pointer:coarse){.ps .checks label{min-height:44px}.ps .icon-btn{width:44px;height:44px}.ps .pmenu button{min-height:44px}.ps .jrow{grid-template-columns:32px minmax(0,1fr) 128px 168px 36px 44px}}
@media (pointer:coarse) and (max-width:760px){.ps .jrow{grid-template-columns:32px minmax(0,1fr) auto auto}}
@media (prefers-reduced-motion:reduce){.ps .pmenu,.ps .jdet{animation:none}.ps .st-info .dot{animation:none}.ps .jt .chev{transition:none}}`;

export function mount(container, api) {
  let jobs = [];
  let tz = '';
  let info = {};          // clock ('system' | 'ui'), model, budget
  let open = null;        // job id whose details (prompt, webhook, run history) are shown
  let user = '';
  let editing = false;    // the form is showing
  let loaded = false;
  let closeMenu = null;   // closes the open "…" menu
  const revealed = {};    // job id -> a webhook token just made: shown until the tab is left (only its hash is stored)
  const hookUrl = (j) => `${location.origin}/paas-gate/hook/${encodeURIComponent(user)}/${encodeURIComponent(j.id)}`;
  const fmt = (iso) => (iso ? new Date(iso).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...(tz ? { timeZone: tz } : {}) }) : '—');
  container.innerHTML = `<style>${PAAS_CSS}${TAB_CSS}</style><div class="paas ps">
    ${header('Schedule', 'Run a question or a skill at set times, or when GitLab or a monitoring alert calls a webhook. Results are saved in Reports.', '<span class="slot"></span>')}
    <div data-st></div><div class="body"></div></div>`;
  const root = container.querySelector('.paas');
  const body = root.querySelector('.body');
  const st = statusLine(root.querySelector('[data-st]'));
  const newBtn = el(`<button type="button" class="btn">${icon('plus')}New schedule</button>`);
  root.querySelector('.head .actions').replaceChildren(newBtn);
  newBtn.addEventListener('click', () => form({}));
  // nothing for the first 200 ms, then rows shaped like the list
  setTimeout(() => { if (!loaded && !editing) body.innerHTML = `<div class="skel jsk" role="status" aria-busy="true"><span class="sr">Loading schedules</span>${'<div><i class="a"></i><span class="grow"><i class="b"></i><i class="c"></i></span></div>'.repeat(3)}</div>`; }, 200);

  async function load() {
    try { const r = await api.rpc('GET', 'jobs'); jobs = r.jobs; tz = r.tz || ''; info = r; user = r.user || ''; } catch (e) {
      loaded = true;
      if (editing) return;
      body.replaceChildren(errorBlock(e.message || e, load)); return;
    }
    loaded = true;
    if (!editing) list();
  }

  function examples() {
    const box = el(`<div><div class="sec-label" style="margin-top:0">Templates</div><div class="ex-grid">${EXAMPLES.map((x, i) => `<div class="ex">
      <div class="top"><span class="tile32">${ico(x.icon)}</span><h3>${esc(x.name)}</h3></div>
      <div class="when">${icon(x.trigger === 'webhook' ? 'link' : 'clock')}${esc(whenText({ repeat: 'daily', time: '07:00', ...x }))}</div>
      <p class="clamp2">${esc(x.prompt)}</p>
      <div class="foot"><button type="button" class="btn tonal sm" data-ex="${i}" aria-label="Use the ${esc(x.name)} template">Use template</button></div></div>`).join('')}</div></div>`);
    box.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => form(EXAMPLES[b.dataset.ex])));
    return box;
  }

  // last run at a glance: a shaped dot (● ok, ▲ failed, ○ paused, pulsing ● running) and a short time
  function lastCell(j) {
    const last = j.runs?.[0];
    if (j.running) return '<span class="v st-info"><span class="dot"></span><span class="lbl">Running…</span></span>';
    if (!last) return '<span class="v quiet">Not run yet</span>';
    return last.ok
      ? `<span class="v" title="Finished ${esc(fmt(last.at))}, took ${esc(dur(last.seconds))}"><span class="st-ok"><span class="dot" style="display:block"></span></span><span class="lbl">${esc(rel(last.at, tz))}</span></span>`
      : `<span class="v" title="Failed ${esc(fmt(last.at))}"><span class="st-bad"><span class="dot" style="display:block"></span></span><span class="lbl bad">Failed ${esc(rel(last.at, tz))}</span></span>`;
  }
  function nextCell(j) {
    if (!j.enabled) return '<span class="v quiet">Paused</span>';
    if (j.trigger === 'webhook') return '<span class="v quiet">On next event</span>';
    return j.next ? `<span class="v"><time datetime="${esc(j.next)}" title="${esc(fmt(j.next))}">${esc(rel(j.next, tz))}</time></span>` : '<span class="v quiet">—</span>';
  }

  function hookBlock(j) {
    const id = esc(j.id);
    const tok = revealed[j.id]
      ? `${callout('warn', `<b>Copy the secret token now.</b> It is shown only this once; only a fingerprint of it is kept. In GitLab: Settings, Webhooks, paste the URL and this secret token. Tools that cannot send a header may add <code>?token=…</code> to the URL instead.`)}
        <div class="field"><label for="t-${id}">Secret token</label><div class="row"><input id="t-${id}" readonly value="${esc(revealed[j.id])}"><button type="button" class="btn ghost sm" data-copy>${icon('copy')}Copy token</button></div></div>`
      : `<div class="row"><span class="sub">${j.hasToken ? 'Secret token is set. It was shown once, when it was made.' : 'No secret token yet: the webhook is refused until you make one.'}</span><button type="button" class="btn link sm" data-a="token">${icon('key')}${j.hasToken ? 'Make a new token' : 'Make a token'}</button></div>`;
    return `<div class="hook"><div class="field"><label for="u-${id}">Webhook URL</label><div class="row"><input id="u-${id}" readonly value="${esc(hookUrl(j))}"><button type="button" class="btn ghost sm" data-copy>${icon('copy')}Copy URL</button></div></div>${tok}</div>`;
  }

  function runsBlock(j) {
    const rows = (j.runs || []).map((r) => `<tr><td data-label="When"><time datetime="${esc(r.at)}" title="${esc(fmt(r.at))}">${esc(rel(r.at, tz))}</time></td>
      <td data-label="Result">${r.ok ? '<span class="pill ok">Finished</span>' : '<span class="pill bad">Failed</span>'}</td>
      <td data-label="Started by" class="sub">${esc(WHY[r.why] || r.why)}${r.event ? `: ${esc(r.event)}` : ''}</td>
      <td data-label="Took" class="n sub">${esc(dur(r.seconds))}</td>
      <td><div class="row"><button type="button" class="btn link sm" data-rep="${esc(r.report)}" data-at="${esc(r.at)}">View report</button>${r.session ? `<button type="button" class="btn link sm" data-chat="${esc(r.session)}" title="Open this run's conversation in Chat to ask follow-up questions">Continue in chat</button>` : ''}</div></td></tr>`).join('');
    return `<div class="runs" id="runs-${esc(j.id)}"><div class="dlabel">Recent runs${j.runs?.length ? ` <span class="count">${j.runs.length}</span>` : ''}</div>${rows ? `<div class="table-wrap"><table class="rwd"><thead><tr><th>When</th><th>Result</th><th>Started by</th><th class="n">Took</th><th><span class="sr">Report and chat</span></th></tr></thead><tbody>${rows}</tbody></table></div>`
      : '<p class="sub" style="margin:0">No runs yet. Choose <b>Run now</b> in the … menu to try it.</p>'}<div class="rep" aria-live="polite"></div></div>`;
  }

  function details(j) {
    const last = j.runs?.[0];
    return `<div class="jdet" id="d-${esc(j.id)}" role="region" aria-label="${esc(j.name)} details">
      ${last && !last.ok && !j.running ? callout('bad', `<b>The last run failed.</b> <button type="button" class="btn link sm" data-why style="padding:0;min-height:0">See what happened</button>`) : ''}
      <div><div class="dlabel">What Claude does</div><p class="prompt">${esc(j.prompt)}</p></div>
      <div class="facts"><div><span class="k">Runs</span><span>${esc(whenText(j))}${tz && j.trigger !== 'webhook' ? ` <span class="quiet">(${esc(tz)})</span>` : ''}</span></div>
        <div><span class="k">Work folder</span><code>${esc(j.folder)}</code></div>
        ${j.enabled && j.next ? `<div><span class="k">Next run</span><span>${esc(fmt(j.next))}</span></div>` : ''}</div>
      ${j.trigger === 'webhook' ? hookBlock(j) : ''}
      ${runsBlock(j)}</div>`;
  }

  function row(j) {
    const id = esc(j.id);
    const isOpen = open === j.id;
    return `<div class="job" data-id="${id}"><div class="jrow${j.enabled ? '' : ' off'}" data-open="${isOpen}">
      <span class="tile32">${icon(j.trigger === 'webhook' ? 'link' : 'clock')}</span>
      <button type="button" class="jmain" aria-expanded="${isOpen}" aria-controls="d-${id}">
        <span class="jt"><span>${esc(j.name)}</span>${ico('chevdown').replace('class="ico"', 'class="ico chev"')}</span>
        <span class="js">${esc(whenText(j))}${tz && j.trigger !== 'webhook' ? ` · ${esc(tzShort(tz))}` : ''}</span>
        <span class="jp" title="${esc(j.prompt.slice(0, 400))}">${esc(j.prompt.replace(/\s+/g, ' '))}</span></button>
      <div class="jnext"><span class="k">Next</span>${nextCell(j)}</div>
      <div class="jlast"><span class="k">Last</span>${lastCell(j)}</div>
      ${switchEl(j.enabled, `${j.enabled ? 'Pause' : 'Resume'} ${j.name}`, 'data-sw')}
      <button type="button" class="icon-btn more" aria-label="More actions for ${esc(j.name)}" aria-haspopup="menu" aria-expanded="false" data-more>${ico('more')}</button>
    </div>${isOpen ? details(j) : ''}</div>`;
  }

  function list() {
    editing = false;
    newBtn.hidden = false;
    closeMenu?.();
    if (!jobs.length) {
      body.replaceChildren(el(`<div class="first"><span class="ei">${icon('calendar')}</span><div><div class="et">No schedules yet</div>
        <p>Claude can run a question or a skill for you every morning, every week, or when GitLab calls. Pick a template below to start, or choose New schedule.</p></div></div>`), examples());
      return;
    }
    const focused = document.activeElement && body.contains(document.activeElement)
      ? { id: document.activeElement.closest('.job')?.dataset.id, sel: document.activeElement.matches('[data-sw]') ? '[data-sw]' : document.activeElement.matches('[data-more]') ? '[data-more]' : document.activeElement.matches('.jmain') ? '.jmain' : null } : null;
    body.innerHTML = `<div class="jobs" role="list" aria-label="Schedules"><div class="jobs-head" aria-hidden="true"><span></span><span>Name</span><span>Next run</span><span>Last run</span><span>On</span><span></span></div>
      ${jobs.map(row).join('').replace(/<div class="job"/g, '<div role="listitem" class="job"')}</div>`;
    wire();
    if (focused?.id && focused.sel) body.querySelector(`.job[data-id="${CSS.escape(focused.id)}"] ${focused.sel}`)?.focus();
  }

  function wire() {
    body.querySelectorAll('.jmain').forEach((b) => b.addEventListener('click', () => {
      const id = b.closest('.job').dataset.id;
      open = open === id ? null : id; list();
      body.querySelector(`.job[data-id="${CSS.escape(id)}"] .jmain`)?.focus();
    }));
    body.querySelectorAll('[data-sw]').forEach((b) => b.addEventListener('click', () => toggle(b.closest('.job').dataset.id)));
    body.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', () => openMenu(b)));
    body.querySelectorAll('[data-a=token]').forEach((b) => b.addEventListener('click', () => token(b.closest('.job').dataset.id)));
    body.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => copyText(b.parentElement.querySelector('input').value, b)));
    body.querySelectorAll('[data-chat]').forEach((b) => b.addEventListener('click', () => openChat(b.dataset.chat)));
    body.querySelectorAll('[data-rep]').forEach((b) => b.addEventListener('click', () => showReport(b.closest('.job'), b.dataset.rep, b.dataset.at, b)));
    body.querySelectorAll('[data-why]').forEach((b) => b.addEventListener('click', () => {
      const job = b.closest('.job');
      const r = jobs.find((x) => x.id === job.dataset.id)?.runs?.[0];
      if (r) showReport(job, r.report, r.at, job.querySelector('[data-rep]'));
    }));
  }

  // the "…" menu of a row: Run now first, Delete last and red; arrows move, Escape closes and returns focus
  function openMenu(btn) {
    const wasOpen = btn.getAttribute('aria-expanded') === 'true';
    closeMenu?.();
    if (wasOpen) return;
    const id = btn.closest('.job').dataset.id;
    const j = jobs.find((x) => x.id === id);
    if (!j) return;
    const items = [
      { k: 'run', label: j.running ? 'Running…' : 'Run now', ic: 'play', disabled: j.running },
      { k: 'edit', label: 'Edit', ic: 'edit' },
      { k: 'details', label: open === id ? 'Hide details and runs' : 'Show details and runs', ic: 'clock' },
      ...(j.trigger === 'webhook' ? [{ k: 'copy', label: 'Copy webhook URL', ic: 'copy' }, { k: 'token', label: j.hasToken ? 'Make a new token' : 'Make a token', ic: 'key' }] : []),
      'sep',
      { k: 'del', label: 'Delete', ic: 'trash', bad: true },
    ];
    const m = el(`<div class="pmenu" role="menu" aria-label="Actions for ${esc(j.name)}">${items.map((x) => (x === 'sep' ? '<hr>'
      : `<button type="button" role="menuitem" tabindex="-1" data-k="${x.k}"${x.disabled ? ' disabled' : ''} class="${x.bad ? 'bad' : ''}">${ico(x.ic)}${esc(x.label)}</button>`)).join('')}</div>`);
    const rowEl = btn.closest('.jrow');
    rowEl.append(m);
    const r = btn.getBoundingClientRect();
    if (r.bottom + m.offsetHeight + 16 > innerHeight && r.top > m.offsetHeight + 16) m.classList.add('up');
    btn.setAttribute('aria-expanded', 'true');
    const btns = [...m.querySelectorAll('button:not(:disabled)')];
    btns[0]?.focus();
    const away = (e) => { if (!m.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(false); };
    function close(focusBack = true) {
      m.remove(); btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', away, true);
      closeMenu = null;
      if (focusBack && btn.isConnected) btn.focus();
    }
    closeMenu = () => close(false);
    document.addEventListener('pointerdown', away, true);
    m.addEventListener('keydown', (e) => {
      const i = btns.indexOf(document.activeElement);
      const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: btns.length - 1 }[e.key];
      if (to != null) { e.preventDefault(); btns[(to + btns.length) % btns.length].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') close(false);
    });
    m.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-k]');
      if (!b || b.disabled) return;
      close(b.dataset.k !== 'edit' && b.dataset.k !== 'details');
      act(id, b.dataset.k, btn);
    });
  }

  async function showReport(job, file, at, from) {
    const rep = job.querySelector('.rep');
    if (!rep) return;
    rep.innerHTML = skeleton('list');
    rep.scrollIntoView({ block: 'nearest' });
    const r = await api.rpc('GET', `report?file=${encodeURIComponent(file)}`).catch((x) => ({ out: String(x.message || x) }));
    if (!r.ok) { rep.innerHTML = callout('bad', `<b>Could not load this report.</b> ${esc(r.out === 'Report not found' ? 'It is no longer in Reports (scheduled folder).' : r.out)}`); return; }
    rep.innerHTML = `<div class="spread" style="margin-top:var(--s3)"><b>Report from ${esc(fmt(at))}</b><button type="button" class="btn ghost sm" data-x>${icon('x')}Close report</button></div><pre tabindex="0">${esc(r.text)}</pre>`;
    rep.querySelector('[data-x]').addEventListener('click', () => { rep.innerHTML = ''; from?.focus(); });
    rep.querySelector('pre').focus({ preventScroll: true });
  }

  const focusRow = (id, sel) => body.querySelector(`.job[data-id="${CSS.escape(id)}"] ${sel}`)?.focus();

  // on/off: the switch moves at once; it moves back with a note if the server says no
  async function toggle(id) {
    const j = jobs.find((x) => x.id === id);
    if (!j) return;
    const was = j.enabled;
    j.enabled = !was;
    list(); focusRow(id, '[data-sw]');
    let r;
    try { r = await api.rpc('POST', 'job', { ...j, enabled: !was }); } catch (x) { r = { ok: false, out: String(x.message || x) }; }
    if (!r.ok) {
      const cur = jobs.find((x) => x.id === id);
      if (cur) cur.enabled = was;
      if (!editing) list();
      toast(`Could not ${was ? 'pause' : 'resume'} "${j.name}": ${r.out}`, 'bad', 8000);
      return;
    }
    toast(was ? `Paused "${j.name}"` : `Resumed "${j.name}"`, 'ok');
    load();
  }

  async function token(id) {
    const j = jobs.find((x) => x.id === id);
    if (!j) return;
    const ok = await new Promise((resolve) => {
      let answered = false;
      modal({ title: j.hasToken ? 'Make a new secret token?' : 'Make a secret token?',
        body: `<p class="sub" style="margin:0;font-size:14px;line-height:21px">${j.hasToken ? 'The current token stops working at once: paste the new one into GitLab or the alert tool.' : 'You paste it into GitLab or the alert tool together with the URL.'}</p>`,
        actions: [{ label: 'Cancel', kind: 'ghost' }, { label: 'Make token', onClick: (close) => { answered = true; close(); resolve(true); } }],
        onClose: () => { if (!answered) resolve(false); } });
    });
    if (!ok) return;
    const r = await api.rpc('POST', 'job-token', { id }).catch((x) => ({ ok: false, out: String(x.message || x) }));
    if (!r.ok) { st.error(r.out); return; }
    revealed[id] = r.token;
    open = id;
    await load();
    body.querySelector(`#t-${CSS.escape(id)}`)?.focus();
    st.say('New token made. Copy it now: it is shown only this once.');
  }

  async function act(id, a, from) {
    const j = jobs.find((x) => x.id === id);
    if (!j) return;
    if (a === 'edit') return form(j);
    if (a === 'details') { open = open === id ? null : id; list(); focusRow(id, '.jmain'); return; }
    if (a === 'copy') { copyText(hookUrl(j), null); return; }
    if (a === 'token') return token(id);
    if (a === 'del') {
      const ok = await new Promise((resolve) => {
        let answered = false;
        modal({ title: `Delete “${j.name}”?`,
          body: `<p class="sub" style="margin:0;font-size:14px;line-height:21px">It stops running and cannot be brought back. Reports from past runs stay in Reports.</p>`,
          actions: [{ label: 'Cancel', kind: 'ghost' }, { label: 'Delete schedule', kind: 'danger solid', onClick: (close) => { answered = true; close(); resolve(true); } }],
          onClose: () => { if (!answered) resolve(false); } });
      });
      if (!ok) return;
      const keep = jobs;
      jobs = jobs.filter((x) => x.id !== id);
      if (open === id) open = null;
      list(); newBtn.focus();
      const r = await api.rpc('POST', 'job-delete', { id }).catch((x) => ({ ok: false, out: String(x.message || x) }));
      if (!r.ok) { jobs = keep; list(); toast(`Could not delete "${j.name}": ${r.out}`, 'bad', 8000); return; }
      toast(`Deleted "${j.name}"`, 'ok');
      return;
    }
    if (a === 'run') {
      st.say('');
      j.running = true; list(); focusRow(id, '[data-more]');
      const r = await api.rpc('POST', 'run', { id }).catch((x) => ({ ok: false, out: String(x.message || x) }));
      if (!r.ok) { j.running = false; list(); toast(`Could not start "${j.name}": ${r.out}`, 'bad', 8000); return; }
      toast(`Started "${j.name}". The result shows up here and in Reports in a minute or two.`, 'ok', 5000);
      setTimeout(load, 1500);
    }
  }

  // one choice from a small set: a .seg of role=radio buttons, roving focus, arrows move and pick
  function radios(seg, onPick) {
    const bs = () => [...seg.querySelectorAll('[role=radio]')];
    const pick = (b, focus) => {
      bs().forEach((x) => { const on = x === b; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; });
      if (focus) b.focus();
      onPick(b.dataset.v);
    };
    bs().forEach((b) => { b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1; b.addEventListener('click', () => pick(b)); });
    seg.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const l = bs(); const i = l.indexOf(document.activeElement);
      pick(l[(i + d + l.length) % l.length], true);
    });
  }

  function form(j) {
    editing = true;
    newBtn.hidden = true;
    closeMenu?.();
    st.say('');
    const isEdit = !!j.id;
    const trig = j.trigger === 'webhook' ? 'webhook' : 'time';
    const evs = j.hook?.events || ['merge_request'];
    const rep0 = j.repeat || 'weekdays';
    const day0 = Number(j.day ?? 1);
    const err = (k) => `<div class="error" id="e-${k}" hidden></div>`;
    body.innerHTML = `<div class="card form"><div class="card-head"><div><h3 id="f-title">${isEdit ? `Edit “${esc(j.name)}”` : j.name ? `New schedule from “${esc(j.name)}”` : 'New schedule'}</h3><div class="sub">Fields marked <span class="req" aria-hidden="true" style="color:var(--c-bad)">*</span> are required.</div></div></div>
      <form novalidate aria-labelledby="f-title">
        <div class="field" data-f="name"><label for="f-name">Name<span class="req" aria-hidden="true">*</span></label>
          <input id="f-name" name="name" required maxlength="80" autocomplete="off" aria-describedby="e-name" value="${esc(j.name || '')}" placeholder="Morning check">${err('name')}</div>
        <div class="field" data-f="prompt"><label for="f-prompt">What Claude should do<span class="req" aria-hidden="true">*</span></label>
          <textarea id="f-prompt" name="prompt" required maxlength="8000" aria-describedby="h-prompt e-prompt" placeholder="Summarize the open tickets and list the urgent ones">${esc(j.prompt || '')}</textarea>
          <div class="hint" id="h-prompt">A question or task in plain words, or a skill such as /morning-check.</div>${err('prompt')}</div>
        <fieldset><legend>Starts</legend>
          <div class="seg" role="radiogroup" aria-label="Starts" data-seg="trigger"><button type="button" role="radio" data-v="time" aria-checked="${trig === 'time'}">${icon('clock')}At set times</button><button type="button" role="radio" data-v="webhook" aria-checked="${trig === 'webhook'}">${icon('link')}On a webhook call</button></div></fieldset>
        <div class="w-time">
          <div class="when-grid">
            <div><span class="flabel" id="l-repeat">Repeats</span><div class="seg" role="radiogroup" aria-labelledby="l-repeat" data-seg="repeat">${REPEATS.map(([v, l]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${rep0 === v}">${l}</button>`).join('')}</div></div>
            <div class="f-day"><span class="flabel" id="l-day">On</span><div class="seg days" role="radiogroup" aria-labelledby="l-day" data-seg="day">${WEEK.map((i) => `<button type="button" role="radio" data-v="${i}" aria-checked="${day0 === i}" aria-label="${DAYS[i]}">${DAYS[i].slice(0, 3)}</button>`).join('')}</div></div>
            <div class="field" data-f="time"><label for="f-time">At<span class="req" aria-hidden="true">*</span></label><input id="f-time" type="time" required aria-describedby="h-time e-time" value="${esc(j.time || '07:00')}">${err('time')}</div>
          </div>
          <input type="hidden" id="f-repeat" value="${esc(rep0)}"><input type="hidden" id="f-day" value="${day0}">
          <div class="preview" id="h-time" role="status" aria-live="polite"><div class="sentence">${icon('calendar')}<span class="sum"></span></div><div class="nx"></div></div>
        </div>
        <div class="w-hook">
          <fieldset data-f="events" aria-describedby="e-events"><legend>Events that start it<span class="req" aria-hidden="true" style="color:var(--c-bad);margin-left:2px">*</span></legend>
            <div class="checks">${EVENTS.map(([k, l]) => `<label><input type="checkbox" class="f-ev" value="${k}"${evs.includes(k) ? ' checked' : ''}>${esc(l)}</label>`).join('')}</div>${err('events')}</fieldset>
          <div class="opt-label">Only when <span style="font-weight:400">(optional; empty matches everything)</span></div>
          <div class="fields">
            <div class="field"><label for="f-project">Project</label><input id="f-project" aria-describedby="h-project" value="${esc(j.hook?.project || '')}" placeholder="group/*"><div class="hint" id="h-project">GitLab project path</div></div>
            <div class="field"><label for="f-branch">Branch</label><input id="f-branch" aria-describedby="h-branch" value="${esc(j.hook?.branch || '')}" placeholder="main, release/*"><div class="hint" id="h-branch">Pushes, merge request targets, pipelines</div></div>
            <div class="field"><label for="f-label">Label added</label><input id="f-label" aria-describedby="h-label" value="${esc(j.hook?.label || '')}" placeholder="claude"><div class="hint" id="h-label">Issues and merge requests, when this label is just added</div></div>
            <div class="field"><label for="f-status">Status</label><input id="f-status" aria-describedby="h-status" value="${esc(j.hook?.status || '')}" placeholder="failed, firing"><div class="hint" id="h-status">Pipelines (failed) and alerts (firing, resolved)</div></div>
          </div>
          <p class="sub" style="margin:0 0 var(--s4)">Use commas for several values; <code>*</code> and <code>**</code> work as wildcards. The event is added after your prompt and marked as untrusted data. ${isEdit && j.trigger === 'webhook' ? '' : 'After you save, you get the webhook URL and a secret token.'}</p>
        </div>
        <div class="field" data-f="folder"><label for="f-folder">Work folder</label><input id="f-folder" aria-describedby="h-folder e-folder" autocomplete="off" value="${esc(j.folder || '~/chats')}" style="font:13px/1.5 var(--mono)">
          <div class="hint" id="h-folder">Where Claude works: ~/chats for a plain chat, or a project folder such as ~/projects/shop</div>${err('folder')}</div>
        ${callout('info', `Runs happen without anyone watching, so anything that would ask for permission is skipped: keep scheduled prompts to checks and reports. Each run uses the ${esc(info.model || 'sonnet')} model and stops after 30 minutes or about $${esc(info.budget || '2')}; the last 20 runs are kept.
          ${info.clock === 'system' ? 'Jobs run on time even when you are signed out.' : 'Jobs run only while your workspace is open (signed in within the last hour); a missed run is caught up within an hour.'}`)}
        <div class="form-actions"><button type="submit" class="btn f-save">${isEdit ? 'Save changes' : 'Create schedule'}</button><button type="button" class="btn ghost f-cancel">Cancel</button></div>
        <div class="f-st"></div>
      </form></div>`;
    const f = body.querySelector('form');
    const $ = (s) => f.querySelector(s);
    const fst = statusLine($('.f-st'));
    let trigger = trig;
    let dirty = false;
    const sync = () => {
      const hook = trigger === 'webhook';
      $('.w-hook').hidden = !hook;
      $('.w-time').hidden = hook;
      const repeat = $('#f-repeat').value; const day = Number($('#f-day').value);
      $('.f-day').hidden = repeat !== 'weekly';
      $('#f-prompt').placeholder = hook ? 'Review this merge request: list risky changes and missing tests' : 'Summarize the open tickets and list the urgent ones';
      const t = $('#f-time').value;
      if (!TIME_RE.test(t)) { $('.sum').textContent = 'Pick a time to see when it runs.'; $('.nx').innerHTML = ''; return; }
      $('.sum').textContent = `Runs ${whenText({ repeat, day, time: t }).replace(/^Every/, 'every').replace(/^Weekdays/, 'every weekday')}${tz ? `, ${tz} time` : ''}`;
      const n = nextRuns(repeat, day, t, tz);
      $('.nx').innerHTML = n.length ? `<span class="k">Next runs</span><ol>${n.map((x) => `<li title="${esc(x.full)}"><b>${esc(x.date)}</b>${esc(x.time)}</li>`).join('')}</ol>` : '';
      if (n.length) $('.nx').style.cssText = 'display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap';
    };
    const setErr = (k, msg) => {
      const box = f.querySelector(`[data-f="${k}"]`);
      if (!box) return false;
      box.classList.toggle('invalid', !!msg);
      const e = box.querySelector('.error');
      e.textContent = msg || ''; e.hidden = !msg;
      box.querySelectorAll('input,textarea').forEach((i) => { if (msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
      return true;
    };
    const values = () => ({ name: $('#f-name').value.trim(), prompt: $('#f-prompt').value.trim(), time: $('#f-time').value, folder: $('#f-folder').value.trim() || '~/chats',
      events: [...f.querySelectorAll('.f-ev:checked')].map((c) => c.value) });
    const check = () => {
      const v = values();
      const errs = { name: !v.name && MSG.name, prompt: !v.prompt && MSG.prompt,
        events: trigger === 'webhook' && !v.events.length && MSG.events, time: trigger === 'time' && !TIME_RE.test(v.time) && MSG.time,
        folder: (!FOLDER_RE.test(v.folder) || v.folder.includes('..')) && MSG.folder };
      Object.entries(errs).forEach(([k, m]) => setErr(k, m));
      return Object.keys(errs).filter((k) => errs[k]);
    };
    const focusField = (k) => (k === 'events' ? f.querySelector('.f-ev') : f.querySelector(`[data-f="${k}"] input,[data-f="${k}"] textarea`))?.focus();
    radios($('[data-seg=trigger]'), (v) => { trigger = v; dirty = true; sync(); });
    radios($('[data-seg=repeat]'), (v) => { $('#f-repeat').value = v; dirty = true; sync(); });
    radios($('[data-seg=day]'), (v) => { $('#f-day').value = v; dirty = true; sync(); });
    f.addEventListener('input', (e) => {
      dirty = true;
      const k = e.target.closest('[data-f]')?.dataset.f;
      if (k && f.querySelector(`[data-f="${k}"]`).classList.contains('invalid')) check();   // clear a message once fixed
      sync();
    });
    f.addEventListener('change', sync);
    const cancel = () => { list(); newBtn.focus(); };
    $('.f-cancel').addEventListener('click', cancel);
    f.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dirty && !e.defaultPrevented) { e.preventDefault(); cancel(); } });
    sync();
    body.scrollIntoView({ block: 'nearest' });
    (j.name && !isEdit ? $('#f-prompt') : $('#f-name')).focus();
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      fst.say('');
      const bad = check();
      if (bad.length) { focusField(bad[0]); fst.error(bad.length > 1 ? `Fix the ${bad.length} fields marked above.` : 'Fix the field marked above.'); return; }
      const v = values();
      const restore = busy($('.f-save'), 'Saving…');
      let r;
      try {
        r = await api.rpc('POST', 'job', { id: j.id, enabled: j.enabled !== false, name: v.name, prompt: v.prompt,
          repeat: $('#f-repeat').value, day: Number($('#f-day').value), time: v.time, folder: v.folder, trigger,
          hook: { events: v.events, project: $('#f-project').value, branch: $('#f-branch').value, label: $('#f-label').value, status: $('#f-status').value } });
      } catch (x) { r = { out: String(x.message || x) }; } finally { restore(); }
      if (!r.ok) {
        const k = Object.keys(MSG).find((x) => MSG[x] === r.out);
        if (k && setErr(k, r.out)) { focusField(k); fst.error('Fix the field marked above.'); } else fst.error(`Could not save: ${r.out}`);
        return;
      }
      if (r.token) { revealed[r.id] = r.token; open = r.id; }
      editing = false;
      await load();
      const job = body.querySelector(`.job[data-id="${CSS.escape(r.id || j.id || '')}"]`);
      job?.scrollIntoView({ block: 'nearest' });
      if (r.token) { body.querySelector(`#t-${CSS.escape(r.id)}`)?.focus(); st.say('Saved. Copy the webhook URL and the secret token now: the token is shown only this once.'); }
      else { (job?.querySelector('.jmain') || newBtn).focus(); toast(isEdit ? `Saved "${v.name}"` : `Created "${v.name}"`, 'ok'); }
    });
  }

  load();
  // until running jobs finish; paused while the browser tab is hidden, checked again as soon as it is shown
  const poll = setInterval(() => { if (!document.hidden && !editing && !closeMenu && jobs.some((j) => j.running)) load(); }, 3000);
  // relative times ("in 5h") stay true while the tab is open
  const tick = setInterval(() => { if (!document.hidden && !editing && !closeMenu && loaded && jobs.length && !root.contains(document.activeElement)) list(); }, 60000);
  const onVis = () => { if (!document.hidden && !editing && jobs.some((j) => j.running)) load(); };
  document.addEventListener('visibilitychange', onVis);
  container.addEventListener('paas-unmount', () => { clearInterval(poll); clearInterval(tick); closeMenu?.(); document.removeEventListener('visibilitychange', onVis); }, { once: true });
}

export function unmount(container) {
  container.dispatchEvent(new Event('paas-unmount'));
  container.innerHTML = '';
}
