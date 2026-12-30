// บัญชีผู้เล่นบนเว็บ (GitHub Pages): ล็อกอินด้วย Google ผ่าน Supabase และเก็บความก้าวหน้าไว้ในบัญชี
// URL และ publishable key เปิดเผยได้ตามการออกแบบ สิทธิ์คุมที่ฐานข้อมูล (chinese-game/supabase/setup.sql)
// โปรเจกต์ Supabase ของเกมจีน (chinese-game) แยกจากเกมโรงแรม ถ้าเว้นว่างทั้งคู่ เกมเล่นได้แบบไม่ล็อกอิน
const Account = (() => {
  const URL_ = 'https://thawcmqgspotdweixucl.supabase.co', KEY = 'sb_publishable_gjU5VD6T2RNxqT3x_Sx7MQ_PQV8qwNm';
  const LAST = 'baozi-hsk-user', TABLE = 'chinese_progress';
  const watch = [];
  let user = null, error = '', /* '' หรือ [ไทย, อังกฤษ] */ known = false; // known = ตรวจการล็อกอินเสร็จแล้วอย่างน้อยหนึ่งครั้ง
  const read = () => { try { return JSON.parse(localStorage.getItem(LAST)); } catch { return null; } };
  const write = u => { try { u ? localStorage.setItem(LAST, JSON.stringify(u)) : localStorage.removeItem(LAST); } catch { /* จำไว้แค่รอบนี้ */ } };
  const tell = () => watch.forEach(f => f(user));
  const slim = u => u && !u.is_anonymous ? { id: u.id, email: u.email || '', name: u.user_metadata?.full_name || u.user_metadata?.name || (u.email || '').split('@')[0] } : null;

  // Google ส่งข้อผิดพลาดกลับมาใน URL เช่น ผู้ใช้กดยกเลิก
  const back = new URLSearchParams(location.search + '&' + location.hash.slice(1));
  if (back.get('error')) { error = back.get('error') === 'access_denied' ? ['ยกเลิกการล็อกอินแล้ว เล่นต่อแบบไม่ล็อกอินได้', 'Sign-in cancelled. You can keep playing without it.'] : ['ล็อกอินไม่สำเร็จ ลองใหม่อีกครั้ง', 'Sign-in did not work. Please try again.']; history.replaceState(null, '', location.pathname); }

  const SOON = ['ระบบล็อกอินกำลังเตรียมอยู่ ตอนนี้กด “เล่นโดยไม่ล็อกอิน” ได้เลย', 'Sign-in is not ready yet. Choose “Play without signing in” for now.'];
  const sb = URL_ && supabase.createClient(URL_, KEY, { auth: { flowType: 'pkce', storageKey: 'baozi-hsk:auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  if (sb) user = read(); else known = true; // ไม่มีเน็ตก็ยังเปิดความก้าวหน้าของคนที่ล็อกอินไว้ได้
  if (sb) sb.auth.onAuthStateChange((event, session) => {
    const u = slim(session?.user);
    if (u) { error = ''; user = u; write(u); }
    else if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && navigator.onLine)) { user = null; write(null); }
    if (/[?&]code=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
    known = true; setTimeout(tell); // ห้ามเรียก Supabase ต่อใน callback นี้โดยตรง
  });

  const must = r => { if (r.error) throw r.error; return r.data; };
  const signIn = async () => {
    error = '';
    if (!sb) { error = SOON; tell(); return; }
    try { // ถ้าผู้ดูแลยังไม่เปิด Google ใน Supabase ให้บอกตรงนี้ ดีกว่าพาไปหน้า error
      const r = await fetch(URL_ + '/auth/v1/settings', { headers: { apikey: KEY } });
      if (r.ok && (await r.json()).external?.google === false) { error = SOON; tell(); return; }
    } catch { error = navigator.onLine ? ['ระบบล็อกอินยังไม่พร้อม ตอนนี้กด “เล่นโดยไม่ล็อกอิน” ได้เลย', 'Sign-in is unavailable. Choose “Play without signing in” for now.'] : ['ต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้ง', 'No internet connection. Please try again.']; tell(); return; }
    const { error: e } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
    if (e) { error = ['เปิดหน้าล็อกอินไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่', 'The sign-in page did not open. Check your internet and try again.']; tell(); }
  };
  const signOut = async () => { await sb.auth.signOut({ scope: 'local' }).catch(() => {}); user = null; write(null); tell(); };
  // รับรหัสผู้ใช้จากผู้เรียก: ถ้ามีการสลับบัญชีระหว่างทาง ฐานข้อมูลจะปฏิเสธเอง ไม่บันทึกข้ามคน
  const get = async id => must(await sb.from(TABLE).select('data').eq('user_id', id).maybeSingle())?.data || null;
  const set = async (id, data) => { must(await sb.from(TABLE).upsert({ user_id: id, data })); };

  // Google ไม่ให้ล็อกอินในเบราว์เซอร์ที่ฝังอยู่ในแอปแชต
  const ua = navigator.userAgent, chat = / Line\//i.test(ua) ? 'LINE' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /Instagram/.test(ua) ? 'Instagram' : /MicroMessenger/.test(ua) ? 'WeChat' : '';
  return { user: () => user, error: () => error, onChange: f => { watch.push(f); if (known || user) f(user); }, signIn, signOut, get, set, chat, external: location.origin + location.pathname + '?openExternalBrowser=1' };
})();
