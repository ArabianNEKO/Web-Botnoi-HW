const { Pool, types } = require('pg');
const bcrypt = require('bcryptjs');

// ให้ NUMERIC (ราคา) ออกมาเป็น number แทน string
types.setTypeParser(1700, (v) => parseFloat(v));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL, // Neon ใส่ sslmode=require มาใน URL แล้ว
  max: 5,
});

const schema = `
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price       NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url   TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id               SERIAL PRIMARY KEY,
  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total            NUMERIC(10,2) NOT NULL,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','paid','shipped','completed','cancelled')),
  shipping_name    TEXT NOT NULL,
  shipping_phone   TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id           SERIAL PRIMARY KEY,
  order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  price        NUMERIC(10,2) NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity > 0)
);
`;

const sampleProducts = [
  ['เสื้อยืดคอตตอน', 'เสื้อยืดผ้าคอตตอน 100% ใส่สบาย ระบายอากาศดี', 299, 50, 'https://picsum.photos/seed/tshirt/400/300'],
  ['กระเป๋าผ้า Tote', 'กระเป๋าผ้าแคนวาส ใส่ของได้เยอะ รักษ์โลก', 199, 30, 'https://picsum.photos/seed/tote/400/300'],
  ['แก้วเซรามิก', 'แก้วกาแฟเซรามิก ขนาด 350 ml', 159, 40, 'https://picsum.photos/seed/mug/400/300'],
  ['สมุดโน้ต A5', 'สมุดโน้ตปกแข็ง 120 แผ่น กระดาษถนอมสายตา', 89, 100, 'https://picsum.photos/seed/notebook/400/300'],
  ['หูฟังไร้สาย', 'หูฟังบลูทูธ แบตอึด 20 ชั่วโมง', 890, 15, 'https://picsum.photos/seed/earbuds/400/300'],
  ['ขวดน้ำสแตนเลส', 'เก็บความเย็นได้ 24 ชั่วโมง ขนาด 600 ml', 349, 25, 'https://picsum.photos/seed/bottle/400/300'],
];

async function initDb() {
  await pool.query(schema);

  // สร้างแอดมินครั้งแรก ถ้ายังไม่มี
  const { rows: admins } = await pool.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (admins.length === 0) {
    const email = (process.env.ADMIN_EMAIL || 'admin@shop.com').toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'admin123';
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', $1, $2, 'admin')
       ON CONFLICT (email) DO UPDATE SET role = 'admin'`,
      [email, hash]
    );
    console.log(`👤 สร้างบัญชีแอดมิน: ${email}`);
  }

  // ใส่สินค้าตัวอย่าง ถ้ายังไม่มีสินค้าเลย
  const { rows: cnt } = await pool.query('SELECT COUNT(*)::int AS n FROM products');
  if (cnt[0].n === 0) {
    for (const p of sampleProducts) {
      await pool.query(
        'INSERT INTO products (name, description, price, stock, image_url) VALUES ($1,$2,$3,$4,$5)',
        p
      );
    }
    console.log(`📦 เพิ่มสินค้าตัวอย่าง ${sampleProducts.length} รายการ`);
  }
}

module.exports = { pool, initDb };
