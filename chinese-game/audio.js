// เสียงอ่านภาษาจีน (Web Speech API ของเบราว์เซอร์) และเสียงเอฟเฟกต์
const Sound = (() => {
  const syn = window.speechSynthesis;
  let voices = [], state = syn ? 'wait' : 'none', ctx, timer;
  const watch = [];
  const norm = v => v.lang.replace('_', '-').toLowerCase();
  const rank = v => {
    const l = norm(v);
    return (l.startsWith('zh-cn') || l.startsWith('cmn-cn') || l.startsWith('cmn-hans') || l === 'zh' ? 0 : 5) + (/xiaoxiao|xiaoyi|natural|premium|enhanced|google|tingting|ting-ting/i.test(v.name) ? 0 : 1);
  };
  const load = () => {
    if (!syn) return;
    const all = syn.getVoices();
    // ไม่เอาเสียงกวางตุ้ง (zh-HK)
    voices = all.filter(v => /^(zh|cmn)/.test(norm(v)) && !/^zh-(hk|mo)|yue/.test(norm(v))).sort((a, b) => rank(a) - rank(b));
    if (voices.length) state = 'ok'; else if (all.length) state = 'none';
    watch.forEach(f => f());
  };
  if (syn) { load(); syn.addEventListener?.('voiceschanged', load); }

  const say = (text, { slow = false, voice = '', done } = {}) => {
    if (!syn) { done?.(); return; }
    syn.cancel(); clearTimeout(timer);
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find(x => x.voiceURI === voice) || voices[0];
    if (v) u.voice = v;
    u.lang = v ? v.lang.replace('_', '-') : 'zh-CN';
    u.rate = slow ? .55 : .9;
    let started = false;
    u.onstart = () => { started = true; if (state !== 'ok') { state = 'ok'; watch.forEach(f => f()); } };
    u.onend = () => done?.();
    u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') { if (!voices.length) { state = 'none'; watch.forEach(f => f()); } done?.(); } };
    syn.speak(u);
    timer = setTimeout(() => { if (!started && !voices.length && !syn.speaking) { state = 'none'; watch.forEach(f => f()); } }, 3000);
  };
  const beep = notes => {
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume?.();
      notes.forEach(([f, at, len]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
        o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.12, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
      });
    } catch { /* ไม่มีเสียงเอฟเฟกต์ก็เล่นต่อได้ */ }
  };
  return {
    say, stop: () => syn?.cancel(), voices: () => voices, state: () => state, onChange: f => watch.push(f),
    good: () => beep([[659, 0, .14], [988, .09, .2]]), bad: () => beep([[233, 0, .2], [196, .12, .24]]), win: () => beep([[523, 0, .15], [659, .11, .15], [784, .22, .15], [1047, .33, .35]]),
  };
})();
