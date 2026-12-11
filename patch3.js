const fs=require('fs');const {I}=require('./ic.js');
let h=fs.readFileSync('webapp/index.html','utf8');
if(h.includes('p-banner')){console.log('Patch 3 allaqachon qollangan');process.exit()}
const R=(re,s)=>{if(!re.test(h))console.log('TOPILMADI:',String(re));h=h.replace(re,()=>s)};
const profile=`<div class="card profile-top">
      <div class="p-banner"></div>
      <div class="p-ring"><div class="avatar" id="profileAvatar">?</div></div>
      <h2 id="profileName">Yuklanmoqda...</h2>
      <div class="p-badge">${I('user')} Telegram ishtirokchisi</div>
      <div class="p-stats">
        <div class="p-stat"><div class="p-ico gold">${I('trophy')}</div><b id="profileRank">–</b><small>Reytingdagi o‘rin</small></div>
        <div class="p-stat"><div class="p-ico green">${I('check')}</div><b id="profileScore">0</b><small>Tasdiqlangan do‘stlar</small></div>
      </div>
      <button id="adminOpen" class="admin-button hidden">${I('gear')} ADMIN PANEL</button>
    </div>`;
R(/<div class="card profile-top">[\s\S]*?<button id="adminOpen"[^>]*>[\s\S]*?<\/button>\s*<\/div>/,profile);
R(/let friendFilter = 'all';/,`function ico(n,c){return '<svg class="ic ic-'+n+(c?' '+c:'')+'" viewBox="0 0 24 24"><use href="#i-'+n+'"/></svg>'}
function medalOrNum(n){n=Number(n);return n>=1&&n<=3?ico('medal','m'+n):n}
const ST_IC={confirmed:'check',pending:'clock',left:'exit'};
let friendFilter = 'all';`);
R(/<div class="rank">\$\{u\.rank\|\|i\+1\}<\/div>/,'<div class="rank">${medalOrNum(u.rank||i+1)}</div>');
R(/'<span class="friend-status ' \+ esc\(status\) \+ '">' \+/,`'<span class="friend-status ' + esc(status) + '">' + ico(ST_IC[status]||'clock') +`);
const css=`
/* ===== PATCH 3: profil ===== */
.profile-top{padding:0 15px 22px;overflow:hidden;text-align:center}
.p-banner{height:100px;margin:0 -15px;position:relative;overflow:hidden;background:linear-gradient(135deg,#5b3fd0,#9472ff 50%,#d78bff)}
.p-banner:before,.p-banner:after{content:"";position:absolute;border-radius:50%;background:#ffffff1f}
.p-banner:before{width:120px;height:120px;right:-30px;top:-50px}
.p-banner:after{width:70px;height:70px;left:20px;bottom:-35px}
.p-ring{position:relative;width:106px;height:106px;margin:-54px auto 0}
.p-ring:before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(#f2c94c,#9472ff,#6ee7a2,#f2c94c);animation:spin 6s linear infinite}
.profile-top .p-ring .avatar{position:absolute;inset:4px;width:auto;height:auto;margin:0;font-size:32px;border:4px solid #1d1d20}
.profile-top h2{margin:14px 0 8px;font-size:22px}
.p-badge{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:20px;background:#2b2342;color:#c9baff;font-size:12px;font-weight:700}
.p-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}
.p-stat{background:linear-gradient(160deg,#2b2347,#211b36);border:1px solid #ffffff12;border-radius:18px;padding:15px 8px}
.p-ico{width:42px;height:42px;margin:0 auto 9px;border-radius:14px;display:grid;place-items:center}
.p-ico .ic{width:23px;height:23px}
.p-ico.gold{background:#f2c94c1f}
.p-ico.green{background:#6ee7a21f}
.p-stat b{display:block;font-size:27px}
.p-stat small{color:var(--muted);font-size:11px}
.admin-button{margin-top:16px}
.referral-stats .stat{border:1px solid #ffffff10;background:linear-gradient(160deg,#2b2347,#211b36)}
.linkbox{background:linear-gradient(135deg,#150f2b,#110e20);border:1px dashed #7a64b8;font-family:ui-monospace,monospace}
.friend-status{display:inline-flex;align-items:center;gap:4px}
.friend-status .ic{width:13px;height:13px;animation:none}
.rank{width:32px}
.rank .ic{width:30px;height:30px}
.m1{color:#f2c94c;animation:bob 2.6s ease-in-out infinite}
.m2{color:#d5d9e2}
.m3{color:#e39a6e}
`;
h=h.replace('</style>',()=>css+'</style>');
fs.writeFileSync('webapp/index.html',h);console.log('Patch 3 tayyor');
