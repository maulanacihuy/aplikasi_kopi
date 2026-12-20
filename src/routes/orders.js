const express = require('express');
const { db } = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function attachItems(orders) {
  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC');
  return orders.map((order) => ({
    ...order,
    items: getItems.all(order.id)
  }));
}

function generateNextOrderCode() {
  const row = db.prepare('SELECT MAX(id) AS maxId FROM orders').get();
  const nextNumber = 1001 + (row?.maxId || 0);
  return `#AVC${nextNumber}`;
}

router.post('/checkout', authenticate, (req, res) => {
  const { recipient_name, phone, address } = req.body || {};

  if (!recipient_name || !phone || !address) {
    return res.status(400).json({ error: 'Nama penerima, nomor telepon, dan alamat lengkap wajib diisi.' });
  }

  const cartItems = db
    .prepare(
      `SELECT c.product_id, c.quantity, p.name, p.price, p.stock
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.id ASC`
    )
    .all(req.user.id);

  if (cartItems.length === 0) {
    return res.status(400).json({ error: 'Keranjang masih kosong.' });
  }

  db.exec('BEGIN IMMEDIATE;');
  try {
    let totalAmount = 0;
    for (const item of cartItems) {
      const freshProduct = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id);
      if (!freshProduct || freshProduct.stock < item.quantity) {
        throw new Error(`Stok ${item.name} tidak mencukupi (tersisa ${freshProduct ? freshProduct.stock : 0}).`);
      }
      totalAmount += freshProduct.price * item.quantity;
    }

    const orderCode = generateNextOrderCode();
    const orderResult = db
      .prepare(
        `INSERT INTO orders (
           order_code, user_id, recipient_name, phone, address,
           delivery_fee, total_amount, payment_method, payment_status, order_status
         ) VALUES (?, ?, ?, ?, ?, 0, ?, 'QRIS', 'SUDAH DIBAYAR', 'DIPROSES')`
      )
      .run(
        orderCode,
        req.user.id,
        String(recipient_name).trim(),
        String(phone).trim(),
        String(address).trim(),
        totalAmount
      );

    const orderId = orderResult.lastInsertRowid;
    const insertOrderItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, product_name, price, quantity, subtotal)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const decrementStock = db.prepare(
      `UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?`
    );

    for (const item of cartItems) {
      const subtotal = item.price * item.quantity;
      insertOrderItem.run(orderId, item.product_id, item.name, item.price, item.quantity, subtotal);
      decrementStock.run(item.quantity, item.product_id);
    }

    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
    db.exec('COMMIT;');

    const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const [orderWithItems] = attachItems([createdOrder]);
    return res.status(201).json({ order: orderWithItems });
  } catch (err) {
    db.exec('ROLLBACK;');
    return res.status(400).json({ error: err.message || 'Gagal memproses checkout.' });
  }
});

router.get('/my', authenticate, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  return res.json({ orders: attachItems(orders) });
});

router.get('/', authenticate, requireAdmin, (_req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY id ASC').all();
  return res.json({ orders: attachItems(orders) });
});

router.get('/:id', authenticate, (req, res) => {
  const id = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!order) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  }
  if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Tidak memiliki akses ke pesanan ini.' });
  }
  const [orderWithItems] = attachItems([order]);
  return res.json({ order: orderWithItems });
});

router.patch('/:id/status', authenticate, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { order_status } = req.body || {};
  const allowed = ['DIPROSES', 'DIKIRIM', 'SUDAH SAMPAI'];

  if (!allowed.includes(order_status)) {
    return res.status(400).json({ error: 'Status pesanan harus DIPROSES, DIKIRIM, atau SUDAH SAMPAI.' });
  }

  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  }

  db.prepare('UPDATE orders SET order_status = ? WHERE id = ?').run(order_status, id);
  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  const [orderWithItems] = attachItems([updated]);
  return res.json({ order: orderWithItems });
});

module.exports = router;
