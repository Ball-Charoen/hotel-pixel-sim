// หน้าจอและการเล่นทั้งหมด (กฎอยู่ใน logic.js, เสียงอยู่ใน audio.js, มาสคอตอยู่ใน mascot.js)
{
const { LV, HAN, PIN, SYL, POS, TH, TAG, PAGE } = L;
const $ = (s, r = document) => r.querySelector(s), view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = n => n.toLocaleString('th-TH-u-nu-latn');
const zh = (s, c = '') => `<span class="zh ${c}" lang="zh-CN">${esc(s)}</span>`;
const pick = a => a[Math.floor(Math.random() * a.length)];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const RISK = L.riskyAudio(WORDS), READ = L.readings(WORDS);
const KEYS = WORDS.map(w => [w[HAN], L.squash(w[PIN]), w[TH]]);
const POSN = { 'น.': 'คำนาม', 'ก.': 'คำกริยา', 'ว.': 'คำคุณศัพท์', 'วิ.': 'คำวิเศษณ์', 'ลน.': 'ลักษณนาม', 'สัน.': 'คำสันธาน', 'บุพ.': 'คำบุพบท', 'สรรพ.': 'คำสรรพนาม', 'จน.': 'จำนวน', 'คช.': 'คำช่วย' };
const posName = p => p.split(' ').filter(Boolean).map(x => POSN[x] || x).join(' · ') || 'วลี';
const tagName = t => t === 'n' ? 'คำใหม่ใน HSK 3.0' : { '=': 'เดิม HSK', u: 'ขยับขึ้นจาก HSK', d: 'ย้ายลงจาก HSK' }[t[0]] + t.slice(1);
const TONES = ['', 'เสียง 1 สูงเรียบ', 'เสียง 2 ขึ้น', 'เสียง 3 ต่ำแล้วขึ้น', 'เสียง 4 ตก', 'เสียงเบา'];

/* ---------- บันทึก ---------- */
const BASE = 'baozi-hsk-v1'; let KEY = BASE; // คนที่ล็อกอินใช้ BASE:รหัสผู้ใช้ เครื่องที่ใช้ร่วมกันจึงไม่ปนกัน
const web = typeof Account === 'undefined' ? null : Account, pwa = typeof Pwa === 'undefined' ? null : Pwa;
const blank = () => ({ v: 1, lv: 1, prog: {}, units: {}, days: {}, best: {}, reset: 0, set: { goal: 20, sfx: true, auto: true, voice: '' }, toured: false });
let S = blank(), cloud = null, cloudT, saved = 'ในเบราว์เซอร์เครื่องนี้';
const stored = k => { const b = blank(); try { const o = JSON.parse(localStorage.getItem(k)); if (o?.v === 1) return { ...b, ...o, set: { ...b.set, ...o.set } }; } catch { /* เริ่มใหม่ */ } return b; };
S = stored(KEY);
const keep = () => {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { saved = 'ชั่วคราว (เบราว์เซอร์ไม่อนุญาตให้บันทึก)'; }
  if (cloud) { clearTimeout(cloudT); cloudT = setTimeout(push, 2500); }
};
const core = () => ({ prog: S.prog, units: S.units, days: S.days, best: S.best, reset: S.reset });
let pushing = false;
const push = async () => {
  if (pushing) { clearTimeout(cloudT); cloudT = setTimeout(push, 1500); return; }
  pushing = true;
  const c = cloud, me = KEY; if (!c) { pushing = false; return; }
  try {
    if (c.get && !navigator.onLine) throw 0;
    if (c.get) { const far = await c.get(); if (me !== KEY) return; if (far) S = { ...S, ...L.merge(core(), far) }; } // รวมกับที่เล่นจากเครื่องอื่นก่อนบันทึก
    await c.set(c.get ? core() : { s: JSON.stringify(core()) }); if (me === KEY) saved = c.label || 'ในบัญชี Claude ของคุณ (ใช้ต่อได้ทุกเครื่อง)';
  } catch { if (me === KEY) saved = c.label ? 'ในเครื่องนี้ก่อน จะส่งเข้าบัญชีเมื่อต่อเน็ตได้' : 'ในเบราว์เซอร์เครื่องนี้'; } finally { pushing = false; const o = $('#saved'); if (o) o.textContent = saved; }
};

/* บัญชี Google (เฉพาะบนเว็บ) */
let who = null;
const flush = () => { if (cloud && web) { clearTimeout(cloudT); push(); } };
const pull = async () => { // เอาความก้าวหน้าจากบัญชีมารวม
  const me = KEY; await push(); if (me !== KEY) return;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ยังอยู่ในหน้านี้ */ }
  if (!run && !stopGame && ti < 0 && !$('#word').open) route();
};
const enter = u => {
  if ((u?.id || null) === (who?.id || null)) { acct(); if (cloud && web) pull(); return; }
  const guest = who ? null : S; clearTimeout(cloudT); quit();
  who = u; KEY = u ? BASE + ':' + u.id : BASE; S = stored(KEY); cloud = null; saved = 'ในเบราว์เซอร์เครื่องนี้';
  if (guest) { S.toured ||= guest.toured; if (!localStorage.getItem(KEY)) { S.set = guest.set; S.lv = guest.lv; } }
  $('#login').close(); acct(); route();
  if (!u) return;
  cloud = { get: () => web.get(u.id), set: d => web.set(u.id, d), label: `ในบัญชี ${u.email} (ใช้ต่อได้ทุกเครื่อง)` };
  pull().then(() => { if (guest && Object.keys(guest.prog).length && !S.asked && who === u) offer(guest); });
};
const offer = g => { offered = g; bubble('open', 'book', 'เอาผลการเล่นเดิมมาด้วยไหม', `เครื่องนี้มี ${num(Object.keys(g.prog).length)} คำที่เล่นไว้ก่อนล็อกอิน ถ้าเป็นของคุณ เราย้ายเข้าบัญชีให้ได้`, '<div class="row"><button data-act="nomove">ไม่ใช่ของฉัน</button><button class="main" data-act="move">ย้ายเข้าบัญชี</button></div>'); };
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
const spk = (i, c = '', slow = 0) => `<button class="speak ${c}" data-act="say" data-i="${i}" data-slow="${slow}" aria-label="ฟังเสียง ${esc(WORDS[i][HAN])}">${ICON}</button>`;
const slowBtn = i => `<button data-act="say" data-i="${i}" data-slow="1">ฟังช้า</button>`;
const say = (i, slow) => Sound.say(i, { slow, voice: S.set.voice });
const riskNote = i => RISK[i] ? S.set.voice ? 'คำนี้มีหลายเสียง เสียงของเครื่องอาจอ่านอีกเสียง ให้ยึดพินอินบนจอ' : 'คำนี้มีหลายเสียง เสียงที่ได้ยินคือแบบที่ตรงกับพินอินบนจอ' : '';
const HELLO = WORDS.findIndex(w => w[HAN] === '你好');
const curve = t => `<svg viewBox="0 0 52 40" aria-hidden="true"><path d="M4 5h44M4 35h44" stroke="currentColor" opacity=".18" stroke-width="1.5"/>${t === 5 ? '<circle cx="26" cy="20" r="5" fill="var(--red)"/>' : `<path d="${['', 'M8 6H44', 'M8 21L44 6', 'M8 27Q18 38 25 34T44 13', 'M8 6L44 34'][t]}" fill="none" stroke="var(--red)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`}</svg>`;
const contour = w => `<div class="contour">${L.syl(w).map(s => `<span title="${TONES[L.tone(s)]}">${s === 'r' ? '' : curve(L.tone(s))}<span lang="zh-Latn">${esc(s)}</span></span>`).join('')}</div>`;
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
  const talk = !learned().length ? 'สวัสดี เราเปาจื่อ (包子) เริ่มจากด่าน 1 กันเลย ด่านละ 10 คำ ฟังเสียงได้ทุกคำ'
    : done >= g ? `วันนี้ครบเป้าแล้ว เก่งมาก! ${due ? 'ถ้ายังมีแรง ทบทวนคำเก่าต่อได้นะ' : 'พรุ่งนี้มาเจอกันใหม่'}`
    : due ? `มี ${num(due)} คำที่ถึงเวลาทบทวน ทวนก่อนลืมจะจำได้นานกว่า` : 'พร้อมแล้วไปด่านต่อไปกัน';
  view.innerHTML = `<section class="hero"><div class="wrap"><div class="say"><h1>ฝึกศัพท์จีน HSK <span class="nb">ให้จำได้จริง</span></h1><p class="bubble">${talk}</p>
    <div class="row">${nx >= 0 ? `<button class="main" id="go" data-act="unit" data-k="${nx}">เริ่ม HSK${lv} ด่าน ${nx + 1}</button>` : `<button class="main" id="go" data-act="g-listen">ครบทุกด่านแล้ว ไปเล่นเกมฟัง</button>`}
    ${due ? `<button class="ghost" id="rev" data-act="review">ทบทวน ${num(Math.min(20, due))} คำ</button>` : ''}</div>
    <div class="goal"><span>วันนี้ตอบถูก ${num(done)} จาก ${g} ข้อ${st > 1 ? ` · ฝึกต่อเนื่อง ${st} วัน` : ''}</span><div class="bar"><i style="width:${Math.min(100, done / g * 100)}%"></i></div></div></div>
    <div class="stage">${SCENE}${chibi(done >= g ? 'happy' : 'open', done >= g ? 'cheer' : 'wave')}</div></div></section>
  <section class="wrap"><h2>เลือกระดับ</h2><div class="levels" id="levels">${[1, 2, 3, 4, 5, 6].map(l => { const a = L.levelIdx(WORDS, l), s = a.filter(i => S.prog[i]).length;
    return `<button data-act="lv" data-l="${l}" aria-pressed="${l === lv}"><b>HSK${l}</b><small>${num(a.length)} คำ</small><small>เรียนแล้ว ${num(s)}</small></button>`; }).join('')}</div>
  <div class="row" style="margin-top:38px;justify-content:space-between"><h2>ด่านของ HSK${lv}</h2><span class="soft">${n} ด่าน ด่านละ 10 คำ เลือกข้ามด่านได้</span></div>
  <div class="path" id="path">${Array.from({ length: n }, (_, k) => { const s = S.units[lv + '-' + k] || 0;
    return `<button class="node ${s ? 'done' : ''} ${k === nx ? 'next' : ''}" data-act="unit" data-k="${k}" aria-label="ด่าน ${k + 1} ${s ? 'ได้ ' + s + ' ดาว' : 'ยังไม่ได้เล่น'}">${bun(s ? '#ffc27d' : k === nx ? '#fffaf0' : 'light-dark(#f4e7d6,#a58d78)', s || k === nx ? FACE : '')}<span class="n">${k + 1}</span><span class="st">${s ? '★'.repeat(s) + '☆'.repeat(3 - s) : ''}</span></button>`; }).join('')}</div></section>`;
};

