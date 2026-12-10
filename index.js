
require('dotenv').config();

const { Telegraf, Markup } = require('telegraf');
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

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

const CONTEST_DURATION = 3 * 86400000 + 5 * 3600000;

// ================= MA'LUMOTLAR =================

function loadData() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

    return {
      users: parsed.users || {},
      pendingRefs: parsed.pendingRefs || {},
      ends_at: parsed.ends_at || new Date(
        Date.now() + CONTEST_DURATION
      ).toISOString()
    };
  } catch {
    return {
      users: {},
      pendingRefs: {},
      ends_at: new Date(
        Date.now() + CONTEST_DURATION
      ).toISOString()
    };
  }
}

let db = loadData();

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
      photo: null,
      score: getScore(user.id)
    }))
    .sort((a, b) => {
      return b.score - a.score ||
        Number(a.id) - Number(b.id);
    })
    .map((user, index) => ({
      ...user,
      rank: index + 1
    }));
}

// ================= RO'YXATDAN O'TKAZISH =================

function registerUser(from, refId = null) {
  const id = String(from.id);

  // Oldin qatnashgan bo'lsa qayta hisoblamaymiz
  if (db.users[id]) {
    db.users[id].name =
      from.first_name || db.users[id].name;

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
    joinedAt: new Date().toISOString()
  };

  delete db.pendingRefs[id];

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

async function showSubscription(ctx, edit = false) {
  const text =
    '🏆 KONKURSDA QATNASHISH\n\n' +
    'Konkursda ishtirok etish uchun kanalimizga obuna bo‘ling.\n\n' +
    '1. Kanalga obuna bo‘ling.\n' +
    '2. Obunani tekshirish tugmasini bosing.\n' +
    '3. Konkurs Web App sahifasiga kiring.';

  if (edit) {
    return ctx.editMessageText(
      text,
      subscriptionKeyboard()
    ).catch(() => {});
  }

  return ctx.reply(
    text,
    subscriptionKeyboard()
  );
}

async function showContest(ctx, edit = false) {
  const text =
    '🎉 OBUNA TASDIQLANDI!\n\n' +
    'Konkursga xush kelibsiz!\n\n' +
    'Do‘stlaringizni taklif qiling va ball to‘plang.\n\n' +
    '🏆 Reyting, sovrinlar va natijalarni ko‘rish uchun quyidagi tugmani bosing.';

  if (edit) {
    return ctx.editMessageText(
      text,
      contestKeyboard()
    ).catch(() => {});
  }

  return ctx.reply(
    text,
    contestKeyboard()
  );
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
    saveData();
  }

  // Avval obunani tekshiramiz
  const subscribed = await checkSubscription(ctx);

  if (!subscribed) {
    return showSubscription(ctx);
  }

  const savedRef = db.pendingRefs[userId] || refId;

  registerUser(ctx.from, savedRef);

  return showContest(ctx);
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

  registerUser(ctx.from, savedRef);

  return showContest(ctx, true);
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

// Haqiqiy konkurs ma'lumotlari
app.get('/api/contest', (req, res) => {
  const initData = req.get('X-Init-Data') || '';

  const myId = verifyInitData(initData);

  if (!myId) {
    return res.status(401).json({
      error: 'Telegram foydalanuvchisi tasdiqlanmadi.'
    });
  }

  // Faqat ro'yxatdan o'tgan foydalanuvchi
  const meUser = db.users[myId];

  if (!meUser) {
    return res.status(403).json({
      error: 'Avval bot orqali konkursga qo‘shiling.'
    });
  }

  const leaderboard = getLeaderboard();

  const myPosition = leaderboard.findIndex(
    user => user.id === myId
  );

  const username = bot.botInfo.username;

  res.json({
    prizes: PRIZES,
    ends_at: db.ends_at,

    leaderboard: leaderboard.slice(0, 100),

    me: {
      id: meUser.id,
      name: meUser.name,
      photo: null,
      score: getScore(myId),
      rank: myPosition + 1,
      link: `https://t.me/${username}?start=ref_${myId}`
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
