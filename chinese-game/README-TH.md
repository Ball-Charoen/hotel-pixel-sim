# เปาจื่อพาเรียนจีน

เกมฝึกศัพท์ HSK 1–6 (ระบบ 3.0) 5,400 คำ แยกเป็นอิสระจากเกมโรงแรม ไม่ต้องติดตั้งอะไร เปิด `index.html` ด้วย Chrome, Edge หรือ Safari ได้เลย

- `words.js` ศัพท์จากหนังสือ + รายการคำที่แก้จากต้นฉบับ
- `logic.js` กฎของเกม (ทดสอบด้วย `node --test tests/chinese-game.test.mjs`)
- `audio/` ไฟล์เสียงอ่านครบ 5,400 คำ (108 ไฟล์ ไฟล์ละ 5 ด่าน) `audio/index.js` เป็นสารบัญ สร้างด้วยสคริปต์ใน `tools/chinese-audio/`
- `audio.js` ตัวเล่นเสียงและเอฟเฟกต์ · `mascot.js` น้องเปาจื่อ · `app.js` หน้าจอ · `style.css` ธีม

เนื้อหา: หนังสือแจกฟรี "ศัพท์ HSK 1–6 ระบบ 3.0" โดย พี่บอส - คายตะขาบดาต้า เจ้าของอนุญาตให้แชร์ แต่ **ห้ามนำไปขาย** (หน้า 2)
ต้นฉบับ: https://drive.google.com/file/d/1dHBWMYq57Nelb8Vv9HSuKr-EaHD4nP87/view

[ข้อเสนอ] ระยะทบทวน 1/2/4/7/15/30 วัน, จำแม่น = ผ่าน 4 รอบ, ด่านละ 10 คำ, ดาว 90%/70% เป็นค่าที่ออกแบบเอง

## เสียงอ่าน
- เสียงคนอ่านจริง: [Audio-CMN](https://github.com/hugolpz/audio-cmn) (CC BY-SA 4.0, 2015) Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez ดัดแปลงโดยตัดช่วงเงียบ ปรับความดัง และรวมไฟล์ ไฟล์ใน `audio/` จึงใช้ CC BY-SA 4.0 ด้วย
- เสียงสังเคราะห์: [MeloTTS](https://github.com/myshell-ai/MeloTTS) (MIT) สำหรับคำที่คลังไม่มีหรืออ่านได้หลายแบบ
