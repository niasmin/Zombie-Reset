# RESET ONLINE • รีเซ็ตวันสิ้นโลก

## [▶ LAST LIGHT · Outpost 07](https://niasmin.github.io/Zombie-Reset/defense/)

**First-person zombie defense for one player and eight AI guards.** Choose English or Thai on the title screen or in Settings. Use a browser with WebGL 2 and hardware acceleration. Headphones help locate incoming fire. For a lighter scene, choose **Settings → Graphics → Performance** and reload.

- Climb any of the four staircases to shoot over the walls. Your camp starts with 10,000 shared health, which carries over between waves. There is no personal health bar.
- The minimap shows your facing direction, eight guards in blue, amber supply counters and infected in red. The side being struck flashes red.
- Wave rewards fund ammunition and grenades. Go to the front of either counter and press **E**. Supplies cannot be purchased remotely.
- Each preparation phase lasts three minutes. Press **Enter** or use the skip control for a five-second rally. Use **Esc** or **P** to pause.
- Move with **WASD**, sprint with **Shift**, aim with the right mouse button, fire with the left, reload with **R** and throw with **G**. Switch between the pistol, scoped bolt-action rifle and light machine gun with **1 / 2 / 3** or the wheel.
- If mouse capture is unavailable, drag to look and use **Q** to aim and **F** to fire. Touch devices have a left stick and right-side controls. Landscape orientation is recommended.

**วิธีเล่นภาษาไทย** กดปุ่ม **ไทย** ที่หน้าเริ่มเกม หรือสลับภาษาในเมนูตั้งค่า คุณกับทหาร AI 8 คนต้องช่วยกันรักษาพลังค่าย 10,000 หน่วย ขึ้นบันไดไปยิงจากกำแพงทั้งสี่ด้าน ดูจุดแดงบนแผนที่เพื่อหาซอมบี้ รับเงินเมื่อจบแต่ละระลอก แล้วเดินไปที่จุดเสบียงสีเหลืองเพื่อซื้อของ กด **E** ที่หน้าเคาน์เตอร์ กด **Enter** เพื่อข้ามช่วงเตรียมตัว และกด **Esc** เพื่อพักเกม

