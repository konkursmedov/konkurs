
require('dotenv').config();

const { Telegraf, Markup } = require('telegraf');
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// ================= SOZLAMALAR =================

const TOKEN = process.env.BOT_TOKEN;
const ADMIN_ID = String(process.env.ADMIN_ID || '');
const CHANNEL = process.env.CHANNEL || '';
const WEBAPP_URL = process.env.WEBAPP_URL || '';
const PORT = Number(process.env.PORT || 3000);

if (!TOKEN || !CHANNEL || !WEBAPP_URL) {
  console.error('❌ .env faylida BOT_TOKEN, CHANNEL, WEBAPP_URL bo‘lishi shart!');
  process.exit(1);
}

if (!WEBAPP_URL.startsWith('https://')) {
  console.error('❌ WEBAPP_URL HTTPS bo‘lishi kerak!');
  process.exit(1);
}

const bot = new Telegraf(TOKEN);
const app = express();

const DATA_FILE = path.join(__dirname, 'data.json');
const WEB_DIR = path.join(__dirname, 'webapp');

// ================= SOVRINLAR =================

const PRIZES = [
  { type: 'stars', amount: 100 },
  { type: 'premium', label: '1 oy' },
  { type: 'stars', amount: 50 },
  { type: 'stars', amount: 25 },
  { type: 'stars', amount: 25 },
  { type: 'stars', amount: 10 },
  { type: 'stars', amount: 10 },
  { type: 'stars', amount: 10 },
  { type: 'stars', amount: 10 },
  { type: 'stars', amount: 10 }
];

const CONTEST_DURATION = 7 * 86400000;

// ================= MA'LUMOTLAR =================

function loadData() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

    return {
      users: parsed.users || {},
      pendingRefs: parsed.pendingRefs || {},
      pendingMeta: parsed.pendingMeta || {},
      prizes: Array.isArray(parsed.prizes) ? parsed.prizes : PRIZES.map((p, i) => ({
        rank: i + 1,
        label: p.type === 'premium' ? 'Telegram Premium ' + (p.label || '') : p.amount + ' Stars',
        emojiId: ''
      })),
      durationVersion: parsed.durationVersion || 0,
      ends_at: parsed.ends_at || new Date(
        Date.now() + CONTEST_DURATION
      ).toISOString()
    };
  } catch {
    return {
      users: {},
      pendingRefs: {},
      pendingMeta: {},
      prizes: PRIZES.map((p, i) => ({
        rank: i + 1,
        label: p.type === 'premium' ? 'Telegram Premium ' + (p.label || '') : p.amount + ' Stars',
        emojiId: ''
      })),
      durationVersion: 0,
      ends_at: new Date(
        Date.now() + CONTEST_DURATION
      ).toISOString()
    };
  }
}

let db = loadData();
if (!db.pendingMeta) db.pendingMeta = {};

// 30 kunlik muddatga bir martalik o'tish
if (db.durationVersion !== 2) {
  db.ends_at = new Date(Date.now() + CONTEST_DURATION).toISOString();
  db.durationVersion = 2;
}

if (!Array.isArray(db.prizes)) db.prizes = [];

function saveData() {
  const temp = DATA_FILE + '.tmp';

  fs.writeFileSync(
    temp,
    JSON.stringify(db, null, 2)
  );

  fs.renameSync(temp, DATA_FILE);
}

saveData();

// ================= YORDAMCHI FUNKSIYALAR =================

function isAdmin(id) {
  return ADMIN_ID && String(id) === ADMIN_ID;
}

function getScore(userId) {
  return Object.values(db.users).filter(
    user => String(user.referrerId) === String(userId)
  ).length;
}

function getLeaderboard() {
  return Object.values(db.users)
    .map(user => ({
      id: String(user.id),
      name: user.name || 'Foydalanuvchi',
      photo: '/api/avatar/' + encodeURIComponent(String(user.id)),
      score: getScore(user.id),
      prize: null
    }))
    .sort((a, b) => {
      return b.score - a.score ||
        Number(a.id) - Number(b.id);
    })
    .map((user, index) => ({
      ...user,
      rank: index + 1,
      prize: (db.prizes || []).find(p => Number(p.rank) === index + 1) || null
    }));
}

// ================= RO'YXATDAN O'TKAZISH =================


