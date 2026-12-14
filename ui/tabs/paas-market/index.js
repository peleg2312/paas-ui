// >>> paas shared (generated from ../shared.js; edit that file and run sync-shared.py)
// Shared UI helpers for the tab plugins. Tabs are loaded through a Blob URL and cannot import siblings,
// so sync-shared.py pastes this block at the top of every index.js. Use: root element gets class "paas".
const PAAS_CSS = `
.paas{--s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:20px;--s6:24px;--s8:32px;--s10:40px;--s12:48px;
--r-sm:6px;--r-md:8px;--r:10px;--r-lg:12px;--r-full:999px;
--fs-xs:12px;--fs-sm:13px;--fs-md:14px;--fs-lg:16px;--fs-xl:18px;--fs-2xl:24px;--fs-3xl:28px;
--font:Inter,ui-sans-serif,system-ui,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
--c-ok:rgb(var(--ok,21 128 61));--c-warn:rgb(var(--warn,180 83 9));--c-bad:rgb(var(--bad,185 28 28));--c-info:rgb(var(--info,109 40 217));--c-off:rgb(var(--off,75 85 99));
--t-ok:rgb(var(--ok,21 128 61)/.12);--t-warn:rgb(var(--warn,180 83 9)/.12);--t-bad:rgb(var(--bad,185 28 28)/.12);--t-info:rgb(var(--info,109 40 217)/.12);--t-off:rgb(var(--off,75 85 99)/.12);
--shadow-sm:0 1px 2px rgb(0 0 0/.05);--shadow-md:0 8px 24px -6px rgb(0 0 0/.18);--measure:72ch;--ease:cubic-bezier(.2,.7,.3,1);
font:var(--fs-md)/1.5 var(--font);color:hsl(var(--foreground));padding:var(--s4) var(--s8) var(--s10);max-width:1120px;margin:0 auto;box-sizing:border-box}
.paas *,.paas *::before,.paas *::after{box-sizing:border-box}
.paas h2{font-size:18px;font-weight:600;line-height:1.3;margin:0}
.paas h3{font-size:14px;font-weight:600;margin:0}
.paas .sub{color:hsl(var(--muted-foreground));font-size:13px}
.paas .head{display:flex;gap:8px 16px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:0 0 10px;margin-bottom:16px;border-bottom:1px solid hsl(var(--border))}
.paas .head>div:first-child{min-width:0;flex:1 1 320px;display:flex;gap:4px 12px;flex-wrap:wrap;align-items:baseline}.paas .head .sub{margin-top:0;max-width:70ch}
.paas .head .actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.paas .row{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center}
.paas .spread{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.paas .card{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:12px;padding:16px 20px;margin-top:16px;transition:border-color .15s}
.paas .card[data-id]:hover,.paas .grid .item:hover{border-color:hsl(var(--primary))}
.paas .grid .item.have{border-color:hsl(var(--primary));box-shadow:0 0 0 3px hsl(var(--ring)/.2)}
.paas .sec-label{margin:24px 0 8px;font:600 12px/1.4 inherit;color:hsl(var(--muted-foreground));text-transform:uppercase;letter-spacing:.08em}
.paas .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:36px;padding:0 16px;border:1px solid transparent;border-radius:10px;font:600 13px/1.4 inherit;cursor:pointer;color:hsl(222 47% 11%);background:var(--paas-gradient,hsl(var(--primary)));transition:opacity .15s,background-color .15s,border-color .15s}
.paas .btn:hover:not(:disabled){opacity:.92}
.paas .btn.ghost{background:none;color:hsl(var(--foreground));border-color:hsl(var(--border));font-weight:500}
.paas .btn.ghost:hover:not(:disabled){background:hsl(var(--accent));opacity:1}
.paas .btn.link{background:none;border-color:transparent;color:hsl(var(--primary));font-weight:500;padding:0 8px}
.paas .btn.link:hover:not(:disabled){background:hsl(var(--accent));opacity:1}
.paas .btn.danger{background:none;color:hsl(var(--destructive));border-color:hsl(var(--destructive))}
.paas .btn.danger.solid{background:hsl(var(--destructive));color:hsl(var(--background))}
.paas .btn.sm{min-height:30px;padding:0 12px;font-size:12px}
.paas .btn.link.sm{padding:0 8px}
.paas .btn:disabled,.paas .btn[aria-busy=true]{opacity:.55;cursor:not-allowed}
.paas .btn[aria-busy=true]{cursor:progress}
.paas .btn svg,.paas .ico{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.paas .field{display:flex;flex-direction:column;gap:4px;margin:0 0 12px}
.paas .field>label{font-weight:600;font-size:13px}
.paas .field input,.paas .field select,.paas .field textarea{width:100%;min-height:36px;padding:7px 12px;border:1px solid hsl(var(--input));border-radius:10px;background:hsl(var(--background));color:inherit;font:inherit}
.paas .field textarea{min-height:90px;resize:vertical}
.paas .field .hint{font-size:12px;color:hsl(var(--muted-foreground))}
.paas .field.invalid input,.paas .field.invalid select,.paas .field.invalid textarea{border-color:hsl(var(--destructive))}
.paas .field .error{font-size:12px;color:hsl(var(--destructive))}
.paas .tag,.paas .badge{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:500;line-height:18px;border-radius:999px;padding:0 8px;color:hsl(var(--muted-foreground));background:none;border:1px solid hsl(var(--border));white-space:nowrap}
.paas .tags{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.paas .pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;line-height:20px;border-radius:999px;padding:0 10px;color:hsl(var(--foreground));background:hsl(var(--muted))}
.paas .pill::before{content:'';width:8px;height:8px;border-radius:50%;background:currentColor;flex:none}
.paas .pill.ok{color:var(--c-ok);background:var(--t-ok)}
.paas .pill.warn{color:var(--c-warn);background:var(--t-warn)}.paas .pill.warn::before{border-radius:2px}
.paas .pill.fail,.paas .pill.bad{color:var(--c-bad);background:var(--t-bad)}.paas .pill.fail::before,.paas .pill.bad::before{border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%)}
.paas .pill.info{color:var(--c-info);background:var(--t-info)}
.paas .pill.off{color:var(--c-off);background:var(--t-off)}.paas .pill.off::before{background:none;border:1.5px solid currentColor;width:7px;height:7px}
.paas .pill.plain::before{display:none}
.paas .table-wrap{overflow:auto;max-height:min(60vh,560px);-webkit-overflow-scrolling:touch}
.paas table{width:100%;border-collapse:collapse;font-size:14px}
.paas th,.paas td{padding:10px 12px;text-align:left;border-bottom:1px solid hsl(var(--border));vertical-align:middle}
.paas th{position:sticky;top:0;z-index:1;background:hsl(var(--card));color:hsl(var(--muted-foreground));font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap}
.paas tr:last-child td{border-bottom:0}
.paas th.n,.paas td.n{text-align:right;font-variant-numeric:tabular-nums}
.paas .seg{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border:1px solid hsl(var(--border));border-radius:10px;padding:3px;width:max-content;max-width:100%}
.paas .seg::-webkit-scrollbar,.paas .subtabs::-webkit-scrollbar{display:none}
.paas .seg button{flex:none;min-height:30px;padding:0 14px;border:0;border-radius:8px;background:none;color:hsl(var(--muted-foreground));font:500 13px/1.4 inherit;cursor:pointer;white-space:nowrap}
.paas .seg button:hover{color:hsl(var(--foreground))}
.paas .seg button[aria-pressed=true],.paas .seg button[aria-selected=true]{background:hsl(var(--accent));color:hsl(var(--foreground))}
.paas .subtabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid hsl(var(--border));margin-bottom:16px}
.paas .subtabs button{position:relative;flex:none;min-height:40px;padding:0 14px;border:0;background:none;color:hsl(var(--muted-foreground));font:500 14px/1.4 inherit;cursor:pointer;white-space:nowrap}
.paas .subtabs button:hover{color:hsl(var(--foreground))}
.paas .subtabs button[aria-selected=true]{color:hsl(var(--foreground));font-weight:600}
.paas .subtabs button[aria-selected=true]::after{content:'';position:absolute;left:10px;right:10px;bottom:-1px;height:2px;border-radius:2px;background:var(--paas-gradient,hsl(var(--primary)))}
.paas .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:16px}
.paas .tile{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:12px;padding:16px;min-width:0}
.paas .tile .k{font-size:12px;font-weight:500;color:hsl(var(--muted-foreground));text-transform:uppercase;letter-spacing:.06em}
.paas .tile .v{font-size:28px;line-height:1.2;font-weight:600;margin-top:4px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.paas .tile .v.sm{font-size:18px;line-height:1.5}
.paas .tile .v small,.paas .tile .u{font-size:13px;font-weight:400;color:hsl(var(--muted-foreground))}
.paas .tile .sub{margin-top:2px}
.paas .gauge{height:4px;border-radius:4px;background:hsl(var(--muted));margin-top:12px;overflow:hidden}
.paas .gauge i{display:block;height:100%;border-radius:4px;background:var(--paas-gradient,hsl(var(--primary)))}
.paas .gauge.warn i{background:hsl(var(--foreground)/.55)}.paas .gauge.fail i{background:hsl(var(--destructive))}
.paas .live{min-height:20px;font-size:13px;color:hsl(var(--muted-foreground))}
.paas .live:empty{min-height:0}
.paas .live.err,.paas .alert{color:hsl(var(--destructive))}
.paas .alert{border:1px solid hsl(var(--destructive));border-radius:12px;padding:14px 16px;margin-top:16px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.paas .empty{padding:48px 16px;margin-top:16px;text-align:center;color:hsl(var(--muted-foreground));display:flex;flex-direction:column;gap:8px;align-items:center;max-width:46ch;margin-inline:auto}
.paas .empty .ei{width:48px;height:48px;border-radius:50%;background:hsl(var(--muted));color:hsl(var(--muted-foreground));display:grid;place-items:center;margin-bottom:4px}
.paas .empty .ei svg{width:22px;height:22px}
.paas .empty .et{font-size:15px;font-weight:600;color:hsl(var(--foreground))}
.paas .empty .btn{margin-top:8px}
.paas .skel{display:flex;flex-direction:column;gap:12px;margin-top:16px}
.paas .skel i{display:block;border-radius:8px;background:linear-gradient(90deg,hsl(var(--muted)) 25%,hsl(var(--muted-foreground)/.18) 50%,hsl(var(--muted)) 75%);background-size:200% 100%;animation:paas-shimmer 1.4s linear infinite}
.paas .skel .sk-card{border:1px solid hsl(var(--border));border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;background:hsl(var(--card))}
.paas .skel .sk-card i:nth-child(1){height:14px;width:34%}.paas .skel .sk-card i:nth-child(2){height:12px;width:82%}.paas .skel .sk-card i:nth-child(3){height:12px;width:56%}
.paas .skel .sk-row{height:36px}.paas .skel .sk-head{height:14px;width:100%;opacity:.7}
@keyframes paas-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.paas .confirm{border:1px solid hsl(var(--border));border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;background:hsl(var(--card))}
.paas .confirm.danger{border-color:hsl(var(--destructive))}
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
.paas .list{border:1px solid hsl(var(--border));border-radius:var(--r-lg);background:hsl(var(--card));margin-top:var(--s4);overflow:hidden}
.paas .list>.li{display:flex;gap:var(--s2) var(--s4);flex-wrap:wrap;align-items:center;padding:var(--s3) var(--s4);border-bottom:1px solid hsl(var(--border))}
.paas .list>.li:last-child{border-bottom:0}
.paas .list>.li>.main{flex:1 1 240px;min-width:0}
.paas .list>.li .t{font-weight:600;overflow-wrap:anywhere}
.paas .list>.li .actions{display:flex;gap:var(--s2);flex-wrap:wrap;align-items:center;margin-left:auto}
.paas .kv{display:grid;grid-template-columns:max-content 1fr;gap:var(--s2) var(--s4);margin:0;font-size:var(--fs-sm)}
.paas .kv dt{color:hsl(var(--muted-foreground))}.paas .kv dd{margin:0;min-width:0;overflow-wrap:anywhere}
.paas .callout{display:flex;gap:var(--s3);align-items:flex-start;border:1px solid hsl(var(--border));border-left-width:3px;border-radius:var(--r);padding:var(--s3) var(--s4);margin-top:var(--s4);background:hsl(var(--card));font-size:var(--fs-sm)}
.paas .callout>.ico{margin-top:2px}
.paas .callout.info{border-left-color:var(--c-info);background:var(--t-info)}.paas .callout.info>.ico{color:var(--c-info)}
.paas .callout.ok{border-left-color:var(--c-ok);background:var(--t-ok)}.paas .callout.ok>.ico{color:var(--c-ok)}
.paas .callout.warn{border-left-color:var(--c-warn);background:var(--t-warn)}.paas .callout.warn>.ico{color:var(--c-warn)}
.paas .callout.bad{border-left-color:var(--c-bad);background:var(--t-bad)}.paas .callout.bad>.ico{color:var(--c-bad)}
.paas .switch{position:relative;flex:none;width:36px;height:20px;border-radius:var(--r-full);border:0;padding:0;background:hsl(var(--input));cursor:pointer;transition:background-color .15s}
.paas .switch::after{content:'';position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:hsl(var(--background));box-shadow:var(--shadow-sm);transition:transform .15s var(--ease)}
.paas .switch[aria-checked=true]{background:hsl(var(--primary))}.paas .switch[aria-checked=true]::after{transform:translateX(16px)}
.paas .switch:disabled{opacity:.5;cursor:not-allowed}
.paas .chip{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 12px;border:1px solid hsl(var(--border));border-radius:var(--r-full);background:none;color:hsl(var(--muted-foreground));font:500 var(--fs-sm)/1.4 var(--font);cursor:pointer;white-space:nowrap}
.paas .chip:hover{color:hsl(var(--foreground));border-color:hsl(var(--muted-foreground)/.5)}
.paas .chip[aria-pressed=true]{color:hsl(var(--foreground));background:hsl(var(--accent));border-color:hsl(var(--primary)/.6)}
.paas .divider{height:1px;background:hsl(var(--border));border:0;margin:var(--s4) 0}
.paas .count{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 6px;border-radius:var(--r-full);background:hsl(var(--muted));color:hsl(var(--muted-foreground));font:600 11px/1 var(--font);font-variant-numeric:tabular-nums}
.paas .icon-btn{display:inline-grid;place-items:center;width:32px;height:32px;border-radius:var(--r-md);border:1px solid transparent;background:none;color:hsl(var(--muted-foreground));cursor:pointer}
.paas .icon-btn:hover:not(:disabled){background:hsl(var(--accent));color:hsl(var(--foreground))}
.paas .tile.ok{border-color:rgb(var(--ok)/.45)}.paas .tile.warn{border-color:rgb(var(--warn)/.5)}.paas .tile.fail{border-color:rgb(var(--bad)/.5)}
.paas .gauge.warn i{background:var(--c-warn)}.paas .gauge.fail i{background:var(--c-bad)}
.paas-modal{border:1px solid hsl(var(--border));border-radius:14px;padding:0;background:hsl(var(--card));color:hsl(var(--foreground));box-shadow:0 24px 64px -12px rgb(0 0 0/.35);width:min(560px,calc(100vw - 32px));max-height:min(86vh,760px);font:14px/1.5 Inter,ui-sans-serif,system-ui,sans-serif}
.paas-modal::backdrop{background:rgb(10 12 24/.45);backdrop-filter:blur(2px)}
.paas-modal .m-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid hsl(var(--border))}
.paas-modal .m-head h2{font-size:16px;margin:0}
.paas-modal .m-body{padding:16px 20px;overflow:auto;max-height:calc(min(86vh,760px) - 130px)}
.paas-modal .m-foot{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding:12px 20px;border-top:1px solid hsl(var(--border))}
.paas-toasts{position:fixed;z-index:60;right:16px;bottom:16px;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:min(420px,calc(100vw - 32px))}
.paas-toasts .toast{pointer-events:auto;display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border-radius:10px;border:1px solid hsl(var(--border));border-left:3px solid var(--c,hsl(var(--primary)));background:hsl(var(--popover));color:hsl(var(--popover-foreground));box-shadow:0 8px 24px -6px rgb(0 0 0/.25);font:500 13px/1.45 Inter,ui-sans-serif,system-ui,sans-serif;animation:paas-in .18s ease-out}
.paas-toasts .toast.ok{--c:rgb(var(--ok))}.paas-toasts .toast.bad{--c:rgb(var(--bad))}.paas-toasts .toast.warn{--c:rgb(var(--warn))}
@keyframes paas-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (max-width:640px){.paas table.rwd thead{display:none}.paas table.rwd tr{display:block;padding:var(--s3) 0;border-bottom:1px solid hsl(var(--border))}.paas table.rwd tr:last-child{border-bottom:0}
.paas table.rwd td{display:flex;gap:var(--s3);justify-content:space-between;align-items:center;border:0;padding:4px 0;text-align:right}
.paas table.rwd td::before{content:attr(data-label);color:hsl(var(--muted-foreground));font-size:var(--fs-xs);font-weight:600;text-transform:uppercase;letter-spacing:.06em;text-align:left}
.paas table.rwd td:not([data-label])::before{display:none}.paas table.rwd td:not([data-label]){justify-content:flex-start}
.paas .head .actions{width:100%}.paas .kv{grid-template-columns:1fr;gap:2px}.paas .kv dd{margin-bottom:var(--s2)}
.paas .toolbar>*{flex:1 1 100%}.paas .toolbar .seg{max-width:100%}}
@media (pointer:coarse){.paas .btn,.paas .btn.sm,.paas .seg button,.paas .subtabs button,.paas .field input,.paas .field select{min-height:44px}.paas .confirm input[type=checkbox]{width:24px;height:24px}}
@media (max-width:640px){.paas{padding:var(--s3) var(--s4) var(--s8)}.paas .tiles{grid-template-columns:1fr 1fr;gap:10px}.paas .tile .v{font-size:24px}}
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
    const r = el(`<button type="button" class="btn ghost">${icon('refresh')}Try again</button>`);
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
    const a = el(`<button type="button" class="btn ghost">${esc(actionLabel)}</button>`);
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
// modal({title, body: element|markup, actions: [{label, kind:'ghost'|'danger'|'', onClick(close)}], onClose}) -> {el, close}
// a native <dialog>: Escape and the X close it, focus returns to whatever had it. Use for forms that would crowd the page.
function modal(o = {}) {
  const prev = document.activeElement;
  const d = el(`<dialog class="paas-modal" aria-labelledby="pm-t"><div class="m-head"><h2 id="pm-t">${esc(o.title || '')}</h2>
    <button type="button" class="pm-x" aria-label="Close" style="border:0;background:none;cursor:pointer;color:inherit;padding:6px;border-radius:8px;display:grid">${icon('x').replace('class="ico"', 'class="ico" style="width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2"')}</button></div>
    <div class="m-body paas" style="padding:16px 20px;max-width:none"></div><div class="m-foot paas" style="padding:12px 20px;max-width:none;margin:0"></div></dialog>`);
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
  const style = el(`<style>${PAAS_CSS}</style>`);
  d.prepend(style);
  document.body.append(d);
  d.showModal();
  (body.querySelector('input,select,textarea,button') || foot.querySelector('button'))?.focus();
  return { el: d, close };
}

// toast('Saved', 'ok'|'bad'|'warn'|'') -> a short note in the corner that goes away by itself (also read out by screen readers)
function toast(text, kind = '', ms = 3600) {
  let box = document.querySelector('.paas-toasts');
  if (!box) {
    box = el('<div class="paas-toasts" role="status" aria-live="polite"></div>');
    document.body.append(box, el(`<style>${PAAS_CSS}</style>`));
  }
  const t = el(`<div class="toast ${kind}">${esc(text)}</div>`);
  box.append(t);
  setTimeout(() => t.remove(), ms);
}

// searchBox('Search skills', value) -> markup: an input with a search icon; put it in a .toolbar
const searchBox = (label, value = '', cls = '') => `<label class="search ${cls}">${icon('search')}<span class="sr">${esc(label)}</span><input type="search" placeholder="${esc(label)}" value="${esc(value)}" autocomplete="off"></label>`;

// switchEl(on, label) -> markup: <button role=switch>; toggle aria-checked yourself on click
const switchEl = (on, label, attrs = '') => `<button type="button" class="switch" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(label)}" ${attrs}></button>`;

