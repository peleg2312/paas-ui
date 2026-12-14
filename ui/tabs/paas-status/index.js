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

// Status tab: Health (model profile, machine, checks, MCP servers) and Usage (tokens, estimated cost); data: server.js.
// sizes: one decimal under 100 GB, a non-breaking space before the unit
const gb = (n) => { const g = n / 1073741824; return `${g >= 100 ? g.toFixed(0) : g.toFixed(1)}\u00a0GB`; };
const LABEL = { ok: 'OK', warn: 'Warning', fail: 'Problem' };
const HINT = { ok: 'Working', warn: 'Worth a look, not broken', fail: 'Needs fixing' };
const RANK = { fail: 0, warn: 1, ok: 2 };
const SUB = {
  health: 'This machine, Claude Code, its sandbox and your brains, checked live.',
  usage: 'Tokens and estimated cost of Claude Code sessions on this VM.',
};

// Tab-specific rules only; the common look is PAAS_CSS.
const CSS = `
.paas .busy{opacity:.6;transition:opacity .15s}
.paas .tile .v .u{margin-left:var(--s1)}
.paas .tile .v .u+b{margin-left:var(--s2)}
.paas .tile .v b{font-weight:inherit}
.paas .hostline{margin-top:var(--s3);font-size:var(--fs-sm);color:hsl(var(--muted-foreground));overflow-wrap:anywhere}
.paas .hostline b{color:hsl(var(--foreground));font-weight:500}
.paas .fix{margin-top:var(--s1);overflow-wrap:anywhere}
.paas .fix>b{font-weight:600}
.paas .checks{margin-top:var(--s2)}
.paas .passed{margin-top:var(--s4)}
.paas .passed>summary{cursor:pointer;font-weight:600;font-size:var(--fs-sm);color:hsl(var(--muted-foreground));min-height:32px;display:flex;align-items:center;gap:var(--s2);list-style:none}
.paas .passed>summary::-webkit-details-marker{display:none}
.paas .passed>summary::before{content:'';width:6px;height:6px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);transition:transform .15s}
.paas .passed[open]>summary::before{transform:rotate(45deg)}
.paas .passed>summary:hover{color:hsl(var(--foreground))}
.paas .checks th{position:static;padding-top:var(--s4);background:none}
.paas .checks tbody:first-child th{padding-top:var(--s1)}
.paas .checks td{overflow-wrap:anywhere}
.paas .checks td.s,.paas .mres td.s{width:1%;white-space:nowrap;text-align:right}
.paas .mres .li .ms{font-variant-numeric:tabular-nums}
.paas .list>.li .pill{flex:none}
.paas .list.rows>.li{flex-wrap:nowrap;align-items:flex-start}.paas .list.rows>.li>.actions{flex:none;padding-top:2px}
.paas .chart{position:relative;height:200px;display:flex;align-items:flex-end;gap:3px;border-bottom:1px solid hsl(var(--border));overflow-x:auto}
.paas .bar{flex:1;min-width:2px;border-radius:4px 4px 0 0;background:hsl(var(--primary));opacity:.85}
.paas .hit{flex:1;min-width:4px;height:100%;display:flex;align-items:flex-end;cursor:pointer}
.paas .hit:hover .bar,.paas .hit:focus-visible .bar{opacity:1}
.paas .hit:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:-2px}
.paas .axis{display:flex;justify-content:space-between;gap:var(--s2);color:hsl(var(--muted-foreground));font-size:var(--fs-xs);margin-top:var(--s2)}
.paas .tip{position:absolute;pointer-events:none;background:hsl(var(--popover));color:hsl(var(--popover-foreground));border:1px solid hsl(var(--border));border-radius:var(--r-md);padding:6px 10px;font-size:var(--fs-xs);white-space:nowrap;box-shadow:var(--shadow-md);display:none;z-index:5}
.paas .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:0 var(--s4)}
.paas .meter{height:3px;border-radius:3px;background:var(--paas-gradient,hsl(var(--primary)));margin-top:6px}
.paas .name{max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.paas .tile .v .u.t{margin-left:1px}
.paas .tile .v .u.t+b{margin-left:6px}
.paas .attn{padding:0;overflow:hidden}
.paas .attn>.card-head{padding:var(--s4) var(--s5) var(--s3);margin:0}
.paas .attn .a-row{display:grid;grid-template-columns:16px minmax(0,1fr);gap:var(--s1) var(--s3);padding:var(--s3) var(--s5) var(--s4);border-top:1px solid hsl(var(--border))}
.paas .attn .a-g{font-size:12px;line-height:20px;text-align:center}
.paas .attn .a-g.fail{color:var(--c-bad)}.paas .attn .a-g.warn{color:var(--c-warn)}
.paas .attn .a-t{display:flex;gap:var(--s2);flex-wrap:wrap;align-items:center;font-weight:600;font-size:var(--fs-md);line-height:20px}
.paas .attn .a-b{grid-column:2;display:flex;flex-direction:column;gap:6px;font-size:var(--fs-sm);color:var(--tx2);overflow-wrap:anywhere;max-width:var(--measure)}
.paas .attn .a-b ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:2px}
.paas .attn .a-fix b{color:hsl(var(--foreground));font-weight:600}
.paas .attn .a-cmd{display:flex;align-items:center;gap:var(--s1);max-width:100%;width:max-content;background:hsl(var(--accent));border-radius:var(--r-md);padding:2px 2px 2px var(--s3);font:12.5px/18px var(--mono);color:hsl(var(--foreground))}
.paas .attn .a-cmd code{background:none;padding:0;overflow-wrap:anywhere;font:inherit}
.paas .attn .a-cmd .icon-btn{width:28px;height:28px;flex:none}
.paas .attn .passed{margin:0;padding:var(--s2) var(--s5) var(--s3);border-top:1px solid hsl(var(--border))}
.paas .calm{display:flex;gap:var(--s3);align-items:center}
.paas .calm .c-ic{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--t-ok);color:var(--c-ok);flex:none}
.paas .calm .c-ic svg{width:18px;height:18px}
.paas .calm h3{margin:0}
.paas .model-fact b{font-weight:500}
.paas .chart-wrap{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 var(--s2);margin-top:var(--s2)}
.paas .yax{position:relative;height:200px;min-width:5.5ch;font-size:11px;line-height:1;color:hsl(var(--muted-foreground));text-align:right;font-variant-numeric:tabular-nums}
.paas .yax span{position:absolute;right:0;transform:translateY(-50%);white-space:nowrap}
.paas .yax span:nth-child(1){top:0}.paas .yax span:nth-child(2){top:50%}.paas .yax span:nth-child(3){top:100%}
.paas .chart{background-image:linear-gradient(hsl(var(--border)/.7) 1px,transparent 1px);background-size:100% 50%;background-position:0 0}
.paas .xax{grid-column:2;display:flex;justify-content:space-between;color:hsl(var(--muted-foreground));font-size:var(--fs-xs);margin-top:var(--s2);font-variant-numeric:tabular-nums}
.paas .bar{transition:opacity .12s,background-color .12s}
.paas .hit.zero .bar{height:2px!important;background:hsl(var(--border));opacity:1}
.paas .tip{line-height:1.45;font-variant-numeric:tabular-nums;transform:translateY(-100%)}
.paas .tip b{display:block;font-weight:600;color:hsl(var(--foreground))}
.paas .tip span{color:var(--tx2)}
.paas .u-note{margin-top:var(--s3);font-size:var(--fs-sm);color:hsl(var(--muted-foreground))}
@media (max-width:640px){.paas .attn>.card-head,.paas .attn .a-row,.paas .attn .passed{padding-left:var(--s4);padding-right:var(--s4)}.paas .yax{display:none}.paas .chart-wrap{grid-template-columns:minmax(0,1fr)}.paas .xax{grid-column:1}.paas .name{max-width:150px}.paas .usage-t th,.paas .usage-t td{padding-left:var(--s2);padding-right:var(--s2)}}`;