async function refreshReferralStatuses() {
  let changed = false;

  for (const user of Object.values(db.users)) {
    if (!user.referrerId) continue;

    try {
      const member = await bot.telegram.getChatMember(
        CHANNEL, Number(user.id)
      );

      const active =
        ['creator', 'administrator', 'member'].includes(member.status) ||
        (member.status === 'restricted' && member.is_member === true);

      if (user.channelActive !== active) {
        user.channelActive = active;
        changed = true;
      }
    } catch (error) {
      console.error('Referal tekshiruvi:', error.message);
    }
  }

  if (changed) saveData();
}

function getFriendsData(referrerId) {
  const friends = [];
  const av = id => '/api/avatar/' + encodeURIComponent(String(id));

  for (const user of Object.values(db.users)) {
    if (String(user.referrerId) !== String(referrerId)) continue;
    friends.push({
      id: String(user.id),
      name: user.name || 'Foydalanuvchi',
      username: user.username || '',
      photo: av(user.id),
      joinedAt: user.joinedAt || null,
      status: user.channelActive === false ? 'left' : 'confirmed'
    });
  }

  for (const [id, refId] of Object.entries(db.pendingRefs || {})) {
    if (String(refId) === String(referrerId) && !db.users[id]) {
      const meta = (db.pendingMeta || {})[id] || {};
      friends.push({
        id,
        name: meta.name || 'Kutilayotgan foydalanuvchi',
        username: meta.username || '',
        photo: av(id),
        joinedAt: meta.at || null,
        status: 'pending'
      });
    }
  }

  friends.sort((x, y) => new Date(y.joinedAt || 0) - new Date(x.joinedAt || 0));
  return friends;
}

function registerUser(from, refId = null) {
  const id = String(from.id);

  // Oldin qatnashgan bo'lsa qayta hisoblamaymiz
  if (db.users[id]) {
    db.users[id].name = from.first_name || db.users[id].name;
    db.users[id].username = from.username || db.users[id].username || '';

    saveData();
    return false;
  }

  let validRef = null;

  // Referalni tekshirish
  if (
    refId &&
    String(refId) !== id &&
    db.users[String(refId)] &&
    Date.now() < new Date(db.ends_at).getTime()
  ) {
    validRef = String(refId);
  }

  db.users[id] = {
    id,
    name: from.first_name || 'Foydalanuvchi',
    referrerId: validRef,
    username: from.username || '',
    channelActive: true,
    joinedAt: new Date().toISOString()
  };

  delete db.pendingRefs[id];
  if (db.pendingMeta) delete db.pendingMeta[id];

  saveData();
  return true;
}

// ================= MAJBURIY OBUNA =================

function getChannelLink() {
  if (CHANNEL.startsWith('https://t.me/')) {
    return CHANNEL;
  }

  if (CHANNEL.startsWith('@')) {
    return `https://t.me/${CHANNEL.slice(1)}`;
  }

  throw new Error(
    'CHANNEL uchun @username yoki https://t.me/... havola kerak'
  );
}

async function checkSubscription(ctx) {
  try {
    const member = await ctx.telegram.getChatMember(
      CHANNEL,
      ctx.from.id
    );

    if (['creator', 'administrator', 'member'].includes(member.status)) {
      return true;
    }

    return member.status === 'restricted' && member.is_member === true;

  } catch (error) {
    console.error('Obuna tekshirish xatosi:', error.message);
    return false;
  }
}

function subscriptionKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.url(
        '📢 Kanalga obuna bo‘lish',
        getChannelLink()
      )
    ],
    [
      Markup.button.callback(
        '✅ Obunani tekshirish',
        'check_sub'
      )
    ]
  ]);
}

function contestKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.webApp(
        '🏆 Konkursga kirish',
        WEBAPP_URL
      )
    ]
  ]);
}

const SUB_TEXT_EMOJI = '5258476306152038031';
const CHECK_EMOJI = '5260341314095947411';

function subscriptionMarkup(withEmoji) {
  const join = { text: 'Obuna bo‘lish', url: getChannelLink() };
  const check = { text: 'Tekshirish', callback_data: 'check_sub' };
  if (withEmoji) check.icon_custom_emoji_id = CHECK_EMOJI;
  return { inline_keyboard: [[join], [check]] };
}

