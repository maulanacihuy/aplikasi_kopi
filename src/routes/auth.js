const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { signToken, authenticate } = require('../middleware/auth');

const router = express.Router();

function sanitizeUser(user) {
  return {
    id: user.id,
    nama_lengkap: user.nama_lengkap,
    username: user.username,
    email: user.email,
    role: user.role
  };
}

router.post('/register', async (req, res) => {
  const { nama_lengkap, username, email, password } = req.body || {};

  if (!nama_lengkap || !username || !email || !password) {
    return res.status(400).json({ error: 'Semua field (Nama Lengkap, Username, Email, Password) wajib diisi.' });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password minimal 6 karakter.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await db.get('SELECT id FROM users WHERE LOWER(email) = ?', [
    normalizedEmail,
  ]);
  if (existing) {
    return res.status(409).json({ error: 'Email sudah terdaftar. Silakan login.' });
  }

  const passwordHash = bcrypt.hashSync(String(password), 10);
  let result;
  try {
    result = await db.run(
      'INSERT INTO users (nama_lengkap, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [
        String(nama_lengkap).trim(),
        String(username).trim(),
        normalizedEmail,
        passwordHash,
        'customer',
      ],
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email sudah terdaftar. Silakan login.' });
    }
    throw error;
  }

  const user = await db.get('SELECT * FROM users WHERE id = ?', [result.insertId]);
  const token = signToken(user);

  return res.status(201).json({
    token,
    user: sanitizeUser(user)
  });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email dan password wajib diisi.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await db.get('SELECT * FROM users WHERE LOWER(email) = ?', [
    normalizedEmail,
  ]);
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Email atau password salah.' });
  }

  if (user.role !== 'customer') {
    return res.status(403).json({ error: 'Akun ini adalah akun Admin. Silakan login melalui halaman Login Admin.' });
  }

  const token = signToken(user);
  return res.json({
    token,
    user: sanitizeUser(user)
  });
});

router.post('/admin/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email dan password wajib diisi.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await db.get('SELECT * FROM users WHERE LOWER(email) = ?', [
    normalizedEmail,
  ]);
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Email atau password admin salah.' });
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Akun ini bukan akun Admin.' });
  }

  const token = signToken(user);
  return res.json({
    token,
    user: sanitizeUser(user)
  });
});

router.get('/me', authenticate, async (req, res) => {
  const user = await db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!user) {
    return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
  }
  return res.json({ user: sanitizeUser(user) });
});

module.exports = router;
