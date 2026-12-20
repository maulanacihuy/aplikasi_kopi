import { api, clearSession, getStoredUser, getToken, showToast } from './api.js';
import {
  renderCustomerAddOrder,
  renderCustomerCart,
  renderCustomerCheckout,
  renderCustomerHome,
  renderCustomerInvoice,
  renderCustomerLogin,
  renderCustomerRegister,
  renderCustomerReviewSubmit
} from './views/customer.js';
import {
  renderAdminLogin,
  renderAdminOrders,
  renderAdminProducts,
  renderAdminReviews
} from './views/admin.js';

const root = document.getElementById('app');

const state = {
  user: getStoredUser(),
  products: [],
  reviews: [],
  cart: { items: [], deliveryFee: 0, totalAmount: 0 },
  orders: [],
  activeOrder: null,
  pendingAdditions: {},
  drawerProduct: undefined
};

function navigate(path) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
  }
  renderRoute();
  window.scrollTo({ top: 0 });
}

async function syncSessionUser() {
  if (!getToken()) {
    state.user = null;
    return;
  }
  try {
    const res = await api.auth.me();
    state.user = res.user;
  } catch {
    clearSession();
    state.user = null;
  }
}

async function loadPublicData() {
  const [prodRes, revRes] = await Promise.all([api.products.list(), api.reviews.list()]);
  state.products = prodRes.products || [];
  state.reviews = revRes.reviews || [];
}

async function loadCustomerCart() {
  if (!state.user || state.user.role !== 'customer') {
    state.cart = { items: [], deliveryFee: 0, totalAmount: 0 };
    return;
  }
  try {
    state.cart = await api.cart.get();
  } catch {
    state.cart = { items: [], deliveryFee: 0, totalAmount: 0 };
  }
}

function handleLogout() {
  const wasAdmin = state.user?.role === 'admin';
  clearSession();
  state.user = null;
  state.cart = { items: [], deliveryFee: 0, totalAmount: 0 };
  state.pendingAdditions = {};
  state.drawerProduct = undefined;
  showToast('Berhasil keluar.');
  navigate(wasAdmin ? '/admin/login' : '/login');
}

const customerHandlers = {
  navigate,
  onLogout: handleLogout,
  async onOrderProduct(productId) {
    if (!state.user || state.user.role !== 'customer') {
      showToast('Silakan login sebagai customer terlebih dahulu untuk memesan.');
      navigate('/login');
      return;
    }
    try {
      state.cart = await api.cart.addItem(productId, 1);
      showToast('Produk ditambahkan ke keranjang.');
      navigate('/cart');
    } catch (err) {
      showToast(err.message, true);
    }
  },
  async onUpdateCartQty(productId, nextQty) {
    try {
      state.cart = await api.cart.setQuantity(productId, nextQty);
      renderRoute();
    } catch (err) {
      showToast(err.message, true);
    }
  },
  onStageAddition(productId) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;
    const inCartQty = state.cart.items.find((i) => i.product_id === productId)?.quantity || 0;
    const currentStaged = state.pendingAdditions[productId] || 0;
    if (inCartQty + currentStaged + 1 > prod.stock) {
      showToast(`Stok ${prod.name} tersisa ${prod.stock}.`, true);
      return;
    }
    state.pendingAdditions[productId] = currentStaged + 1;
    renderRoute();
  },
  async onCommitAdditions() {
    const entries = Object.entries(state.pendingAdditions).filter(([, qty]) => qty > 0);
    if (entries.length === 0) {
      navigate('/cart');
      return;
    }
    try {
      for (const [pid, qty] of entries) {
        state.cart = await api.cart.addItem(Number(pid), qty);
      }
      state.pendingAdditions = {};
      showToast('Pesanan tambahan dimasukkan ke keranjang.');
      navigate('/cart');
    } catch (err) {
      showToast(err.message, true);
    }
  },
  async onConfirmCheckout(payload) {
    const res = await api.orders.checkout(payload);
    state.activeOrder = res.order;
    state.cart = { items: [], deliveryFee: 0, totalAmount: 0 };
    await loadPublicData();
    showToast(`Pesanan ${res.order.order_code} berhasil dikonfirmasi!`);
    navigate(`/invoice/${res.order.id}`);
  },
  async onSubmitReview(payload) {
    await api.reviews.create(payload);
    await loadPublicData();
    showToast('Terima kasih atas ulasanmu!');
    navigate('/');
  }
};

