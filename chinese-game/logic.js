// กฎของเกม: ไม่มี DOM ในไฟล์นี้ ทดสอบด้วย tests/chinese-game.test.mjs
const L = (() => {
  const LV = 0, HAN = 1, PIN = 2, SYL = 3, POS = 4, TH = 5, TAG = 6, PAGE = 7;
  const UNIT = 10;                         // คำต่อด่าน
  const GAP = [0, 1, 2, 4, 7, 15, 30];     // วันเว้นก่อนทบทวนของกล่อง 0–6
  const MASTER = 4;                        // กล่องที่ถือว่า "จำแม่น"
  const MARK = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };

  const shuffle = (a, r = Math.random) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const tone = s => { for (const c of s.normalize('NFD')) if (MARK[c]) return MARK[c]; return 5; };
  const plain = s => s.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g, '').normalize('NFC').toLowerCase();
  const squash = s => plain(s).replace(/ü/g, 'v').replace(/[^a-z]/g, '');
  const syl = w => w[SYL].split(' ');
  const tones = w => syl(w).map(tone);

  // ความหมายย่อยของคำแปล: ตัดข้อความในวงเล็บออกก่อน ถ้าเหลือว่างใช้ทั้งก้อน
  const senses = t => {
    const out = t.replace(/\([^)]*\)/g, ' ').split(/[\s/]+/).filter(Boolean);
    return out.length ? out : [t];
  };
  // สองคำแปลใกล้กันจนเป็นตัวเลือกคู่กันไม่ได้
  const clash = (a, b) => {
    const A = senses(a), B = senses(b);
    return A.some(x => B.some(y => x === y || (x.length > 2 && y.includes(x)) || (y.length > 2 && x.includes(y))));
  };

  // ความหมายอังกฤษ: แยกด้วย ; หรือ , ตัดวงเล็บและคำนำหน้า ถ้าคำหนึ่งอยู่ในอีกคำแบบเต็มคำถือว่าใกล้กัน
  const sensesEn = t => {
    const cut = s => s.toLowerCase().split(/[;,]+/).map(x => x.replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(to be|to|an?|the) /, '')).filter(Boolean);
    const out = cut(t.replace(/\([^)]*\)/g, ' ')); return out.length ? out : cut(t);
  };
  const clashEn = (a, b) => {
    const A = sensesEn(a), B = sensesEn(b), has = (x, y) => y.length > 2 && ` ${x} `.includes(` ${y} `);
    return A.some(x => B.some(y => x === y || has(x, y) || has(y, x)));
  };
  // คำที่ i กับ j ใกล้กันเกินไปไหม โหมดอังกฤษ (ส่ง en มา) ตรวจทั้งสองภาษา
  const same = (W, i, j, en) => clash(W[i][TH], W[j][TH]) || (!!en && clashEn(en[i], en[j]));

  // ด่าน k หยิบคำแบบเว้นช่วง คำที่พินอินติดกันจึงไม่กองอยู่ด่านเดียว
  const levelIdx = (W, lv) => W.reduce((a, w, i) => (w[LV] === lv && a.push(i), a), []);
  const unitCount = (W, lv) => Math.ceil(levelIdx(W, lv).length / UNIT);
  const unit = (W, lv, k) => { const a = levelIdx(W, lv), n = Math.ceil(a.length / UNIT); return a.filter((_, j) => j % n === k); };

  // เสียงสังเคราะห์อ่านอักษรเดี่ยวที่มีหลายเสียงผิดได้ จึงไม่ใช้ในโจทย์ฟัง
  const riskyAudio = W => {
    const byChar = new Map(), byWord = new Map();
    W.forEach(w => {
      const s = syl(w);
      [...w[HAN]].forEach((c, i) => { if (!byChar.has(c)) byChar.set(c, new Set()); if (tone(s[i]) !== 5 || w[HAN].length === 1) byChar.get(c).add(s[i].toLowerCase()); });
      if (!byWord.has(w[HAN])) byWord.set(w[HAN], new Set()); byWord.get(w[HAN]).add(w[PIN].toLowerCase());
    });
    return W.map(w => w[PIN].includes('/') || byWord.get(w[HAN]).size > 1 || (w[HAN].length === 1 && byChar.get(w[HAN]).size > 1));
  };
  // เสียงสามติดกัน: เสียงจริงเปลี่ยนเป็นเสียงสอง จึงไม่ใช้ในเกมวรรณยุกต์
  const thirdPair = w => tones(w).some((t, i, a) => t === 3 && a[i + 1] === 3);

  // ตัวเลือกหลอก n ตัว: ต่างตัวจีน ต่างเสียง ความหมายไม่ทับ เลือกชนิดคำและความยาวใกล้กันก่อน
  const decoys = (W, i, pool, n, r = Math.random, en = null) => {
    const w = W[i], got = [];
    const ok = j => j !== i && W[j][HAN] !== w[HAN] && squash(W[j][PIN]) !== squash(w[PIN]) && !same(W, i, j, en)
      && got.every(g => W[g][HAN] !== W[j][HAN] && !same(W, g, j, en));
    const cand = shuffle(pool, r);
    const near = j => (W[j][POS] === w[POS] ? 0 : 1) + (W[j][HAN].length === w[HAN].length ? 0 : 1);
    for (let d = 0; d < 3 && got.length < n; d++) for (const j of cand) { if (got.length >= n) break; if (near(j) === d && !got.includes(j) && ok(j)) got.push(j); }
    return got;
  };

  // วันที่ตามเครื่องผู้ใช้
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayNo = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };

  // ทบทวนแบบเว้นช่วง: rec = [กล่อง, วันครบกำหนด, เจอกี่ครั้ง, ถูกกี่ครั้ง]
  const grade = (rec, ok, today) => {
    let [box, due, seen, right] = rec || [0, today, 0, 0];
    seen++; if (ok) right++;
    if (!ok) { box = 1; due = today + 1; }
    else if (today >= due) { box = Math.min(box + 1, GAP.length - 1); due = today + GAP[box]; }
    return [box, due, seen, right];
  };
  const streak = (days, today) => { let n = 0, t = dayNo(today); const has = new Set(Object.keys(days).filter(k => days[k] > 0).map(dayNo)); if (!has.has(t)) t--; while (has.has(t)) { n++; t--; } return n; };

  // รวมความก้าวหน้าจากสองเครื่อง
  const merge = (a, b) => {
    if ((a.reset || 0) !== (b.reset || 0)) return (a.reset || 0) > (b.reset || 0) ? a : b;
    const max = (x = {}, y = {}) => { const o = { ...x }; for (const k in y) o[k] = Math.max(o[k] || 0, y[k]); return o; };
    const prog = { ...a.prog }; for (const k in b.prog) if (!prog[k] || b.prog[k][2] > prog[k][2]) prog[k] = b.prog[k];
    return { ...a, prog, units: max(a.units, b.units), days: max(a.days, b.days), best: max(a.best, b.best) };
  };

  // ตรวจเสียงพูด: ตรงตัว = 2, พยางค์ตรงแต่เป็นคำพ้องเสียง = 1, ไม่ตรง = 0
  const readings = W => { const m = new Map(); W.forEach(w => syl(w).forEach((s, i) => { const c = w[HAN][i]; if (!m.has(c)) m.set(c, new Set()); m.get(c).add(plain(s)); })); return m; };
  const heard = (w, said, map) => {
    const t = said.replace(/[^\u4e00-\u9fff]/g, '');
    if (!t) return 0;
    if (t.includes(w[HAN])) return 2;
    const s = syl(w).map(plain), c = [...t];
    for (let o = 0; o + s.length <= c.length; o++) if (s.every((p, i) => map.get(c[o + i])?.has(p) || (p === 'r' && c[o + i] === '儿'))) return 1;
    return 0;
  };

  return { LV, HAN, PIN, SYL, POS, TH, TAG, PAGE, UNIT, GAP, MASTER, shuffle, tone, plain, squash, syl, tones, senses, clash, sensesEn, clashEn, same, levelIdx, unitCount, unit, riskyAudio, thirdPair, decoys, day, dayNo, grade, streak, merge, readings, heard };
})();
