# คู่มือ deploy ร้าน My Store

คู่มือนี้พาขึ้นระบบครบทั้งชุด: ฐานข้อมูลบน Neon, API บน Render และหน้าร้านบน Vercel คุณเป็นคนสร้างบัญชี ใส่ secret, push และกด deploy เองทุกขั้น

ชื่อปุ่มและเมนูตรวจกับเอกสารของผู้ให้บริการเมื่อ 15 ธันวาคม 2026 ถ้าหน้าจอจริงใช้ชื่อต่างไป ให้หาช่องที่ทำหน้าที่เดียวกัน

คำสั่งทั้งหมดใช้กับ Windows PowerShell และรันที่โฟลเดอร์ของโปรเจกต์ API ค่าที่อยู่ใน `<...>` คือค่าที่คุณต้องใส่เอง

## 1. ภาพรวม

| บริการ | เก็บอะไร | ต้องรู้ค่าอะไรจากที่อื่น |
| --- | --- | --- |
| Neon | สินค้า หมวด รีวิว และคำสั่งซื้อ | ไม่มี |
| Render | API ตัวที่รันจริง | `DATABASE_URL` จาก Neon และ `CORS_ORIGIN` จาก Vercel |
| Vercel | หน้าร้าน | `VITE_API_BASE_URL` จาก Render |

ลำดับงาน:

1. เตรียมโค้ดและ push `main`
2. สร้างฐานข้อมูลบน Neon
3. สร้าง API บน Render (การ build ครั้งแรกสร้างตารางให้)
4. seed ข้อมูลจากเครื่องคุณไปที่ Neon หนึ่งครั้ง
5. สร้างหน้าร้านบน Vercel
6. กลับไปตั้ง `CORS_ORIGIN` บน Render
7. ตรวจรับตาม brief

### เตรียมก่อนเริ่ม

1. มีบัญชี GitHub, Neon, Render และ Vercel
2. งานทุก ticket รวมเข้า `main` แล้ว
3. รันโปรเจกต์ในเครื่องได้แล้วตามหัวข้อ "เริ่มใช้งาน" ใน [README](../README.md) (มี `node_modules` และไฟล์ `.env`) จากนั้นเปิด Docker Desktop แล้วรันที่ `main`

   ```powershell
   git switch main
   npm run check
   ```

   ต้องจบโดยไม่มี error

4. push แล้วดูว่าไม่มี commit ค้าง

   ```powershell
   git push origin main
   git log origin/main..main --oneline
   ```

   คำสั่งที่สองต้องไม่แสดงอะไรเลย Render สร้าง API จากโค้ดบน GitHub ไม่ใช่จากเครื่องคุณ

### เรื่อง secret

connection string ของ Neon มีรหัสผ่านของฐานข้อมูลอยู่ข้างใน ใส่ได้แค่สองที่: ช่อง Environment Variables ของ Render และตัวแปรชั่วคราวใน PowerShell ตามหัวข้อ 4 ห้ามใส่ในไฟล์ที่ commit, แชต, ภาพหน้าจอ หรือ ticket

## 2. สร้างฐานข้อมูลบน Neon

1. เปิด <https://console.neon.tech> แล้วกด **New Project**
2. กรอก
   - **Project name**: เช่น `my-store`
   - **Region**: `Asia Pacific (Singapore)` เปลี่ยนภายหลังไม่ได้ และควรอยู่ใกล้กับ Render ซึ่งมี Singapore เช่นกัน
   - **Postgres version**: `18` (อยู่ใน **Services** ให้กางรายการ **Postgres database** ออก)
   - บริการเสริมอื่นไม่ต้องเปิด
3. กด **Create project**
4. กด **Connect** จะเห็นหน้าต่าง **Connect to your branch** ใช้ branch, database และ role ที่เลือกไว้ให้แล้ว
5. **ปิด** **Connection pooling** ค่านี้เปิดไว้ตั้งแต่แรก
6. copy connection string หน้าตาแบบนี้

   ```text
   postgresql://<role>:<password>@ep-example-123456.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
   ```

