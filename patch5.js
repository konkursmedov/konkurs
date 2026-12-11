const fs=require('fs');const {I}=require('./ic.js');
let h=fs.readFileSync('webapp/index.html','utf8');
if(h.includes('subFriends')){console.log('Patch 5 allaqachon qollangan');process.exit()}
const R=(re,s)=>{if(!re.test(h))console.log('TOPILMADI:',String(re));h=h.replace(re,()=>s)};

R(/<\/symbol><\/svg>/,'</symbol>'+
'<symbol id="i-chev" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>'+
'<symbol id="i-vibrate" viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4 8v8M20 8v8M1.5 10.5v3M22.5 10.5v3"/></symbol>'+
'<symbol id="i-sparkle" viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></symbol>'+
'<symbol id="i-refresh" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.5-3.5M4 4v4h4M4 13a8 8 0 0 0 14.5 3.5M20 20v-4h-4"/></symbol>'+
'<symbol id="i-help" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/></symbol>'+
'<symbol id="i-share" viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/></symbol>'+
'</svg>');

const sec=`<section id="profilePage" class="hidden">
    <div id="subMain">
      <div class="card profile-top">
        <div class="p-banner"></div>
        <div class="p-ring"><div class="avatar" id="profileAvatar">?</div></div>
        <h2 id="profileName">Yuklanmoqda...</h2>
        <div class="p-stats">
          <div class="p-stat"><div class="p-ico gold">${I('trophy')}</div><b id="profileRank">–</b><small>O‘rin</small></div>
          <div class="p-stat"><div class="p-ico green">${I('users')}</div><b id="profileScore">0</b><small>Do‘stlar</small></div>
        </div>
        <div class="progress hidden" id="progressBox">
          <div class="progress-text" id="progressText"></div>
          <div class="progress-track"><i id="progressBar"></i></div>
        </div>
      </div>

      <div class="actions">
        <button class="act primary" id="inviteBtn">${I('share')}<span>Taklif qilish</span></button>
        <button class="act" id="copyBtn">${I('copy')}<span>Nusxalash</span></button>
      </div>
      <div class="linkpill" id="refLink">...</div>

      <div class="menu">
        <button class="menu-row" id="goFriends"><span class="mi c-purple">${I('users')}</span><span class="ml">Do‘stlarim</span><span class="mb" id="menuFriendsBadge">0</span>${I('chev')}</button>
        <button class="menu-row" id="goHow"><span class="mi c-blue">${I('help')}</span><span class="ml">Qanday ishlaydi</span>${I('chev')}</button>
        <button class="menu-row" id="refreshBtn"><span class="mi c-green">${I('refresh')}</span><span class="ml">Yangilash</span>${I('chev')}</button>
      </div>

      <div class="menu-title">Sozlamalar</div>
      <div class="menu">
        <div class="menu-row"><span class="mi c-pink">${I('vibrate')}</span><span class="ml">Tebranish</span><span class="switch"><input type="checkbox" id="setHaptic"><i></i></span></div>
        <div class="menu-row"><span class="mi c-gold">${I('sparkle')}</span><span class="ml">Animatsiyalar</span><span class="switch"><input type="checkbox" id="setAnim"><i></i></span></div>
      </div>

      <div class="menu hidden-if-empty">
        <button id="adminOpen" class="menu-row hidden"><span class="mi c-gold">${I('gear')}</span><span class="ml">Admin panel</span>${I('chev')}</button>
      </div>
    </div>

    <div id="subFriends" class="hidden">
      <div class="sub-head"><button class="sub-back" data-sub="main">${I('back')}</button>Do‘stlarim</div>
      <div class="card">
        <div class="stats referral-stats">
          <div class="stat"><b id="confirmedCount">0</b><small>${I('check')} Tasdiqlangan</small></div>
          <div class="stat"><b id="pendingCount">0</b><small>${I('clock')} Kutilmoqda</small></div>
          <div class="stat"><b id="leftCount">0</b><small>${I('exit')} Tark etgan</small></div>
        </div>
      </div>
      <div class="filter-row">
        <button class="friend-filter active" data-filter="all">Barchasi</button>
        <button class="friend-filter" data-filter="confirmed">Tasdiqlangan</button>
        <button class="friend-filter" data-filter="pending">Kutilmoqda</button>
        <button class="friend-filter" data-filter="left">Tark etgan</button>
      </div>
      <div class="card friends-list" id="friendsList"><div class="empty">...</div></div>
    </div>

    <div id="subHow" class="hidden">
      <div class="sub-head"><button class="sub-back" data-sub="main">${I('back')}</button>Qanday ishlaydi</div>
      <div class="card steps">
        <div class="step"><span class="mi c-purple">${I('share')}</span><b>Havolani ulashing</b></div>
        <div class="step"><span class="mi c-blue">${I('userplus')}</span><b>Do‘st botga kiradi</b></div>
        <div class="step"><span class="mi c-green">${I('check')}</span><b>Kanalga obuna bo‘ladi, ball sizga</b></div>
      </div>
    </div>
  </section>`;