**[Download the offline game / ดาวน์โหลดเกมออฟไลน์](https://niasmin.github.io/Zombie-Reset/Last-Light.zip)**. Extract the archive and open `Last-Light.html` in a WebGL 2 browser. All assets are embedded. Some managed browsers disable local files. Use the hosted link in that case.

### Building the new mode

From the repository root, use Node.js 24 with npm. Run `npm ci`, then `npm test`. The defense mode does not require the movie, a game server or an API key.

- `npm run build:defense` copies the browser game to `dist/defense/` for any static web server.
- `npm run build:offline` bundles one self-contained `dist/Last-Light.html`.
- `npm start` serves the game at http://localhost:3000/defense/ alongside the existing modes.

See [art, audio and software credits](defense/CREDITS.md). Last Light is a separate survival mode. The story campaign and online game are still available below.

## [▶ เข้าเล่น RESET 3D บน GitHub Pages](https://niasmin.github.io/Zombie-Reset/)

กด **เริ่มภารกิจ** เพื่อเล่นคนเดียวได้ทั้ง 20 บทในเบราว์เซอร์ที่รองรับ WebGL 2 โดยไม่ต้องติดตั้งเกม สามารถข้ามคัตซีนได้ และเบราว์เซอร์จะจำบทที่เล่นไว้

หากต้องการเข้าห้อง 3D กับเพื่อนหรือเล่น MMORPG 2D ให้เปิดเซิร์ฟเวอร์ Node.js ตามคำแนะนำด้านล่าง GitHub Pages ให้บริการเฉพาะโหมดเล่นเดี่ยว

## โหมดแอ็กชัน 3 มิติ

เวอร์ชัน 1.2 เพิ่มพื้นผิวถนนเปียก อาคารเสียหายและเงาวัตถุในฉากเมือง ปรับท่าเดินและจังหวะก้าวของตัวละคร เพิ่มเสียงฝน ฝีเท้า และเสียงบรรยากาศในศูนย์วิจัย เปิดหรือปิดเสียงได้ในเมนูพักเกม

โมเดลวัตถุและพื้นผิว CC0 จาก Poly Haven รวมอยู่ในเกมแล้ว ดู [รายชื่อและที่มา](action/assets/CREDITS.md) หากภาพเคลื่อนไหวช้าให้เปิดการเร่งกราฟิกของเบราว์เซอร์

เปิด http://localhost:3000/action หลังเริ่มเซิร์ฟเวอร์ เบราว์เซอร์ต้องรองรับ WebGL 2
เลือกบทจาก 20 ภารกิจ หรือกดเล่นเพื่อเริ่มจากบทที่บันทึกไว้ในเบราว์เซอร์ โหมดนี้แยกจากตัวละครและของสะสมในโหมด 2 มิติ

- เล่นเดี่ยวเพื่อดูคัตซีนสั้นจากวิดีโอก่อนภารกิจ กดข้ามได้ และเลือกดูวิดีโอเต็มบทเมื่อผ่านภารกิจ
- เล่นกับเพื่อนโดยใส่รหัสห้องเดียวกันบนเซิร์ฟเวอร์เดียวกัน สูงสุด 4 คน หัวหน้าห้องเลือกบทและเริ่มบทถัดไป ทุกคนแชร์เป้าหมาย ห้องออนไลน์ข้ามคัตซีนและเดินเวลาต่อแม้เปิดเมนู
- เดินด้วย WASD ลากเมาส์หมุนกล้อง กด Q ล็อกเป้า กด J หรือคลิกซ้ายต่อคอมโบ 3 ครั้ง
- กด Shift หลบ หรือกด E เมื่อสัญญาณเปลี่ยนเป็นสีทองเพื่อสวนกลับ กด R เมื่อแถบพลังสีฟ้าเต็ม
- กด C เพื่อย่องเข้าด้านหลัง กด F เพื่อลอบจู่โจมหรือเก็บของ กด Space หน้าลังเพื่อปีนต่อไปยังแท่นสูง กด F เมื่ออยู่เหนือศัตรูเพื่อจู่โจมจากด้านบน
- มือถือแนะนำให้หมุนจอแนวนอน ลากทางซ้ายเพื่อเดิน ลากฉากเพื่อหมุนกล้อง ปุ่ม “ใช้” ทำหน้าที่เหมือน F

## โหมด MMORPG 2 มิติ

เกม RPG ออนไลน์ภาษาไทยสำหรับเล่นร่วมกันบนเครือข่ายส่วนตัว เลือกได้ 3 อาชีพ ทำเควสต์ 20 บทในเมืองร้างและศูนย์วิจัยใต้ดิน พร้อมระบบปาร์ตี้ แชต และบันทึกตัวละคร

![ภาพปก RESET ONLINE](cover.png)

## ดาวน์โหลดและเล่น

1. ติดตั้ง [Node.js 24 LTS](https://nodejs.org/) บนเครื่องที่จะเปิดเซิร์ฟเวอร์
2. ดาวน์โหลด [ซอร์สโค้ดเกม](https://github.com/niasmin/Zombie-Reset/archive/refs/heads/main.zip) แล้วแตกไฟล์ เปิดเทอร์มินัลในโฟลเดอร์เกมและรัน `npm ci`
3. Windows เปิด `start.bat` ส่วน macOS และ Linux เปิดเทอร์มินัลในโฟลเดอร์เกมแล้วรัน `node server.cjs`
4. เปิด http://localhost:3000 บนเครื่องโฮสต์ หรือให้เพื่อนที่อยู่ใน Wi-Fi เดียวกันเข้าผ่านที่อยู่ LAN ที่แสดงในเทอร์มินัล

[อ่านวิธีควบคุม การสร้างปาร์ตี้ และการสำรองข้อมูล](README-TH.txt)

## รันจากซอร์สโค้ด

```sh
npm ci
npm start
```

หากต้องการดูวิดีโอเนื้อเรื่อง ให้ดาวน์โหลด [story.mp4](https://github.com/niasmin/Zombie-Reset/releases/download/v1.0.0/story.mp4) ไปวางข้าง `server.cjs` ตัวเกมและเควสต์เล่นได้โดยไม่มีวิดีโอ

## การเก็บข้อมูล

เซิร์ฟเวอร์ใช้ SQLite เก็บตัวละครใน `survivors.sqlite` เบราว์เซอร์เก็บกุญแจสำหรับกลับมาเล่นตัวละครเดิม ใช้เฉพาะกับกลุ่มที่ไว้ใจได้ในเครือข่ายส่วนตัว หลีกเลี่ยงการเปิดพอร์ตสู่สาธารณะ


## การสร้างเว็บ GitHub Pages

ใช้ Node.js 24 และ FFmpeg ที่มี libx264 ติดตั้งไลบรารีด้วย `npm ci` แล้ววาง `story.mp4` จาก [Release](https://github.com/niasmin/Zombie-Reset/releases/tag/v1.0.0) ไว้ในโฟลเดอร์หลัก จากนั้นรัน `npm test` และ `npm run build:pages` เพื่อสร้างเว็บในโฟลเดอร์ `dist` ที่ยังไม่มีอยู่ หรือใช้ `node scripts/build-pages.mjs <โฟลเดอร์ใหม่>`

เผยแพร่โดยนำไฟล์ในโฟลเดอร์ผลลัพธ์ทั้งหมด รวมถึง `.nojekyll` ไปไว้ที่รากของสาขา `gh-pages` และ push สาขานั้น GitHub Pages จะเผยแพร่เมื่อสาขานี้เปลี่ยนแปลง การแก้ไข `main` เพียงอย่างเดียวจะไม่อัปเดตหน้าเกม
