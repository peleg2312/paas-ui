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

// Status tab: Health (model profile, machine, brain checks, Bash sandbox, MCP servers) and Usage (tokens, estimated cost); data: server.js.
const gb = (n) => `${(n / 1073741824).toFixed(1)} GB`;
const dur = (s) => (s >= 86400 ? `${Math.floor(s / 86400)} d ${Math.floor((s % 86400) / 3600)} h` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`);
const LABEL = { ok: 'OK', warn: 'Check', fail: 'Problem' };
const HINT = { ok: 'Working', warn: 'Worth a look, not broken', fail: 'Needs fixing' };

// Tab-specific rules only; the common look is PAAS_CSS.
const CSS = `
.paas td.g{color:hsl(var(--muted-foreground));width:150px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;font-weight:600}.paas td.s{width:100px;white-space:nowrap}
.paas .fix{margin-top:4px;font-size:13px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.paas .fix code{background:hsl(var(--muted));border-radius:6px;padding:1px 6px;font-size:12px}
.paas .busy{opacity:.6;transition:opacity .15s}
.paas .chart{position:relative;height:200px;display:flex;align-items:flex-end;gap:3px;border-bottom:1px solid hsl(var(--border));overflow-x:auto}
.paas .bar{flex:1;min-width:2px;border-radius:4px 4px 0 0;background:hsl(var(--primary));opacity:.85}
.paas .hit{flex:1;min-width:4px;height:100%;display:flex;align-items:flex-end;cursor:pointer}
.paas .hit:hover .bar,.paas .hit:focus-visible .bar{opacity:1}
.paas .hit:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:-2px}
.paas .axis{display:flex;justify-content:space-between;color:hsl(var(--muted-foreground));font-size:12px;margin-top:6px}
.paas .tip{position:absolute;pointer-events:none;background:hsl(var(--popover));color:hsl(var(--popover-foreground));border:1px solid hsl(var(--border));border-radius:8px;padding:6px 10px;font-size:12px;white-space:nowrap;box-shadow:0 8px 24px hsl(var(--foreground)/.15);display:none;z-index:5}
.paas .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:16px}
.paas .meter{height:3px;border-radius:3px;background:var(--paas-gradient,hsl(var(--primary)));margin-top:6px}
.paas .name{max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:640px){.paas td.g{width:auto}.paas .name{max-width:150px}.paas .checks td.g{display:none}.paas .checks td.s{width:auto}.paas .checks .sub,.paas .checks .fix code{overflow-wrap:anywhere}}`;

const pill = (s) => `<span class="pill ${s}" title="${HINT[s]}">${LABEL[s]}</span>`;
const fmtTok = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : `${n}`);
const fmtUsd = (n) => (n >= 100 ? `$${n.toFixed(0)}` : `$${n.toFixed(2)}`);
const shortPath = (p) => esc(String(p || '').replace(/^\/home\/[^/]+|^\/Users\/[^/]+|^\/root/, '~'));
const mcpErr = (m) => (/ENOENT/.test(m) ? 'Claude is not installed for this user: ask your admin.'
  : /timed out|ETIMEDOUT|killed/i.test(m) ? 'Checking the servers took too long. Press "Run again" to try once more.'
  : m ? `Could not check MCP servers: ${m}` : 'No MCP servers are set up yet.');
const copy = async (text, st) => {
  try { await navigator.clipboard.writeText(text); st.say('Copied.'); } catch { st.error('Could not copy. Select the command and copy it by hand.'); }
};

// ---- Model: which model profile my chats use (paas-model), switch it, and check the model server still does tool calls
const WHY = { mine: 'your choice', brain: 'from team brain', default: 'the VM default', none: '' };
const ms = (n) => (n == null ? '' : n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`);
// one compatibility result (paas-model check --json) as table rows; the Users tab has the same renderer
const checkRows = (r) => {
  if (!r.plain) return `<div class="alert">${esc(r.error || r.out || 'Check failed')}</div>`;
  const row = (name, x, detail) => `<tr><td>${name}<div class="sub">${esc(x.ok ? detail : x.error || 'failed')}</div></td><td class="n">${ms(x.ms)}</td><td class="s">${pill(x.ok ? 'ok' : 'fail')}</td></tr>`;
  return `<div class="table-wrap"><table>
    ${row('Tool call', r.plain, `tool_use came back${r.plain.input ? `: ${JSON.stringify(r.plain.input)}` : ''}${r.plain.model ? ` · model ${r.plain.model}` : ''}`)}
    ${row('Streaming', r.stream, `SSE parsed, ${r.stream.events} events, tool input rebuilt${r.stream.first_byte_ms != null ? ` · first byte ${ms(r.stream.first_byte_ms)}` : ''}`)}
    <tr><td>Engine<div class="sub">${esc(r.engine_version)}</div></td><td class="n"></td><td class="s"></td></tr></table></div>
    <div class="sub" style="margin-top:6px">${esc(r.label)} (${esc(r.profile)}) · ${esc(r.url)}${r.has_key ? '' : ' · no key set'} · checked ${new Date(r.at).toLocaleTimeString()}</div>`;
};