R(/<section id="profilePage" class="hidden">[\s\S]*?<\/section>/,sec);

R(/function openPage\(page\)\{/,`function openPage(page){
  const tc=document.querySelector('.timer-card');if(tc)tc.classList.toggle('hidden',page!=='rating');
  if(page==='profile')showSub('main');`);

const js=`/* PATCH 5 */
const SKEY='konkurs_settings';
let settings={haptic:true,anim:true};
try{Object.assign(settings,JSON.parse(localStorage.getItem(SKEY)||'{}'))}catch(e){}
function saveSettings(){try{localStorage.setItem(SKEY,JSON.stringify(settings))}catch(e){}}
function applySettings(){
  document.body.classList.toggle('noanim',!settings.anim);
  $('setHaptic').checked=settings.haptic;$('setAnim').checked=settings.anim;
}
function buzz(){if(settings.haptic){try{tg&&tg.HapticFeedback&&tg.HapticFeedback.impactOccurred('light')}catch(e){}}}
function showSub(name){
  ['Main','Friends','How'].forEach(n=>$('sub'+n).classList.toggle('hidden',n.toLowerCase()!==name));
  window.scrollTo(0,0);
}
function renderExtra(){
  const me=data.me||{},list=data.leaderboard||[],my=Number(me.score)||0;
  const box=$('progressBox');
  if(!list.length){box.classList.add('hidden')}
  else{
    box.classList.remove('hidden');
    const higher=list.map(u=>Number(u.score)||0).filter(s=>s>my);
    if(!higher.length){
      $('progressText').innerHTML=ico('trophy')+'Siz birinchisiz!';
      $('progressBar').style.width='100%';
    }else{
      const next=Math.min.apply(null,higher);
      $('progressText').innerHTML=ico('trophy')+'Keyingi o‘ringacha: <b>'+(next-my)+'</b> ta';
      $('progressBar').style.width=Math.round(my/next*100)+'%';
    }
  }
  $('menuFriendsBadge').textContent=(data.friends||[]).length;
}
const _render=render;
render=function(){_render();renderExtra()};
$('setHaptic').onchange=e=>{settings.haptic=e.target.checked;saveSettings();buzz()};
$('setAnim').onchange=e=>{settings.anim=e.target.checked;saveSettings();applySettings()};
document.querySelectorAll('.switch').forEach(sw=>{
  sw.parentElement.onclick=e=>{if(e.target.tagName!=='INPUT')sw.querySelector('input').click()};
});
document.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>showSub(b.dataset.sub));
$('goFriends').onclick=()=>showSub('friends');
$('goHow').onclick=()=>showSub('how');
$('refreshBtn').onclick=async()=>{await load();showToast('Yangilandi')};
document.querySelectorAll('.friend-filter').forEach(b=>b.onclick=()=>{friendFilter=b.dataset.filter;renderFriends()});
document.addEventListener('click',e=>{if(e.target.closest('button'))buzz()});
applySettings();

`;
R(/\$\('inviteBtn'\)\.onclick=invite;/,js+"$('inviteBtn').onclick=invite;");

const css=`
/* ===== PATCH 5: profil menyusi ===== */
.menu{background:linear-gradient(160deg,#211f2b,#18171e);border:1px solid #ffffff14;border-radius:20px;margin:14px 0;overflow:hidden;box-shadow:0 10px 30px #0006}
.menu:not(:has(.menu-row:not(.hidden))){display:none}
.menu-row{width:100%;display:flex;align-items:center;gap:13px;padding:13px 15px;background:none;border:0;color:var(--text);font-size:15px;font-weight:700;text-align:left;position:relative;font-family:inherit}
.menu-row+.menu-row:before{content:"";position:absolute;top:0;left:64px;right:0;height:1px;background:var(--line)}
.menu-row:active{background:#ffffff0a}
.mi{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;flex:none}
.mi .ic{width:20px;height:20px;color:#fff;animation:none}
.c-purple{background:linear-gradient(135deg,#a58aff,#7a56e8)}
.c-blue{background:linear-gradient(135deg,#5ab8ff,#3a7be0)}
.c-green{background:linear-gradient(135deg,#5be3a0,#2fb877)}
.c-pink{background:linear-gradient(135deg,#ff8fb8,#e0538a)}
.c-gold{background:linear-gradient(135deg,#f7d56a,#e0a82e)}
.ml{flex:1}
.mb{background:#ffffff14;color:#cbbaff;border-radius:12px;padding:3px 9px;font-size:12px;font-weight:800}
.menu-row>.ic{width:18px;height:18px;color:#6f6a7c;animation:none}
.menu-title{font-size:12px;color:var(--muted);margin:22px 6px -6px;font-weight:700;letter-spacing:.7px;text-transform:uppercase}
.switch{position:relative;width:46px;height:28px;flex:none}
.switch input{opacity:0;position:absolute;inset:0;width:100%;height:100%;margin:0;z-index:2}
.switch i{position:absolute;inset:0;border-radius:20px;background:#3a3548;transition:.2s}
.switch i:before{content:"";position:absolute;width:22px;height:22px;left:3px;top:3px;border-radius:50%;background:#fff;transition:.2s}
.switch input:checked+i{background:linear-gradient(135deg,#a58aff,#7a56e8)}
.switch input:checked+i:before{transform:translateX(18px)}
.actions{display:grid;grid-template-columns:1.4fr 1fr;gap:10px;margin-top:14px}
.act{display:flex;align-items:center;justify-content:center;gap:8px;padding:15px 10px;border:0;border-radius:16px;background:#2b2342;color:#d4c7ff;font-size:14px;font-weight:800;font-family:inherit}
.act.primary{background:linear-gradient(135deg,#a58aff,#7a56e8);color:#fff;box-shadow:0 8px 20px #7a56e844}
.act .ic{width:19px;height:19px;color:inherit;animation:none}
.act:active{transform:scale(.97)}
.linkpill{margin-top:10px;padding:11px 14px;border-radius:14px;background:#110e20;border:1px dashed #63518e;color:#a99ad6;font-size:11px;font-family:ui-monospace,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}
.progress{margin-top:18px;text-align:left}
.progress-text{font-size:12px;color:#c9baff;display:flex;align-items:center;gap:6px;font-weight:700}
.progress-text .ic{width:15px;height:15px}
.progress-track{height:9px;border-radius:9px;background:#ffffff12;margin-top:9px;overflow:hidden}
.progress-track i{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#9472ff,#f2c94c);transition:width .8s ease}
.sub-head{display:flex;align-items:center;gap:12px;font-size:19px;font-weight:850;margin:21px 3px 14px}
.sub-back{width:38px;height:38px;border-radius:12px;border:0;background:#2b2342;color:#d4c7ff;display:grid;place-items:center}
.sub-back .ic{width:20px;height:20px;animation:none;color:inherit}
.steps .step{display:flex;gap:13px;align-items:center;padding:13px 2px}
.steps .step+.step{border-top:1px solid var(--line)}
.steps .step b{font-size:15px}
body.noanim *,body.noanim *:before,body.noanim *:after{animation:none!important;transition:none!important}
`;
h=h.replace('</style>',()=>css+'</style>');
fs.writeFileSync('webapp/index.html',h);console.log('Patch 5 tayyor');