// loading: nothing for the first 200 ms, then a skeleton shaped like the content (fast answers never flash one)
const lateSkeleton = (box, kind) => setTimeout(() => { if (!box.childElementCount) box.innerHTML = skeleton(kind); }, 200);
const pill = (s) => `<span class="pill ${s}" title="${HINT[s]}">${LABEL[s]}</span>`;
const fmtTok = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : `${n}`);
const fmtUsd = (n) => (n >= 100 ? `$${n.toFixed(0)}` : `$${n.toFixed(2)}`);
const shortPath = (p) => esc(String(p || '').replace(/^\/home\/[^/]+|^\/Users\/[^/]+|^\/root/, '~'));
// uptime as a tile value: big numbers, small units
const upHtml = (s) => {
  const d = Math.floor(s / 86400); const h = Math.floor((s % 86400) / 3600); const m = Math.floor((s % 3600) / 60);
  const part = (n, u) => `<b>${n}</b><span class="u t">${u}</span>`;
  return d ? `${part(d, 'd')}${part(h, 'h')}` : h ? `${part(h, 'h')}${part(m, 'm')}` : part(m, 'm');
};
const mcpErr = (m) => (/ENOENT/.test(m) ? 'Claude is not installed for this user: ask your admin.'
  : /timed out|ETIMEDOUT|killed/i.test(m) ? 'Checking the servers took too long. Press Run again to try once more.'
  : `Could not check MCP servers: ${m}`);
