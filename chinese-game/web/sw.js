// ทำให้เกมเปิดได้ตอนไม่มีเน็ต: BUILD, SHELL, AUDIO_V เติมให้โดย scripts/build-chinese.mjs
const BUILD = '__BUILD__', SHELL = __SHELL__, AUDIO_V = '__AUDIO__';
const APP = 'baozi-app-' + BUILD, AUDIO = 'baozi-audio', FONTS = 'baozi-fonts';
const HOME = new URL('./', self.location).href;
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('baozi-app-') && k !== APP) await caches.delete(k);
  const a = await caches.open(AUDIO); for (const r of await a.keys()) if (new URL(r.url).searchParams.get('v') !== AUDIO_V) await a.delete(r);
  await self.clients.claim();
})()));
const first = async (name, req) => { const c = await caches.open(name), hit = await c.match(req); if (hit) return hit; const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(first(FONTS, e.request));
  if (!u.href.startsWith(HOME)) return;                       // Supabase และเกมโรงแรมไม่ผ่านแคชนี้
  if (e.request.mode === 'navigate') {                        // หน้าใหม่ล่าสุดก่อน ไม่มีเน็ตค่อยใช้ที่เก็บไว้
    const page = /privacy\.html$/.test(u.pathname) ? 'privacy.html' : './';
    return e.respondWith(fetch(e.request).catch(async () => await (await caches.open(APP)).match(page) || Response.error()));
  }
  if (u.pathname.includes('/audio/') && u.pathname.endsWith('.mp3')) return e.respondWith(first(AUDIO, e.request));
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