function mountModel(box, api) {
  let info = null;
  async function load(said) {
    const r = await api.rpc('GET', 'model').catch((e) => ({ out: String(e.message || e) }));
    if (!r.ok) { box.hidden = /not installed/.test(r.out || ''); box.innerHTML = `<h3>Model</h3><div class="sub">${esc(r.out || '')}</div>`; return; }
    info = r;
    box.hidden = false;
    render(said);
  }
  function render(said) {
    const c = info.current || {};
    const cur = info.profiles.find((p) => p.name === c.profile);
    if (!info.profiles.length) { box.innerHTML = '<h3>Model</h3><div class="sub">No model profiles on this VM: Claude Code uses the VM\'s own model settings.</div>'; return; }
    const opt = (p) => `<option value="${esc(p.name)}"${c.choice === p.name ? ' selected' : ''}>${esc(p.label)} · ${esc(p.model)}${p.default ? ' (VM default)' : ''}</option>`;
    box.innerHTML = `<h3>Model</h3>
      <div class="row" style="margin:4px 0 10px;flex-wrap:wrap"><b>${cur ? esc(cur.label) : 'VM settings'}</b>
        ${cur ? `<span class="sub">${esc(cur.model)} · ${esc(cur.engine === 'omp' ? 'omp engine' : 'Claude Code')} · ${esc(c.source === 'brain' ? `${WHY.brain} ${c.brain}` : WHY[c.source])}</span>` : '<span class="sub">no profile in force</span>'}
        ${c.stale ? `<span class="pill warn" title="Your settings still hold ${esc(c.applied || 'no profile')}">Not applied yet</span><button type="button" class="btn sm m-apply">Apply</button>` : ''}</div>
      <div class="row" style="align-items:flex-end;flex-wrap:wrap"><div class="field" style="margin:0;min-width:260px"><label for="m-pick">Use for my chats</label>
        <select id="m-pick" class="m-pick"><option value=""${c.choice ? '' : ' selected'}>Automatic (team brain, else VM default)</option>${info.profiles.map(opt).join('')}</select></div>
        <button type="button" class="btn m-use">Switch</button><button type="button" class="btn ghost m-check">${icon('check')}Check</button></div>
      <div class="sub m-said" role="status" style="margin-top:8px">${esc(said || 'New chats use the model you switch to; open chats keep theirs.')}</div>
      <div class="m-res" style="margin-top:8px"></div>`;
    const q = (s) => box.querySelector(s);
    q('.m-apply')?.addEventListener('click', async (e) => {
      const restore = busy(e.currentTarget, 'Applying…');
      const r = await api.rpc('POST', 'model-apply', {}).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (r.ok) { info = r; render('Applied: new chats use it.'); } else q('.m-said').textContent = r.out;
    });
    q('.m-use').addEventListener('click', async (e) => {
      const restore = busy(e.currentTarget, 'Switching…');
      const r = await api.rpc('POST', 'model-use', { name: q('.m-pick').value || null }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (r.ok) { info = r; render(`Switched to ${r.current?.label || r.current?.profile || 'the VM settings'}: new chats use it.`); } else q('.m-said').textContent = r.out;
    });
    q('.m-check').addEventListener('click', async (e) => {
      const name = q('.m-pick').value || c.profile;
      if (!name) { q('.m-res').innerHTML = '<div class="sub">Pick a profile to check.</div>'; return; }
      const restore = busy(e.currentTarget, 'Checking (up to a minute)…');
      q('.m-res').innerHTML = '';
      const r = await api.rpc('POST', 'model-check', { name }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      q('.m-res').innerHTML = checkRows(r);
    });
  }
  load();
}

function mountHealth(container, api) {
  container.innerHTML = `${header('Health', 'This machine, Claude Code, its sandbox and your brains, live', '<span class="slot"></span>')}
    <div class="card model" hidden></div>
    <div class="top">${skeleton('cards')}</div>
    <div class="sec-label">MCP servers</div><div class="card" style="margin-top:0"><div class="mcp sub">Starting each server to test it (up to a minute)…</div></div>`;
  const head = container.querySelector('.actions');
  const btn = el(`<button type="button" class="btn">${icon('refresh')}Run again</button>`);
  head.append(btn);
  const st = statusLine(container);
  const top = container.querySelector('.top');
  const mcpEl = container.querySelector('.mcp');
  let shown = false;   // a finished MCP table is on screen: keep it (dimmed) while re-testing

  async function loadStatus() {
    let d;
    try { d = await api.rpc('GET', 'status'); } catch (e) { console.error(e); top.replaceChildren(errorBlock(e.message || e, loadStatus)); return; }
    const m = d.machine;
    const used = 1 - m.mem.free / m.mem.total;
    const lvl = used > 0.95 ? 'fail' : used > 0.85 ? 'warn' : '';
    const rank = (c) => (c.status === 'fail' ? 0 : c.status === 'warn' ? 1 : 2);
    const groups = [...new Set(d.checks.map((c) => c.group))]
      .map((g) => d.checks.filter((c) => c.group === g).sort((a, b) => rank(a) - rank(b)))
      .sort((a, b) => rank(a[0]) - rank(b[0]));
    const bad = d.checks.filter((c) => c.status !== 'ok');
    const summary = bad.length
      ? `<span class="pill ${bad.some((c) => c.status === 'fail') ? 'fail' : 'warn'}">${bad.length} need${bad.length === 1 ? 's' : ''} attention</span>`
      : '<span class="pill ok">All good</span>';
    const key = (c) => c.fix + '\n' + (c.cmd || '');
    const dup = new Set(bad.filter((c) => c.fix && bad.filter((o) => key(o) === key(c)).length > 1).map(key));
    const fixOf = (c, once) => (c.fix && (once || !dup.has(key(c))) ? `<div class="fix"><span>How to fix: ${esc(c.fix)}</span>${c.cmd ? `<code>${esc(c.cmd)}</code><button type="button" class="btn ghost sm" data-copy="${esc(c.cmd)}">${icon('copy')}Copy command</button>` : ''}</div>` : '');
    top.innerHTML = `
      <div class="tiles">
        <div class="tile"><div class="k">Host</div><div class="v sm">${esc(m.host)}</div><div class="sub">${esc(m.os)}</div></div>
        <div class="tile"><div class="k">Memory</div><div class="v">${(used * 100).toFixed(0)}<span class="u">%</span>${lvl ? ` <span class="u">${lvl === 'fail' ? 'Critical' : 'High'}</span>` : ''}</div><div class="sub">${gb(m.mem.total - m.mem.free)} of ${gb(m.mem.total)}</div><div class="gauge ${lvl}"><i style="width:${used * 100}%"></i></div></div>
        <div class="tile"><div class="k">Load (1 min)</div><div class="v">${m.load[0].toFixed(2)}</div><div class="sub">${m.cpus} CPUs, ${m.load[0] / m.cpus > 1 ? 'busy' : 'ok'} (fine while load stays below this)</div></div>
        <div class="tile"><div class="k">Up</div><div class="v sm">${dur(m.uptime)}</div><div class="sub">since last restart</div></div>
      </div>
      <div class="sec-label">Checks</div><div class="card" style="margin-top:0"><div class="row" style="margin-bottom:8px">${summary}</div>${[...dup].map((k) => fixOf({ fix: k.split('\n')[0], cmd: k.split('\n')[1] || '' }, true)).join('')}<div class="table-wrap"><table class="checks">
        ${groups.map((g) => g.map((c, i) => `<tr><td class="g">${i ? '' : esc(c.group)}</td><td>${esc(c.name)}<div class="sub">${esc(c.detail)}</div>${fixOf(c)}</td><td class="s">${pill(c.status)}</td></tr>`).join('')).join('')}
      </table></div><div class="sub" style="margin-top:8px">Updated ${new Date().toLocaleTimeString()}</div></div>`;
    top.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => copy(b.dataset.copy, st)));
  }

  async function loadMcp(fresh) {
    if (shown) mcpEl.classList.add('busy');
    else { mcpEl.className = 'mcp sub'; mcpEl.textContent = 'Starting each server to test it (up to a minute)…'; }
    let d;
    try { d = await api.rpc('GET', `mcp${fresh ? '?fresh=1' : ''}`); } catch (e) { console.error(e); shown = false; mcpEl.className = 'mcp sub'; mcpEl.textContent = mcpErr(String(e.message || e)); return; }
    if (!d.servers.length) { shown = false; mcpEl.className = 'mcp sub'; mcpEl.textContent = mcpErr(d.error === 'no MCP servers configured' ? '' : d.error); return; }
    shown = true;
    mcpEl.className = 'mcp';
    mcpEl.innerHTML = `<div class="table-wrap"><table>${d.servers.map((s) => `<tr><td>${esc(s.name)}<div class="sub">${esc(s.detail)}${/auth/i.test(s.detail) ? ' Needs sign-in: authorize it in Claude.' : ''}</div></td><td class="s">${pill(s.status)}</td></tr>`).join('')}</table></div>
      <div class="sub" style="margin:8px 0 2px">Checked ${new Date(d.at).toLocaleTimeString()}</div>`;
  }

  btn.addEventListener('click', async () => {
    if (btn.disabled) return;
    const restore = busy(btn, 'Checking…');
    top.classList.add('busy');
    try { await Promise.allSettled([loadStatus(), loadMcp(true)]); } finally { top.classList.remove('busy'); restore(); }
  });
  loadStatus();
  loadMcp(false);
  mountModel(container.querySelector('.model'), api);
}

