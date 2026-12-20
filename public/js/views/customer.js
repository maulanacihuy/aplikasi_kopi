import { api, esc, formatRp, setSession, showToast } from '../api.js';
import {
  AveLogo,
  CoffeeBagCheckIcon,
  ContactFooter,
  CustomerNavbar,
  HeroBanner,
  QrisSvg,
  ReviewSection
} from '../components.js';

export function renderCustomerLogin(root, { navigate, onAuthSuccess }) {
  root.innerHTML = `
    <main class="login-page">
      <div class="login-topbar">
        ${AveLogo()}
        <button type="button" class="login-role-switch" id="go-admin-login-btn">Login Admin →</button>
      </div>
      <div class="login-center">
        <div class="login-avatar-circle" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#000" stroke-width="1.8">
            <circle cx="12" cy="8.5" r="4"/>
            <path d="M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>
          </svg>
        </div>
        <p class="login-role-label">LOGIN CUSTOMER</p>
        <form id="customer-login-form" class="login-card">
          <input
            type="email"
            id="login-email"
            class="login-input"
            placeholder="Email :"
            required
          />
          <input
            type="password"
            id="login-password"
            class="login-input"
            placeholder="Password :"
            required
          />
          <div id="login-error" class="inline-error" hidden></div>
          <button type="button" class="login-create-link" id="go-register-btn">Buat akun baru</button>
          <button type="submit" class="login-submit-btn">Selanjutnya</button>
        </form>
        <div class="demo-hint">
          Akun demo customer: <strong>arya@avecoffee.id</strong> / <strong>customer123</strong>
        </div>
      </div>
      <img class="hero-art-left" src="/assets/hero-coffee-left.svg" alt="" aria-hidden="true" />
      <img class="hero-art-right" src="/assets/hero-coffee-right.svg" alt="" aria-hidden="true" />
    </main>
  `;

  root.querySelector('#go-register-btn').addEventListener('click', () => navigate('/register'));
  root.querySelector('#go-admin-login-btn').addEventListener('click', () => navigate('/admin/login'));

  const form = root.querySelector('#customer-login-form');
  const errBox = root.querySelector('#login-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.hidden = true;
    const email = root.querySelector('#login-email').value.trim();
    const password = root.querySelector('#login-password').value;

    try {
      const res = await api.auth.login({ email, password });
      setSession(res.token, res.user);
      showToast(`Selamat datang, ${res.user.nama_lengkap}!`);
      await onAuthSuccess(res.user);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    }
  });
}

export function renderCustomerRegister(root, { navigate, onAuthSuccess }) {
  root.innerHTML = `
    <main class="register-page">
      <div class="register-main">
        ${AveLogo({ large: true })}
        <h1 class="register-heading">BUAT AKUN BARU</h1>
        <form id="register-form" class="register-card">
          <div class="register-field">
            <label class="register-label" for="reg-nama">Nama Lengkap</label>
            <input id="reg-nama" class="register-input" type="text" placeholder="Agus Sutiyo" required />
          </div>
          <div class="register-field">
            <label class="register-label" for="reg-username">Username</label>
            <input id="reg-username" class="register-input" type="text" placeholder="Agus" required />
          </div>
          <div class="register-field">
            <label class="register-label" for="reg-email">Email</label>
            <input id="reg-email" class="register-input" type="email" placeholder="agussutiyo11@gmail.com" required />
          </div>
          <div class="register-field">
            <label class="register-label" for="reg-password">Password</label>
            <input id="reg-password" class="register-input" type="password" placeholder="........" minlength="6" required />
          </div>
          <div id="register-error" class="inline-error" style="margin-bottom:12px;" hidden></div>
          <button type="submit" class="register-submit-btn">Daftar Sekarang</button>
        </form>
      </div>
      <div class="register-footer-bar">
        Sudah punya akun? <button type="button" id="go-login-from-reg">Login</button>
      </div>
    </main>
  `;

  root.querySelector('#go-login-from-reg').addEventListener('click', () => navigate('/login'));

  const form = root.querySelector('#register-form');
  const errBox = root.querySelector('#register-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.hidden = true;
    const payload = {
      nama_lengkap: root.querySelector('#reg-nama').value.trim(),
      username: root.querySelector('#reg-username').value.trim(),
      email: root.querySelector('#reg-email').value.trim(),
      password: root.querySelector('#reg-password').value
    };

    try {
      const res = await api.auth.register(payload);
      setSession(res.token, res.user);
      showToast('Akun berhasil dibuat!');
      await onAuthSuccess(res.user);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    }
  });
}

