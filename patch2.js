const fs=require('fs');const {sprite,I}=require('./ic.js');
let h=fs.readFileSync('webapp/index.html','utf8');
if(h.includes('id="i-trophy"')){console.log('Patch 2 allaqachon qollangan');process.exit()}
const R=(re,s)=>{if(!re.test(h))console.log('TOPILMADI:',String(re));h=h.replace(re,()=>s)};
R(/<body>/,'<body>\n'+sprite);
R(/⏳\uFE0F? KONKURS/,I('hourglass')+' KONKURS');
R(/⏳\uFE0F?/g,I('clock'));
R(/🏁\uFE0F?/g,I('flag'));
R(/🏆\uFE0F?/g,I('trophy'));
R(/👤\uFE0F?/g,I('user'));
R(/👥\uFE0F?/g,I('users'));
R(/✅\uFE0F?/g,I('check'));
R(/🚪\uFE0F?/g,I('exit'));
R(/➕\uFE0F?/g,I('userplus'));
R(/⚙\uFE0F?/g,I('gear'));
R(/💾\uFE0F?/g,I('save'));
R(/＋/g,I('plus'));
R(/🎁\uFE0F?/g,I('gift'));
R(/● LIVE/,'<i class="dot"></i>LIVE');
R(/>Havolani nusxalash</,'>'+I('copy')+' Havolani nusxalash<');
R(/>Profilga qaytish</,'>'+I('back')+' Profilga qaytish<');
const css=`
/* ===== PATCH 2: SVG ikonlar ===== */
.ic{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.2em;flex:none;display:inline-block}
.ic-trophy,.ic-flag,.ic-gift{color:#f2c94c}
.ic-hourglass{color:#c7b9ed}
.ic-user,.ic-users{color:#c4a5ff}
.ic-check{color:#6ee7a2}
.ic-clock{color:#ffd477}
.ic-exit{color:#ff9999}
.ic-gear{color:#f5d36c}
.ic-trophy{animation:bob 2.6s ease-in-out infinite}
.ic-hourglass{animation:flip 3.4s ease-in-out infinite}
.ic-gear{animation:spin 8s linear infinite}
.ic-check,.ic-clock,.ic-users,.ic-userplus,.ic-plus{animation:pop 2.6s ease-in-out infinite}
.ic-exit{animation:nudge 1.8s ease-in-out infinite}
.ic-gift{animation:wiggle 2.4s ease-in-out infinite}
.ic-flag{animation:wave 1.8s ease-in-out infinite;transform-origin:20% 90%}
@keyframes bob{0%,100%{transform:translateY(0) rotate(-5deg)}50%{transform:translateY(-3px) rotate(5deg)}}
@keyframes flip{0%,60%{transform:rotate(0)}100%{transform:rotate(180deg)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pop{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
@keyframes nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(3px)}}
@keyframes wiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}
@keyframes wave{0%,100%{transform:skewX(0)}50%{transform:skewX(-9deg)}}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#70e0a0;margin-right:6px;box-shadow:0 0 8px #70e0a0;animation:blink 1.4s ease-in-out infinite}
@keyframes blink{50%{opacity:.3}}
.section-title{display:flex;align-items:center;gap:9px}
.section-title .ic{width:24px;height:24px}
.timer-label{display:flex;align-items:center;gap:7px}
.btn,.admin-button{display:flex;align-items:center;justify-content:center;gap:8px}
.referral-stats .stat small{display:flex;align-items:center;justify-content:center;gap:4px}
.nav button .ico{display:flex;justify-content:center;margin-bottom:3px}
.nav button .ic{width:24px;height:24px;color:#929298;animation:none;transition:.2s}
.nav button.active .ic{color:#cbbaff;animation:bob 2s ease-in-out infinite}
.nav button.active .ic-trophy{color:#f2c94c}
.prize-line .ic{width:19px;height:19px}
@media (prefers-reduced-motion:reduce){.ic,.dot{animation:none!important}}
`;
h=h.replace('</style>',()=>css+'</style>');
fs.writeFileSync('webapp/index.html',h);console.log('Patch 2 tayyor');
