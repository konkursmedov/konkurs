const { Telegraf, Markup } = require('telegraf');
const { DatabaseSync } = require('node:sqlite');
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const E = process.env;
for (const k of ['BOT_TOKEN','ADMIN_ID','CHANNEL','WEBAPP_URL','ENDS_AT']) if (!E[k]) { console.log('.env da yetishmayapti: ' + k); process.exit(1); }
const PRIZES = (E.PRIZES || '').split(',').map(s => s.trim()).filter(Boolean);
const TOP = Number(E.TOP) || 10, PORT = Number(E.PORT) || 3000, ENDS = new Date(E.ENDS_AT).getTime();

const db = new DatabaseSync('konkurs.db');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT, joined INTEGER);
CREATE TABLE IF NOT EXISTS refs(referred_id INTEGER PRIMARY KEY, referrer_id INTEGER NOT NULL, valid INTEGER DEFAULT 0, created INTEGER);
CREATE INDEX IF NOT EXISTS r_idx ON refs(referrer_id, valid);`);

const bot = new Telegraf(E.BOT_TOKEN);
const isMember = async id => {
  try { const m = await bot.telegram.getChatMember(E.CHANNEL, id); return ['creator','administrator','member','restricted'].includes(m.status) && m.status !== 'left'; }
  catch (e) { return false; }
};
const name = u => [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Foydalanuvchi';
const active = () => Date.now() < ENDS;

function board() {
  return db.prepare(`SELECT u.id, u.name, COUNT(*) score, MAX(r.created) last FROM refs r JOIN users u ON u.id = r.referrer_id
    WHERE r.valid = 1 GROUP BY u.id ORDER BY score DESC, last ASC`).all();
}

function openKb() {
  return Markup.inlineKeyboard([[Markup.button.webApp('Konkursni ochish', E.WEBAPP_URL)]]);
}

bot.start(async ctx => {
  const u = ctx.from, payload = (ctx.startPayload || '').trim();
  const isNew = !db.prepare('SELECT 1 FROM users WHERE id=?').get(u.id);
  db.prepare('INSERT INTO users(id,name,joined) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name').run(u.id, name(u), Date.now());
  if (isNew && active() && /^ref_\d+$/.test(payload)) {
    const ref = Number(payload.slice(4));
    if (ref !== u.id && db.prepare('SELECT 1 FROM users WHERE id=?').get(ref))
      db.prepare('INSERT OR IGNORE INTO refs(referred_id,referrer_id,valid,created) VALUES(?,?,0,?)').run(u.id, ref, Date.now());
  }
  if (!(await isMember(u.id))) {
    return ctx.reply(`Konkursda qatnashish uchun ${E.CHANNEL} kanaliga a'zo bo'ling, keyin "Tekshirish" tugmasini bosing.`,
      Markup.inlineKeyboard([[Markup.button.url('Kanalga o\'tish', 'https://t.me/' + E.CHANNEL.replace('@',''))],[Markup.button.callback('Tekshirish', 'check')]]));
  }
  await confirmRef(u.id);
  ctx.reply('Xush kelibsiz! Konkurs reytingini ochish uchun tugmani bosing.', openKb());
});

async function confirmRef(id) {
  const r = db.prepare('UPDATE refs SET valid=1 WHERE referred_id=? AND valid=0 RETURNING referrer_id').get(id);
  if (r) bot.telegram.sendMessage(r.referrer_id, "Yangi do'st qo'shildi! Ballingiz oshdi.").catch(() => {});
}

bot.action('check', async ctx => {
  if (!(await isMember(ctx.from.id))) return ctx.answerCbQuery("Hali kanalga a'zo emassiz", { show_alert: true });
  await confirmRef(ctx.from.id);
  await ctx.answerCbQuery('Tasdiqlandi');
  ctx.reply('Tayyor! Konkurs reytingini oching.', openKb());
});

// Admin: konkurs oxirida a'zolikni qayta tekshirib, g'oliblarni chiqaradi
bot.command('yakun', async ctx => {
  if (String(ctx.from.id) !== String(E.ADMIN_ID)) return;
  await ctx.reply('Tekshiruv boshlandi, kuting...');
  const rows = db.prepare('SELECT referred_id, referrer_id FROM refs WHERE valid=1').all();
  const cache = new Map();
  const chk = async id => { if (!cache.has(id)) { cache.set(id, await isMember(id)); await new Promise(r => setTimeout(r, 60)); } return cache.get(id); };
  let removed = 0;
  for (const r of rows) {
    if (!(await chk(r.referred_id)) || !(await chk(r.referrer_id))) { db.prepare('UPDATE refs SET valid=0 WHERE referred_id=?').run(r.referred_id); removed++; }
  }
  const top = board().slice(0, TOP);
  ctx.reply(`Chiqib ketgan hisoblari olib tashlandi: ${removed}\n\nG'oliblar:\n` +
    (top.map((u, i) => `${i + 1}. ${u.name} (ID ${u.id}) - ${u.score} ta do'st - ${PRIZES[i] || ''}`).join('\n') || 'Hali hech kim yo\'q'));
});