const adminHandlers = {
  navigate,
  onLogout: handleLogout,
  onOpenDrawer(product) {
    state.drawerProduct = product;
    renderRoute();
  },
  onCloseDrawer() {
    state.drawerProduct = undefined;
    renderRoute();
  },
  async onSaveProduct(id, payload) {
    if (id) {
      await api.products.update(id, payload);
      showToast('Perubahan produk disimpan.');
    } else {
      await api.products.create(payload);
      showToast('Produk baru ditambahkan.');
    }
    state.drawerProduct = undefined;
    await loadPublicData();
    renderRoute();
  },
  async onDeleteProduct(id) {
    await api.products.remove(id);
    state.drawerProduct = undefined;
    await loadPublicData();
    showToast('Produk dihapus.');
    renderRoute();
  },
  async onUpdateOrderStatus(orderId, status) {
    try {
      await api.orders.updateStatus(orderId, status);
      const res = await api.orders.listAll();
      state.orders = res.orders || [];
      showToast(`Status pesanan diperbarui ke ${status}.`);
      renderRoute();
    } catch (err) {
      showToast(err.message, true);
    }
  }
};

async function renderRoute() {
  const pathname = window.location.pathname;

  if (pathname === '/login') {
    renderCustomerLogin(root, {
      navigate,
      onAuthSuccess: async (user) => {
        state.user = user;
        await Promise.all([loadPublicData(), loadCustomerCart()]);
        navigate('/');
      }
    });
    return;
  }

  if (pathname === '/register') {
    renderCustomerRegister(root, {
      navigate,
      onAuthSuccess: async (user) => {
        state.user = user;
        await Promise.all([loadPublicData(), loadCustomerCart()]);
        navigate('/');
      }
    });
    return;
  }

  if (pathname === '/admin/login') {
    renderAdminLogin(root, {
      navigate,
      onAuthSuccess: async (user) => {
        state.user = user;
        navigate('/admin');
      }
    });
    return;
  }

  if (pathname.startsWith('/admin')) {
    if (!state.user || state.user.role !== 'admin') {
      navigate('/admin/login');
      return;
    }

    if (pathname === '/admin/orders') {
      const res = await api.orders.listAll();
      state.orders = res.orders || [];
      renderAdminOrders(root, state, adminHandlers);
      return;
    }

    if (pathname === '/admin/reviews') {
      await loadPublicData();
      renderAdminReviews(root, state, adminHandlers);
      return;
    }

    await loadPublicData();
    renderAdminProducts(root, state, adminHandlers);
    return;
  }

  // Customer routes
  await Promise.all([loadPublicData(), loadCustomerCart()]);

  if (pathname === '/cart') {
    if (!state.user || state.user.role !== 'customer') {
      navigate('/login');
      return;
    }
    renderCustomerCart(root, state, customerHandlers);
    return;
  }

  if (pathname === '/add-order') {
    if (!state.user || state.user.role !== 'customer') {
      navigate('/login');
      return;
    }
    renderCustomerAddOrder(root, state, customerHandlers);
    return;
  }

  if (pathname === '/checkout') {
    if (!state.user || state.user.role !== 'customer') {
      navigate('/login');
      return;
    }
    renderCustomerCheckout(root, state, customerHandlers);
    return;
  }

  const invoiceReviewMatch = pathname.match(/^\/invoice\/(\d+)\/review$/);
  if (invoiceReviewMatch) {
    if (!state.user || state.user.role !== 'customer') {
      navigate('/login');
      return;
    }
    const orderId = Number(invoiceReviewMatch[1]);
    if (!state.activeOrder || state.activeOrder.id !== orderId) {
      const res = await api.orders.getById(orderId);
      state.activeOrder = res.order;
    }
    renderCustomerReviewSubmit(root, { ...state, order: state.activeOrder }, customerHandlers);
    return;
  }

  const invoiceMatch = pathname.match(/^\/invoice\/(\d+)$/);
  if (invoiceMatch) {
    if (!state.user || state.user.role !== 'customer') {
      navigate('/login');
      return;
    }
    const orderId = Number(invoiceMatch[1]);
    if (!state.activeOrder || state.activeOrder.id !== orderId) {
      const res = await api.orders.getById(orderId);
      state.activeOrder = res.order;
    }
    renderCustomerInvoice(root, { ...state, order: state.activeOrder }, customerHandlers);
    return;
  }

  renderCustomerHome(root, state, customerHandlers);
}

window.addEventListener('popstate', () => {
  state.drawerProduct = undefined;
  renderRoute();
});

(async function init() {
  await syncSessionUser();
  await renderRoute();
})();
