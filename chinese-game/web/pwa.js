// ติดตั้งเป็นแอป และเก็บเสียงไว้เล่นตอนไม่มีเน็ต
const Pwa = (() => {
  const watch = [], tell = () => watch.forEach(f => f());
  const AUDIO = 'baozi-audio', ok = 'serviceWorker' in navigator && 'caches' in window;
  const url = name => new URL(`audio/${name}.mp3${CLIPS.v ? '?v=' + CLIPS.v : ''}`, location.href).href;
  const names = lv => CLIPS.packs.map(p => p[0]).filter(n => n.startsWith('h' + lv + '-'));
  let prompt = null, busy = 0, part = 0;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; tell(); });
  addEventListener('appinstalled', () => { prompt = null; tell(); });
  if (ok) navigator.serviceWorker.register('sw.js').catch(() => {});
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const have = async () => { // ระดับไหนเก็บครบแล้ว
    if (!ok) return {};
    const got = new Set((await (await caches.open(AUDIO)).keys()).map(r => r.url));
    return Object.fromEntries([1, 2, 3, 4, 5, 6].map(l => [l, names(l).every(n => got.has(url(n)))]));
  };
  const save = async lv => {
    if (busy) return; busy = lv; part = 0; tell();
    let fine = true;
    try {
      const c = await caches.open(AUDIO), all = names(lv);
      for (const [k, n] of all.entries()) { if (!await c.match(url(n))) await c.add(url(n)); part = (k + 1) / all.length; tell(); }
      navigator.storage?.persist?.().catch(() => {});
    } catch { fine = false; }
    busy = 0; tell(); return fine;
  };
  const drop = async lv => { const c = await caches.open(AUDIO); await Promise.all(names(lv).map(n => c.delete(url(n)))); tell(); };
  return { ok, ios, installed, can: () => !!prompt, install: async () => { const p = prompt; prompt = null; await p?.prompt(); tell(); }, have, save, drop, busy: () => busy, part: () => part, onChange: f => watch.push(f) };
})();
