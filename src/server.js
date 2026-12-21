const path = require('node:path');
const express = require('express');
const cors = require('cors');

const { db, initializeDatabase } = require('./db');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const reviewRoutes = require('./routes/reviews');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ave-coffee-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);

const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
});

if (require.main === module) {
  initializeDatabase()
    .then(() => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`AVE COFFEE server berjalan di http://localhost:${PORT}`);
      });
    })
    .catch(async (error) => {
      console.error('Gagal menginisialisasi database MySQL:', error);
      await db.end();
      process.exitCode = 1;
    });
}

module.exports = { app };
