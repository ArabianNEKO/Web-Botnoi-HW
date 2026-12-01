require('dotenv').config();
const path = require('path');
const express = require('express');
const { initDb } = require('./db');

for (const key of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`❌ ไม่พบ ${key} ในไฟล์ .env (ดูตัวอย่างใน .env.example)`);
    process.exit(1);
  }
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));

// เอกสาร API (OpenAPI) — ใช้ในหน้า /api-docs.html และนำไปเชื่อมกับ chatbot
const { buildSpec } = require('./openapi');
app.get('/api/openapi.json', (req, res) => {
  res.json(buildSpec(`${req.protocol}://${req.get('host')}`));
});

app.use('/api', (req, res) => res.status(404).json({ error: 'ไม่พบ API นี้' }));

// error handler กลาง
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์' });
});

const PORT = process.env.PORT || 3000;

initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`🛒 Mini Shop พร้อมใช้งานที่ http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('❌ เชื่อมต่อฐานข้อมูลไม่สำเร็จ:', err.message);
    process.exit(1);
  });
