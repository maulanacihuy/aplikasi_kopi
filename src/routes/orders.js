const express = require('express');
const { db } = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

class CheckoutError extends Error {}

async function attachItems(orders) {
  if (orders.length === 0) return [];

  const placeholders = orders.map(() => '?').join(', ');
  const items = await db.all(
    `SELECT * FROM order_items
     WHERE order_id IN (${placeholders})
     ORDER BY id ASC`,
    orders.map((order) => order.id),
  );
  const itemsByOrder = new Map();
  for (const item of items) {
    const orderItems = itemsByOrder.get(item.order_id) ?? [];
    orderItems.push(item);
    itemsByOrder.set(item.order_id, orderItems);
  }

  return orders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id) ?? [],
  }));
}

router.post('/checkout', authenticate, async (req, res) => {
  const { recipient_name, phone, address } = req.body || {};

  if (!recipient_name || !phone || !address) {
    return res.status(400).json({
      error: 'Nama penerima, nomor telepon, dan alamat lengkap wajib diisi.',
    });
  }

  const connection = await db.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [cartItems] = await connection.execute(
      `SELECT c.product_id, c.quantity, p.name, p.price, p.stock
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.id ASC
       FOR UPDATE`,
      [req.user.id],
    );

    if (cartItems.length === 0) {
      throw new CheckoutError('Keranjang masih kosong.');
    }

    let totalAmount = 0;
    for (const item of cartItems) {
      if (Number(item.stock) < Number(item.quantity)) {
        throw new CheckoutError(
          `Stok ${item.name} tidak mencukupi (tersisa ${item.stock}).`,
        );
      }
      totalAmount += Number(item.price) * Number(item.quantity);
    }

    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
         order_code, user_id, recipient_name, phone, address,
         delivery_fee, total_amount, payment_method, payment_status, order_status
       ) VALUES (CONCAT('PENDING-', UUID()), ?, ?, ?, ?, 0, ?, 'QRIS', 'SUDAH DIBAYAR', 'DIPROSES')`,
      [
        req.user.id,
        String(recipient_name).trim(),
        String(phone).trim(),
        String(address).trim(),
        totalAmount,
      ],
    );
    const orderId = Number(orderResult.insertId);
    const orderCode = `#AVC${1000 + orderId}`;
    await connection.execute('UPDATE orders SET order_code = ? WHERE id = ?', [
      orderCode,
      orderId,
    ]);

    for (const item of cartItems) {
      const quantity = Number(item.quantity);
      const price = Number(item.price);
      await connection.execute(
        `INSERT INTO order_items (order_id, product_id, product_name, price, quantity, subtotal)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.name,
          price,
          quantity,
          price * quantity,
        ],
      );
      const [stockUpdate] = await connection.execute(
        `UPDATE products
         SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND stock >= ?`,
        [quantity, item.product_id, quantity],
      );
      if (stockUpdate.affectedRows !== 1) {
        throw new CheckoutError(
          `Stok ${item.name} tidak mencukupi untuk menyelesaikan pesanan.`,
        );
      }
    }

    await connection.execute('DELETE FROM cart_items WHERE user_id = ?', [
      req.user.id,
    ]);
    await connection.commit();
    transactionStarted = false;

    const createdOrder = await db.get('SELECT * FROM orders WHERE id = ?', [
      orderId,
    ]);
    const [orderWithItems] = await attachItems([createdOrder]);
    return res.status(201).json({ order: orderWithItems });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    if (error instanceof CheckoutError) {
      return res.status(400).json({ error: error.message });
    }
    throw error;
  } finally {
    connection.release();
  }
});

router.get('/my', authenticate, async (req, res) => {
  const orders = await db.all(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC',
    [req.user.id],
  );
  return res.json({ orders: await attachItems(orders) });
});

router.get('/', authenticate, requireAdmin, async (_req, res) => {
  const orders = await db.all('SELECT * FROM orders ORDER BY id ASC');
  return res.json({ orders: await attachItems(orders) });
});

router.get('/:id', authenticate, async (req, res) => {
  const id = Number(req.params.id);
  const order = await db.get('SELECT * FROM orders WHERE id = ?', [id]);
  if (!order) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  }
  if (
    req.user.role !== 'admin' &&
    Number(order.user_id) !== Number(req.user.id)
  ) {
    return res.status(403).json({ error: 'Tidak memiliki akses ke pesanan ini.' });
  }
  const [orderWithItems] = await attachItems([order]);
  return res.json({ order: orderWithItems });
});

router.patch('/:id/status', authenticate, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { order_status } = req.body || {};
  const allowed = ['DIPROSES', 'DIKIRIM', 'SUDAH SAMPAI'];

  if (!allowed.includes(order_status)) {
    return res.status(400).json({
      error: 'Status pesanan harus DIPROSES, DIKIRIM, atau SUDAH SAMPAI.',
    });
  }

  const existing = await db.get('SELECT * FROM orders WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  }

  await db.run('UPDATE orders SET order_status = ? WHERE id = ?', [
    order_status,
    id,
  ]);
  const updated = await db.get('SELECT * FROM orders WHERE id = ?', [id]);
  const [orderWithItems] = await attachItems([updated]);
  return res.json({ order: orderWithItems });
});

module.exports = router;
