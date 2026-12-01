const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

function parseProduct(body) {
  const name = String(body.name || '').trim();
  const description = String(body.description || '').trim();
  const price = Number(body.price);
  const stock = Number(body.stock);
  const image_url = String(body.image_url || '').trim();

  if (!name) return { error: 'กรุณากรอกชื่อสินค้า' };
  if (!Number.isFinite(price) || price < 0) return { error: 'ราคาไม่ถูกต้อง' };
  if (!Number.isInteger(stock) || stock < 0) return { error: 'จำนวนสต็อกต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป' };
  return { data: [name, description, price, stock, image_url] };
}

// รายการสินค้า (ค้นหาได้ด้วย ?q=)
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const { rows } = q
      ? await pool.query(
          'SELECT * FROM products WHERE name ILIKE $1 OR description ILIKE $1 ORDER BY id DESC',
          [`%${q}%`]
        )
      : await pool.query('SELECT * FROM products ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// สินค้าชิ้นเดียว
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [Number(req.params.id) || 0]);
    if (!rows[0]) return res.status(404).json({ error: 'ไม่พบสินค้า' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ---------- แอดมิน ----------
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { error, data } = parseProduct(req.body);
    if (error) return res.status(400).json({ error });
    const { rows } = await pool.query(
      'INSERT INTO products (name, description, price, stock, image_url) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      data
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { error, data } = parseProduct(req.body);
    if (error) return res.status(400).json({ error });
    const { rows } = await pool.query(
      `UPDATE products SET name=$1, description=$2, price=$3, stock=$4, image_url=$5
       WHERE id=$6 RETURNING *`,
      [...data, Number(req.params.id) || 0]
    );
    if (!rows[0]) return res.status(404).json({ error: 'ไม่พบสินค้า' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM products WHERE id = $1', [Number(req.params.id) || 0]);
    if (!result.rowCount) return res.status(404).json({ error: 'ไม่พบสินค้า' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
