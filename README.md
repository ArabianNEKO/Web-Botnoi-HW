# 🛒 Mini Shop — ร้านค้าออนไลน์ขนาดเล็ก

เว็บร้านค้าออนไลน์แบบเต็มระบบ (Full-stack)

- **หน้าบ้าน (Frontend):** HTML + CSS + JavaScript (ไม่ใช้เฟรมเวิร์ก)
- **หลังบ้าน (Backend):** Node.js + Express (REST API)
- **ฐานข้อมูล:** PostgreSQL บน [Neon](https://neon.tech)
- **ยืนยันตัวตน:** JWT + เข้ารหัสรหัสผ่านด้วย bcrypt

## ฟีเจอร์

**ลูกค้า**
- สมัครสมาชิก / เข้าสู่ระบบ
- ดูและค้นหาสินค้า
- ตะกร้าสินค้า (เพิ่ม / แก้จำนวน / ลบ)
- สั่งซื้อพร้อมกรอกที่อยู่จัดส่ง (ระบบตัดสต็อกให้อัตโนมัติ)
- ดูประวัติคำสั่งซื้อและสถานะ

**แอดมิน (หลังบ้าน)**
- แดชบอร์ด: ยอดขาย, จำนวนคำสั่งซื้อ, ลูกค้า, สินค้า
- เพิ่ม / แก้ไข / ลบสินค้า
- ดูคำสั่งซื้อทั้งหมดและเปลี่ยนสถานะ (ถ้ายกเลิก ระบบจะคืนสต็อกให้)

## วิธีติดตั้ง

1. สร้างโปรเจกต์ที่ [console.neon.tech](https://console.neon.tech) แล้วคัดลอก **Connection string**
2. คัดลอกไฟล์ `.env.example` เป็น `.env` แล้วใส่ค่า `DATABASE_URL` และ `JWT_SECRET`
3. ติดตั้งและรัน

```bash
npm install
npm start        # หรือ npm run dev (รีสตาร์ตอัตโนมัติเมื่อแก้โค้ด)
```

4. เปิด http://localhost:3000

ครั้งแรกที่รัน ระบบจะสร้างตาราง สร้างบัญชีแอดมิน และใส่สินค้าตัวอย่างให้อัตโนมัติ

| บัญชีแอดมิน (ค่าเริ่มต้น) | |
|---|---|
| อีเมล | `admin@shop.com` |
| รหัสผ่าน | `admin123` |

(เปลี่ยนได้ที่ `ADMIN_EMAIL` / `ADMIN_PASSWORD` ใน `.env` ก่อนรันครั้งแรก)

## โครงสร้างโปรเจกต์

```
├── src/
│   ├── server.js            # จุดเริ่มต้นเซิร์ฟเวอร์
│   ├── db.js                # เชื่อมต่อ Neon + สร้างตาราง + ข้อมูลตัวอย่าง
│   ├── middleware/auth.js   # ตรวจสอบ JWT / สิทธิ์แอดมิน
│   └── routes/
│       ├── auth.js          # สมัคร / ล็อกอิน
│       ├── products.js      # สินค้า
│       └── orders.js        # คำสั่งซื้อ
└── public/                  # หน้าเว็บ
    ├── index.html           # หน้าแรก (รายการสินค้า)
    ├── cart.html            # ตะกร้า + ชำระเงิน
    ├── orders.html          # คำสั่งซื้อของฉัน
    ├── login.html / register.html
    ├── admin.html           # หลังบ้าน
    ├── css/style.css
    └── js/common.js
```

## ตารางฐานข้อมูล

| ตาราง | คอลัมน์หลัก |
|---|---|
| `users` | id, name, email, password_hash, role (customer/admin) |
| `products` | id, name, description, price, stock, image_url |
| `orders` | id, user_id, total, status, shipping_name, shipping_phone, shipping_address |
| `order_items` | id, order_id, product_id, product_name, price, quantity |

## API

**เอกสาร API แบบโต้ตอบได้ (Swagger UI):** http://localhost:3000/api-docs.html
**OpenAPI spec (JSON):** http://localhost:3000/api/openapi.json — นำไปใช้กับ chatbot / Postman ได้

> ⚠️ Chatbot บนคลาวด์เรียก `localhost` ไม่ได้ ต้องเปิดเซิร์ฟเวอร์ให้เข้าถึงจากภายนอกก่อน
> เช่น deploy ขึ้น Render / Railway หรือใช้ `ngrok http 3000` ระหว่างทดสอบ

| Method | Path | สิทธิ์ | คำอธิบาย |
|---|---|---|---|
| POST | `/api/auth/register` | - | สมัครสมาชิก |
| POST | `/api/auth/login` | - | เข้าสู่ระบบ |
| GET | `/api/auth/me` | ผู้ใช้ | ข้อมูลผู้ใช้ปัจจุบัน |
| GET | `/api/products?q=` | - | รายการสินค้า / ค้นหา |
| GET | `/api/products/:id` | - | สินค้าชิ้นเดียว |
| POST | `/api/products` | แอดมิน | เพิ่มสินค้า |
| PUT | `/api/products/:id` | แอดมิน | แก้ไขสินค้า |
| DELETE | `/api/products/:id` | แอดมิน | ลบสินค้า |
| POST | `/api/orders` | ผู้ใช้ | สั่งซื้อ |
| GET | `/api/orders/my` | ผู้ใช้ | คำสั่งซื้อของฉัน |
| GET | `/api/orders` | แอดมิน | คำสั่งซื้อทั้งหมด |
| GET | `/api/orders/stats` | แอดมิน | สถิติแดชบอร์ด |
| PATCH | `/api/orders/:id/status` | แอดมิน | เปลี่ยนสถานะคำสั่งซื้อ |