export function renderCustomerHome(root, state, handlers) {
  const { user, products, reviews, cart } = state;
  const cartCount = (cart?.items || []).reduce((sum, item) => sum + item.quantity, 0);

  root.innerHTML = `
    ${CustomerNavbar({ mode: 'home', user, cartCount })}
    ${HeroBanner()}

    <section class="section-values">
      <h2 class="section-title-caps">KENAPA KOPI KITA YANG TERBAIK?</h2>
      <div class="values-grid">
        <article class="value-card">
          <img class="value-beans-top" src="/assets/value-beans.svg" alt="" aria-hidden="true" />
          <div class="value-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="50" height="50" fill="none" stroke="#000" stroke-width="2">
              <path d="M10 24l7-7 7 5 7-5 7 7-14 13z"/>
              <path d="M6 19l5-5 6 4M42 19l-5-5-6 4"/>
            </svg>
          </div>
          <h3 class="value-heading">BERSUMBER SECARA ETIS</h3>
          <p class="value-desc">
            KAMI BEKERJA LANGSUNG DENGAN PETANI LOKAL UNTUK MENJAGA KUALITAS, KEBERLANJUTAN, DAN KESEJAHTERAAN PARA PENGHASIL KOPI.
          </p>
        </article>

        <article class="value-card">
          <img class="value-beans-top" src="/assets/value-beans.svg" alt="" aria-hidden="true" />
          <div class="value-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="50" height="50" fill="none" stroke="#000" stroke-width="2">
              <path d="M24 23c-3-4-9-3-9 2 0 4 9 9 9 9s9-5 9-9c0-5-6-6-9-2z"/>
              <path d="M8 34h12l6 4h14"/>
            </svg>
          </div>
          <h3 class="value-heading">DIPILIH DENGAN PEDULI</h3>
          <p class="value-desc">
            KAMI MEMILIH KOPI DARI SUMBER TERBAIK DENGAN PROSES YANG ADIL DAN BERKELANJUTAN.
          </p>
        </article>

        <article class="value-card">
          <img class="value-beans-top" src="/assets/value-beans.svg" alt="" aria-hidden="true" />
          <div class="value-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="50" height="50" fill="none" stroke="#000" stroke-width="2">
              <circle cx="24" cy="14" r="6"/>
              <path d="M12 38c0-6 5-10 12-10s12 4 12 10"/>
            </svg>
          </div>
          <h3 class="value-heading">PERPADUAN ISTIMEWA</h3>
          <p class="value-desc">
            BERAGAM RACIKAN DENGAN RASA UNIK DIBUAT UNTUK MENEMANI SETIAP SUASANA.
          </p>
        </article>
      </div>
    </section>

    <section id="about-us" class="section-about">
      <div class="about-grid">
        <div>
          <div class="about-badge" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="38" height="38" fill="none" stroke="#000" stroke-width="2">
              <ellipse cx="15" cy="20" rx="6" ry="9" transform="rotate(-22 15 20)"/>
              <path d="M13 13c2 4-2 10 1 14"/>
              <ellipse cx="26" cy="20" rx="6" ry="9" transform="rotate(18 26 20)"/>
              <path d="M25 13c-2 4 2 10-1 14"/>
            </svg>
          </div>
          <div class="about-arrow-line"><span>←</span><span class="bar"></span></div>
          <p class="about-quote">
            AVE COFFEE MENGHADIRKAN BIJI KOPI PILIHAN DENGAN CITA RASA AUTENTIK DAN AROMA YANG HANGAT DI SETIAP SEDUHAN. DIPROSES DARI BIJI BERKUALITAS DAN DIPANGGANG DENGAN PRESISI UNTUK MENCIPTAKAN PENGALAMAN NGOPI YANG LEMBUT, KAYA, DAN BERKARAKTER.
          </p>
          <div class="about-arrow-line"><span class="bar"></span><span>→</span></div>
        </div>

        <div class="about-pouch-wrap">
          <div class="about-speckled-circle">
            <img class="about-pouch-img" src="/assets/pouch.svg" alt="Ave Coffee Biji Kopi 200g" />
          </div>
        </div>
      </div>
    </section>

    <section id="products" class="section-products">
      <h2 class="section-title-caps">PRODUK KITA</h2>
      <div class="products-grid">
        ${products
          .map(
            (p) => `
          <article class="product-card">
            <img class="product-card-img" src="${esc(p.image_url || '/assets/pouch.svg')}" alt="${esc(p.display_name || p.name)}" />
            <h3 class="product-card-name">${esc(p.name)}</h3>
            <p class="product-card-stock">STOK: ${p.stock}</p>
            <button
              type="button"
              class="product-order-btn"
              data-order-product="${p.id}"
              ${p.stock <= 0 ? 'disabled' : ''}
            >
              ${p.stock <= 0 ? 'HABIS' : 'ORDER'}
            </button>
          </article>
        `
          )
          .join('')}
      </div>
      <div class="carousel-pill-bar" aria-hidden="true">
        <div class="carousel-pill-thumb" style="transform:translateX(0)"></div>
      </div>
    </section>

    ${ReviewSection(reviews)}
    ${ContactFooter()}
  `;

  bindSharedNav(root, handlers);

  root.querySelectorAll('[data-order-product]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const productId = Number(btn.getAttribute('data-order-product'));
      handlers.onOrderProduct(productId);
    });
  });
}