**ตรวจ:** ชื่อ host (ส่วนหลัง `@`) ต้อง**ไม่มี** `-pooler` ถ้ามี แปลว่ายังไม่ได้ปิด Connection pooling

ใช้ค่านี้ค่าเดียวทั้งกับแอปและ migration เพราะ migration ต้องใช้ direct connection

## 3. สร้าง API บน Render

1. เปิด <https://dashboard.render.com> กด **+ New** แล้วเลือก **Web Service**
2. เชื่อมบัญชี GitHub ถ้ายังไม่ได้เชื่อม แล้วเลือก repo ของ API
3. กรอก

   | ช่อง | ค่า |
   | --- | --- |
   | Name | เช่น `my-store-api` ชื่อนี้จะอยู่ในที่อยู่ของ API |
   | Region | `Singapore` ให้ตรงกับ Neon เปลี่ยนภายหลังไม่ได้ |
   | Branch | `main` |
   | Root Directory | เว้นว่าง |
   | Language | `Node` |
   | Build Command | `npm ci --include=dev && npm run build && npx prisma migrate deploy` |
   | Start Command | `npm run start:prod` |
   | Compute (บางหน้าอาจใช้ชื่อ Instance Type) | `Free` |

4. ใส่ Environment Variables **ให้ครบก่อนกด Deploy** เพราะ Build Command ใช้ `DATABASE_URL` ตอนรัน migration

   | ตัวแปร | ต้องตั้งไหม | ค่า |
   | --- | --- | --- |
   | `DATABASE_URL` | ต้องตั้ง | connection string แบบ direct จากหัวข้อ 2 ไม่ต้องมีเครื่องหมายคำพูดครอบ |
   | `CORS_ORIGIN` | ต้องตั้ง | `http://localhost:5173` ไปก่อน เพราะยังไม่รู้ที่อยู่บน Vercel ถ้าไม่มีค่านี้ API จะไม่ start |
   | `PORT` | ไม่ต้องตั้ง | Render กำหนดให้เอง (ปกติคือ `10000`) และ API อ่านค่านี้อยู่แล้ว |
   | `NODE_VERSION` | ไม่ต้องตั้ง | Render อ่าน `24` จากไฟล์ `.nvmrc` ใน repo ถ้าตั้งตัวแปรนี้ มันจะชนะไฟล์ |
   | `NODE_ENV` | ไม่ต้องตั้ง | Render ตั้งเป็น `production` ให้ตอนรัน |
   | `TEST_DATABASE_URL` | ห้ามตั้ง | ใช้กับ test ในเครื่องเท่านั้น |

5. เปิดส่วน **Advanced** ใส่ **Health Check Path** เป็น `/health` ถ้าไม่เจอ ให้ตั้งหลังสร้างเสร็จที่ **Settings** > **Health Checks** > **Edit**
6. กด **Deploy** แล้วดู log

ทำไม Build Command เป็นแบบนี้

- `--include=dev` ทำให้ติดตั้ง `nest`, `prisma` และ `typescript` ซึ่งเป็น devDependencies เสมอ ไม่ว่า `NODE_ENV` จะเป็นอะไร
- `npm ci` สร้าง Prisma Client ให้เองผ่าน `postinstall`
- migration อยู่ท้ายสุด ถ้า build ไม่ผ่าน ฐานข้อมูลจะไม่ถูกแตะ
- Render แบบฟรีไม่มี pre-deploy command และ shell จึงต้องรัน migration ตรงนี้
- **ห้ามเพิ่ม `npx prisma db seed`** เหตุผลอยู่ในหัวข้อ 4

**ตรวจ:** คัดลอกที่อยู่ของ API จากหน้า service (ลงท้ายด้วย `.onrender.com`) แล้วรัน

