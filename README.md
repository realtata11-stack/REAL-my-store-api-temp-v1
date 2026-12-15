# My Store API: โปรเจกต์เริ่มต้น

โปรเจกต์เริ่มต้นของ Workshop "สร้าง API ร้าน My Store ด้วย NestJS และ Cursor Agent"

ในนี้ยังไม่มี model, endpoint ของร้าน หรือ seed script คุณกับ agent จะสร้างทั้งหมดเองจาก brief ของลูกค้า สิ่งที่ต่อไว้ให้แล้วคือโครงที่คุณเคยประกอบเองใน NestJS Fundamentals ได้แก่ PostgreSQL ใน Docker, Prisma, `ConfigModule`, `ValidationPipe`, Swagger และ e2e test หนึ่งตัว

## เริ่มใช้งาน

ต้องมี Node.js 24 ขึ้นไป และ Docker Desktop ที่เปิดอยู่

```
npm install
cp .env.example .env
docker compose up -d
npm run start:dev
```

| คำสั่ง | ทำอะไร |
| --- | --- |
| `npm install` | ติดตั้ง package แล้วรัน `prisma generate` ให้เอง |
| `cp .env.example .env` | สร้างไฟล์ `.env` ของเครื่องคุณ ค่าในไฟล์ตัวอย่างใช้กับฐานข้อมูลใน Docker ได้ทันที ไม่ต้องแก้ |
| `docker compose up -d` | เปิดฐานข้อมูล dev ที่ port 5433 |
| `npm run start:dev` | รัน API ที่ port 3000 ใน watch mode |

ถ้า terminal ของคุณไม่มีคำสั่ง `cp` ให้คัดลอกไฟล์ `.env.example` แล้วตั้งชื่อไฟล์ใหม่ว่า `.env`

เปิด `http://localhost:3000/health` ต้องเห็น `{"status":"ok","database":"up"}` และเปิด `http://localhost:3000/api` ต้องเห็นหน้า Swagger UI

เลข port ของ API มาจากค่า `PORT` ในไฟล์ `.env` ค่าเริ่มต้นคือ 3000 ถ้าคุณเปลี่ยนค่านี้ ให้ใช้เลขใหม่แทน 3000 ในที่อยู่ข้างบน

จากนั้นเปิด terminal อีกหน้าต่างแล้วรัน `npm run check` ในผลลัพธ์ต้องมี `Tests  1 passed (1)` และคำสั่งต้องจบที่ขั้น `nest build` โดยไม่มี error

## คำสั่งตรวจงาน

| คำสั่ง | ตรวจอะไร |
| --- | --- |
| `npm run typecheck` | ชนิดข้อมูลของ TypeScript |
| `npm run lint` | รูปแบบโค้ดที่มักเป็นบั๊ก |
| `npm run test:e2e` | e2e test ทั้งหมดใน `test/` |
| `npm run build` | compile เป็นไฟล์ใน `dist/` สำหรับรันจริง |
| `npm run check` | รันทั้งสี่อย่างข้างบนต่อกัน |

งานทุก ticket ต้องผ่าน `npm run check` ก่อน commit

`npm run test:e2e` เปิดฐานข้อมูลของ test ที่ port 5434 เอง รัน migration ใส่ฐานนั้น รัน test แล้วลบฐานทิ้ง จึงไม่แตะข้อมูลในฐานข้อมูล dev แต่ Docker ต้องเปิดอยู่ ถ้า test ไม่ผ่าน ฐานข้อมูลของ test จะค้างอยู่ ให้รัน `npm run posttest:e2e` เพื่อลบ

## ของที่อยู่ในโปรเจกต์

| ที่อยู่ | คืออะไร |
| --- | --- |
| `docs/brief/client-brief.md` | สิ่งที่ลูกค้าต้องการ เริ่มอ่านจากไฟล์นี้ |
| `docs/brief/handoff-notes.md` | หน้าร้านของลูกค้าอยู่ที่ไหน รันอย่างไร และตอนนี้เรียก API ตัวไหน |
| `prisma/seed-data/` | สินค้า 194 รายการพร้อมรีวิว และหมวดหมู่ 24 หมวด เป็นไฟล์ JSON สำหรับใส่ลงฐานข้อมูล |
| `prisma/schema.prisma` | schema ของฐานข้อมูล ตอนนี้ยังไม่มี model |
| `AGENTS.md` | สิ่งที่ agent ต้องรู้ทุกครั้งที่เริ่มแชตใหม่ |
| `.agents/skills/` | skill ที่ใช้ใน Workshop: `/grill-me`, `/to-spec`, `/to-tickets`, `/implement` |
| `docs/agents/` | บอก skill ว่า spec และ ticket เก็บไว้ที่ไหน |
| `docker-compose.yml` | ฐานข้อมูล dev (`db`) และฐานข้อมูลของ test (`test-db`) |
| `.env.example` | ตัวอย่างค่า config ทั้งหมดที่แอปอ่าน ไฟล์ `.env` ของคุณเองไม่ถูก commit |
| `src/` | โค้ดของ API ตอนนี้มีแค่ `GET /health` กับ `PrismaModule` |
| `test/` | e2e test ตอนนี้มีตัวเดียว คือตรวจ `GET /health` |

spec และ ticket ที่คุณสร้างจะอยู่ในโฟลเดอร์ `.scratch/` ซึ่งจะเกิดขึ้นเองเมื่อรัน `/to-spec`

รหัสผ่าน `pass123` ใน `docker-compose.yml` และ `.env.example` ใช้กับฐานข้อมูลในเครื่องคุณเท่านั้น ค่าของฐานข้อมูลจริงให้ใส่ใน `.env` หรือในหน้าตั้งค่าของ hosting ห้ามใส่ในไฟล์ที่ commit

## ที่มาของ skill

skill ใน `.agents/skills/` มาจาก [mattpocock/skills](https://github.com/mattpocock/skills) รุ่น v1.3.2 ไม่ได้แก้ไข ใช้ตามสัญญาอนุญาต MIT ดูรายละเอียดใน `.agents/NOTICE.md`

## ที่มาของข้อมูลสินค้า

ไฟล์ใน `prisma/seed-data/` คัดลอกจาก API ของ [DummyJSON](https://dummyjson.com) ([Ovi/DummyJSON](https://github.com/Ovi/DummyJSON)) โดยไม่ได้แก้ค่าใด ใช้ตามสัญญาอนุญาต MIT รูปสินค้ายังอยู่บน server ของ DummyJSON ดูรายละเอียดใน `prisma/seed-data/NOTICE.md`
