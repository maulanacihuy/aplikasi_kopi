import { esc } from './api.js';

export function AveLogo({ large = false } = {}) {
  return `
    <div class="ave-logo ${large ? 'ave-logo--lg' : ''}" data-action="go-home" role="button" tabindex="0" aria-label="AVE COFFEE Home">
      <div class="ave-logo-top">
        <span>AVE</span>
        <span class="ave-logo-top-bar"></span>
      </div>
      <div class="ave-logo-bottom">
        <span>C</span>
        <span class="ave-logo-bean" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none">
            <ellipse cx="12" cy="12" rx="9" ry="7" transform="rotate(-28 12 12)" fill="#4E2F24"/>
            <path d="M6.5 14.5 C10 10.5, 14 13.5, 17.5 9.5" stroke="#DFCCB9" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </span>
        <span>FFEE</span>
      </div>
      <div class="ave-logo-underline"></div>
    </div>
  `;
}

export function HeroBanner({ compact = false } = {}) {
  return `
    <section class="hero-banner ${compact ? 'hero-banner--compact' : ''}">
      <img class="hero-art-left" src="/assets/hero-coffee-left.svg" alt="" aria-hidden="true" />
      <img class="hero-art-right" src="/assets/hero-coffee-right.svg" alt="" aria-hidden="true" />
      <div class="hero-content">
        <p class="hero-kicker">YUK DIPESAN SEKARANG</p>
        <h1 class="hero-script-title">Nikmatilah Biji Kopi Alami</h1>
      </div>
    </section>
  `;
}

export function CustomerNavbar({ mode = 'home', user = null, cartCount = 0 } = {}) {
  if (mode === 'checkout') {
    return `
      <header class="site-navbar">
        <div class="site-navbar-inner">
          <div style="display:flex;align-items:center;gap:28px;">
            ${AveLogo()}
            <button type="button" class="nav-back-link" data-action="back-pembelian">
              <span>←</span>
              <span>Pembelian</span>
            </button>
          </div>
          <div class="nav-actions">
            ${
              user
                ? `<button type="button" class="nav-logout-btn" data-action="logout">Log Out</button>`
                : `<button type="button" class="nav-logout-btn" data-action="go-login">Login</button>`
            }
          </div>
        </div>
      </header>
    `;
  }

  return `
    <header class="site-navbar">
      <div class="site-navbar-inner">
        ${AveLogo()}
        <nav class="nav-links" aria-label="Navigasi Customer">
          <button type="button" class="nav-link" data-scroll="top">Home</button>
          <button type="button" class="nav-link" data-scroll="about-us">About Us</button>
          <button type="button" class="nav-link" data-scroll="products">Products</button>
          <button type="button" class="nav-link" data-scroll="reviews">Reviews</button>
        </nav>
        <div class="nav-actions">
          <button type="button" class="nav-cart-btn" data-action="go-cart">
            <span>Keranjang</span>
            <span>(${cartCount})</span>
          </button>
          ${
            user
              ? `<button type="button" class="nav-logout-btn" data-action="logout">Log Out</button>`
              : `<button type="button" class="nav-logout-btn" data-action="go-login">Login</button>`
          }
        </div>
      </div>
    </header>
  `;
}

export function ReviewSection(reviews = []) {
  const displayReviews = reviews.length > 0
    ? reviews.slice(0, 3)
    : [{ customer_name: 'NALLE', product_name: 'ROBUSTA', comment: 'KOPI NYA PRIKITIW' }];

  return `
    <section id="reviews" class="section-reviews">
      <h2 class="section-title-caps">REVIEW</h2>
      <div class="reviews-track">
        ${displayReviews
          .map(
            (r) => `
          <article class="review-card">
            <div class="review-card-head">
              <div class="review-avatar" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#000" stroke-width="1.8">
                  <circle cx="12" cy="8" r="4"/>
                  <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"/>
                </svg>
              </div>
              <span class="review-nickname">${esc(r.customer_name || 'CUSTOMER')}</span>
              <span class="review-product-tag">${esc(r.product_name || 'KOPI')}</span>
            </div>
            <div class="review-card-body">
              "${esc(r.comment)}"
            </div>
          </article>
        `
          )
          .join('')}
      </div>
      <div class="carousel-pill-bar" aria-hidden="true">
        <div class="carousel-pill-thumb" style="transform:translateX(0)"></div>
      </div>
    </section>
  `;
}

