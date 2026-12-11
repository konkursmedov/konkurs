const fs=require('fs');
let h=fs.readFileSync('webapp/index.html','utf8');
if(h.includes('PATCH 4')){console.log('Patch 4 allaqachon qollangan');process.exit()}
const R=(re,s)=>{if(!re.test(h))console.log('TOPILMADI:',String(re));h=h.replace(re,()=>s)};
R(/tg\.ready\(\);tg\.expand\(\);/,`tg.ready();tg.expand();
  try{tg.disableVerticalSwipes&&tg.disableVerticalSwipes()}catch(e){}
  try{if(tg.requestFullscreen&&!tg.isFullscreen)tg.requestFullscreen()}catch(e){}
  /* PATCH 4 */`);
const css=`
/* ===== PATCH 4: full screen ===== */
body{padding-top:calc(var(--tg-safe-area-inset-top,env(safe-area-inset-top,0px)) + var(--tg-content-safe-area-inset-top,0px))}
.nav{bottom:max(12px,var(--tg-safe-area-inset-bottom,0px),env(safe-area-inset-bottom,0px))}
.header{padding-top:12px}
`;
h=h.replace('</style>',()=>css+'</style>');
fs.writeFileSync('webapp/index.html',h);console.log('Patch 4 tayyor');
