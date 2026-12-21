const express = require('express');
const { db } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (_req, res) => {
  const reviews = await db.all('SELECT * FROM reviews ORDER BY id DESC');
  return res.json({ reviews });
});

router.post('/', authenticate, async (req, res) => {
  const { order_id, product_name, comment } = req.body || {};
  if (!comment || !String(comment).trim()) {
    return res.status(400).json({ error: 'Ulasan tidak boleh kosong.' });
  }

  let resolvedProductName = product_name ? String(product_name).trim().toUpperCase() : '';
  let resolvedOrderId = order_id ? Number(order_id) : null;

  if (resolvedOrderId && !resolvedProductName) {
    const items = await db.all(
      'SELECT product_name FROM order_items WHERE order_id = ?',
      [resolvedOrderId],
    );
    if (items.length > 0) {
      resolvedProductName = items.map((i) => i.product_name).join(', ');
    }
  }

  if (!resolvedProductName) {
    resolvedProductName = 'AVE COFFEE';
  }

  const customerName = String(req.user.username || req.user.nama_lengkap || 'CUSTOMER')
    .trim()
    .toUpperCase();

  const result = await db.run(
    'INSERT INTO reviews (user_id, order_id, product_name, customer_name, comment) VALUES (?, ?, ?, ?, ?)',
    [
      req.user.id,
      resolvedOrderId,
      resolvedProductName,
      customerName,
      String(comment).trim(),
    ],
  );

  const created = await db.get('SELECT * FROM reviews WHERE id = ?', [
    result.insertId,
  ]);
  return res.status(201).json({ review: created });
});

module.exports = router;
