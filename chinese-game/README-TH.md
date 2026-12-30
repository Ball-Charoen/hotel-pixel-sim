# เปาจื่อพาเรียนจีน

เกมฝึกศัพท์ HSK 1–6 (ระบบ 3.0) 5,400 คำ แยกเป็นอิสระจากเกมโรงแรม ไม่ต้องติดตั้งอะไร เปิด `index.html` ด้วย Chrome, Edge หรือ Safari ได้เลย

- `words.js` ศัพท์จากหนังสือ + รายการคำที่แก้จากต้นฉบับ
- `words-en.js` ความหมายภาษาอังกฤษ ลำดับแถวเดียวกับ `words.js`
- `logic.js` กฎของเกม (ทดสอบด้วย `node --test tests/chinese-game.test.mjs`)
- `audio/` ไฟล์เสียงอ่านครบ 5,400 คำ (108 ไฟล์ ไฟล์ละ 5 ด่าน) `audio/index.js` เป็นสารบัญ สร้างด้วยสคริปต์ใน `tools/chinese-audio/`
- `audio.js` ตัวเล่นเสียงและเอฟเฟกต์ · `mascot.js` น้องเปาจื่อ · `app.js` หน้าจอ · `style.css` ธีม

เนื้อหา: หนังสือแจกฟรี "ศัพท์ HSK 1–6 ระบบ 3.0" โดย พี่บอส - คายตะขาบดาต้า เจ้าของอนุญาตให้แชร์ แต่ **ห้ามนำไปขาย** (หน้า 2)
ต้นฉบับ: https://drive.google.com/file/d/1dHBWMYq57Nelb8Vv9HSuKr-EaHD4nP87/view

[ข้อเสนอ] ระยะทบทวน 1/2/4/7/15/30 วัน, จำแม่น = ผ่าน 4 รอบ, ด่านละ 10 คำ, ดาว 90%/70% เป็นค่าที่ออกแบบเอง

## เสียงอ่าน
- เสียงคนอ่านจริง: [Audio-CMN](https://github.com/hugolpz/audio-cmn) (CC BY-SA 4.0, 2015) Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez ดัดแปลงโดยตัดช่วงเงียบ ปรับความดัง และรวมไฟล์ ไฟล์ใน `audio/` จึงใช้ CC BY-SA 4.0 ด้วย
- เสียงสังเคราะห์: [MeloTTS](https://github.com/myshell-ai/MeloTTS) (MIT) สำหรับคำที่คลังไม่มีหรืออ่านได้หลายแบบ

## สองภาษา ไทย / English
- ปุ่ม `EN` / `ไทย` มุมขวาบน, ในหน้าล็อกอิน และในหน้าความก้าวหน้า ลิงก์ที่เปิดเป็นอังกฤษเลย: https://ball-charoen.github.io/hotel-pixel-sim/chinese/?lang=en (ไทยใช้ `?lang=th`)
- [ข้อเสนอ] ครั้งแรก: เครื่องที่ตั้งภาษาไทยไว้หรือเคยเล่นมาก่อนได้ภาษาไทย นอกนั้นได้อังกฤษ
- ข้อความในหน้าจออยู่คู่กันใน `app.js` แบบ `tr('ไทย', 'English')` ข้อความคงที่ใน HTML ใช้ `data-en`
- ความหมายอังกฤษดัดแปลงจาก [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) ผ่าน [cedict-json](https://github.com/matt-tingen/cedict-json) 1.3.20251213 ไฟล์ `words-en.js` จึงใช้ [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) AI เลือกความหมายให้ตรงกับคำแปลไทยในหนังสือ ย่อ และเขียนใหม่บางคำ **ยังไม่มีผู้สอนตรวจ**

## ฉบับเว็บและล็อกอิน Google
- ลิงก์: https://ball-charoen.github.io/hotel-pixel-sim/chinese/ (ขึ้นเองเมื่อ push เข้า `main`)
- `web/` คือไฟล์ที่ใช้เฉพาะบนเว็บ: `account.js` ล็อกอินและบันทึกเข้าบัญชี · `pwa.js` + `sw.js` ติดตั้งเป็นแอปและเล่นไม่มีเน็ต · `privacy.html` หน้าความเป็นส่วนตัว
- `scripts/build-chinese.mjs` ประกอบไฟล์ลง `dist/chinese/` · ทดสอบด้วย `node --test tests/chinese-web.test.mjs`
- ฐานข้อมูล: โปรเจกต์ Supabase ของเกมจีนเอง แยกจากเกมโรงแรม ตารางอยู่ใน `supabase/setup.sql` ผู้เล่นอ่านและแก้ได้เฉพาะแถวของตัวเอง

### ตั้งค่าครั้งแรก
1. (ทำแล้ว 29 ธ.ค. 2026) โปรเจกต์ `chinese-game` ที่ `https://thawcmqgspotdweixucl.supabase.co` ค่าอยู่ใน `web/account.js` (secret key และรหัสฐานข้อมูลห้ามใส่ใน GitHub หรือแชต)
2. (ทำแล้ว) ตาราง: `supabase/setup.sql`
3. Google Auth Platform: สร้าง OAuth client แบบ Web application ใส่ Authorized JavaScript origins เป็น `https://ball-charoen.github.io` และ Authorized redirect URI เป็น `https://thawcmqgspotdweixucl.supabase.co/auth/v1/callback`
4. Authentication → Providers → Google: เปิดใช้ วาง Client ID และ Client Secret
5. Authentication → URL Configuration: ใส่ `https://ball-charoen.github.io/hotel-pixel-sim/chinese/` ทั้ง Site URL และ Redirect URLs

แพ็กเกจฟรีจะพักโปรเจกต์ที่แทบไม่มีการใช้งาน 7 วัน เปิดกลับได้จาก Dashboard: https://supabase.com/docs/guides/platform/free-project-pausing
คู่มือล็อกอิน: https://supabase.com/docs/guides/auth/social-login/auth-google
