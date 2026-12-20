const express = require('express');
const { db } = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', (_req, res) => {
  const products = db.prepare('SELECT * FROM products ORDER BY id ASC').all();
  return res.json({ products });
});

router.get('/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));
  if (!product) {
    return res.status(404).json({ error: 'Produk tidak ditemukan.' });
  }
  return res.json({ product });
});

router.post('/', authenticate, requireAdmin, (req, res) => {
  const { sku, name, display_name, weight, price, stock, roast_level, notes } = req.body || {};

  if (!sku || (!name && !display_name)) {
    return res.status(400).json({ error: 'Nama Produk dan SKU wajib diisi.' });
  }

  const normalizedSku = String(sku).trim().toUpperCase();
  const existing = db.prepare('SELECT id FROM products WHERE UPPER(sku) = ?').get(normalizedSku);
  if (existing) {
    return res.status(409).json({ error: `SKU ${normalizedSku} sudah digunakan.` });
  }

  const parsedStock = Math.max(0, Number.parseInt(stock ?? 0, 10) || 0);
  const parsedPrice = Math.max(1000, Number.parseInt(price ?? 35000, 10) || 35000);
  const cleanDisplayName = String(display_name || name).trim();
  const shortName = String(
    name || cleanDisplayName.replace(/^ave\s*coffee\s*-\s*/i, '')
  )
    .trim()
    .toUpperCase();

  const result = db
    .prepare(
      `INSERT INTO products (sku, name, display_name, weight, price, stock, roast_level, notes, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, '/assets/pouch.svg')`
    )
    .run(
      normalizedSku,
      shortName,
      cleanDisplayName,
      String(weight || '200g').trim(),
      parsedPrice,
      parsedStock,
      String(roast_level || 'MEDIUM ROAST').trim(),
      String(notes || 'NOTES: HINTS OF CARAMEL, HAZELNUT').trim()
    );

  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  return res.status(201).json({ product: created });
});

router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Produk tidak ditemukan.' });
  }

  const { sku, name, display_name, weight, price, stock, roast_level, notes } = req.body || {};
  const nextSku = sku ? String(sku).trim().toUpperCase() : existing.sku;

  if (nextSku !== existing.sku) {
    const duplicate = db.prepare('SELECT id FROM products WHERE UPPER(sku) = ? AND id != ?').get(nextSku, id);
    if (duplicate) {
      return res.status(409).json({ error: `SKU ${nextSku} sudah digunakan produk lain.` });
    }
  }

  const nextDisplayName = display_name ? String(display_name).trim() : existing.display_name;
  const nextName = name
    ? String(name).trim().toUpperCase()
    : display_name
      ? nextDisplayName.replace(/^ave\s*coffee\s*-\s*/i, '').trim().toUpperCase()
      : existing.name;
  const nextWeight = weight ? String(weight).trim() : existing.weight;
  const nextPrice = price !== undefined && price !== '' ? Math.max(0, Number.parseInt(price, 10) || 0) : existing.price;
  const nextStock = stock !== undefined && stock !== '' ? Math.max(0, Number.parseInt(stock, 10) || 0) : existing.stock;
  const nextRoast = roast_level ? String(roast_level).trim() : existing.roast_level;
  const nextNotes = notes ? String(notes).trim() : existing.notes;

  db.prepare(
    `UPDATE products
     SET sku = ?, name = ?, display_name = ?, weight = ?, price = ?, stock = ?, roast_level = ?, notes = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(nextSku, nextName, nextDisplayName, nextWeight, nextPrice, nextStock, nextRoast, nextNotes, id);

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  return res.json({ product: updated });
});

router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Produk tidak ditemukan.' });
  }

  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  return res.json({ deleted: true, id });
});

module.exports = router;