// callout('info'|'ok'|'warn'|'bad', 'markup (trusted)') -> markup: a tinted note with an icon
const callout = (kind, html) => `<div class="callout ${kind}">${icon(kind === 'ok' ? 'check' : kind === 'info' ? 'info' : 'warning')}<div>${html}</div></div>`;
// <<< paas shared

// Marketplace tab: search the VM's skills, agents and MCP servers; add / remove / update them for yourself (data: server.js).
// Other marketplaces root added (paas-market source add) are their own sections, closed until clicked.
const KIND = { skill: 'Skill', agent: 'Agent', mcp: 'MCP server', plugin: 'Plugin' };
const MODES = [['shared', 'One token for everyone'], ['personal', 'Each person their own'], ['none', 'No token']];
const TYPES = [['skill', 'Skill', 'A playbook Claude follows'], ['agent', 'Agent', 'A helper Claude hands tasks to'], ['mcp', 'MCP server', 'A live data source']];
const SORTS = [['used', 'Most used'], ['recent', 'Recently updated'], ['rated', 'Top rated'], ['name', 'Name']];
const THUMB = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 10v11H4V10zM7 10l4-7c1.3 0 2.5 1 2.2 2.4L12.6 9H19a2 2 0 0 1 2 2.3l-1.4 7.8A2 2 0 0 1 17.6 21H7"/></svg>';
const people = (n) => `${n} ${n === 1 ? 'person' : 'people'}`;
const day = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString([], { dateStyle: 'medium' }); };
const ACT_TEXT = { add: ['Adding...', 'Added'], remove: ['Removing...', 'Removed'], update: ['Updating...', 'Updated'], unshare: ['Working...', 'Unshared'], toggle: ['Working...', 'Done'] };

