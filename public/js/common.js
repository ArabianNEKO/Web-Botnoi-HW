// ===== ฟังก์ชันที่ใช้ร่วมกันทุกหน้า =====

const Auth = {
  get token() { return localStorage.getItem('token'); },
  get user() {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  },
  save({ token, user }) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  },
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.href = '/';
  },
};

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (Auth.token) headers.Authorization = `Bearer ${Auth.token}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && Auth.token) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
  if (!res.ok) throw new Error(data.error || 'เกิดข้อผิดพลาด');
  return data;
}

// ตะกร้าสินค้าเก็บไว้ในเบราว์เซอร์: [{ productId, name, price, image_url, quantity }]
const Cart = {
  get items() {
    try { return JSON.parse(localStorage.getItem('cart')) || []; } catch { return []; }
  },
  set items(v) {
    localStorage.setItem('cart', JSON.stringify(v));
    renderNav();
  },
  add(p, qty = 1) {
    const items = this.items;
    const found = items.find((i) => i.productId === p.id);
    if (found) found.quantity += qty;
    else items.push({ productId: p.id, name: p.name, price: p.price, image_url: p.image_url, quantity: qty });
    this.items = items;
  },
  setQty(productId, qty) {
    this.items = this.items
      .map((i) => (i.productId === productId ? { ...i, quantity: qty } : i))
      .filter((i) => i.quantity > 0);
  },
  remove(productId) { this.items = this.items.filter((i) => i.productId !== productId); },
  clear() { this.items = []; },
  get count() { return this.items.reduce((s, i) => s + i.quantity, 0); },
  get total() { return this.items.reduce((s, i) => s + i.price * i.quantity, 0); },
};

const baht = (n) => '฿' + Number(n).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STATUS_TH = {
  pending: 'รอชำระเงิน',
  paid: 'ชำระแล้ว',
  shipped: 'จัดส่งแล้ว',
  completed: 'สำเร็จ',
  cancelled: 'ยกเลิก',
};

function statusBadge(s) {
  return `<span class="badge badge-${s}">${STATUS_TH[s] || s}</span>`;
}

function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('show'), 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2500);
}

function renderNav() {
  const nav = document.getElementById('nav');
  if (!nav) return;
  const user = Auth.user;
  nav.innerHTML = `
    <a href="/" class="logo">🛒 Mini Shop</a>
    <div class="nav-links">
      <a href="/">สินค้า</a>
      <a href="/cart.html">ตะกร้า <span class="cart-count">${Cart.count}</span></a>
      ${user ? `<a href="/orders.html">คำสั่งซื้อของฉัน</a>` : ''}
      ${user?.role === 'admin' ? `<a href="/admin.html">หลังบ้าน</a>` : ''}
      <a href="/api-docs.html">API</a>
      ${user
        ? `<span class="hello">สวัสดี, ${esc(user.name)}</span><button class="btn btn-ghost" id="logoutBtn">ออกจากระบบ</button>`
        : `<a href="/login.html" class="btn btn-primary">เข้าสู่ระบบ</a>`}
    </div>`;
  document.getElementById('logoutBtn')?.addEventListener('click', () => Auth.logout());
}

function imgOrPlaceholder(url, alt) {
  return url
    ? `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'img-ph',textContent:'📦'}))">`
    : `<div class="img-ph">📦</div>`;
}

document.addEventListener('DOMContentLoaded', renderNav);