export function renderCustomerCart(root, state, handlers) {
  const { user, cart, reviews } = state;
  const items = cart?.items || [];

  root.innerHTML = `
    ${CustomerNavbar({ mode: 'checkout', user })}
    ${HeroBanner({ compact: true })}

    <section class="interior-band">
      <div class="interior-container">
        <h2 class="section-title-caps">KERANJANG SAYA</h2>

        ${
          items.length === 0
            ? `
          <div class="empty-state-card">
            <p style="margin:0 0 14px;font-size:1.15rem;font-weight:700;">Keranjang belanja kamu masih kosong.</p>
            <button type="button" class="btn-square-brown" id="cart-add-more-btn">NAMBAH PESANAN</button>
          </div>
        `
            : `
          <div class="cart-pill-list">
            ${items
              .map(
                (item) => `
              <div class="cart-pill">
                <div class="cart-pill-left">
                  <img class="cart-pill-img" src="${esc(item.image_url || '/assets/pouch.svg')}" alt="${esc(item.name)}" />
                  <div class="cart-pill-info">
                    <h3>${esc(item.name)}</h3>
                    <p>${formatRp(item.price)}</p>
                  </div>
                </div>
                <div class="cart-pill-right">
                  <span class="cart-qty-badge">${item.quantity}X</span>
                  <div class="stepper-box">
                    <button type="button" class="stepper-btn" data-qty-inc="${item.product_id}" data-qty-cur="${item.quantity}" aria-label="Tambah ${esc(item.name)}">+</button>
                    <span class="stepper-divider"></span>
                    <button type="button" class="stepper-btn" data-qty-dec="${item.product_id}" data-qty-cur="${item.quantity}" aria-label="Kurangi ${esc(item.name)}">-</button>
                  </div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <button type="button" class="btn-square-brown" id="cart-add-more-btn">NAMBAH PESANAN</button>
          <div class="thin-divider"></div>

          <table class="summary-table" aria-label="Ringkasan Pesanan">
            <tbody>
              ${items
                .map(
                  (item) => `
                <tr>
                  <td class="summary-label">${esc(item.name)}</td>
                  <td class="summary-val">${formatRp(item.subtotal, true)}</td>
                </tr>
              `
                )
                .join('')}
              <tr>
                <td class="summary-label">DELIVERY</td>
                <td class="summary-val">${formatRp(cart.deliveryFee || 0, true)}</td>
              </tr>
              <tr>
                <td class="summary-label">TOTAL</td>
                <td class="summary-val">${formatRp(cart.totalAmount || 0, true)}</td>
              </tr>
            </tbody>
          </table>

          <button type="button" class="btn-square-cream" id="go-checkout-btn">CHECKOUT</button>
        `
        }
      </div>
    </section>

    ${ReviewSection(reviews)}
    ${ContactFooter()}
  `;

  bindSharedNav(root, handlers, { backTarget: '/' });

  root.querySelector('#cart-add-more-btn')?.addEventListener('click', () => handlers.navigate('/add-order'));
  root.querySelector('#go-checkout-btn')?.addEventListener('click', () => handlers.navigate('/checkout'));

  root.querySelectorAll('[data-qty-inc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = Number(btn.getAttribute('data-qty-inc'));
      const cur = Number(btn.getAttribute('data-qty-cur'));
      handlers.onUpdateCartQty(pid, cur + 1);
    });
  });

  root.querySelectorAll('[data-qty-dec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = Number(btn.getAttribute('data-qty-dec'));
      const cur = Number(btn.getAttribute('data-qty-cur'));
      handlers.onUpdateCartQty(pid, cur - 1);
    });
  });
}

export function renderCustomerAddOrder(root, state, handlers) {
  const { user, products, cart, reviews, pendingAdditions = {} } = state;
  const cartItems = cart?.items || [];
  const inCartIds = new Set(cartItems.map((i) => i.product_id));
  const extraProducts = products.filter((p) => !inCartIds.has(p.id));
  const listToDisplay = extraProducts.length > 0 ? extraProducts : products;

  root.innerHTML = `
    ${CustomerNavbar({ mode: 'checkout', user })}
    ${HeroBanner({ compact: true })}

    <section class="interior-band">
      <div class="interior-container">
        <h2 class="section-title-caps">PILIHAN TAMBAHAN BIJI KOPI</h2>

        <div class="cart-pill-list">
          ${listToDisplay
            .map((p) => {
              const pendingQty = pendingAdditions[p.id] || 0;
              return `
              <div class="cart-pill">
                <div class="cart-pill-left">
                  <img class="cart-pill-img" src="${esc(p.image_url || '/assets/pouch.svg')}" alt="${esc(p.name)}" />
                  <div class="cart-pill-info">
                    <h3>${esc(p.name)}</h3>
                    <p>${formatRp(p.price)} &nbsp;·&nbsp; SISA STOK: ${p.stock}</p>
                  </div>
                </div>
                <div class="cart-pill-right">
                  ${pendingQty > 0 ? `<span class="cart-qty-badge">+${pendingQty}</span>` : ''}
                  <div class="stepper-box">
                    <button
                      type="button"
                      class="stepper-btn"
                      data-stage-add="${p.id}"
                      aria-label="Pilih tambah ${esc(p.name)}"
                      ${p.stock <= 0 ? 'disabled' : ''}
                    >+</button>
                  </div>
                </div>
              </div>
            `;
            })
            .join('')}
        </div>

        <button type="button" class="btn-square-brown" id="commit-additions-btn">TAMBAH KE KERANJANG</button>
        <div class="thin-divider"></div>

        ${
          cartItems.length > 0
            ? `
          <table class="summary-table" aria-label="Ringkasan Keranjang">
            <tbody>
              ${cartItems
                .map(
                  (item) => `
                <tr>
                  <td class="summary-label">${esc(item.name)}</td>
                  <td class="summary-val">${formatRp(item.subtotal, true)}</td>
                </tr>
              `
                )
                .join('')}
              <tr>
                <td class="summary-label">DELIVERY</td>
                <td class="summary-val">${formatRp(cart.deliveryFee || 0, true)}</td>
              </tr>
              <tr>
                <td class="summary-label">TOTAL</td>
                <td class="summary-val">${formatRp(cart.totalAmount || 0, true)}</td>
              </tr>
            </tbody>
          </table>
          <button type="button" class="btn-square-cream" id="add-view-checkout-btn">CHECKOUT</button>
        `
            : ''
        }
      </div>
    </section>

    ${ReviewSection(reviews)}
    ${ContactFooter()}
  `;

  bindSharedNav(root, handlers, { backTarget: '/cart' });

  root.querySelectorAll('[data-stage-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = Number(btn.getAttribute('data-stage-add'));
      handlers.onStageAddition(pid);
    });
  });

  root.querySelector('#commit-additions-btn').addEventListener('click', () => handlers.onCommitAdditions());
  root.querySelector('#add-view-checkout-btn')?.addEventListener('click', () => handlers.navigate('/checkout'));
}

export function renderCustomerCheckout(root, state, handlers) {
  const { user, cart, reviews } = state;
  const items = cart?.items || [];

  root.innerHTML = `
    ${CustomerNavbar({ mode: 'checkout', user })}

    <section class="interior-band">
      <div class="interior-container">
        <h1 class="section-title-caps" style="margin-bottom:26px;">DETAIL PENGIRIMAN DAN PEMESANAN</h1>

        ${
          items.length === 0
            ? `
          <div class="empty-state-card">
            <p style="margin:0 0 14px;font-size:1.15rem;font-weight:700;">Keranjang kosong. Silakan pilih kopi terlebih dahulu.</p>
            <button type="button" class="btn-square-brown" id="back-to-shop-btn">PILIH PRODUK</button>
          </div>
        `
            : `
          <form id="checkout-form" class="shipping-form" style="align-items:center;">
            <input
              id="ship-name"
              class="shipping-input"
              type="text"
              placeholder="NAMA PENERIMA:"
              value="${esc(user?.nama_lengkap || '')}"
              required
            />
            <input
              id="ship-phone"
              class="shipping-input"
              type="tel"
              placeholder="NOMOR TELEPON:"
              required
            />
            <textarea
              id="ship-address"
              class="shipping-textarea"
              placeholder="ALAMAT LENGKAP:"
              required
            ></textarea>

            <div style="text-align:center;margin-top:12px;">
              <h2 class="qris-heading">QRIS</h2>
              <p style="margin:0 0 10px;font-weight:700;">Total Tagihan: ${formatRp(cart.totalAmount, true)}</p>
              <div class="qris-box">
                ${QrisSvg()}
              </div>
            </div>

            <div id="checkout-error" class="inline-error" style="width:100%;" hidden></div>
            <button type="submit" class="btn-square-cream">SELESAI &amp; KONFIRMASI</button>
          </form>
        `
        }
      </div>
    </section>

    ${ReviewSection(reviews)}
    ${ContactFooter()}
  `;

  bindSharedNav(root, handlers, { backTarget: '/cart' });

  root.querySelector('#back-to-shop-btn')?.addEventListener('click', () => handlers.navigate('/'));

  const form = root.querySelector('#checkout-form');
  if (form) {
    const errBox = root.querySelector('#checkout-error');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.hidden = true;
      const payload = {
        recipient_name: root.querySelector('#ship-name').value.trim(),
        phone: root.querySelector('#ship-phone').value.trim(),
        address: root.querySelector('#ship-address').value.trim()
      };
      try {
        await handlers.onConfirmCheckout(payload);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });
  }
}

export function renderCustomerInvoice(root, state, handlers) {
  const { order, reviews } = state;

  root.innerHTML = `
    ${HeroBanner({ compact: true })}

    <section class="interior-band">
      <div class="interior-container">
        ${CoffeeBagCheckIcon()}
        <h1 class="shadow-heading">PESANAN SUKSES</h1>

        <div class="invoice-card">
          <h2 class="invoice-card-title">INVOICE DIGITAL</h2>
          <div class="invoice-row">
            <span>ID PESANAN :</span>
            <span>${esc(order.order_code)}</span>
          </div>
          <div class="invoice-row">
            <span>NAMA :</span>
            <span>${esc(order.recipient_name)}</span>
          </div>
          <div class="invoice-row">
            <span>TOTAL BAYAR :</span>
            <span>${formatRp(order.total_amount, true)}</span>
          </div>
          <div class="invoice-row">
            <span>STATUS :</span>
            <span>${esc(order.payment_status)}</span>
          </div>
          <hr class="invoice-divider" />
          <p class="invoice-note">TERIMAKASIH PESANANMU AKAN DIPROSES</p>
        </div>

        <button type="button" class="btn-square-cream" id="invoice-next-btn">SELANJUTNYA</button>
      </div>
    </section>

    ${ReviewSection(reviews)}
    ${ContactFooter()}
  `;

  root.querySelector('#invoice-next-btn').addEventListener('click', () => {
    handlers.navigate(`/invoice/${order.id}/review`);
  });
}

export function renderCustomerReviewSubmit(root, state, handlers) {
  const { order, reviews } = state;
  const boughtProduct = order?.items?.map((i) => i.product_name).join(', ') || 'AVE COFFEE';

  root.innerHTML = `
    ${HeroBanner({ compact: true })}

    <section class="interior-band">
      <div class="interior-container">
        ${CoffeeBagCheckIcon()}
        <h1 class="shadow-heading">SILAHKAN KASIH ULASAN</h1>

        <form id="review-submit-form" style="width:100%;max-width:560px;display:flex;flex-direction:column;align-items:center;">
          <textarea
            id="review-comment"
            class="review-submit-textarea"
            placeholder="Tulis pengalaman ngopi kamu untuk ${esc(boughtProduct)}..."
            required
          ></textarea>
          <div class="thin-divider"></div>
          <div id="review-error" class="inline-error" style="width:100%;margin-bottom:14px;" hidden></div>
          <button type="submit" class="btn-square-cream">KEMBALI KEBERANDA</button>
        </form>
      </div>
    </section>

    ${ReviewSection(reviews)}
    ${ContactFooter()}
  `;

  const form = root.querySelector('#review-submit-form');
  const errBox = root.querySelector('#review-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.hidden = true;
    const comment = root.querySelector('#review-comment').value.trim();
    try {
      await handlers.onSubmitReview({
        order_id: order?.id || null,
        product_name: boughtProduct,
        comment
      });
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    }
  });
}

function bindSharedNav(root, handlers, { backTarget = '/' } = {}) {
  root.querySelectorAll('[data-action="go-home"]').forEach((el) => {
    el.addEventListener('click', () => handlers.navigate('/'));
  });
  root.querySelectorAll('[data-action="go-cart"]').forEach((el) => {
    el.addEventListener('click', () => handlers.navigate('/cart'));
  });
  root.querySelectorAll('[data-action="go-login"]').forEach((el) => {
    el.addEventListener('click', () => handlers.navigate('/login'));
  });
  root.querySelectorAll('[data-action="logout"]').forEach((el) => {
    el.addEventListener('click', () => handlers.onLogout());
  });
  root.querySelectorAll('[data-action="back-pembelian"]').forEach((el) => {
    el.addEventListener('click', () => handlers.navigate(backTarget));
  });
  root.querySelectorAll('[data-scroll]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-scroll');
      if (target === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}