// tab-specific rules only; the rest comes from PAAS_CSS
const CSS = `
.mk .bar{margin:0 0 14px}
.mk .bar .field{flex:1 1 280px;margin:0}
.mk .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;align-items:start}
.mk .grid.plugs{grid-template-columns:repeat(auto-fill,minmax(340px,1fr));margin-bottom:14px}.mk .sec-label{font-size:12px;font-weight:600;color:hsl(var(--muted-foreground));text-transform:uppercase;letter-spacing:.04em;margin:12px 0 8px}
.mk .item{border:1px solid hsl(var(--border));border-radius:12px;padding:16px;background:hsl(var(--card));display:flex;flex-direction:column;gap:8px;transition:border-color .15s}
.mk .t{font-size:14px;font-weight:600}.mk .d{color:hsl(var(--muted-foreground));font-size:13px;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.mk .bar .mine[aria-pressed=true]{background:hsl(var(--accent));color:hsl(var(--foreground))}
.mk .item details.pc{margin:6px 0 2px}.mk .item details.pc summary{cursor:pointer;list-style:none}.mk .item details.pc summary::-webkit-details-marker{display:none}.mk .item .pcl{margin:6px 0;display:flex;flex-wrap:wrap;gap:4px;align-items:center}.mk .item .pcl b{margin-right:4px}
.mk .acts{display:flex;gap:8px;margin-top:auto;padding-top:4px;flex-wrap:wrap;align-items:center}
.mk .setup{display:grid;gap:6px;margin-top:6px}
.mk .nf{margin:0 0 14px;gap:14px}
.mk .types{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.mk .types button{text-align:left;border:1px solid hsl(var(--border));border-radius:10px;background:hsl(var(--background));color:inherit;padding:10px 12px;cursor:pointer;font:inherit;min-height:44px}
.mk .types button b{display:block;font-size:13.5px}.mk .types button span{color:hsl(var(--muted-foreground));font-size:12px}
.mk .types button[aria-pressed=true]{border-color:hsl(var(--primary));background:hsl(var(--accent));box-shadow:0 0 0 1px hsl(var(--primary))}
.mk .types button[aria-pressed=true] b::before{content:'\\2713  '}
.mk .fields{display:grid;grid-template-columns:1fr 2fr;gap:0 12px}
.mk .fields .wide{grid-column:1/-1}
.mk .grp{margin:0 0 12px;padding:0;border:0;min-width:0}
.mk .grp>legend{font-weight:600;font-size:13px;padding:0;margin-bottom:4px}
.mk textarea.mono{font:12.5px/1.55 ui-monospace,Menlo,monospace;min-height:150px}
.mk .tm{display:flex;gap:6px;flex-wrap:wrap}
.mk .tm button{border:1px solid hsl(var(--border));background:hsl(var(--background));color:inherit;border-radius:8px;padding:5px 10px;font:500 13px/1.4 inherit;cursor:pointer;min-height:36px}
.mk .tm button[aria-checked=true]{border-color:hsl(var(--primary));background:hsl(var(--accent))}
.mk .tm button[aria-checked=true]::before{content:'\\2713  '}
.mk .sec{margin-bottom:10px}.mk .sec>.sh{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid hsl(var(--border));color:inherit;font:inherit;padding:10px 2px;cursor:pointer;min-height:44px}
.mk .sec>.sh b{font-size:14px}.mk .sec>.sh .car{display:inline-flex;transition:transform .15s;color:hsl(var(--muted-foreground))}
.mk .sec.open>.sh .car{transform:rotate(90deg)}.mk .sec>.body{margin-top:12px}.mk .sec:not(.open)>.body{display:none}
.mk .viewer{width:100%;font:12.5px/1.55 ui-monospace,Menlo,monospace;min-height:260px;background:hsl(var(--background));color:inherit;border:1px solid hsl(var(--input));border-radius:10px;padding:8px 12px}
.mk .bar .sortf{flex:0 0 auto}.mk .bar .sortf select{width:auto}
.mk .foot{display:flex;gap:6px 10px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.mk .meta{font-size:12px}
.mk .votes{display:flex;gap:4px}
.mk .vote{min-height:28px;padding:0 8px;gap:4px;font-variant-numeric:tabular-nums}
.mk .vote[aria-pressed=true]{border-color:hsl(var(--primary));background:hsl(var(--accent));color:hsl(var(--foreground))}
.mk .vote.dn svg{transform:rotate(180deg)}
.mk .cx-bar{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0 0 12px}
.mk .cx td{vertical-align:top}.mk .cx .nm{font-weight:600}.mk .cx .addr{font:12px/1.5 ui-monospace,Menlo,monospace;color:hsl(var(--muted-foreground));word-break:break-all;max-width:340px}
.mk .cx .acts{margin:0;padding:0}.mk .cx tr.tk td{border-top:0;padding-top:0}.mk .cx .tkbox{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap}.mk .cx .tkbox .field{margin:0;flex:1 1 260px}
.mk .gitc{margin-bottom:16px}.mk .gitc code{font:12px/1.5 ui-monospace,monospace;background:hsl(var(--muted));border-radius:6px;padding:2px 6px;user-select:all;word-break:break-all}.mk .gitc .cmds{display:grid;gap:6px;margin-top:8px}.mk .gitc .alert{display:block;margin-top:8px}
.mk .pub td{vertical-align:top}.mk .pub .nm{font-weight:600}.mk .pub .acts{margin:0;padding:0}.mk .pub .d{-webkit-line-clamp:2}
.mk .pv .files{max-height:260px;margin:4px 0 12px}.mk .pv .files td{padding:6px 10px;font-size:13px}.mk .pv .files .p{font:12.5px/1.5 ui-monospace,Menlo,monospace;word-break:break-all}
.mk .pv .left td{color:hsl(var(--muted-foreground))}.mk .pv ul{margin:4px 0 0;padding-left:20px}.mk .pv .alert{display:block}
@media (pointer:coarse){.mk .tm button{min-height:44px}.mk .acts{gap:10px}}
@media (max-width:640px){.mk .grid,.mk .fields,.mk .types{grid-template-columns:1fr}}`;

// My connections: the status of each MCP server, as paas-market connections reports it
const CX_PILL = { ok: ['ok', 'Connected'], needs_token: ['warn', 'Needs token'], unreachable: ['fail', 'Unreachable'], sign_in: ['warn', 'Sign in with /mcp'] };
const CX_NOTE = 'The MCP servers your Claude loads: from your team brain, Marketplace items you added, and your own. A token you add here is used by you only; the team and other people never see it.';
const PUB_NOTE = 'Your own skills and agents. Publish one and everyone on this VM (and, when the Marketplace is kept in git, anyone outside it) can add it; Update sends your changes, Unpublish takes it out (people who added it keep their copy). Anything that looks like a token, key or password blocks publishing.';
const TEAM_NOTE = "A team plugin is a whole brain profile: rules, skills, agents, MCP servers and a shared team memory. Open \"What is inside\" on a card to see its contents; turning one on makes it your team (the Brain tab, Team, has the full picture).";
let seq = 0;
// label + control with a real for/id pair; extra is the hint text
const field = (label, control, cls = '', hint = '') => { const id = `mk${++seq}`; return `<div class="field ${cls}"><label for="${id}">${label}</label>${control.replace(/^<(\w+)/, `<$1 id="${id}"`)}${hint ? `<span class="hint" id="${id}h">${hint}</span>` : ''}</div>`; };
const tmHtml = (cls, label) => `<div class="grp ${cls.includes('wide') ? 'wide' : ''}"><div class="sub" style="font-weight:600;margin-bottom:4px" id="${cls}l">${label}</div><div class="tm ${cls}" role="radiogroup" aria-labelledby="${cls}l">${MODES.map(([m, l]) => `<button type="button" role="radio" aria-checked="false" data-m="${m}">${l}</button>`).join('')}</div></div>`;
const setRadio = (root, m) => root.querySelectorAll('button[data-m]').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.m === m)));
const msgOf = (e) => ({ ok: false, out: String(e.message || e) });
const goTo = (n, block) => n.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block });