async function showSubscription(ctx, edit = false) {
  const body = "Kechirasiz, botdan foydalanish uchun kanallarga obuna bo'ling !";
  const rich = '<tg-emoji emoji-id="' + SUB_TEXT_EMOJI + '">⚠️</tg-emoji> ' + body;
  const attempts = [
    { text: rich, extra: { parse_mode: 'HTML', reply_markup: subscriptionMarkup(true) } },
    { text: body, extra: { reply_markup: subscriptionMarkup(false) } }
  ];

  for (const a of attempts) {
    try {
      return edit
        ? await ctx.editMessageText(a.text, a.extra)
        : await ctx.reply(a.text, a.extra);
    } catch (e) {
      if (String(e.message).includes('not modified')) return;
      console.error('Obuna xabari xatosi:', e.message);
    }
  }
}

const WELCOME_EMOJI = '5474546992598264488';
const KONKURS_BTN_EMOJI = '5424818078833715060';

function contestMarkup(withEmoji) {
  const btn = { text: 'Konkurs', web_app: { url: WEBAPP_URL } };
  if (withEmoji) btn.icon_custom_emoji_id = KONKURS_BTN_EMOJI;
  return { inline_keyboard: [[btn]] };
}

async function showContest(ctx, edit = false, returning = false) {
  const attempts = returning
    ? [
        { text: 'Konkursga kirish uchun tugmani bosing.', extra: { reply_markup: contestMarkup(true) } },
        { text: 'Konkursga kirish uchun tugmani bosing.', extra: { reply_markup: contestMarkup(false) } }
      ]
    : (() => {
        const body = 'Konkursda ishtirok etish uchun Konkurs tugmasini bosing va konkursda qatnashing !';
        return [
          {
            text: '<tg-emoji emoji-id="' + WELCOME_EMOJI + '">🎁</tg-emoji> ' + body,
            extra: { parse_mode: 'HTML', reply_markup: contestMarkup(true) }
          },
          { text: '🎁 ' + body, extra: { reply_markup: contestMarkup(false) } }
        ];
      })();

  for (const a of attempts) {
    try {
      return edit
        ? await ctx.editMessageText(a.text, a.extra)
        : await ctx.reply(a.text, a.extra);
    } catch (e) {
      if (String(e.message).includes('not modified')) return;
      console.error('Konkurs xabari xatosi:', e.message);
    }
  }
}

// ================= TELEGRAM START =================

bot.start(async ctx => {
  const userId = String(ctx.from.id);
  const payload = ctx.startPayload || '';

  const match = payload.match(/^ref_(\d+)$/);
  const refId = match ? match[1] : null;

  // Referalni obuna tekshirilguncha saqlash
  if (!db.users[userId] && refId) {
    db.pendingRefs[userId] = refId;
    db.pendingMeta[userId] = { name: ctx.from.first_name || '', username: ctx.from.username || '', at: new Date().toISOString() };
    saveData();
  }

  // Avval obunani tekshiramiz
  const subscribed = await checkSubscription(ctx);

  if (!subscribed) {
    return showSubscription(ctx);
  }

  const savedRef = db.pendingRefs[userId] || refId;

  const isNew = registerUser(ctx.from, savedRef);

  return showContest(ctx, false, !isNew);
});

// ================= OBUNANI QAYTA TEKSHIRISH =================

bot.action('check_sub', async ctx => {
  await ctx.answerCbQuery();

  const subscribed = await checkSubscription(ctx);

  if (!subscribed) {
    return ctx.answerCbQuery(
      '❌ Hali kanalga obuna bo‘lmagansiz!',
      { show_alert: true }
    );
  }

  const userId = String(ctx.from.id);

  const savedRef = db.pendingRefs[userId] || null;

  const isNew = registerUser(ctx.from, savedRef);

  await ctx.answerCbQuery().catch(() => {});

  return showContest(ctx, true, !isNew);
});

// ================= ADMIN STATISTIKA =================

bot.command('stats', async ctx => {
  if (!isAdmin(ctx.from.id)) {
    return ctx.reply('❌ Bu buyruq faqat admin uchun.');
  }

  const users = Object.values(db.users);
  const leaderboard = getLeaderboard();

  const referrals = users.filter(
    user => user.referrerId
  ).length;

  const first = leaderboard[0];

  return ctx.reply(
    '📊 KONKURS STATISTIKASI\n\n' +
    `👥 Jami qatnashchilar: ${users.length}\n` +
    `🤝 Referal orqali kelganlar: ${referrals}\n` +
    `🏆 Birinchi o‘rin: ${first ? first.name : 'Hozircha yo‘q'}\n` +
    `⏳ Tugash vaqti: ${new Date(db.ends_at).toLocaleString('uz-UZ')}`
  );
});