// --- Web server ---
function checkInit(raw) {
  if (!raw) return null;
  const p = new URLSearchParams(raw), hash = p.get('hash'); p.delete('hash');
  const str = [...p.entries()].sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => k + '=' + v).join('\n');
  const key = crypto.createHmac('sha256', 'WebAppData').update(E.BOT_TOKEN).digest();
  const calc = crypto.createHmac('sha256', key).update(str).digest('hex');
  if (!hash || calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
  if (Date.now() / 1000 - Number(p.get('auth_date')) > 86400) return null;
  try { return JSON.parse(p.get('user')); } catch (e) { return null; }
}

let cache = { t: 0, rows: [] };
const rows = () => { if (Date.now() - cache.t > 5000) cache = { t: Date.now(), rows: board() }; return cache.rows; };
const photos = new Map();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/contest') {
      const user = checkInit(req.headers['x-init-data']);
      if (!user) { res.writeHead(401); return res.end(); }
      const all = rows(), idx = all.findIndex(u => u.id === user.id), mine = idx >= 0 ? all[idx] : null;
      const out = {
        now: Date.now(), ends_at: new Date(ENDS).toISOString(), prizes: PRIZES,
        leaderboard: all.slice(0, TOP).map(u => ({ id: u.id, name: u.name, score: u.score, photo: '/photo/' + u.id })),
        me: { id: user.id, name: name(user), photo: '/photo/' + user.id, score: mine ? mine.score : 0, rank: mine ? idx + 1 : 0,
              link: `https://t.me/${bot.botInfo.username}?start=ref_${user.id}` }
      };
      res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(out));
    }
    if (url.pathname.startsWith('/photo/')) {
      const id = Number(url.pathname.slice(7));
      if (!db.prepare('SELECT 1 FROM users WHERE id=?').get(id)) { res.writeHead(404); return res.end(); }
      let buf = photos.get(id);
      if (!buf) {
        const ph = await bot.telegram.getUserProfilePhotos(id, 0, 1);
        if (!ph.total_count) { res.writeHead(404); return res.end(); }
        const link = await bot.telegram.getFileLink(ph.photos[0][0].file_id);
        buf = Buffer.from(await (await fetch(link.href)).arrayBuffer()); photos.set(id, buf);
      }
      res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=3600' }); return res.end(buf);
    }
    const f = path.join(__dirname, 'public', 'index.html');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(fs.readFileSync(f));
  } catch (e) { res.writeHead(404); res.end(); }
});

bot.launch().then(() => console.log('Bot ishga tushdi: @' + bot.botInfo.username));
bot.telegram.getMe().then(m => { bot.botInfo = bot.botInfo || m; });
server.listen(PORT, () => console.log('Server: http://localhost:' + PORT));
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