export function ContactFooter() {
  return `
    <footer class="section-footer">
      <div class="footer-inner">
        <h2 class="section-title-caps" style="margin-bottom:24px;">CONTACT US</h2>
        <div class="footer-contacts">
          <div class="footer-contact-item">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#000" stroke-width="1.8">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
            <span>0811-2233-4455</span>
          </div>
          <div class="footer-contact-item">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#000" stroke-width="1.8">
              <rect x="2" y="2" width="20" height="20" rx="5"/>
              <circle cx="12" cy="12" r="4"/>
              <circle cx="17.5" cy="6.5" r="1" fill="#000"/>
            </svg>
            <span>Ave_Coffee</span>
          </div>
        </div>
      </div>
      <div class="footer-bottom-bar"></div>
    </footer>
  `;
}

export function CoffeeBagCheckIcon() {
  return `
    <div class="status-icon-wrap" aria-hidden="true">
      <svg viewBox="0 0 88 88" width="76" height="76" fill="none">
        <path d="M22 14h44l4 14v46a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V28l4-14z" fill="#9E744F" stroke="#3A180D" stroke-width="2.4"/>
        <path d="M24 24h40" stroke="#3A180D" stroke-width="2"/>
        <circle cx="58" cy="58" r="16" fill="#EBE1D6" stroke="#3A180D" stroke-width="2.2"/>
        <path d="M51 58l5 5 10-10" stroke="#3A180D" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>
  `;
}

export function QrisSvg() {
  return `
    <svg viewBox="0 0 210 210" width="210" height="210" fill="none" role="img" aria-label="Kode QRIS AVE COFFEE">
      <rect width="210" height="210" fill="#FFFFFF"/>
      <!-- Finder Top Left -->
      <rect x="10" y="10" width="52" height="52" stroke="#000" stroke-width="8"/>
      <rect x="24" y="24" width="24" height="24" fill="#000"/>
      <!-- Finder Top Right -->
      <rect x="148" y="10" width="52" height="52" stroke="#000" stroke-width="8"/>
      <rect x="162" y="24" width="24" height="24" fill="#000"/>
      <!-- Finder Bottom Left -->
      <rect x="10" y="148" width="52" height="52" stroke="#000" stroke-width="8"/>
      <rect x="24" y="162" width="24" height="24" fill="#000"/>

      <!-- QR Data Modules -->
      <g fill="#000">
        <rect x="74" y="12" width="10" height="10"/><rect x="94" y="12" width="10" height="10"/><rect x="114" y="12" width="16" height="10"/>
        <rect x="74" y="28" width="18" height="10"/><rect x="104" y="28" width="10" height="10"/><rect x="126" y="28" width="10" height="10"/>
        <rect x="74" y="46" width="10" height="14"/><rect x="94" y="46" width="22" height="10"/><rect x="126" y="46" width="10" height="14"/>
        <rect x="12" y="74" width="10" height="18"/><rect x="30" y="74" width="14" height="10"/><rect x="52" y="74" width="10" height="18"/>
        <rect x="12" y="102" width="20" height="10"/><rect x="42" y="102" width="20" height="10"/><rect x="12" y="122" width="10" height="16"/><rect x="32" y="122" width="28" height="10"/>
        <rect x="148" y="74" width="14" height="10"/><rect x="172" y="74" width="28" height="10"/><rect x="148" y="94" width="10" height="22"/><rect x="168" y="94" width="18" height="10"/><rect x="192" y="94" width="8" height="18"/>
        <rect x="148" y="126" width="24" height="10"/><rect x="182" y="126" width="18" height="10"/>
        <rect x="74" y="148" width="14" height="10"/><rect x="98" y="148" width="20" height="10"/><rect x="130" y="148" width="14" height="10"/><rect x="156" y="148" width="24" height="10"/><rect x="190" y="148" width="10" height="16"/>
        <rect x="74" y="168" width="22" height="10"/><rect x="108" y="168" width="14" height="18"/><rect x="136" y="168" width="22" height="10"/><rect x="170" y="168" width="12" height="18"/>
        <rect x="74" y="188" width="10" height="12"/><rect x="94" y="188" width="18" height="12"/><rect x="130" y="188" width="28" height="12"/><rect x="188" y="188" width="12" height="12"/>
      </g>

      <!-- Center Coffee Bean Emblem -->
      <rect x="82" y="82" width="46" height="46" rx="10" fill="#9E744F" stroke="#000" stroke-width="2.5"/>
      <ellipse cx="105" cy="105" rx="12" ry="9" transform="rotate(-25 105 105)" fill="#3A180D"/>
      <path d="M97 109 C102 103, 108 107, 113 101" stroke="#DFCCB9" stroke-width="2" stroke-linecap="round"/>
    </svg>
  `;
}
