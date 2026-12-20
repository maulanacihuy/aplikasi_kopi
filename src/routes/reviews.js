const express = require('express');
const { db } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', (_req, res) => {
  const reviews = db.prepare('SELECT * FROM reviews ORDER BY id DESC').all();
  return res.json({ reviews });
});

router.post('/', authenticate, (req, res) => {
  const { order_id, product_name, comment } = req.body || {};
  if (!comment || !String(comment).trim()) {
    return res.status(400).json({ error: 'Ulasan tidak boleh kosong.' });
  }

  let resolvedProductName = product_name ? String(product_name).trim().toUpperCase() : '';
  let resolvedOrderId = order_id ? Number(order_id) : null;

  if (resolvedOrderId && !resolvedProductName) {
    const items = db.prepare('SELECT product_name FROM order_items WHERE order_id = ?').all(resolvedOrderId);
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

  const result = db
    .prepare('INSERT INTO reviews (user_id, order_id, product_name, customer_name, comment) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, resolvedOrderId, resolvedProductName, customerName, String(comment).trim());

  const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid);
  return res.status(201).json({ review: created });
});

module.exports = router;
