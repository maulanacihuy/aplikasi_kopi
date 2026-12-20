const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'ave_coffee.db');
const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nama_lengkap TEXT NOT NULL,
    username TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('customer', 'admin')) DEFAULT 'customer',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    display_name TEXT NOT NULL,
    weight TEXT NOT NULL DEFAULT '200g',
    price INTEGER NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    roast_level TEXT NOT NULL DEFAULT 'MEDIUM ROAST',
    notes TEXT NOT NULL DEFAULT 'NOTES: HINTS OF CARAMEL, HAZELNUT',
    image_url TEXT NOT NULL DEFAULT '/assets/pouch.svg',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS cart_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, product_id)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT NOT NULL UNIQUE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    recipient_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    delivery_fee INTEGER NOT NULL DEFAULT 0,
    total_amount INTEGER NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'QRIS',
    payment_status TEXT NOT NULL DEFAULT 'SUDAH DIBAYAR',
    order_status TEXT NOT NULL CHECK(order_status IN ('DIPROSES', 'DIKIRIM', 'SUDAH SAMPAI')) DEFAULT 'DIPROSES',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    subtotal INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    comment TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare(
      'INSERT INTO users (nama_lengkap, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    );
    const adminHash = bcrypt.hashSync('admin123', 10);
    const customerHash = bcrypt.hashSync('customer123', 10);

    insertUser.run('Admin AVE Coffee', 'admin', 'admin@avecoffee.id', adminHash, 'admin');
    insertUser.run('Arya', 'arya', 'arya@avecoffee.id', customerHash, 'customer');
    insertUser.run('Agus Sutiyo', 'Agus', 'agussutiyo11@gmail.com', customerHash, 'customer');
    insertUser.run('Nalle', 'nalle', 'nalle@avecoffee.id', customerHash, 'customer');
    insertUser.run('Nabil', 'nabil', 'nabil@avecoffee.id', customerHash, 'customer');
  }

  const productCount = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
  if (productCount === 0) {
    const insertProduct = db.prepare(
      'INSERT INTO products (sku, name, display_name, weight, price, stock, roast_level, notes, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insertProduct.run(
      'AC001',
      'ROBUSTA',
      'Ave Coffee - Robusta',
      '200g',
      30000,
      12,
      'DARK ROAST',
      'NOTES: DARK CHOCOLATE, ROASTED NUT',
      '/assets/pouch.svg'
    );
    insertProduct.run(
      'AC002',
      'ARABICA',
      'Ave Coffee - Arabica',
      '200g',
      35000,
      12,
      'MEDIUM ROAST',
      'NOTES: HINTS OF CARAMEL, HAZELNUT',
      '/assets/pouch.svg'
    );
    insertProduct.run(
      'AC003',
      'LIBERIKA',
      'Ave Coffee - Liberika',
      '200g',
      50000,
      12,
      'MEDIUM DARK',
      'NOTES: JACKFRUIT, WOODY SPICE',
      '/assets/pouch.svg'
    );
    insertProduct.run(
      'AC004',
      'EXCELSA',
      'Ave Coffee - Excelsa',
      '200g',
      40000,
      12,
      'MEDIUM ROAST',
      'NOTES: FRUITY BERRY, SWEET COCOA',
      '/assets/pouch.svg'
    );
  }

  const orderCount = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
  if (orderCount === 0) {
    const nalle = db.prepare('SELECT id FROM users WHERE username = ?').get('nalle');
    const nabil = db.prepare('SELECT id FROM users WHERE username = ?').get('nabil');
    const arya = db.prepare('SELECT id FROM users WHERE username = ?').get('arya');

    const robusta = db.prepare('SELECT * FROM products WHERE sku = ?').get('AC001');
    const liberika = db.prepare('SELECT * FROM products WHERE sku = ?').get('AC003');
    const arabica = db.prepare('SELECT * FROM products WHERE sku = ?').get('AC002');

    const insertOrder = db.prepare(`
      INSERT INTO orders (order_code, user_id, recipient_name, phone, address, delivery_fee, total_amount, payment_method, payment_status, order_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'QRIS', 'SUDAH DIBAYAR', ?)
    `);
    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, price, quantity, subtotal)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const o1 = insertOrder.run('#AVC1001', nalle?.id || null, 'Nalle', '081234567890', 'Jl. Kopi Nusantara No. 1, Jakarta', 0, 20000, 'SUDAH SAMPAI');
    if (robusta) {
      insertItem.run(o1.lastInsertRowid, robusta.id, 'ROBUSTA', 20000, 1, 20000);
    }

    const o2 = insertOrder.run('#AVC1002', nabil?.id || null, 'Nabil', '081298765432', 'Jl. Arabika Indah No. 14, Bandung', 0, 220000, 'DIKIRIM');
    if (arabica && liberika) {
      insertItem.run(o2.lastInsertRowid, arabica.id, 'ARABICA', 35000, 2, 70000);
      insertItem.run(o2.lastInsertRowid, liberika.id, 'LIBERIKA', 50000, 3, 150000);
    }

    const o3 = insertOrder.run('#AVC1003', arya?.id || null, 'Arya', '081122334455', 'Jl. Sangrai No. 8, Yogyakarta', 0, 160000, 'DIKIRIM');
    if (liberika && robusta) {
      insertItem.run(o3.lastInsertRowid, liberika.id, 'LIBERIKA', 50000, 2, 100000);
      insertItem.run(o3.lastInsertRowid, robusta.id, 'ROBUSTA', 30000, 2, 60000);
    }
  }

  const reviewCount = db.prepare('SELECT COUNT(*) AS count FROM reviews').get().count;
  if (reviewCount === 0) {
    const insertReview = db.prepare(
      'INSERT INTO reviews (user_id, order_id, product_name, customer_name, comment) VALUES (?, ?, ?, ?, ?)'
    );
    insertReview.run(null, 1, 'ROBUSTA', 'NALLE', 'KOPI NYA PRIKITIW');
    insertReview.run(null, 2, 'ARABICA', 'SELE', 'KOPI NYA PRIKITIW');
    insertReview.run(null, 3, 'LIBERIKA', 'ARYA', 'AROMA HANGAT DAN CITA RASA AUTENTIK');
  }
}

seedDatabase();

module.exports = { db };