/* ---------- เกม ---------- */
const t = (x, y, s, z = 34, c = '#3a1f14') => `<text x="${x}" y="${y}" font-size="${z}" font-weight="700" text-anchor="middle" fill="${c}" font-family="'Noto Sans SC',sans-serif">${s}</text>`;
const card = (x, y, r, f, inner) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-34" y="-40" width="68" height="80" rx="12" fill="${f}" stroke="#3a1f14" stroke-width="3.5"/>${inner}</g>`;
const inBun = (x, y, s, c) => `<g transform="translate(${x} ${y})">${bun('#fffaf0').replace('<svg', '<svg width="84" height="70"')}${t(42, 50, c, 25)}</g>`;
const PIC = {
  drop: inBun(20, 6, 1, '茶') + inBun(116, 42, 1, '书') + inBun(200, 8, 1, '水') + '<path d="M-200 134h700v20h-700z" fill="#a5622c"/>',
  match: card(92, 78, -9, '#fffaf0', t(0, 13, '猫')) + card(206, 74, 8, '#fffaf0', t(0, 9, 'แมว', 23)) + '<path d="M134 76h34" stroke="#c92b3a" stroke-width="6" stroke-dasharray="3 11" stroke-linecap="round"/>',
  listen: '<path d="M96 88v-14a54 54 0 0 1 108 0v14" fill="none" stroke="#3a1f14" stroke-width="10"/><rect x="82" y="80" width="32" height="50" rx="14" fill="#c92b3a" stroke="#3a1f14" stroke-width="3.5"/><rect x="186" y="80" width="32" height="50" rx="14" fill="#c92b3a" stroke="#3a1f14" stroke-width="3.5"/>' + t(150, 112, '听', 44),
  tone: '<path d="M30 44H84" stroke="#c92b3a" stroke-width="10" stroke-linecap="round"/><path d="M104 92L144 44" stroke="#0b6f6c" stroke-width="10" stroke-linecap="round"/><path d="M164 78Q184 118 210 48" fill="none" stroke="#3a1f14" stroke-width="10" stroke-linecap="round"/><path d="M232 44L272 104" stroke="#c92b3a" stroke-width="10" stroke-linecap="round"/>' + ['ā', 'á', 'ǎ', 'à'].map((s, i) => t(57 + i * 65, 136, s, 25)).join(''),
  build: card(84, 78, -6, '#ffc27d', t(0, 13, '大')) + card(156, 78, 0, '#ffc27d', t(0, 13, '学')) + card(228, 78, 6, '#ffc27d', t(0, 13, '生')),
  speak: '<rect x="126" y="20" width="48" height="76" rx="24" fill="#c92b3a" stroke="#3a1f14" stroke-width="4"/><path d="M106 72a44 44 0 0 0 88 0M150 116v18M126 134h48" fill="none" stroke="#3a1f14" stroke-width="7" stroke-linecap="round"/><path d="M80 50q-12 22 0 44M220 50q12 22 0 44" fill="none" stroke="#3a1f14" stroke-width="6" stroke-linecap="round"/>',
};
const GAMES = [
  ['drop', 'ซาลาเปาร่วง', 'แตะลูกที่ตรงกับคำแปลก่อนตกถึงโต๊ะ ยิ่งเล่นยิ่งเร็ว', 'ฝึกอ่านให้ไว'],
  ['match', 'จับคู่การ์ด', 'เปิดการ์ดหาคู่ตัวจีนกับความหมาย ใช้ครั้งเปิดให้น้อยที่สุด', 'ฝึกความจำ'],
  ['listen', 'หูไว', 'ฟังเสียงแล้วเลือกคำที่ได้ยิน 10 ข้อ', 'ฝึกฟัง'],
  ['tone', 'นักล่าวรรณยุกต์', 'ฟังแล้วเลือกเส้นเสียงของแต่ละพยางค์ 10 ข้อ', 'ฝึกแยกเสียง 1–4 และเสียงเบา'],
  ['build', 'ต่อคำ', 'เรียงตัวอักษรให้เป็นคำตามความหมายและพินอิน', 'ฝึกจำรูปอักษร'],
  ['speak', 'พูดตามเปาจื่อ', 'ฟังต้นแบบ พูดตาม แล้วดูว่าระบบได้ยินเป็นคำอะไร', 'ฝึกออกเสียง'],
];
let scope = 'auto';
const pool = () => {
  const lv = L.levelIdx(WORDS, S.lv), known = lv.filter(i => S.prog[i]);
  const use = scope === 'auto' ? (known.length >= 12 ? 'known' : 'start') : scope;
  if (use === 'known' && known.length >= 12) return known;
  return use === 'start' || use === 'known' ? [0, 1, 2].flatMap(k => L.unit(WORDS, S.lv, k)) : lv;
};
const games = () => {
  const known = L.levelIdx(WORDS, S.lv).filter(i => S.prog[i]).length, cur = scope === 'all' ? 'all' : 'mine';
  view.innerHTML = `<section class="wrap"><h1>ห้องเกม</h1>
  <div class="row" style="margin-top:18px"><span class="seg" role="group" aria-label="ระดับ">${[1, 2, 3, 4, 5, 6].map(l => `<button data-act="lv" data-l="${l}" aria-pressed="${l === S.lv}">HSK${l}</button>`).join('')}</span>
  <span class="seg" role="group" aria-label="ชุดคำ"><button data-act="scope" data-s="auto" aria-pressed="${cur === 'mine'}">${known >= 12 ? `คำที่เรียนแล้ว (${num(known)})` : 'คำจากด่าน 1–3'}</button><button data-act="scope" data-s="all" aria-pressed="${cur === 'all'}">ทั้งระดับ</button></span></div>
  <div class="games" id="games">${GAMES.map(([id, a, b, c]) => { const best = S.best[id + S.lv];
    return `<button class="game" data-act="g-${id}"><svg class="pic" viewBox="0 0 300 150" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${PIC[id]}</svg><b>${a}</b><p>${b}</p><small>${c}${best ? ` · สถิติ HSK${S.lv}: ${num(best)}${id === 'drop' ? ' คะแนน' : id === 'match' ? ' ดาว' : ' ข้อ'}` : ''}</small></button>`; }).join('')}</div></section>`;
};

