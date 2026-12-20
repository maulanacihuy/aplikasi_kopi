import { api, esc, formatRp, setSession, showToast } from '../api.js';
import { AveLogo, HeroBanner } from '../components.js';

export function renderAdminLogin(root, { navigate, onAuthSuccess }) {
  root.innerHTML = `
    <main class="login-page">
      <div class="login-topbar">
        ${AveLogo()}
        <button type="button" class="login-role-switch" id="go-cust-login-btn">← Login Customer</button>
      </div>
      <div class="login-center">
        <div class="login-avatar-circle" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#000" stroke-width="1.8">
            <circle cx="12" cy="8.5" r="4"/>
            <path d="M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>
          </svg>
        </div>
        <p class="login-role-label">LOGIN ADMIN</p>
        <form id="admin-login-form" class="login-card">
          <input
            type="email"
            id="admin-email"
            class="login-input"
            placeholder="Email :"
            required
          />
          <input
            type="password"
            id="admin-password"
            class="login-input"
            placeholder="Password :"
            required
          />
          <div id="admin-login-error" class="inline-error" hidden></div>
          <button type="submit" class="login-submit-btn">Selanjutnya</button>
        </form>
        <div class="demo-hint">
          Akun demo admin: <strong>admin@avecoffee.id</strong> / <strong>admin123</strong>
        </div>
      </div>
      <img class="hero-art-left" src="/assets/hero-coffee-left.svg" alt="" aria-hidden="true" />
      <img class="hero-art-right" src="/assets/hero-coffee-right.svg" alt="" aria-hidden="true" />
    </main>
  `;

  root.querySelector('#go-cust-login-btn').addEventListener('click', () => navigate('/login'));

  const form = root.querySelector('#admin-login-form');
  const errBox = root.querySelector('#admin-login-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.hidden = true;
    const email = root.querySelector('#admin-email').value.trim();
    const password = root.querySelector('#admin-password').value;

    try {
      const res = await api.auth.adminLogin({ email, password });
      setSession(res.token, res.user);
      showToast('Login Admin berhasil.');
      await onAuthSuccess(res.user);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    }
  });
}

function AdminHeader(activeTab) {
  return `
    <header class="admin-navbar">
      <div class="admin-navbar-inner">
        <nav class="admin-nav-links" aria-label="Navigasi Admin">
          <button type="button" class="nav-link ${activeTab === 'products' ? 'is-active' : ''}" data-admin-route="/admin">Produk List</button>
          <button type="button" class="nav-link ${activeTab === 'orders' ? 'is-active' : ''}" data-admin-route="/admin/orders">Pesanan</button>
          <button type="button" class="nav-link ${activeTab === 'reviews' ? 'is-active' : ''}" data-admin-route="/admin/reviews">Cek Review</button>
        </nav>
        <button type="button" class="nav-logout-btn" id="admin-logout-btn">Log Out</button>
      </div>
    </header>
    ${HeroBanner({ compact: true })}
    <div class="admin-transition-band"></div>
  `;
}

