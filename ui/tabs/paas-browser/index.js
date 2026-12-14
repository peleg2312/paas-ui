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
.paas,.paas-modal,.paas-toasts{--e1:0 1px 2px rgb(30 27 75/.06);--e2:0 1px 2px rgb(30 27 75/.06),0 8px 24px -10px rgb(30 27 75/.18);--e3:0 2px 4px rgb(30 27 75/.06),0 24px 56px -16px rgb(30 27 75/.28);--shadow-sm:var(--e1);--shadow-md:var(--e2);
--tonal:color-mix(in srgb,hsl(var(--primary)) 12%,hsl(var(--card)));--tonal-h:color-mix(in srgb,hsl(var(--primary)) 18%,hsl(var(--card)));--tonal-fg:color-mix(in srgb,hsl(var(--primary)) 80%,hsl(var(--foreground)));
--tx2:color-mix(in srgb,hsl(var(--foreground)) 45%,hsl(var(--muted-foreground)));--border-strong:color-mix(in srgb,hsl(var(--foreground)) 14%,hsl(var(--border)));--well:hsl(var(--card));--spectrum:var(--paas-gradient,hsl(var(--primary)))}
.dark .paas,.dark .paas-modal,.dark .paas-toasts{--e1:inset 0 1px 0 rgb(255 255 255/.04);--e2:inset 0 1px 0 rgb(255 255 255/.05),0 10px 30px -12px rgb(0 0 0/.6);--e3:inset 0 1px 0 rgb(255 255 255/.06),0 0 0 1px rgb(0 0 0/.4),0 28px 64px -20px rgb(0 0 0/.75);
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
.paas .card[data-id]:hover,.paas .grid .item:hover{border-color:var(--border-strong);box-shadow:var(--e2)}
.paas .grid .item.have{border-color:hsl(var(--primary));background:var(--tonal)}
.paas .sec-label{margin:32px 0 8px;font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));letter-spacing:.01em}
.paas .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:0 16px;border:1px solid transparent;border-radius:10px;font:600 13.5px/1.4 var(--font);cursor:pointer;color:#0B0D1A;background:var(--spectrum);box-shadow:inset 0 1px 0 rgb(255 255 255/.35),0 6px 16px -8px rgb(129 140 248/.55);transition:filter .12s,background-color .12s,border-color .12s,color .12s,transform .08s var(--ease)}
.dark .paas .btn{box-shadow:inset 0 1px 0 rgb(255 255 255/.35)}
.paas .btn:hover:not(:disabled){filter:brightness(1.06)}
.paas .btn:active:not(:disabled){transform:scale(.98)}
.paas .btn:is(.ghost,.link,.tonal,.danger){box-shadow:none}.paas .btn:is(.ghost,.link,.tonal,.danger):hover:not(:disabled){filter:none}
.paas .btn.tonal{background:var(--tonal);color:var(--tonal-fg);border-color:transparent}
.paas .btn.tonal:hover:not(:disabled){background:var(--tonal-h)}
.paas .btn.ghost{background:none;color:hsl(var(--foreground));border-color:hsl(var(--border));font-weight:500}
.paas .btn.ghost:hover:not(:disabled){background:hsl(var(--accent))}
.paas .btn.link{background:none;border-color:transparent;color:hsl(var(--primary));font-weight:500;padding:0 8px}
.paas .btn.link:hover:not(:disabled){background:hsl(var(--accent))}
.paas .btn.danger{background:none;color:var(--c-bad);border-color:color-mix(in srgb,var(--c-bad) 55%,transparent)}
.paas .btn.danger:hover:not(:disabled){background:var(--t-bad)}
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
.paas :is(.field input,.field select,.field textarea,.search>input):hover:not(:focus):not(:disabled){border-color:var(--tx2)}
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
.paas .seg button:hover{color:hsl(var(--foreground))}
.paas .seg button[aria-pressed=true],.paas .seg button[aria-selected=true]{background:hsl(var(--card));color:hsl(var(--foreground));font-weight:600;box-shadow:var(--e1),inset 0 0 0 1px hsl(var(--border))}
.paas .subtabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid hsl(var(--border));margin-bottom:16px}
.paas .subtabs button{position:relative;flex:none;min-height:40px;padding:0 14px;border:0;background:none;color:var(--tx2);font:500 14px/1.4 var(--font);cursor:pointer;white-space:nowrap;transition:color .12s}
.paas .subtabs button:hover{color:hsl(var(--foreground))}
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
.paas a:not(.btn):hover{text-decoration-color:currentColor}
.paas code,.paas kbd{font:500 .92em/1.4 var(--mono);background:hsl(var(--muted));border-radius:var(--r-sm);padding:1px 6px}
.paas kbd{border:1px solid hsl(var(--border));border-bottom-width:2px}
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
.paas .chip:hover{color:hsl(var(--foreground));border-color:var(--border-strong)}
.paas .chip[aria-pressed=true]{color:var(--tonal-fg);background:var(--tonal);border-color:transparent;font-weight:600}
.paas .divider{height:1px;background:hsl(var(--border));border:0;margin:var(--s4) 0}
.paas .count{display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 6px;border-radius:var(--r-full);background:hsl(var(--accent));color:var(--tx2);font:600 12px/1 var(--font);font-variant-numeric:tabular-nums}
.paas .icon-btn{display:inline-grid;place-items:center;width:32px;height:32px;border-radius:var(--r-md);border:1px solid transparent;background:none;color:var(--tx2);cursor:pointer;transition:background-color .12s,color .12s}
.paas .icon-btn:hover:not(:disabled){background:hsl(var(--accent));color:hsl(var(--foreground))}
.paas .tiles:not(.strip)>.tile.ok{border-color:rgb(var(--ok)/.45)}.paas .tiles:not(.strip)>.tile.warn{border-color:rgb(var(--warn)/.5)}.paas .tiles:not(.strip)>.tile.fail{border-color:rgb(var(--bad)/.5)}
.paas .gauge.warn i{background:var(--c-warn)}.paas .gauge.fail i{background:var(--c-bad)}
.paas-modal{border:1px solid hsl(var(--border));border-radius:14px;padding:0;overflow:hidden;background:hsl(var(--popover));color:hsl(var(--popover-foreground,var(--foreground)));box-shadow:var(--e3);width:min(560px,calc(100vw - 32px));max-height:min(86vh,760px);font:14px/1.5 Inter,ui-sans-serif,system-ui,sans-serif}
.paas-modal[open]{animation:paas-in .24s var(--ease)}
.paas-modal::before{content:'';display:block;height:2px;background:var(--spectrum)}
.paas-modal::backdrop{background:rgb(21 22 31/.32)}
.dark .paas-modal::backdrop{background:rgb(5 6 12/.62)}
.paas-modal .m-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px 14px 24px;border-bottom:1px solid hsl(var(--border))}
.paas-modal .m-head h2{font-size:16px;line-height:22px;letter-spacing:-.008em;margin:0}
.paas-modal .pm-x:hover{background:hsl(var(--accent))}
.paas-modal .m-body{padding:20px 24px;overflow:auto;max-height:calc(min(86vh,760px) - 130px)}
.paas-modal .m-foot{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding:14px 24px;border-top:1px solid hsl(var(--border))}
.paas-toasts{position:fixed;z-index:60;right:16px;bottom:16px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;max-width:min(420px,calc(100vw - 32px))}
.paas-toasts .toast{pointer-events:auto;display:flex;gap:10px;align-items:center;min-height:44px;padding:10px 14px;border-radius:12px;border:1px solid hsl(var(--border));background:hsl(var(--popover));color:hsl(var(--popover-foreground,var(--foreground)));box-shadow:var(--e3);font:400 14px/20px Inter,ui-sans-serif,system-ui,sans-serif;animation:paas-in .18s var(--ease)}
.paas-toasts .toast .tg{flex:none;font-size:11px;line-height:1;color:var(--c,hsl(var(--primary)))}
.paas-toasts .toast.out{opacity:0;transform:translateY(4px);transition:opacity .12s,transform .12s}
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
.paas button.pill{border:0;cursor:pointer;white-space:nowrap;min-height:24px}.paas button.pill:hover{box-shadow:0 0 0 2px hsl(var(--ring)/.3)}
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
function emptyBlock(text, actionLabel, onAction, o = {}) {
  const b = el(`<div class="empty"><span class="ei">${icon(o.icon || 'inbox')}</span>${o.title ? `<span class="et">${esc(o.title)}</span>` : ''}<span>${esc(text)}</span></div>`);
  if (actionLabel && onAction) {
    const a = el(`<button type="button" class="btn tonal">${esc(actionLabel)}</button>`);
    a.addEventListener('click', onAction);
    b.append(a);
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
  const out = () => { t.classList.add('out'); setTimeout(() => t.remove(), 130); };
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

// Browser tab: web apps running on this VM (by port) and files under the home folder, shown through the UI server's
// /preview route (signed-in only; only ports this account listens on). Claude opens pages here with `paas-open`.
const SEEN = 'paas-browser-seen';
const LAST = 'paas-browser-last';
const isSelf = (p) => (/^\/preview\/(\d+)\//.exec(p) || [])[1] === location.port;   // the UI's own port: never worth restoring
const keep = (p) => { if (!isSelf(p)) store.set(LAST, p); };
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } },
};