/* ---------- รอบเล่นแบบถาม-ตอบ ---------- */
let run = null;       // รอบที่กำลังเล่น
let stopGame = null;  // ตัวหยุดของเกมเวลา
const quit = () => { stopGame?.(); stopGame = null; run = null; Sound.stop(); document.body.classList.remove('playing'); };
const open = () => { document.body.classList.add('playing'); closeTour(); scrollTo(0, 0); };
const head = (p, right = '') => `<div class="phead"><button class="x" data-act="leave" aria-label="ออกจากรอบนี้">✕</button><div class="bar" role="progressbar" aria-label="ความคืบหน้า" aria-valuenow="${Math.round(p)}"><i style="width:${p}%"></i></div>${right}</div>`;

const makeQ = (i, type, from) => {
  const w = WORDS[i];
  if (type === 'listen' && RISK[i]) type = 'h2t';
  if (type === 'tone' && (RISK[i] || L.thirdPair(w) || w[HAN].length > 3)) type = 't2h';
  if (type === 'build' && w[HAN].length < 2) type = 't2h';
  const q = { i, type };
  if (['listen', 'h2t', 't2h'].includes(type)) q.opts = L.shuffle([i, ...L.decoys(WORDS, i, from.length > 40 ? from : L.levelIdx(WORDS, w[LV]), 3)]);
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
  start({ kind: 'unit', k, lv: S.lv, title: `HSK${S.lv} ด่าน ${k + 1}`, steps: [...a.map(i => ({ card: i })), ...qs(a, ['h2t', 'listen']), ...b.map(i => ({ card: i })), ...qs(b, ['h2t', 'listen']), ...qs(ids, ['t2h', 'tone', 'build', 'listen'])], again: () => startUnit(k) });
};
const startReview = () => { const d = dueNow().slice(0, 20); if (!d.length) return go('home'); start({ kind: 'review', title: 'ทบทวน', steps: d.map((i, j) => makeQ(i, ['h2t', 'listen', 't2h', 'build', 'tone'][j % 5], L.levelIdx(WORDS, WORDS[i][LV]))), again: startReview }); };
const startQuiz = (id) => {
  const p = pool();
  let c = p.filter(i => id === 'listen' ? !RISK[i] : id === 'tone' ? !RISK[i] && !L.thirdPair(WORDS[i]) && WORDS[i][HAN].length <= 2 : WORDS[i][HAN].length >= 2);
  start({ kind: id, title: GAMES.find(g => g[0] === id)[1], steps: L.shuffle(c).slice(0, 10).map(i => makeQ(i, id, p)), again: () => startQuiz(id) });
};

const step = () => {
  const r = run, s = r.steps[r.pos];
  if (!s) return finish();
  const bar = head(r.pos / r.steps.length * 100, `<span class="soft">${esc(r.title)}</span>`);
  if (s.card !== undefined) {
    const w = WORDS[s.card];
    view.innerHTML = `<div class="play">${bar}<p class="ask">คำใหม่ ฟังแล้วพูดตาม</p><div class="fc">${big(w)}${contour(w)}<p class="th">${esc(w[TH])}</p><p class="soft">${posName(w[POS])} · หน้า ${w[PAGE]} ในหนังสือ</p><div class="center">${spk(s.card)}${slowBtn(s.card)}</div>${RISK[s.card] ? `<p class="tag">${riskNote(s.card)}</p>` : ''}</div><div class="center" style="margin-top:22px">${r.pos ? '<button data-act="back">ย้อนกลับ</button>' : ''}<button class="main" id="next" data-act="next">จำแล้ว ไปต่อ</button></div></div>`;
    if (S.set.auto) say(s.card);
  } else ask(s, bar);
  $('#next')?.focus({ preventScroll: true });
};
const hintBtn = '<button data-act="hint" id="hint">ดูพินอิน</button>';
const ask = (q, bar) => {
  const w = WORDS[q.i];
  const opts = f => `<div class="opts">${q.opts.map((j, n) => `<button data-act="ans" data-j="${j}" aria-keyshortcuts="${n + 1}">${f(WORDS[j])}</button>`).join('')}</div>`;
  const body = {
    h2t: () => `<p class="ask">คำนี้แปลว่าอะไร</p>${big(w)}<div class="center">${spk(q.i)}${hintBtn}</div>${opts(x => esc(x[TH]))}`,
    t2h: () => `<p class="ask">ข้อไหนคือคำนี้</p><p class="th">${esc(w[TH])}</p>${opts(x => zh(x[HAN]))}`,
    listen: () => `<p class="ask">ได้ยินคำไหน</p><div class="center">${spk(q.i, 'xl')}</div><div class="center">${slowBtn(q.i)}${hintBtn.replace('ดูพินอิน', 'ไม่ได้ยิน? ดูพินอิน')}</div>${opts(x => zh(x[HAN]))}`,
    tone: () => `<p class="ask">แต่ละพยางค์ใช้เสียงอะไร</p>${big(w)}<div class="center">${spk(q.i)}${slowBtn(q.i)}</div><div class="tones">${L.syl(w).map((s, k) => s === 'r' ? '' : `<div class="syl"><b lang="zh-Latn">${esc(L.plain(s))}</b><div class="pick">${[1, 2, 3, 4, 5].map(n => `<button data-act="tone" data-k="${k}" data-n="${n}" aria-pressed="false" aria-label="${TONES[n]}">${curve(n)}${n < 5 ? 'เสียง ' + n : 'เบา'}</button>`).join('')}</div></div>`).join('')}</div><div class="center" style="margin-top:22px"><button class="main" id="check" data-act="check" disabled>ตรวจคำตอบ</button></div>`,
    build: () => `<p class="ask">ต่อตัวอักษรให้เป็นคำนี้</p><p class="th">${esc(w[TH])}</p><div class="center"><span class="pin" lang="zh-Latn">${esc(w[PIN])}</span>${spk(q.i, 'sm')}</div><div id="bd">${tiles(q)}</div>`,
  }[q.type]();
  view.innerHTML = `<div class="play">${bar}${body}</div>`;
  if (q.type === 'listen' || (q.type === 'tone')) say(q.i);
};
const tiles = q => `<div class="slots">${[...WORDS[q.i][HAN]].map((_, k) => q.put[k] === undefined ? '<button disabled aria-label="ช่องว่าง"></button>' : `<button class="in" lang="zh-CN" data-act="unput" data-k="${k}" aria-label="เอา ${q.tiles[q.put[k]]} ออก">${q.tiles[q.put[k]]}</button>`).join('')}</div><div class="tiles">${q.tiles.map((c, n) => `<button lang="zh-CN" data-act="put" data-n="${n}" ${q.put.includes(n) ? 'disabled' : ''}>${c}</button>`).join('')}</div>`;

