export const skin = `
:host{all:initial;position:absolute;top:12px;right:12px;z-index:2147483600;pointer-events:none;color-scheme:dark;--ink:#f6f5ff;--fade:#b2afc6;--lilac:#c4acff;--hair:#ffffff16;--base:#171620;font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--ink);cursor:default;letter-spacing:normal;text-align:left;font-variant-numeric:tabular-nums}
*{box-sizing:border-box}button,input,select{font:inherit;color:inherit;cursor:pointer;margin:0}button{background:none;border:0;padding:0;display:flex;align-items:center;justify-content:center;gap:7px;transition:background .16s,transform .15s,color .16s,border-color .16s}button:active{transform:scale(.965)}[hidden]{display:none!important}:focus-visible{outline:2px solid #e8dbff;outline-offset:3px}svg{display:block;flex:none}
.pill{pointer-events:auto;background:#181624e8;box-shadow:0 3px 14px #0003;border:1px solid #ffffff2a;border-radius:20px;padding:0 11px;height:32px;margin-left:auto;transition:opacity .32s,background .2s,transform .18s}.pill:hover{background:#363048}.pill svg{color:var(--lilac)}.badge{font-size:11px;font-weight:650}.pill[data-active=true]{color:#ded0ff;border-color:#c8b3ff66}.pill[aria-expanded=true]{display:none}:host([data-idle]) .pill:not(:focus):not(:hover){opacity:0;pointer-events:none}
.panel{pointer-events:auto;width:344px;max-width:var(--bound,calc(100vw - 24px));background:var(--base);border:1px solid #ffffff26;border-radius:20px;box-shadow:0 18px 56px #05031366;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#88829966 transparent;transform-origin:top right;animation:enter .24s cubic-bezier(.16,.82,.22,1)}
@keyframes enter{from{opacity:0;transform:translateY(-5px) scale(.96)}}@keyframes show{from{opacity:0;transform:translateY(-4px)}}@keyframes rise{from{transform:translateY(10px);opacity:.2}}@keyframes blink{50%{opacity:.3}}
.hero{isolation:isolate;position:relative;overflow:hidden;padding:18px 17px 0;height:100px;display:flex;align-items:flex-start;gap:10px;background:#28213d}.scene{position:absolute;inset:0;width:100%;height:100%;z-index:-1}.sun{animation:rise .75s ease-out}.hero:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#181625ef,transparent 90%),linear-gradient(0deg,#171620,transparent 23%)}.brand{font-size:18px;letter-spacing:-.65px;font-weight:700;line-height:24px}.brand span{color:#d6c3ff}.head{margin-right:auto}.message{font-size:11.5px;color:#ddd8ee;margin-top:3px;text-shadow:0 1px 5px #090713;max-width:190px}.switch{width:39px;height:23px;background:#484359;box-shadow:inset 0 0 0 1px #ffffff30;border-radius:20px;padding:3px;justify-content:start;flex-shrink:0}.switch:before{content:"";width:17px;height:17px;background:#fff;border-radius:100%;box-shadow:0 1px 4px #0002;transition:transform .24s cubic-bezier(.3,1.45,.5,1)}.switch[aria-checked=true]{background:var(--lilac)}.switch[aria-checked=true]:before{transform:translateX(16px);background:#241937}.close{background:#18142a77;width:24px;height:24px;border-radius:50%}.close:hover{background:#201c32}.body{padding:0 17px 13px}.row,summary{display:flex;align-items:center;justify-content:space-between;gap:8px}.kicker{color:var(--fade);font-weight:550;font-size:12px}.res{font-size:11px;color:#cec7de}
.modes{display:grid;gap:3px;margin:8px 0 0}
.modes button{min-width:0;gap:10px;padding:7px 10px 7px 9px;border:1px solid transparent;border-radius:12px;color:#edebf6;background:#201f2b;text-align:left;justify-content:flex-start;line-height:1.28}
.modes button:not([hidden]){animation:show .19s ease-out}
.glyph{display:grid;place-items:center;flex:none;width:26px;color:#b8accf}
.copy{display:grid;min-width:0;gap:2px;flex:1}
.copy strong{font-size:13px;font-weight:570;letter-spacing:-.13px}
.copy small{color:#bcb8d0;font-size:11.5px}
.tick{border:1px solid #625e75;width:15px;height:15px;display:grid;place-items:center;border-radius:50%;color:#25163c;flex:none;transition:background .16s}
.tick svg{opacity:0;transform:scale(.5);transition:opacity .15s,transform .25s cubic-bezier(.15,1.5,.4,1)}
.modes button:hover,.aux:hover,.open:hover{background:#302e3c}
.modes button[aria-pressed=true]{color:#fff;background:#352b4b;border-color:#9673da}
[aria-pressed=true] .copy small,[aria-pressed=true] .glyph{color:#d9c8ff}
[aria-pressed=true] .tick{background:var(--lilac);border-color:transparent}
[aria-pressed=true] .tick svg{opacity:1;transform:scale(1);stroke-width:3}
.more{width:100%;font-size:12px;gap:5px;color:var(--lilac);min-height:30px}
.more:hover{color:#f5edff}.more svg{transform:rotate(-90deg);flex:none}.more.back svg{order:-1;transform:rotate(90deg)}
.engine{font-size:11.5px;margin-bottom:8px;color:#d9c8ff}
.strength{margin-top:4px;font-weight:530}.value{color:var(--lilac);font-weight:600}.track{display:block;width:100%;height:22px;appearance:none;-webkit-appearance:none;background:linear-gradient(90deg,#ae90ff,var(--lilac) var(--fill),#393747 var(--fill)) center/100% 4px no-repeat;margin:4px 0 9px}.track::-webkit-slider-thumb{-webkit-appearance:none;border-radius:50%;width:14px;height:14px;background:#faf6ff;box-shadow:0 1px 6px #0005;transition:box-shadow .16s}.track:hover::-webkit-slider-thumb{box-shadow:0 0 0 5px #c4acff26}
.tools{display:flex;gap:7px}.aux,.open,select{border:1px solid var(--hair);border-radius:10px;background:#24232f;font-size:12px;font-weight:500;height:34px}.aux{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;position:relative;transition:background .15s}.aux svg{color:var(--lilac)}.aux:has(:checked),.aux:active{background:#392e51;border-color:#b396f6}.aux:focus-within{outline:1px solid var(--lilac)}#compare{position:absolute;inset:0;opacity:0;width:100%;height:100%}.comparison-controls,.split,.inside,.diag{animation:show .2s ease-out}.comparison-controls{margin:11px 0 4px;color:var(--fade);font-size:12px}select{color:var(--ink);height:30px;padding:0 5px}.split{font-size:11px;color:var(--fade);margin-top:9px}.advanced{border-top:1px solid var(--hair);margin-top:14px}summary{cursor:pointer;list-style:none;padding:12px 0 1px;color:var(--fade);font-size:12px}summary::-webkit-details-marker{display:none}summary svg{transition:transform .2s}details[open] summary svg{transform:rotate(180deg)}.summary-label{margin-right:auto}.inside{padding:12px 0 2px;font-size:12px}.inside label{display:flex;align-items:center;gap:6px}.inside input{accent-color:var(--lilac)}.reset{color:var(--lilac);padding:4px}.chart{margin:9px 0;color:var(--fade);font-size:10px}.chart svg{width:100%;height:38px}.chart path{fill:none;stroke:var(--lilac);stroke-width:1.6}.stats{font-size:11px;color:#cebddf;margin:6px 0}.diag{color:#ffcca9;margin:6px 0 12px;font-size:12px}.diag pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:70px;overflow:auto;font:10px monospace}.open{width:100%;margin-top:14px;color:#d8c6ff}.note{font-size:12px;color:var(--fade);margin-top:8px}.note:empty{display:none}:host([data-state=loading]) .message{animation:blink 1s infinite}:host([data-state=error]) .message{color:#ffcfb1}
:host([data-popup]){position:static;display:block;pointer-events:auto}:host([data-popup]) .panel{border:0;border-radius:0;box-shadow:none;width:100%;max-width:none;animation:none}:host([data-popup]) .close,:host([data-popup]) .pill{display:none}
:host([data-compact]) .hero{height:63px;padding-top:8px}:host([data-compact]) .modes button{padding:3px 7px;gap:7px}:host([data-compact]) .strength{margin-top:5px}:host([data-compact]) .modes{margin:5px 0 0}:host([data-compact]) .advanced{margin-top:9px}
:host([data-compact]) .copy{gap:0}
:host([data-compact]) .more{min-height:25px}
:host([data-compact]) .track{margin:0 0 6px}
:host([data-compact]) .strength{margin-top:0}
:host([data-popup]) .hero{height:82px}
:host([data-popup]) .modes button{padding-top:6px;padding-bottom:6px}
:host([data-popup]) .advanced,:host([data-popup]) .open{margin-top:8px}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
`;
export const scene = `<svg class="scene" viewBox="0 0 344 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#393066"/><stop offset=".48" stop-color="#ae79b1"/><stop offset=".77" stop-color="#ffac91"/><stop offset="1" stop-color="#ffdb9a"/></linearGradient></defs>
<path fill="url(#sky)" d="M0 0H344V100H0z"/>
<g fill="#fae8ff"><circle cx="189" cy="12" r="1"/><circle cx="215" cy="21" r=".8"/><circle cx="152" cy="28" r=".6"/><path d="M168 19l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/></g>
<circle class="sun" cx="239" cy="56" r="21" fill="#ffe1b5"/>
<path fill="#ffc2be" opacity=".8" d="M169 51h67l-8-2-26-1-2-2-7-1-5 3-13 1zm74 9h70l-4-3-24-1-10 2h-19z"/>
<path fill="#946496" d="M73 80l71-15 18-6 28 8 15-3 15 9 23-5 8-4 9 1 43-12 41 18v29H73z"/>
<path fill="#5b417a" d="M79 85l65-10 24-9 13-6 11-2 8-6 10 5 8 9 13 7 11 2 29-8 39-9 34 8v34H79z"/>
<path fill="#d79ac0" d="M175 65l18-9 7-5 9 5 11 11-14-6 1 3-7-7-5 4 1-3-13 6 3-3z"/>
<path fill="#382c56" d="M0 63l138 8 23 6 13-2 31 6 27 2 15-4 20-5 14-7 12 1 51-19v51H0z"/>
<g fill="#211c37"><path d="M255 86l16-7 14-1 9-5 9 1 24-12 17-3v41H0V71l138 11 56 7z"/><path d="M276 50h3l1 34h-4zm18 0h3v29h-4zM271 47q15 4 31-1l-2 5q-14 3-27 0zm2 9h27v2h-27zm12-5h3v6h-3z"/>
<path d="M318 74V42h2v32zm-7-24h16v1h-16zm2-6h12v1h-12z"/></g>
<path d="M312 45q-15 3-28-4m39 4q13 1 24-9M312 50q-14 2-26-2m39 2q11 0 21-7" fill="none" stroke="#282141" stroke-width=".8"/>
<path stroke="#49345d" stroke-linecap="round" fill="none" d="M217 38q3-1 5 2 1-4 5-4m-21 7 3 1 2-2m18-13 3 1 2-2"/></svg>`;