const copy = async (text, st) => {
  try { await navigator.clipboard.writeText(text); toast('Command copied', 'ok'); } catch { st.error('Could not copy. Select the command and copy it by hand.'); }
};
const level = (frac, warn, fail) => (frac > fail ? 'fail' : frac > warn ? 'warn' : '');
const tile = (k, v, sub, lvl, gauge) => `<div class="tile${lvl ? ` ${lvl}` : ''}"><div class="k">${k}</div><div class="v">${v}</div>${sub ? `<div class="sub">${sub}</div>` : ''}${gauge == null ? '' : `<div class="gauge ${lvl}"><i style="width:${Math.min(gauge, 1) * 100}%"></i></div>`}</div>`;

// ---- Model: which model profile my chats use (paas-model), switch it, and check the model server still does tool calls
const WHY = { mine: 'your choice', brain: 'from team brain', default: 'the VM default', none: '' };
const ms = (n) => (n == null ? '' : n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`);
// one compatibility result (paas-model check --json) as a list; the Users tab has a table version of this
const checkRows = (r) => {
  if (!r.plain) return callout('bad', `<b>The check did not run.</b> ${esc(r.error || r.out || 'No answer from the model server.')}`);
  const row = (name, x, detail) => `<div class="li"><div class="main"><div class="t">${name}</div><div class="sub">${esc(x.ok ? detail : x.error || 'Failed')}</div></div>
    <div class="actions"><span class="sub ms">${ms(x.ms)}</span>${pill(x.ok ? 'ok' : 'fail')}</div></div>`;
  return `<div class="list rows mres">
    ${row('Tool call', r.plain, `Claude asked for a tool and got its input back${r.plain.input ? `: ${JSON.stringify(r.plain.input)}` : ''}${r.plain.model ? ` · model ${r.plain.model}` : ''}`)}
    ${row('Streaming', r.stream, `Streamed answer read, ${r.stream.events} events, tool input rebuilt${r.stream.first_byte_ms != null ? ` · first byte after ${ms(r.stream.first_byte_ms)}` : ''}`)}
    <div class="li"><div class="main"><div class="t">Engine</div><div class="sub">${esc(r.engine_version || 'unknown')}</div></div></div></div>
    <div class="sub" style="margin-top:var(--s2);overflow-wrap:anywhere">${esc(r.label)} (${esc(r.profile)}) · ${esc(r.url)}${r.has_key ? '' : ' · no key set'} · checked ${new Date(r.at).toLocaleTimeString()}</div>`;
};

function mountModel(box, api, fact = () => {}) {
  let info = null;
  async function load(said) {
    const r = await api.rpc('GET', 'model').catch((e) => ({ out: String(e.message || e) }));
    if (!r.ok) { fact(''); box.hidden = /not installed/.test(r.out || ''); box.innerHTML = `<h3>Model</h3><div class="sub">${esc(r.out || 'Could not read the model settings.')}</div>`; return; }
    info = r;
    render(said);
  }
  function render(said, isErr) {
    const c = info.current || {};
    const cur = info.profiles.find((p) => p.name === c.profile);
    // no profiles: one sentence, so it is a fact in the host line, not a card
    if (!info.profiles.length) { box.hidden = true; box.innerHTML = ''; fact('Model: the VM\'s own settings'); return; }
    fact('');
    box.hidden = false;
    const opt = (p) => `<option value="${esc(p.name)}"${c.choice === p.name ? ' selected' : ''}>${esc(p.label)} · ${esc(p.model)}${p.default ? ' (VM default)' : ''}</option>`;
    box.innerHTML = `<div class="card-head"><div><h3>Model</h3><div class="sub">This sets the model for new chats (Engine · model in the Tools on menu of the message box is the same setting). The model chip next to Send changes it for one chat only.</div></div></div>
      <div class="row" style="margin-bottom:var(--s3)"><span class="sub">In use:</span><b>${cur ? esc(cur.label) : 'VM settings'}</b>
        ${cur ? `<span class="sub">${esc(cur.model)} · ${esc(cur.engine === 'omp' ? 'omp engine' : 'Claude Code')} · ${esc(c.source === 'brain' ? `${WHY.brain} ${c.brain}` : WHY[c.source] || '')}</span>` : '<span class="sub">no profile in force</span>'}
        ${c.stale ? `<span class="pill warn" title="Your settings still hold ${esc(c.applied || 'no profile')}">Not applied yet</span><button type="button" class="btn ghost sm m-apply">Apply now</button>` : ''}</div>
      <div class="row" style="align-items:flex-end"><div class="field grow" style="margin:0;flex-basis:260px"><label for="m-pick">Use for my chats</label>
        <select id="m-pick" class="m-pick"><option value=""${c.choice ? '' : ' selected'}>Automatic (team brain, else VM default)</option>${info.profiles.map(opt).join('')}</select></div>
        <div class="row"><button type="button" class="btn tonal m-use">Switch</button><button type="button" class="btn ghost m-check" title="Ask the model server for a tool call, plain and streamed (up to a minute)">${icon('check')}Test tool calls</button></div></div>
      <div class="m-st" style="margin-top:var(--s2)"></div>
      <div class="m-res"></div>`;
    const q = (s) => box.querySelector(s);
    const st = statusLine(q('.m-st'));
    if (said) (isErr ? st.error : st.say)(said);
    const pick = q('.m-pick');
    const use = q('.m-use');
    const sync = () => { use.disabled = pick.value === (c.choice || ''); use.title = use.disabled ? 'This is already your choice' : ''; };
    pick.addEventListener('change', sync);
    sync();
    q('.m-apply')?.addEventListener('click', async (e) => {
      const restore = busy(e.currentTarget, 'Applying…');
      const r = await api.rpc('POST', 'model-apply', {}).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (r.ok) { info = r; render('Applied: new chats use it.'); } else st.error(r.out || 'Could not apply the profile.');
    });
    use.addEventListener('click', async () => {
      const restore = busy(use, 'Switching…');
      const r = await api.rpc('POST', 'model-use', { name: pick.value || null }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (r.ok) { info = r; render(`Switched to ${r.current?.label || r.current?.profile || 'the VM settings'}: new chats use it.`); q('.m-pick')?.focus(); } else { sync(); st.error(r.out || 'Could not switch.'); }
    });
    q('.m-check').addEventListener('click', async (e) => {
      const name = pick.value || c.profile;
      if (!name) { st.error('Pick a profile to test.'); pick.focus(); return; }
      const restore = busy(e.currentTarget, 'Testing (up to a minute)…');
      q('.m-res').innerHTML = '';
      st.say(`Testing ${name}…`);
      const r = await api.rpc('POST', 'model-check', { name }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      q('.m-res').innerHTML = checkRows(r);
      st.say(!r.plain ? '' : r.plain.ok && r.stream?.ok ? 'Tool calls work.' : 'Tool calls do not work with this profile: see below.');
    });
  }
  load();
}

// problems first: checks with the same fix are merged into one row, worst first, each with how to fix and a command to copy.
// They sit as divided rows in one "Needs attention" card; the glyph (▲ problem, ■ warning) carries the level, no pills.
const GLYPH = { fail: '▲', warn: '■' };
function problemsHtml(bad) {
  const key = (c) => (c.fix ? `${c.fix}\n${c.cmd || ''}` : `\u0000${c.group}\u0000${c.name}`);
  const byKey = new Map();
  for (const c of bad) { const k = key(c); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(c); }
  const items = [...byKey.values()].map((cs) => ({ cs, status: cs.some((c) => c.status === 'fail') ? 'fail' : 'warn' }))
    .sort((a, b) => RANK[a.status] - RANK[b.status]);
  return items.map(({ cs, status }) => {
    const groups = [...new Set(cs.map((c) => c.group))];
    const det = cs.length === 1 ? `<div>${esc(cs[0].detail)}</div>` : `<ul>${cs.map((c) => `<li>${esc(c.name)}: ${esc(c.detail)}</li>`).join('')}</ul>`;
    const { fix, cmd } = cs[0];
    return `<div class="a-row"><span class="a-g ${status}" role="img" aria-label="${LABEL[status]}" title="${HINT[status]}">${GLYPH[status]}</span>
      <div class="a-t"><span>${esc(cs.map((c) => c.name).join(', '))}</span>${tags(groups, 2)}</div>
      <div class="a-b">${det}
      ${fix ? `<div class="a-fix"><b>How to fix:</b> ${esc(fix)}</div>` : ''}
      ${cmd ? `<div class="a-cmd"><code>${esc(cmd)}</code><button type="button" class="icon-btn" data-copy="${esc(cmd)}" aria-label="Copy command ${esc(cmd)}" title="Copy">${icon('copy')}</button></div>` : ''}</div></div>`;
  }).join('');
}

function mountHealth(container, api, actions) {
  container.innerHTML = `<div class="card model" hidden style="margin-top:0"></div>
    <div class="top"></div>
    <div class="sec-label mcp-label">MCP servers</div><div class="mcp"></div>`;
  const btn = el(`<button type="button" class="btn ghost">${icon('refresh')}Run again</button>`);
  actions.append(btn);
  const st = statusLine(container);
  const top = container.querySelector('.top');
  const mcpEl = container.querySelector('.mcp');
  const mcpLabel = container.querySelector('.mcp-label');
  lateSkeleton(top, 'cards');
  let passedOpen = null;   // the person opened or closed the passed checks: keep that across Run again
  let shown = false;   // a finished MCP list is on screen: keep it (dimmed) while re-testing
  let modelFact = '';
  const setFact = (t) => { modelFact = t; const f = top.querySelector('.model-fact'); if (f) f.textContent = t ? ` · ${t}` : ''; };
  container.addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) copy(b.dataset.copy, st); });

  async function loadStatus() {
    let d;
    try { d = await api.rpc('GET', 'status'); } catch (e) { console.error(e); top.replaceChildren(errorBlock(e.message || e, loadStatus)); return; }
    const m = d.machine;
    const used = 1 - m.mem.free / m.mem.total;
    const memLvl = level(used, 0.85, 0.95);
    const loadFrac = m.load[0] / m.cpus;
    const loadLvl = level(loadFrac, 1, 2);
    const disk = (m.disks || [])[0];
    const diskUsed = disk ? 1 - disk.free / disk.total : 0;
    const diskLvl = level(diskUsed, 0.85, 0.95);
    const bad = d.checks.filter((c) => c.status !== 'ok');
    const good = d.checks.filter((c) => c.status === 'ok');
    const groups = [...new Set(good.map((c) => c.group))].map((g) => [g, good.filter((c) => c.group === g)]);
    const nFail = bad.filter((c) => c.status === 'fail').length;
    const nWarn = bad.length - nFail;
    const counts = [nFail && `${nFail} problem${nFail === 1 ? '' : 's'}`, nWarn && `${nWarn} warning${nWarn === 1 ? '' : 's'}`, `${good.length} passed`].filter(Boolean).join(' · ');
    const at = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const passed = good.length ? `<details class="passed"${passedOpen ? ' open' : ''}><summary>${bad.length ? `Show the ${good.length} ${good.length === 1 ? 'check that' : 'checks that'} passed` : `Show all ${good.length} ${good.length === 1 ? 'check' : 'checks'}`}</summary><table class="checks"><caption class="sr">Checks that passed</caption>${groups.map(([g, cs]) => `<tbody><tr><th colspan="2" scope="colgroup">${esc(g)}</th></tr>
          ${cs.map((c) => `<tr><td>${esc(c.name)}<div class="sub">${esc(c.detail)}</div></td><td class="s">${pill(c.status)}</td></tr>`).join('')}</tbody>`).join('')}</table></details>` : '';
    top.innerHTML = `
      <div class="tiles strip">
        ${tile('Memory', `<b>${(used * 100).toFixed(0)}</b><span class="u t">%</span>`, `${gb(m.mem.total - m.mem.free)} of ${gb(m.mem.total)}${memLvl ? ` · ${memLvl === 'fail' ? 'critical' : 'high'}` : ''}`, memLvl, used)}
        ${disk ? tile(`Disk ${esc(disk.path)}`, `<b>${(diskUsed * 100).toFixed(0)}</b><span class="u t">%</span>`, `${gb(disk.free)} free of ${gb(disk.total)}`, diskLvl, diskUsed) : ''}
        ${tile('Load (1 min)', `<b>${m.load[0].toFixed(2)}</b>`, `${m.cpus} CPUs · ${loadLvl ? 'busy' : 'normal'}`, loadLvl === 'fail' ? 'warn' : loadLvl, loadFrac)}
        ${tile('Up', upHtml(m.uptime), 'since last restart')}
      </div>
      <div class="hostline">Host <b>${esc(m.host)}</b> · ${esc(m.os)}<span class="model-fact">${modelFact ? ` · ${esc(modelFact)}` : ''}</span> · updated ${at}</div>
      ${bad.length ? `<section class="card attn" aria-labelledby="st-attn"><div class="card-head"><div><h3 id="st-attn">Needs attention</h3><div class="sub">${counts}</div></div></div>
        ${problemsHtml(bad)}${passed}</section>`
    : `<section class="card" aria-labelledby="st-calm"><div class="calm"><span class="c-ic">${icon('check')}</span><div><h3 id="st-calm">All good</h3><div class="sub">${good.length} ${good.length === 1 ? 'check' : 'checks'} passed · checked ${at}</div></div></div>${passed}</section>`}`;
    top.querySelector('.passed')?.addEventListener('toggle', (e) => { passedOpen = e.currentTarget.open; });
  }

  async function loadMcp(fresh) {
    if (shown) mcpEl.classList.add('busy');
    else mcpEl.innerHTML = `<div class="sub" role="status">Starting each server to test it (up to a minute)…</div>${skeleton('list').replace('<div class="skel"', '<div class="skel" style="margin-top:var(--s2)"')}`;
    let d;
    try { d = await api.rpc('GET', `mcp${fresh ? '?fresh=1' : ''}`); } catch (e) { console.error(e); d = { servers: [], error: String(e.message || e) }; }
    mcpEl.classList.remove('busy');
    if (!d.servers.length) {
      shown = false; mcpLabel.textContent = 'MCP servers';
      mcpEl.innerHTML = !d.error || d.error === 'no MCP servers configured'
        ? '<div class="card tight flat" style="margin-top:0"><div class="sub">No MCP servers are set up yet. Add one from the Marketplace tab.</div></div>'
        : callout('warn', esc(mcpErr(d.error)));
      return;
    }
    shown = true;
    const servers = [...d.servers].sort((a, b) => RANK[a.status] - RANK[b.status]);
    mcpLabel.innerHTML = `MCP servers <span class="count">${servers.length}</span>`;
    mcpEl.innerHTML = `<div class="list rows" style="margin-top:0">${servers.map((s) => `<div class="li"><div class="main"><div class="t">${esc(s.name)}</div><div class="sub" style="overflow-wrap:anywhere">${esc(s.detail)}</div>
      ${/auth/i.test(s.detail) ? '<div class="sub fix"><b>How to fix:</b> sign in to it: run /mcp in a chat and pick the server.</div>' : ''}</div><div class="actions">${pill(s.status)}</div></div>`).join('')}</div>
      <div class="sub" style="margin-top:var(--s2)">Checked ${new Date(d.at).toLocaleTimeString()}</div>`;
  }

  btn.addEventListener('click', async () => {
    if (btn.disabled) return;
    const restore = busy(btn, 'Checking…');
    top.classList.add('busy');
    st.say('Running the checks again…');
    try { await Promise.allSettled([loadStatus(), loadMcp(true)]); } finally { top.classList.remove('busy'); restore(); st.say('Checks updated.'); }
  });
  loadStatus();
  loadMcp(false);
  mountModel(container.querySelector('.model'), api, setFact);
}

// a short day label for the chart axis and tooltip ("Dec 3"); the key is YYYY-MM-DD
const dayLabel = (k, o = { month: 'short', day: 'numeric' }) => { const d = new Date(`${k}T00:00:00`); return Number.isNaN(d.getTime()) ? k : d.toLocaleDateString([], o); };
// a round axis top above the peak (1, 2, 2.5, 5 × 10^n) so the gridlines read as plain numbers
const axUsd = (n) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(n < 1 ? 2 : 1)}`);
const niceMax = (v) => { if (!(v > 0)) return 1; const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v); };