const PRAISE = ['ถูกต้อง! 太棒了', 'เยี่ยมเลย! 真棒', 'ใช่แล้ว! 很好', 'เก่งมาก! 加油'];
const settle = ok => {
  const r = run, q = r.steps[r.pos], w = WORDS[q.i];
  if (q.done) return; q.done = true;
  record(q.i, ok); if (S.set.sfx) ok ? Sound.good() : Sound.bad();
  if (!q.retry) { if (ok) r.right++; else r.miss.push(q.i); }
  if (!ok) { const n = makeQ(q.i, q.type, L.levelIdx(WORDS, w[LV])); n.retry = true; r.steps.splice(Math.min(r.steps.length, r.pos + 4), 0, n); }
  if (S.set.auto) setTimeout(() => run === r && say(q.i), 380);
  view.insertAdjacentHTML('beforeend', `<div class="sheet ${ok ? '' : 'no'}">${chibi(ok ? pick(['happy', 'star', 'wink']) : 'worry', ok ? 'cheer' : 'down')}<div><h3>${ok ? pick(PRAISE) : 'ยังไม่ใช่ เดี๋ยวข้อนี้กลับมาใหม่'}</h3><p>${zh(w[HAN])} <b lang="zh-Latn">${esc(w[PIN])}</b> ${esc(w[TH])}</p>${q.type === 'tone' ? contour(w) : ''}</div><button class="main" id="next" data-act="next">ไปต่อ</button></div>`);
  $('#live').textContent = (ok ? 'ถูก ' : 'ผิด ') + w[HAN] + ' ' + w[TH];
  $('#next').focus({ preventScroll: true });
};
const finish = () => {
  const r = run, pct = r.total ? r.right / r.total : 1, stars = pct >= .9 ? 3 : pct >= .7 ? 2 : 1;
  if (r.kind === 'unit') { const k = r.lv + '-' + r.k; S.units[k] = Math.max(S.units[k] || 0, stars); }
  else if (r.kind !== 'review') S.best[r.kind + S.lv] = Math.max(S.best[r.kind + S.lv] || 0, r.right);
  keep(); if (S.set.sfx) Sound.win();
  ending({ title: r.kind === 'unit' ? `ผ่าน ${r.title} แล้ว` : `จบรอบ${r.title}`, stars, line: `ตอบถูกตั้งแต่ครั้งแรก ${r.right} จาก ${r.total} ข้อ`, miss: r.miss, again: r.again, next: r.kind === 'unit' && r.k + 1 < L.unitCount(WORDS, r.lv) ? r.k + 1 : -1 });
};
let again = null;
const ending = ({ title, stars, line, miss, again: a, next = -1 }) => {
  quit(); again = a; const m = [...new Set(miss)];
  view.innerHTML = `<div class="play end">${chibi(stars > 1 ? 'happy' : 'wink', stars > 1 ? 'cheer' : 'point')}<h1>${title}</h1><p class="stars" aria-label="${stars} ดาว">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</p><p>${line}</p><div class="center">${next >= 0 ? `<button class="main" data-act="unit" data-k="${next}">ไปด่าน ${next + 1}</button>` : ''}<button class="${next >= 0 ? '' : 'main'}" data-act="again">เล่นอีกครั้ง</button><button data-act="home">กลับหน้าแรก</button></div>${m.length ? `<h2>คำที่ควรดูอีกรอบ</h2><ul class="list">${m.map(li).join('')}</ul>` : ''}</div>`;
  scrollTo(0, 0);
};
const li = i => { const w = WORDS[i], b = box(i); return `<li>${spk(i, 'sm')}<button class="item" data-act="word" data-i="${i}">${zh(w[HAN])}<span><b lang="zh-Latn">${esc(w[PIN])}</b> ${esc(w[TH])}<br><small>HSK${w[LV]} · ${posName(w[POS])} · หน้า ${w[PAGE]}</small></span><span class="dots" title="ระดับความจำ ${b} จาก 6">${S.prog[i] ? '●'.repeat(b) + '○'.repeat(6 - b) : ''}</span></button></li>`; };

/* ---------- ซาลาเปาร่วง ---------- */
const startDrop = () => {
  quit(); open();
  const p = pool(); let score = 0, hearts = 3, round = 0, cur = null, raf, last = 0, miss = [], over = false;
  view.innerHTML = `<div class="play"><div class="hud"><button class="x" data-act="leave" aria-label="ออกจากเกม">✕</button><span id="sc">0 คะแนน</span><span class="hearts" id="hp" aria-label="หัวใจ 3 ดวง">♥♥♥</span></div><p class="ask" id="pr" aria-live="polite"></p><div class="sky" id="sky"><div class="table"></div></div></div>`;
  const sky = $('#sky');
  const spawn = () => {
    round++; const i = pick(p.filter(x => x !== cur?.i)), ids = L.shuffle([i, ...L.decoys(WORDS, i, p.length > 40 ? p : L.levelIdx(WORDS, S.lv), 3)]);
    cur = { i, t: 0, dur: Math.max(4.2, 10 - round * .28) };
    $('#pr').textContent = WORDS[i][TH];
    sky.querySelectorAll('.fall').forEach(e => e.remove());
    ids.forEach((j, n) => sky.insertAdjacentHTML('beforeend', `<button class="fall l${Math.min(4, WORDS[j][HAN].length)}" data-act="hit" data-j="${j}" data-n="${n}" data-o="${(n * 37 % 4) * 26}">${bun(['#fffaf0', '#ffe9f0', '#fff1c9', '#e8f7ee'][n])}${`<span lang="zh-CN">${esc(WORDS[j][HAN])}</span>`}</button>`));
    draw();
  };
  const draw = () => { const H = sky.clientHeight - 34, W = sky.clientWidth, f = calm.matches ? .45 : cur.t / cur.dur; sky.querySelectorAll('.fall').forEach(e => { e.style.transform = `translate(${W / 4 * e.dataset.n}px,${-110 - +e.dataset.o + f * (H + +e.dataset.o + 10)}px)`; }); };
  const lose = () => { hearts--; miss.push(cur.i); record(cur.i, false); if (S.set.sfx) Sound.bad(); $('#hp').textContent = '♥'.repeat(hearts) + '♡'.repeat(3 - hearts); $('#hp').setAttribute('aria-label', `หัวใจ ${hearts} ดวง`); reveal(false); };
  const reveal = ok => {
    cur.hold = ok ? .75 : 2; const w = WORDS[cur.i];
    sky.querySelectorAll('.fall').forEach(e => { if (+e.dataset.j !== cur.i) e.classList.add('bad'); });
    if (!ok) { $('#pr').innerHTML = `${zh(w[HAN])} ${esc(w[PIN])} = ${esc(w[TH])}`; }
    if (S.set.auto) say(cur.i);
  };
  const tick = now => {
    if (over) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (cur.hold > 0) { cur.hold -= dt; if (cur.hold <= 0) hearts > 0 ? spawn() : end(); }
    else { cur.t += dt; if (cur.t >= cur.dur) lose(); else if (!calm.matches) draw(); }
    if (!over) raf = requestAnimationFrame(tick);
  };
  const end = () => { over = true; S.best['drop' + S.lv] = Math.max(S.best['drop' + S.lv] || 0, score); keep(); if (S.set.sfx) Sound.win(); ending({ title: `${num(score)} คะแนน`, stars: score >= 200 ? 3 : score >= 100 ? 2 : 1, line: `รับซาลาเปาได้ ${round - miss.length} ลูก สถิติ HSK${S.lv} คือ ${num(S.best['drop' + S.lv])} คะแนน`, miss, again: startDrop }); };
  hitDrop = j => { if (!cur || cur.hold > 0 || over) return; if (j === cur.i) { score += 10 + Math.round((1 - cur.t / cur.dur) * 5); record(j, true); if (S.set.sfx) Sound.good(); $('#sc').textContent = num(score) + ' คะแนน'; reveal(true); } else lose(); };
  stopGame = () => { over = true; cancelAnimationFrame(raf); };
  spawn(); raf = requestAnimationFrame(tick);
};
let hitDrop = () => {};