// what the person types -> /preview/... ("8000/docs", ":8000", "localhost:8000/x", "~/reports/a.html")
export function toPreview(s) {
  s = s.trim();
  if (!s) return null;
  if (s.startsWith('/preview/')) return s;
  const m = /^(?:https?:\/\/)?(?:(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]):|:)?(\d{1,5})(\/.*)?$/.exec(s);
  if (m) return `/preview/${m[1]}${m[2] || '/'}`;
  if (s.startsWith('~')) return `/preview/~/${s.replace(/^~\/?/, '')}`;
  return null;
}
// and back, for the address bar
const toShort = (p) => (p.startsWith('/preview/~/') ? `~/${p.slice(11)}` : p.replace(/^\/preview\/(\d+)/, 'localhost:$1'));

const RECENT = 'paas-browser-recent';
const recent = () => { try { return (JSON.parse(store.get(RECENT)) || []).filter((p) => typeof p === 'string' && !isSelf(p)); } catch { return []; } };
const remember = (p) => { if (!isSelf(p)) store.set(RECENT, JSON.stringify([p, ...recent().filter((x) => x !== p)].slice(0, 6))); };
const portOf = (p) => (/^\/preview\/(\d+)\//.exec(p) || [])[1] || '';

const CSS = `
.paas.pb{height:100%;display:flex;flex-direction:column;gap:var(--s2);padding:var(--s3) var(--s4);max-width:none}
.pb .bar{display:flex;gap:var(--s2);align-items:center}
.pb .navs{display:flex;gap:2px;flex:none}
.pb .navs .icon-btn{width:34px;height:34px}
.pb .navs .icon-btn:disabled{opacity:.4;cursor:default}
.pb [data-b] svg{transform:scaleX(-1)}
.pb .omni{position:relative;flex:1;min-width:0;display:flex;align-items:center;gap:var(--s2);min-height:36px;padding:0 4px 0 var(--s3);background:var(--well);border:1px solid hsl(var(--input));border-radius:var(--r-full);transition:border-color .12s,box-shadow .12s}
.pb .omni:hover:not(:focus-within){border-color:var(--tx2)}
.pb .omni:focus-within{border-color:hsl(var(--ring));box-shadow:0 0 0 3px hsl(var(--ring)/.22)}
.pb .omni>.ico{flex:none;width:15px;height:15px;color:hsl(var(--muted-foreground))}
.pb .omni>.ico.on{color:var(--c-ok)}
.pb .omni input{flex:1;min-width:0;height:34px;border:0;background:none;outline:none;color:inherit;font:var(--fs-sm)/1.4 var(--mono);padding:0}
.pb .omni input::placeholder{color:hsl(var(--muted-foreground)/.85);font-family:var(--font)}
.pb .omni .icon-btn{width:28px;height:28px;border-radius:var(--r-full);flex:none}
.pb .omni .icon-btn .ico{width:15px;height:15px}
.pb .bar>.btn{border-radius:var(--r-full)}
.pb .apps{display:flex;gap:var(--s2);align-items:center;font-size:var(--fs-sm);color:hsl(var(--muted-foreground));min-height:30px}
.pb .apps>.lbl{flex:none;font-weight:600;font-size:var(--fs-xs);letter-spacing:.01em}
.pb .chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center;min-width:0}
.pb .chips .chip{min-height:28px;padding:0 10px;font:500 var(--fs-xs)/1 var(--mono);color:var(--tx2);background:hsl(var(--card))}
.pb .chips .chip .ico{width:13px;height:13px;color:hsl(var(--muted-foreground))}
.pb .chips .none{font-size:var(--fs-xs)}
.pb .dot{width:7px;height:7px;border-radius:50%;flex:none;border:1.5px solid var(--c-off)}
.pb .dot.on{background:var(--c-ok);border-color:var(--c-ok);box-shadow:0 0 0 3px var(--t-ok)}
.pb .live{min-height:0}
.pb:has(.start) .apps{display:none}
.pb .frame{position:relative;flex:1;min-height:240px;border:1px solid hsl(var(--border));border-radius:var(--r-lg);overflow:hidden;background:hsl(var(--card));box-shadow:var(--e1)}
.pb iframe{width:100%;height:100%;border:0;display:block;background:white}
.pb .lb{position:absolute;z-index:2;left:0;right:0;top:0;height:2px;background:var(--spectrum);transform-origin:left;transform:scaleX(0);opacity:0;pointer-events:none}
.pb .frame.loading .lb{opacity:1;animation:pb-load 8s cubic-bezier(.1,.7,.2,1) forwards}
.pb .frame.loaded .lb{opacity:0;transform:scaleX(1);transition:transform .2s ease-out,opacity .3s .2s}
@keyframes pb-load{from{transform:scaleX(0)}to{transform:scaleX(.88)}}
.pb .start{height:100%;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:clamp(24px,8vh,80px) var(--s6) var(--s8);background:radial-gradient(40rem 16rem at 50% -4rem,hsl(var(--primary)/.06),transparent 70%)}
.pb .start>*{width:100%;max-width:560px;flex:none}
.pb .s-hero{display:flex;flex-direction:column;align-items:center;text-align:center;gap:var(--s2);margin-bottom:var(--s6)}
.pb .s-ic{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:hsl(var(--card));border:1px solid hsl(var(--border));box-shadow:var(--e2);color:hsl(var(--primary));margin-bottom:var(--s2)}
.pb .s-ic .ico{width:22px;height:22px}
.pb .s-hero h2{font-size:20px;line-height:26px;letter-spacing:-.015em;text-wrap:balance}
.pb .s-hero p{margin:0;color:var(--tx2);font-size:var(--fs-sm);line-height:20px;max-width:46ch;text-wrap:pretty}
.pb .s-sec{font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));letter-spacing:.01em;margin:var(--s5) 0 var(--s2)}
.pb .s-list{border:1px solid hsl(var(--border));border-radius:var(--r-lg);background:hsl(var(--card));box-shadow:var(--e1);overflow:hidden}
.pb .s-row{display:flex;align-items:center;gap:var(--s3);width:100%;min-height:48px;padding:var(--s2) var(--s4);border:0;border-bottom:1px solid hsl(var(--border));background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color .12s}
.pb .s-row:last-child{border-bottom:0}
.pb .s-row:hover{background:hsl(var(--accent))}
.pb .s-row:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:-2px}
.pb .s-row .fi{flex:none;width:28px;height:28px;border-radius:var(--r-md);display:grid;place-items:center;background:hsl(var(--accent));color:var(--tx2)}
.pb .s-row .fi .ico{width:15px;height:15px}
.pb .s-row .tx{flex:1;min-width:0;display:flex;flex-direction:column}
.pb .s-row .tx b{font:500 var(--fs-sm)/18px var(--mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pb .s-row .tx span{font-size:var(--fs-xs);line-height:16px;color:hsl(var(--muted-foreground))}
.pb .s-row .go{flex:none;color:hsl(var(--muted-foreground));opacity:0;transform:translateX(-2px);transition:opacity .12s,transform .12s}
.pb .s-row:hover .go,.pb .s-row:focus-visible .go{opacity:1;transform:none}
@media (hover:none){.pb .s-row .go{opacity:1;transform:none}}
.pb .s-empty{border:1px dashed var(--border-strong);border-radius:var(--r-lg);padding:var(--s4);font-size:var(--fs-sm);line-height:20px;color:var(--tx2)}
.pb .s-empty b{color:hsl(var(--foreground));font-weight:600;display:block;margin-bottom:2px}
.pb .s-tip{margin-top:var(--s5);font-size:var(--fs-xs);line-height:20px;color:hsl(var(--muted-foreground));text-align:center}
.pb .s-tip code{font-size:11.5px}
.pb kbd{display:inline-block;min-width:20px;height:20px;padding:0 5px;border-radius:5px;font:500 11px/18px var(--font);text-align:center;border:1px solid hsl(var(--border));border-bottom-width:2px;color:var(--tx2);background:hsl(var(--card))}
.pb .cr{display:flex;gap:var(--s2) var(--s3);align-items:center;flex-wrap:wrap;font-size:var(--fs-sm);border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:var(--r-lg);padding:var(--s1) var(--s2) var(--s1) var(--s3);min-height:40px}
.pb .cr[hidden],.pb .howto[hidden]{display:none}
.pb .cr b{font-weight:600}
.pb .cr select{min-height:30px;background:var(--well);border:1px solid hsl(var(--input));border-radius:var(--r-md);padding:var(--s1) var(--s2);color:inherit;font:inherit;max-width:260px}
.pb .cr [data-connect]{margin-left:auto}
.pb .howto{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:var(--r-lg);padding:var(--s3) var(--s4);font-size:var(--fs-sm);box-shadow:var(--e1)}
.pb .howto ol{margin:var(--s2) 0 var(--s3);padding-left:var(--s5);list-style:decimal}
.pb .howto li{margin:2px 0}
.pb .howto pre{white-space:pre-wrap;word-break:break-all;font-size:var(--fs-xs);max-height:120px;margin:0 0 var(--s2)}
@media (pointer:coarse){.pb .navs .icon-btn{width:44px;height:44px}.pb .omni{min-height:44px}.pb .omni input{height:42px}.pb .cr select{min-height:44px}.pb .chips .chip{min-height:36px}}
@media (max-width:760px){.pb .cr select{max-width:100%}}
@media (max-width:560px){.paas.pb{padding:var(--s2) var(--s3)}
.pb .bar{flex-wrap:wrap}.pb .omni{flex:1 1 100%;order:-1}.pb .navs{flex:1 1 auto}
.pb .chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:2px;margin:-2px}
.pb .chips::-webkit-scrollbar{display:none}.pb .chips>*{flex:none}
.pb .start{padding:var(--s6) var(--s4)}.pb .s-hero{margin-bottom:var(--s4)}.pb .s-tip{display:none}}
@media (prefers-reduced-motion:reduce){.pb .frame.loading .lb{animation:none;transform:scaleX(.6)}}`;

// Chrome DevTools plugin: which PC's Chrome this chat drives, a switch between the connected PCs, how to connect one
function chromeBar(box, howto, api, status) {
  let stopped = false;
  let data = null;
  let shown = '';               // what is on screen now: only redraw when it changes (keeps focus and text selection)
  const session = () => api?.context?.session?.id || '';
  function render() {
    if (!data || !data.installed) { box.hidden = true; howto.hidden = true; shown = ''; return; }
    const sig = JSON.stringify([data, session(), howto.hidden]);
    if (sig === shown) return;
    shown = sig;
    const hadFocus = box.contains(document.activeElement) ? (document.activeElement.matches('[data-connect]') ? '[data-connect]' : 'select') : '';
    box.hidden = false;
    const pcs = data.pcs || [];
    const cur = pcs.find((p) => p.port === data.chosen);
    const label = (p) => `${p.pc}${p.user ? ` (${p.user})` : ''}`;
    let line;
    if (data.error) line = `<span class="dot"></span><span><b>Chrome on your PC:</b> <span class="sub">${esc(data.error)}</span></span>`;
    else if (!pcs.length) line = '<span class="dot"></span><span><b>Chrome on your PC:</b> <span class="sub">no PC connected</span></span>';
    else if (!session()) line = `<span class="dot on"></span><span><b>Chrome on your PC:</b> ${pcs.length} connected <span class="sub">· open a chat to choose its PC</span></span>`;
    else {
      line = `<span class="dot ${cur ? 'on' : ''}"></span><label for="pb-pc"><b>Chrome on your PC:</b></label>
        <select id="pb-pc">${cur ? '' : `<option value="">${pcs.length > 1 ? 'Choose your PC…' : 'Not chosen yet'}</option>`}
        ${pcs.map((p) => `<option value="${p.port}" ${p.port === data.chosen ? 'selected' : ''}>${esc(label(p))}</option>`).join('')}</select>
        ${pcs.length === 1 && !cur ? '<span class="sub">(used automatically)</span>' : ''}`;
    }
    box.innerHTML = `${line}<button type="button" class="btn link sm" data-connect aria-controls="pb-howto" aria-expanded="${!howto.hidden}">${howto.hidden ? 'Connect a PC' : 'Hide steps'}</button>`;
    box.querySelector('select')?.addEventListener('change', async (e) => {
      const pc = e.target.value;
      if (!pc) return;
      e.target.disabled = true;
      try {
        const r = await fetch('/preview/_chrome', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ session: session(), pc }) });
        if (!r.ok) throw new Error((await r.json()).error || r.status);
        data.chosen = Number(pc);
        toast(`This chat now uses Chrome on ${label(pcs.find((p) => String(p.port) === pc) || { pc })}`, 'ok');
      } catch (err) { status.error(`Could not switch PC: ${err.message || err}`); }
      shown = ''; render();
    });
    box.querySelector('[data-connect]').addEventListener('click', () => { howto.hidden = !howto.hidden; shown = ''; render(); });
    if (hadFocus) box.querySelector(hadFocus)?.focus();
    howto.innerHTML = `<b>Connect the Chrome on your Windows PC</b>
      <ol><li>Copy the line below and paste it into <b>PowerShell</b> on your PC.</li>
      <li>Sign in with your server password. A separate Chrome window opens (its own empty profile, not your everyday Chrome).</li>
      <li>Keep that PowerShell window open while you work; close it to disconnect. Your PC then appears above.</li></ol>
      <pre>${esc(data.line || '')}</pre><div class="row"><button type="button" class="btn ghost sm" data-copy>${icon('copy')}Copy command</button>
      <span class="sub">Claude may open any site in that Chrome except the hosts your admin blocked.</span></div>`;
    howto.querySelector('[data-copy]').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(data.line || ''); toast('Command copied: paste it into PowerShell on your PC', 'ok'); } catch {
        const range = document.createRange(); range.selectNodeContents(howto.querySelector('pre'));
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range); status.say('Command selected: press Ctrl+C (or Cmd+C) to copy it');
      }
    });
  }
  async function refresh() {
    if (document.hidden) return;
    try { data = await (await fetch(`/preview/_chrome?session=${encodeURIComponent(session())}`, { credentials: 'same-origin', cache: 'no-store' })).json(); } catch { /* signed out: keep the last view */ }
    if (!stopped && !box.querySelector('select:focus')) render();
  }
  let timer = 0;
  const tick = () => refresh().finally(() => { if (!stopped) timer = setTimeout(tick, 5000); });
  const off = api?.onContextChange?.(() => { refresh(); });
  tick();
  return () => { stopped = true; clearTimeout(timer); off?.(); };
}

