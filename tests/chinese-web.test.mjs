/* เกมภาษาจีนฉบับเว็บ: การประกอบไฟล์ การแยกข้อมูลผู้ใช้ และกติกาตารางในฐานข้อมูล */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { buildChinese } from '../scripts/build-chinese.mjs';

const root = new URL('../', import.meta.url), src = f => readFileSync(new URL(f, root), 'utf8');

test('web build: every file the page and the offline cache need exists', () => {
  const dir = mkdtempSync(join(tmpdir(), 'baozi-')), out = pathToFileURL(dir + '/chinese/');
  try {
    const r = buildChinese(out), html = readFileSync(new URL('index.html', out), 'utf8'), sw = readFileSync(new URL('sw.js', out), 'utf8');
    assert.equal(r.packs, 108);
    for (const f of r.shell) assert.ok(existsSync(new URL(f === './' ? 'index.html' : f.split('?')[0], out)), f);
    const at = f => html.indexOf(f);
    for (const f of ['supabase.js', 'account.js', 'pwa.js']) assert.ok(at(f) > 0 && at(f) < at('app.js?v='), f + ' loads before app.js');
    assert.match(html, /<footer[^]*href="privacy\.html"/, 'home page links the privacy policy');
    assert.ok(!/__(BUILD|SHELL|AUDIO)__/.test(sw)); new vm.Script(sw);
    assert.match(readFileSync(new URL('audio/index.js', out), 'utf8'), new RegExp(`CLIPS\\.v = '${r.audio}'`));
    assert.ok(sw.includes(`AUDIO_V = '${r.audio}'`), 'offline cache and player use the same audio version');
    for (const i of JSON.parse(readFileSync(new URL('manifest.webmanifest', out), 'utf8')).icons) assert.ok(existsSync(new URL(i.src, out)), i.src);
    assert.ok(!existsSync(new URL('README-TH.md', out)) && !existsSync(new URL('web', out)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the plain game page stays free of account code', () => assert.ok(!/supabase|account\.js|manifest/.test(src('chinese-game/index.html'))));

test('account: its own Supabase project, never the hotel game one', () => {
  const a = src('chinese-game/web/account.js'), h = src('src/net/classroom.js');
  const [, url, key] = a.match(/const URL_ = '([^']*)', KEY = '([^']*)'/);
  assert.equal(!!url, !!key, 'URL and key are filled in together');
  if (url) { assert.match(url, /^https:\/\/\w+\.supabase\.co$/); assert.match(key, /^sb_publishable_/); }
  assert.ok(!url || !h.includes(url));
  assert.notEqual(a.match(/storageKey: '([^']+)'/)[1], h.match(/storageKey: '([^']+)'/)[1]);
  assert.ok(!/service_role|sb_secret/.test(a));
});

test('chinese_progress: row-level security, own row only, no anonymous users', () => {
  const s = src('chinese-game/supabase/setup.sql');
  assert.match(s, /enable row level security/); assert.match(s, /revoke all on public\.chinese_progress from anon/);
  const p = s.slice(s.indexOf('create policy'), s.indexOf('create or replace'));
  assert.equal(p.match(/user_id = \(select auth\.uid\(\)\)/g).length, 2); assert.equal(p.match(/is_anonymous/g).length, 2);
});