/* ---------- จับคู่ ---------- */
let mem = null;
const startMatch = () => {
  quit(); open(); const p = L.shuffle(pool()), ids = [];
  for (const i of p) { if (ids.length === 6) break; if (ids.every(j => WORDS[j][HAN] !== WORDS[i][HAN] && !L.clash(WORDS[j][TH], WORDS[i][TH]))) ids.push(i); }
  mem = { cards: L.shuffle(ids.flatMap(i => [{ i, z: 1 }, { i, z: 0 }])), up: [], hit: new Set(), tries: 0, bad: {}, n: ids.length };
  stopGame = () => { mem = null; }; drawMem();
};
const drawMem = () => {
  view.innerHTML = `<div class="play">${head(mem.hit.size / mem.n * 100, `<span class="soft">เปิดไป ${mem.tries} คู่</span>`)}<p class="ask">หาคู่ตัวจีนกับความหมาย</p><div class="mem">${mem.cards.map((c, n) => { const face = mem.up.includes(n) || mem.hit.has(c.i), w = WORDS[c.i];
    return `<button data-act="flip" data-n="${n}" class="${face ? 'face' : ''} ${mem.hit.has(c.i) ? 'hit' : ''}" aria-label="${face ? esc(c.z ? w[HAN] : w[TH]) : 'การ์ดใบที่ ' + (n + 1)}">${face ? (c.z ? zh(w[HAN]) : esc(w[TH])) : bun('#fffaf0', FACE)}</button>`; }).join('')}</div></div>`;
};
const flip = n => {
  const m = mem; if (!m || m.lock || m.up.includes(n) || m.hit.has(m.cards[n].i)) return;
  m.up.push(n); if (m.cards[n].z) say(m.cards[n].i); drawMem(); $(`[data-n="${n}"]`)?.focus({ preventScroll: true });
  if (m.up.length < 2) return;
  m.tries++; const [a, b] = m.up.map(x => m.cards[x]);
  if (a.i === b.i) { m.hit.add(a.i); m.up = []; record(a.i, !(m.bad[a.i] > 2)); if (S.set.sfx) Sound.good(); setTimeout(() => { if (mem !== m) return; if (m.hit.size === m.n) { const stars = m.tries <= 10 ? 3 : m.tries <= 15 ? 2 : 1; S.best['match' + S.lv] = Math.max(S.best['match' + S.lv] || 0, stars); keep(); if (S.set.sfx) Sound.win(); ending({ title: 'จับคู่ครบแล้ว', stars, line: `ใช้ไป ${m.tries} ครั้ง สำหรับ ${m.n} คู่`, miss: Object.keys(m.bad).filter(k => m.bad[k] > 2).map(Number), again: startMatch }); } else drawMem(); }, 500); }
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
  const out = !r ? '' : r.busy ? `<p class="note">กำลังฟัง… พูดได้เลย</p>` : r.err ? `<p class="note">${r.err}</p>`
    : `<p class="note">ระบบได้ยินว่า ${zh(r.said)}<br><b>${['ยังไม่ตรง ลองฟังช้าแล้วพูดอีกครั้ง', 'พยางค์ตรงแล้ว แต่ระบบได้ยินเป็นคำพ้องเสียง ลองเน้นวรรณยุกต์อีกนิด', 'ตรงเป๊ะ!'][r.score]}</b></p>`;
  view.innerHTML = `<div class="play">${head(sp.k / sp.ids.length * 100, '<span class="soft">พูดตามเปาจื่อ</span>')}<div class="fc">${big(w)}${contour(w)}<p>${esc(w[TH])}</p><div class="center">${spk(i)}${slowBtn(i)}</div></div>${out}
  <div class="center" style="margin-top:22px">${micOff ? `<p style="flex-basis:100%;text-align:center">${Rec ? 'หน้านี้ใช้ไมโครโฟนไม่ได้' : 'เบราว์เซอร์นี้ตรวจเสียงพูดไม่ได้'} พูดตามแล้วประเมินตัวเองได้เลย</p><button data-act="self" data-ok="0">ยังไม่คล่อง</button><button class="main" data-act="self" data-ok="1">พูดได้แล้ว</button>`
    : `<button class="main" id="mic" data-act="mic" ${r?.busy ? 'disabled' : ''}>${r && !r.busy ? 'พูดอีกครั้ง' : 'กดแล้วพูด'}</button><button data-act="spnext">${r?.score ? 'คำต่อไป' : 'ข้ามคำนี้'}</button>`}</div>
  ${micOff ? '' : '<p class="soft" style="text-align:center;margin-top:14px;font-size:14px">การตรวจใช้ระบบของเบราว์เซอร์ ซึ่งบางตัวส่งเสียงไปประมวลผลที่เซิร์ฟเวอร์ผู้ผลิต และตรวจว่าเป็นคำอะไร ไม่ได้ให้คะแนนวรรณยุกต์</p>'}</div>`;
  if (first && S.set.auto) say(i);
};
const mic = () => {
  const me = sp, i = me.ids[me.k]; Sound.stop();
  try {
    rec = new Rec(); rec.lang = 'zh-CN'; rec.maxAlternatives = 5; rec.interimResults = false; let got = false;
    rec.onresult = e => { got = true; const alt = [...e.results[0]].map(a => a.transcript), sc = alt.map(a => L.heard(WORDS[i], a, READ)), best = Math.max(...sc); if (sp !== me || me.ids[me.k] !== i) return; me.res = { said: alt[sc.indexOf(best)] || alt[0], score: best }; if (best && S.set.sfx) Sound.good(); drawSpeak(); };
    rec.onerror = e => { got = true; if (sp !== me) return; if (/not-allowed|service|audio-capture/.test(e.error)) { micOff = true; me.res = null; } else me.res = { err: e.error === 'no-speech' ? 'ไม่ได้ยินเสียง ลองพูดใกล้ไมค์อีกนิด' : 'ตรวจเสียงไม่สำเร็จ ลองอีกครั้ง' }; drawSpeak(); };
    rec.onend = () => { if (!got && sp === me) { me.res = { err: 'ไม่ได้ยินเสียง ลองพูดอีกครั้ง' }; drawSpeak(); } };
    rec.start(); me.res = { busy: 1 }; drawSpeak();
  } catch { micOff = true; me.res = null; drawSpeak(); }
};
const spNext = ok => {
  const i = sp.ids[sp.k]; if (ok !== null) { record(i, ok); ok ? sp.good++ : sp.miss.push(i); } else sp.miss.push(i);
  sp.k++; sp.res = null; if (sp.k < sp.ids.length) return drawSpeak(true);
  const { good, ids, miss } = sp; S.best['speak' + S.lv] = Math.max(S.best['speak' + S.lv] || 0, good); keep();
  ending({ title: 'ฝึกพูดครบแล้ว', stars: good >= ids.length * .9 ? 3 : good >= ids.length * .6 ? 2 : 1, line: `พูดผ่าน ${good} จาก ${ids.length} คำ`, miss, again: startSpeak });
};

