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

// Users tab (root only): the people on this VM, add / password / lock / remove (data: server.js -> paas-user), and the
// model profiles (paas-model: Models subtab).

const CSS = `
.paas .us-status{margin:0 0 var(--s3)}
.paas .us-acts{display:flex;justify-content:flex-end;align-items:center}
.paas .us-acts .confirm{order:9;flex:1 1 100%;min-width:min(100%,280px);text-align:left}
.paas .btn[hidden]{display:none}
.paas .us-legend{margin-top:var(--s3)}
.paas .us-show{display:inline-flex;align-items:center;gap:var(--s2);font-size:var(--fs-sm);margin:0 0 var(--s3);cursor:pointer}
.paas .us-inline{display:flex;gap:var(--s2) var(--s3);flex-wrap:wrap;align-items:flex-end}
.paas .us-inline .field{margin:0;flex:0 1 280px;min-width:0}
.paas .us-inline .btn{flex:none}
.paas .us-note{flex:1 1 220px;min-width:0;align-self:center}
.paas .form-actions .error,.paas .us-err{font-size:var(--fs-sm);color:var(--c-bad)}
.paas .us-url{font-family:var(--mono);font-size:var(--fs-xs);overflow-wrap:anywhere}
.paas .mo-res>td{background:hsl(var(--muted)/.4)}
.paas .mo-res .table-wrap{max-height:none}
.paas .mo-meta{margin-top:var(--s2)}
.paas .us-out pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.paas .us-out .callout{margin:0 0 var(--s3)}
.paas .field textarea.vm-text{min-height:320px;font:var(--fs-sm)/1.55 var(--mono);tab-size:2}
.paas .vm-file [hidden],.paas .card[hidden]{display:none}
.paas .vm-probs .callout{margin:0 0 var(--s3)}
.paas .vm-probs ul{margin:var(--s1) 0 0;padding-left:var(--s5)}
.paas .vm-swcell{display:flex;gap:var(--s2);align-items:center;justify-content:flex-end;flex-wrap:wrap}
.paas .vm-swcell .confirm{flex:1 1 100%;text-align:left}
.paas .vm-state{min-width:5.5em;text-align:right}
.paas .vm-svc{font-family:var(--mono);font-size:var(--fs-sm);font-weight:500}
.paas .us-person{display:inline-flex;gap:var(--s3);align-items:center;white-space:nowrap;min-width:0}
.paas .us-person b{font-weight:500}
.paas .av{width:28px;height:28px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--spectrum);color:#0B0D1A;font:600 11px/1 var(--font);letter-spacing:.02em;box-shadow:inset 0 0 0 1px rgb(255 255 255/.18)}
.paas .av.off{background:hsl(var(--accent));color:var(--tx2);box-shadow:inset 0 0 0 1px hsl(var(--border))}
.paas .dot{display:inline-flex;align-items:center;gap:var(--s2);font-size:var(--fs-sm);color:var(--tx2);white-space:nowrap}
.paas .dot::before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}
.paas .dot.ok::before{background:var(--c-ok);box-shadow:0 0 0 3px var(--t-ok)}
.paas .dot.warn::before{background:var(--c-warn);border-radius:2px}
.paas .dot.bad::before{background:var(--c-bad);border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%);width:8px;height:8px}
.paas .dot.off::before{background:none;border:1.5px solid var(--c-off)}
.paas .us-tbl th{height:32px;padding-top:0;padding-bottom:0}
.paas .us-tbl td{height:52px;padding-top:var(--s2);padding-bottom:var(--s2)}
.paas .us-tbl tbody tr{transition:background-color .12s}
.paas .us-tbl tbody tr:hover{background:hsl(var(--accent)/.5)}
.paas .us-tbl td.us-actcell{width:1%;white-space:nowrap}
.paas .us-acts{flex-wrap:nowrap;gap:var(--s1)}
.paas .us-acts:has(.confirm){flex-wrap:wrap}
.paas .us-acts:has(.confirm) .us-inl{display:none}
.paas .us-more[aria-expanded=true]{background:hsl(var(--accent));color:hsl(var(--foreground))}
.paas .us-more[aria-busy=true]{opacity:.5;cursor:progress}
@media (hover:hover) and (pointer:fine){
.paas .us-tbl .us-inl{opacity:0;transition:opacity .12s}
.paas .us-tbl tr:hover .us-inl,.paas .us-tbl tr:focus-within .us-inl,.paas .us-tbl .us-inl[aria-busy=true]{opacity:1}}
.paas .us-menu{position:fixed;z-index:50;min-width:200px;padding:var(--s1);border-radius:var(--r-lg);background:hsl(var(--popover));color:hsl(var(--popover-foreground,var(--foreground)));border:1px solid hsl(var(--border));box-shadow:var(--e3);transform-origin:top right;animation:us-pop .18s cubic-bezier(.23,1,.32,1)}
.paas .us-menu[data-up]{transform-origin:bottom right}
@keyframes us-pop{from{opacity:0;transform:scale(.97) translateY(-4px)}}
.paas .us-menu button{display:flex;width:100%;align-items:center;gap:var(--s2);min-height:34px;padding:0 var(--s3) 0 var(--s2);border:0;border-radius:var(--r-md);background:none;color:hsl(var(--foreground));font:400 var(--fs-md)/1 var(--font);text-align:left;cursor:pointer}
.paas .us-menu button .ico{color:var(--tx2)}
.paas .us-menu button:hover,.paas .us-menu button:focus-visible{background:hsl(var(--accent));outline:none}
.paas .us-menu button.bad,.paas .us-menu button.bad .ico{color:var(--c-bad)}
.paas .us-menu button.bad:hover,.paas .us-menu button.bad:focus-visible{background:var(--t-bad)}
.paas .us-menu hr{border:0;border-top:1px solid hsl(var(--border));margin:var(--s1) calc(var(--s1) * -1)}
.paas .us-tbl tr[hidden]{display:none}
.paas .us-list .table-wrap,.paas .mo-list .table-wrap{max-height:none}
.paas .us-find{margin-bottom:var(--s3);max-width:320px}
.paas .us-none{padding:var(--s4) 0;color:var(--tx2);font-size:var(--fs-sm)}
.paas .mo-tbl td{height:56px}
.paas .mo-name{display:flex;gap:var(--s3);align-items:center;min-width:0}
.paas .mo-ic{width:28px;height:28px;border-radius:var(--r-md);flex:none;display:grid;place-items:center;background:hsl(var(--accent));color:var(--tx2)}
.paas .mo-ic .ico{width:15px;height:15px}
.paas .mo-name .tags{margin-top:2px}
.paas .us-url{display:inline-block;max-width:28ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}
.paas .mo-def{padding-bottom:var(--s4);border-bottom:1px solid hsl(var(--border))}
.paas .vm-sum{margin-left:auto}
.paas .vm-err{display:flex;gap:var(--s3);align-items:flex-start}
.paas .vm-err .g{color:var(--c-bad);font-size:13px;line-height:20px}
.paas .vm-err b{display:block;font-size:var(--fs-md)}
.paas .vm-err .sub{max-width:var(--measure)}
.paas .vm-err .btn{margin-top:var(--s3)}
@media (prefers-reduced-motion:reduce){.paas .us-menu{animation-name:us-fade}@keyframes us-fade{from{opacity:0}}}
@media (max-width:640px){
.paas .us-tbl td{height:auto}
.paas .us-tbl td.us-actcell{width:auto}
.paas .us-tbl tr{position:relative}
.paas .us-tbl td[data-label=Person]::before{display:none}
.paas .us-tbl td[data-label=Person]{justify-content:flex-start;padding-right:88px}
.paas .us-tbl td.us-actcell{position:absolute;top:var(--s3);right:0;padding:0}
.paas .us-tbl tr:has(.confirm) td.us-actcell{position:static}
.paas .us-url{max-width:60vw}
.paas .vm-state{min-width:0}
.paas table.rwd td{min-width:0;overflow-wrap:anywhere}
.paas table.rwd td>*{min-width:0}
.paas table.rwd td.us-actcell{justify-content:flex-end}
.paas table.rwd td.us-actcell:empty{display:none}
.paas table.rwd tr.mo-res>td{display:block;text-align:left;padding:var(--s2)}
.paas .us-inline .field,.paas .us-inline .btn{flex:1 1 100%}
}`;