```powershell
$api = "https://<your-api>.onrender.com"
Invoke-RestMethod "$api/health" -TimeoutSec 120
```

ต้องเห็น `status` เป็น `ok` และ `database` เป็น `up` แล้วเปิด `https://<your-api>.onrender.com/api` ในเบราว์เซอร์ ต้องเห็น Swagger UI ตอนนี้ยังไม่มีสินค้า เป็นเรื่องปกติ

## 4. Seed ข้อมูลไปที่ Neon (ครั้งเดียว)

> **อ่านก่อนรัน** seed ทำให้สินค้า หมวด และรีวิวในฐานข้อมูลกลับมาตรงกับไฟล์ใน `prisma/seed-data/`
>
> - ค่าของสินค้าที่ร้านแก้เอง เช่น ราคาและสต็อก **ถูกเขียนทับ**
> - สินค้า หมวด และรีวิวที่ไม่มีในไฟล์ **ถูกลบ**
> - คำสั่งซื้อไม่ถูกแตะ
> - ถ้าสินค้าที่ไม่มีในไฟล์เคยถูกสั่งซื้อ seed จะหยุดพร้อม error และไม่เปลี่ยนอะไรเลย
>
> จึงรันครั้งเดียวหลัง deploy ครั้งแรก และห้ามใส่ใน Build Command ของ Render ไม่อย่างนั้นค่าที่ร้านแก้จะหายทุกครั้งที่ deploy

ทำทุกขั้นใน PowerShell หน้าต่างเดียวกัน หยุด `npm run start:dev` ก่อน เพราะใช้โฟลเดอร์ `dist` ร่วมกัน

1. build เพราะ seed รันจาก `dist/`

   ```powershell
   npm run build
   ```

2. ใส่ connection string รันบรรทัดแรกบรรทัดเดียวก่อน วางค่าตอนที่ถาม (ใช้ `Ctrl+V` ถ้าไม่ได้ให้คลิกขวา) แล้วกด Enter ค่าจะแสดงเป็น `*` และไม่อยู่ในประวัติคำสั่ง

   ```powershell
   $secure = Read-Host "Neon URL" -AsSecureString
   ```

   จากนั้นรัน

   ```powershell
   $env:DATABASE_URL = [Net.NetworkCredential]::new('', $secure).Password
   Remove-Variable secure
   ```

   อย่าพิมพ์ `$env:DATABASE_URL = "postgresql://..."` ตรง ๆ เพราะ PowerShell เก็บคำสั่งลงไฟล์ประวัติ

3. **ดูว่ากำลังจะ seed ฐานไหน** คำสั่งนี้แสดงแค่ชื่อ host ไม่แสดงรหัสผ่าน

   ```powershell
   ([uri]$env:DATABASE_URL).Host
   npx prisma migrate status
   ```

   - host ต้องลงท้ายด้วย `neon.tech` ไม่มี `-pooler` และตรงกับที่เห็นใน Neon Console
   - `migrate status` ต้องแสดง host เดียวกัน และบอกว่า `Database schema is up to date!`
   - ถ้า host ว่าง หรือเป็น `localhost` **ให้หยุด** แล้วทำข้อ 2 ใหม่ ถ้าตัวแปรว่าง Prisma จะใช้ฐานในเครื่องจาก `.env` แทน

   เมื่อตั้งตัวแปรนี้ไว้ ค่าใน `.env` จะไม่ทับ คุณจึงไม่ต้องแก้ `.env`

4. seed

   ```powershell
   npx prisma db seed
   ```

   ต้องเห็น `The database matches prisma/seed-data.` อาจมี `SECURITY WARNING` เรื่อง SSL modes ขึ้นมาด้วย เป็นคำเตือนเรื่องรุ่นถัดไปของ library ไม่ใช่ error