/* ---------- คลังศัพท์ ---------- */
const F = { q: '', lv: '1', tag: '', st: '', n: 40 };
const found = () => {
  const q = F.q.trim(), lat = /[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ]/.test(q) ? L.squash(q) : '', has = /[^\s]/.test(q);
  return WORDS.reduce((a, w, i) => {
    if ((F.lv && w[LV] !== +F.lv) || (F.tag && w[TAG][0] !== F.tag)) return a;
    const p = S.prog[i]; if (F.st === 'new' ? p : F.st === 'on' ? !p || p[0] >= L.MASTER : F.st === 'ok' ? !p || p[0] < L.MASTER : false) return a;
    if (has) { const k = KEYS[i]; if (!(k[0].includes(q) || k[2].includes(q) || (lat && k[1].includes(lat)))) return a; }
    a.push(i); return a;
  }, []);
};
const words = () => {
  const o = (v, cur, l) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`;
  view.innerHTML = `<section class="wrap"><h1>คลังศัพท์ 5,400 คำ</h1><div class="filters"><label><span class="sr">ค้นหา</span><input id="fq" type="search" placeholder="ค้นด้วยตัวจีน พินอิน หรือคำไทย" value="${esc(F.q)}" autocomplete="off"></label>
  <label><span class="sr">ระดับ</span><select id="flv">${o('', F.lv, 'ทุกระดับ')}${[1, 2, 3, 4, 5, 6].map(l => o(String(l), F.lv, 'HSK' + l)).join('')}</select></label>
  <label><span class="sr">ที่มาของคำ</span><select id="ftag">${o('', F.tag, 'ทุกที่มา')}${o('n', F.tag, 'คำใหม่ 3.0')}${o('=', F.tag, 'ระดับเดิม')}${o('u', F.tag, 'ขยับขึ้น')}${o('d', F.tag, 'ย้ายลง')}</select></label>
  <label><span class="sr">สถานะการเรียน</span><select id="fst">${o('', F.st, 'ทุกสถานะ')}${o('new', F.st, 'ยังไม่เรียน')}${o('on', F.st, 'กำลังจำ')}${o('ok', F.st, 'จำแม่น')}</select></label></div><div id="res"></div></section>`;
  results();
};
const results = () => { const a = found(); $('#res').innerHTML = a.length ? `<p class="soft" style="margin-top:16px">พบ ${num(a.length)} คำ เรียงตามหนังสือ แตะที่คำเพื่อดูคำในตระกูลเดียวกัน</p><ul class="list">${a.slice(0, F.n).map(li).join('')}</ul>${a.length > F.n ? '<div class="center"><button class="main" data-act="more">แสดงเพิ่ม</button></div>' : ''}` : `<div class="end" style="padding-top:28px">${chibi('worry', 'down')}<p>ไม่พบคำนี้ ลองพิมพ์พินอินแบบไม่มีวรรณยุกต์ เช่น nihao หรือเปลี่ยนเป็นทุกระดับ</p></div>`; };
const wordDlg = i => {
  const w = WORDS[i], p = S.prog[i], d = $('#word');
  const fam = [...new Set(w[HAN])].map(c => { const a = WORDS.reduce((x, v, j) => (j !== i && v[HAN].includes(c) && v[HAN] !== w[HAN] && x.push(j), x), []); return a.length ? `<h3 style="margin-top:18px">${zh(c)} อยู่ในอีก ${num(a.length)} คำ</h3><div class="fam">${a.slice(0, 8).map(j => `<button data-act="word" data-i="${j}">${zh(WORDS[j][HAN])}<small>${esc(WORDS[j][TH])}</small></button>`).join('')}</div>` : ''; }).join('');
  d.innerHTML = `<div class="row" style="justify-content:space-between"><span class="tag">HSK${w[LV]} · ${tagName(w[TAG])}</span><button class="x" data-act="close" aria-label="ปิด">✕</button></div>${big(w)}<div class="center">${contour(w)}</div><p class="th">${esc(w[TH])}</p><p class="soft" style="text-align:center">${posName(w[POS])}</p><div class="center">${spk(i)}${slowBtn(i)}</div><p class="soft" style="text-align:center;margin-top:10px">${{ w: 'เสียงคนอ่านจริง', s: w[HAN].length > 1 ? 'เสียงคนอ่านทีละพยางค์' : 'เสียงคนอ่านจริง', t: 'เสียงสังเคราะห์' }[CLIPS.src[i]]} · <a href="https://translate.google.com/?sl=zh-CN&tl=th&op=translate&text=${encodeURIComponent(w[HAN])}" target="_blank" rel="noopener">ฟังเทียบใน Google แปลภาษา</a></p>${RISK[i] ? `<p class="note">${riskNote(i)}</p>` : ''}${L.thirdPair(w) ? '<p class="note">เสียง 3 ติดกันสองพยางค์ เวลาพูดจริงพยางค์หน้าจะเปลี่ยนเป็นเสียง 2 แต่พินอินยังเขียนเสียง 3</p>' : ''}<p class="soft" style="margin-top:12px">ที่มา: หนังสือหน้า ${w[PAGE]}${p ? ` · เจอ ${p[2]} ครั้ง ถูก ${p[3]} ครั้ง` : ' · ยังไม่ได้เรียน'}</p>${fam}`;
  if (!d.open) d.showModal(); d.scrollTop = 0; say(i);
};

/* ---------- ความก้าวหน้า ---------- */
let sure = false;
const progress = () => {
  const all = learned(), m = all.filter(i => box(i) >= L.MASTER).length, st = L.streak(S.days, today()), due = dueNow().length;
  const ds = Array.from({ length: 14 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - 13 + k); return [d.getDate(), S.days[L.day(d)] || 0]; }), mx = Math.max(S.set.goal, ...ds.map(d => d[1]));
  const vs = Sound.voices();
  view.innerHTML = `<section class="wrap"><h1>ความก้าวหน้า</h1><div class="stats"><div><b>${num(all.length)}</b>คำที่เคยเรียน</div><div><b>${num(m)}</b>คำที่จำแม่น</div><div><b>${num(st)}</b>วันต่อเนื่อง</div><div><b>${num(due)}</b>คำรอทบทวน</div></div>
  ${due ? `<div class="row" style="margin-top:18px"><button class="main" data-act="review">ทบทวน ${Math.min(20, due)} คำตอนนี้</button></div>` : ''}
  <div class="two"><div><h2>แต่ละระดับ</h2><div class="lvbars">${[1, 2, 3, 4, 5, 6].map(l => { const a = L.levelIdx(WORDS, l), s = a.filter(i => S.prog[i]).length, k = a.filter(i => box(i) >= L.MASTER).length; return `<div><b>HSK${l}</b><span class="bar"><i class="s" style="width:${s / a.length * 100}%"></i><i style="width:${k / a.length * 100}%"></i></span><small>เรียน ${num(s)} แม่น ${num(k)} / ${num(a.length)}</small></div>`; }).join('')}</div>
  <h2 style="margin-top:34px">ข้อที่ตอบถูก 14 วัน</h2><div class="days">${ds.map(([d, v]) => `<div>${v || ''}<i style="height:${v / mx * 100}px"></i>${d}</div>`).join('')}</div></div>
  <div><h2>ตั้งค่า</h2><div class="set"><label>เป้าหมายต่อวัน<select id="sgoal">${[10, 20, 30, 50, 100].map(g => `<option ${g === S.set.goal ? 'selected' : ''} value="${g}">${g} ข้อ</option>`).join('')}</select></label>
  <label>เสียงอ่านภาษาจีน<select id="svoice"><option value="">เสียงในเกม (แนะนำ)</option>${vs.map(v => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === S.set.voice ? 'selected' : ''}>เสียงของเครื่อง: ${esc(v.name)}</option>`).join('')}</select></label><button data-act="test">ทดสอบเสียง ${zh('你好')}</button><p class="soft" id="stest" aria-live="polite"></p>
  <label class="ck"><input type="checkbox" id="sauto" ${S.set.auto ? 'checked' : ''}>อ่านออกเสียงให้อัตโนมัติ</label><label class="ck"><input type="checkbox" id="ssfx" ${S.set.sfx ? 'checked' : ''}>เสียงเอฟเฟกต์ถูก/ผิด</label>
  <p class="soft">ความก้าวหน้าบันทึก<span id="saved">${saved}</span></p><div class="row"><button data-act="tour">ดูคำแนะนำอีกครั้ง</button>${sure ? '<button class="main" data-act="wipe">ยืนยันลบทั้งหมด</button><button data-act="unsure">ไม่ลบ</button>' : '<button class="ghost" data-act="sure">ลบความก้าวหน้า</button>'}</div></div></div></div>
  ${web ? '<div class="two" id="webapp"><div id="wacct"></div><div id="wapp"></div></div>' : ''}</section>`;
  if (web) webapp();
};

/* ---------- บัญชีและแอป (เฉพาะบนเว็บ) ---------- */
const GLOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const gBtn = () => web.chat ? `<p class="note">Google ไม่ให้ล็อกอินในแอป ${web.chat} ${web.chat === 'LINE' ? `<a href="${esc(web.external)}">เปิดในเบราว์เซอร์</a> แล้วลองใหม่` : 'กดเมนูของแอป เลือกเปิดใน Chrome หรือ Safari แล้วลองใหม่'}</p>` : `<button class="gbtn" data-act="signin">${GLOGO}<span>ลงชื่อเข้าใช้ด้วย Google</span></button>`;
const acct = () => { const b = $('#acct'); if (!web) return; b.hidden = false; b.innerHTML = who ? `<i aria-hidden="true">${esc([...who.name][0] || '?')}</i><span>${esc(who.name.split(' ')[0])}</span>` : '<span>ล็อกอิน</span>'; b.setAttribute('aria-label', who ? 'บัญชีของ ' + who.name : 'เข้าสู่ระบบ'); };
const login = () => {
  const d = $('#login'), first = !S.toured;
  d.innerHTML = `${first ? '' : '<div class="row" style="justify-content:flex-end"><button class="x" data-act="lclose" aria-label="ปิด">✕</button></div>'}${chibi('happy', 'wave')}<h2>${first ? 'ยินดีต้อนรับ!' : 'เข้าสู่ระบบ'}</h2><p>ล็อกอินด้วย Gmail แล้วเล่นต่อได้จากทุกเครื่อง ความก้าวหน้าไม่หาย</p>${web.error() ? `<p class="note" role="alert">${esc(web.error())}</p>` : ''}${gBtn()}<button class="ghost" data-act="guest">เล่นโดยไม่ล็อกอิน</button><p class="soft"><a href="privacy.html">เกมเก็บข้อมูลอะไรบ้าง</a></p>`;
  if (!d.open) d.showModal();
};
const webapp = async () => {
  const A = $('#wacct'); if (!A) return;
  A.innerHTML = `<h2>บัญชี</h2><div class="set">${who ? `<p><b>${esc(who.name)}</b><br><span class="soft">${esc(who.email)}</span></p><button data-act="signout">ออกจากระบบ</button>` : `<p class="soft">ล็อกอินแล้วเล่นต่อได้จากทุกเครื่อง</p>${gBtn()}`}<p class="soft"><a href="privacy.html">ความเป็นส่วนตัว</a></p></div>`;
  const have = await pwa.have(), P = $('#wapp'); if (!P) return;
  const inst = pwa.installed() ? '<p class="soft">ติดตั้งเป็นแอปในเครื่องนี้แล้ว</p>' : pwa.can() ? '<button class="main" data-act="install">ติดตั้งลงเครื่อง</button>'
    : pwa.ios ? '<p class="note">iPhone/iPad: เปิดหน้านี้ใน Safari กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”</p>' : '<p class="note">Android: เปิดหน้านี้ใน Chrome กดเมนู ⋮ แล้วเลือก “เพิ่มลงในหน้าจอหลัก” หรือ “ติดตั้งแอป”</p>';
  P.innerHTML = `<h2>แอปในเครื่อง</h2><div class="set">${inst}${pwa.ok ? `<p>เก็บเสียงไว้เล่นตอนไม่มีเน็ต</p><div class="offs">${[1, 2, 3, 4, 5, 6].map(l => { const mb = (CLIPS.packs.filter(p => p[0].startsWith('h' + l + '-')).reduce((s, p) => s + p[2].reduce((x, y) => x + y, 0) * 96, 0) / 1e6).toFixed(1), b = pwa.busy() === l;
    return `<button data-act="${have[l] ? 'offdel' : 'offget'}" data-l="${l}" aria-pressed="${!!have[l]}" ${pwa.busy() ? 'disabled' : ''}><b>HSK${l}</b><small>${b ? Math.round(pwa.part() * 100) + '%' : have[l] ? 'เก็บแล้ว แตะเพื่อลบ' : mb + ' MB'}</small></button>`; }).join('')}</div><p class="soft" id="offmsg" role="status"></p>` : ''}</div>`;
};

/* ---------- ที่มา ---------- */
const about = () => {
  const c = f => WORDS.filter(f).length;
  view.innerHTML = `<section class="wrap prose"><h1>ที่มาและข้อจำกัด</h1>
  <h2>เนื้อหา</h2><p>ศัพท์ พินอิน ชนิดคำ และคำแปลทั้ง 5,400 คำ มาจากหนังสือ “ศัพท์ HSK 1–6 ระบบ 3.0” ที่พี่บอส - คายตะขาบดาต้า แจกฟรี ทุกคำบอกเลขหน้าไว้ให้เปิดเทียบ เจ้าของอนุญาตให้แชร์ แต่ขอไม่ให้นำไปขาย (หน้า 2) <a href="https://drive.google.com/file/d/1dHBWMYq57Nelb8Vv9HSuKr-EaHD4nP87/view">เปิดหนังสือต้นฉบับ</a></p>
  <p>ตรวจจำนวนเทียบกับที่หนังสือพิมพ์ไว้แล้วตรงกัน: คำใหม่ ${num(c(w => w[TAG] === 'n'))} คำ (หน้า 5) และอักษรจีนไม่ซ้ำ ${num(new Set(WORDS.map(w => w[HAN]).join('')).size)} ตัว (หน้า 6) จำนวนสะสม 300 / 500 / 1,000 / 2,000 / 3,600 / 5,400 คำ ตรงกับสรุปหลักสูตร HSK 3.0 ฉบับปรับปรุงที่ <a href="https://studycli.org/hsk/the-new-hsk/">CLI</a> เผยแพร่ ส่วนวันเริ่มใช้สอบจริงแต่ละแหล่งยังบอกไม่ตรงกัน ให้ตรวจกับ <a href="https://www.chinesetest.cn">chinesetest.cn</a></p>
  <h2>คำแปลที่แก้จากต้นฉบับ</h2><p>หนังสือช่วง HSK6 พิมพ์สระอำตกใน ${ERRATA.length} คำ เกมนี้แก้ให้แล้วดังนี้</p><div class="scroll"><table><thead><tr><th>คำ</th><th>ในหนังสือ</th><th>แก้เป็น</th><th>หน้า</th></tr></thead><tbody>${ERRATA.map(e => `<tr><td>${zh(e[0])}</td><td>${esc(e[1])}</td><td>${esc(e[2])}</td><td>${e[3]}</td></tr>`).join('')}</tbody></table></div>
  <h2>หลักการฝึก</h2><ul><li>ให้ตอบคำถามแทนการอ่านซ้ำ: การทดสอบตัวเองช่วยให้จำได้นานกว่าการอ่านซ้ำ <a href="https://doi.org/10.1111/j.1467-9280.2006.01693.x">Roediger & Karpicke, 2006</a></li><li>ทบทวนแบบเว้นช่วง: งานทบทวนวรรณกรรมพบว่าการกระจายเวลาฝึกช่วยให้จำคำได้ดีกว่าฝึกรวด <a href="https://doi.org/10.1037/0033-2909.132.3.354">Cepeda และคณะ, 2006</a></li><li>เกมวรรณยุกต์: ผู้เรียนชาวอเมริกันแยกเสียงวรรณยุกต์จีนได้ดีขึ้นหลังฝึกฟัง <a href="https://doi.org/10.1121/1.428217">Wang และคณะ, 1999</a> (ไม่ใช่กลุ่มผู้พูดภาษาไทย ผลกับคนไทยอาจต่างไป)</li></ul>
  <p>ระยะทบทวน 1, 2, 4, 7, 15, 30 วัน เกณฑ์ “จำแม่น” (ผ่าน ${L.MASTER} รอบ) เกณฑ์ดาว และการแบ่งด่านละ 10 คำ เป็นค่าที่ออกแบบเอง ไม่ได้มาจากงานวิจัยโดยตรง</p>
  <h2>เสียงอ่าน</h2><ul><li>${num(c((w, i) => Sound.human(i)))} คำเป็นเสียงคนอ่านจริง จากคลังเปิด <a href="https://github.com/hugolpz/audio-cmn">Audio-CMN</a> (CC BY-SA 4.0, 2015) โดย Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez เราตัดช่วงเงียบ ปรับความดัง และรวมไฟล์ใหม่ ไฟล์เสียงชุดนี้จึงใช้สัญญาอนุญาต <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> เช่นกัน</li><li>อีก ${num(c((w, i) => !Sound.human(i)))} คำที่คลังไม่มี หรือเป็นคำที่อ่านได้หลายแบบ ใช้เสียงสังเคราะห์จาก <a href="https://github.com/myshell-ai/MeloTTS">MeloTTS</a> (MIT) โดยกำหนดเสียงตามพินอินในหนังสือ กดดูคำในคลังศัพท์จะบอกว่าเป็นเสียงแบบไหน</li><li>ตรวจไฟล์เสียงด้วยโปรแกรมรู้จำเสียงพูด ยังไม่ได้ให้ผู้สอนฟังตรวจทีละคำ</li><li>เกมพูดตรวจได้ว่าเบราว์เซอร์ได้ยินเป็นคำอะไร แต่ไม่ได้วัดความแม่นของวรรณยุกต์</li></ul></section>`;
};

/* ---------- น้องเปาจื่อแนะนำ ---------- */
const TOUR = [
  ['home', '', 'open', 'wave', 'สวัสดี เราเปาจื่อ!', 'ชื่อเราเขียนว่า 包子 แปลว่าซาลาเปา เป็นคำใน HSK1 ด้วยนะ เดี๋ยวพาดูรอบ ๆ แป๊บเดียว'],
  ['home', '#levels', 'wink', 'point', 'เลือกระดับก่อน', 'มือใหม่เริ่มที่ HSK1 ถ้าเคยเรียนแล้วกระโดดไประดับที่พอดีมือได้เลย'],
  ['home', '#path', 'open', 'book', 'ซาลาเปาหนึ่งลูกคือหนึ่งด่าน', 'ด่านละ 10 คำ ดูการ์ดคำใหม่ก่อน แล้วค่อยตอบ ข้อที่ผิดจะวนกลับมาจนกว่าจะได้'],
  ['home', '', 'star', 'cheer', 'ทุกคำมีเสียงอ่าน', 'กดปุ่มลำโพงเพื่อฟัง หรือกด “ฟังช้า” ลองเปิดเสียงเครื่องแล้วกดปุ่มนี้ดู', 1],
  ['games', '#games', 'happy', 'point', 'เบื่อเมื่อไรมาห้องเกม', 'มี 6 เกม ฝึกอ่าน ฟัง วรรณยุกต์ ต่อคำ และพูด ทุกคำตอบนับเข้าความก้าวหน้าเหมือนกัน'],
  ['progress', '.stats', 'open', 'book', 'เราจำแทนให้ว่าต้องทวนเมื่อไร', 'คำที่ตอบถูกจะเว้นช่วงนานขึ้น คำที่ผิดจะกลับมาพรุ่งนี้ ติดตรงไหนกด “ถามเปาจื่อ” มุมขวาบนได้เสมอ'],
];
const HELP = {
  home: ['เริ่มตรงไหนดี', 'กดปุ่มเขียวเพื่อเล่นด่านถัดไป ถ้ามีปุ่มทบทวนให้ทำก่อน แล้วค่อยเรียนคำใหม่'],
  games: ['เลือกชุดคำก่อนเล่น', '“คำที่เรียนแล้ว” เหมาะกับการทวน “ทั้งระดับ” ท้าทายกว่าเพราะมีคำที่ยังไม่เคยเห็น'],
  words: ['ค้นได้สามแบบ', 'พิมพ์ตัวจีน พินอินไม่ต้องใส่วรรณยุกต์ หรือคำไทยก็ได้ แตะคำเพื่อดูคำอื่นที่ใช้อักษรเดียวกัน'],
  progress: ['อ่านกราฟยังไง', 'สีส้มคือคำที่เคยเรียน สีเขียวคือคำที่จำแม่นแล้ว เปลี่ยนเป้าต่อวันและเสียงอ่านได้ทางขวา'],
  about: ['อยากเช็กของจริง', 'ทุกคำมีเลขหน้าในหนังสือ เปิดต้นฉบับเทียบได้เลย'],
  play: ['เล่นด้วยคีย์บอร์ดได้', 'กด 1–4 เลือกคำตอบ กด Space ฟังซ้ำ กด Enter ไปต่อ'],
};
let ti = -1;
const spot = s => { document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot')); if (s) { const e = $(s); e?.classList.add('spot'); if (e) scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - 90), behavior: calm.matches ? 'auto' : 'smooth' }); } else scrollTo(0, 0); };
const closeTour = () => { ti = -1; $('#tour').hidden = true; document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot')); };
const bubble = (m, p, h, b, foot) => { const el = $('#tour'); el.innerHTML = `${chibi(m, p)}<div class="bubble"><h3>${h}</h3><p>${b}</p>${foot}</div>`; el.hidden = false; $('.main', el)?.focus({ preventScroll: true }); };
const tour = n => {
  if (n >= TOUR.length) { closeTour(); S.toured = true; keep(); return go('home'); }
  const [r, s, m, p, h, b, snd] = TOUR[n]; if (cur() !== r) { ti = n; location.hash = r; route(); }
  ti = n; bubble(m, p, h, b, `<div class="row"><span class="soft">${n + 1} / ${TOUR.length}</span><span class="row">${snd ? `<button data-act="test">ฟัง ${zh('你好')}</button>` : ''}<button data-act="skip">ข้าม</button><button class="main" data-act="tnext">${n + 1 === TOUR.length ? 'เริ่มเรียน' : 'ต่อไป'}</button></span></div>`);
  spot(s);
};
const help = () => { if (!$('#tour').hidden) return closeTour(); const k = document.body.classList.contains('playing') ? 'play' : cur(), [h, b] = HELP[k]; bubble('wink', 'point', h, b, `<div class="row">${k === 'play' ? '<span></span>' : '<button data-act="tour">พาทัวร์ทั้งหมด</button>'}<button class="main" data-act="skip">เข้าใจแล้ว</button></div>`); };

/* ---------- เส้นทางและเหตุการณ์ ---------- */
const PAGES = { home, games, words, progress, about }, NAV = [['home', 'เรียน'], ['games', 'เกม'], ['words', 'คลังศัพท์'], ['progress', 'ความก้าวหน้า'], ['about', 'ที่มา']];
const cur = () => { const h = location.hash.slice(1); return PAGES[h] ? h : 'home'; };
const route = () => { quit(); if (ti < 0) closeTour(); if ($('#word').open) $('#word').close(); const c = cur(); $('#nav').innerHTML = NAV.map(([k, l]) => `<a href="#${k}" ${k === c ? 'aria-current="page"' : ''}>${l}</a>`).join(''); PAGES[c](); voiceNote(); scrollTo(0, 0); };
const go = h => { if (location.hash === '#' + h || (!location.hash && h === 'home')) route(); else location.hash = h; };
const SNOTE = { blocked: 'เบราว์เซอร์ยังไม่ให้เล่นเสียง แตะปุ่มลำโพงอีกครั้ง', fail: 'โหลดไฟล์เสียงไม่ได้ เช็กอินเทอร์เน็ตแล้วแตะลำโพงอีกครั้ง' };
const voiceNote = () => { $('#vn')?.remove(); const t = SNOTE[Sound.state()]; if (t) document.body.insertAdjacentHTML('beforeend', `<p id="vn" role="status">${t}</p>`); };
Sound.onChange(voiceNote);

const ACT = {
  say: d => say(+d.i, d.slow === '1'), help, tour: () => tour(0), tnext: () => tour(ti + 1), skip: () => { if (ti >= 0) { S.toured = true; keep(); } closeTour(); },
  test: async () => { const o = $('#stest'); if (o) o.textContent = 'กำลังโหลดเสียง…'; await say(HELLO); if (o) o.textContent = SNOTE[Sound.state()] || 'เล่นแล้ว ถ้าไม่ได้ยิน ให้เพิ่มเสียงเครื่อง ปิดโหมดเงียบ และดูว่าต่อหูฟังหรือบลูทูธอยู่ไหม'; }, lv: d => { S.lv = +d.l; keep(); const y = scrollY; PAGES[cur()](); voiceNote(); scrollTo(0, y); $(`[data-act=lv][data-l="${d.l}"]`)?.focus({ preventScroll: true }); }, scope: d => { scope = d.s; games(); voiceNote(); },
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
  install: () => pwa.install(), offget: async d => { if (await pwa.save(+d.l) === false) { const m = $('#offmsg'); if (m) m.textContent = 'โหลดไม่ครบ เช็กอินเทอร์เน็ตหรือพื้นที่ว่าง แล้วแตะอีกครั้ง'; } }, offdel: d => pwa.drop(+d.l),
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
  else if (id === 'sgoal') S.set.goal = +value; else if (id === 'svoice') { S.set.voice = value; ACT.test(); } else if (id === 'sauto') S.set.auto = checked; else if (id === 'ssfx') S.set.sfx = checked; else return;
  if (id[0] === 'f') { F.n = 40; results(); } else keep();
});
addEventListener('hashchange', () => { if (ti >= 0 && TOUR[ti][0] === cur() && !$('#tour').hidden) return; closeTour(); route(); });
route(); acct();
if (web) {
  let first = true;
  const sync = u => { enter(u); if (first) { first = false; if (web.error()) login(); else if (!S.toured) u ? tour(0) : login(); } else if (web.error()) login(); if (cur() === 'progress' && !run) webapp(); };
  web.onChange(sync);
  pwa.onChange(webapp);
  addEventListener('online', () => who && pull());
  document.addEventListener('visibilitychange', () => { if (who) document.hidden ? flush() : pull(); });
} else if (!S.toured) tour(0);
}