function mountUsage(container, api, actions) {
  let days = 30;
  try { days = [7, 30, 90].includes(Number(localStorage.getItem('paas-status.days'))) ? Number(localStorage.getItem('paas-status.days')) : 30; } catch { /* storage blocked */ }
  container.innerHTML = '<div class="body"></div>';
  const seg = el(`<div class="seg" role="group" aria-label="Range">${[7, 30, 90].map((d) => `<button type="button" data-d="${d}" aria-pressed="${d === days}">${d} days</button>`).join('')}</div>`);
  actions.append(seg);
  const body = container.querySelector('.body');
  lateSkeleton(body, 'cards');
  seg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    days = Number(b.dataset.d);
    try { localStorage.setItem('paas-status.days', String(days)); } catch { /* storage blocked */ }
    seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    load();
  }));

  const table = (rows, label, nameFn) => {
    const max = Math.max(...rows.map((r) => r.cost), 1e-9);
    if (!rows.length) return '<div class="sub">Nothing in this range.</div>';
    return `<div class="table-wrap"><table class="usage-t"><thead><tr><th>${label}</th><th class="n">Tokens</th><th class="n">Cost (est.)</th></tr></thead><tbody>${rows.map((r) => `
      <tr><td><div class="name" title="${esc(r.key)}">${nameFn(r)}</div><div class="meter" style="width:${(r.cost / max) * 100}%"></div></td>
      <td class="n">${fmtTok(r.tokens)}</td><td class="n">${fmtUsd(r.cost)}</td></tr>`).join('')}</tbody></table></div>`;
  };

  let seq = 0;
  async function load() {
    const my = ++seq;
    body.classList.add('busy');
    let d;
    try { d = await api.rpc('GET', `summary?days=${days}`); } catch (e) { console.error(e); if (my === seq) { body.classList.remove('busy'); body.replaceChildren(errorBlock(e.message || e, load)); } return; }
    if (my !== seq) return;
    body.classList.remove('busy');
    const t = d.total;
    // an empty range: the empty state alone (the range switch stays in the header), never a strip of zeros
    if (!d.sessions && !t.messages) {
      body.replaceChildren(emptyBlock(`Nothing used Claude Code in the last ${days} days. Start a chat and its tokens and estimated cost show up here.`, days < 90 ? 'Show 90 days' : '', days < 90 ? () => seg.querySelector('[data-d="90"]').click() : null, { icon: 'clock', title: 'No sessions in this range' }));
      return;
    }
    const read = t.input + t.cacheRead + t.cacheWrite;
    // tiles that carry information only: a zero tile is noise
    const tiles = [
      t.cost > 0 && tile('Estimated cost', fmtUsd(t.cost), 'At API list prices, not a bill'),
      t.output > 0 && tile('Written by Claude', `${fmtTok(t.output)}<span class="u">tokens</span>`, 'Text Claude wrote'),
      read > 0 && tile('Read by Claude', `${fmtTok(read)}<span class="u">tokens</span>`, 'Incl. re-used (cached) context'),
      tile('Chats', `${d.sessions}`, `${t.messages} ${t.messages === 1 ? 'reply' : 'replies'} from Claude`),
    ].filter(Boolean).join('');
    const peak = Math.max(...d.days.map((x) => x.cost), 0);
    const top = niceMax(peak);
    const active = d.days.filter((x) => x.cost > 0).length;
    const mid = d.days[Math.floor((d.days.length - 1) / 2)];
    const chart = peak > 0 ? `<div class="card"><div class="card-head"><div><h3>Estimated cost per day</h3><div class="sub">Peak ${fmtUsd(peak)} · ${active} of ${d.days.length} days with use</div></div></div>
        <div class="chart-wrap"><div class="yax" aria-hidden="true"><span>${axUsd(top)}</span><span>${axUsd(top / 2)}</span><span>$0</span></div>
        <div class="chart" role="group" aria-label="Estimated cost per day, ${esc(dayLabel(d.days[0].key))} to ${esc(dayLabel(d.days[d.days.length - 1].key))}">${d.days.map((x) => {
    const t2 = `${dayLabel(x.key, { weekday: 'short', month: 'short', day: 'numeric' })}: ${fmtUsd(x.cost)} · ${fmtTok(x.tokens)} tokens · ${x.messages} ${x.messages === 1 ? 'reply' : 'replies'}`;
    return `<div class="hit${x.cost ? '' : ' zero'}" tabindex="0" role="img" aria-label="${esc(t2)}" data-d="${esc(dayLabel(x.key, { weekday: 'short', month: 'short', day: 'numeric' }))}" data-v="${esc(`${fmtUsd(x.cost)} · ${fmtTok(x.tokens)} tokens · ${x.messages} ${x.messages === 1 ? 'reply' : 'replies'}`)}"><div class="bar" style="height:${x.cost ? Math.max((x.cost / top) * 100, 1.5) : 0}%"></div></div>`;
  }).join('')}<div class="tip" aria-hidden="true"></div></div>
        <div class="xax" aria-hidden="true"><span>${esc(dayLabel(d.days[0].key))}</span>${d.days.length > 2 ? `<span>${esc(dayLabel(mid.key))}</span>` : ''}<span>${esc(dayLabel(d.days[d.days.length - 1].key))}</span></div></div></div>` : '';
    body.innerHTML = `<div class="tiles strip" style="margin-top:0">${tiles}</div>
      <div class="u-note">On a subscription you are not billed per token, so the cost shows relative use.</div>
      ${chart}
      <div class="grid2">
        <div class="card"><h3>By project</h3>${table(d.projects, 'Project', (r) => shortPath(r.key))}</div>
        <div class="card"><h3>By model</h3>${table(d.models, 'Model', (r) => esc(String(r.key).replace(/^claude-/, '')))}</div>
      </div>
      <div class="card"><h3>Most expensive sessions</h3>${table(d.topSessions, 'Session', (r) => `${shortPath(r.project)} <span class="sub">${esc(r.session.slice(0, 8))}</span>`)}</div>`;
    const ch = body.querySelector('.chart');
    if (!ch) return;
    const tip = ch.querySelector('.tip');
    const hide = () => { tip.style.display = 'none'; };
    ch.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
    ch.querySelectorAll('.hit').forEach((h) => {
      const show = () => {
        tip.innerHTML = `<b>${esc(h.dataset.d)}</b><span>${esc(h.dataset.v)}</span>`; tip.style.display = 'block';
        const left = h.offsetLeft + h.offsetWidth / 2 - tip.offsetWidth / 2 - ch.scrollLeft;
        tip.style.left = `${Math.min(Math.max(left, 0), ch.clientWidth - tip.offsetWidth) + ch.scrollLeft}px`;
        const bar = h.firstElementChild;
        tip.style.top = `${Math.max(h.offsetTop + h.offsetHeight - bar.offsetHeight - 8, tip.offsetHeight)}px`;
      };
      ['mouseenter', 'focus', 'click'].forEach((ev) => h.addEventListener(ev, show));
      ['mouseleave', 'blur'].forEach((ev) => h.addEventListener(ev, hide));
    });
  }
  load();
}