function mountUsage(container, api) {
  let days = 30;
  container.innerHTML = `${header('Usage', 'Tokens and estimated cost of every Claude Code session on this VM. Estimated at API list prices; on a subscription you are not billed per token, so it shows relative use.', '<span class="slot"></span>')}
    <div class="body">${skeleton('cards')}</div>`;
  const seg = el(`<div class="seg" role="group" aria-label="Range">${[7, 30, 90].map((d) => `<button type="button" data-d="${d}" aria-pressed="${d === days}">${d} days</button>`).join('')}</div>`);
  container.querySelector('.actions').append(seg);
  const body = container.querySelector('.body');
  seg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    days = Number(b.dataset.d);
    seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    load();
  }));

  const table = (rows, label, nameFn) => {
    const max = Math.max(...rows.map((r) => r.cost), 1e-9);
    return `<div class="table-wrap"><table><tr><th>${label}</th><th class="n">Tokens</th><th class="n">Cost (est.)</th></tr>${rows.map((r) => `
      <tr><td><div class="name" title="${esc(r.key)}">${nameFn(r)}</div><div class="meter" style="width:${(r.cost / max) * 100}%"></div></td>
      <td class="n">${fmtTok(r.tokens)}</td><td class="n">${fmtUsd(r.cost)}</td></tr>`).join('') || '<tr><td colspan="3" class="sub">Nothing yet</td></tr>'}</table></div>`;
  };

  async function load() {
    let d;
    try { d = await api.rpc('GET', `summary?days=${days}`); } catch (e) { console.error(e); body.replaceChildren(errorBlock(e.message || e, load)); return; }
    const t = d.total;
    const max = Math.max(...d.days.map((x) => x.cost), 1e-9);
    body.innerHTML = `
      <div class="tiles">
        <div class="tile"><div class="k">Estimated cost</div><div class="v">${fmtUsd(t.cost)}</div><div class="sub">Estimate from token counts, not a bill</div></div>
        <div class="tile"><div class="k">Written by Claude (tokens)</div><div class="v">${fmtTok(t.output)}</div><div class="sub">Text Claude wrote</div></div>
        <div class="tile"><div class="k">Read by Claude (tokens, incl. cached)</div><div class="v">${fmtTok(t.input + t.cacheRead + t.cacheWrite)}</div><div class="sub">Text sent to Claude, incl. re-used context</div></div>
        <div class="tile"><div class="k">Chats · answers</div><div class="v">${d.sessions} · ${t.messages}</div><div class="sub">Sessions started · Claude replies</div></div>
      </div>
      <div class="card"><h3>Estimated cost per day <span class="sub" style="font-weight:400">· peak ${fmtUsd(max)}</span></h3>
        <div class="chart" role="group" aria-label="Estimated cost per day">${d.days.map((x) => {
    const t2 = `${x.key}: ${fmtUsd(x.cost)} · ${fmtTok(x.tokens)} tokens · ${x.messages} replies`;
    return `<div class="hit" tabindex="0" role="img" aria-label="${esc(t2)}" data-t="${esc(t2)}"><div class="bar" style="height:${x.cost ? Math.max((x.cost / max) * 100, 1.5) : 0}%"></div></div>`;
  }).join('')}<div class="tip"></div></div>
        <div class="axis"><span>${esc(d.days[0].key)}</span><span>$0 to ${fmtUsd(max)}</span><span>${esc(d.days[d.days.length - 1].key)}</span></div></div>
      <div class="grid2">
        <div class="card"><h3>By project</h3>${table(d.projects, 'Project', (r) => shortPath(r.key))}</div>
        <div class="card"><h3>By model</h3>${table(d.models, 'Model', (r) => esc(String(r.key).replace(/^claude-/, '')))}</div>
      </div>
      <div class="card"><h3>Most expensive sessions</h3>${table(d.topSessions, 'Session', (r) => `${shortPath(r.project)} <span class="sub">${esc(r.session.slice(0, 8))}</span>`)}</div>`;
    const chart = body.querySelector('.chart');
    const tip = chart.querySelector('.tip');
    const hide = () => { tip.style.display = 'none'; };
    chart.querySelectorAll('.hit').forEach((h) => {
      const show = () => {
        tip.textContent = h.dataset.t; tip.style.display = 'block';
        const left = h.offsetLeft + h.offsetWidth / 2 - tip.offsetWidth / 2;
        tip.style.left = `${Math.min(Math.max(left, 0), chart.clientWidth - tip.offsetWidth)}px`; tip.style.top = '-8px';
      };
      ['mouseenter', 'focus', 'click'].forEach((ev) => h.addEventListener(ev, show));
      ['mouseleave', 'blur'].forEach((ev) => h.addEventListener(ev, hide));
    });
  }
  load();
}

export function mount(container, api) {
  let view = 'health';
  try { if (localStorage.getItem('paas-status.view') === 'usage') view = 'usage'; } catch { /* storage blocked */ }
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas"><div class="pane"></div></div>`;
  const sw = el('<div class="seg" role="group" aria-label="View"><button type="button" data-v="health">Health</button><button type="button" data-v="usage">Usage</button></div>');
  const pane = container.querySelector('.pane');
  const btns = sw.querySelectorAll('button');
  const show = (v) => {
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    try { localStorage.setItem('paas-status.view', v); } catch { /* storage blocked */ }
    (v === 'usage' ? mountUsage : mountHealth)(pane, api);
    pane.querySelector('.actions')?.prepend(sw);
  };
  btns.forEach((b) => b.addEventListener('click', () => show(b.dataset.v)));
  show(view);
}

export function unmount(container) { container.innerHTML = ''; }
