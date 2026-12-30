// หน้าจอและการเล่นทั้งหมด (กฎอยู่ใน logic.js, เสียงอยู่ใน audio.js, มาสคอตอยู่ใน mascot.js)
{
const { LV, HAN, PIN, SYL, POS, TH, TAG, PAGE } = L;
/* ภาษา: ?lang=en ในลิงก์ → ที่เคยเลือก → เครื่องที่ตั้งภาษาไทยหรือเคยเล่นแล้วได้ไทย นอกนั้นอังกฤษ */
const LKEY = 'baozi-lang';
let LANG = (() => {
  const u = new URL(location.href), ask = u.searchParams.get('lang');
  if (ask === 'en' || ask === 'th') { u.searchParams.delete('lang'); try { history.replaceState(null, '', u); localStorage.setItem(LKEY, ask); } catch { /* จำไว้แค่รอบนี้ */ } return ask; }
  try { const v = localStorage.getItem(LKEY); if (v === 'en' || v === 'th') return v; if (localStorage.getItem('baozi-hsk-v1') || localStorage.getItem('baozi-hsk-user')) return 'th'; } catch { /* ใช้ภาษาของเครื่อง */ }
  return (navigator.languages || [navigator.language]).some(l => /^th/i.test(l)) ? 'th' : 'en';
})();
const $ = (s, r = document) => r.querySelector(s), view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const tr = (th, en) => LANG === 'en' ? en : th;
const M = i => LANG === 'en' ? EN[i] : WORDS[i][TH];              // คำแปลตามภาษาที่เลือก
const decoys = (i, pool) => L.decoys(WORDS, i, pool, 3, Math.random, LANG === 'en' ? EN : null);
const cnt = (n, w) => num(n) + ' ' + w + (n === 1 ? '' : 's');    // 1 word, 2 words
const num = n => n.toLocaleString('th-TH-u-nu-latn');
const zh = (s, c = '') => `<span class="zh ${c}" lang="zh-CN">${esc(s)}</span>`;
const pick = a => a[Math.floor(Math.random() * a.length)];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const RISK = L.riskyAudio(WORDS), READ = L.readings(WORDS);
const KEYS = WORDS.map((w, i) => [w[HAN], L.squash(w[PIN]), w[TH], ' ' + EN[i].toLowerCase().replace(/[^a-z']+/g, ' ')]);
const POSN = { 'น.': ['คำนาม', 'noun'], 'ก.': ['คำกริยา', 'verb'], 'ว.': ['คำคุณศัพท์', 'adjective'], 'วิ.': ['คำวิเศษณ์', 'adverb'], 'ลน.': ['ลักษณนาม', 'measure word'], 'สัน.': ['คำสันธาน', 'conjunction'], 'บุพ.': ['คำบุพบท', 'preposition'], 'สรรพ.': ['คำสรรพนาม', 'pronoun'], 'จน.': ['จำนวน', 'number'], 'คช.': ['คำช่วย', 'particle'], 'ปัจจัย': ['ปัจจัย', 'suffix'], 'อุปสรรค': ['อุปสรรค', 'prefix'], 'อุทาน': ['อุทาน', 'interjection'], 'เลียนเสียง': ['เลียนเสียง', 'sound word'] };
const posName = p => p.split(' ').filter(Boolean).map(x => tr(...(POSN[x] || [x, x]))).join(' · ') || tr('วลี', 'phrase');
const tagName = t => t === 'n' ? tr('คำใหม่ใน HSK 3.0', 'New in HSK 3.0') : { '=': tr('เดิม HSK', 'Was already HSK'), u: tr('ขยับขึ้นจาก HSK', 'Moved up from HSK'), d: tr('ย้ายลงจาก HSK', 'Moved down from HSK') }[t[0]] + t.slice(1);
const TONES = n => tr(['', 'เสียง 1 สูงเรียบ', 'เสียง 2 ขึ้น', 'เสียง 3 ต่ำแล้วขึ้น', 'เสียง 4 ตก', 'เสียงเบา'], ['', 'Tone 1, high and level', 'Tone 2, rising', 'Tone 3, low then rising', 'Tone 4, falling', 'Neutral tone'])[n];

/* ---------- บันทึก ---------- */
const BASE = 'baozi-hsk-v1'; let KEY = BASE; // คนที่ล็อกอินใช้ BASE:รหัสผู้ใช้ เครื่องที่ใช้ร่วมกันจึงไม่ปนกัน
const web = typeof Account === 'undefined' ? null : Account, pwa = typeof Pwa === 'undefined' ? null : Pwa;
const blank = () => ({ v: 1, lv: 1, prog: {}, units: {}, days: {}, best: {}, reset: 0, set: { goal: 20, sfx: true, auto: true, voice: '' }, toured: false });
let who = null;       // ผู้เล่นที่ล็อกอินอยู่
let S = blank(), cloud = null, cloudT, saved = 'local';
const SAVED = () => ({
  local: tr('ในเบราว์เซอร์เครื่องนี้', 'in this browser'), temp: tr('ชั่วคราว (เบราว์เซอร์ไม่อนุญาตให้บันทึก)', 'only while this page is open (your browser blocks saving)'),
  acct: tr(`ในบัญชี ${who?.email} (ใช้ต่อได้ทุกเครื่อง)`, `to your account ${who?.email} (continue on any device)`), claude: tr('ในบัญชี Claude ของคุณ (ใช้ต่อได้ทุกเครื่อง)', 'to your Claude account (continue on any device)'),
  queue: tr('ในเครื่องนี้ก่อน จะส่งเข้าบัญชีเมื่อต่อเน็ตได้', 'on this device for now, and will sync when you are online'),
})[saved];
const stored = k => { const b = blank(); try { const o = JSON.parse(localStorage.getItem(k)); if (o?.v === 1) return { ...b, ...o, set: { ...b.set, ...o.set } }; } catch { /* เริ่มใหม่ */ } return b; };
S = stored(KEY);
const keep = () => {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { saved = 'temp'; }
  if (cloud) { clearTimeout(cloudT); cloudT = setTimeout(push, 2500); }
};
const core = () => ({ prog: S.prog, units: S.units, days: S.days, best: S.best, reset: S.reset });
let pushing = false;
const push = async () => {
  if (pushing) { clearTimeout(cloudT); cloudT = setTimeout(push, 1500); return; }
  pushing = true;
  const c = cloud, me = KEY; if (!c) { pushing = false; return; }
  try {
    if (c.acct && !navigator.onLine) throw 0;
    if (c.acct) { const far = await c.get(); if (me !== KEY) return; if (far) S = { ...S, ...L.merge(core(), far) }; } // รวมกับที่เล่นจากเครื่องอื่นก่อนบันทึก
    await c.set(c.acct ? core() : { s: JSON.stringify(core()) }); if (me === KEY) saved = c.acct ? 'acct' : 'claude';
  } catch { if (me === KEY) saved = c.acct ? 'queue' : 'local'; } finally { pushing = false; const o = $('#saved'); if (o) o.textContent = SAVED(); }
};

/* บัญชี Google (เฉพาะบนเว็บ) */
const flush = () => { if (cloud && web) { clearTimeout(cloudT); push(); } };
const pull = async () => { // เอาความก้าวหน้าจากบัญชีมารวม
  const me = KEY; await push(); if (me !== KEY) return;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ยังอยู่ในหน้านี้ */ }
  if (!run && !stopGame && ti < 0 && !$('#word').open) route();
};
const enter = u => {
  if ((u?.id || null) === (who?.id || null)) { acct(); if (cloud && web) pull(); return; }
  const guest = who ? null : S; clearTimeout(cloudT); quit();
  who = u; KEY = u ? BASE + ':' + u.id : BASE; S = stored(KEY); cloud = null; saved = 'local';
  if (guest) { S.toured ||= guest.toured; if (!localStorage.getItem(KEY)) { S.set = guest.set; S.lv = guest.lv; } }
  $('#login').close(); acct(); route();
  if (!u) return;
  cloud = { acct: true, get: () => web.get(u.id), set: d => web.set(u.id, d) };
  pull().then(() => { if (guest && Object.keys(guest.prog).length && !S.asked && who === u) offer(guest); });
};
const offer = g => { offered = g; bubble('open', 'book', tr('เอาผลการเล่นเดิมมาด้วยไหม', 'Bring your earlier progress?'), tr(`เครื่องนี้มี ${num(Object.keys(g.prog).length)} คำที่เล่นไว้ก่อนล็อกอิน ถ้าเป็นของคุณ เราย้ายเข้าบัญชีให้ได้`, `This device has ${cnt(Object.keys(g.prog).length, 'word')} played before you signed in. If they are yours, we can move them into your account.`), `<div class="row"><button data-act="nomove">${tr('ไม่ใช่ของฉัน', 'Not mine')}</button><button class="main" data-act="move">${tr('ย้ายเข้าบัญชี', 'Move to my account')}</button></div>`); };
let offered = null;
(async () => {
  try {
    if (web || !window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = await user?.id(); if (!db || !id) return;
    const doc = db.doc('data/users/' + id + '/progress'), snap = await doc.get();
    if (snap.metadata?.fromCache && !snap.exists) return;
    if (snap.exists) S = { ...S, ...L.merge(core(), JSON.parse(snap.data().s)) };
    cloud = doc; keep(); if (!run) route();
  } catch { /* ใช้ที่บันทึกในเครื่องแทน */ }
})();

const today = () => L.day(), todayNo = () => L.dayNo(today());
const record = (i, ok) => { S.prog[i] = L.grade(S.prog[i], ok, todayNo()); if (ok) S.days[today()] = (S.days[today()] || 0) + 1; keep(); };
const box = i => S.prog[i]?.[0] || 0;
const learned = () => Object.keys(S.prog).map(Number);
const dueNow = () => learned().filter(i => S.prog[i][1] <= todayNo()).sort((a, b) => S.prog[a][1] - S.prog[b][1]);
const nextUnit = lv => { const n = L.unitCount(WORDS, lv); for (let k = 0; k < n; k++) if (!S.units[lv + '-' + k]) return k; return -1; };

/* ---------- ชิ้นส่วน ---------- */
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
const spk = (i, c = '', slow = 0) => `<button class="speak ${c}" data-act="say" data-i="${i}" data-slow="${slow}" aria-label="${tr(`ฟังเสียง ${esc(WORDS[i][HAN])}`, `Listen to ${esc(WORDS[i][HAN])}`)}">${ICON}</button>`;
const slowBtn = i => `<button data-act="say" data-i="${i}" data-slow="1">${tr('ฟังช้า', 'Slow')}</button>`;
const say = (i, slow) => Sound.say(i, { slow, voice: S.set.voice });
const riskNote = i => RISK[i] ? S.set.voice ? tr('คำนี้มีหลายเสียง เสียงของเครื่องอาจอ่านอีกเสียง ให้ยึดพินอินบนจอ', 'This word has more than one reading. Your device may say another one, so follow the pinyin on screen.') : tr('คำนี้มีหลายเสียง เสียงที่ได้ยินคือแบบที่ตรงกับพินอินบนจอ', 'This word has more than one reading. The audio matches the pinyin on screen.') : '';
const HELLO = WORDS.findIndex(w => w[HAN] === '你好');
const curve = t => `<svg viewBox="0 0 52 40" aria-hidden="true"><path d="M4 5h44M4 35h44" stroke="currentColor" opacity=".18" stroke-width="1.5"/>${t === 5 ? '<circle cx="26" cy="20" r="5" fill="var(--red)"/>' : `<path d="${['', 'M8 6H44', 'M8 21L44 6', 'M8 27Q18 38 25 34T44 13', 'M8 6L44 34'][t]}" fill="none" stroke="var(--red)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`}</svg>`;
const contour = w => `<div class="contour">${L.syl(w).map(s => `<span title="${TONES(L.tone(s))}">${s === 'r' ? '' : curve(L.tone(s))}<span lang="zh-Latn">${esc(s)}</span></span>`).join('')}</div>`;
const big = w => `<span class="big l${Math.min(4, w[HAN].length)}" lang="zh-CN">${esc(w[HAN])}</span>`;
const bun = (fill = '#fffaf0', face = '') => `<svg viewBox="0 0 80 66" aria-hidden="true"><path d="M6 50Q-2 10 40 4q42 6 34 46-34 16-68 0z" fill="${fill}" stroke="#3a1f14" stroke-width="3"/><path d="M8 50q32 13 64 0l2-12q-32 18-68 0z" fill="#3a1f14" opacity=".1"/><path d="M40 5q-3 10-17 15M40 5v15M40 5q3 10 17 15" stroke="#3a1f14" opacity=".28" stroke-width="4" fill="none" stroke-linecap="round"/>${face}</svg>`;
const FACE = '<circle cx="28" cy="36" r="3.4" fill="#3a1f14"/><circle cx="52" cy="36" r="3.4" fill="#3a1f14"/><path d="M34 41q6 6 12 0" stroke="#3a1f14" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="20" cy="42" rx="5" ry="3" fill="#ff9d8a"/><ellipse cx="60" cy="42" rx="5" ry="3" fill="#ff9d8a"/>';
const STEAMER = (x, y, w) => `<g transform="translate(${x} ${y})"><path d="M0 0h${w}v34q-${w / 2} 14-${w} 0z" fill="#d99a4e" stroke="#3a1f14" stroke-width="3.5"/><path d="M0 11q${w / 2} 13 ${w} 0M0 26q${w / 2} 13 ${w} 0" stroke="#8a5220" stroke-width="3" fill="none"/><ellipse cx="${w / 2}" cy="0" rx="${w / 2}" ry="10" fill="#f0c27c" stroke="#3a1f14" stroke-width="3.5"/></g>`;
const SCENE = `<svg class="scene" viewBox="0 0 640 480" aria-hidden="true">
<circle cx="330" cy="215" r="205" fill="var(--tang2)"/>
<path d="M-1400 470Q-500 440 -140 380Q0 290 120 340T340 310T590 330T860 380T1800 400V480H-1400z" fill="light-dark(#f07f2a,#8f3d0c)"/>
<g fill="light-dark(#dd6a20,#743009)"><path d="M452 330h104v90h-104zM436 332q66-10 136 0-20-18-28-40h-80q-8 22-28 40zM462 262h84v32h-84zM446 264q58-8 116 0-18-14-26-36h-64q-8 22-26 36zM498 200h12v30h-12z"/></g>
<path d="M-1400 440Q-500 450 -100 430T330 410T860 410T1800 430V480H-1400z" fill="light-dark(#0b6f6c,#0d4c4a)"/>
<g class="steam" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".75"><path d="M448 214q-14-18 0-34t0-34M500 206q-14-18 0-34t0-34"/></g>
${STEAMER(396, 368, 156)}${STEAMER(404, 322, 140)}
<g transform="translate(404 256) scale(.95)">${bun('#fffaf0', FACE).replace('<svg', '<svg width="80" height="66"')}</g><g transform="translate(468 256) scale(.95)">${bun('#ffe9f0', FACE).replace('<svg', '<svg width="80" height="66"')}</g><g transform="translate(434 214) scale(.95)">${bun('#fffaf0', FACE).replace('<svg', '<svg width="80" height="66"')}</g>
</svg>`;

/* ---------- หน้าแรก ---------- */
const home = () => {
  const lv = S.lv, n = L.unitCount(WORDS, lv), nx = nextUnit(lv), due = dueNow().length, done = S.days[today()] || 0, g = S.set.goal, st = L.streak(S.days, today());
  const talk = !learned().length ? tr('สวัสดี เราเปาจื่อ (包子) เริ่มจากด่าน 1 กันเลย ด่านละ 10 คำ ฟังเสียงได้ทุกคำ', 'Hi, I am Baozi (包子). Let us start with unit 1. Each unit has 10 words, all with audio.')
    : done >= g ? tr(`วันนี้ครบเป้าแล้ว เก่งมาก! ${due ? 'ถ้ายังมีแรง ทบทวนคำเก่าต่อได้นะ' : 'พรุ่งนี้มาเจอกันใหม่'}`, `You reached today’s goal. Well done! ${due ? 'Still have energy? Review some older words.' : 'See you again tomorrow.'}`)
    : due ? tr(`มี ${num(due)} คำที่ถึงเวลาทบทวน ทวนก่อนลืมจะจำได้นานกว่า`, `${cnt(due, 'word')} ready for review. Reviewing before you forget helps you remember longer.`) : tr('พร้อมแล้วไปด่านต่อไปกัน', 'Ready? Let us go to the next unit.');
  view.innerHTML = `<section class="hero"><div class="wrap"><div class="say"><h1>${tr('ฝึกศัพท์จีน HSK <span class="nb">ให้จำได้จริง</span>', 'Learn HSK Chinese words <span class="nb">that stick</span>')}</h1><p class="bubble">${talk}</p>
    <div class="row">${nx >= 0 ? `<button class="main" id="go" data-act="unit" data-k="${nx}">${tr(`เริ่ม HSK${lv} ด่าน ${nx + 1}`, `Start HSK${lv} unit ${nx + 1}`)}</button>` : `<button class="main" id="go" data-act="g-listen">${tr('ครบทุกด่านแล้ว ไปเล่นเกมฟัง', 'All units done. Play the listening game')}</button>`}
    ${due ? `<button class="ghost" id="rev" data-act="review">${tr(`ทบทวน ${num(Math.min(20, due))} คำ`, `Review ${cnt(Math.min(20, due), 'word')}`)}</button>` : ''}</div>
    <div class="goal"><span>${tr(`วันนี้ตอบถูก ${num(done)} จาก ${g} ข้อ`, `${num(done)} of ${g} correct answers today`)}${st > 1 ? tr(` · ฝึกต่อเนื่อง ${st} วัน`, ` · ${st}-day streak`) : ''}</span><div class="bar"><i style="width:${Math.min(100, done / g * 100)}%"></i></div></div></div>
    <div class="stage">${SCENE}${chibi(done >= g ? 'happy' : 'open', done >= g ? 'cheer' : 'wave')}</div></div></section>
  <section class="wrap"><h2>${tr('เลือกระดับ', 'Choose a level')}</h2><div class="levels" id="levels">${[1, 2, 3, 4, 5, 6].map(l => { const a = L.levelIdx(WORDS, l), s = a.filter(i => S.prog[i]).length;
    return `<button data-act="lv" data-l="${l}" aria-pressed="${l === lv}"><b>HSK${l}</b><small>${tr(`${num(a.length)} คำ</small>`, `${num(a.length)} words</small>`)}<small>${tr(`เรียนแล้ว ${num(s)}</small>`, `${num(s)} learned</small>`)}</button>`; }).join('')}</div>
  <div class="row" style="margin-top:38px;justify-content:space-between"><h2>${tr(`ด่านของ HSK${lv}`, `HSK${lv} units`)}</h2><span class="soft">${tr(`${n} ด่าน ด่านละ 10 คำ เลือกข้ามด่านได้`, `${n} units of 10 words. You can skip ahead.`)}</span></div>
  <div class="path" id="path">${Array.from({ length: n }, (_, k) => { const s = S.units[lv + '-' + k] || 0;
    return `<button class="node ${s ? 'done' : ''} ${k === nx ? 'next' : ''}" data-act="unit" data-k="${k}" aria-label="${tr(`ด่าน ${k + 1} ${s ? 'ได้ ' + s + ' ดาว' : 'ยังไม่ได้เล่น'}`, `Unit ${k + 1}, ${s ? s + ' of 3 stars' : 'not played yet'}`)}">${bun(s ? '#ffc27d' : k === nx ? '#fffaf0' : 'light-dark(#f4e7d6,#a58d78)', s || k === nx ? FACE : '')}<span class="n">${k + 1}</span><span class="st">${s ? '★'.repeat(s) + '☆'.repeat(3 - s) : ''}</span></button>`; }).join('')}</div></section>`;
};

/* ---------- เกม ---------- */
const t = (x, y, s, z = 34, c = '#3a1f14') => `<text x="${x}" y="${y}" font-size="${z}" font-weight="700" text-anchor="middle" fill="${c}" font-family="'Noto Sans SC',sans-serif">${s}</text>`;
const card = (x, y, r, f, inner) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-34" y="-40" width="68" height="80" rx="12" fill="${f}" stroke="#3a1f14" stroke-width="3.5"/>${inner}</g>`;
const inBun = (x, y, s, c) => `<g transform="translate(${x} ${y})">${bun('#fffaf0').replace('<svg', '<svg width="84" height="70"')}${t(42, 50, c, 25)}</g>`;
const PIC = () => ({
  drop: inBun(20, 6, 1, '茶') + inBun(116, 42, 1, '书') + inBun(200, 8, 1, '水') + '<path d="M-200 134h700v20h-700z" fill="#a5622c"/>',
  match: card(92, 78, -9, '#fffaf0', t(0, 13, '猫')) + card(206, 74, 8, '#fffaf0', t(0, 9, tr('แมว', 'cat'), 23)) + '<path d="M134 76h34" stroke="#c92b3a" stroke-width="6" stroke-dasharray="3 11" stroke-linecap="round"/>',
  listen: '<path d="M96 88v-14a54 54 0 0 1 108 0v14" fill="none" stroke="#3a1f14" stroke-width="10"/><rect x="82" y="80" width="32" height="50" rx="14" fill="#c92b3a" stroke="#3a1f14" stroke-width="3.5"/><rect x="186" y="80" width="32" height="50" rx="14" fill="#c92b3a" stroke="#3a1f14" stroke-width="3.5"/>' + t(150, 112, '听', 44),
  tone: '<path d="M30 44H84" stroke="#c92b3a" stroke-width="10" stroke-linecap="round"/><path d="M104 92L144 44" stroke="#0b6f6c" stroke-width="10" stroke-linecap="round"/><path d="M164 78Q184 118 210 48" fill="none" stroke="#3a1f14" stroke-width="10" stroke-linecap="round"/><path d="M232 44L272 104" stroke="#c92b3a" stroke-width="10" stroke-linecap="round"/>' + ['ā', 'á', 'ǎ', 'à'].map((s, i) => t(57 + i * 65, 136, s, 25)).join(''),
  build: card(84, 78, -6, '#ffc27d', t(0, 13, '大')) + card(156, 78, 0, '#ffc27d', t(0, 13, '学')) + card(228, 78, 6, '#ffc27d', t(0, 13, '生')),
  speak: '<rect x="126" y="20" width="48" height="76" rx="24" fill="#c92b3a" stroke="#3a1f14" stroke-width="4"/><path d="M106 72a44 44 0 0 0 88 0M150 116v18M126 134h48" fill="none" stroke="#3a1f14" stroke-width="7" stroke-linecap="round"/><path d="M80 50q-12 22 0 44M220 50q12 22 0 44" fill="none" stroke="#3a1f14" stroke-width="6" stroke-linecap="round"/>',
});
const GAMES = () => tr([
  ['drop', 'ซาลาเปาร่วง', 'แตะลูกที่ตรงกับคำแปลก่อนตกถึงโต๊ะ ยิ่งเล่นยิ่งเร็ว', 'ฝึกอ่านให้ไว'],
  ['match', 'จับคู่การ์ด', 'เปิดการ์ดหาคู่ตัวจีนกับความหมาย ใช้ครั้งเปิดให้น้อยที่สุด', 'ฝึกความจำ'],
  ['listen', 'หูไว', 'ฟังเสียงแล้วเลือกคำที่ได้ยิน 10 ข้อ', 'ฝึกฟัง'],
  ['tone', 'นักล่าวรรณยุกต์', 'ฟังแล้วเลือกเส้นเสียงของแต่ละพยางค์ 10 ข้อ', 'ฝึกแยกเสียง 1–4 และเสียงเบา'],
  ['build', 'ต่อคำ', 'เรียงตัวอักษรให้เป็นคำตามความหมายและพินอิน', 'ฝึกจำรูปอักษร'],
  ['speak', 'พูดตามเปาจื่อ', 'ฟังต้นแบบ พูดตาม แล้วดูว่าระบบได้ยินเป็นคำอะไร', 'ฝึกออกเสียง'],
], [
  ['drop', 'Bun drop', 'Tap the bun that matches the meaning before it hits the table. It keeps getting faster.', 'Read faster'],
  ['match', 'Card match', 'Flip cards to pair each Chinese word with its meaning in as few turns as you can.', 'Train your memory'],
  ['listen', 'Sharp ears', 'Listen and pick the word you hear. 10 questions.', 'Practise listening'],
  ['tone', 'Tone hunter', 'Listen and pick the tone of each syllable. 10 questions.', 'Tell tones 1–4 and the neutral tone apart'],
  ['build', 'Word builder', 'Put the characters in order to match the meaning and pinyin.', 'Remember characters'],
  ['speak', 'Repeat after Baozi', 'Listen, repeat, and see which word the browser heard.', 'Practise speaking'],
]);
let scope = 'auto';
const pool = () => {
  const lv = L.levelIdx(WORDS, S.lv), known = lv.filter(i => S.prog[i]);
  const use = scope === 'auto' ? (known.length >= 12 ? 'known' : 'start') : scope;
  if (use === 'known' && known.length >= 12) return known;
  return use === 'start' || use === 'known' ? [0, 1, 2].flatMap(k => L.unit(WORDS, S.lv, k)) : lv;
};
const games = () => {
  const known = L.levelIdx(WORDS, S.lv).filter(i => S.prog[i]).length, cur = scope === 'all' ? 'all' : 'mine', pics = PIC();
  view.innerHTML = `<section class="wrap">${tr('<h1>ห้องเกม</h1>', '<h1>Games</h1>')}
  <div class="row" style="margin-top:18px"><span class="seg" role="group" aria-label="${tr('ระดับ', 'Level')}">${[1, 2, 3, 4, 5, 6].map(l => `<button data-act="lv" data-l="${l}" aria-pressed="${l === S.lv}">HSK${l}</button>`).join('')}</span>
  <span class="seg" role="group" aria-label="${tr('ชุดคำ', 'Word set')}"><button data-act="scope" data-s="auto" aria-pressed="${cur === 'mine'}">${known >= 12 ? tr(`คำที่เรียนแล้ว (${num(known)})`, `Learned words (${num(known)})`) : tr('คำจากด่าน 1–3', 'Words from units 1–3')}</button><button data-act="scope" data-s="all" aria-pressed="${cur === 'all'}">${tr('ทั้งระดับ</button>', 'Whole level</button>')}</span></div>
  <div class="games" id="games">${GAMES().map(([id, a, b, c]) => { const best = S.best[id + S.lv];
    return `<button class="game" data-act="g-${id}"><svg class="pic" viewBox="0 0 300 150" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${pics[id]}</svg><b>${a}</b><p>${b}</p><small>${c}${best ? tr(` · สถิติ HSK${S.lv}: ${num(best)}${id === 'drop' ? ' คะแนน' : id === 'match' ? ' ดาว' : ' ข้อ'}`, ` · HSK${S.lv} best: ${id === 'drop' ? cnt(best, 'point') : id === 'match' ? cnt(best, 'star') : num(best) + ' correct'}`) : ''}</small></button>`; }).join('')}</div></section>`;
};

/* ---------- รอบเล่นแบบถาม-ตอบ ---------- */
let run = null;       // รอบที่กำลังเล่น
let stopGame = null;  // ตัวหยุดของเกมเวลา
const quit = () => { stopGame?.(); stopGame = null; run = null; Sound.stop(); document.body.classList.remove('playing'); };
const open = () => { document.body.classList.add('playing'); closeTour(); scrollTo(0, 0); };
const head = (p, right = '') => `<div class="phead"><button class="x" data-act="leave" aria-label="${tr('ออกจากรอบนี้', 'Leave this round')}">✕</button><div class="bar" role="progressbar" aria-label="${tr('ความคืบหน้า', 'Progress')}" aria-valuenow="${Math.round(p)}"><i style="width:${p}%"></i></div>${right}</div>`;

const makeQ = (i, type, from) => {
  const w = WORDS[i];
  if (type === 'listen' && RISK[i]) type = 'h2t';
  if (type === 'tone' && (RISK[i] || L.thirdPair(w) || w[HAN].length > 3)) type = 't2h';
  if (type === 'build' && w[HAN].length < 2) type = 't2h';
  const q = { i, type };
  if (['listen', 'h2t', 't2h'].includes(type)) q.opts = L.shuffle([i, ...decoys(i, from.length > 40 ? from : L.levelIdx(WORDS, w[LV]))]);
  if (type === 'tone') q.pick = L.syl(w).map(s => s === 'r' ? 5 : 0);
  if (type === 'build') {
    const own = [...w[HAN]], extra = new Set();
    while (extra.size < Math.max(2, 6 - own.length)) { const c = pick([...WORDS[pick(from)][HAN]]); if (!own.includes(c)) extra.add(c); }
    q.tiles = L.shuffle([...own, ...extra]); q.put = [];
  }
  return q;
};
const start = o => { quit(); run = { pos: 0, right: 0, total: 0, miss: [], ...o }; run.total = run.steps.filter(s => s.type).length; run.steps.forEach(s => Sound.load(s.i ?? s.card)); open(); step(); };

const startUnit = k => {
  const ids = L.unit(WORDS, S.lv, k), a = ids.slice(0, 5), b = ids.slice(5), lvl = L.levelIdx(WORDS, S.lv);
  const qs = (x, types) => L.shuffle(x).map((i, j) => makeQ(i, types[j % types.length], lvl));
  start({ kind: 'unit', k, lv: S.lv, title: tr(`HSK${S.lv} ด่าน ${k + 1}`, `HSK${S.lv} unit ${k + 1}`), steps: [...a.map(i => ({ card: i })), ...qs(a, ['h2t', 'listen']), ...b.map(i => ({ card: i })), ...qs(b, ['h2t', 'listen']), ...qs(ids, ['t2h', 'tone', 'build', 'listen'])], again: () => startUnit(k) });
};
const startReview = () => { const d = dueNow().slice(0, 20); if (!d.length) return go('home'); start({ kind: 'review', title: tr('ทบทวน', 'Review'), steps: d.map((i, j) => makeQ(i, ['h2t', 'listen', 't2h', 'build', 'tone'][j % 5], L.levelIdx(WORDS, WORDS[i][LV]))), again: startReview }); };
const startQuiz = (id) => {
  const p = pool();
  let c = p.filter(i => id === 'listen' ? !RISK[i] : id === 'tone' ? !RISK[i] && !L.thirdPair(WORDS[i]) && WORDS[i][HAN].length <= 2 : WORDS[i][HAN].length >= 2);
  start({ kind: id, title: GAMES().find(g => g[0] === id)[1], steps: L.shuffle(c).slice(0, 10).map(i => makeQ(i, id, p)), again: () => startQuiz(id) });
};

const step = () => {
  const r = run, s = r.steps[r.pos];
  if (!s) return finish();
  const bar = head(r.pos / r.steps.length * 100, `<span class="soft">${esc(r.title)}</span>`);
  if (s.card !== undefined) {
    const w = WORDS[s.card];
    view.innerHTML = `<div class="play">${bar}<p class="ask">${tr('คำใหม่ ฟังแล้วพูดตาม', 'New word. Listen and repeat.')}</p><div class="fc">${big(w)}${contour(w)}<p class="th">${esc(M(s.card))}</p><p class="soft">${posName(w[POS])} · ${tr(`หน้า ${w[PAGE]} ในหนังสือ`, `page ${w[PAGE]} in the book`)}</p><div class="center">${spk(s.card)}${slowBtn(s.card)}</div>${RISK[s.card] ? `<p class="tag">${riskNote(s.card)}</p>` : ''}</div><div class="center" style="margin-top:22px">${r.pos ? `<button data-act="back">${tr('ย้อนกลับ', 'Back')}</button>` : ''}<button class="main" id="next" data-act="next">${tr('จำแล้ว ไปต่อ', 'Got it, next')}</button></div></div>`;
    if (S.set.auto) say(s.card);
  } else ask(s, bar);
  $('#next')?.focus({ preventScroll: true });
};
const hintBtn = (label = tr('ดูพินอิน', 'Show pinyin')) => `<button data-act="hint" id="hint">${label}</button>`;
const ask = (q, bar) => {
  const w = WORDS[q.i];
  const opts = f => `<div class="opts">${q.opts.map((j, n) => `<button data-act="ans" data-j="${j}" aria-keyshortcuts="${n + 1}">${f(j)}</button>`).join('')}</div>`;
  const body = {
    h2t: () => `<p class="ask">${tr('คำนี้แปลว่าอะไร', 'What does this word mean?')}</p>${big(w)}<div class="center">${spk(q.i)}${hintBtn()}</div>${opts(j => esc(M(j)))}`,
    t2h: () => `<p class="ask">${tr('ข้อไหนคือคำนี้', 'Which one is this word?')}</p><p class="th">${esc(M(q.i))}</p>${opts(j => zh(WORDS[j][HAN]))}`,
    listen: () => `<p class="ask">${tr('ได้ยินคำไหน', 'Which word do you hear?')}</p><div class="center">${spk(q.i, 'xl')}</div><div class="center">${slowBtn(q.i)}${hintBtn(tr('ไม่ได้ยิน? ดูพินอิน', 'No sound? Show pinyin'))}</div>${opts(j => zh(WORDS[j][HAN]))}`,
    tone: () => `<p class="ask">${tr('แต่ละพยางค์ใช้เสียงอะไร', 'Which tone is each syllable?')}</p>${big(w)}<div class="center">${spk(q.i)}${slowBtn(q.i)}</div><div class="tones">${L.syl(w).map((s, k) => s === 'r' ? '' : `<div class="syl"><b lang="zh-Latn">${esc(L.plain(s))}</b><div class="pick">${[1, 2, 3, 4, 5].map(n => `<button data-act="tone" data-k="${k}" data-n="${n}" aria-pressed="false" aria-label="${TONES(n)}">${curve(n)}${n < 5 ? tr('เสียง ', 'Tone ') + n : tr('เบา', 'Neutral')}</button>`).join('')}</div></div>`).join('')}</div><div class="center" style="margin-top:22px"><button class="main" id="check" data-act="check" disabled>${tr('ตรวจคำตอบ', 'Check answer')}</button></div>`,
    build: () => `<p class="ask">${tr('ต่อตัวอักษรให้เป็นคำนี้', 'Build this word')}</p><p class="th">${esc(M(q.i))}</p><div class="center"><span class="pin" lang="zh-Latn">${esc(w[PIN])}</span>${spk(q.i, 'sm')}</div><div id="bd">${tiles(q)}</div>`,
  }[q.type]();
  view.innerHTML = `<div class="play">${bar}${body}</div>`;
  if (q.type === 'listen' || (q.type === 'tone')) say(q.i);
};
const tiles = q => `<div class="slots">${[...WORDS[q.i][HAN]].map((_, k) => q.put[k] === undefined ? `<button disabled aria-label="${tr('ช่องว่าง', 'Empty slot')}"></button>` : `<button class="in" lang="zh-CN" data-act="unput" data-k="${k}" aria-label="${tr(`เอา ${q.tiles[q.put[k]]} ออก`, `Remove ${q.tiles[q.put[k]]}`)}">${q.tiles[q.put[k]]}</button>`).join('')}</div><div class="tiles">${q.tiles.map((c, n) => `<button lang="zh-CN" data-act="put" data-n="${n}" ${q.put.includes(n) ? 'disabled' : ''}>${c}</button>`).join('')}</div>`;

const PRAISE = () => tr(['ถูกต้อง! 太棒了', 'เยี่ยมเลย! 真棒', 'ใช่แล้ว! 很好', 'เก่งมาก! 加油'], ['Correct! 太棒了', 'Great! 真棒', 'That is right! 很好', 'Well done! 加油']);
const settle = ok => {
  const r = run, q = r.steps[r.pos], w = WORDS[q.i];
  if (q.done) return; q.done = true;
  record(q.i, ok); if (S.set.sfx) ok ? Sound.good() : Sound.bad();
  if (!q.retry) { if (ok) r.right++; else r.miss.push(q.i); }
  if (!ok) { const n = makeQ(q.i, q.type, L.levelIdx(WORDS, w[LV])); n.retry = true; r.steps.splice(Math.min(r.steps.length, r.pos + 4), 0, n); }
  if (S.set.auto) setTimeout(() => run === r && say(q.i), 380);
  view.insertAdjacentHTML('beforeend', `<div class="sheet ${ok ? '' : 'no'}">${chibi(ok ? pick(['happy', 'star', 'wink']) : 'worry', ok ? 'cheer' : 'down')}<div><h3>${ok ? pick(PRAISE()) : tr('ยังไม่ใช่ เดี๋ยวข้อนี้กลับมาใหม่', 'Not quite. This one will come back.')}</h3><p>${zh(w[HAN])} <b lang="zh-Latn">${esc(w[PIN])}</b> ${esc(M(q.i))}</p>${q.type === 'tone' ? contour(w) : ''}</div><button class="main" id="next" data-act="next">${tr('ไปต่อ', 'Next')}</button></div>`);
  $('#live').textContent = (ok ? tr('ถูก ', 'Correct. ') : tr('ผิด ', 'Wrong. ')) + w[HAN] + ' ' + M(q.i);
  $('#next').focus({ preventScroll: true });
};
const finish = () => {
  const r = run, pct = r.total ? r.right / r.total : 1, stars = pct >= .9 ? 3 : pct >= .7 ? 2 : 1;
  if (r.kind === 'unit') { const k = r.lv + '-' + r.k; S.units[k] = Math.max(S.units[k] || 0, stars); }
  else if (r.kind !== 'review') S.best[r.kind + S.lv] = Math.max(S.best[r.kind + S.lv] || 0, r.right);
  keep(); if (S.set.sfx) Sound.win();
  ending({ title: r.kind === 'unit' ? tr(`ผ่าน ${r.title} แล้ว`, `${r.title} complete`) : tr(`จบรอบ${r.title}`, `${r.title} finished`), stars, line: tr(`ตอบถูกตั้งแต่ครั้งแรก ${r.right} จาก ${r.total} ข้อ`, `${r.right} of ${r.total} right on the first try`), miss: r.miss, again: r.again, next: r.kind === 'unit' && r.k + 1 < L.unitCount(WORDS, r.lv) ? r.k + 1 : -1 });
};
let again = null;
const ending = ({ title, stars, line, miss, again: a, next = -1 }) => {
  quit(); again = a; const m = [...new Set(miss)];
  view.innerHTML = `<div class="play end">${chibi(stars > 1 ? 'happy' : 'wink', stars > 1 ? 'cheer' : 'point')}<h1>${title}</h1><p class="stars" aria-label="${tr(`${stars} ดาว">`, `${stars} of 3 stars">`)}${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</p><p>${line}</p><div class="center">${next >= 0 ? `<button class="main" data-act="unit" data-k="${next}">${tr(`ไปด่าน ${next + 1}`, `Go to unit ${next + 1}`)}</button>` : ''}<button class="${next >= 0 ? '' : 'main'}" data-act="again">${tr('เล่นอีกครั้ง', 'Play again')}</button><button data-act="home">${tr('กลับหน้าแรก', 'Home')}</button></div>${m.length ? `<h2>${tr('คำที่ควรดูอีกรอบ', 'Words to look at again')}</h2><ul class="list">${m.map(li).join('')}</ul>` : ''}</div>`;
  scrollTo(0, 0);
};
const li = i => { const w = WORDS[i], b = box(i); return `<li>${spk(i, 'sm')}<button class="item" data-act="word" data-i="${i}">${zh(w[HAN])}<span><b lang="zh-Latn">${esc(w[PIN])}</b> ${esc(M(i))}<br><small>HSK${w[LV]} · ${posName(w[POS])} · ${tr('หน้า', 'p.')} ${w[PAGE]}</small></span><span class="dots" title="${tr(`ระดับความจำ ${b} จาก 6`, `Memory level ${b} of 6`)}">${S.prog[i] ? '●'.repeat(b) + '○'.repeat(6 - b) : ''}</span></button></li>`; };

/* ---------- ซาลาเปาร่วง ---------- */
const startDrop = () => {
  quit(); open();
  const p = pool(); let score = 0, hearts = 3, round = 0, cur = null, raf, last = 0, miss = [], over = false;
  view.innerHTML = `<div class="play"><div class="hud"><button class="x" data-act="leave" aria-label="${tr('ออกจากเกม', 'Leave the game')}">✕</button><span id="sc">${tr('0 คะแนน</span>', '0 points</span>')}<span class="hearts" id="hp" aria-label="${tr('หัวใจ 3 ดวง', '3 hearts left')}">♥♥♥</span></div><p class="ask" id="pr" aria-live="polite"></p><div class="sky" id="sky"><div class="table"></div></div></div>`;
  const sky = $('#sky');
  const spawn = () => {
    round++; const i = pick(p.filter(x => x !== cur?.i)), ids = L.shuffle([i, ...decoys(i, p.length > 40 ? p : L.levelIdx(WORDS, S.lv))]);
    cur = { i, t: 0, dur: Math.max(4.2, 10 - round * .28) };
    $('#pr').textContent = M(i);
    sky.querySelectorAll('.fall').forEach(e => e.remove());
    ids.forEach((j, n) => sky.insertAdjacentHTML('beforeend', `<button class="fall l${Math.min(4, WORDS[j][HAN].length)}" data-act="hit" data-j="${j}" data-n="${n}" data-o="${(n * 37 % 4) * 26}">${bun(['#fffaf0', '#ffe9f0', '#fff1c9', '#e8f7ee'][n])}${`<span lang="zh-CN">${esc(WORDS[j][HAN])}</span>`}</button>`));
    draw();
  };
  const draw = () => { const H = sky.clientHeight - 34, W = sky.clientWidth, f = calm.matches ? .45 : cur.t / cur.dur; sky.querySelectorAll('.fall').forEach(e => { e.style.transform = `translate(${W / 4 * e.dataset.n}px,${-110 - +e.dataset.o + f * (H + +e.dataset.o + 10)}px)`; }); };
  const lose = () => { hearts--; miss.push(cur.i); record(cur.i, false); if (S.set.sfx) Sound.bad(); $('#hp').textContent = '♥'.repeat(hearts) + '♡'.repeat(3 - hearts); $('#hp').setAttribute('aria-label', tr(`หัวใจ ${hearts} ดวง`, `${cnt(hearts, 'heart')} left`)); reveal(false); };
  const reveal = ok => {
    cur.hold = ok ? .75 : 2; const w = WORDS[cur.i];
    sky.querySelectorAll('.fall').forEach(e => { if (+e.dataset.j !== cur.i) e.classList.add('bad'); });
    if (!ok) { $('#pr').innerHTML = `${zh(w[HAN])} ${esc(w[PIN])} = ${esc(M(cur.i))}`; }
    if (S.set.auto) say(cur.i);
  };
  const tick = now => {
    if (over) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (cur.hold > 0) { cur.hold -= dt; if (cur.hold <= 0) hearts > 0 ? spawn() : end(); }
    else { cur.t += dt; if (cur.t >= cur.dur) lose(); else if (!calm.matches) draw(); }
    if (!over) raf = requestAnimationFrame(tick);
  };
  const end = () => { over = true; S.best['drop' + S.lv] = Math.max(S.best['drop' + S.lv] || 0, score); keep(); if (S.set.sfx) Sound.win(); ending({ title: tr(`${num(score)} คะแนน`, cnt(score, 'point')), stars: score >= 200 ? 3 : score >= 100 ? 2 : 1, line: tr(`รับซาลาเปาได้ ${round - miss.length} ลูก สถิติ HSK${S.lv} คือ ${num(S.best['drop' + S.lv])} คะแนน`, `You caught ${cnt(round - miss.length, 'bun')}. Your HSK${S.lv} best is ${cnt(S.best['drop' + S.lv], 'point')}.`), miss, again: startDrop }); };
  hitDrop = j => { if (!cur || cur.hold > 0 || over) return; if (j === cur.i) { score += 10 + Math.round((1 - cur.t / cur.dur) * 5); record(j, true); if (S.set.sfx) Sound.good(); $('#sc').textContent = tr(num(score) + ' คะแนน', cnt(score, 'point')); reveal(true); } else lose(); };
  stopGame = () => { over = true; cancelAnimationFrame(raf); };
  spawn(); raf = requestAnimationFrame(tick);
};
let hitDrop = () => {};

/* ---------- จับคู่ ---------- */
let mem = null;
const startMatch = () => {
  quit(); open(); const p = L.shuffle(pool()), ids = [];
  for (const i of p) { if (ids.length === 6) break; if (ids.every(j => WORDS[j][HAN] !== WORDS[i][HAN] && !L.same(WORDS, j, i, LANG === 'en' ? EN : null))) ids.push(i); }
  mem = { cards: L.shuffle(ids.flatMap(i => [{ i, z: 1 }, { i, z: 0 }])), up: [], hit: new Set(), tries: 0, bad: {}, n: ids.length };
  stopGame = () => { mem = null; }; drawMem();
};
const drawMem = () => {
  view.innerHTML = `<div class="play">${head(mem.hit.size / mem.n * 100, `<span class="soft">${tr(`เปิดไป ${mem.tries} คู่`, `${cnt(mem.tries, 'turn')}`)}</span>`)}<p class="ask">${tr('หาคู่ตัวจีนกับความหมาย', 'Match the Chinese with its meaning')}</p><div class="mem">${mem.cards.map((c, n) => { const face = mem.up.includes(n) || mem.hit.has(c.i), w = WORDS[c.i];
    return `<button data-act="flip" data-n="${n}" class="${face ? 'face' : ''} ${mem.hit.has(c.i) ? 'hit' : ''}" aria-label="${face ? esc(c.z ? w[HAN] : M(c.i)) : tr('การ์ดใบที่ ', 'Card ') + (n + 1)}">${face ? (c.z ? zh(w[HAN]) : esc(M(c.i))) : bun('#fffaf0', FACE)}</button>`; }).join('')}</div></div>`;
};
const flip = n => {
  const m = mem; if (!m || m.lock || m.up.includes(n) || m.hit.has(m.cards[n].i)) return;
  m.up.push(n); if (m.cards[n].z) say(m.cards[n].i); drawMem(); $(`[data-n="${n}"]`)?.focus({ preventScroll: true });
  if (m.up.length < 2) return;
  m.tries++; const [a, b] = m.up.map(x => m.cards[x]);
  if (a.i === b.i) { m.hit.add(a.i); m.up = []; record(a.i, !(m.bad[a.i] > 2)); if (S.set.sfx) Sound.good(); setTimeout(() => { if (mem !== m) return; if (m.hit.size === m.n) { const stars = m.tries <= 10 ? 3 : m.tries <= 15 ? 2 : 1; S.best['match' + S.lv] = Math.max(S.best['match' + S.lv] || 0, stars); keep(); if (S.set.sfx) Sound.win(); ending({ title: tr('จับคู่ครบแล้ว', 'All pairs found'), stars, line: tr(`ใช้ไป ${m.tries} ครั้ง สำหรับ ${m.n} คู่`, `${cnt(m.tries, 'turn')} for ${m.n} pairs`), miss: Object.keys(m.bad).filter(k => m.bad[k] > 2).map(Number), again: startMatch }); } else drawMem(); }, 500); }
  else { m.lock = true; m.bad[a.i] = (m.bad[a.i] || 0) + 1; m.bad[b.i] = (m.bad[b.i] || 0) + 1; setTimeout(() => { if (mem !== m) return; m.lock = false; m.up = []; drawMem(); }, 1000); }
};

/* ---------- ฝึกพูด ---------- */
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let micOff = !Rec, sp = null, rec = null;
const startSpeak = () => {
  quit(); open(); const c = L.shuffle(pool().filter(i => !WORDS[i][PIN].includes('/'))).slice(0, 8);
  sp = { ids: c, k: 0, good: 0, miss: [], res: null }; stopGame = () => { sp = null; try { rec?.abort(); } catch { /* */ } }; drawSpeak(true);
};
const drawSpeak = first => {
  const i = sp.ids[sp.k], w = WORDS[i], r = sp.res;
  const out = !r ? '' : r.busy ? `<p class="note">${tr('กำลังฟัง… พูดได้เลย', 'Listening… speak now')}</p>` : r.err ? `<p class="note">${r.err}</p>`
    : `<p class="note">${tr('ระบบได้ยินว่า ', 'The browser heard ')}${zh(r.said)}<br><b>${[tr('ยังไม่ตรง ลองฟังช้าแล้วพูดอีกครั้ง', 'Not a match yet. Listen slowly and try again.'), tr('พยางค์ตรงแล้ว แต่ระบบได้ยินเป็นคำพ้องเสียง ลองเน้นวรรณยุกต์อีกนิด', 'Right syllables, but it was heard as a similar-sounding word. Focus on the tones.'), tr('ตรงเป๊ะ!', 'Perfect match!')][r.score]}</b></p>`;
  view.innerHTML = `<div class="play">${head(sp.k / sp.ids.length * 100, `<span class="soft">${tr('พูดตามเปาจื่อ', 'Repeat after Baozi')}</span>`)}<div class="fc">${big(w)}${contour(w)}<p>${esc(M(i))}</p><div class="center">${spk(i)}${slowBtn(i)}</div></div>${out}
  <div class="center" style="margin-top:22px">${micOff ? `<p style="flex-basis:100%;text-align:center">${Rec ? tr('หน้านี้ใช้ไมโครโฟนไม่ได้', 'This page cannot use the microphone.') : tr('เบราว์เซอร์นี้ตรวจเสียงพูดไม่ได้', 'This browser cannot check speech.')} ${tr('พูดตามแล้วประเมินตัวเองได้เลย', 'Repeat the word and rate yourself.')}</p><button data-act="self" data-ok="0">${tr('ยังไม่คล่อง', 'Not yet')}</button><button class="main" data-act="self" data-ok="1">${tr('พูดได้แล้ว', 'I can say it')}</button>`
    : `<button class="main" id="mic" data-act="mic" ${r?.busy ? 'disabled' : ''}>${r && !r.busy ? tr('พูดอีกครั้ง', 'Try again') : tr('กดแล้วพูด', 'Tap and speak')}</button><button data-act="spnext">${r?.score ? tr('คำต่อไป', 'Next word') : tr('ข้ามคำนี้', 'Skip this word')}</button>`}</div>
  ${micOff ? '' : `<p class="soft" style="text-align:center;margin-top:14px;font-size:14px">${tr('การตรวจใช้ระบบของเบราว์เซอร์ ซึ่งบางตัวส่งเสียงไปประมวลผลที่เซิร์ฟเวอร์ผู้ผลิต และตรวจว่าเป็นคำอะไร ไม่ได้ให้คะแนนวรรณยุกต์', 'Your browser does the checking, and some browsers send the audio to their maker’s servers. It tells you which word was heard and does not score tones.')}</p>`}</div>`;
  if (first && S.set.auto) say(i);
};
const mic = () => {
  const me = sp, i = me.ids[me.k]; Sound.stop();
  try {
    rec = new Rec(); rec.lang = 'zh-CN'; rec.maxAlternatives = 5; rec.interimResults = false; let got = false;
    rec.onresult = e => { got = true; const alt = [...e.results[0]].map(a => a.transcript), sc = alt.map(a => L.heard(WORDS[i], a, READ)), best = Math.max(...sc); if (sp !== me || me.ids[me.k] !== i) return; me.res = { said: alt[sc.indexOf(best)] || alt[0], score: best }; if (best && S.set.sfx) Sound.good(); drawSpeak(); };
    rec.onerror = e => { got = true; if (sp !== me) return; if (/not-allowed|service|audio-capture/.test(e.error)) { micOff = true; me.res = null; } else me.res = { err: e.error === 'no-speech' ? tr('ไม่ได้ยินเสียง ลองพูดใกล้ไมค์อีกนิด', 'No sound heard. Move closer to the microphone.') : tr('ตรวจเสียงไม่สำเร็จ ลองอีกครั้ง', 'The check did not work. Please try again.') }; drawSpeak(); };
    rec.onend = () => { if (!got && sp === me) { me.res = { err: tr('ไม่ได้ยินเสียง ลองพูดอีกครั้ง', 'No sound heard. Please try again.') }; drawSpeak(); } };
    rec.start(); me.res = { busy: 1 }; drawSpeak();
  } catch { micOff = true; me.res = null; drawSpeak(); }
};
const spNext = ok => {
  const i = sp.ids[sp.k]; if (ok !== null) { record(i, ok); ok ? sp.good++ : sp.miss.push(i); } else sp.miss.push(i);
  sp.k++; sp.res = null; if (sp.k < sp.ids.length) return drawSpeak(true);
  const { good, ids, miss } = sp; S.best['speak' + S.lv] = Math.max(S.best['speak' + S.lv] || 0, good); keep();
  ending({ title: tr('ฝึกพูดครบแล้ว', 'Speaking practice done'), stars: good >= ids.length * .9 ? 3 : good >= ids.length * .6 ? 2 : 1, line: tr(`พูดผ่าน ${good} จาก ${ids.length} คำ`, `${good} of ${ids.length} words passed`), miss, again: startSpeak });
};

/* ---------- คลังศัพท์ ---------- */
const F = { q: '', lv: '1', tag: '', st: '', n: 40 };
const found = () => {
  const q = F.q.trim(), eng = LANG === 'en' && /[a-z]/i.test(q) ? ' ' + q.toLowerCase().replace(/[^a-z']+/g, ' ').trim() : '', lat = /[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ]/.test(q) ? L.squash(q) : '', has = /[^\s]/.test(q);
  return WORDS.reduce((a, w, i) => {
    if ((F.lv && w[LV] !== +F.lv) || (F.tag && w[TAG][0] !== F.tag)) return a;
    const p = S.prog[i]; if (F.st === 'new' ? p : F.st === 'on' ? !p || p[0] >= L.MASTER : F.st === 'ok' ? !p || p[0] < L.MASTER : false) return a;
    if (has) { const k = KEYS[i]; if (!(k[0].includes(q) || k[2].includes(q) || (lat && k[1].includes(lat)) || (eng && k[3].includes(eng)))) return a; }
    a.push(i); return a;
  }, []);
};
const words = () => {
  const o = (v, cur, l) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`;
  view.innerHTML = `<section class="wrap"><h1>${tr('คลังศัพท์ 5,400 คำ', 'Word list: 5,400 words')}</h1><div class="filters"><label><span class="sr">${tr('ค้นหา</span>', 'Search</span>')}<input id="fq" type="search" placeholder="${tr('ค้นด้วยตัวจีน พินอิน หรือคำไทย', 'Search Chinese, pinyin or English')}" value="${esc(F.q)}" autocomplete="off"></label>
  <label><span class="sr">${tr('ระดับ', 'Level')}</span><select id="flv">${o('', F.lv, tr('ทุกระดับ', 'All levels'))}${[1, 2, 3, 4, 5, 6].map(l => o(String(l), F.lv, 'HSK' + l)).join('')}</select></label>
  <label><span class="sr">${tr('ที่มาของคำ', 'Word origin')}</span><select id="ftag">${o('', F.tag, tr('ทุกที่มา', 'All origins'))}${o('n', F.tag, tr('คำใหม่ 3.0', 'New in 3.0'))}${o('=', F.tag, tr('ระดับเดิม', 'Same level'))}${o('u', F.tag, tr('ขยับขึ้น', 'Moved up'))}${o('d', F.tag, tr('ย้ายลง', 'Moved down'))}</select></label>
  <label><span class="sr">${tr('สถานะการเรียน', 'Learning status')}</span><select id="fst">${o('', F.st, tr('ทุกสถานะ', 'Any status'))}${o('new', F.st, tr('ยังไม่เรียน', 'Not started'))}${o('on', F.st, tr('กำลังจำ', 'Learning'))}${o('ok', F.st, tr('จำแม่น', 'Mastered'))}</select></label></div><div id="res"></div></section>`;
  results();
};
const results = () => { const a = found(); $('#res').innerHTML = a.length ? `<p class="soft" style="margin-top:16px">${tr(`พบ ${num(a.length)} คำ เรียงตามหนังสือ แตะที่คำเพื่อดูคำในตระกูลเดียวกัน`, `${cnt(a.length, 'word')} found, in book order. Tap a word to see related words.`)}</p><ul class="list">${a.slice(0, F.n).map(li).join('')}</ul>${a.length > F.n ? `<div class="center"><button class="main" data-act="more">${tr('แสดงเพิ่ม', 'Show more')}</button></div>` : ''}` : `<div class="end" style="padding-top:28px">${chibi('worry', 'down')}<p>${tr('ไม่พบคำนี้ ลองพิมพ์พินอินแบบไม่มีวรรณยุกต์ เช่น nihao หรือเปลี่ยนเป็นทุกระดับ', 'No words found. Try pinyin without tones, such as nihao, or switch to all levels.')}</p></div>`; };
const wordDlg = i => {
  const w = WORDS[i], p = S.prog[i], d = $('#word');
  const fam = [...new Set(w[HAN])].map(c => { const a = WORDS.reduce((x, v, j) => (j !== i && v[HAN].includes(c) && v[HAN] !== w[HAN] && x.push(j), x), []); return a.length ? `<h3 style="margin-top:18px">${zh(c)} ${tr(`อยู่ในอีก ${num(a.length)} คำ`, `is in ${cnt(a.length, 'other word')}`)}</h3><div class="fam">${a.slice(0, 8).map(j => `<button data-act="word" data-i="${j}">${zh(WORDS[j][HAN])}<small>${esc(M(j))}</small></button>`).join('')}</div>` : ''; }).join('');
  d.innerHTML = `<div class="row" style="justify-content:space-between"><span class="tag">HSK${w[LV]} · ${tagName(w[TAG])}</span><button class="x" data-act="close" aria-label="${tr('ปิด', 'Close')}">✕</button></div>${big(w)}<div class="center">${contour(w)}</div><p class="th">${esc(M(i))}</p><p class="soft" style="text-align:center">${posName(w[POS])}</p><div class="center">${spk(i)}${slowBtn(i)}</div><p class="soft" style="text-align:center;margin-top:10px">${{ w: tr('เสียงคนอ่านจริง', 'Human voice'), s: w[HAN].length > 1 ? tr('เสียงคนอ่านทีละพยางค์', 'Human voice, syllable by syllable') : tr('เสียงคนอ่านจริง', 'Human voice'), t: tr('เสียงสังเคราะห์', 'Synthetic voice') }[CLIPS.src[i]]} · <a href="https://translate.google.com/?sl=zh-CN&tl=${LANG}&op=translate&text=${encodeURIComponent(w[HAN])}" target="_blank" rel="noopener">${tr('ฟังเทียบใน Google แปลภาษา', 'Compare in Google Translate')}</a></p>${RISK[i] ? `<p class="note">${riskNote(i)}</p>` : ''}${L.thirdPair(w) ? `<p class="note">${tr('เสียง 3 ติดกันสองพยางค์ เวลาพูดจริงพยางค์หน้าจะเปลี่ยนเป็นเสียง 2 แต่พินอินยังเขียนเสียง 3', 'When two tone 3 syllables meet, the first is spoken as tone 2, although the pinyin still shows tone 3.')}</p>` : ''}<p class="soft" style="margin-top:12px">${tr('ที่มา: หนังสือหน้า', 'Source: book page')} ${w[PAGE]}${p ? tr(` · เจอ ${p[2]} ครั้ง ถูก ${p[3]} ครั้ง`, ` · seen ${cnt(p[2], 'time')}, ${p[3]} correct`) : tr(' · ยังไม่ได้เรียน', ' · not studied yet')}</p>${fam}`;
  if (!d.open) d.showModal(); d.scrollTop = 0; say(i);
};

/* ---------- ความก้าวหน้า ---------- */
let sure = false;
const progress = () => {
  const all = learned(), m = all.filter(i => box(i) >= L.MASTER).length, st = L.streak(S.days, today()), due = dueNow().length;
  const ds = Array.from({ length: 14 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - 13 + k); return [d.getDate(), S.days[L.day(d)] || 0]; }), mx = Math.max(S.set.goal, ...ds.map(d => d[1]));
  const vs = Sound.voices();
  view.innerHTML = `<section class="wrap">${tr('<h1>ความก้าวหน้า</h1>', '<h1>Your progress</h1>')}<div class="stats"><div><b>${num(all.length)}</b>${tr('คำที่เคยเรียน', 'words studied')}</div><div><b>${num(m)}</b>${tr('คำที่จำแม่น', 'words mastered')}</div><div><b>${num(st)}</b>${tr('วันต่อเนื่อง', 'day streak')}</div><div><b>${num(due)}</b>${tr('คำรอทบทวน', 'words to review')}</div></div>
  ${due ? `<div class="row" style="margin-top:18px"><button class="main" data-act="review">${tr(`ทบทวน ${Math.min(20, due)} คำตอนนี้`, `Review ${cnt(Math.min(20, due), 'word')} now`)}</button></div>` : ''}
  <div class="two"><div><h2>${tr('แต่ละระดับ', 'By level')}</h2><div class="lvbars">${[1, 2, 3, 4, 5, 6].map(l => { const a = L.levelIdx(WORDS, l), s = a.filter(i => S.prog[i]).length, k = a.filter(i => box(i) >= L.MASTER).length; return `<div><b>HSK${l}</b><span class="bar"><i class="s" style="width:${s / a.length * 100}%"></i><i style="width:${k / a.length * 100}%"></i></span><small>${tr(`เรียน ${num(s)} แม่น ${num(k)} / ${num(a.length)}`, `${num(s)} of ${num(a.length)}, ${num(k)} mastered`)}</small></div>`; }).join('')}</div>
  <h2 style="margin-top:34px">${tr('ข้อที่ตอบถูก 14 วัน', 'Correct answers, last 14 days')}</h2><div class="days">${ds.map(([d, v]) => `<div>${v || ''}<i style="height:${v / mx * 100}px"></i>${d}</div>`).join('')}</div></div>
  <div><h2>${tr('ตั้งค่า</h2>', 'Settings</h2>')}<div class="set"><label>${tr('ภาษา', 'Language')}<select id="slang"><option value="th" ${LANG === 'th' ? 'selected' : ''}>ไทย</option><option value="en" ${LANG === 'en' ? 'selected' : ''}>English</option></select></label><label>${tr('เป้าหมายต่อวัน', 'Daily goal')}<select id="sgoal">${[10, 20, 30, 50, 100].map(g => `<option ${g === S.set.goal ? 'selected' : ''} value="${g}">${tr(`${g} ข้อ</option>`, `${g} answers</option>`)}`).join('')}</select></label>
  <label>${tr('เสียงอ่านภาษาจีน', 'Chinese voice')}<select id="svoice"><option value="">${tr('เสียงในเกม (แนะนำ)', 'Game audio (recommended)')}</option>${vs.map(v => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === S.set.voice ? 'selected' : ''}>${tr('เสียงของเครื่อง: ', 'Device voice: ')}${esc(v.name)}</option>`).join('')}</select></label><button data-act="test">${tr('ทดสอบเสียง ', 'Test sound ')}${zh('你好')}</button><p class="soft" id="stest" aria-live="polite"></p>
  <label class="ck"><input type="checkbox" id="sauto" ${S.set.auto ? 'checked' : ''}>${tr('อ่านออกเสียงให้อัตโนมัติ', 'Play audio automatically')}</label><label class="ck"><input type="checkbox" id="ssfx" ${S.set.sfx ? 'checked' : ''}>${tr('เสียงเอฟเฟกต์ถูก/ผิด', 'Right/wrong sound effects')}</label>
  <p class="soft">${tr('ความก้าวหน้าบันทึก', 'Progress is saved ')}<span id="saved">${esc(SAVED())}</span></p><div class="row"><button data-act="tour">${tr('ดูคำแนะนำอีกครั้ง', 'See the tour again')}</button>${sure ? `<button class="main" data-act="wipe">${tr('ยืนยันลบทั้งหมด', 'Yes, delete everything')}</button><button data-act="unsure">${tr('ไม่ลบ', 'Keep it')}</button>` : `<button class="ghost" data-act="sure">${tr('ลบความก้าวหน้า', 'Delete progress')}</button>`}</div></div></div></div>
  ${web ? '<div class="two" id="webapp"><div id="wacct"></div><div id="wapp"></div></div>' : ''}</section>`;
  if (web) webapp();
};

/* ---------- บัญชีและแอป (เฉพาะบนเว็บ) ---------- */
const GLOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const gBtn = () => web.chat ? `<p class="note">${tr(`Google ไม่ให้ล็อกอินในแอป ${web.chat}`, `Google does not allow sign-in inside the ${web.chat} app.`)} ${web.chat === 'LINE' ? `<a href="${esc(web.external)}">${tr('เปิดในเบราว์เซอร์', 'Open in your browser')}</a> ${tr('แล้วลองใหม่', 'and try again.')}` : tr('กดเมนูของแอป เลือกเปิดใน Chrome หรือ Safari แล้วลองใหม่', 'Use the app menu to open this page in Chrome or Safari, then try again.')}</p>` : `<button class="gbtn" data-act="signin">${GLOGO}<span>${tr('ลงชื่อเข้าใช้ด้วย Google', 'Sign in with Google')}</span></button>`;
const acct = () => { const b = $('#acct'); if (!web) return; b.hidden = false; b.innerHTML = who ? `<i aria-hidden="true">${esc([...who.name][0] || '?')}</i><span>${esc(who.name.split(' ')[0])}</span>` : `<span>${tr('ล็อกอิน', 'Sign in')}</span>`; b.setAttribute('aria-label', who ? tr('บัญชีของ ', 'Account: ') + who.name : tr('เข้าสู่ระบบ', 'Sign in')); };
const login = () => {
  const d = $('#login'), first = !S.toured;
  d.innerHTML = `<div class="row" style="justify-content:space-between">${langSeg()}${first ? '' : `<button class="x" data-act="lclose" aria-label="${tr('ปิด', 'Close')}">✕</button>`}</div>${chibi('happy', 'wave')}<h2>${first ? tr('ยินดีต้อนรับ!', 'Welcome!') : tr('เข้าสู่ระบบ', 'Sign in')}</h2><p>${tr('ล็อกอินด้วย Gmail แล้วเล่นต่อได้จากทุกเครื่อง ความก้าวหน้าไม่หาย', 'Sign in with Gmail to keep your progress and continue on any device.')}</p>${web.error() ? `<p class="note" role="alert">${esc(tr(...web.error()))}</p>` : ''}${gBtn()}<button class="ghost" data-act="guest">${tr('เล่นโดยไม่ล็อกอิน', 'Play without signing in')}</button><p class="soft"><a href="privacy.html${tr('', '#en')}">${tr('เกมเก็บข้อมูลอะไรบ้าง', 'What data does the game keep?')}</a></p>`;
  if (!d.open) d.showModal();
};
const webapp = async () => {
  const A = $('#wacct'); if (!A) return;
  A.innerHTML = `<h2>${tr('บัญชี</h2>', 'Account</h2>')}<div class="set">${who ? `<p><b>${esc(who.name)}</b><br><span class="soft">${esc(who.email)}</span></p><button data-act="signout">${tr('ออกจากระบบ', 'Sign out')}</button>` : `<p class="soft">${tr('ล็อกอินแล้วเล่นต่อได้จากทุกเครื่อง', 'Sign in to continue on any device.')}</p>${gBtn()}`}<p class="soft"><a href="privacy.html${tr('', '#en')}">${tr('ความเป็นส่วนตัว', 'Privacy')}</a></p></div>`;
  const have = await pwa.have(), P = $('#wapp'); if (!P) return;
  const inst = pwa.installed() ? `<p class="soft">${tr('ติดตั้งเป็นแอปในเครื่องนี้แล้ว', 'Installed as an app on this device.')}</p>` : pwa.can() ? `<button class="main" data-act="install">${tr('ติดตั้งลงเครื่อง', 'Install the app')}</button>`
    : pwa.ios ? `<p class="note">${tr('iPhone/iPad: เปิดหน้านี้ใน Safari กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”', 'iPhone/iPad: open this page in Safari, tap Share, then choose “Add to Home Screen”.')}</p>` : `<p class="note">${tr('Android: เปิดหน้านี้ใน Chrome กดเมนู ⋮ แล้วเลือก “เพิ่มลงในหน้าจอหลัก” หรือ “ติดตั้งแอป”', 'Android: open this page in Chrome, tap the ⋮ menu, then choose “Add to Home screen” or “Install app”.')}</p>`;
  P.innerHTML = `<h2>${tr('แอปในเครื่อง', 'App on this device')}</h2><div class="set">${inst}${pwa.ok ? `<p>${tr('เก็บเสียงไว้เล่นตอนไม่มีเน็ต', 'Save audio to play offline')}</p><div class="offs">${[1, 2, 3, 4, 5, 6].map(l => { const mb = (CLIPS.packs.filter(p => p[0].startsWith('h' + l + '-')).reduce((s, p) => s + p[2].reduce((x, y) => x + y, 0) * 96, 0) / 1e6).toFixed(1), b = pwa.busy() === l;
    return `<button data-act="${have[l] ? 'offdel' : 'offget'}" data-l="${l}" aria-pressed="${!!have[l]}" ${pwa.busy() ? 'disabled' : ''}><b>HSK${l}</b><small>${b ? Math.round(pwa.part() * 100) + '%' : have[l] ? tr('เก็บแล้ว แตะเพื่อลบ', 'Saved. Tap to remove') : mb + ' MB'}</small></button>`; }).join('')}</div><p class="soft" id="offmsg" role="status"></p>` : ''}</div>`;
};

/* ---------- ที่มา ---------- */
const about = () => {
  const c = f => WORDS.filter(f).length;
  view.innerHTML = tr(`<section class="wrap prose"><h1>ที่มาและข้อจำกัด</h1>
  <h2>เนื้อหา</h2><p>ศัพท์ พินอิน ชนิดคำ และคำแปลทั้ง 5,400 คำ มาจากหนังสือ “ศัพท์ HSK 1–6 ระบบ 3.0” ที่พี่บอส - คายตะขาบดาต้า แจกฟรี ทุกคำบอกเลขหน้าไว้ให้เปิดเทียบ เจ้าของอนุญาตให้แชร์ แต่ขอไม่ให้นำไปขาย (หน้า 2) <a href="https://drive.google.com/file/d/1dHBWMYq57Nelb8Vv9HSuKr-EaHD4nP87/view">เปิดหนังสือต้นฉบับ</a></p>
  <p>ตรวจจำนวนเทียบกับที่หนังสือพิมพ์ไว้แล้วตรงกัน: คำใหม่ ${num(c(w => w[TAG] === 'n'))} คำ (หน้า 5) และอักษรจีนไม่ซ้ำ ${num(new Set(WORDS.map(w => w[HAN]).join('')).size)} ตัว (หน้า 6) จำนวนสะสม 300 / 500 / 1,000 / 2,000 / 3,600 / 5,400 คำ ตรงกับสรุปหลักสูตร HSK 3.0 ฉบับปรับปรุงที่ <a href="https://studycli.org/hsk/the-new-hsk/">CLI</a> เผยแพร่ ส่วนวันเริ่มใช้สอบจริงแต่ละแหล่งยังบอกไม่ตรงกัน ให้ตรวจกับ <a href="https://www.chinesetest.cn">chinesetest.cn</a></p>
  <h2>คำแปลภาษาอังกฤษ</h2><p>หนังสือไม่มีคำแปลอังกฤษ ฉบับ English ใช้ความหมายจากพจนานุกรม <a href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict">CC-CEDICT</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>) แล้วให้ AI เทียบกับคำแปลไทยในหนังสือ ย่อ และเขียนใหม่บางคำ ยังไม่มีผู้สอนตรวจ</p>
  <h2>คำแปลที่แก้จากต้นฉบับ</h2><p>หนังสือช่วง HSK6 พิมพ์สระอำตกใน ${ERRATA.length} คำ เกมนี้แก้ให้แล้วดังนี้</p><div class="scroll"><table><thead><tr><th>คำ</th><th>ในหนังสือ</th><th>แก้เป็น</th><th>หน้า</th></tr></thead><tbody>${ERRATA.map(e => `<tr><td>${zh(e[0])}</td><td>${esc(e[1])}</td><td>${esc(e[2])}</td><td>${e[3]}</td></tr>`).join('')}</tbody></table></div>
  <h2>หลักการฝึก</h2><ul><li>ให้ตอบคำถามแทนการอ่านซ้ำ: การทดสอบตัวเองช่วยให้จำได้นานกว่าการอ่านซ้ำ <a href="https://doi.org/10.1111/j.1467-9280.2006.01693.x">Roediger & Karpicke, 2006</a></li><li>ทบทวนแบบเว้นช่วง: งานทบทวนวรรณกรรมพบว่าการกระจายเวลาฝึกช่วยให้จำคำได้ดีกว่าฝึกรวด <a href="https://doi.org/10.1037/0033-2909.132.3.354">Cepeda และคณะ, 2006</a></li><li>เกมวรรณยุกต์: ผู้เรียนชาวอเมริกันแยกเสียงวรรณยุกต์จีนได้ดีขึ้นหลังฝึกฟัง <a href="https://doi.org/10.1121/1.428217">Wang และคณะ, 1999</a> (ไม่ใช่กลุ่มผู้พูดภาษาไทย ผลกับคนไทยอาจต่างไป)</li></ul>
  <p>ระยะทบทวน 1, 2, 4, 7, 15, 30 วัน เกณฑ์ “จำแม่น” (ผ่าน ${L.MASTER} รอบ) เกณฑ์ดาว และการแบ่งด่านละ 10 คำ เป็นค่าที่ออกแบบเอง ไม่ได้มาจากงานวิจัยโดยตรง</p>
  <h2>เสียงอ่าน</h2><ul><li>${num(c((w, i) => Sound.human(i)))} คำเป็นเสียงคนอ่านจริง จากคลังเปิด <a href="https://github.com/hugolpz/audio-cmn">Audio-CMN</a> (CC BY-SA 4.0, 2015) โดย Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez เราตัดช่วงเงียบ ปรับความดัง และรวมไฟล์ใหม่ ไฟล์เสียงชุดนี้จึงใช้สัญญาอนุญาต <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> เช่นกัน</li><li>อีก ${num(c((w, i) => !Sound.human(i)))} คำที่คลังไม่มี หรือเป็นคำที่อ่านได้หลายแบบ ใช้เสียงสังเคราะห์จาก <a href="https://github.com/myshell-ai/MeloTTS">MeloTTS</a> (MIT) โดยกำหนดเสียงตามพินอินในหนังสือ กดดูคำในคลังศัพท์จะบอกว่าเป็นเสียงแบบไหน</li><li>ตรวจไฟล์เสียงด้วยโปรแกรมรู้จำเสียงพูด ยังไม่ได้ให้ผู้สอนฟังตรวจทีละคำ</li><li>เกมพูดตรวจได้ว่าเบราว์เซอร์ได้ยินเป็นคำอะไร แต่ไม่ได้วัดความแม่นของวรรณยุกต์</li></ul></section>`, `<section class="wrap prose"><h1>Sources and limits</h1>
  <h2>Content</h2><p>All 5,400 words, their pinyin and word types come from the free Thai book “ศัพท์ HSK 1–6 ระบบ 3.0” (HSK 1–6 vocabulary, system 3.0) by พี่บอส - คายตะขาบดาต้า. Every word shows its page number so you can compare. The owner allows sharing but asks that it is not sold (page 2). <a href="https://drive.google.com/file/d/1dHBWMYq57Nelb8Vv9HSuKr-EaHD4nP87/view">Open the original book</a></p>
  <p>Our counts match the ones printed in the book: ${num(c(w => w[TAG] === 'n'))} new words (page 5) and ${num(new Set(WORDS.map(w => w[HAN]).join('')).size)} different characters (page 6). The running totals of 300 / 500 / 1,000 / 2,000 / 3,600 / 5,400 words match the summary of the revised HSK 3.0 syllabus by <a href="https://studycli.org/hsk/the-new-hsk/">CLI</a>. Sources still disagree on when the new test starts, so check <a href="https://www.chinesetest.cn">chinesetest.cn</a>.</p>
  <h2>English meanings</h2><p>The book has Thai meanings only. The English ones are based on the <a href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict">CC-CEDICT</a> dictionary (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, through <a href="https://github.com/matt-tingen/cedict-json">cedict-json</a>). An AI compared them with the book’s Thai meanings, shortened them and rewrote some. The result is shared under the same licence. No teacher has checked them yet, so use a full dictionary when the exact meaning matters.</p>
  <p>In ${ERRATA.length} HSK6 entries the book’s Thai text had a missing vowel, which we corrected. The Thai version of this page lists them.</p>
  <h2>How the practice works</h2><ul><li>You answer questions instead of rereading: testing yourself helps you remember longer than rereading <a href="https://doi.org/10.1111/j.1467-9280.2006.01693.x">Roediger & Karpicke, 2006</a></li><li>Reviews are spaced out: a research review found that spreading practice over time beats cramming for verbal recall <a href="https://doi.org/10.1037/0033-2909.132.3.354">Cepeda et al., 2006</a></li><li>Tone game: American learners told Mandarin tones apart better after listening training <a href="https://doi.org/10.1121/1.428217">Wang et al., 1999</a></li></ul>
  <p>The review gaps of 1, 2, 4, 7, 15 and 30 days, the “mastered” rule (${L.MASTER} successful rounds), the star limits and the 10-word units are our own design choices and do not come directly from research.</p>
  <h2>Audio</h2><ul><li>${num(c((w, i) => Sound.human(i)))} words use human recordings from the open <a href="https://github.com/hugolpz/audio-cmn">Audio-CMN</a> collection (CC BY-SA 4.0, 2015) by Chen Wang, Yue Tan, Nicolas Vion and Hugo Pierre Lopez. We trimmed silence, evened out the volume and combined the files, so these audio files are also under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</li><li>The other ${num(c((w, i) => !Sound.human(i)))} words were missing from the collection or have several readings. They use a synthetic voice from <a href="https://github.com/myshell-ai/MeloTTS">MeloTTS</a> (MIT) that follows the book’s pinyin. Open a word in the word list to see which kind it uses.</li><li>We checked the audio with speech recognition software. No teacher has listened to every word.</li><li>The speaking game shows which word your browser heard. It does not measure how accurate your tones are.</li></ul></section>`);
};

/* ---------- น้องเปาจื่อแนะนำ ---------- */
const TOUR = () => tr([
  ['home', '', 'open', 'wave', 'สวัสดี เราเปาจื่อ!', 'ชื่อเราเขียนว่า 包子 แปลว่าซาลาเปา เป็นคำใน HSK1 ด้วยนะ เดี๋ยวพาดูรอบ ๆ แป๊บเดียว'],
  ['home', '#levels', 'wink', 'point', 'เลือกระดับก่อน', 'มือใหม่เริ่มที่ HSK1 ถ้าเคยเรียนแล้วกระโดดไประดับที่พอดีมือได้เลย'],
  ['home', '#path', 'open', 'book', 'ซาลาเปาหนึ่งลูกคือหนึ่งด่าน', 'ด่านละ 10 คำ ดูการ์ดคำใหม่ก่อน แล้วค่อยตอบ ข้อที่ผิดจะวนกลับมาจนกว่าจะได้'],
  ['home', '', 'star', 'cheer', 'ทุกคำมีเสียงอ่าน', 'กดปุ่มลำโพงเพื่อฟัง หรือกด “ฟังช้า” ลองเปิดเสียงเครื่องแล้วกดปุ่มนี้ดู', 1],
  ['games', '#games', 'happy', 'point', 'เบื่อเมื่อไรมาห้องเกม', 'มี 6 เกม ฝึกอ่าน ฟัง วรรณยุกต์ ต่อคำ และพูด ทุกคำตอบนับเข้าความก้าวหน้าเหมือนกัน'],
  ['progress', '.stats', 'open', 'book', 'เราจำแทนให้ว่าต้องทวนเมื่อไร', 'คำที่ตอบถูกจะเว้นช่วงนานขึ้น คำที่ผิดจะกลับมาพรุ่งนี้ ติดตรงไหนกด “ถามเปาจื่อ” มุมขวาบนได้เสมอ'],
], [
  ['home', '', 'open', 'wave', 'Hi, I am Baozi!', 'My name is written 包子 and means steamed bun. It is an HSK1 word too. Let me show you around.'],
  ['home', '#levels', 'wink', 'point', 'Pick your level first', 'New to Chinese? Start with HSK1. If you have studied before, jump to the level that fits you.'],
  ['home', '#path', 'open', 'book', 'One bun is one unit', 'Each unit has 10 words. See the new word cards first, then answer. Questions you miss come back until you get them right.'],
  ['home', '', 'star', 'cheer', 'Every word has audio', 'Tap the speaker to listen, or tap “Slow”. Turn up your volume and try this button.', 1],
  ['games', '#games', 'happy', 'point', 'Want a change? Play a game', 'Six games train reading, listening, tones, word building and speaking. Every answer counts towards your progress.'],
  ['progress', '.stats', 'open', 'book', 'I remember when you should review', 'Words you get right come back later and later. Words you miss come back tomorrow. Stuck? Tap “Ask” at the top right any time.'],
]);
const HELP = () => tr({
  home: ['เริ่มตรงไหนดี', 'กดปุ่มเขียวเพื่อเล่นด่านถัดไป ถ้ามีปุ่มทบทวนให้ทำก่อน แล้วค่อยเรียนคำใหม่'],
  games: ['เลือกชุดคำก่อนเล่น', '“คำที่เรียนแล้ว” เหมาะกับการทวน “ทั้งระดับ” ท้าทายกว่าเพราะมีคำที่ยังไม่เคยเห็น'],
  words: ['ค้นได้สามแบบ', 'พิมพ์ตัวจีน พินอินไม่ต้องใส่วรรณยุกต์ หรือคำไทยก็ได้ แตะคำเพื่อดูคำอื่นที่ใช้อักษรเดียวกัน'],
  progress: ['อ่านกราฟยังไง', 'สีส้มคือคำที่เคยเรียน สีเขียวคือคำที่จำแม่นแล้ว เปลี่ยนเป้าต่อวันและเสียงอ่านได้ทางขวา'],
  about: ['อยากเช็กของจริง', 'ทุกคำมีเลขหน้าในหนังสือ เปิดต้นฉบับเทียบได้เลย'],
  play: ['เล่นด้วยคีย์บอร์ดได้', 'กด 1–4 เลือกคำตอบ กด Space ฟังซ้ำ กด Enter ไปต่อ'],
}, {
  home: ['Where do I start?', 'Tap the green button for the next unit. If you see a review button, do that first, then learn new words.'],
  games: ['Choose your words first', '“Learned words” is good for review. “Whole level” is harder because it includes words you have not seen.'],
  words: ['Three ways to search', 'Type Chinese characters, pinyin without tone marks, or English. Tap a word to see others that share its characters.'],
  progress: ['How to read the chart', 'Orange shows words you have studied. Green shows words you have mastered. You can change your daily goal, voice and language here.'],
  about: ['Want to check the source?', 'Every word shows its page number in the book, so you can compare it with the original.'],
  play: ['You can play with a keyboard', 'Press 1–4 to answer, Space to listen again and Enter to continue.'],
});
let ti = -1;
const spot = s => { document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot')); if (s) { const e = $(s); e?.classList.add('spot'); if (e) scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - 90), behavior: calm.matches ? 'auto' : 'smooth' }); } else scrollTo(0, 0); };
const closeTour = () => { ti = -1; $('#tour').hidden = true; document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot')); };
const bubble = (m, p, h, b, foot) => { const el = $('#tour'); el.innerHTML = `${chibi(m, p)}<div class="bubble"><h3>${h}</h3><p>${b}</p>${foot}</div>`; el.hidden = false; $('.main', el)?.focus({ preventScroll: true }); };
const tour = n => {
  if (n >= TOUR().length) { closeTour(); S.toured = true; keep(); return go('home'); }
  const [r, s, m, p, h, b, snd] = TOUR()[n]; if (cur() !== r) { ti = n; location.hash = r; route(); }
  ti = n; bubble(m, p, h, b, `<div class="row"><span class="soft">${n + 1} / ${TOUR().length}</span><span class="row">${snd ? `<button data-act="test">${tr(`ฟัง ${zh('你好')}`, `Hear ${zh('你好')}`)}</button>` : ''}<button data-act="skip">${tr('ข้าม', 'Skip')}</button><button class="main" data-act="tnext">${n + 1 === TOUR().length ? tr('เริ่มเรียน', 'Start learning') : tr('ต่อไป', 'Next')}</button></span></div>`);
  spot(s);
};
const help = () => { if (!$('#tour').hidden) return closeTour(); const k = document.body.classList.contains('playing') ? 'play' : cur(), [h, b] = HELP()[k]; bubble('wink', 'point', h, b, `<div class="row">${k === 'play' ? '<span></span>' : `<button data-act="tour">${tr('พาทัวร์ทั้งหมด', 'Full tour')}</button>`}<button class="main" data-act="skip">${tr('เข้าใจแล้ว', 'Got it')}</button></div>`); };

/* ---------- สลับภาษา ---------- */
const langSeg = () => `<span class="seg" role="group" aria-label="${tr('ภาษา', 'Language')}">${[['th', 'ไทย'], ['en', 'English']].map(([v, l]) => `<button data-act="lang" data-v="${v}" lang="${v}" aria-pressed="${v === LANG}">${l}</button>`).join('')}</span>`;
// ข้อความคงที่ในหน้า: ไทยอยู่ใน HTML อังกฤษอยู่ใน data-en (เนื้อหา) data-en-label (aria-label) data-en-href (ลิงก์)
const paint = () => {
  document.documentElement.lang = LANG; document.title = tr('เปาจื่อพาเรียนจีน', 'Learn Chinese with Baozi');
  for (const [k, get, set] of [['en', e => e.innerHTML, (e, v) => { e.innerHTML = v; }], ['enLabel', e => e.getAttribute('aria-label'), (e, v) => e.setAttribute('aria-label', v)], ['enHref', e => e.getAttribute('href'), (e, v) => e.setAttribute('href', v)]])
    document.querySelectorAll(`[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}]`).forEach(e => { const t = 'th' + k.slice(2); e.dataset[t] ??= get(e); set(e, tr(e.dataset[t], e.dataset[k])); });
  const app = $('meta[name="apple-mobile-web-app-title"]'); if (app) app.content = tr('เปาจื่อ', 'Baozi');
  const b = $('#lang'), to = tr('en', 'th'); b.dataset.v = to; b.lang = to; b.textContent = tr('EN', 'ไทย'); b.setAttribute('aria-label', tr('Switch to English', 'เปลี่ยนเป็นภาษาไทย'));
};
const setLang = v => {
  if (v === LANG) return; LANG = v; try { localStorage.setItem(LKEY, v); } catch { /* จำไว้แค่รอบนี้ */ }
  const y = scrollY, n = ti, ask = offered && !$('#tour').hidden, dlg = $('#login').open; paint(); acct(); route(); if (dlg) login();
  if (n >= 0) tour(n); else if (ask) offer(offered); else scrollTo(0, y);
};

/* ---------- เส้นทางและเหตุการณ์ ---------- */
const PAGES = { home, games, words, progress, about }, NAV = () => [['home', tr('เรียน', 'Learn')], ['games', tr('เกม', 'Games')], ['words', tr('คลังศัพท์', 'Words')], ['progress', tr('ความก้าวหน้า', 'Progress')], ['about', tr('ที่มา', 'About')]];
const cur = () => { const h = location.hash.slice(1); return PAGES[h] ? h : 'home'; };
const route = () => { quit(); if (ti < 0) closeTour(); if ($('#word').open) $('#word').close(); const c = cur(); $('#nav').innerHTML = NAV().map(([k, l]) => `<a href="#${k}" ${k === c ? 'aria-current="page"' : ''}>${l}</a>`).join(''); PAGES[c](); voiceNote(); scrollTo(0, 0); };
const go = h => { if (location.hash === '#' + h || (!location.hash && h === 'home')) route(); else location.hash = h; };
const SNOTE = () => ({ blocked: tr('เบราว์เซอร์ยังไม่ให้เล่นเสียง แตะปุ่มลำโพงอีกครั้ง', 'Your browser has not allowed sound yet. Tap the speaker again.'), fail: tr('โหลดไฟล์เสียงไม่ได้ เช็กอินเทอร์เน็ตแล้วแตะลำโพงอีกครั้ง', 'The audio could not load. Check your internet and tap the speaker again.') })[Sound.state()];
const voiceNote = () => { $('#vn')?.remove(); const t = SNOTE(); if (t) document.body.insertAdjacentHTML('beforeend', `<p id="vn" role="status">${t}</p>`); };
Sound.onChange(voiceNote);

const ACT = {
  lang: d => { const inDlg = $('#login').open; setLang(d.v); $(inDlg ? `#login [data-v=${d.v}]` : '#lang')?.focus({ preventScroll: true }); },
  say: d => say(+d.i, d.slow === '1'), help, tour: () => tour(0), tnext: () => tour(ti + 1), skip: () => { if (ti >= 0) { S.toured = true; keep(); } closeTour(); },
  test: async () => { const o = $('#stest'); if (o) o.textContent = tr('กำลังโหลดเสียง…', 'Loading sound…'); await say(HELLO); if (o) o.textContent = SNOTE() || tr('เล่นแล้ว ถ้าไม่ได้ยิน ให้เพิ่มเสียงเครื่อง ปิดโหมดเงียบ และดูว่าต่อหูฟังหรือบลูทูธอยู่ไหม', 'Played. If you heard nothing, turn up the volume, turn off silent mode, and check for headphones or Bluetooth.'); }, lv: d => { S.lv = +d.l; keep(); const y = scrollY; PAGES[cur()](); voiceNote(); scrollTo(0, y); $(`[data-act=lv][data-l="${d.l}"]`)?.focus({ preventScroll: true }); }, scope: d => { scope = d.s; games(); voiceNote(); },
  unit: d => startUnit(+d.k), review: startReview, again: () => again?.(), home: () => go('home'), leave: () => { quit(); route(); },
  'g-drop': startDrop, 'g-match': startMatch, 'g-listen': () => startQuiz('listen'), 'g-tone': () => startQuiz('tone'), 'g-build': () => startQuiz('build'), 'g-speak': startSpeak,
  next: () => { if (!run) return; const s = run.steps[run.pos]; if (s.type && !s.done) return; run.pos++; step(); }, back: () => { run.pos--; while (run.pos > 0 && run.steps[run.pos].type) run.pos--; step(); },
  hint: (d, e) => { e.outerHTML = `<span class="pin" lang="zh-Latn">${esc(WORDS[run.steps[run.pos].i][PIN])}</span>`; },
  ans: d => { const q = run.steps[run.pos]; if (q.done) return; view.querySelectorAll('[data-act=ans]').forEach(b => { b.disabled = true; if (+b.dataset.j === q.i) b.classList.add('ok'); else if (b.dataset.j === d.j) b.classList.add('no'); }); settle(+d.j === q.i); },
  tone: (d, e) => { const q = run.steps[run.pos]; if (q.done) return; q.pick[+d.k] = +d.n; e.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e)); $('#check').disabled = q.pick.includes(0); },
  check: (d, e) => { const q = run.steps[run.pos], a = L.tones(WORDS[q.i]); view.querySelectorAll('[data-act=tone]').forEach(b => { const { k, n } = b.dataset; b.disabled = true; if (a[k] === +n) b.classList.add('ok'); else if (q.pick[k] === +n) b.classList.add('no'); }); e.disabled = true; settle(a.every((x, k) => x === q.pick[k])); },
  put: d => { const q = run.steps[run.pos]; if (q.done) return; const len = [...WORDS[q.i][HAN]].length; let k = 0; while (k < len && q.put[k] !== undefined) k++; if (k >= len) return; q.put[k] = +d.n; $('#bd').innerHTML = tiles(q); if ([...Array(len).keys()].every(x => q.put[x] !== undefined)) settle(q.put.map(n => q.tiles[n]).join('') === WORDS[q.i][HAN]); },
  unput: d => { const q = run.steps[run.pos]; if (q.done) return; q.put[+d.k] = undefined; $('#bd').innerHTML = tiles(q); },
  hit: d => hitDrop(+d.j), flip: d => flip(+d.n), mic, spnext: () => spNext(sp.res?.score ? true : null), self: d => spNext(d.ok === '1'),
  acct: () => who ? go('progress') : login(), signin: () => { web.signIn(); }, lclose: () => $('#login').close(),
  guest: () => { $('#login').close(); if (!S.toured) tour(0); },
  signout: async () => { const c = cloud; if (c) { clearTimeout(cloudT); try { await push(); } catch { /* ยังอยู่ในเครื่อง */ } } await web.signOut(); },
  move: () => { if (offered && who) { S = { ...S, ...L.merge(core(), { ...offered, reset: S.reset }), asked: 1 }; try { localStorage.removeItem(BASE); } catch { /* ไม่เป็นไร */ } offered = null; keep(); } closeTour(); route(); },
  nomove: () => { S.asked = 1; offered = null; keep(); closeTour(); },
  install: () => pwa.install(), offget: async d => { if (await pwa.save(+d.l) === false) { const m = $('#offmsg'); if (m) m.textContent = tr('โหลดไม่ครบ เช็กอินเทอร์เน็ตหรือพื้นที่ว่าง แล้วแตะอีกครั้ง', 'The download did not finish. Check your internet or free space, then tap again.'); } }, offdel: d => pwa.drop(+d.l),
  word: d => wordDlg(+d.i), close: () => $('#word').close(), more: () => { F.n += 60; results(); },
  sure: () => { sure = true; progress(); }, unsure: () => { sure = false; progress(); }, wipe: () => { sure = false; S = { ...blank(), set: S.set, toured: true, reset: Date.now() }; keep(); progress(); },
};
document.addEventListener('click', e => { if (e.target === $('#word')) return $('#word').close(); if (e.target === $('#login') && S.toured) return $('#login').close(); const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act]?.(b.dataset, b); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#tour').hidden) return ACT.skip();
  if (!document.body.classList.contains('playing') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[1-4]$/.test(e.key)) { const b = view.querySelectorAll('[data-act=ans]')[e.key - 1] || view.querySelector(`.fall[data-n="${e.key - 1}"]`); b?.click(); }
  if (e.key === ' ' && run && !e.target.closest?.('button:not(#next)')) { const s = run.steps[run.pos], i = s?.i ?? s?.card; if (i !== undefined && !(['t2h'].includes(s.type) && !s.done)) { e.preventDefault(); say(i); } }
});
let ft; document.addEventListener('input', e => { if (e.target.id === 'fq') { F.q = e.target.value; F.n = 40; clearTimeout(ft); ft = setTimeout(() => $('#res') && results(), 160); } });
document.addEventListener('change', e => {
  const { id, value, checked } = e.target;
  if (id === 'flv') F.lv = value; else if (id === 'ftag') F.tag = value; else if (id === 'fst') F.st = value;
  else if (id === 'slang') return setLang(value); else if (id === 'sgoal') S.set.goal = +value; else if (id === 'svoice') { S.set.voice = value; ACT.test(); } else if (id === 'sauto') S.set.auto = checked; else if (id === 'ssfx') S.set.sfx = checked; else return;
  if (id[0] === 'f') { F.n = 40; results(); } else keep();
});
addEventListener('hashchange', () => { if (ti >= 0 && TOUR()[ti][0] === cur() && !$('#tour').hidden) return; closeTour(); route(); });
paint(); route(); acct();
if (web) {
  let first = true;
  const sync = u => { enter(u); if (first) { first = false; if (web.error()) login(); else if (!S.toured) u ? tour(0) : login(); } else if (web.error()) login(); if (cur() === 'progress' && !run) webapp(); };
  web.onChange(sync);
  pwa.onChange(webapp);
  addEventListener('online', () => who && pull());
  document.addEventListener('visibilitychange', () => { if (who) document.hidden ? flush() : pull(); });
} else if (!S.toured) tour(0);
}