const NAME_RULE = 'Lower-case letters, digits, dot, dash or underscore, up to 32. A local account cannot start with a digit.';
// one compatibility result (paas-model check --json) as table rows; the Status tab has the same renderer
const ms = (n) => (n == null ? '' : n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`);
const checkRows = (r) => {
  if (!r.plain) return callout('bad', `<b>The check did not finish.</b> ${esc(r.error || r.out || 'No answer from the model server.')}`);
  const pl = (ok) => `<span class="pill ${ok ? 'ok' : 'bad'}">${ok ? 'Works' : 'Problem'}</span>`;
  const row = (name, x, detail) => `<tr><td data-label="Check"><b>${name}</b><div class="sub">${esc(x.ok ? detail : x.error || 'Failed')}</div></td><td class="n" data-label="Time">${ms(x.ms)}</td><td data-label="Result">${pl(x.ok)}</td></tr>`;
  return `<div class="table-wrap"><table class="rwd"><tbody>
    ${row('Tool call', r.plain, `The model called a tool${r.plain.input ? `: ${JSON.stringify(r.plain.input)}` : ''}${r.plain.model ? ` · model ${r.plain.model}` : ''}`)}
    ${row('Streaming', r.stream, `${r.stream.events} events streamed and the tool input rebuilt${r.stream.first_byte_ms != null ? ` · first byte after ${ms(r.stream.first_byte_ms)}` : ''}`)}
    <tr><td data-label="Engine"><b>Engine</b><div class="sub">${esc(r.engine_version)}</div></td><td></td><td></td></tr></tbody></table></div>
    <div class="sub mo-meta">${esc(r.url)}${r.has_key ? '' : ' · no key saved'} · checked ${new Date(r.at).toLocaleTimeString()}</div>`;
};
// person status: shape + colour (never colour alone), with the plain-words meaning as a tooltip
const STATE = { Locked: ['warn', 'Cannot sign in until you unlock them'], Active: ['ok', 'Their chat is running now'], Idle: ['off', 'Starts at their next sign-in'] };
const MORE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>';
// initials for the avatar: "john.doe" -> JD, "alice" -> A
const initials = (n) => { const p = String(n).split(/[._-]+/).filter(Boolean); return (p.length > 1 ? p[0][0] + p[1][0] : String(n)[0] || '?').toUpperCase(); };
const usMoreBtn = (label) => `<button type="button" class="icon-btn us-more" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(label)}" title="More actions">${MORE}</button>`;

// usMenu(trigger, items, pick): a small "…" menu under the trigger. items: [key, label, iconName, danger] or '-' for a divider.
// Arrow keys / Home / End move, Enter picks, Escape or Tab or a click outside closes; focus goes back to the trigger.
function usMenu(trigger, items, pick) {
  document.querySelector('.us-menu')?.dispatchEvent(new Event('us-close'));
  const root = trigger.closest('.paas');
  const m = el(`<div class="us-menu" role="menu" aria-label="${esc(trigger.getAttribute('aria-label') || 'Actions')}">${items.map((it) => (it === '-' ? '<hr role="separator">'
    : `<button type="button" role="menuitem" tabindex="-1" data-k="${esc(it[0])}" class="${it[3] ? 'bad' : ''}">${it[2] ? icon(it[2]) : ''}${esc(it[1])}</button>`)).join('')}</div>`);
  // place it under the trigger, right-aligned, flipped up when there is no room (fixed: measured at 0,0 first, so a
  // transformed ancestor that moves the origin is corrected for)
  m.style.cssText = 'left:0;top:0;animation:none';
  root.append(m);
  const t = trigger.getBoundingClientRect();
  const o = m.getBoundingClientRect();
  const up = t.bottom + 4 + o.height > innerHeight - 8 && t.top - 4 - o.height > 8;
  if (up) m.dataset.up = '';
  const x = Math.max(8, Math.min(t.right - o.width, innerWidth - o.width - 8));
  const y = up ? t.top - 4 - o.height : t.bottom + 4;
  m.style.cssText = `left:${x - o.left}px;top:${y - o.top}px`;
  const btns = [...m.querySelectorAll('[role=menuitem]')];
  trigger.setAttribute('aria-expanded', 'true');
  const close = (refocus) => {
    if (!m.isConnected) return;
    m.remove(); trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true); removeEventListener('resize', away); document.removeEventListener('scroll', away, true);
    if (refocus && trigger.isConnected) trigger.focus();
  };
  const outside = (e) => { if (!m.contains(e.target) && !trigger.contains(e.target)) close(false); };
  const away = (e) => { if (!e || !e.target || !m.contains(e.target)) close(false); };
  m.addEventListener('us-close', () => close(false));
  document.addEventListener('pointerdown', outside, true); addEventListener('resize', away); document.addEventListener('scroll', away, true);
  m.addEventListener('keydown', (e) => {
    const i = btns.indexOf(document.activeElement);
    const j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: btns.length - 1 }[e.key];
    if (j !== undefined) { e.preventDefault(); btns[(j + btns.length) % btns.length].focus(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    if (e.key === 'Tab') close(true);
  });
  m.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; close(true); pick(b.dataset.k); });
  btns[0]?.focus();
  return close;
}