5. ลบตัวแปรทันที ไม่ว่า seed จะสำเร็จหรือไม่

   ```powershell
   Remove-Item Env:DATABASE_URL
   Test-Path Env:DATABASE_URL
   ```

   ต้องได้ `False` ถ้าไม่ลบ คำสั่ง Prisma ถัดไปในหน้าต่างนี้จะไปทำงานกับฐานจริง

**ตรวจผ่าน API จริง:**

```powershell
$api = "https://<your-api>.onrender.com"
(Invoke-RestMethod "$api/products?limit=1" -TimeoutSec 120).total
(Invoke-RestMethod "$api/products/categories").Count
```

ต้องได้ `194` และ `24`

**ก่อนรัน seed ซ้ำทุกครั้ง** ให้ถามตัวเองก่อนว่าร้านเคยแก้ราคา สต็อก หรือเพิ่มสินค้าในฐานนี้ไหม ถ้าเคย อย่ารัน ถ้าแน่ใจว่าไม่เคย ให้เริ่มใหม่จากข้อ 1 เพราะข้อ 5 ลบตัวแปรไปแล้ว

## 5. สร้างหน้าร้านบน Vercel

1. เปิด <https://github.com/VaridenTech/varislab-my-store-storefront> กด **Fork** ไปไว้ในบัญชี GitHub ของคุณ ไม่ต้องแก้โค้ด
2. เปิด <https://vercel.com/new> เลือก fork นั้น ถ้าไม่เห็น ให้อนุญาตให้ Vercel เข้าถึง repo นี้ก่อน
3. ตั้ง **Framework Preset** เป็น `Vite` ค่า build อื่นใช้ตามที่ Vercel ใส่ให้
4. **ก่อนกด Deploy** เพิ่ม Environment Variable

   | ชื่อ | ค่า |
   | --- | --- |
   | `VITE_API_BASE_URL` | `https://<your-api>.onrender.com` |

   ใส่แค่ origin ไม่มี path และไม่มี `/` ปิดท้าย ถ้าต้องเลือกชนิด ให้เลือก **Config** ค่านี้ไม่ใช่ secret เพราะทุกคนเห็นได้ในเบราว์เซอร์ ถ้ามีให้เลือก environment ต้องมี **Production**

5. กด **Deploy**

ค่านี้ถูกฝังลงในไฟล์ตอน build ถ้าแก้ภายหลัง ต้อง deploy ใหม่: **Deployments** > เมนู `...` ของ deployment ล่าสุด > **Redeploy**

ถ้าลืมตั้ง หน้าร้านจะ**ไม่ขึ้น error** แต่ไปใช้ `https://dummyjson.com` จากไฟล์ `.env` ใน repo ดูเหมือนใช้ได้ทั้งที่ไม่ได้ใช้ API ของร้าน

**ตรวจ:** เปิดหน้าร้าน เปิด DevTools แท็บ Network แล้วรีเฟรช คำขอ `products` ต้องไปที่ `.onrender.com` ตอนนี้จะติด CORS และขึ้น `Something went wrong. Please try again.` เป็นเรื่องปกติ ให้ทำหัวข้อ 6 ต่อ

## 6. ตั้ง CORS_ORIGIN ให้ตรงกับ Vercel

1. ในหน้า project บน Vercel คัดลอก production domain เช่น `https://<your-store>.vercel.app` อย่าใช้ที่อยู่ของ deployment ครั้งเดียวที่มีรหัสสุ่มอยู่ในชื่อ
2. ที่ Render เปิด service > **Environment** > **Edit** แล้วแก้ `CORS_ORIGIN` เป็น

   ```text
   https://<your-store>.vercel.app,http://localhost:5173
   ```

   คั่นหลายค่าด้วย comma ต้องมี `https://` และ**ไม่มี `/` ปิดท้าย** ค่าหลังมีไว้ให้หน้าร้านในเครื่องเรียก API นี้ได้ ถ้าไม่ใช้ให้ตัดออก