// ================= TELEGRAM WEB APP API =================

app.use(express.json());

function verifyInitData(initData) {
  try {
    if (!initData) return null;

    const params = new URLSearchParams(initData);
    const hash = params.get('hash');

    if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) {
      return null;
    }

    params.delete('hash');

    const authDate = Number(params.get('auth_date'));

    if (
      !authDate ||
      Date.now() / 1000 - authDate > 86400 ||
      authDate > Date.now() / 1000 + 60
    ) {
      return null;
    }

    const checkString = [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    const secret = crypto
      .createHmac('sha256', 'WebAppData')
      .update(TOKEN)
      .digest();

    const calculated = crypto
      .createHmac('sha256', secret)
      .update(checkString)
      .digest();

    const received = Buffer.from(hash, 'hex');

    if (
      received.length !== calculated.length ||
      !crypto.timingSafeEqual(received, calculated)
    ) {
      return null;
    }

    const user = JSON.parse(params.get('user') || '{}');

    return user.id ? String(user.id) : null;

  } catch {
    return null;
  }
}

// Telegram avatar va custom emoji rasmlarini xavfsiz uzatish
const mediaCache = new Map();

async function sendTelegramFile(res, cacheKey, fileId) {
  try {
    if (mediaCache.has(cacheKey)) {
      const item = mediaCache.get(cacheKey);
      res.setHeader('Content-Type', item.type);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(item.buffer);
    }

    const fileUrl = await bot.telegram.getFileLink(fileId);
    const response = await fetch(fileUrl.href || String(fileUrl));

    if (!response.ok) return res.status(404).end();

    const buffer = Buffer.from(await response.arrayBuffer());
    const type = response.headers.get('content-type') || 'image/webp';

    mediaCache.set(cacheKey, { buffer, type });
    if (mediaCache.size > 300) mediaCache.delete(mediaCache.keys().next().value);

    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(buffer);
  } catch (error) {
    console.error('Telegram media xatosi:', error.message);
    return res.status(404).end();
  }
}

app.get('/api/avatar/:id', async (req, res) => {
  const id = req.params.id;
  if (!/^\d{1,20}$/.test(id)) return res.status(400).end();

  try {
    const result = await bot.telegram.getUserProfilePhotos(Number(id), 0, 1);
    const photo = result.photos?.[0]?.slice(-1)[0];
    if (!photo) return res.status(404).end();

    return sendTelegramFile(res, 'avatar:' + id, photo.file_id);
  } catch {
    return res.status(404).end();
  }
});

app.get('/api/emoji/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '');

    if (!/^\d{5,30}$/.test(id)) {
      return res.status(400).end();
    }

    const stickers = await bot.telegram.getCustomEmojiStickers([id]);
    const sticker = stickers && stickers[0];

    if (!sticker) {
      return res.status(404).end();
    }

    // Frontend emoji turini bilishi uchun
    if (req.query.meta === '1') {
      return res.json({
        type: sticker.is_animated
          ? 'tgs'
          : sticker.is_video
            ? 'video'
            : 'image'
      });
    }

    const fileUrl = await bot.telegram.getFileLink(sticker.file_id);
    const response = await fetch(fileUrl.href || fileUrl);

    if (!response.ok) {
      return res.status(502).end();
    }

    let buffer = Buffer.from(await response.arrayBuffer());

    if (sticker.is_animated) {
      try {
        buffer = zlib.gunzipSync(buffer);
      } catch (e) {
        // Fayl allaqachon ochilgan bo‘lsa, o‘z holicha qoladi
      }
      res.setHeader('Content-Type', 'application/json');
    } else if (sticker.is_video) {
      res.setHeader('Content-Type', 'video/webm');
    } else {
      res.setHeader('Content-Type', 'image/webp');
    }

    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(buffer);
  } catch (error) {
    console.error('Custom emoji xatosi:', error.message);
    return res.status(500).end();
  }
});;

// Admin API: faqat ADMIN_ID egasi foydalanadi
function verifyAdminRequest(req) {
  const id = verifyInitData(req.get('X-Init-Data') || '');
  return Boolean(id && isAdmin(id));
}

