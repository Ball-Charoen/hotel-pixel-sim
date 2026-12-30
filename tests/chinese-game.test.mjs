// เกมภาษาจีนแยกโฟลเดอร์ (chinese-game/) ไม่เกี่ยวกับเกมโรงแรม: ตรวจข้อมูลจากหนังสือและกฎของเกม
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = f => readFileSync(new URL('../chinese-game/' + f, import.meta.url), 'utf8');
const { WORDS, EN, ERRATA, L } = new Function(src('words.js') + src('words-en.js') + src('logic.js') + 'return { WORDS, EN, ERRATA, L };')();
const at = (h, p) => WORDS.findIndex(w => w[1] === h && (!p || w[2] === p));

test('word counts match the book', () => {
  assert.equal(WORDS.length, 5400);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(l => L.levelIdx(WORDS, l).length), [300, 200, 500, 1000, 1600, 1800]);
  assert.equal(WORDS.filter(w => w[6] === 'n').length, 2175);            // หน้า 5
  assert.equal(new Set(WORDS.map(w => w[1]).join('')).size, 1940);       // หน้า 6
});
test('every word is complete and has one pinyin syllable per character', () => {
  for (const w of WORDS) {
    assert.ok(w[1] && w[2] && w[5] && w[7] >= 10 && w[7] <= 134, w[1]);
    assert.equal(L.syl(w).length, [...w[1]].length, w[1]);
    assert.ok(!/[\ue000-\uf8ff\ufffd]| {2}/.test(w[5]), w[1]);
  }
});
test('Thai vowels lost in the PDF text layer are restored', () => {
  const th = h => WORDS[at(h)][5];
  assert.equal(th('水'), 'น้ำ'); assert.equal(th('低'), 'ต่ำ'); assert.equal(th('带领'), 'นำ พาไป'); assert.equal(th('资产'), 'สินทรัพย์');
  for (const [h, , fixed] of ERRATA) assert.ok(WORDS.some(w => w[1] === h && w[5] === fixed), h);
});
test('units cover each level exactly once, ten words each', () => {
  for (let l = 1; l <= 6; l++) {
    const all = []; for (let k = 0; k < L.unitCount(WORDS, l); k++) { const u = L.unit(WORDS, l, k); assert.equal(u.length, 10); all.push(...u); }
    assert.deepEqual(all.sort((a, b) => a - b), L.levelIdx(WORDS, l));
  }
});
test('every word gets three decoys that are not also correct', () => {
  WORDS.forEach((w, i) => {
    const d = L.decoys(WORDS, i, L.levelIdx(WORDS, w[0]), 3); assert.equal(d.length, 3, w[1]);
    for (const j of d) { assert.ok(!L.clash(w[5], WORDS[j][5]), w[1] + WORDS[j][1]); assert.notEqual(L.squash(w[2]), L.squash(WORDS[j][2])); assert.notEqual(w[1], WORDS[j][1]); }
  });
});
test('English meanings: one short entry per word, English only, credited', () => {
  assert.equal(EN.length, WORDS.length);
  EN.forEach((e, i) => { assert.ok(e && e === e.trim() && e.length <= 48, WORDS[i][1] + ': ' + e); assert.match(e, /^[\x20-\x7eé]+$/, WORDS[i][1] + ': ' + e); assert.ok(!/variant of|surname [A-Z]|\[|\bsb\b|\bsth\b/.test(e), WORDS[i][1] + ': ' + e); });
  for (const [h, m] of [['水', 'water'], ['猫', 'cat'], ['资产', 'assets'], ['新能源', 'new energy']]) assert.ok(EN[at(h)].includes(m), h + ': ' + EN[at(h)]);
  assert.ok(EN[at('只', 'zhǐ')].includes('only'));
  assert.match(src('words-en.js'), /CC-CEDICT[^]*CC BY-SA 4\.0/);
});
test('every row of screen text has an English partner', () => {
  const pair = name => { const code = src('app.js').match(new RegExp(`const ${name} = \\(\\) => (tr\\([^]*?\\n[\\]}]\\);)`))[1]; return new Function('tr', 'return ' + code)((th, en) => [th, en]); };
  for (const name of ['GAMES', 'TOUR', 'HELP']) { const [th, en] = pair(name); assert.deepEqual(Object.keys(en), Object.keys(th), name); assert.ok(!/[ก-๙]/.test(JSON.stringify(en)), name); if (Array.isArray(th)) th.forEach((r, i) => assert.equal(en[i][0], r[0], name)); }
  for (const f of ['index.html', '../scripts/build-chinese.mjs']) for (const [, v] of src(f).matchAll(/data-en(?:-label|-href)?="([^"]*)"/g)) assert.ok(v && !/[ก-๙]/.test(v), v);
});
test('English mode: three decoys whose meaning does not overlap in either language', () => {
  assert.ok(L.clashEn('to look; to see', 'to see a doctor')); assert.ok(L.clashEn('a book', 'book (classifier)')); assert.ok(!L.clashEn('cat', 'category'));
  WORDS.forEach((w, i) => {
    const d = L.decoys(WORDS, i, L.levelIdx(WORDS, w[0]), 3, Math.random, EN); assert.equal(d.length, 3, w[1]);
    for (const j of d) { assert.ok(!L.clashEn(EN[i], EN[j]), w[1] + WORDS[j][1]); assert.ok(!L.clash(w[5], WORDS[j][5]), w[1] + WORDS[j][1]); }
  });
});
test('tones, search spelling and risky audio', () => {
  assert.deepEqual(L.tones(WORDS[at('你好')]), [3, 3]); assert.ok(L.thirdPair(WORDS[at('你好')]));
  assert.deepEqual(L.tones(WORDS[at('爸爸')]), [4, 5]);
  assert.equal(L.squash('lǜchá'), 'lvcha'); assert.equal(L.squash('nǐ hǎo'), 'nihao');
  const risk = L.riskyAudio(WORDS); assert.ok(risk[at('还')]); assert.ok(!risk[at('水')]);
});
test('spaced review: correct answers move out, same-day repeats do not, mistakes come back tomorrow', () => {
  let r = L.grade(null, true, 100); assert.deepEqual(r, [1, 101, 1, 1]);
  r = L.grade(r, true, 100); assert.deepEqual(r, [1, 101, 2, 2]);
  r = L.grade(r, true, 101); assert.deepEqual(r, [2, 103, 3, 3]);
  r = L.grade(r, false, 103); assert.deepEqual(r, [1, 104, 4, 3]);
});
test('streak and merge between devices', () => {
  assert.equal(L.streak({ '2026-12-28': 3, '2026-12-27': 1, '2026-12-25': 9 }, '2026-12-29'), 2);
  assert.equal(L.streak({ '2026-12-31': 1, '2027-01-01': 1 }, '2027-01-01'), 2);
  const a = { prog: { 1: [1, 5, 2, 2] }, units: { '1-0': 2 }, days: {}, best: {}, reset: 0 }, b = { prog: { 1: [2, 9, 4, 4], 2: [1, 5, 1, 1] }, units: { '1-0': 3 }, days: { x: 1 }, best: {}, reset: 0 };
  const m = L.merge(a, b); assert.deepEqual(m.prog, b.prog); assert.equal(m.units['1-0'], 3);
  assert.deepEqual(L.merge({ ...a, prog: {}, reset: 9 }, b).prog, {});
});
test('speech check: exact word, homophone, wrong word', () => {
  const m = L.readings(WORDS), w = WORDS[at('是')];
  assert.equal(L.heard(w, '是。', m), 2); assert.equal(L.heard(w, '事', m), 1); assert.equal(L.heard(w, '水', m), 0); assert.equal(L.heard(w, 'shi', m), 0);
});
test('every word has one audio clip and a lesson needs one file only', () => {
  const C = new Function(src('audio/index.js') + 'return CLIPS;')(), where = [];
  assert.match(C.src, /^[wst]{5400}$/);
  for (const [name, ids, len] of C.packs) {
    const b = readFileSync(new URL(`../chinese-game/audio/${name}.mp3`, import.meta.url));
    assert.equal(ids.length, len.length);
    assert.ok(b.length >= 96 * len.reduce((a, x) => a + x, 0), name);   // 96 ไบต์ต่อเฟรม
    let p = 0;
    ids.forEach((i, k) => {
      assert.equal(where[i], undefined, WORDS[i][1]); where[i] = name;
      assert.equal(b[p * 96], 0xff, WORDS[i][1]);                        // เริ่มตรงหัวเฟรม MP3
      assert.ok(len[k] * .024 > .3 && len[k] * .024 < 4, WORDS[i][1] + ' ' + len[k] * .024); p += len[k];
    });
  }
  assert.equal(where.filter(Boolean).length, 5400);
  for (let lv = 1; lv <= 6; lv++) for (let k = 0; k < L.unitCount(WORDS, lv); k++) assert.equal(new Set(L.unit(WORDS, lv, k).map(i => where[i])).size, 1);
});
