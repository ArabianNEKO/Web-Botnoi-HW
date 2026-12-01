const express = require('express');
const { pool } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const STATUSES = ['pending', 'paid', 'shipped', 'completed', 'cancelled'];

// ดึงคำสั่งซื้อพร้อมรายการสินค้า
async function loadOrders(whereSql = '', params = []) {
  const { rows } = await pool.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email,
            COALESCE(json_agg(json_build_object(
              'product_id', oi.product_id, 'product_name', oi.product_name,
              'price', oi.price, 'quantity', oi.quantity) ORDER BY oi.id)
              FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
     FROM orders o
     JOIN users u ON u.id = o.user_id
     LEFT JOIN order_items oi ON oi.order_id = o.id
     ${whereSql}
     GROUP BY o.id, u.name, u.email
     ORDER BY o.id DESC`,
    params
  );
  return rows;
}

// สร้างคำสั่งซื้อ (ลูกค้า)
router.post('/', requireAuth, async (req, res, next) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const shipping = req.body.shipping || {};
  const name = String(shipping.name || '').trim();
  const phone = String(shipping.phone || '').trim();
  const address = String(shipping.address || '').trim();

  if (!items.length) return res.status(400).json({ error: 'ตะกร้าว่าง' });
  if (!name || !phone || !address) return res.status(400).json({ error: 'กรุณากรอกข้อมูลจัดส่งให้ครบ' });

  // รวมสินค้าที่ซ้ำกัน
  const qtyById = new Map();
  for (const it of items) {
    const id = Number(it.productId);
    const qty = Number(it.quantity);
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ error: 'ข้อมูลสินค้าในตะกร้าไม่ถูกต้อง' });
    }
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // ล็อกแถวสินค้าไว้ กันขายเกินสต็อกเมื่อมีคนสั่งพร้อมกัน
    const ids = [...qtyById.keys()];
    const { rows: products } = await client.query(
      'SELECT * FROM products WHERE id = ANY($1::int[]) ORDER BY id FOR UPDATE',
      [ids]
    );
    if (products.length !== ids.length) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'มีสินค้าบางรายการถูกลบไปแล้ว กรุณาตรวจสอบตะกร้า' });
    }

    let total = 0;
    for (const p of products) {
      const qty = qtyById.get(p.id);
      if (p.stock < qty) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `"${p.name}" เหลือในสต็อกเพียง ${p.stock} ชิ้น` });
      }
      total += p.price * qty;
    }
    total = Math.round(total * 100) / 100;

    const { rows: orderRows } = await client.query(
      `INSERT INTO orders (user_id, total, shipping_name, shipping_phone, shipping_address)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [req.user.id, total, name, phone, address]
    );
    const orderId = orderRows[0].id;

    for (const p of products) {
      const qty = qtyById.get(p.id);
      await client.query(
        'INSERT INTO order_items (order_id, product_id, product_name, price, quantity) VALUES ($1,$2,$3,$4,$5)',
        [orderId, p.id, p.name, p.price, qty]
      );
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [qty, p.id]);
    }

    await client.query('COMMIT');
    res.status(201).json({ id: orderId, total });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

// คำสั่งซื้อของฉัน
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    res.json(await loadOrders('WHERE o.user_id = $1', [req.user.id]));
  } catch (err) {
    next(err);
  }
});

// ---------- แอดมิน ----------
router.get('/', requireAdmin, async (req, res, next) => {
  try {
    res.json(await loadOrders());
  } catch (err) {
    next(err);
  }
});

router.get('/stats', requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM products) AS products,
        (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS customers,
        (SELECT COUNT(*)::int FROM orders) AS orders,
        (SELECT COUNT(*)::int FROM orders WHERE status = 'pending') AS pending,
        (SELECT COALESCE(SUM(total),0) FROM orders WHERE status <> 'cancelled') AS revenue
    `);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// เปลี่ยนสถานะคำสั่งซื้อ (ยกเลิกแล้วคืนสต็อกให้อัตโนมัติ)
router.patch('/:id/status', requireAdmin, async (req, res, next) => {
  const status = String(req.body.status || '');
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'สถานะไม่ถูกต้อง' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [Number(req.params.id) || 0]);
    const order = rows[0];
    if (!order) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'ไม่พบคำสั่งซื้อ' });
    }
    if (order.status === 'cancelled' && status !== 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'คำสั่งซื้อที่ยกเลิกแล้วเปลี่ยนสถานะไม่ได้' });
    }

    if (status === 'cancelled' && order.status !== 'cancelled') {
      await client.query(
        `UPDATE products p SET stock = p.stock + oi.quantity
         FROM order_items oi WHERE oi.order_id = $1 AND oi.product_id = p.id`,
        [order.id]
      );
    }
    await client.query('UPDATE orders SET status = $1 WHERE id = $2', [status, order.id]);
    await client.query('COMMIT');
    res.json({ id: order.id, status });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