app.get('/api/admin/prizes', (req, res) => {
  if (!verifyAdminRequest(req)) {
    return res.status(403).json({ error: 'Admin ruxsati kerak.' });
  }
  res.json({ prizes: db.prizes || [] });
});

app.post('/api/admin/prizes', (req, res) => {
  if (!verifyAdminRequest(req)) {
    return res.status(403).json({ error: 'Admin ruxsati kerak.' });
  }

  const incoming = req.body?.prizes;
  if (!Array.isArray(incoming) || incoming.length > 100) {
    return res.status(400).json({ error: 'Sovrinlar ro‘yxati noto‘g‘ri.' });
  }

  const ranks = new Set();
  const cleaned = [];

  for (const item of incoming) {
    const rank = Number(item.rank);
    const label = String(item.label || '').trim();
    const emojiId = String(item.emojiId || '').trim();

    if (!Number.isInteger(rank) || rank < 1 || rank > 100) {
      return res.status(400).json({ error: 'O‘rin 1 dan 100 gacha bo‘lishi kerak.' });
    }
    if (!label || label.length > 100) {
      return res.status(400).json({ error: 'Sovg‘a nomi 1–100 belgi bo‘lishi kerak.' });
    }
    if (emojiId && !/^\d{5,30}$/.test(emojiId)) {
      return res.status(400).json({ error: 'Custom emoji ID noto‘g‘ri.' });
    }
    if (ranks.has(rank)) {
      return res.status(400).json({ error: 'Bir o‘rin ikki marta kiritilgan.' });
    }

    ranks.add(rank);
    cleaned.push({ rank, label, emojiId });
  }

  db.prizes = cleaned.sort((a, b) => a.rank - b.rank);
  saveData();

  res.json({ ok: true, prizes: db.prizes });
});

// Haqiqiy konkurs ma'lumotlari
app.get('/api/contest', async (req, res) => {
  const myId = verifyInitData(req.get('X-Init-Data') || '');

  if (!myId) {
    return res.status(401).json({error:'Telegram foydalanuvchisi tasdiqlanmadi.'});
  }

  const meUser = db.users[myId];

  if (!meUser) {
    return res.status(403).json({error:'Avval bot orqali konkursga qo‘shiling.'});
  }

  await refreshReferralStatuses();

  const leaderboard = getLeaderboard();
  const myPosition = leaderboard.findIndex(user => user.id === myId);
  const friends = getFriendsData(myId);

  const friendStats = {
    all: friends.length,
    confirmed: friends.filter(f => f.status === 'confirmed').length,
    pending: friends.filter(f => f.status === 'pending').length,
    left: friends.filter(f => f.status === 'left').length
  };

  res.json({
    prizes: db.prizes || [],
    ends_at: db.ends_at,
    leaderboard: leaderboard.slice(0, 30),
    total: leaderboard.length,
    friends,
    friendStats,
    me: {
      id: meUser.id,
      name: meUser.name,
      photo: '/api/avatar/' + encodeURIComponent(String(myId)),
      score: getScore(myId),
      rank: myPosition + 1,
      isAdmin: isAdmin(myId),
      prize: (db.prizes || []).find(p => Number(p.rank) === myPosition + 1) || null,
      link: `https://t.me/${bot.botInfo.username}?start=ref_${myId}`
    }
  });
});

// ================= WEB APP FAYLLARI =================

app.use(express.static(WEB_DIR));

app.get('/', (req, res) => {
  res.sendFile(
    path.join(WEB_DIR, 'index.html')
  );
});

// ================= SERVER VA BOT =================

async function start() {
  // Avval Web App serverini ishga tushiramiz
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log('================================');
    console.log('🌐 WEB APP ISHGA TUSHDI');
    console.log('🌐 PORT: ' + PORT);
    console.log('================================');
  });

  server.on('error', (error) => {
    console.error('❌ WEB SERVER XATOSI:', error.message);
  });

  // Botni Web App serveridan mustaqil ishga tushiramiz
  try {
    bot.botInfo = await bot.telegram.getMe();
    await bot.launch();

    console.log('🤖 BOT ISHGA TUSHDI');
    console.log('👤 @' + bot.botInfo.username);
    console.log('📢 CHANNEL: ' + CHANNEL);
  } catch (error) {
    console.error('❌ BOT XATOSI:', error.message);
  }
}

start();
