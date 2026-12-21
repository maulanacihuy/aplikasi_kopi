# AVE COFFEE — Aplikasi Jualan Biji Kopi

Aplikasi web Full-Stack (Frontend + Node.js REST API + MySQL) untuk sistem jualan biji kopi **AVE COFFEE** sesuai desain Figma (`Sistem jualan kopi`), mencakup alur **Customer** dan **Admin**.

## Teknologi
- **Backend**: Node.js, Express 5, MySQL (`mysql2`), JWT (`jsonwebtoken`), `bcryptjs`
- **Frontend**: HTML5, Vanilla CSS (tema krem/cokelat kopi AVE COFFEE), Vanilla JavaScript ES Modules (SPA)

## Cara Menjalankan
```bash
npm install
npm start
```
Server berjalan di `http://localhost:3000`. Konfigurasi MySQL dapat diatur
melalui `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, dan `DB_PASSWORD`.

## Akun Demo (Seed Awal)
- **Customer**: `arya@avecoffee.id` / `arya123` (atau daftar akun baru di `/register`)
- **Admin**: `admin@avecoffee.id` / `admin123` (login di `/admin/login`)

## Daftar Endpoint API (`/api`)
- **Auth**
  - `POST /api/auth/register` — Daftar akun customer baru
  - `POST /api/auth/login` — Login customer
  - `POST /api/auth/admin/login` — Login admin
  - `GET /api/auth/me` — Profil pengguna aktif (Bearer token)
- **Produk**
  - `GET /api/products` — Daftar semua produk biji kopi
  - `POST /api/products` — Tambah produk baru *(Admin)*
  - `PUT /api/products/:id` — Edit produk/stok *(Admin)*
  - `DELETE /api/products/:id` — Hapus produk *(Admin)*
- **Keranjang** *(Customer)*
  - `GET /api/cart` — Ambil isi keranjang + total
  - `POST /api/cart/items` — Tambah item ke keranjang
  - `PATCH /api/cart/items/:productId` — Ubah jumlah item (`+` / `-`)
  - `DELETE /api/cart/items/:productId` — Hapus item dari keranjang
- **Pesanan & Invoice**
  - `POST /api/orders/checkout` — Proses pengiriman & QRIS, buat invoice `#AVC...`, kurangi stok *(Customer)*
  - `GET /api/orders/my` — Riwayat pesanan customer *(Customer)*
  - `GET /api/orders/:id` — Detail invoice digital
  - `GET /api/orders` — Daftar semua pesanan *(Admin)*
  - `PATCH /api/orders/:id/status` — Ubah status pesanan (`DIPROSES`, `DIKIRIM`, `SUDAH SAMPAI`) *(Admin)*
- **Review**
  - `GET /api/reviews` — Daftar ulasan
  - `POST /api/reviews` — Kirim ulasan baru *(Customer)*
