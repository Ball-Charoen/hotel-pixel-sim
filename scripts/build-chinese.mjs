/* Copy chinese-game/ into dist/chinese/ and add what only the web version needs: account, installable app, offline cache.
   The same source without web/ still runs as the claude.ai artifact and from a plain file. */
import { cpSync, readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export function buildChinese(out) {
  const root = new URL('../', import.meta.url), game = new URL('chinese-game/', root), at = f => new URL(f, out);
  const hash = (...b) => { const h = createHash('sha256'); b.forEach(x => h.update(x)); return h.digest('hex').slice(0, 10); };
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  cpSync(game, out, { recursive: true, filter: s => !/(README-TH\.md|[\\/]web|[\\/]supabase)$/.test(s) });
  cpSync(new URL('web/', game), out, { recursive: true });
  cpSync(new URL('node_modules/@supabase/supabase-js/dist/umd/supabase.js', root), at('supabase.js'));

  const packs = readdirSync(at('audio/')).filter(f => f.endsWith('.mp3')).sort();
  const audio = hash(...packs.map(f => readFileSync(at('audio/' + f))));
  writeFileSync(at('audio/index.js'), readFileSync(at('audio/index.js'), 'utf8') + `CLIPS.v = '${audio}';\n`);

  // ?v=hash on every asset, so a new page never runs with an old cached script
  const v = f => `${f}?v=${hash(readFileSync(at(f)))}`;
  const stamp = html => html.replace(/(src|href)="([\w/-]+\.(?:js|css))"/g, (_, a, f) => `${a}="${v(f)}"`);
  let html = readFileSync(at('index.html'), 'utf8');
  html = html.replace('</head>', `<link rel="manifest" href="manifest.webmanifest" data-en-href="manifest-en.webmanifest">
<link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png">
<meta name="theme-color" content="#ff9a3d"><meta name="apple-mobile-web-app-title" content="เปาจื่อ">
</head>`).replace('<script src="app.js">', '<script src="supabase.js"></script>\n<script src="account.js"></script>\n<script src="pwa.js"></script>\n<script src="app.js">');
  // Google asks the home page to say what the app is and to link the same privacy policy as the sign-in screen
  html = html.replace('</main>', `</main>\n<footer class="wrap foot"><p data-en="Learn Chinese with Baozi: a free HSK 1–6 vocabulary game with audio">เปาจื่อพาเรียนจีน เกมฝึกคำศัพท์จีน HSK 1–6 พร้อมเสียงอ่าน เล่นฟรี</p><a href="privacy.html" data-en="Privacy policy" data-en-href="privacy.html#en">นโยบายความเป็นส่วนตัว</a></footer>`);
  const thai = JSON.parse(readFileSync(at('manifest.webmanifest'), 'utf8')); // ชื่อแอปอังกฤษ แอปเดียวกัน (id เดิม)
  writeFileSync(at('manifest-en.webmanifest'), JSON.stringify({ ...thai, name: 'Learn Chinese with Baozi', short_name: 'Baozi', description: 'HSK 1–6 vocabulary game: 5,400 words with audio', lang: 'en' }, null, 2));
  html = stamp(html);
  writeFileSync(at('index.html'), html);
  writeFileSync(at('privacy.html'), stamp(readFileSync(at('privacy.html'), 'utf8')));
  const shell = ['./', 'privacy.html', 'manifest.webmanifest', 'manifest-en.webmanifest', 'icon-192.png', 'icon-180.png', ...[...html.matchAll(/(?:src|href)="([\w/-]+\.(?:js|css)\?v=\w+)"/g)].map(m => m[1])];
  const sw = readFileSync(at('sw.js'), 'utf8').replace('__SHELL__', JSON.stringify(shell)).replace('__AUDIO__', audio);
  writeFileSync(at('sw.js'), sw.replace('__BUILD__', hash(html, sw)));
  return { shell, audio, packs: packs.length };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const r = buildChinese(new URL('../dist/chinese/', import.meta.url)); console.log(`dist/chinese: ${r.shell.length} shell files, ${r.packs} audio files`); }
