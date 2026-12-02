// TikTok LIVE hediye köprüsü: yayındaki hediyeleri dinler, oyun sayfasına WebSocket ile iletir.
const path = require('path');
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');
const TL = require('tiktok-live-connector');

// Kütüphanenin sürümüne göre sınıf adı değişebiliyor
const Conn = TL.WebcastPushConnection || TL.TikTokLiveConnection;

const PORT = process.env.PORT || 3000;
const KEY = process.env.KEY || '';              // istersen basit bir şifre koy
const DEFAULT_USER = process.env.TIKTOK_USER || '';
const RETRY_MS = 15000;

// Beklenmedik bir hata olursa sunucu kapanmasın, sadece günlüğe yazılsın
process.on('uncaughtException', e => console.error('[hata:uncaught]', e && e.stack || e));
process.on('unhandledRejection', e => console.error('[hata:rejection]', e && e.stack || e));

const app = express();
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/health', (req, res) => res.send('ok'));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

let lastStatus = null;
function broadcast(obj) {
  const msg = JSON.stringify(obj);
  wss.clients.forEach(c => { if (c.readyState === 1) c.send(msg); });
}
function status(s, extra = {}) {
  lastStatus = { type: 'status', status: s, user: wanted, ...extra };
  broadcast(lastStatus);
  console.log('[durum]', s, wanted, extra.message || '');
}

function normalizeGift(d) {
  const det = d.giftDetails || {};
  const giftType = d.giftType ?? det.giftType;
  return {
    type: 'gift',
    user: d.nickname || (d.user && d.user.nickname) || d.uniqueId || (d.user && d.user.uniqueId) || 'biri',
    giftId: d.giftId ?? det.id,
    giftName: d.giftName || det.giftName || '',
    count: d.repeatCount || 1,
    diamonds: d.diamondCount ?? det.diamondCount ?? 0,
    // Seri gönderilebilen hediyelerde (giftType 1) seri bitmeden sayma, bitince toplam adedi say
    streakOpen: giftType === 1 && !d.repeatEnd,
  };
}

let conn = null;
let wanted = '';
let retryTimer = null;

function stopConn() {
  if (conn) { try { conn.disconnect(); } catch (e) {} conn = null; }
}
function scheduleRetry() {
  clearTimeout(retryTimer);
  if (!wanted) return;
  retryTimer = setTimeout(() => { stopConn(); attempt(); }, RETRY_MS);
}
function attempt() {
  const username = wanted;
  if (!username) return;

  let c;
  try {
    // İkinci parametre (ayarlar) yeni kütüphane sürümlerinde zorunlu.
    // processInitialData:false => bağlanırken eski hediyeler tekrar sayılmasın.
    c = new Conn(username, { processInitialData: false });
  } catch (err) {
    status('error', { message: String((err && err.message) || err) });
    scheduleRetry();
    return;
  }
  conn = c;

  c.on('gift', d => {
    const g = normalizeGift(d);
    if (g.streakOpen) return;
    delete g.streakOpen;
    console.log('[hediye]', g.user, g.giftName, 'x' + g.count);
    broadcast(g);
  });
  c.on('streamEnd', () => { if (conn === c) { status('ended'); scheduleRetry(); } });
  c.on('disconnected', () => { if (conn === c) { status('waiting'); scheduleRetry(); } });
  c.on('error', err => console.error('[kütüphane hatası]', (err && err.message) || err));

  status('waiting');
  Promise.resolve()
    .then(() => c.connect())
    .then(() => { if (conn === c) status('connected'); })
    .catch(err => {
      if (conn === c) {
        status('error', { message: String((err && err.message) || err) });
        scheduleRetry();
      }
    });
}
function start(user) {
  wanted = String(user || '').replace(/^@/, '').trim();
  clearTimeout(retryTimer);
  stopConn();
  if (wanted) attempt();
}

wss.on('connection', ws => {
  if (lastStatus) ws.send(JSON.stringify(lastStatus));
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.type === 'connect') {
      if (KEY && m.key !== KEY) return;
      if (String(m.user || '').replace(/^@/, '').trim() !== wanted) start(m.user);
    }
  });
});
setInterval(() => wss.clients.forEach(c => { try { c.ping(); } catch (e) {} }), 25000);

server.listen(PORT, () => {
  console.log('Sunucu hazır: port', PORT);
  if (DEFAULT_USER) start(DEFAULT_USER);
});