3. เลือก **Save and deploy** ไม่ต้อง build ใหม่ เพราะ API อ่านค่านี้ตอน start
4. รอให้ deploy สำเร็จ

**ตรวจ:**

```powershell
$api = "https://<your-api>.onrender.com"
$store = "https://<your-store>.vercel.app"
$r = Invoke-WebRequest "$api/products/categories" -Headers @{ Origin = $store } -UseBasicParsing -TimeoutSec 120
$r.Headers["Access-Control-Allow-Origin"]
```

ต้องได้ที่อยู่ของหน้าร้านกลับมา แล้วรีเฟรชหน้าร้าน ต้องเห็นสินค้า

Preview deployment ของ Vercel มี origin ต่างจาก production จึงเรียก API ไม่ได้จนกว่าจะเพิ่ม origin นั้นใน `CORS_ORIGIN` ใช้ production domain ในการตรวจรับ

## 7. Deploy ครั้งต่อไปและการย้อนกลับ

- push ไปที่ `main` แล้ว Render จะ build และ deploy ให้เอง รัน `npm run check` ให้ผ่านก่อน push ทุกครั้ง
- migration ใหม่รันเองจาก Build Command ส่วน seed ไม่ต้องรันอีก
- ถ้า build หรือ deploy ล้ม API ตัวเก่ายังทำงานต่อ แต่ถ้า **migration ผ่านไปแล้วและ deploy ล้มทีหลัง** API ตัวเก่าจะทำงานบน schema ใหม่ชั่วคราว ให้แก้แล้ว deploy ใหม่โดยเร็ว migration ที่ลบหรือเปลี่ยนชื่อ column เสี่ยงที่สุด
- ย้อนกลับ: หน้า **Deploys** ของ Render > **Rollback** ที่ deploy ก่อนหน้า แบบฟรีย้อนได้สองครั้งล่าสุด การย้อนนี้**ไม่ย้อนฐานข้อมูล แต่ย้อน Environment Variables กลับไปเป็นค่าของ deploy นั้นด้วย** เช่น `CORS_ORIGIN` อาจกลับไปเป็นค่าก่อนตั้งที่อยู่ของ Vercel แล้วหน้าร้านจะเรียก API ไม่ได้ หลังย้อนให้ตรวจ `CORS_ORIGIN` และ `DATABASE_URL` ทุกครั้ง และ auto-deploy จะถูกปิด ให้ไปเปิดคืนที่ **Settings** หลังแก้เสร็จ
- Render แบบฟรีพักเมื่อไม่มีคนเรียก 15 นาที คำขอแรกหลังจากนั้นใช้เวลาราวหนึ่งนาที
- อย่าตั้งบริการ ping ให้ API ตื่นตลอด `/health` ถามฐานข้อมูลทุกครั้ง Neon จึงไม่ได้พัก และโควตา compute แบบฟรี (100 CU-hours ต่อ project ต่อเดือน) อาจหมดก่อนสิ้นเดือน
- ถ้า connection string หลุด ให้ reset รหัสผ่านของ role ใน Neon แล้วแก้ `DATABASE_URL` บน Render

## 8. ตรวจรับงาน (ticket 07)

