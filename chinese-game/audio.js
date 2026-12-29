// เสียงอ่านภาษาจีน: ไฟล์เสียงในโฟลเดอร์ audio/ เป็นหลัก เสียงสังเคราะห์ของเครื่องเป็นตัวสำรอง
// audio/index.js บอกว่าคำที่ i อยู่ในไฟล์ไหน เฟรมที่เท่าไร (1 เฟรม = 96 ไบต์ = 0.024 วินาที)
const Sound = (() => {
  const FRAME = 96, SEC = .024;
  const at = [];                       // คำที่ i → [ไฟล์, เฟรมเริ่ม, จำนวนเฟรม]
  CLIPS.packs.forEach(([name, ids, len]) => { let p = 0; ids.forEach((i, k) => { at[i] = [name, p, len[k]]; p += len[k]; }); });
  const url = name => `audio/${name}.mp3${CLIPS.v ? '?v=' + CLIPS.v : ''}`; // v มีเฉพาะบนเว็บ ต้องตรงกับที่ pwa.js เก็บไว้

  let state = 'idle', seq = 0, ctx, clipUrl, cut;   // idle | ok | blocked | fail
  const watch = [], set = s => { if (s !== state) { state = s; watch.forEach(f => f()); } };

  // ใช้ <audio> ตัวเดียวตลอด: Safari ยอมให้เล่นต่อได้เองหลังผู้ใช้แตะจอครั้งแรก
  const el = new Audio(); el.preload = 'auto';
  const SILENT = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';
  let open = false;
  const unlock = () => { if (open) return; open = true; if (el.paused) { el.src = SILENT; el.play().catch(() => { open = false; }); } };
  ['pointerdown', 'touchend', 'keydown'].forEach(e => addEventListener(e, unlock, { capture: true, passive: true }));

  const packs = new Map();
  const load = i => {
    const n = at[i][0];
    if (!packs.has(n)) {
      const p = fetch(url(n)).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); });
      p.catch(() => packs.delete(n)); packs.set(n, p);
    }
    return packs.get(n);
  };

  /* เสียงของเครื่อง (ตัวสำรอง หรือเมื่อผู้ใช้เลือกเอง) */
  const syn = window.speechSynthesis;
  let voices = [];
  const norm = v => v.lang.replace('_', '-').toLowerCase();
  const rank = v => (/^(zh-cn|cmn-cn|cmn-hans|zh$)/.test(norm(v)) ? 0 : 5) + (/xiaoxiao|xiaoyi|natural|premium|enhanced|google|tingting|ting-ting/i.test(v.name) ? 0 : 1);
  const findVoices = () => { // ไม่เอาเสียงกวางตุ้ง (zh-HK)
    voices = syn.getVoices().filter(v => /^(zh|cmn)/.test(norm(v)) && !/^zh-(hk|mo)|yue/.test(norm(v))).sort((a, b) => rank(a) - rank(b));
    watch.forEach(f => f());
  };
  if (syn) { findVoices(); syn.addEventListener?.('voiceschanged', findVoices); }
  const device = (text, slow, v = voices[0]) => {
    if (!syn || !v) return false;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang.replace('_', '-'); u.rate = slow ? .55 : .9; u.onstart = () => set('ok');
    syn.speak(u); return true;
  };

  const stop = () => { seq++; clearTimeout(cut); el.pause(); syn?.cancel(); };
  const say = async (i, { slow = false, voice = '' } = {}) => {
    stop(); const me = seq, text = WORDS[i][1], own = voice && voices.find(v => v.voiceURI === voice);
    if (own) return device(text, slow, own);
    const [name, from, len] = at[i], rate = slow ? .65 : 1;
    let src, seek = 0;
    try {
      const buf = await load(i); if (me !== seq) return;
      if (clipUrl) URL.revokeObjectURL(clipUrl);
      src = clipUrl = URL.createObjectURL(new Blob([buf.slice(from * FRAME, (from + len) * FRAME)], { type: 'audio/mpeg' }));
    } catch { src = url(name); seek = from * SEC; } // เปิดจากไฟล์ในเครื่องโดยตรง (file://) จะ fetch ไม่ได้
    if (me !== seq) return;
    el.preservesPitch = el.webkitPreservesPitch = true;
    el.src = src; el.defaultPlaybackRate = el.playbackRate = rate;
    if (seek) { el.currentTime = seek; }
    try {
      await el.play(); if (me !== seq) return;
      if (src !== clipUrl) cut = setTimeout(() => me === seq && el.pause(), len * SEC * 1000 / rate);
      set('ok');
    } catch (e) {
      if (me !== seq || e.name === 'AbortError') return;
      if (e.name === 'NotAllowedError') set('blocked');
      else if (!device(text, slow)) set('fail');
    }
  };

  const beep = notes => {
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume?.();
      notes.forEach(([f, t0, len]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + t0;
        o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.12, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
      });
    } catch { /* ไม่มีเสียงเอฟเฟกต์ก็เล่นต่อได้ */ }
  };
  return {
    say, stop, load: i => { load(i).catch(() => {}); }, voices: () => voices, state: () => state, onChange: f => watch.push(f), human: i => CLIPS.src[i] !== 't',
    good: () => beep([[659, 0, .14], [988, .09, .2]]), bad: () => beep([[233, 0, .2], [196, .12, .24]]), win: () => beep([[523, 0, .15], [659, .11, .15], [784, .22, .15], [1047, .33, .35]]),
  };
})();