export function mount(container, api) {
  const VIEWS = [['health', 'Health'], ['usage', 'Usage']];
  let view = 'health';
  try { if (localStorage.getItem('paas-status.view') === 'usage') view = 'usage'; } catch { /* storage blocked */ }
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas">${header('Status', SUB[view], '<span hidden></span>')}
    <div class="subtabs" role="tablist" aria-label="Status views">${VIEWS.map(([k, l]) => `<button type="button" role="tab" id="pst-${k}" aria-controls="psp" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="pane" id="psp" role="tabpanel"></div></div>`;
  const pane = container.querySelector('.pane');
  const actions = container.querySelector('.head .actions');
  const sub = container.querySelector('.head .sub');
  const btns = [...container.querySelectorAll('[role=tab]')];
  const show = (v, focus) => {
    view = v;
    btns.forEach((b) => { const on = b.dataset.v === v; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    pane.setAttribute('aria-labelledby', `pst-${v}`);
    sub.textContent = SUB[v];
    try { localStorage.setItem('paas-status.view', v); } catch { /* storage blocked */ }
    actions.replaceChildren();
    (v === 'usage' ? mountUsage : mountHealth)(pane, api, actions);
  };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => { if (b.dataset.v !== view) show(b.dataset.v); });
    b.addEventListener('keydown', (e) => {
      const j = e.key === 'ArrowRight' ? (i + 1) % btns.length : e.key === 'ArrowLeft' ? (i - 1 + btns.length) % btns.length : e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      show(btns[j].dataset.v, true);
    });
  });
  show(view);
}

export function unmount(container) { container.innerHTML = ''; }