export function mount(container, api) {
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas pb">
    <h2 class="sr">Browser</h2>
    <div class="bar"><span class="navs"><button type="button" class="icon-btn" data-b disabled title="Back" aria-label="Back">${icon('chevron')}</button><button type="button" class="icon-btn" data-f disabled title="Forward" aria-label="Forward">${icon('chevron')}</button>
      <button type="button" class="icon-btn" data-r title="Reload" aria-label="Reload">${icon('refresh')}</button></span>
      <div class="omni"><span class="kind">${icon('search')}</span>
        <label for="pb-addr" class="sr">Address: a port and path, or a file path</label>
        <input id="pb-addr" type="text" inputmode="url" enterkeyhint="go" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="A port or a file, e.g. 8000/docs or ~/reports/">
        <button type="button" class="icon-btn" data-w title="Open in a new browser tab" aria-label="Open in a new browser tab">${icon('external')}</button></div>
      <button type="button" class="btn" data-go>Open</button></div>
    <div class="stwrap"></div>
    <div class="apps"><span class="lbl" id="pb-apps">Your apps</span><div class="chips" role="group" aria-labelledby="pb-apps"></div></div>
    <div class="cr" hidden></div><div class="howto" id="pb-howto" hidden></div>
    <div class="frame"><div class="lb" aria-hidden="true"></div><div class="start"></div></div></div>`;
  const input = container.querySelector('#pb-addr');
  const kind = container.querySelector('.omni .kind');
  const status = statusLine(container.querySelector('.stwrap'));
  const nav = ['[data-b]', '[data-f]'].map((q) => container.querySelector(q));
  const frameBox = container.querySelector('.frame');
  const chips = container.querySelector('.chips');
  let frame = null;
  let stopped = false;
  let here = '';               // the address of the page on show, for Escape in the address bar
  let herePath = '';
  let running = [];            // ports with an app of this person's listening

  // the little icon at the start of the address bar says what the address is: a running app, an app that is not running, a file
  function drawKind(v) {
    const p = toPreview(v || '');
    const port = p && portOf(p);
    const on = port && running.includes(port);
    const name = !p ? 'search' : port ? 'globe' : 'file';
    const k2 = `${name}|${on}`;
    if (kind.dataset.k === k2) return;
    kind.dataset.k = k2;
    kind.innerHTML = icon(name).replace('class="ico"', `class="ico${on ? ' on' : ''}"`);
    kind.title = !p ? '' : port ? (on ? `An app is running on port ${port}` : `Nothing of yours is running on port ${port} right now`) : 'A file in your home folder';
  }

  const loading = (on) => {
    frameBox.classList.toggle('loading', on);
    frameBox.classList.toggle('loaded', !on);
    if (on) { void frameBox.offsetWidth; }   // restart the bar's animation for a new load
    frameBox.setAttribute('aria-busy', String(on));
  };

  function open(url) {
    const p = toPreview(url);
    if (!p) { status.error('Type a port such as 8000/docs, or a path such as ~/reports/'); input.focus(); return; }
    status.say('');
    if (!frame) {
      frameBox.querySelector('.start').remove();
      frameBox.insertAdjacentHTML('beforeend', '<iframe title="Page preview"></iframe>');
      frame = frameBox.querySelector('iframe');
      nav.forEach((b) => { b.disabled = false; });
      frame.addEventListener('load', () => {     // same origin: follow the page's own navigation in the address bar
        loading(false);
        try {
          const w = frame.contentWindow;
          const l = w.location;
          if (l.pathname.startsWith('/preview/')) {
            herePath = l.pathname + l.search + l.hash;
            here = toShort(herePath);
            if (document.activeElement !== input) { input.value = here; drawKind(here); }
            keep(herePath); remember(herePath); markChips();
          }
          frame.title = `Page preview: ${frame.contentDocument?.title || here}`;
          w.addEventListener('beforeunload', () => loading(true));   // a link clicked inside the page: show the bar again
        } catch { /* left /preview: nothing to show */ }
      });
    }
    loading(true);
    frame.src = p;
    herePath = p;
    here = toShort(p);
    input.value = here;
    drawKind(here);
    keep(p);
    markChips();
  }

  // the chip of the page on show is pressed
  function markChips() {
    const port = portOf(herePath);
    chips.querySelectorAll('[data-u]').forEach((b) => {
      const on = b.dataset.port ? b.dataset.port === port : herePath.startsWith(toPreview(b.dataset.u));
      b.setAttribute('aria-pressed', String(!!(frame && on)));
    });
  }

  // starter content while no page is open: the apps running now, recent pages, what to type
  function drawStart() {
    const box = frameBox.querySelector('.start');
    if (!box) return;
    const rec = recent().filter((p) => !running.some((port) => p === `/preview/${port}/`)).slice(0, 4);
    const sig = JSON.stringify([running, rec]);
    if (box.dataset.sig === sig) return;
    const had = box.contains(document.activeElement) ? document.activeElement.dataset.u : null;
    box.dataset.sig = sig;
    const row = (u, ic, title, sub2, dot) => `<button type="button" class="s-row" data-u="${esc(u)}"><span class="fi">${dot ? '<span class="dot on"></span>' : icon(ic)}</span>
      <span class="tx"><b>${esc(title)}</b><span>${esc(sub2)}</span></span><span class="go">${icon('chevron')}</span></button>`;
    box.innerHTML = `<div class="s-hero"><span class="s-ic">${icon('globe')}</span><h2>Open one of your apps</h2>
      <p>Apps you run on this VM and files in your home folder open right here, signed in as you.</p></div>
      <div class="s-sec">Running now</div>
      ${running.length ? `<div class="s-list">${running.map((p) => row(`${p}/`, 'globe', `localhost:${p}`, 'Running', true)).join('')}</div>`
    : '<div class="s-empty"><b>Nothing running yet</b>Start your app in Shell, or ask Claude in a chat: “start my app and show it in the Browser tab”. It shows up here by itself.</div>'}
      <div class="s-sec">${rec.length ? 'Recent' : 'Files'}</div>
      <div class="s-list">${rec.length ? rec.map((p) => {
    const port = portOf(p);
    return row(toShort(p), port ? 'globe' : 'file', toShort(p), port ? (running.includes(port) ? 'Running' : 'Not running now') : 'File in your home folder');
  }).join('') : row('~/reports/', 'file', '~/reports/', 'Reports and charts Claude saved for you')}</div>
      <div class="s-tip">Type <code>8000/docs</code> or <code>~/reports/</code> in the address bar, then <kbd>Enter</kbd></div>`;
    if (had) box.querySelector(`[data-u="${had}"]`)?.focus();
  }

  let portsSig = null;
  async function ports() {
    let d = {};
    try { d = await (await fetch('/preview/_ports', { credentials: 'same-origin' })).json(); } catch { /* signed out */ }
    if (stopped) return;
    running = (d.ports || []).map(String);
    drawKind(document.activeElement === input ? input.value : here);
    drawStart();
    const last = portOf(store.get(LAST) || '');
    const off = last && !running.includes(last) && last !== location.port ? [last] : [];
    const sig = `${running.join(',')}|${off.join()}`;
    if (sig === portsSig) return;       // same list: leave it (keeps keyboard focus on a chip)
    portsSig = sig;
    const had = chips.contains(document.activeElement) ? document.activeElement.dataset.u : null;
    chips.innerHTML = `${running.map((p) => `<button type="button" class="chip" data-u="${p}/" data-port="${p}" title="Open the app running on port ${p}"><span class="dot on" aria-hidden="true"></span>localhost:${p}<span class="sr"> (running)</span></button>`).join('')}
      ${off.map((p) => `<button type="button" class="chip" data-u="${p}/" data-port="${p}" title="Last opened; nothing of yours is running on port ${p} now"><span class="dot" aria-hidden="true"></span>localhost:${p}<span class="sr"> (not running)</span></button>`).join('')}
      ${running.length ? '' : '<span class="none">No app running</span>'}
      <button type="button" class="chip" data-u="~/reports/" title="Open your reports folder">${icon('file')}~/reports</button>`;
    if (had) chips.querySelector(`[data-u="${had}"]`)?.focus();
    markChips();
  }
  container.addEventListener('click', (e) => {
    const b = e.target.closest('[data-u]');
    if (b && (b.closest('.chips') || b.closest('.start'))) open(b.dataset.u);
  });

  // paas-open (Claude or the person in a terminal) writes the page to open; take each one once
  let ticks = 0;
  async function poll() {
    if (stopped) return;
    if (document.hidden) { setTimeout(poll, 5000); return; }
    if (++ticks % 8 === 0) ports();
    try {
      const d = await (await fetch('/preview/_open', { credentials: 'same-origin', cache: 'no-store' })).json();
      if (!stopped && d.url && d.ts > Number(store.get(SEEN) || 0)) { store.set(SEEN, String(d.ts)); open(d.url); }
    } catch { /* signed out or offline: try again */ }
    setTimeout(poll, 2000);
  }

  const go = () => open(input.value);
  container.querySelector('[data-go]').addEventListener('click', go);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); go(); }
    if (e.key === 'Escape' && input.value !== here) { e.preventDefault(); e.stopPropagation(); input.value = here; drawKind(here); status.say(''); input.select(); }
  });
  input.addEventListener('focus', () => input.select());
  input.addEventListener('input', () => { status.say(''); drawKind(input.value); });
  input.addEventListener('blur', () => drawKind(input.value || here));
  container.querySelector('[data-b]').addEventListener('click', () => { if (frame) { loading(true); frame.contentWindow.history.back(); setTimeout(() => { if (frameBox.classList.contains('loading') && frame.contentDocument?.readyState === 'complete') loading(false); }, 600); } });
  container.querySelector('[data-f]').addEventListener('click', () => { if (frame) { loading(true); frame.contentWindow.history.forward(); setTimeout(() => { if (frameBox.classList.contains('loading') && frame.contentDocument?.readyState === 'complete') loading(false); }, 600); } });
  container.querySelector('[data-r]').addEventListener('click', () => {
    if (frame) { loading(true); frame.contentWindow.location.reload(); }
    portsSig = null; ports();
  });
  container.querySelector('[data-w]').addEventListener('click', () => {
    const p = toPreview(input.value);
    if (!p) { status.error('Type a port such as 8000/docs, or a path such as ~/reports/, then open it in a new tab'); input.focus(); return; }
    window.open(p, '_blank', 'noopener');
  });
  const stopChrome = chromeBar(container.querySelector('.cr'), container.querySelector('.howto'), api, status);
  container._paasStop = () => { stopped = true; stopChrome(); };

  drawStart();
  ports();
  const last = store.get(LAST);
  if (last && !isSelf(last)) open(last);
  poll();
}

export function unmount(container) { container._paasStop?.(); container.innerHTML = ''; }
