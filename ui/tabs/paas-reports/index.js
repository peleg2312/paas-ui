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

// Reports tab: the files Claude saved in ~/reports, newest first and grouped by day, with a preview and download (data: server.js).
// Scheduled runs (Schedule tab) save theirs in ~/reports/scheduled, so they show here too.
const ext = (p) => (p.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
const MIME = { csv: 'text/csv', tsv: 'text/tab-separated-values', md: 'text/markdown', txt: 'text/plain', html: 'text/html', htm: 'text/html', json: 'application/json', svg: 'image/svg+xml',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
const LAST = 'paas-reports:last';
const remember = (v) => { try { v == null ? localStorage.removeItem(LAST) : localStorage.setItem(LAST, v); } catch { /* storage may be blocked */ } };
const recall = () => { try { return localStorage.getItem(LAST); } catch { return null; } };
const isRun = (p) => p.startsWith('scheduled/');
const baseName = (p) => p.split('/').pop();
const dirName = (p) => p.split('/').slice(0, -1).join('/');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const size = (n) => fmtSize(n).replace(' ', ' ');
// file kinds: the icon on the row, the words in the preview header
const KIND = { csv: 'sheet', tsv: 'sheet', xlsx: 'sheet', xls: 'sheet', md: 'doc', txt: 'doc', log: 'doc', pdf: 'pdf',
  json: 'code', yaml: 'code', yml: 'code', xml: 'code', sh: 'code', py: 'code', tf: 'code', html: 'web', htm: 'web',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', svg: 'image', webp: 'image' };
const LABEL = { csv: 'CSV', tsv: 'TSV', xlsx: 'Excel', xls: 'Excel', md: 'Markdown', txt: 'Text', log: 'Log', pdf: 'PDF', json: 'JSON', yaml: 'YAML', yml: 'YAML',
  xml: 'XML', sh: 'Shell script', py: 'Python', tf: 'Terraform', html: 'Web page', htm: 'Web page', svg: 'SVG image' };
const kindLabel = (e) => LABEL[e] || (KIND[e] === 'image' ? `${e.toUpperCase()} image` : e ? `${e.toUpperCase()} file` : 'File');
const OWN_ICONS = {
  sheet: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h8M12 13v4"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  code: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M10 13l-2 2 2 2M14 13l2 2-2 2"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  pdf: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 15h1.5a1.5 1.5 0 0 0 0-3H9v5"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};
const ico = (name) => (OWN_ICONS[name] ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${OWN_ICONS[name]}</svg>` : icon(name));
const typeIcon = (p) => ico(KIND[ext(p)] || 'file');

// "2h ago", "Yesterday", "Dec 3"; the full time goes in the title
function rel(ms) {
  const a = Math.round((Date.now() - ms) / 1000);
  if (a < 60) return 'just now';
  if (a < 3600) return `${Math.round(a / 60)} min ago`;
  if (a < 86400) return `${Math.round(a / 3600)}h ago`;
  if (a < 2 * 86400) return 'Yesterday';
  const d = new Date(ms);
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
}
// the day group a file falls in: Today, Yesterday, a weekday this week, then the date
function dayGroup(ms) {
  const d = new Date(ms); const t = new Date();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(t) - day(d)) / 86400000);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return d.toLocaleDateString([], { weekday: 'long' });
  return d.toLocaleDateString([], { month: 'long', day: 'numeric', ...(d.getFullYear() !== t.getFullYear() ? { year: 'numeric' } : {}) });
}

// one CSV line -> cells (quoted cells may hold commas and doubled quotes)
function cells(line, sep) {
  const out = []; let cur = ''; let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === sep) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}

// a small, safe Markdown renderer: everything is escaped first; links only to http(s) and mailto
function inline(s) {
  const codes = [];
  let h = esc(s).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  h = h.replace(/\[([^\]]+)\]\(((?:https?:|mailto:)[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/(^|\W)_([^_\s][^_]*)_(?=\W|$)/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>');
  return h.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
}
function markdown(src) {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;
  const isTableSep = (l) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
  const row = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*```/.test(l)) {
      const buf = []; i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
      i++; out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue;
    }
    let m;
    if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) { const n = Math.min(m[1].length + 1, 6); out.push(`<h${n}>${inline(m[2].replace(/\s#+\s*$/, ''))}</h${n}>`); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (l.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const head = row(l); i += 2;
      const body = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) body.push(row(lines[i++]));
      const num = (c) => /^[-+]?[$€£]?[\d,.]+%?$/.test(c);
      out.push(`<div class="table-wrap"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td${num(c) ? ' class="n"' : ''}>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^\s*>/.test(l)) {
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push(`<blockquote>${markdown(buf.join('\n'))}</blockquote>`); continue;
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d/.test(l);
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        let it = lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, '');
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) it += ` ${lines[i++].trim()}`;
        const task = /^\[([ xX])\]\s+/.exec(it);
        items.push(task ? `<li class="task"><input type="checkbox" disabled${task[1] !== ' ' ? ' checked' : ''} aria-label="${task[1] !== ' ' ? 'Done' : 'Not done'}"> ${inline(it.slice(task[0].length))}</li>` : `<li>${inline(it)}</li>`);
      }
      out.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^\s*(```|#{1,6}\s|>|([-*+]|\d+[.)])\s+)/.test(lines[i]) && !(lines[i].includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1]))) buf.push(lines[i++].trim());
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out.join('\n');
}

// the app's top tab with this name (outside the tab plugins), clicked; false when there is none
function goTab(name) {
  const t = [...document.querySelectorAll('[role=tablist] [role=tab]')].find((e) => !e.closest('.paas')
    && [(e.innerText || '').trim(), e.getAttribute('aria-label'), e.getAttribute('title')].includes(name));
  if (t) t.click();
  return !!t;
}

const CSS = `
.pr [hidden]{display:none!important}
.paas.pr{height:100%;display:flex;flex-direction:column}
.pr .toolbar{margin-bottom:var(--s3)}
.pr .toolbar .search{flex:1 1 260px;max-width:420px}
.pr .search kbd{position:absolute;right:8px;top:50%;transform:translateY(-50%);min-width:20px;height:20px;padding:0 5px;border-radius:5px;font:500 11px/18px var(--font);color:var(--tx2);background:hsl(var(--card));text-align:center;pointer-events:none}
.pr .search input:focus~kbd,.pr .search input:not(:placeholder-shown)~kbd{display:none}
.pr .toolbar .stl{margin-left:auto;font-size:var(--fs-xs);font-variant-numeric:tabular-nums}
.pr .split{display:grid;grid-template-columns:minmax(300px,400px) minmax(0,1fr);gap:var(--s4);flex:1;min-height:min(64vh,560px)}
.pr .rl,.pr .view{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:var(--r-lg);overflow:auto;min-height:0;min-width:0;box-shadow:var(--e1)}
.pr .view{display:flex;flex-direction:column}
.pr .grp{position:sticky;top:0;z-index:1;padding:10px var(--s4) 6px;font:600 12px/16px var(--font);color:hsl(var(--muted-foreground));background:hsl(var(--card));border-bottom:1px solid hsl(var(--border))}
.pr .ri{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;border-bottom:1px solid hsl(var(--border));transition:background-color .12s}
.pr .ri:last-child{border-bottom:0}
@media (hover:hover) and (pointer:fine){.pr .ri:hover{background:color-mix(in srgb,hsl(var(--accent)) 60%,transparent)}}
.pr .ri[aria-current=true]{background:var(--tonal)}
.pr .rmain{display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:var(--s3);align-items:center;min-height:56px;padding:var(--s2) 0 var(--s2) var(--s4);background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;min-width:0}
.pr .rmain:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:-2px;border-radius:var(--r-md)}
.pr .tile32{width:32px;height:32px;border-radius:var(--r-md);background:hsl(var(--accent));color:var(--tx2);display:grid;place-items:center;flex:none}
.pr .ri[aria-current=true] .tile32{background:hsl(var(--card));color:hsl(var(--primary))}
.pr .rn{display:flex;flex-direction:column;gap:2px;min-width:0}
.pr .rn .n{font-size:14px;line-height:20px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pr .ri[aria-current=true] .rn .n{font-weight:600}
.pr .rn .m{display:flex;gap:6px;align-items:center;font-size:12px;line-height:16px;color:hsl(var(--muted-foreground));min-width:0;white-space:nowrap}
.pr .rn .m .src{overflow:hidden;text-overflow:ellipsis}
.pr .rn .m .run{display:inline-flex;gap:4px;align-items:center}.pr .rn .m .run .ico{width:12px;height:12px}
.pr .sz{font-size:12px;line-height:16px;color:hsl(var(--muted-foreground));font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap;min-width:56px}
.pr .ri .icon-btn{margin:0 var(--s2) 0 var(--s1)}
.pr .icon-btn .ico{width:16px;height:16px}
.pr .rl>.empty,.pr .nores{padding:var(--s6) var(--s4);margin:0}
.pr .nores{font-size:13px;color:var(--tx2)}
.pr .nores .btn{margin-left:4px;padding:0 4px;min-height:0}
.pr .rsk{margin:0;padding:0;gap:0}
.pr .rsk>div{display:flex;gap:var(--s3);align-items:center;height:56px;padding:0 var(--s4);border-bottom:1px solid hsl(var(--border))}
.pr .rsk .a{width:32px;height:32px;flex:none}.pr .rsk .b{height:12px;width:58%}.pr .rsk .c{height:10px;width:34%;margin-top:8px}
/* preview */
.pr .vh{display:flex;gap:var(--s2) var(--s3);align-items:center;padding:var(--s3) var(--s4);border-bottom:1px solid hsl(var(--border));position:sticky;top:0;z-index:2;background:hsl(var(--card))}
.pr .vh .t{flex:1 1 auto;min-width:0}
.pr .vh .n{font-size:15px;line-height:20px;font-weight:600;letter-spacing:-.008em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pr .vh .sub{font-size:12px;line-height:16px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pr .vh .acts{display:flex;gap:var(--s2);align-items:center;flex:none}
.pr .vh .seg button{min-height:26px;padding:0 10px;font-size:12.5px}
.pr .back{display:none}
.pr .vbody{padding:var(--s5) var(--s6);flex:1;min-height:0}
.pr .vbody.flush{padding:0}
.pr .vbody pre{margin:0;white-space:pre-wrap;word-break:break-word;max-height:none;background:none;border:0;padding:0;font:12.5px/1.65 var(--mono)}
.pr .vbody .callout{margin-top:0}
.pr .vfoot{padding:var(--s2) var(--s4);border-top:1px solid hsl(var(--border));font-size:12px;color:hsl(var(--muted-foreground));font-variant-numeric:tabular-nums}
.pr .csv .table-wrap{max-height:none;overflow:visible}
.pr .csv table{font-size:13px}
.pr .csv th{top:0}
.pr .csv td,.pr .csv th{padding:7px 12px;white-space:nowrap;max-width:360px;overflow:hidden;text-overflow:ellipsis}
.pr .csv td.n{text-align:right}
.pr .csv tbody tr:nth-child(even) td{background:color-mix(in srgb,hsl(var(--accent)) 35%,transparent)}
/* HTML reports are written for a white page, in both themes */
.pr iframe{display:block;width:100%;height:100%;min-height:60vh;border:0;background:white}
.pr .imgwell{display:grid;place-items:center;min-height:100%;padding:var(--s6);background:repeating-conic-gradient(color-mix(in srgb,hsl(var(--accent)) 55%,transparent) 0 25%,transparent 0 50%) 0 0/16px 16px}
.pr .imgwell img{max-width:100%;max-height:70vh;border-radius:var(--r-md);box-shadow:var(--e2);background:white}
.pr object{display:block;width:100%;height:100%;min-height:70vh;border:0}
.pr .none{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:var(--s10) var(--s6);color:var(--tx2);font-size:13px}
.pr .none .ei{width:40px;height:40px;border-radius:12px;background:hsl(var(--card));border:1px solid hsl(var(--border));box-shadow:var(--e1);display:grid;place-items:center;margin-bottom:8px}
.pr .none .ei svg{width:20px;height:20px}
.pr .none .et{font-size:15px;line-height:20px;font-weight:600;color:hsl(var(--foreground))}
.pr .none .btn{margin-top:10px}
/* rendered Markdown */
.pr .md{max-width:var(--measure);font-size:14.5px;line-height:1.65;color:hsl(var(--foreground))}
.pr .md>:first-child{margin-top:0}
.pr .md h2,.pr .md h3,.pr .md h4,.pr .md h5,.pr .md h6{margin:1.6em 0 .5em;letter-spacing:-.01em;text-wrap:balance}
.pr .md h2{font-size:20px;line-height:26px}.pr .md h3{font-size:16px;line-height:22px}.pr .md h4,.pr .md h5,.pr .md h6{font-size:14px;line-height:20px}
.pr .md p{margin:0 0 .9em;text-wrap:pretty}
.pr .md ul,.pr .md ol{margin:0 0 .9em;padding-left:1.4em}.pr .md ul{list-style:disc}.pr .md ol{list-style:decimal}.pr .md li{margin:.2em 0}.pr .md li::marker{color:hsl(var(--muted-foreground))}
.pr .md li.task{list-style:none;margin-left:-1.4em}.pr .md li.task input{margin:0 6px 0 0;vertical-align:-2px;accent-color:hsl(var(--primary))}
.pr .md blockquote{margin:0 0 .9em;padding:2px 0 2px 14px;border-left:2px solid hsl(var(--border));color:var(--tx2)}
.pr .md hr{border:0;height:1px;background:hsl(var(--border));margin:1.6em 0}
.pr .md pre{font:12.5px/1.6 var(--mono);background:hsl(var(--accent));border:1px solid hsl(var(--border));border-radius:var(--r);padding:var(--s3) var(--s4);margin:0 0 .9em;overflow:auto;white-space:pre}
.pr .md code{font-size:12.5px;background:hsl(var(--accent))}
.pr .md .table-wrap{margin:0 0 1em;border:1px solid hsl(var(--border));border-radius:var(--r);max-height:none}
.pr .md table{font-size:13px}.pr .md td.n{text-align:right}
@media (max-width:760px){
.paas.pr{height:auto}
.pr .split{grid-template-columns:1fr;min-height:0}
.pr.open .rl,.pr.open .toolbar{display:none}.pr:not(.open) .view{display:none}
.pr.open .back{display:inline-grid}
.pr .vh{flex-wrap:wrap}.pr .vh>.tile32{display:none}.pr .vh .t{flex-basis:calc(100% - 56px)}.pr .vh .acts{width:100%;justify-content:flex-end}
.pr .vbody{padding:var(--s4)}
.pr .toolbar .search{max-width:none}.pr .toolbar .stl{display:none}}
@media (pointer:coarse){.pr .icon-btn{width:44px;height:44px}}`;

export function mount(container, api) {
  let files = [];
  let root = '';         // the reports folder as the server sees it (absolute), for the download route
  let selected = null;
  let kind = 'all';      // all | runs | other
  let loaded = false;
  let objUrl = '';       // the blob URL of the open image or PDF, let go when another opens
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas pr">${header('Reports', 'Files Claude saved for you: exports you asked for in chat, and the results of scheduled runs.', `<button type="button" class="btn ghost" data-r>${icon('refresh')}Refresh</button>`)}
    <div class="toolbar" hidden><label class="search">${icon('search')}<span class="sr">Search reports</span><input type="search" placeholder="Search reports" autocomplete="off" aria-keyshortcuts="/"><kbd aria-hidden="true">/</kbd></label>
      <div class="seg" role="group" aria-label="Show" hidden><button type="button" data-k="all" aria-pressed="true">All</button><button type="button" data-k="runs" aria-pressed="false">Scheduled runs</button><button type="button" data-k="other" aria-pressed="false">Other files</button></div>
      <div class="stl muted" aria-live="polite"></div></div>
    <div data-empty></div>
    <div class="split"><div class="rl" role="list" aria-label="Reports"></div><div class="view" tabindex="-1" aria-label="Preview"></div></div></div>`;
  const rootEl = container.querySelector('.pr');
  const listEl = rootEl.querySelector('.rl');
  const viewEl = rootEl.querySelector('.view');
  const toolbar = rootEl.querySelector('.toolbar');
  const seg = rootEl.querySelector('.seg');
  const emptyEl = rootEl.querySelector('[data-empty]');
  const split = rootEl.querySelector('.split');
  const filter = toolbar.querySelector('input');
  const refreshBtn = rootEl.querySelector('[data-r]');
  const countEl = toolbar.querySelector('.stl');
  const wide = () => !matchMedia('(max-width:760px)').matches;
  const placeholder = () => { viewEl.innerHTML = `<div class="none"><span class="ei">${icon('file')}</span><span class="et">Nothing open</span><span>Choose a report in the list to preview it here.</span></div>`; };
  placeholder();
  // nothing for the first 200 ms, then rows shaped like the list
  setTimeout(() => { if (!loaded) listEl.innerHTML = `<div class="skel rsk" role="status" aria-busy="true"><span class="sr">Loading reports</span>${'<div><i class="a"></i><span class="grow"><i class="b"></i><i class="c"></i></span></div>'.repeat(6)}</div>`; }, 200);

  function renderList() {
    // no files at all: one first-use state for the whole page instead of two empty boxes
    if (!files.length) {
      toolbar.hidden = true; split.hidden = true;
      const b = el(`<div class="none" style="padding:var(--s2) 0 0"><span class="ei">${icon('inbox')}</span><span class="et">No reports yet</span>
        <span style="max-width:58ch">Files Claude saves for you show up here: exports you ask for in chat, such as “save this as CSV” or “make it an Excel file”, and the results of scheduled runs.</span>
        <button type="button" class="btn tonal" data-go>${ico('clock')}Set up a schedule</button></div>`);
      b.querySelector('[data-go]').addEventListener('click', () => { if (!goTab('Schedule')) toast('Open the Schedule tab to set one up', ''); });
      emptyEl.replaceChildren(b);
      return;
    }
    emptyEl.replaceChildren(); toolbar.hidden = false; split.hidden = false;
    seg.hidden = !files.some((f) => isRun(f.path)) || files.every((f) => isRun(f.path));
    if (seg.hidden) kind = 'all';
    seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === kind)));
    const q = filter.value.trim().toLowerCase();
    const shown = files.filter((f) => f.path.toLowerCase().includes(q) && (kind === 'all' || (kind === 'runs') === isRun(f.path)));
    countEl.textContent = shown.length === files.length ? plural(files.length, 'file') : `${shown.length} of ${plural(files.length, 'file')}`;
    if (!shown.length) {
      listEl.innerHTML = `<p class="nores">${q ? `No matches for “${esc(filter.value.trim())}”.` : 'No files of this kind.'}<button type="button" class="btn link sm" data-clear>Clear filters</button></p>`;
      listEl.querySelector('[data-clear]').addEventListener('click', () => { filter.value = ''; kind = 'all'; renderList(); filter.focus(); });
      return;
    }
    let group = '';
    listEl.innerHTML = shown.map((f) => {
      const g = dayGroup(f.mtime);
      const head = g !== group ? `<div class="grp" role="presentation">${esc(g)}</div>` : '';
      group = g;
      const dir = dirName(f.path);
      const src = isRun(f.path) ? `<span class="run">${ico('clock')}Scheduled run</span>` : dir ? `<span class="src" title="in ${esc(dir)}">${esc(dir)}</span>` : `<span>${esc(kindLabel(ext(f.path)))}</span>`;
      return `${head}<div class="ri" role="listitem" aria-current="${f.path === selected ? 'true' : 'false'}" data-p="${esc(f.path)}">
        <button type="button" class="rmain" title="${esc(f.path)}"><span class="tile32">${typeIcon(f.path)}</span>
          <span class="rn"><span class="n">${esc(baseName(f.path))}</span><span class="m">${src}<span aria-hidden="true">·</span><time datetime="${new Date(f.mtime).toISOString()}" title="${esc(fmtTime(f.mtime))}">${esc(rel(f.mtime))}</time></span></span>
          <span class="sz">${esc(size(f.size))}</span></button>
        <button type="button" class="icon-btn" data-dl aria-label="Download ${esc(baseName(f.path))}" title="Download">${icon('download')}</button></div>`;
    }).join('');
    listEl.querySelectorAll('.rmain').forEach((b) => b.addEventListener('click', () => open(b.closest('.ri').dataset.p)));
    listEl.querySelectorAll('[data-dl]').forEach((b) => b.addEventListener('click', () => { void save(b.closest('.ri').dataset.p, null, b); }));
  }

  // up/down/home/end move between reports in the list; on a wide screen the preview follows
  listEl.addEventListener('keydown', (e) => {
    const items = [...listEl.querySelectorAll('.rmain')];
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    const b = items[Math.max(0, Math.min(items.length - 1, to))];
    b.focus();
    if (wide()) open(b.closest('.ri').dataset.p, true);
  });
  // "/" jumps to search, as in the rest of the app
  const onKey = (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || toolbar.hidden || !container.isConnected || !container.offsetParent) return;
    if (e.target.closest?.('input,textarea,select,[contenteditable=""],[contenteditable=true]')) return;
    e.preventDefault(); filter.focus();
  };
  document.addEventListener('keydown', onKey);

  async function load(manual) {
    const restore = manual === true ? busy(refreshBtn, 'Refreshing…') : () => {};
    const before = files.length;
    try {
      const d = await api.rpc('GET', 'list');
      files = d.files; root = d.root || '';
    } catch (e) {
      loaded = true;
      toolbar.hidden = true; split.hidden = true;
      emptyEl.replaceChildren(errorBlock(e.message || e, () => load(true)));
      return false;
    } finally { restore(); }
    loaded = true;
    renderList();
    if (manual === true) {
      const n = files.length - before;
      toast(n > 0 ? `${plural(n, 'new report')}` : 'Up to date: no new reports', 'ok');
    }
    return true;
  }

  const blobOf = (d) => {
    const type = MIME[ext(d.name)] || 'application/octet-stream';
    if (d.encoding === 'utf8') return new Blob([d.data], { type });
    const bin = atob(d.data);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type });
  };

  // Download through the UI's streaming route (/api/paas/download: any size, straight to disk), by the folder's real
  // path when the server told it (a reports folder set elsewhere with PAAS_REPORTS_DIR works too), else ~/reports;
  // the copy already loaded for the preview is the fallback, then the file read through this tab's own server
  async function save(p, loaded0, btn) {
    const restore = btn ? busy(btn) : () => {};
    try {
      let token = null;
      try { token = localStorage.getItem('auth-token'); } catch { /* storage blocked */ }
      let why = 'the server could not be reached';
      const tries = [...new Set([root && `${root.replace(/\/+$/, '')}/${p}`, `~/reports/${p}`].filter(Boolean))];
      for (const path of tries) {
        try {
          const r = await fetch(`/api/paas/download/prepare?path=${encodeURIComponent(path)}`, { cache: 'no-store', headers: token ? { Authorization: `Bearer ${token}` } : {} });
          const d = await r.json().catch(() => ({}));
          if (r.ok && d.url) {
            const a = document.createElement('a');
            a.href = d.url; a.download = d.name; a.hidden = true;
            document.body.appendChild(a); a.click(); a.remove();
            return toast(`Downloading ${d.name} (${fmtSize(d.size)})`, 'ok');
          }
          why = d.message || `the server answered ${r.status}`;
        } catch { /* try the next way */ }
      }
      let d = loaded0;
      if (!d) { try { d = await api.rpc('GET', `file?path=${encodeURIComponent(p)}`); } catch { /* over 25 MB or gone */ } }
      if (!d?.name) return toast(`Could not download ${baseName(p)}: ${why}`, 'bad', 8000);
      const url = URL.createObjectURL(blobOf(d));
      const a = document.createElement('a');
      a.href = url; a.download = d.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast(`Downloaded ${d.name} (${fmtSize(d.size)})`, 'ok');
    } finally { if (btn?.isConnected) restore(); }
  }

  const backBtn = `<button type="button" class="icon-btn back" data-b aria-label="All reports">${ico('back')}</button>`;
  const titleOf = (p, f) => `<span class="tile32">${typeIcon(p)}</span><div class="t"><div class="n" title="${esc(p)}">${esc(baseName(p))}</div><div class="sub">${esc(kindLabel(ext(p)))}${f ? ` · ${esc(size(f.size))} · <time title="${esc(fmtTime(f.mtime))}">${esc(fmtTime(f.mtime))}</time>` : ''}${isRun(p) ? ' · Scheduled run' : dirName(p) ? ` · in ${esc(dirName(p))}` : ''}</div></div>`;
  function wireBack() {
    viewEl.querySelector('[data-b]')?.addEventListener('click', () => {
      rootEl.classList.remove('open');
      listEl.querySelector('.ri[aria-current=true] .rmain')?.focus();
    });
  }

  function csvView(d, e) {
    const all = d.data.split(/\r?\n/).filter(Boolean);
    const rows = all.slice(0, 501).map((l) => cells(l, e === 'tsv' ? '\t' : ','));
    const cols = Math.max(...rows.map((r) => r.length));
    const num = rows.length > 1 ? Array.from({ length: cols }, (_, c) => rows.slice(1).every((r) => !r[c] || /^[-+]?[$€£]?[\d,. ]+%?$/.test(r[c].trim()))) : [];
    const body = `<div class="csv"><div class="table-wrap"><table><thead><tr>${(rows[0] || []).map((c, i) => `<th${num[i] ? ' class="n"' : ''} title="${esc(c)}">${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows.slice(1).map((r) => `<tr>${r.map((c, i) => `<td${num[i] ? ' class="n"' : ''} title="${esc(c)}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    const foot = `${all.length > 501 ? `First 500 of ${(all.length - 1).toLocaleString()} rows. Download it to see them all.` : plural(Math.max(0, all.length - 1), 'row')} · ${plural(cols, 'column')}`;
    return { body, foot, flush: true };
  }

  async function open(p, auto) {
    selected = p;
    listEl.querySelectorAll('.ri').forEach((b) => b.setAttribute('aria-current', String(b.dataset.p === p)));
    if (!auto) rootEl.classList.add('open');
    const f = files.find((x) => x.path === p);
    const head = (acts = '') => `<div class="vh">${backBtn}${titleOf(p, f)}<div class="acts">${acts}<button type="button" class="btn tonal sm" data-dl>${icon('download')}Download</button></div></div>`;
    viewEl.innerHTML = `${head()}<div class="vbody">${skeleton('list')}</div>`;
    wireBack();
    viewEl.querySelector('[data-dl]').addEventListener('click', (ev) => { void save(p, null, ev.currentTarget); });
    let d;
    try { d = await api.rpc('GET', `file?path=${encodeURIComponent(p)}`); } catch (err) {
      if (selected !== p) return;
      const m = String(err.message || err);
      const big = /25 MB/.test(m);
      const gone = /not found/i.test(m);
      viewEl.innerHTML = `${head()}<div class="none"><span class="ei" style="color:${big ? 'var(--tx2)' : 'var(--c-bad)'}">${big ? icon('download') : icon('warning')}</span>
        <span class="et">${big ? 'Too big to preview' : gone ? 'This file is gone' : 'Could not open this report'}</span>
        <span>${big ? 'It is over 25 MB. Download it to open it on your computer.' : gone ? 'It is no longer in your reports folder.' : `The server said: ${esc(m)}`}</span>
        ${big ? '' : `<button type="button" class="btn tonal" data-retry>${icon('refresh')}${gone ? 'Refresh the list' : 'Try again'}</button>`}</div>`;
      wireBack();
      viewEl.querySelector('[data-dl]').addEventListener('click', (ev) => { void save(p, null, ev.currentTarget); });
      viewEl.querySelector('[data-retry]')?.addEventListener('click', () => (gone ? load(true).then(() => { if (!files.some((x) => x.path === p)) { selected = null; remember(null); placeholder(); rootEl.classList.remove('open'); } }) : open(p, auto)));
      return;
    }
    if (selected !== p) return;     // another report was chosen while this one loaded
    remember(p);
    if (objUrl) { URL.revokeObjectURL(objUrl); objUrl = ''; }
    const e = ext(d.name);
    let view = 'preview';
    const render = () => {
      let body; let foot = ''; let flush = false; let acts = '';
      const both = (e === 'md' || e === 'html' || e === 'htm') && d.encoding === 'utf8';
      if (both) acts = `<div class="seg" role="group" aria-label="View"><button type="button" data-v="preview" aria-pressed="${view === 'preview'}">Preview</button><button type="button" data-v="source" aria-pressed="${view === 'source'}">Source</button></div>`;
      const text = () => `<pre tabindex="0">${esc(d.data.length > 400000 ? `${d.data.slice(0, 400000)}\n… preview cut at 400 KB; download it for all of it` : d.data)}</pre>`;
      if (both && view === 'source') body = text();
      else if (e === 'csv' || e === 'tsv') ({ body, foot, flush } = csvView(d, e));
      else if (e === 'md') body = `<article class="md">${markdown(d.data.slice(0, 400000))}</article>`;
      else if (e === 'html' || e === 'htm') { body = `<iframe sandbox="" title="${esc(d.name)}" srcdoc="${esc(d.data)}"></iframe>`; flush = true; }
      else if (KIND[e] === 'image') { objUrl = objUrl || URL.createObjectURL(blobOf(d)); body = `<div class="imgwell"><img alt="${esc(d.name)}" src="${objUrl}"></div>`; flush = true; }
      else if (e === 'pdf') { objUrl = objUrl || URL.createObjectURL(blobOf(d)); body = `<object data="${objUrl}" type="application/pdf" aria-label="${esc(d.name)}"><div class="none"><span class="et">Your browser cannot show PDFs here</span><span>Download it to read it.</span></div></object>`; flush = true; }
      else if (e === 'json' && d.encoding === 'utf8') { let t = d.data; try { t = JSON.stringify(JSON.parse(d.data), null, 2); } catch { /* not valid JSON: as it is */ } body = `<pre tabindex="0">${esc(t.slice(0, 400000))}</pre>`; }
      else if (d.encoding === 'utf8') body = text();
      else body = `<div class="none" style="padding:var(--s4) 0"><span class="ei">${typeIcon(p)}</span><span class="et">No preview for ${esc(kindLabel(e))} files</span><span>Download it to open it in another app${KIND[e] === 'sheet' ? ', such as Excel' : ''}.</span></div>`;
      viewEl.innerHTML = `${head(acts)}<div class="vbody${flush ? ' flush' : ''}">${body}</div>${foot ? `<div class="vfoot">${foot}</div>` : ''}`;
      wireBack();
      viewEl.querySelector('[data-dl]').addEventListener('click', (ev) => { void save(p, d, ev.currentTarget); });
      viewEl.querySelectorAll('.vh .seg [data-v]').forEach((b) => b.addEventListener('click', () => { view = b.dataset.v; render(); viewEl.querySelector(`.vh .seg [data-v="${view}"]`)?.focus(); }));
    };
    render();
    if (!auto && !wide()) { viewEl.scrollIntoView({ block: 'start' }); viewEl.focus({ preventScroll: true }); }
  }

  filter.addEventListener('input', renderList);
  filter.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && filter.value) { e.preventDefault(); filter.value = ''; renderList(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); listEl.querySelector('.rmain')?.focus(); }
  });
  seg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.k; renderList(); }));
  refreshBtn.addEventListener('click', () => load(true));
  load().then((ok) => {
    if (!ok || !files.length) return;
    const saved = recall();
    // open the last report seen, or on a wide screen the newest, so the preview is never an empty box
    if (saved && files.some((f) => f.path === saved)) open(saved, true);
    else if (wide()) open(files[0].path, true);
  });
  container.addEventListener('paas-unmount', () => { document.removeEventListener('keydown', onKey); if (objUrl) URL.revokeObjectURL(objUrl); }, { once: true });
}

export function unmount(container) { container.dispatchEvent(new Event('paas-unmount')); container.innerHTML = ''; }
