const express = require('express');
const { db } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

async function getCartPayload(userId) {
  const items = await db.all(
    `SELECT
         c.id AS cart_item_id,
         c.product_id,
         c.quantity,
         p.sku,
         p.name,
         p.display_name,
         p.weight,
         p.price,
         p.stock,
         p.image_url,
         (p.price * c.quantity) AS subtotal
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.id ASC`,
    [userId],
  );

  const subtotalAmount = items.reduce(
    (sum, item) => sum + Number(item.subtotal),
    0,
  );
  const deliveryFee = 0;
  const totalAmount = subtotalAmount + deliveryFee;

  return {
    items,
    deliveryFee,
    subtotalAmount,
    totalAmount
  };
}

router.get('/', authenticate, async (req, res) => {
  return res.json(await getCartPayload(req.user.id));
});

router.post('/items', authenticate, async (req, res) => {
  const { productId, quantity = 1 } = req.body || {};
  const pid = Number(productId);
  const qty = Math.max(1, Number.parseInt(quantity, 10) || 1);

  const product = await db.get('SELECT * FROM products WHERE id = ?', [pid]);
  if (!product) {
    return res.status(404).json({ error: 'Produk tidak ditemukan.' });
  }
  if (product.stock <= 0) {
    return res.status(400).json({ error: `Stok ${product.name} sedang habis.` });
  }

  const existing = await db.get(
    'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?',
    [req.user.id, pid],
  );

  const targetQty = (existing ? existing.quantity : 0) + qty;
  if (targetQty > product.stock) {
    return res.status(400).json({ error: `Stok ${product.name} hanya tersisa ${product.stock}.` });
  }

  if (existing) {
    await db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [
      targetQty,
      existing.id,
    ]);
  } else {
    await db.run(
      'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
      [req.user.id, pid, qty],
    );
  }

  return res.json(await getCartPayload(req.user.id));
});

router.patch('/items/:productId', authenticate, async (req, res) => {
  const pid = Number(req.params.productId);
  const qty = Number.parseInt(req.body?.quantity, 10);

  if (Number.isNaN(qty)) {
    return res.status(400).json({ error: 'Jumlah tidak valid.' });
  }

  const existing = await db.get(
    'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?',
    [req.user.id, pid],
  );

  if (!existing) {
    return res.status(404).json({ error: 'Item tidak ada di keranjang.' });
  }

  if (qty <= 0) {
    await db.run('DELETE FROM cart_items WHERE id = ?', [existing.id]);
    return res.json(await getCartPayload(req.user.id));
  }

  const product = await db.get('SELECT * FROM products WHERE id = ?', [pid]);
  if (!product) {
    return res.status(404).json({ error: 'Produk tidak ditemukan.' });
  }

  if (qty > product.stock) {
    return res.status(400).json({ error: `Stok ${product.name} hanya tersisa ${product.stock}.` });
  }

  await db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [
    qty,
    existing.id,
  ]);
  return res.json(await getCartPayload(req.user.id));
});

router.delete('/items/:productId', authenticate, async (req, res) => {
  const pid = Number(req.params.productId);
  await db.run('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [
    req.user.id,
    pid,
  ]);
  return res.json(await getCartPayload(req.user.id));
});

module.exports = router;
