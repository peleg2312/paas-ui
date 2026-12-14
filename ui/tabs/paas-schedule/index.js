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

// Schedule tab: jobs that run a prompt or skill at set times, their next run and run history (data: server.js).
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WHY = { scheduled: 'Scheduled', 'run now': 'Run by you', webhook: 'Webhook' };
// webhook triggers (docs/TRIGGERS.md): the kinds the gate tells apart, as the form offers them
const EVENTS = [['push', 'Push'], ['merge_request', 'Merge request'], ['issue', 'Issue'], ['note', 'Comment'], ['pipeline', 'Pipeline'], ['alert', 'Monitoring alert (any JSON)']];
const evName = (k) => (EVENTS.find((e) => e[0] === k) || [k, k])[1];
function copyText(text, btn) {
  const ok = () => { const h = btn.innerHTML; btn.textContent = 'Copied'; setTimeout(() => { btn.innerHTML = h; }, 1500); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(ok, () => fallback());
  else fallback();
  function fallback() {
    const i = btn.parentElement.querySelector('input');
    if (i) { i.focus(); i.select(); try { document.execCommand('copy'); ok(); } catch { /* the text stays selected */ } }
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

const CSS = `
.paas .p{font:12.5px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;color:hsl(var(--muted-foreground));margin-top:4px;white-space:pre-wrap;max-height:60px;overflow:hidden;cursor:pointer}
.paas .p.open{max-height:none}
.paas .t{font-weight:600;font-size:14px}
.paas .meta{display:flex;gap:8px 24px;flex-wrap:wrap;margin-top:10px;font-size:13px}
.paas .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.paas .form{display:grid;gap:14px;margin-top:12px}
.paas .three{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}
.paas textarea{font:12.5px/1.55 ui-monospace,Menlo,monospace;min-height:110px}
.paas pre{white-space:pre-wrap;font:12.5px/1.55 ui-monospace,Menlo,monospace;background:hsl(var(--background));border:1px solid hsl(var(--border));border-radius:10px;padding:12px;max-height:420px;overflow:auto;margin-top:10px}
.paas .f-st.fail{color:hsl(var(--destructive))}
.paas .hook{margin-top:10px;display:grid;gap:6px}
.paas .hook .row input{flex:1 1 320px;min-width:0;min-height:32px;padding:4px 10px;border:1px solid hsl(var(--input));border-radius:8px;background:hsl(var(--background));color:inherit;font:12.5px/1.5 ui-monospace,Menlo,monospace}
.paas .hook .tok{border:1px solid hsl(var(--primary));border-radius:10px;padding:10px 12px;display:grid;gap:6px}
.paas .checks{display:flex;gap:6px 16px;flex-wrap:wrap}.paas .checks label{display:flex;gap:6px;align-items:center;font-weight:400;font-size:13px}
@media (pointer:coarse){.paas .acts .btn.danger{margin-left:auto}}`;

export function mount(container, api) {
  let jobs = [];
  let tz = '';
  let info = {};          // clock ('system' | 'ui'), model, budget
  let open = null;        // job id whose history is shown
  let user = '';
  const revealed = {};    // job id -> a webhook token just made: shown until the tab is left (only its hash is stored)
  const hookUrl = (j) => `${location.origin}/paas-gate/hook/${encodeURIComponent(user)}/${encodeURIComponent(j.id)}`;
  const fmt = (iso) => (iso ? new Date(iso).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...(tz ? { timeZone: tz } : {}) }) : '—');
  const when = (j) => (j.trigger === 'webhook' ? `On ${(j.hook?.events || []).map(evName).join(', ') || 'no events'}${j.hook?.project ? ` in ${j.hook.project}` : ''}${j.hook?.branch ? `, branch ${j.hook.branch}` : ''}${j.hook?.label ? `, label ${j.hook.label} added` : ''}${j.hook?.status ? `, status ${j.hook.status}` : ''}`
    : j.repeat === 'weekly' ? `Every ${DAYS[j.day]} at ${j.time}` : j.repeat === 'weekdays' ? `Weekdays at ${j.time}` : `Every day at ${j.time}`);
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas">
    ${header('Schedule', 'Run a question or a skill at set times, or when GitLab or a monitoring alert calls a webhook. Each run is saved in Reports and appears under Conversations.', '<span class="slot"></span>')}
    <div class="body">${skeleton('cards')}</div></div>`;
  const root = container.querySelector('.paas');
  const body = root.querySelector('.body');
  const st = statusLine(root);
  const newBtn = el(`<button class="btn new">${icon('plus')} New schedule</button>`);
  root.querySelector('.actions').appendChild(newBtn);
  newBtn.addEventListener('click', () => form({}));

  async function load() {
    try { const r = await api.rpc('GET', 'jobs'); jobs = r.jobs; tz = r.tz || ''; info = r; user = r.user || ''; } catch (e) {
      body.innerHTML = ''; body.appendChild(errorBlock(e.message || e, load)); return;
    }
    list();
  }

  function list() {
    if (!jobs.length) {
      body.innerHTML = '';
      const e = emptyBlock('Run a question or a skill at set times. Start from an example or create your own.', 'Create your first schedule', () => form({}), { icon: 'calendar', title: 'Nothing scheduled yet' });
      const ex = el(`<div class="acts"><button class="btn ghost" data-ex="0">A morning summary every weekday at 07:00</button>
        <button class="btn ghost" data-ex="1">A weekly report every Monday at 07:00</button></div>`);
      const ps = [{ name: 'Morning summary', prompt: 'Summarize what changed overnight and what needs my attention today', repeat: 'weekdays', time: '07:00' }, { name: 'Weekly report', prompt: 'Make the weekly report as an Excel file', repeat: 'weekly', day: 1, time: '07:00' }];
      ex.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => form(ps[b.dataset.ex])));
      e.appendChild(ex);
      body.appendChild(e);
      return;
    }
    body.innerHTML = jobs.map((j) => {
      const last = j.runs?.[0];
      const paused = !j.enabled;
      const status = j.running ? '<span class="pill warn">Running</span>' : paused ? '<span class="tag">Paused</span>'
        : last ? `<span class="pill ${last.ok ? 'ok' : 'fail'}">${last.ok ? 'OK' : 'Failed'}</span>` : '<span class="tag">Not run yet</span>';
      return `<div class="card" data-id="${esc(j.id)}">
        <div class="spread"><div class="t">${esc(j.name)}</div>${status}</div>
        <div class="p" tabindex="0" role="button" aria-expanded="false" title="Click to show the full prompt">${esc(j.prompt)}</div>
        <div class="meta"><span><b>${esc(when(j))}</b>${tz ? ` <span class="sub">(${esc(tz)})</span>` : ''}</span><span>Next: ${paused ? 'paused' : j.trigger === 'webhook' ? 'on the next matching event' : esc(fmt(j.next))}</span>
          <span>Last: ${last ? esc(fmt(last.at)) : 'never'}</span><span class="sub">in ${esc(j.folder)}</span></div>
        ${j.trigger === 'webhook' ? `<div class="hook"><div class="row"><label class="sub" for="u-${esc(j.id)}">Webhook URL</label><input id="u-${esc(j.id)}" readonly value="${esc(hookUrl(j))}"><button class="btn ghost sm" data-copy="url">${icon('copy')} Copy URL</button></div>
          ${revealed[j.id] ? `<div class="tok"><div class="row"><label class="sub" for="t-${esc(j.id)}">Secret token</label><input id="t-${esc(j.id)}" readonly value="${esc(revealed[j.id])}"><button class="btn ghost sm" data-copy="token">${icon('copy')} Copy token</button></div>
            <span class="sub">Copy it now: it is shown only this once (only a fingerprint of it is stored). In GitLab: Settings > Webhooks, URL above, Secret token. Tools that cannot set a header may add ?token=… to the URL.</span></div>`
            : `<div class="row"><span class="sub">${j.hasToken ? 'Secret token: set (shown only when made).' : 'No token yet.'}</span><button class="btn link sm" data-a="token">${icon('key')} Generate new token</button></div>`}</div>` : ''}
        ${last && !last.ok && !j.running ? `<div class="sub" style="color:hsl(var(--destructive))">Last run failed. Open the runs list and View the report to see why.</div>` : ''}
        <div class="acts"><button class="btn ghost" data-a="run">${icon('play')} Run now</button><button class="btn ghost" data-a="toggle">${paused ? `${icon('play')} Resume` : `${icon('pause')} Pause`}</button>
          <button class="btn ghost" data-a="edit">${icon('edit')} Edit</button><button class="btn link" data-a="hist">${open === j.id ? 'Hide runs' : `Runs (${j.runs?.length || 0})`}</button>
          <button class="btn danger" data-a="del">${icon('trash')} Delete</button></div>
        ${open === j.id ? `<div class="table-wrap"><table><thead><tr><th>When</th><th>Result</th><th>Details</th><th><span class="sr">Report and chat</span></th></tr></thead><tbody>${(j.runs || []).map((r) => `<tr><td>${esc(fmt(r.at))}</td><td>${r.ok ? '<span class="pill ok">OK</span>' : '<span class="pill fail">Failed</span>'}</td>
          <td class="sub">${esc(WHY[r.why] || r.why)}${r.event ? `: ${esc(r.event)}` : ''} · ${esc(dur(r.seconds))}</td><td><div class="row"><button class="btn link sm" data-rep="${esc(r.report)}">View</button>${r.session ? `<button class="btn link sm" data-chat="${esc(r.session)}" title="Open this run's conversation in Chat and ask follow-up questions">Continue in Chat</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="4" class="sub">No runs yet</td></tr>'}</tbody></table></div><div class="rep" aria-live="polite"></div>` : ''}
      </div>`;
    }).join('');
    body.querySelectorAll('.p').forEach((p) => {
      const tog = () => { p.classList.toggle('open'); p.setAttribute('aria-expanded', p.classList.contains('open')); };
      p.addEventListener('click', tog);
      p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
    });
    body.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => act(b.closest('.card').dataset.id, b.dataset.a, b)));
    body.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => copyText(b.parentElement.querySelector('input').value, b)));
    body.querySelectorAll('[data-chat]').forEach((b) => b.addEventListener('click', () => openChat(b.dataset.chat)));
    body.querySelectorAll('[data-rep]').forEach((b) => b.addEventListener('click', async () => {
      const rep = b.closest('.card').querySelector('.rep');
      rep.innerHTML = skeleton('list');
      rep.scrollIntoView({ block: 'nearest' });
      const r = await api.rpc('GET', `report?file=${encodeURIComponent(b.dataset.rep)}`).catch((x) => ({ out: String(x.message || x) }));
      if (!r.ok) { rep.innerHTML = `<div class="alert" role="alert">Could not load this report: ${esc(r.out)}</div>`; return; }
      rep.innerHTML = `<pre>${esc(r.text)}</pre><div class="acts"><button class="btn ghost sm" data-x>Close</button></div>`;
      rep.querySelector('[data-x]').addEventListener('click', () => { rep.innerHTML = ''; });
    }));
  }

  async function act(id, a, btn) {
    const j = jobs.find((x) => x.id === id);
    if (a === 'edit') return form(j);
    if (a === 'hist') { open = open === id ? null : id; return list(); }
    if (a === 'token') {
      const c = await confirmInline(btn, { title: 'Make a new secret token?', text: 'The current token stops working at once: paste the new one into GitLab or the alert tool.', confirmLabel: 'Generate new token' });
      if (!c.ok) return;
      const r = await api.rpc('POST', 'job-token', { id }).catch((x) => ({ ok: false, out: String(x.message || x) }));
      if (!r.ok) { st.error(r.out); return; }
      revealed[id] = r.token;
      await load();
      st.say('New token made. Copy it now: it is shown only this once.');
      return;
    }
    if (a === 'del') {
      const c = await confirmInline(btn, { title: `Delete "${j.name}"?`, text: 'Past reports stay in Reports.', confirmLabel: 'Delete', danger: true });
      if (!c.ok) return;
    }
    st.say('');
    const restore = busy(btn, a === 'run' ? 'Starting…' : '…');
    let r;
    try {
      r = await (a === 'run' ? api.rpc('POST', 'run', { id }) : a === 'del' ? api.rpc('POST', 'job-delete', { id }) : api.rpc('POST', 'job', { ...j, enabled: !j.enabled }));
    } catch (x) { r = { ok: false, out: String(x.message || x) }; } finally { restore(); }
    await load();
    if (!r.ok) st.error(r.out);
    else if (a === 'run') st.say(`Started "${j.name}". The result appears under Runs in about a minute.`);
  }

  function form(j) {
    body.innerHTML = `<div class="card"><div class="t">${j.id ? 'Edit schedule' : 'New schedule'}</div>
      <form class="form">
        <div class="field"><label for="f-name">Name *</label><input id="f-name" class="f-name" required value="${esc(j.name || '')}" placeholder="Morning check"></div>
        <div class="field"><label for="f-prompt">Prompt *</label><small class="sub" id="h-prompt">What Claude should do: a question, or a skill like /morning-check</small>
          <textarea id="f-prompt" class="f-prompt" required aria-describedby="h-prompt" placeholder="Summarize the open tickets and list the urgent ones">${esc(j.prompt || '')}</textarea></div>
        <div class="field"><label for="f-trigger">Starts</label><select id="f-trigger" class="f-trigger">
          <option value="time"${j.trigger !== 'webhook' ? ' selected' : ''}>At set times</option><option value="webhook"${j.trigger === 'webhook' ? ' selected' : ''}>On an event (GitLab or monitoring webhook)</option></select></div>
        <div class="w-hook">
          <div class="field"><span id="l-ev" style="font-weight:600;font-size:13px">Events *</span><div class="checks" role="group" aria-labelledby="l-ev">${EVENTS.map(([k, l]) => `<label><input type="checkbox" class="f-ev" value="${k}"${(j.hook?.events || ['merge_request']).includes(k) ? ' checked' : ''}> ${esc(l)}</label>`).join('')}</div></div>
          <div class="three">
            <div class="field"><label for="f-project">Project</label><input id="f-project" class="f-project" value="${esc(j.hook?.project || '')}" placeholder="group/* (any when empty)"></div>
            <div class="field"><label for="f-branch">Branch</label><input id="f-branch" class="f-branch" value="${esc(j.hook?.branch || '')}" placeholder="main, release/*"></div>
            <div class="field"><label for="f-label">Label added</label><input id="f-label" class="f-label" value="${esc(j.hook?.label || '')}" placeholder="claude"></div>
            <div class="field"><label for="f-status">Status</label><input id="f-status" class="f-status" value="${esc(j.hook?.status || '')}" placeholder="failed, firing"></div>
          </div>
          <small class="sub">Empty filters match everything. Branch: pushes, merge requests (target), comments on them, pipelines. Label: issues and merge requests, only when that label was just added. Status: pipelines (failed…) and alerts (firing, resolved). * and ** work as wildcards; several values with commas. The event is added after your prompt as untrusted data; after saving you get the URL and a secret token.</small>
        </div>
        <div class="three w-time">
          <div class="field"><label for="f-repeat">Repeat</label><select id="f-repeat" class="f-repeat">${[['daily', 'Every day'], ['weekdays', 'Weekdays (Mon–Fri)'], ['weekly', 'Once a week']].map(([v, l]) => `<option value="${v}"${(j.repeat || 'weekdays') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="field day"><label for="f-day">Day</label><select id="f-day" class="f-day">${DAYS.map((d, i) => `<option value="${i}"${Number(j.day ?? 1) === i ? ' selected' : ''}>${d}</option>`).join('')}</select></div>
          <div class="field"><label for="f-time">Time</label><input id="f-time" class="f-time" type="time" aria-describedby="h-time" value="${esc(j.time || '07:00')}"><small class="sub" id="h-time">VM clock${tz ? ` (${esc(tz)})` : ''}</small></div>
        </div>
        <div class="field"><label for="f-folder">Folder</label><input id="f-folder" class="f-folder" aria-describedby="h-folder" value="${esc(j.folder || '~/chats')}"><small class="sub" id="h-folder">~/chats for a plain chat, or a project folder</small></div>
        <div class="sub">Runs without anyone watching: anything that would ask for permission is skipped, so keep scheduled prompts to checks and reports. Each run uses the ${esc(info.model || 'sonnet')} model, stops after 30 minutes or about $${esc(info.budget || '2')}, and the last 20 runs are kept.
          ${info.clock === 'system' ? 'Jobs run on time even when you are signed out.' : 'Jobs run only while your workspace is open (signed in in the last hour); a missed run is caught up within an hour.'}</div>
        <div class="acts"><button type="submit" class="btn f-save">Save</button><button type="button" class="btn ghost f-cancel">Cancel</button><span class="f-st" role="status" aria-live="polite"></span></div>
      </form></div>`;
    const v = (c) => body.querySelector(c).value;
    const dayVis = () => {
      const hook = v('.f-trigger') === 'webhook';
      body.querySelector('.w-hook').style.display = hook ? '' : 'none';
      body.querySelector('.w-time').style.display = hook ? 'none' : '';
      body.querySelector('.day').style.display = v('.f-repeat') === 'weekly' ? '' : 'none';
    };
    body.querySelector('.f-repeat').addEventListener('change', dayVis);
    body.querySelector('.f-trigger').addEventListener('change', dayVis);
    dayVis();
    body.querySelector('.f-name').focus();
    body.querySelector('.f-cancel').addEventListener('click', list);
    body.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fst = body.querySelector('.f-st');
      const restore = busy(body.querySelector('.f-save'), 'Saving…');
      let r;
      try {
        r = await api.rpc('POST', 'job', { id: j.id, enabled: j.enabled !== false, name: v('.f-name'), prompt: v('.f-prompt'),
          repeat: v('.f-repeat'), day: Number(v('.f-day')), time: v('.f-time'), folder: v('.f-folder'), trigger: v('.f-trigger'),
          hook: { events: [...body.querySelectorAll('.f-ev:checked')].map((c) => c.value), project: v('.f-project'), branch: v('.f-branch'), label: v('.f-label'), status: v('.f-status') } });
      } catch (x) { r = { out: String(x.message || x) }; } finally { restore(); }
      if (!r.ok) { fst.className = 'f-st fail'; fst.textContent = r.out; return; }
      fst.className = 'f-st';
      if (r.token) revealed[r.id] = r.token;
      await load();
      if (r.token) st.say('Saved. Copy the webhook URL and the secret token now: the token is shown only this once.');
    });
  }

  load();
  const poll = setInterval(() => { if (!body.querySelector('.f-save') && jobs.some((j) => j.running)) load(); }, 3000);   // until running jobs finish
  container.addEventListener('paas-unmount', () => clearInterval(poll), { once: true });
}

export function unmount(container) {
  container.dispatchEvent(new Event('paas-unmount'));
  container.innerHTML = '';
}