export function mount(container, api) {
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas">${header('Users', 'Who can sign in to this VM and which models they use. Each person has their own chats and files; only you (root) see this tab.', '<span class="slot"></span>')}
    <div class="subtabs" role="tablist" aria-label="Users sections"><button type="button" role="tab" id="us-t-people" aria-controls="us-p-people" aria-selected="true" tabindex="0" data-pane="people">People</button><button type="button" role="tab" id="us-t-models" aria-controls="us-p-models" aria-selected="false" tabindex="-1" data-pane="models">Models</button><button type="button" role="tab" id="us-t-vm" aria-controls="us-p-vm" aria-selected="false" tabindex="-1" data-pane="vm">This VM</button></div>
    <div class="us-status"></div>
    <div class="pane-vm" id="us-p-vm" role="tabpanel" aria-labelledby="us-t-vm" hidden></div>
    <div class="pane-models" id="us-p-models" role="tabpanel" aria-labelledby="us-t-models" hidden><div class="mo-form"></div><div class="card"><div class="mo-list">${skeleton('table')}</div></div></div>
    <div class="pane-people" id="us-p-people" role="tabpanel" aria-labelledby="us-t-people"><div class="form-slot"></div><div class="out-slot"></div><div class="card"><div class="us-list">${skeleton('table')}</div></div>
    <form class="card ctx" novalidate><div class="card-head"><div><h3>Chat context window</h3>
      <div class="sub">How many tokens a chat on the regular model holds before Claude summarises it (at about 80–85% of this). Applies to everyone, in the web UI and the terminal, from their next session. Set it no higher than the model behind your gateway accepts; the 1M option in the model picker keeps its own window.</div></div></div>
      <div class="us-inline" style="margin-top:var(--s3)"><div class="field"><label for="f-ctx">Window (tokens)</label><input id="f-ctx" class="f-ctx" inputmode="numeric" placeholder="200000" aria-describedby="f-cst f-cer"></div>
      <button type="submit" class="btn ghost f-cs">Save</button><button type="button" class="btn link f-cd">Use default (200,000)</button></div>
      <div class="sub f-cst" id="f-cst" role="status" style="margin-top:var(--s2)"></div><div class="us-err f-cer" id="f-cer" role="alert"></div></form></div></div>`;
  const head = container.querySelector('.head .actions');
  const addBtn = el(`<button type="button" class="btn add">${icon('plus')}Add person</button>`);
  head.appendChild(addBtn);
  const list = container.querySelector('.us-list');
  const slot = container.querySelector('.form-slot');
  const status = statusLine(container.querySelector('.us-status'));
  const say = (t) => status.say(t);
  const done = (t) => { say(t); toast(t, 'ok'); };
  mountSettings(container, api, say, status);

  async function load() {
    const r = await api.rpc('GET', 'list').catch((e) => ({ out: String(e.message || e) }));
    if (!r.ok) { list.replaceChildren(errorBlock(r.out || 'no answer', load)); return; }
    users = r.users;
    const rows = r.users.map((u) => {
      const label = u.locked ? 'Locked' : u.running ? 'Active' : 'Idle';
      const [cls, tip] = STATE[label];
      const me = u.name === 'root';
      return `<tr data-n="${esc(u.name)}"><td data-label="Person"><span class="us-person"><span class="av${u.locked ? ' off' : ''}" aria-hidden="true">${esc(initials(u.name))}</span><b>${esc(u.name)}</b>${me ? '<span class="tag">You</span>' : ''}</span></td>
      <td data-label="Status"><span class="dot ${cls}" title="${esc(tip)}">${label}</span></td>
      <td data-label="Home folder"><span class="mono small muted">${esc(u.home)}</span></td>
      <td data-label="Settings" class="us-set">${settingsPill(u.name)}</td>
      <td data-label="Brain" class="us-brain"><span class="muted small">…</span></td>
      <td class="us-actcell"><div class="us-acts"><button type="button" class="btn link sm us-inl" data-a="logs" aria-label="Web UI log of ${esc(u.name)}">Logs</button>${usMoreBtn(`More actions for ${u.name}`)}</div></td></tr>`;
    }).join('');
    const find = r.users.length > 8;
    list.innerHTML = `${find ? searchBox('Find a person', query, 'us-find') : ''}<div class="table-wrap"><table class="rwd us-tbl"><thead><tr><th scope="col">Person</th><th scope="col">Status</th><th scope="col">Home folder</th><th scope="col">Settings</th><th scope="col" title="Is each person's brain in step with its git repository?">Brain</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="us-none" hidden></div>`;
    if (r.users.length <= 1) list.appendChild(emptyBlock('Add a person so they can sign in with their own chats and files.', 'Add person', () => addBtn.click(), { icon: 'users', title: 'Nobody else yet' }));
    if (find) { const inp = list.querySelector('.us-find input'); inp.addEventListener('input', () => { query = inp.value; filter(); }); filter(); }
    brainSync();
  }
  // everyone's brain sync (paas-user brain-sync: each person's team brain and VM brains, read from their files)
  const SYNC_STATE = {
    ok: ['ok', 'Synced'], ahead: ['ok', 'Synced, saves not sent'], no_remote: ['ok', 'VM only'], local: ['ok', 'Folder'],
    behind: ['warn', 'Behind'], stale: ['warn', 'Not synced lately'], outdated: ['warn', 'Old version'], local_changes: ['warn', 'Changed by hand'],
    failed: ['bad', 'Sync failed'], missing: ['bad', 'Brain gone'],
  };
  const FAIL = { auth: 'git sign-in refused', unreachable: 'git server unreachable', missing: 'repository not found', conflict: 'conflict', local: 'changed by hand' };
  const ago = (t) => { if (!t) return 'never'; const h = (Date.now() / 1000 - t) / 3600; return h < 1 ? `${Math.max(1, Math.round(h * 60))} min ago` : h < 48 ? `${Math.round(h)} h ago` : `${Math.round(h / 24)} days ago`; };
  async function brainSync() {
    const r = await api.rpc('GET', 'brain-sync').catch(() => null);
    const by = new Map(((r && r.ok && r.users) || []).map((u) => [u.name, u]));
    list.querySelectorAll('tr[data-n]').forEach((tr) => {
      const cell = tr.querySelector('.us-brain');
      const u = by.get(tr.dataset.n);
      if (!cell) return;
      if (!r || !r.ok) { cell.innerHTML = '<span class="muted small">unknown</span>'; return; }
      const parts = [];
      const t = u?.team;
      if (t && t.state && t.state !== 'none') parts.push({ name: t.team, state: t.state, last: t.last_sync, err: t.error, behind: t.behind });
      for (const b of u?.brains || []) parts.push({ name: b.name, state: b.state, last: b.last_sync, err: b.error });
      cell.innerHTML = parts.length ? parts.map((x) => {
        const [cls, label] = SYNC_STATE[x.state] || ['off', x.state];
        const why = x.err ? (FAIL[x.err.kind] || x.err.message || '') : x.state === 'behind' ? `${x.behind} behind` : '';
        const tip = `${x.name}: ${label}${why ? ` (${why})` : ''}; last synced ${ago(x.last)}${x.err?.message ? `\n${x.err.message}` : ''}`;
        return `<span class="dot ${cls}" title="${esc(tip)}">${esc(x.name)} · ${esc(label)}${why && cls !== 'ok' ? ` <span class="small muted">(${esc(why)})</span>` : ''}</span>`;
      }).join('<br>') : '<span class="muted small">No brain</span>';
    });
  }
  let users = [];
  let query = '';
  function filter() {
    const q = query.trim().toLowerCase();
    let n = 0;
    list.querySelectorAll('tr[data-n]').forEach((tr) => { const hit = !q || tr.dataset.n.includes(q); tr.hidden = !hit; n += hit; });
    const none = list.querySelector('.us-none');
    none.hidden = !!n;
    none.textContent = n ? '' : `No one matches “${query.trim()}”.`;
  }
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a], .us-more');
    if (!b || b.closest('.confirm')) return;
    const n = b.closest('tr').dataset.n;
    if (b.dataset.a) { act(n, b.dataset.a, b); return; }
    if (b.getAttribute('aria-expanded') === 'true') { document.querySelector('.us-menu')?.dispatchEvent(new Event('us-close')); return; }
    const u = users.find((x) => x.name === n) || {};
    const items = [['status', 'Status', 'info'], ['logs', 'Logs', 'file'], ['restart', 'Restart web UI', 'refresh']];
    if (n !== 'root') items.push('-', ['passwd', 'Change password', 'key'], [u.locked ? 'unlock' : 'lock', u.locked ? 'Unlock' : 'Lock', u.locked ? 'unlock' : 'lock'], '-', ['remove', 'Remove…', 'trash', true]);
    usMenu(b, items, (k) => act(n, k, b));
  });

  // close a form and put focus back where it makes sense
  const closeForm = (box, back) => { box.innerHTML = ''; (back && back.isConnected ? back : addBtn).focus(); };

  function passwordForm(title, name, back) {
    const adding = !name;
    slot.innerHTML = `<form class="card" novalidate aria-labelledby="f-title"><h3 id="f-title">${esc(title)}</h3><div class="fields" style="margin-top:var(--s3)">
      <div class="field"><label for="f-n">Name</label><input id="f-n" class="f-n" value="${esc(name || '')}" ${adding ? 'required' : 'readonly'} autocomplete="off" autocapitalize="none" spellcheck="false"${adding ? ' aria-describedby="f-n-h"' : ''}>${adding ? `<span class="hint" id="f-n-h">${NAME_RULE}</span>` : ''}</div>
      <div class="field"><label for="f-p">Password</label><input id="f-p" class="f-p" type="password" required autocomplete="new-password" aria-describedby="f-p-h"><span class="hint" id="f-p-h">At least 8 characters, no colons</span></div>
      <div class="field"><label for="f-p2">Repeat password</label><input id="f-p2" class="f-p2" type="password" required autocomplete="new-password"></div></div>
      <label class="us-show"><input type="checkbox" class="f-show"> Show passwords</label>
      <div class="form-actions"><button type="submit" class="btn f-s">${adding ? `${icon('plus')}Add person` : 'Save password'}</button><button type="button" class="btn ghost f-c">Cancel</button><span class="error f-st" role="alert"></span></div></form>`;
    const q = (s) => slot.querySelector(s);
    const err = (t, field) => {
      q('.f-st').textContent = t;
      slot.querySelectorAll('.field').forEach((f) => f.classList.remove('invalid'));
      if (field) { q(field).closest('.field').classList.add('invalid'); q(field).focus(); }
    };
    const cancel = () => closeForm(slot, back);
    q('.f-c').addEventListener('click', cancel);
    q('form').addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); cancel(); } });
    q('.f-show').addEventListener('change', (e) => { q('.f-p').type = q('.f-p2').type = e.target.checked ? 'text' : 'password'; });
    q('form').addEventListener('input', () => { if (q('.f-st').textContent) err(''); });
    q('form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const n = q('.f-n').value.trim();
      const p = q('.f-p').value;
      if (adding && !n) return err('Enter a name.', '.f-n');
      if (adding && !/^[a-z0-9_][a-z0-9_.-]{0,31}$/.test(n)) return err(`Name: ${NAME_RULE}`, '.f-n');
      if (p.length < 8 || /[\r\n:]/.test(p)) return err('The password needs at least 8 characters and no colons.', '.f-p');
      if (p !== q('.f-p2').value) return err('The two passwords are different.', '.f-p2');
      const restore = busy(q('.f-s'), adding ? 'Adding…' : 'Saving…');
      const r = await api.rpc('POST', adding ? 'add' : 'passwd', { name: n, password: p }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (!r.ok) return err(r.out || 'That did not work. Try again.');
      slot.innerHTML = '';
      done(adding ? `Added ${n}. They can sign in now.` : `Password changed for ${n}.`);
      addBtn.focus();
      load();
    });
    slot.scrollIntoView?.({ block: 'nearest' });
    q(adding ? '.f-n' : '.f-p').focus();
  }

  // Status / Logs: the plain text in a card above the table; Close (or Escape) puts focus back on the row's button
  const outSlot = container.querySelector('.out-slot');
  function showOutput(title, sub, text, failed, back) {
    outSlot.innerHTML = `<section class="card us-out" aria-labelledby="us-out-t"><div class="card-head"><div><h3 id="us-out-t">${esc(title)}</h3><div class="sub">${esc(sub)}</div></div>
      <button type="button" class="icon-btn o-c" aria-label="Close ${esc(title)}">${icon('x')}</button></div>
      ${failed ? callout('bad', '<b>The command reported a problem.</b> Its output is below.') : ''}<pre tabindex="0" aria-label="${esc(title)}"></pre></section>`;
    const pre = outSlot.querySelector('pre');
    pre.textContent = text || '(no output)';
    const close = () => { outSlot.innerHTML = ''; if (back?.isConnected) back.focus(); };
    outSlot.querySelector('.o-c').addEventListener('click', close);
    outSlot.querySelector('.us-out').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
    outSlot.scrollIntoView?.({ block: 'nearest' });
    pre.scrollTop = pre.scrollHeight;
    outSlot.querySelector('.o-c').focus();
  }

  async function act(n, a, btn) {
    say('');
    if (a === 'passwd') return passwordForm(`New password for ${n}`, n, btn);
    if (a === 'status' || a === 'logs') {
      const icon1 = btn.classList.contains('us-more');
      const restore = busy(btn, icon1 ? '' : 'Loading…');
      if (icon1) say(`Loading the ${a === 'status' ? 'status' : 'log'} of ${n}…`);
      const r = await api.rpc('POST', a, { name: n, lines: 200 }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (!r.ok && !r.out) return status.error(`Could not load the ${a === 'status' ? 'status' : 'log'} of ${n}. Try again.`);
      // the row was redrawn while loading: put focus back on the same action in the new row
      const back = btn.isConnected ? btn : [...list.querySelectorAll('tr[data-n]')].find((t) => t.dataset.n === n)?.querySelector(icon1 ? '.us-more' : `[data-a="${a}"]`);
      if (icon1) say('');
      return showOutput(a === 'status' ? `Status of ${n}` : `Web UI log of ${n}`, a === 'status' ? 'Their web UI service and account' : 'The last 200 lines, newest at the bottom', r.out, !r.ok, back);
    }
    if (a === 'restart') {
      const c = await confirmInline(btn, { title: `Restart ${n}'s web UI?`, text: n === 'root' ? 'Their open chats reconnect. This page reconnects too.' : 'Their open chats reconnect.', confirmLabel: 'Restart' });
      if (!c.ok) return;
    }
    let deleteHome = false;
    if (a === 'remove') {
      const c = await confirmInline(btn, { title: `Remove ${n}?`, text: 'Their account and web UI are removed. They cannot sign in again.', confirmLabel: 'Remove person', danger: true, checkbox: 'Also delete their home folder (chats, files, notes). This cannot be undone.' });
      if (!c.ok) return;
      deleteHome = c.checked;
    }
    if (a === 'lock') {
      const c = await confirmInline(btn, { title: `Lock ${n}?`, text: 'They cannot sign in until you unlock them. Their files stay.', confirmLabel: 'Lock', danger: true });
      if (!c.ok) return;
    }
    const word = { remove: 'Removing', lock: 'Locking', unlock: 'Unlocking', restart: 'Restarting' }[a] || 'Working on';
    const restore = busy(btn, btn.classList.contains('us-more') ? '' : `${word}…`);
    if (btn.classList.contains('us-more')) say(`${word} ${n}…`);
    const r = await api.rpc('POST', a, { name: n, deleteHome }).catch((x) => ({ out: String(x.message || x) }));
    restore();
    if (r.ok) done(a === 'remove' ? (r.out || `${n} was removed.`) : `${n} ${{ lock: 'is locked', unlock: 'is unlocked', restart: 'web UI restarted; their chats reconnect' }[a]}.`); else status.error(r.out || 'That did not work. Try again.');
    load();
  }

  // the regular model's context window (paas-user context): one value for every account
  const ctx = container.querySelector('.ctx');
  const cin = ctx.querySelector('.f-ctx');
  const cst = ctx.querySelector('.f-cst');
  const cer = ctx.querySelector('.f-cer');
  const ctxErr = (t) => { cer.textContent = t; cin.closest('.field').classList.toggle('invalid', !!t); };
  const showCtx = (r) => { cin.value = r.tokens || ''; cst.textContent = r.tokens ? `Now ${Number(r.tokens).toLocaleString()} tokens.` : 'Now the default, 200,000 tokens.'; ctxErr(''); };
  cin.addEventListener('input', () => ctxErr(''));
  async function saveCtx(tokens, btn) {
    const restore = busy(btn, 'Saving…');
    const r = await api.rpc('POST', 'context', { tokens }).catch((x) => ({ out: String(x.message || x) }));
    restore();
    if (r.ok) { showCtx(r); done('Context window saved. New sessions use it.'); } else ctxErr(r.out || 'Could not save. Try again.');
  }
  ctx.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const n = parseInt(cin.value.replace(/[\s,_]/g, '').replace(/k$/i, '000'), 10);
    if (!(n >= 100000 && n <= 1000000)) { ctxErr('Enter a number between 100,000 and 1,000,000.'); cin.focus(); return; }
    saveCtx(n, ctx.querySelector('.f-cs'));
  });
  ctx.querySelector('.f-cd').addEventListener('click', (e) => saveCtx(null, e.currentTarget));
  cst.textContent = 'Reading the current value…';
  api.rpc('GET', 'context').then((r) => (r.ok ? showCtx(r) : (cst.textContent = '', ctxErr(r.out || 'Could not read the current value.')))).catch(() => { cst.textContent = ''; ctxErr('Could not read the current value.'); });

  addBtn.addEventListener('click', () => (container.querySelector('.pane-models').hidden ? passwordForm('Add a person', '') : modelForm(null)));

  // ---- Models: model profiles (paas-model), the VM default, and a compatibility check per profile ----
  const moList = container.querySelector('.mo-list');
  const moForm = container.querySelector('.mo-form');
  let moLoaded = false;
  let models = { profiles: [], default: null };
  async function loadModels() {
    moLoaded = true;
    const r = await api.rpc('GET', 'models').catch((e) => ({ out: String(e.message || e) }));
    if (!r.ok) { moList.replaceChildren(errorBlock(r.out || 'no answer', loadModels)); return; }
    models = r;
    const opts = `<option value=""${r.default ? '' : ' selected'}>None (this VM's own settings)</option>${r.profiles.map((p) => `<option value="${esc(p.name)}"${p.default ? ' selected' : ''}>${esc(p.label)} (${esc(p.name)})</option>`).join('')}`;
    moList.innerHTML = `<div class="us-inline mo-def"><div class="field"><label for="mo-d">Default model for everyone</label><select id="mo-d" class="mo-d" aria-describedby="mo-d-h">${opts}</select></div>
      <button type="button" class="btn ghost mo-ds">Set default</button><span class="sub us-note" id="mo-d-h">Used by people who have not picked a model. A person's own choice (Status tab) comes first, then their team brain's, then this.</span></div>
      ${r.profiles.length ? `<div class="table-wrap" style="margin-top:var(--s2)"><table class="rwd us-tbl mo-tbl"><thead><tr><th scope="col">Profile</th><th scope="col">Model</th><th scope="col">Server</th><th scope="col">Engine</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>${r.profiles.map((p) => `<tr data-n="${esc(p.name)}">
        <td data-label="Profile"><div class="mo-name"><span class="mo-ic" aria-hidden="true">${icon('box')}</span><div style="min-width:0"><div><b style="font-weight:500">${esc(p.label)}</b> <span class="sub mono">${esc(p.name)}</span></div>${p.default || !p.has_key ? `<div class="tags">${p.default ? '<span class="tag">Default</span>' : ''}${p.has_key ? '' : '<span class="dot warn" title="No API key saved: edit the profile to add one">No key</span>'}</div>` : ''}</div></div></td>
        <td data-label="Model"><div>${esc(p.model)}${p.small_model && p.small_model !== p.model ? `<div class="sub">Small: ${esc(p.small_model)}</div>` : ''}<div class="sub">${p.context ? `${Number(p.context).toLocaleString()} tokens` : 'Default window'}${p.effort ? ` · effort ${esc(p.effort)}` : ''}${p.tool_search ? '' : ' · tool search off'}</div></div></td>
        <td data-label="Server"><span class="us-url" title="${esc(p.base_url)}">${esc(p.base_url)}</span></td><td data-label="Engine">${esc(p.engine === 'omp' ? 'omp' : 'Claude Code')}</td>
        <td class="us-actcell"><div class="us-acts"><button type="button" class="btn link sm us-inl" data-m="check" aria-label="Check ${esc(p.label)}" title="Test a tool call and a streamed reply">Check</button>${usMoreBtn(`More actions for ${p.label}`)}</div></td></tr>
        <tr class="mo-res" data-for="${esc(p.name)}" hidden><td colspan="5" aria-live="polite"></td></tr>`).join('')}</tbody></table></div>`
        : ''}`;
    if (!r.profiles.length) moList.appendChild(emptyBlock('A profile points everyone\'s Claude Code (or the omp engine) at a model server, for example DeepSeek behind LiteLLM.', 'Add profile', () => modelForm(null), { icon: 'box', title: 'No model profiles yet' }));
    moList.querySelector('.mo-ds').addEventListener('click', async (e) => {
      const restore = busy(e.currentTarget, 'Saving…');
      const x = await api.rpc('POST', 'model-default', { name: moList.querySelector('.mo-d').value || null }).catch((y) => ({ out: String(y.message || y) }));
      restore();
      if (x.ok) { done(`${x.out}. Applied for everyone; new chats use it.`); loadModels(); } else status.error(x.out || 'Could not set the default. Try again.');
    });
    moList.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => modelAct(b.closest('tr').dataset.n, b.dataset.m, b)));
    moList.querySelectorAll('.us-more').forEach((b) => b.addEventListener('click', () => {
      if (b.getAttribute('aria-expanded') === 'true') { document.querySelector('.us-menu')?.dispatchEvent(new Event('us-close')); return; }
      const n = b.closest('tr').dataset.n;
      usMenu(b, [['check', 'Check tool calls', 'check'], ['edit', 'Edit', 'edit'], '-', ['remove', 'Remove…', 'trash', true]], (k) => modelAct(n, k, k === 'check' ? b.closest('tr').querySelector('[data-m=check]') : b));
    }));
  }

  async function modelAct(n, a, btn) {
    say('');
    const p = models.profiles.find((x) => x.name === n);
    if (a === 'edit') return modelForm(p, btn);
    if (a === 'check') {
      const tr = [...moList.querySelectorAll('tr.mo-res')].find((x) => x.dataset.for === n);
      tr.hidden = false;
      tr.firstElementChild.innerHTML = `<span class="sub">Checking ${esc(p?.label || n)}: a tool call and a streamed reply. This can take up to a minute…</span>`;
      const restore = busy(btn, 'Checking…');
      const r = await api.rpc('POST', 'model-check', { name: n }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      tr.firstElementChild.innerHTML = checkRows(r);
      return;
    }
    const c = await confirmInline(btn, { title: `Remove ${p?.label || n}?`, text: 'People using it move to their team brain\'s profile or the default.', confirmLabel: 'Remove profile', danger: true });
    if (!c.ok) return;
    const restore = busy(btn, btn.classList.contains('us-more') ? '' : 'Removing…');
    const r = await api.rpc('POST', 'model-remove', { name: n }).catch((x) => ({ out: String(x.message || x) }));
    restore();
    if (r.ok) done(`${p?.label || n} was removed.`); else status.error(r.out || 'Could not remove it. Try again.');
    loadModels();
  }

  function modelForm(p, back) {
    const adding = !p;
    p = p || { engine: 'claude', tool_search: true };
    const opt = (o) => (o ? ' <span class="opt">optional</span>' : '');
    const f = (id, label, v, hint, extra = '', o = false) => `<div class="field"><label for="mf-${id}">${label}${opt(o)}</label><input id="mf-${id}" class="mf-${id}" value="${esc(v ?? '')}" autocomplete="off" spellcheck="false" ${hint ? `aria-describedby="mf-${id}-h"` : ''} ${extra}>${hint ? `<span class="hint" id="mf-${id}-h">${hint}</span>` : ''}</div>`;
    const sel = (id, label, v, options, hint) => `<div class="field"><label for="mf-${id}">${label}</label><select id="mf-${id}" class="mf-${id}">${options.map(([k, t]) => `<option value="${k}"${String(v ?? '') === k ? ' selected' : ''}>${t}</option>`).join('')}</select>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
    moForm.innerHTML = `<form class="card" novalidate aria-labelledby="mf-title"><h3 id="mf-title">${adding ? 'Add a model profile' : `Edit ${esc(p.label || p.name)}`}</h3><div class="fields" style="margin-top:var(--s3)">
      ${f('name', 'Name', p.name, adding ? 'a-z, 0-9, _ and -, for example deepseek-flash' : 'The name cannot change', adding ? 'required autocapitalize="none"' : 'readonly')}
      ${f('label', 'Label', p.label, 'What people see, for example DeepSeek V4.1 Flash')}
      ${sel('engine', 'Engine', p.engine, [['claude', 'Claude Code'], ['omp', 'omp']], 'Which agent runs chats with it')}
      ${f('base_url', 'Server URL', p.base_url, 'A LiteLLM (Anthropic messages API) address, for example http://litellm:4000', 'inputmode="url" required')}
      ${f('model', 'Model', p.model, 'As LiteLLM names it; add [1m] for a 1M window in Claude Code', 'required')}
      ${f('small_model', 'Small model', p.small_model, 'For quick tasks (titles, summaries). Empty uses Model.', '', true)}
      ${f('context', 'Context window (tokens)', p.context, 'When chats get summarised, for example 786432 for a 1M model', 'inputmode="numeric"', true)}
      ${sel('effort', 'Effort', p.effort, [['', 'Engine default'], ['low', 'Low'], ['high', 'High'], ['max', 'Max']])}
      ${sel('tool_search', 'Tool search', String(p.tool_search), [['true', 'On'], ['false', 'Off (server lacks tool_reference)']])}
      ${f('extra_env', 'Extra environment', p.extra_env, 'KEY=VALUE pairs separated by spaces, for example API_TIMEOUT_MS=600000', '', true)}
      <div class="field"><label for="mf-key">API key${adding ? '' : opt(true)}</label><input id="mf-key" class="mf-key" type="password" autocomplete="new-password" aria-describedby="mf-key-h" placeholder="${p.has_key ? 'Saved. Type to replace it.' : ''}"><span class="hint" id="mf-key-h">Stored on the server and never shown again</span></div></div>
      <div class="form-actions"><button type="submit" class="btn mf-s">${adding ? `${icon('plus')}Add profile` : 'Save changes'}</button><button type="button" class="btn ghost mf-c">Cancel</button><span class="error mf-st" role="alert"></span></div></form>`;
    const q = (x) => moForm.querySelector(x);
    const err = (t, field) => {
      q('.mf-st').textContent = t;
      moForm.querySelectorAll('.field').forEach((x) => x.classList.remove('invalid'));
      if (field) { q(field).closest('.field').classList.add('invalid'); q(field).focus(); }
    };
    const cancel = () => closeForm(moForm, back);
    q('.mf-c').addEventListener('click', cancel);
    q('form').addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); cancel(); } });
    q('form').addEventListener('input', () => { if (q('.mf-st').textContent) err(''); });
    q('form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const v = (k) => q(`.mf-${k}`).value.trim();
      const b = { adding, name: v('name'), key: q('.mf-key').value.trim() };
      for (const k of ['label', 'engine', 'base_url', 'model', 'small_model', 'context', 'effort', 'tool_search', 'extra_env']) b[k] = v(k);
      if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(b.name) || b.name === 'default') return err('Name: a-z, 0-9, _ and -, up to 32, starting with a letter or digit.', '.mf-name');
      if (!/^https?:\/\/\S+$/.test(b.base_url)) return err('The server URL starts with http:// or https://.', '.mf-base_url');
      if (!b.model) return err('Enter the model name.', '.mf-model');
      if (b.context && !/^\d+$/.test(b.context)) return err('The context window is a number of tokens.', '.mf-context');
      if (adding && !b.key) return err('Enter the API key (a LiteLLM virtual key or the master key).', '.mf-key');
      const restore = busy(q('.mf-s'), 'Saving…');
      const r = await api.rpc('POST', 'model-save', b).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (!r.ok) return err(r.out || 'Could not save. Try again.');
      moForm.innerHTML = '';
      done(`${r.out}. New chats use it.`);
      addBtn.focus();
      loadModels();
    });
    moForm.scrollIntoView?.({ block: 'nearest' });
    q(adding ? '.mf-name' : '.mf-label').focus();
  }

  // sub-sections: click, or arrow keys / Home / End move between the tabs (roving tabindex)
  const tabs = [...container.querySelectorAll('.subtabs [data-pane]')];
  const show = (t) => {
    tabs.forEach((o) => { const on = o === t; o.setAttribute('aria-selected', String(on)); o.tabIndex = on ? 0 : -1; });
    container.querySelector('.pane-people').hidden = t.dataset.pane !== 'people';
    container.querySelector('.pane-models').hidden = t.dataset.pane !== 'models';
    container.querySelector('.pane-vm').hidden = t.dataset.pane !== 'vm';
    addBtn.hidden = t.dataset.pane === 'vm';
    addBtn.innerHTML = icon('plus') + (t.dataset.pane === 'models' ? 'Add profile' : 'Add person');
    say('');
    if (t.dataset.pane === 'models' && !moLoaded) loadModels();
    if (t.dataset.pane === 'vm' && !vmLoaded) { vmLoaded = true; mountVm(container.querySelector('.pane-vm'), api, say, status); }
  };
  let vmLoaded = false;
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', (e) => {
      const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault();
      const n = tabs[(j + tabs.length) % tabs.length];
      n.focus(); show(n);
    });
  });
  load();
}

export function unmount(container) { container.innerHTML = ''; }

// ---- This VM: paas doctor, the add-ons, and /etc/paas/paas.yaml itself (server/paas). Saving writes the file only
// when it validates, then starts paas-apply.service (it never runs the installer, which would restart this UI) ----
const ADDONS = [
  ['headroom', 'Headroom', 'Smaller model input (lossless profile), in front of the model'],
  ['rtk', 'rtk', 'Shorter shell output for Claude'],
  ['schedule', 'Schedules', 'The Schedule tab\'s clock'],
  ['sandbox', 'Sandbox', 'Claude\'s shell commands in bubblewrap', true],
  ['login_banner', 'Login banner', 'A system card at SSH and console logins', true],
  ['market_server', 'Marketplace on 3443', 'The old read-only Marketplace for other VMs', true],
];
const NEEDS_APPLY = '<span class="tag" title="Finish with paas apply in a terminal; it restarts everyone\'s web UI">Needs paas apply</span>';

function mountVm(pane, api, say, status) {
  pane.innerHTML = `<section class="card" aria-labelledby="vm-h-t"><div class="card-head"><div><h3 id="vm-h-t">Health</h3><div class="sub">What <span class="mono">paas doctor</span> reports for this VM</div></div>
      <span class="vm-sum"></span><button type="button" class="btn ghost sm vm-re">${icon('refresh')}Check again</button></div><div class="vm-health" aria-live="polite">${skeleton('table')}</div></section>
    <section class="card vm-adds" aria-labelledby="vm-a-t"><div class="card-head"><div><h3 id="vm-a-t">Add-ons</h3><div class="sub">Saved in /etc/paas/paas.yaml and applied within a minute. Those that say <b>Needs paas apply</b> finish when you run <span class="mono">paas apply</span> in a terminal (it restarts everyone's web UI).</div></div></div>
      <div class="vm-addons">${skeleton('list')}</div></section>
    <form class="card vm-file" novalidate aria-labelledby="vm-f-t"><div class="card-head"><div><h3 id="vm-f-t">Settings file</h3><div class="sub"><span class="mono">/etc/paas/paas.yaml</span>: everything root sets on this VM (docs/ADMIN.md). Nothing is saved unless the whole file is valid.</div></div></div>
      <p class="sub vm-off" hidden style="margin:0">Shown once this VM's state can be read.</p><div class="field"><label for="vm-text">paas.yaml</label><textarea id="vm-text" class="vm-text" spellcheck="false" autocapitalize="none" autocomplete="off" disabled aria-describedby="vm-st"></textarea></div>
      <div class="vm-probs" role="alert"></div>
      <div class="form-actions"><button type="submit" class="btn vm-save" disabled>Save and apply</button><button type="button" class="btn ghost vm-check" disabled>Check</button><span class="sub vm-st" id="vm-st" role="status"></span></div></form>`;
  const q = (x) => pane.querySelector(x);
  const txt = q('.vm-text');
  const st = (html) => { q('.vm-st').innerHTML = html; };
  const probs = (list) => {
    q('.vm-probs').innerHTML = list && list.length ? callout('bad', `<b>${list.length} problem${list.length > 1 ? 's' : ''}, nothing saved</b><ul>${list.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`) : '';
    txt.closest('.field').classList.toggle('invalid', !!(list && list.length));
  };
  // Check again (in the card head) is the retry
  const failed = (out) => {
    const b = el(`<div class="vm-err" role="alert"><span class="g" aria-hidden="true">\u25B2</span><div><b>Could not read this VM's state</b><div class="sub">${esc(out || 'No answer from paas.')}</div>
      <button type="button" class="btn tonal sm">${icon('refresh')}Try again</button></div></div>`);
    b.querySelector('.btn').addEventListener('click', (e) => { const restore = busy(e.currentTarget, 'Checking…'); load().finally(restore); });
    return b;
  };
  // the file editor only makes sense once the file was read
  // add-ons and the file only make sense once the state was read: hidden until then (one error, not three dead cards)
  const fileShown = (on) => {
    q('.vm-file .field').hidden = q('.vm-file .form-actions').hidden = !on;
    q('.vm-off').hidden = on;
    q('.vm-file').hidden = q('.vm-adds').hidden = !on;
    q('.vm-re').hidden = !on;
  };
  const stateWord = (v) => (v === true ? 'On' : v === false ? 'Off' : 'Not set');

  function health(d) {
    const rows = [['Settings file', d.config && d.config.length ? d.config.join('; ') : 'Valid', !(d.config && d.config.length)]];
    for (const [u, s] of Object.entries(d.services || {})) rows.push([u, s, s === 'active', true]);
    if (d.drift && typeof d.drift === 'object') {
      const people = Object.entries(d.drift.people || {});
      const clean = !d.drift.vm && !people.length;
      rows.push(['People\'s settings', clean ? 'Everyone matches' : `${people.map(([u, n]) => `${u} ${n}`).join(', ')}${d.drift.vm ? `${people.length ? ' · ' : ''}VM ${d.drift.vm}` : ''} (fixed within 15 min)`, clean ? true : 'warn']);
    }
    const pill = (ok) => `<span class="dot ${ok === 'warn' ? 'warn' : ok ? 'ok' : 'bad'}">${ok === 'warn' ? 'Fixing' : ok ? 'OK' : 'Problem'}</span>`;
    const nBad = rows.filter((x) => x[2] !== true).length;
    q('.vm-sum').innerHTML = nBad ? `<span class="pill ${rows.some((x) => !x[2]) ? 'bad' : 'warn'}">${nBad} need${nBad === 1 ? 's' : ''} attention</span>` : `<span class="dot ok">All ${rows.length} OK</span>`;
    return `<div class="table-wrap"><table class="rwd"><thead><tr><th scope="col">Check</th><th scope="col">Detail</th><th scope="col"><span class="sr">Result</span></th></tr></thead><tbody>${rows.map(([a, b, ok, svc]) => `<tr><td data-label="Check"><b class="${svc ? 'vm-svc' : ''}">${esc(a)}</b></td><td data-label="Detail" class="sub">${esc(b)}</td><td data-label="Result">${pill(ok)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function addons(ad) {
    q('.vm-addons').innerHTML = `<div class="table-wrap"><table class="rwd"><tbody>${ADDONS.map(([k, label, sub, inst]) => `<tr><td><div><b>${esc(label)}</b>${inst ? ` ${NEEDS_APPLY}` : ''}<div class="sub">${esc(sub)}</div></div></td>
      <td data-label="${esc(label)}"><div class="vm-swcell"><span class="sub vm-state" id="vm-s-${k}">${stateWord(ad[k])}</span>${switchEl(ad[k] === true, label, `data-k="${k}" aria-describedby="vm-s-${k}"`)}</div></td></tr>`).join('')}</tbody></table></div>`;
    q('.vm-addons').querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => toggle(b, ADDONS.find((x) => x[0] === b.dataset.k))));
  }

  async function toggle(b, [k, label, , inst]) {
    const on = b.getAttribute('aria-checked') !== 'true';
    if (inst) {
      const c = await confirmInline(b, { title: `Turn ${label} ${on ? 'on' : 'off'}?`, text: 'It is saved now and finishes when you run paas apply in a terminal, which restarts everyone\'s web UI.', confirmLabel: on ? 'Turn on' : 'Turn off' });
      if (!c.ok) return;
    }
    const word = q(`#vm-s-${k}`);
    const was = word.textContent;
    b.setAttribute('aria-checked', String(on)); b.disabled = true; b.setAttribute('aria-busy', 'true'); word.textContent = 'Saving…';
    const x = await api.rpc('POST', 'vm-addon', { name: k, on }).catch((e) => ({ out: String(e.message || e) }));
    b.disabled = false; b.removeAttribute('aria-busy');
    if (!x.ok) { b.setAttribute('aria-checked', String(!on)); word.textContent = was; status.error(x.out || `Could not turn ${label} ${on ? 'on' : 'off'}. Try again.`); return; }
    word.textContent = stateWord(on);
    say(x.out); toast(x.out || `${label} ${on ? 'on' : 'off'}`, 'ok');
    load(true);
  }

  // quiet: a refresh after a change (keeps what is on screen until the answer comes)
  async function load(quiet) {
    if (!quiet) { q('.vm-health').innerHTML = skeleton('table'); }
    const r = await api.rpc('GET', 'vm').catch((e) => ({ out: String(e.message || e) }));
    if (!pane.isConnected) return;
    if (!r.ok) {
      if (quiet) return;
      q('.vm-sum').innerHTML = '';
      q('.vm-health').replaceChildren(failed(r.out));
      fileShown(false);
      return;
    }
    fileShown(true);
    q('.vm-health').innerHTML = health(r.doctor || {});
    addons(r.addons || {});
    if (!txt.dataset.dirty) txt.value = r.text || '';
    [txt, q('.vm-check'), q('.vm-save')].forEach((x) => { x.disabled = false; });
    if (!quiet && !txt.dataset.dirty) st('');
  }

  q('.vm-re').addEventListener('click', async (e) => { const restore = busy(e.currentTarget, 'Checking…'); await load(); restore(); });
  txt.addEventListener('input', () => { txt.dataset.dirty = '1'; probs(null); st('Unsaved changes'); });
  q('.vm-check').addEventListener('click', async (e) => {
    const restore = busy(e.currentTarget, 'Checking…');
    const r = await api.rpc('POST', 'vm-check', { text: txt.value }).catch((x) => ({ problems: [String(x.message || x)] }));
    restore();
    probs(r.problems);
    st(r.ok ? `<span class="pill ok">Valid</span> ${txt.dataset.dirty ? 'Not saved yet' : ''}` : '');
  });
  q('.vm-file').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const restore = busy(q('.vm-save'), 'Saving…');
    const r = await api.rpc('POST', 'vm-save', { text: txt.value }).catch((x) => ({ problems: [String(x.message || x)] }));
    restore();
    probs(r.problems);
    if (r.ok) { delete txt.dataset.dirty; const m = r.out || 'Saved; applying now'; st(`<span class="pill ok">Saved</span>`); say(m); toast(m, 'ok'); setTimeout(() => load(true), 4000); }
    else if (!(r.problems && r.problems.length)) { st(''); status.error(r.out || 'Could not save. Try again.'); }
    else { st(''); txt.focus(); }
  });
  load();
}

// ---- Settings (paas-settings): drift per person against what root manages; status cached here so load() can show it
let settingsStatus = null;

// the people table's Settings cell for one person (load() calls this; mountSettings refreshes the cells after a check/fix)
function settingsPill(n) {
  const r = settingsStatus?.people?.[n];
  if (!settingsStatus) return '<span class="sub">…</span>';
  if (!r) return n === 'root' ? '<span class="sub">Not needed</span>' : `<button type="button" class="pill off us-sp" data-sp="${esc(n)}" title="No check has looked at this person yet" aria-label="Settings for ${esc(n)}: not checked yet. Show details">Not checked</button>`;
  const its = r.items || [];
  const [cls, label, tip] = r.error ? ['bad', 'Could not check', r.error]
    : !its.length ? ['ok', 'In sync', 'Same as what root manages']
    : its.some((i) => !i.fix) ? ['bad', 'Needs you', 'Something here cannot be fixed automatically']
    : ['warn', `${its.length} to fix`, 'Fixed automatically within 15 minutes, or now with Fix'];
  return `<button type="button" class="pill ${cls} us-sp${cls === 'ok' ? ' q' : ''}" data-sp="${esc(n)}" title="${esc(tip)}" aria-label="Settings for ${esc(n)}: ${esc(label)}. Show details">${esc(label)}</button>`;
}

const SETTINGS_CSS = `
.paas button.pill{font-family:inherit;cursor:pointer;border:0;white-space:nowrap;min-height:24px}
.paas button.pill:hover{box-shadow:0 0 0 1px currentColor}
.paas button.pill.q{background:none;color:var(--tx2);font-weight:500;font-size:var(--fs-sm);padding:0 6px;margin-left:-6px}
.paas button.pill.q::before{background:var(--c-ok)}
.paas button.pill.q:hover{background:hsl(var(--accent));box-shadow:none;color:hsl(var(--foreground))}
.paas .st-items{list-style:none;margin:var(--s2) 0 0;padding:0;display:flex;flex-direction:column;gap:var(--s2)}
.paas .st-items li{display:flex;gap:var(--s2);align-items:baseline;flex-wrap:wrap}
.paas .st-layer{margin-top:var(--s3);padding-top:var(--s3);border-top:1px solid hsl(var(--border))}
.paas .st-vals{margin:var(--s2) 0 0;font:var(--fs-xs)/1.6 var(--mono);overflow-wrap:anywhere}
.paas .st-sum{margin-top:var(--s3)}
.paas .st-sum:empty{display:none}
@media (max-width:640px){.paas .st .card-head .row{width:100%}.paas .st .card-head .row>.btn{flex:1 1 auto}}`;

function mountSettings(container, api, say, status) {
  const LAYER = { vm: 'VM', brain: 'Team brain', model: 'Model', omp: 'omp' };
  const card = el(`<section class="card st" aria-labelledby="st-title"><style>${SETTINGS_CSS}</style>
    <div class="card-head"><div><h3 id="st-title">Settings for everyone</h3><div class="sub st-at" role="status"></div></div>
      <div class="row"><button type="button" class="btn ghost sm st-check">${icon('refresh')}Check now</button><button type="button" class="btn ghost sm st-fixall" disabled>${icon('check')}Fix all</button></div></div>
    <p class="sub" style="margin:0;max-width:var(--measure)">Settings stack in layers: this VM (managed by you), then the team brain, the model profile and the omp copies, then each person's own MCP servers and skills. When a person's files differ from the first four, that is drift; it is fixed automatically every 15 minutes.</p>
    <div class="st-vm"></div><div class="st-sum"></div><div class="st-det"></div></section>`);
  container.querySelector('.us-list').closest('.card').after(card);
  const q = (s) => card.querySelector(s);
  const list = container.querySelector('.us-list');
  let open = null;
  const rpc = (m, p, b) => api.rpc(m, p, b).catch((e) => ({ ok: false, out: String(e.message || e) }));
  const itemLine = (i) => `<li><span class="tag">${esc(LAYER[i.layer] || i.layer)}</span><span>${esc(i.what)}</span>${i.detail ? `<span class="sub">${esc(i.detail)}</span>` : ''}${i.fix ? '' : '<span class="pill bad">Needs a person</span>'}</li>`;
  const val = (v) => (Array.isArray(v) ? (v.length ? v.join(', ') : '-') : v && typeof v === 'object' ? (Object.keys(v).length ? JSON.stringify(v) : '-') : v == null || v === '' ? '-' : String(v));

  function render() {
    const st = settingsStatus;
    list.querySelectorAll('tr[data-n]').forEach((tr) => { const c = tr.querySelector('.us-set'); if (c) c.innerHTML = settingsPill(tr.dataset.n); });
    if (!st) return;
    q('.st-at').textContent = st.at ? `Last check ${fmtTime(st.at * 1000)}` : 'No check yet. Press Check now.';
    const vm = st.vm || [];
    q('.st-vm').replaceChildren(...(vm.length ? [el(callout('bad', `<b>This VM's own settings differ from what they should be</b><ul class="st-items">${vm.map(itemLine).join('')}</ul>`))] : []));
    const ppl = Object.entries(st.people || {});
    const off = ppl.filter(([, r]) => r.error || (r.items || []).length);
    const fixable = vm.some((i) => i.fix) || off.some(([, r]) => (r.items || []).some((i) => i.fix));
    const fa = q('.st-fixall');
    if (!fa.hasAttribute('aria-busy')) fa.disabled = !fixable;
    fa.title = fixable ? '' : 'Nothing to fix';
    q('.st-sum').innerHTML = !ppl.length ? '' : off.length
      ? `<div class="row">${off.map(([n]) => `<span class="row" style="gap:var(--s2)"><b>${esc(n)}</b>${settingsPill(n)}</span>`).join('')}</div>`
      : `<span class="pill ok">Everyone is in sync (${ppl.length})</span>`;
    if (open) details(open, false);
  }

  async function refresh(method, path, b, btn, label, doneText) {
    const restore = btn ? busy(btn, label) : () => {};
    const r = await rpc(method, path, b);
    restore();
    if (!r.ok) { status.error(r.out || 'The settings check did not answer. Try again.'); render(); return false; }
    if (r.people) settingsStatus = { at: r.at, vm: r.vm || [], people: { ...(b?.name ? settingsStatus?.people : {}), ...r.people } };
    render();
    if (doneText) { say(doneText); toast(doneText, 'ok'); }
    return true;
  }

  async function details(n, focus = true) {
    open = n;
    const det = q('.st-det');
    const r = settingsStatus?.people?.[n] || { items: [] };
    const its = r.items || [];
    det.innerHTML = `<div class="st-layer" role="region" aria-label="Settings for ${esc(n)}"><div class="spread"><div class="row"><h3>${esc(n)}</h3>${settingsPill(n)}</div>
      <div class="row">${its.some((i) => i.fix) ? `<button type="button" class="btn ghost sm st-fix1">${icon('check')}Fix ${esc(n)}</button>` : ''}<button type="button" class="icon-btn st-close" aria-label="Close details for ${esc(n)}">${icon('x')}</button></div></div>
      ${r.error ? `<p class="sub">Could not check: ${esc(r.error)}</p>` : its.length ? `<ul class="st-items">${its.map(itemLine).join('')}</ul>` : '<p class="sub" style="margin:var(--s2) 0 0">Nothing to fix.</p>'}
      <div class="sec-label">Where their settings come from</div><div class="st-layers">${skeleton('list')}</div></div>`;
    const close = () => { open = null; det.innerHTML = ''; list.querySelector(`[data-sp="${n}"]`)?.focus(); };
    det.querySelector('.st-close').addEventListener('click', close);
    det.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open === n) { e.preventDefault(); close(); } });
    det.querySelector('.st-fix1')?.addEventListener('click', (e) => refresh('POST', 'settings-fix', { name: n }, e.currentTarget, 'Fixing…', `Fixed ${n}.`));
    if (focus) { det.scrollIntoView?.({ block: 'nearest' }); det.querySelector('.st-close').focus(); }
    const s = await rpc('POST', 'settings-show', { name: n });
    if (open !== n || !det.isConnected) return;
    const box = det.querySelector('.st-layers');
    if (!box) return;
    if (!s.ok) { box.replaceChildren(errorBlock(s.out || 'no answer', () => details(n, false))); return; }
    box.innerHTML = (s.layers || []).map((L) => {
      const vals = Object.entries(L.values || {}).map(([k, v]) => `<div><b>${esc(k)}:</b> ${esc(val(v))}</div>`).join('');
      const copied = L.copied ? `<div><b>copied into their settings:</b> ${esc(val([...(L.copied.look || []), ...(L.copied.env || [])]))}</div>` : '';
      return `<div class="st-layer"><div class="row"><b>${esc(L.layer === 'personal' ? 'Their own additions' : L.title)}</b>${L.layer === 'personal' ? '<span class="tag">Never drift</span>' : ''}</div>
        <div class="sub">${(L.source || []).map(esc).join(', ')}</div><div class="st-vals">${vals || '-'}${copied}</div></div>`;
    }).join('') || emptyBlock('This person has no settings layers yet.', null, null, { icon: 'settings', title: 'No layers' }).outerHTML;
  }

  list.addEventListener('click', (e) => { const b = e.target.closest('[data-sp]'); if (b) details(b.dataset.sp); });
  q('.st-sum').addEventListener('click', (e) => { const b = e.target.closest('[data-sp]'); if (b) details(b.dataset.sp); });
  q('.st-check').addEventListener('click', (e) => refresh('POST', 'settings-check', null, e.currentTarget, 'Checking…', 'Check done.'));
  q('.st-fixall').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const c = await confirmInline(btn, { title: 'Fix everyone now?', text: 'Re-applies the VM, brain, model and omp layers for each person who drifted. This can take a few minutes.', confirmLabel: 'Fix all' });
    if (c.ok) refresh('POST', 'settings-fix', { all: true }, btn, 'Fixing…', 'Everyone is fixed.');
  });
  q('.st-at').textContent = 'Reading the last check…';
  refresh('GET', 'settings').then((ok) => { if (!ok) q('.st-at').textContent = 'Could not read the last check.'; });
}