export function renderAdminProducts(root, state, handlers) {
  const { products, drawerProduct } = state;

  root.innerHTML = `
    ${AdminHeader('products')}
    <main class="admin-main">
      <div class="admin-content-wrap">
        <h1 class="section-title-caps" style="margin-bottom:28px;">MANAJEMEN STOK PRODUK</h1>

        <div class="admin-toolbar">
          <p class="admin-condensed-label">Produk List</p>
          <button type="button" class="admin-action-trigger" id="open-add-product-btn">
            Tambah Atau Edit Produk
          </button>
        </div>

        <div class="admin-table-wrap">
          <table class="admin-table admin-table--stock">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Produk</th>
                <th>Berat Isi</th>
                <th>Harga</th>
                <th>Stok</th>
              </tr>
            </thead>
            <tbody>
              ${
                products.length === 0
                  ? `<tr><td colspan="5" style="text-align:center;">Belum ada produk. Klik "Tambah Atau Edit Produk".</td></tr>`
                  : products
                      .map(
                        (p) => `
                  <tr data-edit-product="${p.id}" title="Klik untuk edit ${esc(p.display_name || p.name)}">
                    <td>${esc(p.sku)}</td>
                    <td>${esc(p.display_name || p.name)}</td>
                    <td>${esc(p.weight)}</td>
                    <td>${formatRp(p.price)}</td>
                    <td>${p.stock}</td>
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </main>
    ${drawerProduct !== undefined ? renderProductDrawer(drawerProduct) : ''}
  `;

  bindAdminNav(root, handlers);

  root.querySelector('#open-add-product-btn').addEventListener('click', () => {
    handlers.onOpenDrawer(null);
  });

  root.querySelectorAll('[data-edit-product]').forEach((row) => {
    row.addEventListener('click', () => {
      const id = Number(row.getAttribute('data-edit-product'));
      const found = products.find((p) => p.id === id) || null;
      handlers.onOpenDrawer(found);
    });
  });

  if (drawerProduct !== undefined) {
    const backdrop = root.querySelector('#admin-drawer-backdrop');
    const closeBtn = root.querySelector('#drawer-cancel-btn');
    const form = root.querySelector('#drawer-product-form');
    const deleteBtn = root.querySelector('#drawer-delete-btn');

    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) handlers.onCloseDrawer();
    });
    closeBtn?.addEventListener('click', () => handlers.onCloseDrawer());

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = root.querySelector('#drawer-error');
      errBox.hidden = true;
      const payload = {
        display_name: root.querySelector('#dp-name').value.trim(),
        sku: root.querySelector('#dp-sku').value.trim().toUpperCase(),
        stock: Number.parseInt(root.querySelector('#dp-stock').value, 10) || 0,
        weight: root.querySelector('#dp-weight').value.trim() || '200g',
        price: Number.parseInt(root.querySelector('#dp-price').value, 10) || 30000
      };
      try {
        await handlers.onSaveProduct(drawerProduct?.id || null, payload);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });

    deleteBtn?.addEventListener('click', async () => {
      if (!drawerProduct?.id) return;
      try {
        await handlers.onDeleteProduct(drawerProduct.id);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
}

function renderProductDrawer(product) {
  const isEdit = Boolean(product && product.id);
  return `
    <div id="admin-drawer-backdrop" class="admin-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Tambah atau Edit Produk">
      <div class="admin-drawer">
        <div class="drawer-pouch-box">
          <img src="${esc(product?.image_url || '/assets/pouch.svg')}" alt="Ave Coffee Pouch" />
        </div>

        <form id="drawer-product-form" style="display:flex;flex-direction:column;gap:12px;">
          <div class="drawer-field">
            <label for="dp-name">Nama Produk</label>
            <input
              id="dp-name"
              class="drawer-input"
              type="text"
              placeholder="Ave Coffee - Robusta"
              value="${esc(product?.display_name || '')}"
              required
            />
          </div>

          <div class="drawer-field">
            <label for="dp-sku">SKU</label>
            <input
              id="dp-sku"
              class="drawer-input"
              type="text"
              placeholder="AC001"
              value="${esc(product?.sku || '')}"
              required
            />
          </div>

          <div class="drawer-field">
            <label for="dp-stock">Stok Saat Ini</label>
            <input
              id="dp-stock"
              class="drawer-input"
              type="number"
              min="0"
              placeholder="30"
              value="${product?.stock ?? 12}"
              required
            />
          </div>

          <div class="drawer-row-2">
            <div class="drawer-field">
              <label for="dp-weight">Berat Isi</label>
              <input
                id="dp-weight"
                class="drawer-input"
                type="text"
                placeholder="200g"
                value="${esc(product?.weight || '200g')}"
                required
              />
            </div>
            <div class="drawer-field">
              <label for="dp-price">Harga (Rp)</label>
              <input
                id="dp-price"
                class="drawer-input"
                type="number"
                min="1000"
                step="500"
                placeholder="30000"
                value="${product?.price ?? 30000}"
                required
              />
            </div>
          </div>

          <div id="drawer-error" class="inline-error" hidden></div>

          <div class="drawer-actions">
            <button type="submit" class="drawer-pill-btn">Simpan Perubahan</button>
            <button type="button" id="drawer-cancel-btn" class="drawer-pill-btn">Batalkan</button>
            ${
              isEdit
                ? `<button type="button" id="drawer-delete-btn" class="drawer-pill-btn drawer-pill-btn--danger">Hapus Produk</button>`
                : ''
            }
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderAdminOrders(root, state, handlers) {
  const { orders } = state;

  root.innerHTML = `
    ${AdminHeader('orders')}
    <main class="admin-main">
      <div class="admin-content-wrap">
        <h1 class="section-title-caps" style="margin-bottom:28px;">DAFTAR PESANAN</h1>

        <div class="admin-toolbar">
          <p class="admin-condensed-label">Produk List</p>
        </div>

        <div class="admin-table-wrap">
          <table class="admin-table admin-table--light">
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${
                orders.length === 0
                  ? `<tr><td colspan="4" style="text-align:center;">Belum ada pesanan masuk.</td></tr>`
                  : orders
                      .map(
                        (o) => `
                  <tr>
                    <td>${esc(o.order_code)}</td>
                    <td>${esc(o.recipient_name)}</td>
                    <td>${formatRp(o.total_amount, true)}</td>
                    <td>
                      <select
                        class="status-pill-select"
                        data-order-status="${o.id}"
                        aria-label="Status pesanan ${esc(o.order_code)}"
                      >
                        <option value="DIPROSES" ${o.order_status === 'DIPROSES' ? 'selected' : ''}>DIPROSES</option>
                        <option value="DIKIRIM" ${o.order_status === 'DIKIRIM' ? 'selected' : ''}>DIKIRIM</option>
                        <option value="SUDAH SAMPAI" ${o.order_status === 'SUDAH SAMPAI' ? 'selected' : ''}>SUDAH SAMPAI</option>
                      </select>
                    </td>
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </main>
  `;

  bindAdminNav(root, handlers);

  root.querySelectorAll('[data-order-status]').forEach((select) => {
    select.addEventListener('change', async () => {
      const orderId = Number(select.getAttribute('data-order-status'));
      await handlers.onUpdateOrderStatus(orderId, select.value);
    });
  });
}

export function renderAdminReviews(root, state, handlers) {
  const { reviews } = state;

  root.innerHTML = `
    ${AdminHeader('reviews')}
    <main class="admin-main">
      <div class="admin-content-wrap">
        <h1 class="section-title-caps" style="margin-bottom:28px;">CEK REVIEW</h1>

        <div class="admin-toolbar">
          <p class="admin-condensed-label">Review List</p>
        </div>

        <div class="admin-table-wrap">
          <table class="admin-table admin-table--light">
            <thead>
              <tr>
                <th>Produk Dibeli</th>
                <th>Customer</th>
                <th>Ulasan</th>
              </tr>
            </thead>
            <tbody>
              ${
                reviews.length === 0
                  ? `<tr><td colspan="3" style="text-align:center;">Belum ada ulasan dari customer.</td></tr>`
                  : reviews
                      .map(
                        (r) => `
                  <tr>
                    <td>${esc(r.product_name)}</td>
                    <td>${esc(r.customer_name)}</td>
                    <td>${esc(r.comment)}</td>
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </main>
  `;

  bindAdminNav(root, handlers);
}

function bindAdminNav(root, handlers) {
  root.querySelectorAll('[data-admin-route]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handlers.navigate(btn.getAttribute('data-admin-route'));
    });
  });
  root.querySelector('#admin-logout-btn')?.addEventListener('click', () => handlers.onLogout());
}