export function mount(container, api) {
  let items = [];
  let root = false;
  let me = '';
  let kind = 'all';
  let mineOnly = false;                 // "Mine": what is added, comes with your team, or is yours; combines with the type
  let sort = 'used';
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas mk">${header('Marketplace', 'Skills, agents, MCP servers and plugins on this VM. Add what you need: it goes into your own Claude only.', '<span class="slot"></span>')}
    <div class="subtabs" role="tablist" aria-label="Marketplace sections"><button type="button" role="tab" id="mkt-b" aria-controls="mkp-b" aria-selected="true" data-p="b">Browse</button><button type="button" role="tab" id="mkt-p" aria-controls="mkp-p" aria-selected="false" tabindex="-1" data-p="p">Publish</button><button type="button" role="tab" id="mkt-c" aria-controls="mkp-c" aria-selected="false" tabindex="-1" data-p="c">My connections</button></div>
    <div class="stwrap"></div>
    <div class="pane-c" id="mkp-c" role="tabpanel" aria-labelledby="mkt-c" hidden></div>
    <div class="pane-p" id="mkp-p" role="tabpanel" aria-labelledby="mkt-p" hidden></div>
    <div class="pane-b" id="mkp-b" role="tabpanel" aria-labelledby="mkt-b">
    <div class="newform"></div>
    <div class="row bar"><div class="field"><label for="mkq">Search the marketplace</label><input id="mkq" class="q" type="search" placeholder="Search: excel, review, design, slides..."></div>
    <div class="seg" role="group" aria-label="Type">${[['all', 'All types'], ['skill', 'Skills'], ['agent', 'Agents'], ['mcp', 'MCP servers'], ['plugin', 'Plugins']].map(([v, l]) => `<button type="button" data-k="${v}" aria-pressed="${v === kind}">${l}</button>`).join('')}</div>
    <button type="button" class="btn ghost sm mine" aria-pressed="false" title="Only what is added, comes with your team, or is yours">Mine</button>
    <div class="field sortf"><label for="mksort">Sort by</label><select id="mksort" class="sort">${SORTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div></div>
    <div class="groups">${skeleton('cards')}</div></div></div>`;
  container.querySelector('.actions').insertAdjacentHTML('beforeend', `<button type="button" class="btn ghost upd-all" style="display:none">Update all</button><button type="button" class="btn new">${icon('plus')} New</button>`);
  const st = statusLine(container.querySelector('.stwrap'));
  const grid = container.querySelector('.groups');
  const slot = container.querySelector('.newform');
  const opened = new Set(['']);
  const q = container.querySelector('.q');
  const updAll = container.querySelector('.upd-all');

  async function load() {
    const r = await api.rpc('GET', 'list').catch(msgOf);
    if (!r.ok) { grid.replaceChildren(errorBlock(r.out, load)); return; }
    items = r.items; root = r.root; me = r.me;
    const n = items.filter((i) => i.update).length;
    const mineN = items.filter((i) => i.added || i.team || (i.author && i.author === me)).length;
    container.querySelector('.mine').textContent = `Mine (${mineN})`;
    updAll.style.display = n && !container.querySelector('.pane-b').hidden ? '' : 'none';
    updAll.textContent = `Update all (${n})`;
    render();
  }

  // "Updated Dec 3, 2026 · by alice · 3 people"
  const metaHtml = (i) => {
    const who = i.author && i.author === me ? 'you' : i.by === 'platform' ? '' : i.by;
    const bits = [i.updated && day(i.updated) ? `Updated ${day(i.updated)}` : '', who ? `by ${who}` : '', people(i.users || 0)].filter(Boolean);
    return `<span class="sub meta">${esc(bits.join(' · '))}</span>`;
  };
  const votesHtml = (i) => {
    const short = (i.title || i.name || '').split('@')[0];
    const b = (v, n, cls, what) => `<button type="button" class="btn ghost sm vote ${cls}" data-a="rate" data-v="${v}" aria-pressed="${i.mine === v}" aria-label="${esc(`${what} ${short}: ${people(n)}${i.mine === v ? ', including you' : ''}`)}" title="${i.mine === v ? 'Take back your vote' : what}">${THUMB}<span aria-hidden="true">${n}</span></button>`;
    return `<span class="votes" role="group" aria-label="Rate ${esc(short)}">${b('up', i.up || 0, 'up', 'Thumbs up')}${b('down', i.down || 0, 'dn', 'Thumbs down')}</span>`;
  };

  function render() {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const shown0 = items.filter((i) => (kind === 'all' || i.kind === kind) && (!mineOnly || i.added || i.team || (i.author && i.author === me))
      && words.every((w) => `${i.name} ${i.description} ${KIND[i.kind]} ${i.source_title || ''} ${i.summary || ''} ${(i.tags || []).join(' ')}`.toLowerCase().includes(w)));
    const nm = (i) => (i.title || i.name || '').toLowerCase();
    const by = { used: (x, y) => (y.users || 0) - (x.users || 0), recent: (x, y) => String(y.updated || '').localeCompare(String(x.updated || '')),
      rated: (x, y) => ((y.up || 0) - (y.down || 0)) - ((x.up || 0) - (x.down || 0)) || (y.up || 0) - (x.up || 0) || (y.users || 0) - (x.users || 0),
      name: (x, y) => nm(x).localeCompare(nm(y)) }[sort];
    if (by) shown0.sort(by);      // stable: ties keep the marketplace's own order
    const card = (i) => { const mine = i.author && i.author === me; const teamItem = !!i.team && i.kind !== 'plugin'; const teamPlug = !!i.team && i.kind === 'plugin'; return `<div class="item${(teamPlug ? i.enabled : i.added || i.team || mine) ? ' have' : ''}" data-id="${esc(i.id)}">
      ${tags([KIND[i.kind], mine ? 'yours' : '', teamItem ? ['from your team', `Comes with the ${i.team} team plugin`] : teamPlug ? [`team ${i.team}`, 'Your team profile: switching it changes rules, skills, agents and MCP servers'] : i.added ? 'added' : '', !teamItem && !teamPlug && (i.teams || []).length ? [`in team ${i.teams.map((t) => t.toUpperCase()).join(', ')}`, 'Part of that team plugin: it comes with the team when the team is on'] : '', i.update && !teamItem ? ['update available', 'A newer version is available'] : '', i.added && i.kind === 'plugin' && !i.enabled ? ['off', 'Added but switched off'] : '', i.ready ? '' : i.kind === 'plugin' ? ['needs internet', 'This VM is offline, so plugins cannot be fetched'] : ['waiting for admin', 'An admin has to enter the server address first'], i.token_mode === 'personal' ? ['asks for your token', 'Each person uses their own token'] : '', i.risky ? ['can run commands', i.risky] : ''], 3)}
      <div class="t">${teamPlug ? esc(i.title || i.name) : `${i.kind === 'skill' ? '/' : ''}${esc(i.name.split('@')[0], 3)}`}</div><div class="d" title="${esc(i.description)}">${esc(i.description)}</div>
      ${i.summary ? `<div class="sub"><b>For:</b> ${esc(i.summary)}</div>` : ''}${(i.tags || []).length ? `<div class="tags">${i.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>` : ''}
      ${teamPlug ? `<details class="pc"><summary class="sub">What is inside: ${(i.skills || []).length} skills, ${(i.agents || []).length} agents, ${(i.mcp || []).length} MCP servers · ${i.enabled ? 'your team now' : i.added ? 'added, off' : 'not added'}</summary>
        <div class="sub pcl"><b>Skills</b> ${(i.skills || []).map((s) => `<span class="tag">/${esc(s)}</span>`).join(' ') || 'none'}</div>
        <div class="sub pcl"><b>Agents</b> ${(i.agents || []).map((s) => `<span class="tag">${esc(s)}</span>`).join(' ') || 'none'}</div>
        <div class="sub pcl"><b>MCP servers</b> ${(i.mcp || []).map((s) => `<span class="tag">${esc(s)}</span>`).join(' ') || 'none'}</div>
        <div class="sub">Turning the plugin on makes this your team: its rules, these skills and agents, its MCP servers and the team's shared memory. One team at a time; the next chat uses it.</div></details>` : ''}
      <div class="foot">${metaHtml(i)}${votesHtml(i)}</div>
      <div class="acts">${mine ? '<button type="button" class="btn ghost sm" data-a="edit">Edit</button><button type="button" class="btn ghost sm" data-a="unshare">Unshare</button>'
        : `${i.added && i.kind === 'plugin' ? `<button type="button" class="btn ghost sm" data-a="toggle" data-on="${i.enabled ? 0 : 1}">${i.enabled ? 'Turn off' : 'Turn on'}</button>` : ''}${i.added && !i.team ? `<button type="button" class="btn ghost danger sm" data-a="remove">Remove</button>${i.update ? '<button type="button" class="btn sm" data-a="add">Update</button>' : ''}`
        : i.added ? '' : i.ready ? '<button type="button" class="btn sm" data-a="add">Add</button>' : `<span class="sub">${i.kind === 'plugin' ? 'Needs internet (this VM is offline)' : root ? '' : 'Ask root to set it up'}</span>`}
        ${root && i.kind === 'mcp' && !i.author && !i.local ? '<button type="button" class="btn link sm" data-a="setup">Set up</button>' : ''}
        ${i.kind !== 'plugin' ? '<button type="button" class="btn link sm" data-a="view">View</button>' : ''}`}</div>
    </div>`; };
    const secs = [...new Set(['', ...items.map((i) => i.source || '')])];
    const title = (s) => (s ? (items.find((i) => i.source === s) || {}).source_title || s : 'This VM');
    grid.innerHTML = secs.map((s) => {
      const shown = shown0.filter((i) => (i.source || '') === s);
      const total = items.filter((i) => (i.source || '') === s).length;
      if (!shown.length && (words.length || kind !== 'all' || mineOnly) && s) return '';
      const open = opened.has(s) || (words.length && shown.length);
      const added = shown.filter((i) => i.added).length;
      return `<div class="sec${open ? ' open' : ''}" data-s="${esc(s)}"><button type="button" class="sh" aria-expanded="${!!open}"><span class="car" aria-hidden="true">${icon('chevron')}</span><b>${esc(title(s))}</b>
        <span class="sub">${shown.length === total ? total : `${shown.length} of ${total}`} items${added ? ` · ${added} added` : ''}${s ? ` · ${esc(s)}` : ''}</span></button>
        <div class="body">${(() => {
          const plugs = shown.filter((i) => i.team && i.kind === 'plugin'); const rest = shown.filter((i) => !(i.team && i.kind === 'plugin'));
          if (!shown.length) return `<div class="sub" style="padding:8px 0">${total ? 'Nothing matches' : 'The marketplace is empty'}</div>`;
          return `${plugs.length ? `<div class="sec-label">Team plugins</div><div class="sub" style="margin-bottom:8px">${esc(TEAM_NOTE)}</div><div class="grid plugs">${plugs.map(card).join('')}</div>` : ''}
            ${rest.length ? `${plugs.length ? '<div class="sec-label">Skills, agents and MCP servers</div>' : ''}<div class="grid">${rest.map(card).join('')}</div>` : ''}`;
        })()}</div></div>`;
    }).join('') || emptyBlock('Try fewer words, or pick All above.', '', null, { icon: 'search', title: 'Nothing matches' }).outerHTML;
    grid.querySelectorAll('.sec>.sh').forEach((h) => h.addEventListener('click', () => {
      const sec = h.parentElement; const s = sec.dataset.s;
      const o = sec.classList.toggle('open');
      if (o) opened.add(s); else opened.delete(s);
      h.setAttribute('aria-expanded', String(o));
    }));
    grid.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => act(b.closest('.item'), b.dataset.a, b)));
  }

  // reload the list but keep the page where it was
  async function reload() { const y = window.scrollY; await load(); window.scrollTo(0, y); }

  async function act(card, a, btn) {
    const id = card.dataset.id;
    const it = items.find((x) => x.id === id) || {};
    const short = id.split('/').pop();
    if (a === 'setup') {
      if (card.querySelector('.setup')) return;
      let mode = it.token_mode === 'none' || it.token_mode === 'personal' ? it.token_mode : 'shared';
      card.insertAdjacentHTML('beforeend', `<div class="setup">${field('Address', `<input class="u" autocomplete="off" placeholder="http://host:8000/mcp" value="${esc(it.url || '')}">`)}
        ${tmHtml('tm', 'Token')}
        ${field('Token (shared by everyone)', '<input class="tk" type="password" autocomplete="new-password">', 'tkf')}
        <div class="acts"><button type="button" class="btn sm s">Save</button><button type="button" class="btn ghost sm cx">Cancel</button><span class="sub st" role="alert"></span></div></div>`);
      const box = card.querySelector('.setup');
      const tk = card.querySelector('.tk');
      const pick = () => { setRadio(box, mode); box.querySelector('.tkf').style.display = mode === 'shared' ? '' : 'none'; };
      box.querySelectorAll('.tm button').forEach((x) => x.addEventListener('click', () => { mode = x.dataset.m; pick(); }));
      pick();
      const save = async () => {
        const sb = box.querySelector('.s');
        if (sb.disabled) return;
        const done = busy(sb, 'Saving...');
        const r = await api.rpc('POST', 'setup-mcp', { name: id.split('/')[1], url: box.querySelector('.u').value.trim(), mode, token: mode === 'shared' ? tk.value.trim() : '' }).catch(msgOf);
        done();
        if (!r.ok) { box.querySelector('.st').textContent = r.out; return; }
        st.say(`Saved the address for ${short}.`);
        reload();
      };
      box.querySelector('.s').addEventListener('click', save);
      box.querySelector('.cx').addEventListener('click', () => { box.remove(); btn.focus(); });
      box.querySelectorAll('input').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); }));
      box.querySelector('.u').focus();
      return;
    }
    if (a === 'add' && it.token_mode === 'personal' && !it.added) {
      if (card.querySelector('.setup')) return;
      card.insertAdjacentHTML('beforeend', `<div class="setup">${field('Your token (optional)', '<input class="ptk" type="password" autocomplete="new-password">', '', 'Only you use it.')}
        <div class="acts"><button type="button" class="btn sm pa">Add</button><button type="button" class="btn ghost sm cx">Cancel</button><span class="sub st" role="alert"></span></div></div>`);
      const box = card.querySelector('.setup');
      const add = async () => {
        const pb = box.querySelector('.pa');
        if (pb.disabled) return;
        const done = busy(pb, 'Adding...');
        const r = await api.rpc('POST', 'add', { ids: [id], token: box.querySelector('.ptk').value.trim() }).catch(msgOf);
        done();
        if (!r.ok) { box.querySelector('.st').textContent = r.out; return; }
        st.say(`Added ${short}. Start a new chat to use it.`);
        reload();
      };
      box.querySelector('.pa').addEventListener('click', add);
      box.querySelector('.cx').addEventListener('click', () => { box.remove(); btn.focus(); });
      box.querySelector('.ptk').addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
      box.querySelector('.ptk').focus();
      return;
    }
    if (a === 'edit') { editForm(id); return; }
    if (a === 'rate') {
      const vote = it.mine === btn.dataset.v ? 'clear' : btn.dataset.v;
      const done = busy(btn);
      const r = await api.rpc('POST', 'rate', { ids: [id], vote }).catch(msgOf);
      done();
      if (!r.ok) { st.error(r.out); return; }
      if (it.mine) it[it.mine] = Math.max(0, (it[it.mine] || 0) - 1);      // the vote moves here, no full reload
      it.mine = vote === 'clear' ? '' : vote;
      if (it.mine) it[it.mine] = (it[it.mine] || 0) + 1;
      const box = card.querySelector('.votes');
      box.outerHTML = votesHtml(it);
      card.querySelectorAll('.votes [data-a]').forEach((x) => x.addEventListener('click', () => act(card, 'rate', x)));
      card.querySelector(`.votes [data-v="${btn.dataset.v}"]`).focus();
      st.say(vote === 'clear' ? `Took back your vote on ${short}.` : `Rated ${short} thumbs ${vote}.`);
      return;
    }
    if (a === 'view') {
      const done = busy(btn, 'Opening...');
      const v = await api.rpc('POST', 'view', { id }).catch(msgOf);
      done();
      const risk = it.risky ? `<div class="sub">Runs commands or uses tools without asking (${esc(it.risky)}): read it before you add it.</div>` : '';
      slot.innerHTML = `<div class="card nf"><div><h3>${esc(id)}${it.author ? ` <span class="sub">shared by ${esc(it.author)}</span>` : ''}</h3>${risk}</div>
        ${v.ok ? '<textarea class="viewer" rows="18" readonly spellcheck="false" aria-label="File contents"></textarea>' : `<div class="alert" role="alert">${esc(v.out || 'Could not read it')}</div>`}
        <div class="acts"><button type="button" class="btn ghost sm ec">Close</button></div></div>`;
      if (v.ok) slot.querySelector('.viewer').value = v.out;
      const close = () => { slot.innerHTML = ''; goTo(card, 'nearest'); btn.focus(); };
      slot.querySelector('.ec').addEventListener('click', close);
      slot.onkeydown = (e) => { if (e.key === 'Escape') close(); };
      goTo(slot, 'start');
      slot.querySelector('.ec').focus();
      return;
    }
    // confirmations (inline, no native dialogs)
    let ask = null;
    if (a === 'remove' && it.kind === 'mcp' && it.token_mode === 'personal') ask = { title: `Remove ${short}?`, text: 'Your copy and your token are deleted. You can add it again, but you will need to enter the token again.', confirmLabel: 'Remove', danger: true };
    else if (a === 'add' && it.author && it.author !== me) ask = { title: `Add ${short}?`, text: `Shared by ${it.author}${it.risky ? `. It runs commands or uses tools without asking (${it.risky})` : ''}. It works with your permissions.`, confirmLabel: 'Add' };
    else if (a === 'unshare') ask = { title: `Take ${short} out of the marketplace?`, text: 'People who added it keep their copy.', confirmLabel: 'Unshare', danger: true };
    if (ask && !(await confirmInline(btn, ask)).ok) return;
    const [doing, did] = ACT_TEXT[a] || ACT_TEXT.toggle;
    const upd = a === 'add' && btn.textContent.trim() === 'Update';
    const done = busy(btn, upd ? 'Updating...' : doing);
    const r = await api.rpc('POST', a, { ids: [id], on: btn.dataset.on === '1' }).catch(msgOf);
    done();
    if (!r.ok) { st.error(r.out); return; }
    st.say(a === 'toggle' ? `Turned ${btn.dataset.on === '1' ? 'on' : 'off'} ${short}.` : `${upd ? 'Updated' : did} ${short}.${a === 'add' ? ' Start a new chat to use it.' : ''}`);
    await reload();
  }

  function newForm() {
    slot.innerHTML = `<div class="card nf"><div><h3>New for everyone</h3>
      <div class="sub">Added to your own Claude and shared in the marketplace, where everyone can add it.</div></div>
      <div class="types" role="group" aria-label="What are you creating">${TYPES.map(([k, t, d]) => `<button type="button" data-t="${k}" aria-pressed="${k === 'skill'}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>
      <div class="fields">
        ${field('Name', '<input class="nn" autocomplete="off" placeholder="e.g. vm-patching">', '', 'Lower-case letters, digits and dashes.')}
        ${field('Description', '<input class="nd" autocomplete="off" placeholder="What it does and when to use it">')}
        ${field('Trigger phrases (optional)', '<input class="nw" autocomplete="off" placeholder="e.g. patch the vms, vm patching">', 'wide f-skill')}
        ${field('Tools (optional)', '<input class="nt" autocomplete="off" placeholder="e.g. Read, Grep, Bash">', 'f-agent')}
        ${field('Model (optional)', '<input class="nm" autocomplete="off" placeholder="sonnet, opus or haiku">', 'f-agent', 'Default: same as yours.')}
        ${field('Address', '<input class="nu" autocomplete="off" placeholder="http://host:8000/mcp">', 'f-mcp')}
        <div class="wide f-mcp">${tmHtml('ntm', 'Token')}</div>
        ${field('<span class="ntl">The token everyone uses</span>', '<input class="ntk" type="password" autocomplete="new-password">', 'wide f-mcp f-tok')}
        ${field('Instructions (Markdown)', '<textarea class="nb mono" rows="8" placeholder="Steps, commands, checks, what to report"></textarea>', 'wide f-body')}
      </div>
      <div class="acts"><button type="button" class="btn ns">Create and share</button><button type="button" class="btn ghost nc">Cancel</button><span class="sub nst" role="alert"></span></div></div>`;
    let nk = 'skill';
    let ntm = 'shared';
    const tokLabel = { shared: 'The token everyone uses', personal: 'Your own token (optional, only you use it)' };
    const tmVis = () => {
      setRadio(slot.querySelector('.ntm'), ntm);
      slot.querySelector('.f-tok').style.display = nk === 'mcp' && ntm !== 'none' ? '' : 'none';
      slot.querySelector('.ntl').textContent = tokLabel[ntm] || '';
    };
    const v = (c) => slot.querySelector(c).value;
    const kindVis = () => {
      const show = { skill: ['f-skill', 'f-body'], agent: ['f-agent', 'f-body'], mcp: ['f-mcp'] }[nk];
      slot.querySelectorAll('.f-skill,.f-agent,.f-mcp,.f-body').forEach((n) => { n.style.display = show.some((c) => n.classList.contains(c)) ? '' : 'none'; });
      slot.querySelectorAll('.types button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.t === nk)));
    };
    slot.querySelectorAll('.types button').forEach((x) => x.addEventListener('click', () => { nk = x.dataset.t; kindVis(); tmVis(); }));
    slot.querySelectorAll('.ntm button').forEach((x) => x.addEventListener('click', () => { ntm = x.dataset.m; tmVis(); }));
    kindVis();
    tmVis();
    slot.querySelector('.nn').focus();
    const close = () => { slot.innerHTML = ''; slot.onkeydown = null; container.querySelector('.new').focus(); };
    slot.querySelector('.nc').addEventListener('click', close);
    const create = async () => {
      const nb = slot.querySelector('.ns');
      if (nb.disabled) return;
      const done = busy(nb, 'Creating...');
      const r = await api.rpc('POST', 'new', { kind: nk, name: v('.nn').trim(), description: v('.nd'), when: v('.nw'), tools: v('.nt'),
        model: v('.nm').trim(), url: v('.nu').trim(), token: ntm === 'none' ? '' : v('.ntk').trim(), token_mode: ntm, body: v('.nb') }).catch(msgOf);
      done();
      if (!r.ok) { slot.querySelector('.nst').textContent = r.out; return; }
      const nm = v('.nn').trim();
      close();
      st.say(`Created and shared ${nm}. Start a new chat to use it.`);
      reload();
    };
    slot.querySelector('.ns').addEventListener('click', create);
    slot.onkeydown = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); create(); }
    };
  }

  async function editForm(id) {
    const r = await api.rpc('POST', 'show', { id }).catch(msgOf);
    if (!r.ok) { st.error(r.out); return; }
    const mcp = id.startsWith('mcp/');
    const m = mcp ? JSON.parse(r.out) : null;
    slot.innerHTML = `<div class="card nf"><div><h3>Edit ${esc(id.replace('skill/', '/').replace(/^(agent|mcp)\//, ''))}</h3>
      <div class="sub">Saved to your own Claude and to the marketplace. People who added it see an update.</div></div>
      <div class="fields">${mcp ? `
        ${field('Description', `<input class="ed" value="${esc(m.description)}">`, 'wide')}
        ${field('Address', `<input class="eu" autocomplete="off" value="${esc(m.url)}">`)}
        <div class="wide">${tmHtml('etm', 'Token')}</div>
        ${field('Token', '<input class="et" type="password" autocomplete="new-password">', 'e-tok', m.has_token ? 'Leave blank to keep the current one.' : 'Optional.')}`
        : field('The file: header (name, description) between the --- lines, then the instructions', '<textarea class="ex mono" rows="18" spellcheck="false"></textarea>', 'wide')}
      </div>
      <div class="acts"><button type="button" class="btn es">Save</button><button type="button" class="btn ghost ec">Cancel</button><span class="sub nst" role="alert"></span></div></div>`;
    if (!mcp) slot.querySelector('.ex').value = r.out;
    let etm = mcp ? m.token_mode : '';
    const etmVis = () => {
      if (!mcp) return;
      setRadio(slot.querySelector('.etm'), etm);
      slot.querySelector('.e-tok').style.display = etm === 'none' ? 'none' : '';
    };
    slot.querySelectorAll('.etm button').forEach((x) => x.addEventListener('click', () => { etm = x.dataset.m; etmVis(); }));
    etmVis();
    goTo(slot, 'start');
    const close = () => { slot.innerHTML = ''; slot.onkeydown = null; };
    slot.querySelector('.ec').addEventListener('click', close);
    slot.onkeydown = (e) => { if (e.key === 'Escape') close(); };
    slot.querySelector('.es').addEventListener('click', async (e) => {
      const done = busy(e.currentTarget, 'Saving...');
      const v = (c) => slot.querySelector(c).value;
      const body = mcp ? { id, description: v('.ed'), url: v('.eu').trim(), token: etm === 'none' ? '' : v('.et').trim(), token_mode: etm } : { id, text: v('.ex') };
      const s = await api.rpc('POST', 'edit', body).catch(msgOf);
      done();
      if (!s.ok) { slot.querySelector('.nst').textContent = s.out; return; }
      close();
      st.say(`Saved ${id.split('/').pop()}.`);
      reload();
    });
  }
  container.querySelector('.new').addEventListener('click', newForm);

  // do not rebuild the list under an open setup form
  q.addEventListener('input', () => { if (!grid.querySelector('.setup')) render(); });
  container.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
    kind = b.dataset.k;
    container.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
  }));
  container.querySelector('.sort').addEventListener('change', (e) => { sort = e.target.value; if (!grid.querySelector('.setup')) render(); });
  container.querySelector('.mine').addEventListener('click', (e) => {
    mineOnly = !mineOnly;
    e.currentTarget.setAttribute('aria-pressed', String(mineOnly));
    render();
  });
  updAll.addEventListener('click', async () => {
    const done = busy(updAll, 'Updating...');
    const r = await api.rpc('POST', 'update', {}).catch(msgOf);
    done();
    if (!r.ok) { st.error(r.out); return; }
    st.say('Updated everything that had a newer version.');
    reload();
  });

  // ---- My connections (paas-market connections / connect / disconnect; tokens go in the POST body only) ----
  const paneB = container.querySelector('.pane-b');
  const paneC = container.querySelector('.pane-c');
  const paneP = container.querySelector('.pane-p');
  const tabs = [...container.querySelectorAll('.subtabs [role=tab]')];
  let cxRows = null;
  paneC.innerHTML = `<div class="cx-bar"><div class="sub">${esc(CX_NOTE)}</div><button type="button" class="btn ghost sm cx-ref">${icon('refresh')}Refresh</button></div><div class="cx-body">${skeleton('table')}</div>`;
  const cxBody = paneC.querySelector('.cx-body');
  const cxRef = paneC.querySelector('.cx-ref');
  function showPane(p, focus) {
    tabs.forEach((t) => { const on = t.dataset.p === p; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    paneB.hidden = p !== 'b'; paneC.hidden = p !== 'c'; paneP.hidden = p !== 'p';
    container.querySelector('.new').style.display = p === 'b' ? '' : 'none';
    if (p !== 'b') updAll.style.display = 'none'; else updAll.style.display = items.some((i) => i.update) ? '' : 'none';
    if (p === 'c' && !cxRows) loadCx(false);
    if (p === 'p' && !pubRows) loadPub();
  }
  tabs.forEach((t, n) => {
    t.addEventListener('click', () => showPane(t.dataset.p));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); showPane(tabs[(n + k + tabs.length) % tabs.length].dataset.p, true); }
    });
  });

  async function loadCx(fresh) {
    if (!cxRows) cxBody.innerHTML = skeleton('table');
    const done = busy(cxRef, 'Checking...');
    const r = await api.rpc('POST', 'connections', { fresh }).catch(msgOf);
    done();
    if (!r.ok) { cxBody.replaceChildren(errorBlock(r.out, () => loadCx(true))); return; }
    cxRows = r.rows || [];
    renderCx();
  }

  function renderCx() {
    if (!cxRows.length) { cxBody.replaceChildren(emptyBlock('No MCP servers yet. Add one in Browse (MCP servers), or turn on a team in the Brain tab.', '', null, { icon: 'globe', title: 'No connections' })); return; }
    const order = { needs_token: 0, sign_in: 1, unreachable: 2, ok: 3 };
    const rows = [...cxRows].sort((a, b) => (order[a.status] ?? 4) - (order[b.status] ?? 4) || a.name.localeCompare(b.name));
    const acts = (c) => {
      if (c.status === 'sign_in' && !c.token_set) return '<span class="sub">Sign in from a chat with <code>/mcp</code></span>';
      const b = [];
      if (c.can_connect && c.token_set) b.push('<button type="button" class="btn ghost sm" data-x="connect">Replace token</button>');
      else if (c.can_connect && (c.needs_token || c.status === 'needs_token')) b.push('<button type="button" class="btn sm" data-x="connect">Connect</button>');
      if (c.can_disconnect) b.push('<button type="button" class="btn ghost danger sm" data-x="disconnect">Disconnect</button>');
      if (!b.length && c.status === 'needs_token') b.push(`<span class="sub">${c.scope === 'project' ? 'Added for one folder: change it there' : 'Ask the admin or the team brain owner'}</span>`);
      return b.join('');
    };
    cxBody.innerHTML = `<div class="table-wrap"><table class="cx"><thead><tr><th scope="col">Name</th><th scope="col">From</th><th scope="col">Status</th><th scope="col">Address</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>${rows.map((c) => {
      const [cls, label] = CX_PILL[c.status] || ['warn', c.status];
      const tok = c.token_set ? 'your token is set' : c.needs_token ? 'needs a token' : '';
      return `<tr data-id="${esc(c.id)}"><td><div class="nm">${esc(c.name)}</div><div class="sub">${esc(c.transport)}${tok ? ` · ${esc(tok)}` : ''}</div></td>
        <td>${esc(c.from)}</td><td><span class="pill ${cls}" title="${esc(c.detail || '')}">${esc(label)}</span><div class="sub">${esc(c.detail || '')}</div></td>
        <td><div class="addr" title="${esc(c.address)}">${esc(c.address)}</div></td><td><div class="acts">${acts(c)}</div></td></tr>`;
    }).join('')}</tbody></table></div>`;
    cxBody.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => cxAct(b.closest('tr'), b.dataset.x, b)));
  }

  async function cxAct(tr, x, btn) {
    const c = cxRows.find((r) => r.id === tr.dataset.id) || {};
    if (x === 'disconnect') {
      if (!(await confirmInline(btn, { title: `Disconnect ${c.name}?`, text: 'Your token is removed (only yours). You can connect again with a token.', confirmLabel: 'Disconnect', danger: true })).ok) return;
      const done = busy(btn, 'Removing...');
      const r = await api.rpc('POST', 'disconnect', { id: c.id }).catch(msgOf);
      done();
      if (!r.ok) { st.error(r.out); return; }
      st.say(`Disconnected ${c.name}. Start a new chat for it to take effect.`);
      loadCx(true);
      return;
    }
    if (tr.nextElementSibling?.classList.contains('tk')) { tr.nextElementSibling.querySelector('input').focus(); return; }
    const row = el(`<table><tbody><tr class="tk"><td colspan="5"><div class="tkbox">${field(`Your token for ${esc(c.name)}`, '<input class="ctk" type="password" autocomplete="new-password" spellcheck="false">', '', esc(`Stored in ${c.stored || 'your own settings'}; used by you only.`))}
      <div class="acts"><button type="button" class="btn sm cs">Save</button><button type="button" class="btn ghost sm cc">Cancel</button><span class="sub st" role="alert"></span></div></div></td></tr></tbody></table>`).querySelector('tr');
    tr.after(row);
    const inp = row.querySelector('.ctk');
    const close = () => { row.remove(); btn.focus(); };
    const save = async () => {
      const sb = row.querySelector('.cs');
      if (sb.disabled) return;
      if (!inp.value.trim()) { row.querySelector('.st').textContent = 'Enter the token first.'; inp.focus(); return; }
      const done = busy(sb, 'Saving...');
      const r = await api.rpc('POST', 'connect', { id: c.id, token: inp.value }).catch(msgOf);
      done();
      inp.value = '';
      if (!r.ok) { row.querySelector('.st').textContent = r.out; inp.focus(); return; }
      st.say(`Connected ${c.name}. Start a new chat to use it.`);
      loadCx(true);
    };
    row.querySelector('.cs').addEventListener('click', save);
    row.querySelector('.cc').addEventListener('click', close);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); else if (e.key === 'Escape') close(); });
    inp.focus();
  }

  // ---- Publish: your own skills / agents into the Marketplace (paas-market mine / preview / share / unshare) ----
  let pubRows = null;
  paneP.innerHTML = `<div class="cx-bar"><div class="sub">${esc(PUB_NOTE)}</div><div class="row"><button type="button" class="btn ghost sm pub-new">${icon('plus')}New skill</button><button type="button" class="btn ghost sm pub-ref">${icon('refresh')}Refresh</button></div></div>
    <div class="pub-git"></div><div class="pub-slot"></div><div class="pub-body">${skeleton('table')}</div>`;
  const pubBody = paneP.querySelector('.pub-body');
  const pubSlot = paneP.querySelector('.pub-slot');
  const pubRef = paneP.querySelector('.pub-ref');
  const pubGit = paneP.querySelector('.pub-git');
  let gitSt = {};

  // the Marketplace in git: where it is, how people outside the VM add it (Claude Code and omp); root sets it up here
  async function loadGit() {
    const r = await api.rpc('GET', 'git').catch(msgOf);
    gitSt = r.ok ? r.git || {} : {};
    const root = !!r.root;
    if (!gitSt.url && !root) { pubGit.innerHTML = ''; return; }
    const mk = gitSt.name || 'paas';
    pubGit.innerHTML = `<div class="card gitc">${gitSt.url ? `<h3>Shared in git</h3>
      <div class="sub">Everything published here is also in <code>${esc(gitSt.url)}</code> (branch ${esc(gitSt.branch || 'main')}), a standard plugin marketplace${gitSt.synced ? `, last synced ${esc(day(gitSt.synced))} ${esc(new Date(gitSt.synced).toLocaleTimeString([], { timeStyle: 'short' }))}` : ''}. People outside this VM use it like any other marketplace:</div>
      <div class="cmds"><div class="sub">Claude Code: <code>/plugin marketplace add ${esc(gitSt.url)}</code> then <code>/plugin install &lt;name&gt;@${esc(mk)}</code></div>
      <div class="sub">omp: <code>omp plugin marketplace add ${esc(gitSt.url)}</code> then <code>omp plugin install &lt;name&gt;@${esc(mk)}</code></div></div>
      ${gitSt.error ? `<div class="alert" role="alert"><b>The last sync failed:</b> ${esc(gitSt.error)}</div>` : ''}
      ${(gitSt.conflicts || []).length ? `<div class="sub"><b>Not in git</b> (the name is taken there):<ul>${gitSt.conflicts.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}`
      : '<h3>Keep the Marketplace in git</h3><div class="sub">Give an empty GitLab project (or an existing plugin marketplace). Everything published here is committed there as the person who published it, and people outside the VM add it with /plugin marketplace add (Claude Code) or omp plugin marketplace add.</div>'}
      ${root ? `<details${gitSt.url ? '' : ' open'}><summary class="sub">${gitSt.url ? 'Change' : 'Set up'} (root)</summary><div class="row" style="align-items:flex-end;flex-wrap:wrap;gap:8px;margin-top:8px">
        ${field('Repository URL', `<input class="gu" type="url" placeholder="https://gitlab.example/ai/marketplace.git" value="${esc(gitSt.url || '')}" style="min-width:320px">`)}
        ${field('Branch', `<input class="gb" value="${esc(gitSt.branch || 'main')}" style="width:110px">`)}
        ${field('Token that may push (optional)', '<input class="gt" type="password" autocomplete="new-password" placeholder="kept from before when blank">', '', 'Blank: the token stored for this GitLab host (paas-user git-token) is used')}
        <button type="button" class="btn sm gs">Save and sync</button>${gitSt.url ? '<button type="button" class="btn ghost sm gn">Sync now</button>' : ''}<span class="sub gst" role="status"></span></div></details>` : ''}</div>`;
    const go = async (btn, path, body) => {
      const done = busy(btn, 'Syncing...');
      const x = await api.rpc('POST', path, body).catch(msgOf);
      done();
      pubGit.querySelector('.gst').textContent = x.ok ? 'Done.' : (x.out || 'Failed');
      if (x.ok) { await loadGit(); loadPub(); }
    };
    pubGit.querySelector('.gs')?.addEventListener('click', (e) => go(e.currentTarget, 'git-setup', { url: pubGit.querySelector('.gu').value.trim(), branch: pubGit.querySelector('.gb').value.trim(), token: pubGit.querySelector('.gt').value }));
    pubGit.querySelector('.gn')?.addEventListener('click', (e) => go(e.currentTarget, 'git-sync', {}));
  }

  async function loadPub() {
    const done = busy(pubRef, 'Loading...');
    loadGit();
    const r = await api.rpc('GET', 'mine').catch(msgOf);
    done();
    if (!r.ok) { pubBody.replaceChildren(errorBlock(r.out, loadPub)); return; }
    pubRows = r.rows || [];
    renderPub();
  }

  const pubState = (m) => (m.taken_by ? ['fail', `Name taken by ${m.taken_by}`] : m.published && m.changed ? ['warn', 'Changed since published']
    : m.published ? ['ok', 'Published'] : ['', 'Not published']);

  function renderPub() {
    if (!pubRows.length) {
      pubBody.replaceChildren(emptyBlock('Skills live in ~/.claude/skills/<name>/SKILL.md and agents in ~/.claude/agents/<name>.md. Make one with New skill, or ask Claude to write one.', 'New skill', newSkill, { icon: 'box', title: 'No skills or agents of your own yet' }));
      return;
    }
    const acts = (m) => {
      if (m.taken_by) return '<span class="sub">Rename yours to publish it</span>';
      if (!m.published) return '<button type="button" class="btn sm" data-p="publish">Publish</button>';
      return `${m.changed ? '<button type="button" class="btn sm" data-p="publish">Update</button>' : '<button type="button" class="btn ghost sm" data-p="publish">Details</button>'}<button type="button" class="btn ghost danger sm" data-p="unpublish">Unpublish</button>`;
    };
    pubBody.innerHTML = `<div class="table-wrap"><table class="pub"><thead><tr><th scope="col">Name</th><th scope="col">Status</th><th scope="col" class="n">Files</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>${pubRows.map((m) => {
      const [cls, label] = pubState(m);
      return `<tr data-id="${esc(m.id)}"><td><div class="row"><span class="tag">${KIND[m.kind]}</span><span class="nm">${m.kind === 'skill' ? '/' : ''}${esc(m.name)}</span></div>
        <div class="sub d" title="${esc(m.description)}">${esc(m.description || 'No description')}</div>${m.summary ? `<div class="sub"><b>For:</b> ${esc(m.summary)}</div>` : ''}</td>
        <td><span class="pill ${cls}">${esc(label)}</span>${m.published && m.updated ? `<div class="sub">${esc(day(m.updated))}</div>` : ''}${m.secrets ? '<div class="sub">Contains what looks like a secret</div>' : ''}${m.git === 'in git' && !m.changed ? '<div class="sub">In git</div>' : m.git ? '<div class="sub" title="Sent to the git marketplace within a minute">Going to git...</div>' : ''}</td>
        <td class="n">${m.files}<div class="sub">${fmtSize(m.total || 0)}</div></td><td><div class="acts">${acts(m)}</div></td></tr>`;
    }).join('')}</tbody></table></div>`;
    pubBody.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => pubAct(b.closest('tr').dataset.id, b.dataset.p, b)));
  }

  async function pubAct(id, a, btn) {
    const m = pubRows.find((r) => r.id === id) || {};
    if (a === 'unpublish') {
      if (!(await confirmInline(btn, { title: `Unpublish ${m.name}?`, text: 'It leaves the Marketplace. Your own copy stays, and people who added it keep theirs.', confirmLabel: 'Unpublish', danger: true })).ok) return;
      const done = busy(btn, 'Working...');
      const r = await api.rpc('POST', 'unshare', { ids: [id] }).catch(msgOf);
      done();
      if (!r.ok) { st.error(r.out); return; }
      st.say(`Unpublished ${m.name}.`);
      pubSlot.innerHTML = '';
      await loadPub(); load();
      return;
    }
    const done = busy(btn, 'Checking...');
    const r = await api.rpc('POST', 'preview', { id }).catch(msgOf);
    done();
    if (!r.ok) { st.error(r.out); return; }
    previewForm(r.preview, btn);
  }

  // what publishing takes, before it happens: files in / left out, warnings, secrets (blocked), what it's for, tags
  function previewForm(p, back, note = '') {
    const verb = p.published ? (p.changed ? 'Update' : 'Save') : 'Publish';
    const blocked = p.secrets.length || p.taken_by;
    const inc = p.files.filter((f) => f.included);
    pubSlot.innerHTML = `<div class="card nf pv"><div><h3>${verb} ${p.kind === 'skill' ? '/' : ''}${esc(p.name)} <span class="sub">${KIND[p.kind]}</span></h3>
      ${note ? `<div class="sub">${esc(note)}</div>` : ''}<div class="sub">${esc(p.description || 'No description in its header.')}</div></div>
      ${p.taken_by ? `<div class="alert" role="alert"><b>The name is taken.</b> ${esc(p.taken_by)} already has a ${esc(KIND[p.kind].toLowerCase())} called ${esc(p.name)} in the Marketplace. Rename yours (folder or file, and name: in its header) to publish it.</div>` : ''}
      ${p.secrets.length ? `<div class="alert" role="alert"><b>Publishing is blocked: this looks like it contains a secret.</b> Everyone on the VM could read it. Take it out (use a placeholder such as &lt;your-token&gt;, or read it from an environment variable), then try again.
        <ul>${p.secrets.slice(0, 20).map((x) => `<li>${esc(x.file)}, line ${x.line}: ${esc(x.what)}</li>`).join('')}</ul></div>` : ''}
      <div class="fields">
        ${field('What it is for (optional)', `<input class="ps" maxlength="200" autocomplete="off" placeholder="One line, e.g. Morning health check of the VMs" value="${esc(p.summary)}">`)}
        ${field('Tags (optional)', `<input class="pt" autocomplete="off" placeholder="ops, vm, reports" value="${esc((p.tags || []).join(', '))}">`, '', 'Comma-separated, up to 8.')}
      </div>
      <div><div class="sub"><b>Files</b>: ${inc.length} included, ${fmtSize(p.total)} of ${fmtSize(p.limit)}</div>
      <div class="table-wrap files"><table><thead><tr><th scope="col">File</th><th scope="col" class="n">Size</th><th scope="col">In it</th></tr></thead><tbody>${p.files.map((f) => `<tr class="${f.included ? '' : 'left'}"><td class="p">${esc(f.path)}</td><td class="n">${fmtSize(f.size)}</td><td>${f.included ? 'Included' : `Left out: ${esc(f.why)}`}</td></tr>`).join('')}</tbody></table></div></div>
      ${p.warnings.length ? `<div class="sub"><b>Check before publishing</b><ul>${p.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
      <div class="acts"><button type="button" class="btn pp"${blocked ? ' disabled' : ''}>${verb}</button><button type="button" class="btn ghost pc">Cancel</button><span class="sub pst" role="alert"></span></div></div>`;
    const close = () => { pubSlot.innerHTML = ''; pubSlot.onkeydown = null; if (back?.isConnected) back.focus(); };
    pubSlot.querySelector('.pc').addEventListener('click', close);
    pubSlot.onkeydown = (e) => { if (e.key === 'Escape') close(); };
    const go = async () => {
      const b = pubSlot.querySelector('.pp');
      if (b.disabled) return;
      const done = busy(b, `${verb === 'Publish' ? 'Publishing' : 'Saving'}...`);
      const r = await api.rpc('POST', 'share', { id: p.id, summary: pubSlot.querySelector('.ps').value, tags: pubSlot.querySelector('.pt').value }).catch(msgOf);
      done();
      if (!r.ok) { pubSlot.querySelector('.pst').textContent = r.out.replace(/^paas-market: /, ''); return; }
      pubSlot.innerHTML = ''; pubSlot.onkeydown = null;
      st.say(verb === 'Publish' ? `Published ${p.name}: everyone can add it from Browse.` : `Updated ${p.name} in the Marketplace.`);
      await loadPub(); load();
    };
    pubSlot.querySelector('.pp').addEventListener('click', go);
    pubSlot.querySelectorAll('input').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } }));
    goTo(pubSlot, 'start');
    (blocked ? pubSlot.querySelector('.pc') : pubSlot.querySelector('.ps')).focus();
  }

  // New skill: created in your own Claude only, then the preview offers to publish it
  function newSkill() {
    pubSlot.innerHTML = `<div class="card nf"><div><h3>New skill</h3><div class="sub">Created in your own Claude (~/.claude/skills). Publishing it is the next step, and optional.</div></div>
      <div class="fields">
        ${field('Name', '<input class="sn" autocomplete="off" placeholder="e.g. vm-patching">', '', 'Lower-case letters, digits and dashes. You run it as /name.')}
        ${field('Description', '<input class="sd" autocomplete="off" placeholder="What it does and when to use it">', '', 'Claude reads this to know when to use it.')}
        ${field('Instructions (Markdown)', '<textarea class="sb mono" rows="8" placeholder="Steps, commands, checks, what to report"></textarea>', 'wide')}
      </div>
      <div class="acts"><button type="button" class="btn sc">Create</button><button type="button" class="btn ghost sx">Cancel</button><span class="sub sst" role="alert"></span></div></div>`;
    const v = (c) => pubSlot.querySelector(c).value;
    const close = () => { pubSlot.innerHTML = ''; pubSlot.onkeydown = null; paneP.querySelector('.pub-new').focus(); };
    pubSlot.querySelector('.sx').addEventListener('click', close);
    const create = async () => {
      const b = pubSlot.querySelector('.sc');
      if (b.disabled) return;
      const name = v('.sn').trim();
      const done = busy(b, 'Creating...');
      const r = await api.rpc('POST', 'new', { kind: 'skill', local: true, name, description: v('.sd'), body: v('.sb') }).catch(msgOf);
      done();
      if (!r.ok) { pubSlot.querySelector('.sst').textContent = r.out.replace(/^paas-market: /, ''); return; }
      await loadPub();
      const p = await api.rpc('POST', 'preview', { id: `skill/${name}` }).catch(msgOf);
      if (!p.ok) { close(); st.say(`Created /${name}. Start a new chat to use it.`); return; }
      previewForm(p.preview, paneP.querySelector('.pub-new'), `Created /${name} in your own Claude. Publish it so others can add it, or Cancel to keep it to yourself.`);
    };
    pubSlot.querySelector('.sc').addEventListener('click', create);
    pubSlot.onkeydown = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); create(); }
    };
    goTo(pubSlot, 'start');
    pubSlot.querySelector('.sn').focus();
  }
  paneP.querySelector('.pub-new').addEventListener('click', newSkill);
  pubRef.addEventListener('click', loadPub);
  cxRef.addEventListener('click', () => loadCx(true));
  load();
}

export function unmount(container) { container.innerHTML = ''; }