ขั้นเต็มอยู่ใน[หัวข้อ 7 ของ brief](./brief/client-brief.md#7-วิธีตรวจรับงาน) ถ้าข้อความย่อข้างล่างไม่ตรงกัน ให้ยึด brief

### เตรียม

1. เปิด `https://<your-api>.onrender.com/api` แล้วรอจนหน้าขึ้น
2. เปิดหน้าร้านบน Vercel ในหน้าต่าง private หรือ incognito
3. เปิด DevTools แท็บ Network และ Console

### วิธีดูคำสั่งซื้อใน Neon (ข้อ 14 และ 17)

1. Neon Console > project ของคุณ > **Postgres database** > **Tables**
2. กาง database `neondb` และ schema `public`
3. ตาราง `Order` มีที่อยู่ อีเมล เบอร์โทร `total` และเวลาที่สั่ง แถวที่ `id` มากที่สุดคือคำสั่งซื้อล่าสุด
4. ตาราง `OrderItem` มีชื่อสินค้า ราคาต่อหน่วย และจำนวน ใช้ **Filter rows** ที่ `orderId` ให้เท่ากับ `id` ของคำสั่งซื้อ
5. จำนวนคำสั่งซื้อคือจำนวนแถวของ `Order` ที่แสดงบนหัวตาราง กดรีเฟรชก่อนอ่านค่าทุกครั้ง

### ตารางผล

| ข้อ | ตรวจอะไร | ผ่าน / ไม่ผ่าน | หมายเหตุ |
| --- | --- | --- | --- |
| A | `/health` ตอบ `ok` และ `up` | | |
| B | `/api` เปิดได้ | | |
| C | สินค้า 194 ชิ้น หมวด 24 หมวด (คำสั่งในหัวข้อ 4) | | |
| D | Console ของหน้าร้านไม่มี error เรื่อง CORS | | |
| 1 | หน้าแรกมี Deals 5 ชิ้น หมวด และสินค้าตัวอย่าง รูปครบ คำขอข้อมูลไปที่ Render ไม่ไปที่ `https://dummyjson.com` (รูปจาก `cdn.dummyjson.com` ได้) | | |
| 2 | เลือกหมวดอื่นในหน้าแรก สินค้าเปลี่ยนตาม | | |
| 3 | Groceries หน้าแรก 20 ชิ้น หน้า 2 มี 7 ชิ้น | | |
| 4 | Beauty > Essence Mascara Lash Princess: `$9.99`, `10% Off`, `2.56` พร้อม 3 ดาว มีสต็อก การจัดส่ง การรับประกัน และรีวิว 3 รายการครบชื่อ วันที่ ดาว ข้อความ | | |
| 5 | Add To Cart มีการยืนยัน ตัวเลขตะกร้าเพิ่ม แล้วหยิบเพิ่มอีกสองชิ้น | | |
| 6 | เพิ่ม ลด และลบในตะกร้า ยอดรวมถูกทุกครั้ง | | |
| 7 | รีเฟรชหน้าตะกร้า ของยังอยู่ | | |
| 8 | Submit ฟอร์มว่างใน Checkout เตือนครบทุกช่อง | | |
| 9 | กรอกที่อยู่และบันทึก เปลี่ยนวิธีจัดส่งแล้วยอดรวมเปลี่ยน | | |
| 10 | จดสินค้า จำนวน และ Sub Total แล้ว Place Order ถึงหน้าสำเร็จ ตะกร้าว่าง | | |
| 11 | เปิดลิงก์หน้าสินค้าในแท็บใหม่ได้ | | |
| 12 | เปิดหน้าแรกค้าง ปิดอินเทอร์เน็ต ไปหน้ารายการสินค้า เห็นข้อความโหลดไม่สำเร็จ แล้วเปิดอินเทอร์เน็ตกลับ | | |
| 13 | `/api` แสดงคำขอของร้านครบ 5 แบบ | | |
| 14 | คำสั่งซื้อใน Neon ตรงกับข้อ 10 และ `total` เท่ากับ Sub Total (ไม่รวมค่าส่ง) จดจำนวนคำสั่งซื้อทั้งหมด | | จำนวน: |
| 15 | สั่งสินค้าที่ไม่มีในร้าน API ตอบ `422` พร้อมเหตุผล | | |
| 16 | สั่งเกินสต็อก API ตอบ `422` พร้อมเหตุผล | | |
| 17 | จำนวนคำสั่งซื้อใน Neon เท่ากับข้อ 14 | | จำนวน: |

คำขอ 5 แบบของข้อ 13: `GET /products`, `GET /products/categories`, `GET /products/category/{slug}`, `GET /products/{id}` และ `POST /carts/add` หน้านี้มี `GET /health` เพิ่มมาด้วย

ข้อ 15 และ 16: ที่ `/api` เปิด `POST /carts/add` กด **Try it out** วาง body แล้วกด **Execute** ข้อ 15 ใช้ body นี้

```json
{
  "userId": 1,
  "products": [{ "id": 999999, "quantity": 1 }],
  "address": {
    "address": "99 Sukhumvit Road, Bangkok 10110",
    "email": "customer@example.com",
    "phone": "0812345678"
  }
}
```

ข้อ 16 เปลี่ยนบรรทัด `products` เป็น

```json
  "products": [{ "id": 1, "quantity": 100000 }],
```

เบอร์โทรในฐานข้อมูลไม่มีช่องว่างและขีด เพราะหน้าร้านตัดออกก่อนส่ง บันทึกผลลงใน `## Comments` ของ ticket 07 โดยไม่ใส่ connection string

## 9. เรื่องที่ต้องแจ้งเจ้าของร้าน

1. **ช่องค้นหายังใช้ไม่ได้** หน้าร้านเรียก `GET /products/search` แต่ brief ไม่ได้ขอ ลูกค้าที่ค้นหาจะเห็น `Something went wrong. Please try again.` หน้าอื่นใช้ได้ปกติ
2. **ยังไม่มีอะไรกันคำสั่งซื้อปลอม** `POST /carts/add` เปิดสาธารณะ ควรแก้ก่อนเปิดขายจริง
3. **ไม่ได้บังคับจำนวนสั่งขั้นต่ำ** ไฟล์ข้อมูลมีขั้นต่ำมากกว่า 1 ในสินค้า 156 ชิ้น แต่ทั้งหน้าร้านและ API ไม่ได้บังคับ

ข้อความพร้อมส่ง ใช้หลังตรวจรับผ่านครบ:

> สวัสดีครับ/ค่ะ ระบบหลังบ้านของ My Store ขึ้นใช้งานแล้ว หน้าร้านดึงสินค้าจากฐานข้อมูลของร้าน และบันทึกคำสั่งซื้อจริงแล้ว
>
> หน้าร้าน: https://\<your-store>.vercel.app
>
> มี 3 เรื่องที่อยากแจ้งให้ทราบ
>
> 1. ช่องค้นหาบนหน้าร้านยังใช้ไม่ได้ เพราะไม่ได้อยู่ในขอบเขตรอบนี้ ลูกค้าที่ค้นหาจะเห็นข้อความแจ้งข้อผิดพลาด ส่วนอื่นใช้ได้ปกติ
> 2. ตอนนี้ใครก็ส่งคำสั่งซื้อเข้าระบบได้ และยังไม่มีตัวกันคำสั่งซื้อปลอม แนะนำให้แก้ก่อนเปิดขายจริง
> 3. ข้อมูลสินค้า 156 ชิ้นกำหนดจำนวนสั่งขั้นต่ำมากกว่า 1 แต่ระบบยังไม่ได้บังคับ ลูกค้าจึงสั่งน้อยกว่านั้นได้
>
> อยากให้ทำเรื่องไหนต่อในรอบหน้า แจ้งได้เลยครับ/ค่ะ

## 10. แก้ปัญหา

| อาการ | สาเหตุที่เป็นไปได้ | วิธีแก้ |
| --- | --- | --- |
| คำขอแรกช้าราวหนึ่งนาที หรือเห็นหน้า loading ของ Render | API แบบฟรีพักอยู่ | รอแล้วรีเฟรช เปิด `/api` ก่อนเริ่มตรวจ |
| Build: `nest: not found` หรือ `prisma: not found` | ไม่ได้ติดตั้ง devDependencies | ตรวจว่า Build Command มี `npm ci --include=dev` |
| Build: Prisma บอกว่าไม่มี datasource URL | ยังไม่ได้ตั้ง `DATABASE_URL` | ตั้งที่ **Environment** แล้วเลือก **Save, rebuild, and deploy** |
| Build: `P1000` หรือ `P1001` | รหัสผ่านผิด หรือต่อ host ไม่ได้ | copy connection string จาก Neon ใหม่ทั้งบรรทัด |
| Build: `P1002` ตอน migrate | ใช้ host ที่มี `-pooler` | ปิด Connection pooling แล้ว copy ใหม่ |
| Build: `P3009` | migration ครั้งก่อนล้มค้างไว้ | อย่าลบข้อมูลหรือรันซ้ำไปเรื่อย ๆ เก็บ log (ไม่รวม secret) แล้วให้ agent ช่วยดู |
| Log: `CORS_ORIGIN is not set` | ไม่มีค่า หรือค่าว่าง | ตั้ง `CORS_ORIGIN` แล้ว **Save and deploy** |
| `The table ... does not exist` (`P2021`) | migration ยังไม่ได้รันกับฐานนี้ หรือ `DATABASE_URL` ชี้ผิดฐาน | ตรวจ Build Command และ host แล้ว deploy ใหม่ ห้ามใช้ `prisma db push` |
| seed: ไม่พบ `dist/seed/main.js` | ยังไม่ได้ build | `npm run build` แล้ว seed ใหม่ |
| seed สำเร็จ แต่ API บน Render ยังมี 0 ชิ้น | seed ไปที่ฐานในเครื่อง หรือคนละฐานกับ Render | ทำหัวข้อ 4 ใหม่ และตรวจ host ในข้อ 3 |
| seed หยุดด้วย foreign key error | สินค้าที่ไม่มีในไฟล์เคยถูกสั่งซื้อ | ไม่มีอะไรเปลี่ยน อย่าลบคำสั่งซื้อเพื่อให้ seed ผ่าน ตกลงกับร้านก่อน |
| หน้าร้านขึ้น `Something went wrong` และ Console มีคำว่า CORS | `CORS_ORIGIN` ไม่ตรง เช่น มี `/` ปิดท้าย ใช้ `http` หรือเปิดจาก preview URL | เทียบกับที่อยู่บนแถบเบราว์เซอร์ แล้วแก้ตามหัวข้อ 6 |
| Console มีคำว่า CORS แต่ค่าถูกแล้ว | API ล่มหรือกำลังตื่น คำตอบจาก Render เองไม่มี CORS header | เปิด `/health` และดู log ของ Render |
| หน้าร้านมีสินค้า แต่คำขอไปที่ `dummyjson.com` | ไม่ได้ตั้ง `VITE_API_BASE_URL` ก่อน build | ตั้งค่าแล้ว **Redeploy** |
| ทุกคำขอจากหน้าร้านได้ `404` | `VITE_API_BASE_URL` มี path ต่อท้าย เช่น `/api` | เหลือแค่ origin แล้ว **Redeploy** |
| PowerShell บอกว่า `npm.ps1` หรือ `npx.ps1` ถูกปิดไม่ให้รัน | execution policy | ใช้ `npm.cmd` และ `npx.cmd` แทน |

## เอกสารอ้างอิง

- Neon: [สร้าง project](https://neon.com/docs/manage/projects), [connection pooling](https://neon.com/docs/connect/connection-pooling), [Tables](https://neon.com/docs/guides/tables)
- Render: [web service](https://render.com/docs/web-services), [แบบฟรี](https://render.com/docs/free), [deploy](https://render.com/docs/deploys), [Node version](https://render.com/docs/node-version), [environment variables](https://render.com/docs/configure-environment-variables), [rollback](https://render.com/docs/rollbacks)
- Vercel: [import จาก Git](https://vercel.com/docs/git), [environment variables](https://vercel.com/docs/environment-variables), [redeploy](https://vercel.com/docs/deployments/managing-deployments)
