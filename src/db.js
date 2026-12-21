const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'ave_coffee',
  password: process.env.DB_PASSWORD || 'ave_coffee_local_password',
  database: process.env.DB_NAME || 'ave_coffee',
  allowPublicKeyRetrieval:
    process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

async function all(sql, values = []) {
  const [rows] = await pool.execute(sql, values);
  return rows;
}

async function get(sql, values = []) {
  const rows = await all(sql, values);
  return rows[0] ?? null;
}

async function run(sql, values = []) {
  const [result] = await pool.execute(sql, values);
  return result;
}

const db = {
  all,
  get,
  run,
  getConnection: () => pool.getConnection(),
  end: () => pool.end(),
};

async function createTables() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      nama_lengkap VARCHAR(255) NOT NULL,
      username VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'customer',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT users_role_check CHECK (role IN ('customer', 'admin'))
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS products (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      sku VARCHAR(64) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      display_name VARCHAR(255) NOT NULL,
      weight VARCHAR(64) NOT NULL DEFAULT '200g',
      price INT NOT NULL,
      stock INT NOT NULL DEFAULT 0,
      roast_level VARCHAR(100) NOT NULL DEFAULT 'MEDIUM ROAST',
      notes TEXT NOT NULL,
      image_url VARCHAR(512) NOT NULL DEFAULT '/assets/pouch.svg',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS cart_items (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id INT UNSIGNED NOT NULL,
      product_id INT UNSIGNED NOT NULL,
      quantity INT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY cart_items_user_product_unique (user_id, product_id),
      CONSTRAINT cart_items_quantity_check CHECK (quantity > 0),
      CONSTRAINT cart_items_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT cart_items_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS orders (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_code VARCHAR(48) NOT NULL UNIQUE,
      user_id INT UNSIGNED NULL,
      recipient_name VARCHAR(255) NOT NULL,
      phone VARCHAR(64) NOT NULL,
      address TEXT NOT NULL,
      delivery_fee INT NOT NULL DEFAULT 0,
      total_amount INT NOT NULL,
      payment_method VARCHAR(32) NOT NULL DEFAULT 'QRIS',
      payment_status VARCHAR(64) NOT NULL DEFAULT 'SUDAH DIBAYAR',
      order_status VARCHAR(32) NOT NULL DEFAULT 'DIPROSES',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT orders_status_check CHECK (order_status IN ('DIPROSES', 'DIKIRIM', 'SUDAH SAMPAI')),
      CONSTRAINT orders_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS order_items (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_id INT UNSIGNED NOT NULL,
      product_id INT UNSIGNED NULL,
      product_name VARCHAR(255) NOT NULL,
      price INT NOT NULL,
      quantity INT NOT NULL,
      subtotal INT NOT NULL,
      CONSTRAINT order_items_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      CONSTRAINT order_items_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS reviews (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id INT UNSIGNED NULL,
      order_id INT UNSIGNED NULL,
      product_name VARCHAR(255) NOT NULL,
      customer_name VARCHAR(255) NOT NULL,
      comment TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT reviews_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      CONSTRAINT reviews_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  ];

  for (const statement of statements) {
    await pool.query(statement);
  }
}

async function seedDatabase() {
  const userCount = Number((await db.get('SELECT COUNT(*) AS count FROM users')).count);
  if (userCount === 0) {
    const users = [
      ['Admin AVE Coffee', 'admin', 'admin@avecoffee.id', 'admin'],
      ['Arya', 'arya', 'arya@avecoffee.id', 'customer'],
      ['Agus Sutiyo', 'Agus', 'agussutiyo11@gmail.com', 'customer'],
      ['Nalle', 'nalle', 'nalle@avecoffee.id', 'customer'],
      ['Nabil', 'nabil', 'nabil@avecoffee.id', 'customer'],
    ];
    for (const [name, username, email, role] of users) {
      await db.run(
        'INSERT INTO users (nama_lengkap, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        [
          name,
          username,
          email,
          bcrypt.hashSync(`${username.toLowerCase()}123`, 10),
          role,
        ],
      );
    }
  }

  const productCount = Number((await db.get('SELECT COUNT(*) AS count FROM products')).count);
  if (productCount === 0) {
    const products = [
      [
        'AC001',
        'ROBUSTA',
        'Ave Coffee - Robusta',
        '200g',
        30000,
        12,
        'DARK ROAST',
        'NOTES: DARK CHOCOLATE, ROASTED NUT',
      ],
      [
        'AC002',
        'ARABICA',
        'Ave Coffee - Arabica',
        '200g',
        35000,
        12,
        'MEDIUM ROAST',
        'NOTES: HINTS OF CARAMEL, HAZELNUT',
      ],
      [
        'AC003',
        'LIBERIKA',
        'Ave Coffee - Liberika',
        '200g',
        50000,
        12,
        'MEDIUM DARK',
        'NOTES: JACKFRUIT, WOODY SPICE',
      ],
      [
        'AC004',
        'EXCELSA',
        'Ave Coffee - Excelsa',
        '200g',
        40000,
        12,
        'MEDIUM ROAST',
        'NOTES: FRUITY BERRY, SWEET COCOA',
      ],
    ];
    for (const product of products) {
      await db.run(
        `INSERT INTO products
           (sku, name, display_name, weight, price, stock, roast_level, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        product,
      );
    }
  }

  const orderCount = Number((await db.get('SELECT COUNT(*) AS count FROM orders')).count);
  if (orderCount === 0) {
    const nalle = await db.get('SELECT id FROM users WHERE username = ?', ['nalle']);
    const nabil = await db.get('SELECT id FROM users WHERE username = ?', ['nabil']);
    const arya = await db.get('SELECT id FROM users WHERE username = ?', ['arya']);
    const robusta = await db.get('SELECT * FROM products WHERE sku = ?', ['AC001']);
    const liberika = await db.get('SELECT * FROM products WHERE sku = ?', ['AC003']);
    const arabica = await db.get('SELECT * FROM products WHERE sku = ?', ['AC002']);
    const orders = [
      {
        userId: nalle?.id ?? null,
        name: 'Nalle',
        phone: '081234567890',
        address: 'Jl. Kopi Nusantara No. 1, Jakarta',
        status: 'SUDAH SAMPAI',
        items: robusta ? [[robusta, 1, 20000]] : [],
      },
      {
        userId: nabil?.id ?? null,
        name: 'Nabil',
        phone: '081298765432',
        address: 'Jl. Arabika Indah No. 14, Bandung',
        status: 'DIKIRIM',
        items: [
          ...(arabica ? [[arabica, 2, 35000]] : []),
          ...(liberika ? [[liberika, 3, 50000]] : []),
        ],
      },
      {
        userId: arya?.id ?? null,
        name: 'Arya',
        phone: '081122334455',
        address: 'Jl. Sangrai No. 8, Yogyakarta',
        status: 'DIKIRIM',
        items: [
          ...(liberika ? [[liberika, 2, 50000]] : []),
          ...(robusta ? [[robusta, 2, 30000]] : []),
        ],
      },
    ];

    for (const order of orders) {
      const totalAmount = order.items.reduce(
        (sum, [product, quantity, price]) => sum + price * quantity,
        0,
      );
      const { insertId: orderId } = await db.run(
        `INSERT INTO orders
           (order_code, user_id, recipient_name, phone, address, delivery_fee,
            total_amount, payment_method, payment_status, order_status)
         VALUES (CONCAT('PENDING-', UUID()), ?, ?, ?, ?, 0, ?, 'QRIS', 'SUDAH DIBAYAR', ?)`,
        [
          order.userId,
          order.name,
          order.phone,
          order.address,
          totalAmount,
          order.status,
        ],
      );
      await db.run('UPDATE orders SET order_code = ? WHERE id = ?', [
        `#AVC${1000 + Number(orderId)}`,
        orderId,
      ]);
      for (const [product, quantity, price] of order.items) {
        await db.run(
          `INSERT INTO order_items
             (order_id, product_id, product_name, price, quantity, subtotal)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            product.id,
            product.name,
            price,
            quantity,
            price * quantity,
          ],
        );
      }
    }
  }

  const reviewCount = Number((await db.get('SELECT COUNT(*) AS count FROM reviews')).count);
  if (reviewCount === 0) {
    const reviews = [
      [null, 1, 'ROBUSTA', 'NALLE', 'KOPI NYA PRIKITIW'],
      [null, 2, 'ARABICA', 'SELE', 'KOPI NYA PRIKITIW'],
      [null, 3, 'LIBERIKA', 'ARYA', 'AROMA HANGAT DAN CITA RASA AUTENTIK'],
    ];
    for (const review of reviews) {
      await db.run(
        `INSERT INTO reviews (user_id, order_id, product_name, customer_name, comment)
         VALUES (?, ?, ?, ?, ?)`,
        review,
      );
    }
  }
}

async function initializeDatabase() {
  await createTables();
  await seedDatabase();
}

module.exports = { db, initializeDatabase };
