# RESET ONLINE • รีเซ็ตวันสิ้นโลก

เกม RPG ออนไลน์ภาษาไทยสำหรับเล่นร่วมกันบนเครือข่ายส่วนตัว เลือกได้ 3 อาชีพ ทำเควสต์ 20 บทในเมืองร้างและศูนย์วิจัยใต้ดิน พร้อมระบบปาร์ตี้ แชต และบันทึกตัวละคร

![ภาพปก RESET ONLINE](cover.png)

## ดาวน์โหลดและเล่น

1. ติดตั้ง [Node.js 24 LTS](https://nodejs.org/) บนเครื่องที่จะเปิดเซิร์ฟเวอร์
2. ดาวน์โหลด [ResetOnline.zip](https://github.com/niasmin/Zombie-Reset/releases/download/v1.0.0/ResetOnline.zip) แล้วแตกไฟล์ ชุดนี้รวมวิดีโอและไลบรารีที่ต้องใช้แล้ว
3. Windows เปิด `start.bat` ส่วน macOS และ Linux เปิดเทอร์มินัลในโฟลเดอร์เกมแล้วรัน `node server.cjs`
4. เปิด http://localhost:3000 บนเครื่องโฮสต์ หรือให้เพื่อนที่อยู่ใน Wi-Fi เดียวกันเข้าผ่านที่อยู่ LAN ที่แสดงในเทอร์มินัล

[อ่านวิธีควบคุม การสร้างปาร์ตี้ และการสำรองข้อมูล](README-TH.txt)

## รันจากซอร์สโค้ด

```sh
git clone https://github.com/niasmin/Zombie-Reset.git
cd Zombie-Reset
npm ci
npm start
```

หากต้องการดูวิดีโอเนื้อเรื่อง ให้ดาวน์โหลด [story.mp4](https://github.com/niasmin/Zombie-Reset/releases/download/v1.0.0/story.mp4) ไปวางข้าง `server.cjs` ตัวเกมและเควสต์เล่นได้โดยไม่มีวิดีโอ

## การเก็บข้อมูล

เซิร์ฟเวอร์ใช้ SQLite เก็บตัวละครใน `survivors.sqlite` เบราว์เซอร์เก็บกุญแจสำหรับกลับมาเล่นตัวละครเดิม ใช้เฉพาะกับกลุ่มที่ไว้ใจได้ในเครือข่ายส่วนตัว หลีกเลี่ยงการเปิดพอร์ตสู่สาธารณะ
