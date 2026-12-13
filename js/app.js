/* ============================================================
   app.js — Past Till customer + admin interface
   Vanilla JS, hash routing, no frameworks.
   Views: home, menu, cart, checkout, confirm, orders, location,
          admin/login, admin/orders, admin/stock
   ============================================================ */

"use strict";

/* ---------------- State ---------------- */
const state = {
  name: localStorage.getItem("pt_name") || "",
  cart: JSON.parse(localStorage.getItem("pt_cart") || "[]"),
  menu: [],
  orders: [],
  admin: localStorage.getItem("pt_admin") === "1",
  filter: "all",
  detail: null,          // {menuId, spicy, egg, sizeIndex, qty, note}
  form: { name: "", phone: "", address: "", barangay: "", notes: "" },
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = (n) => "₱" + Number(n).toLocaleString("en-PH");
const statusIndex = (s) => ({ preparing: 0, onway: 1, completed: 2 }[s] ?? 0);

function saveCart() { localStorage.setItem("pt_cart", JSON.stringify(state.cart)); updateBadge(); }
function cartCount() { return state.cart.reduce((a, i) => a + i.qty, 0); }
function cartSubtotal() { return state.cart.reduce((a, i) => a + i.qty * i.unitPrice, 0); }
function updateBadge() { const b = $("#cartBadge"); if (b) b.textContent = cartCount(); }

/* ---------------- Time helper (Firestore Timestamp or epoch) ---------------- */
function ordTime(o) {
  const c = o.createdAt;
  if (c && typeof c.toDate === "function") return c.toDate();
  return new Date(c || Date.now());
}
function fmtTime(d) {
  let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, "0"); const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12; return `${h}:${m} ${ap}`;
}

/* ---------------- Menu helpers ---------------- */
const foodItems = () => state.menu.filter((m) => m.cat === "food");
const drinkItems = () => state.menu.filter((m) => m.cat === "drink");
const findMenu = (id) => state.menu.find((m) => m.id === id);

function foodUnit(m, opts) { return m.price + (opts.egg ? (m.eggPrice || 10) : 0); }
function drinkUnit(m, sizeIndex) { return m.sizes[sizeIndex].price; }

/* ---------------- Cart operations ---------------- */
function cartKey(menu, opts) {
  const tag = opts.spicy ? "sp" : "reg";
  const egg = opts.egg ? "egg" : "noegg";
  const size = opts.sizeIndex != null ? "s" + opts.sizeIndex : "-";
  return `${menu.id}|${tag}|${egg}|${size}|${opts.note || ""}`;
}
function addToCart(menu, opts, qty, goCart) {
  const unit = menu.cat === "food" ? foodUnit(menu, opts) : drinkUnit(menu, opts.sizeIndex || 0);
  const key = cartKey(menu, opts);
  const existing = state.cart.find((i) => i.key === key);
  if (existing) existing.qty += qty;
  else state.cart.push({
    key, menuId: menu.id, code: menu.code, name: menu.name, emoji: menu.emoji, tile: menu.tile,
    qty, unitPrice: unit, note: opts.note || "",
    opts: { spicy: !!opts.spicy, egg: !!opts.egg, sizeLabel: menu.cat === "drink" ? menu.sizes[opts.sizeIndex || 0].label : "" },
  });
  saveCart();
  toast(goCart ? "Added to your bag" : "Added to cart");
  if (goCart) location.hash = "#/cart";
}

/* ============================================================
   RENDER: shell
   ============================================================ */
function setActiveNav(route) {
  $$("#topnavLinks a").forEach((a) => {
    const k = a.dataset.nav;
    a.classList.toggle("active", (route === "#/menu" && k === "menu") || route === "#/" + k);
  });
}

function renderShell() {
  const greeting = $("#topGreeting");
  greeting.textContent = state.name ? `Kumusta, ${state.name}!` : "";
  $("#year").textContent = new Date().getFullYear();
}

/* ============================================================
   RENDER: views
   ============================================================ */
const view = $("#view");

function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

function viewHome() {
  const best = foodItems().slice(0, 3);
  view.innerHTML = `
  <div class="wrap">
    <section class="hero">
      <div class="hero-copy">
        <span class="hero-eyebrow">QUEZON CITY / FILIPINO PASTIL</span>
        <h1>Budget-friendly meals.<br />Premium-quality taste.</h1>
        <p class="sub">Sweet, savory pastil wrapped fresh, made for every budget — mura ang presyo, maharap ang lasa.</p>
        <div class="hero-cta">
          <button class="btn btn-gold" data-action="nav-menu">Order Now ↗</button>
          <a class="hero-link" href="#/location">Find us</a>
        </div>
      </div>
      <div class="hero-media">
        <div class="hero-tile">🍚</div>
        <p class="hero-caption">🍃 Banana-leaf wrapped. Made with care.</p>
      </div>
    </section>

    <section class="why-panel">
      <span class="eyebrow">THE PAST TILL WAY</span>
      <h2>Why Past Till?</h2>
      <div class="why-grid">
        <div class="why-card"><span class="ic">💰</span><div><strong>Affordable Prices</strong><span>A satisfying meal from ₱30.</span></div></div>
        <div class="why-card"><span class="ic">🍃</span><div><strong>Quality Ingredients</strong><span>Sweet, savory toppings and real banana leaves.</span></div></div>
        <div class="why-card"><span class="ic">🛵</span><div><strong>Delivered Hot</strong><span>Nearby QC delivery. Cash on Delivery.</span></div></div>
      </div>
    </section>

    <div class="section-title-row">
      <span class="eyebrow">01 / FAN FAVORITES</span>
      <h2>Best Sellers</h2>
      <p class="sub">Three favorites, all wrapped and ready to order.</p>
    </div>
    <div class="menu-grid">${best.map(cardFood).join("")}</div>
    <p style="margin:26px 0 10px"><button class="btn btn-outline" data-action="nav-menu">See the full menu ↗</button></p>
  </div>`;
}

function cardFood(m) {
  const soldOut = m.stock === 0;
  return `
  <article class="food-card">
    <div class="food-media ${m.tile}">${m.emoji}</div>
    <div class="card-body">
      <div class="card-topline">
        <span class="code-chip">${m.code}</span>
        ${m.spicy ? `<span class="spicy-chip">Spicy available 🌶️</span>` : ""}
      </div>
      <h3>${esc(m.name)}</h3>
      <p class="desc">${esc(m.desc)}</p>
      <div class="card-foot">
        ${soldOut ? `<span class="soldout-badge">Sold Out</span>` : `<span class="price">${money(m.price)}</span>`}
        ${soldOut
          ? `<button class="btn btn-outline btn-sm" disabled>Sold Out</button>`
          : `<button class="btn btn-outline btn-sm" data-action="open-detail" data-id="${m.id}">View &amp; Order</button>`}
      </div>
    </div>
  </article>`;
}

function cardDrink(m) {
  const soldOut = m.stock === 0;
  const from = Math.min(...m.sizes.map((s) => s.price));
  const to = Math.max(...m.sizes.map((s) => s.price));
  return `
  <article class="drink-card">
    <div class="drink-media ${m.tile}">${m.emoji}</div>
    <div class="card-body">
      <div class="card-topline"><span class="code-chip">${m.code}</span></div>
      <h3>${esc(m.name)}</h3>
      <p class="desc">${esc(m.desc)}</p>
      <div class="card-foot">
        ${soldOut ? `<span class="soldout-badge">Sold Out</span>` : `<span class="price">${money(from)} <small>– ${money(to)}</small></span>`}
        ${soldOut
          ? `<button class="btn btn-outline btn-sm" disabled>Sold Out</button>`
          : `<button class="btn btn-outline btn-sm" data-action="open-detail" data-id="${m.id}">View &amp; Order</button>`}
      </div>
    </div>
  </article>`;
}

function viewMenu() {
  view.innerHTML = `
  <div class="wrap">
    <div class="page-head">
      <span class="eyebrow">01 / THE MENU</span>
      <h1>Fresh from the leaf</h1>
      <p class="sub">Pick your pastil, make it spicy if you like, and we'll bring it hot.</p>
    </div>
    <div class="info-bar">🍃 Made fresh • Regular or spicy • Cash on Delivery</div>

    <div class="section-title-row"><h2>Pastil Meals</h2></div>
    <div class="menu-grid">${foodItems().map(cardFood).join("")}</div>

    <div class="section-title-row" style="margin-top:42px">
      <span class="eyebrow">02 / REFRESHERS</span>
      <h2>Drinks</h2>
      <p class="sub">Choose your size: 12oz small, 16oz medium, 22oz large.</p>
    </div>
    <div class="drinks-grid">${drinkItems().map(cardDrink).join("")}</div>
  </div>`;
}

/* ---------------- Detail modal ---------------- */
function openDetail(menuId) {
  const m = findMenu(menuId);
  if (!m || m.stock === 0) return;
  state.detail = { menuId, spicy: false, egg: false, sizeIndex: 0, qty: 1, note: "" };
  renderDetailModal();
}

function detailUnit() {
  const m = findMenu(state.detail.menuId);
  if (m.cat === "food") return foodUnit(m, state.detail);
  return drinkUnit(m, state.detail.sizeIndex);
}

function renderDetailModal() {
  const d = state.detail;
  const m = findMenu(d.menuId);
  const total = detailUnit() * d.qty;
  const root = $("#modalRoot");
  root.innerHTML = `
  <div class="modal-overlay" data-action="close-modal-backdrop">
    <div class="modal-card" role="dialog" aria-modal="true">
      <button class="modal-x" data-action="close-modal" aria-label="Close">✕</button>
      <div class="modal-media">
        <div class="big-tile ${m.tile}" data-action="photo-open">${m.emoji}</div>
        <button class="enlarge-link" data-action="photo-open">⛶ Enlarge photo</button>
      </div>
      <div class="modal-body">
        <div class="card-topline">
          <span class="code-chip">${m.code} / MADE FRESH</span>
          ${m.spicy ? `<span class="spicy-chip">Spicy available 🌶️</span>` : ""}
        </div>
        <h2>${esc(m.name)}</h2>
        <p class="desc">${esc(m.desc)}</p>
        <div class="modal-price">${money(detailUnit())}</div>
        <hr class="modal-divider" />

        ${m.cat === "food" ? `
          <p class="opt-label">Spice level</p>
          <div class="seg">
            <button class="${d.spicy ? "" : "active"}" data-action="seg-spicy" data-val="false">● Regular</button>
            <button class="${d.spicy ? "active" : ""}" data-action="seg-spicy" data-val="true">○ Spicy 🌶️</button>
          </div>
          ${m.egg ? `
          <p class="opt-label">Add-on</p>
          <button class="egg-check ${d.egg ? "on" : ""}" data-action="egg-toggle">
            <span>${d.egg ? "☑" : "☐"}</span>
            <span class="egg-label">Additional Fried Egg +${money(m.eggPrice || 10)}
              <small>Fried egg, sunny-side up — not boiled</small>
            </span>
          </button>` : ""}
        ` : `
          <p class="opt-label">Choose size</p>
          <div class="size-pills">
            ${m.sizes.map((s, i) => `
              <button class="size-pill ${d.sizeIndex === i ? "active" : ""}" data-action="size" data-i="${i}">
                ${s.label}<span class="sp">${money(s.price)}</span>
              </button>`).join("")}
          </div>
        `}

        <div class="qty-row">
          <div>
            <p class="opt-label" style="margin-top:0">Quantity</p>
            <div class="qty-stepper">
              <button data-action="qty-minus">−</button>
              <span class="qty">${d.qty}</span>
              <button data-action="qty-plus">+</button>
            </div>
          </div>
          <div class="item-total"><small>Item total</small><strong>${money(total)}</strong></div>
        </div>

        ${m.cat === "food" ? `
        <p class="opt-label">Special instructions</p>
        <input class="field" style="padding:10px 14px;border:1.5px solid var(--line);border-radius:10px"
          data-action="note-input" value="${esc(d.note)}" placeholder="Optional · e.g. separate the chili" />
        ` : ""}

        <div class="modal-actions">
          <button class="btn btn-outline" data-action="add-cart">Add to Cart</button>
          <button class="btn btn-gold" data-action="add-cart-go">Order Now</button>
        </div>
      </div>
    </div>
  </div>`;
}

function closeModal() { state.detail = null; $("#modalRoot").innerHTML = ""; }

function renderPhoto() {
  const d = state.detail; if (!d) return;
  const m = findMenu(d.menuId);
  $("#photoRoot").innerHTML = `
  <div class="photo-overlay" data-action="photo-close">
    <button class="photo-close" data-action="photo-close">✕</button>
    <div class="photo-tile ${m.tile}">${m.emoji}</div>
  </div>`;
}

/* ---------------- Cart ---------------- */
function viewCart() {
  if (state.cart.length === 0) {
    view.innerHTML = `
    <div class="wrap">
      <div class="page-head"><span class="eyebrow">03 / YOUR BAG</span><h1>Your cart</h1><p class="sub">Review your pastil before checking out.</p></div>
      <div class="empty-state">
        <div class="big-ic">🛒</div>
        <h2>Your cart is empty</h2>
        <p>Find something delicious on the menu.</p>
        <button class="btn btn-gold" data-action="nav-menu">Browse Menu</button>
      </div>
    </div>`;
    return;
  }
  view.innerHTML = `
  <div class="wrap">
    <div class="page-head"><span class="eyebrow">03 / YOUR BAG</span><h1>Your cart</h1><p class="sub">Review your pastil before checking out.</p></div>
    <div class="cart-layout">
      <div class="cart-list">
        ${state.cart.map((i) => `
        <div class="cart-item">
          <div class="cart-emoji ${i.tile}">${i.emoji}</div>
          <div>
            <h4>${i.code} · ${esc(i.name)}</h4>
            <div class="meta">
              ${i.opts.spicy ? `<span class="opt-chip spicy">Spicy 🌶️</span>` : `<span class="opt-chip">Regular</span>`}
              ${i.opts.egg ? `<span class="opt-chip">Fried egg +${money(10)}</span>` : ""}
              ${i.opts.sizeLabel ? `<span class="opt-chip">${i.opts.sizeLabel}</span>` : ""}
              ${i.note ? `<span class="opt-chip">📝 ${esc(i.note)}</span>` : ""}
            </div>
            <div class="qty-stepper">
              <button data-action="cart-minus" data-key="${i.key}">−</button>
              <span class="qty">${i.qty}</span>
              <button data-action="cart-plus" data-key="${i.key}">+</button>
            </div>
          </div>
          <div class="cart-item-right">
            <span class="line-total">${money(i.qty * i.unitPrice)}</span>
            <span style="color:var(--muted);font-size:12px">${money(i.unitPrice)} each</span>
            <button class="remove-btn" data-action="cart-remove" data-key="${i.key}">Remove</button>
          </div>
        </div>`).join("")}
      </div>
      <aside class="cart-summary">
        <h3>Order summary</h3>
        <div class="sum-row"><span>Subtotal</span><span>${money(cartSubtotal())}</span></div>
        <div class="sum-row"><span>Delivery fee</span><span>Free within area</span></div>
        <div class="sum-row total"><span>Total</span><span>${money(cartSubtotal())}</span></div>
        <div class="cod-note">💵 Cash on Delivery only — pay the rider in cash.</div>
        <button class="btn btn-gold btn-block" data-action="go-checkout">Proceed to Checkout</button>
      </aside>
    </div>
  </div>`;
}

/* ---------------- Checkout ---------------- */
function viewCheckout() {
  if (state.cart.length === 0) { location.hash = "#/cart"; return; }
  const f = state.form;
  view.innerHTML = `
  <div class="wrap">
    <div class="page-head"><span class="eyebrow">04 / DELIVERY DETAILS</span><h1>Checkout</h1><p class="sub">Tell us where to bring your order.</p></div>
    <div class="checkout-layout">
      <form class="panel" id="checkoutForm">
        <h3>Delivery information</h3>
        <button type="button" class="btn btn-outline btn-sm" data-action="fill-sample" style="margin-bottom:16px">Use sample details</button>
        <div class="checkout-grid">
          <label class="field"><span>Full Name</span>
            <input name="name" value="${esc(f.name)}" placeholder="e.g. Maria Santos" /></label>
          <label class="field"><span>Mobile Number</span>
            <input name="phone" value="${esc(f.phone)}" placeholder="e.g. 0917 555 0123" /></label>
          <label class="field full"><span>Delivery Address</span>
            <input name="address" value="${esc(f.address)}" placeholder="House no. and street" /></label>
          <label class="field full"><span>Barangay / Area</span>
            <select name="barangay">
              <option value="">Select an area</option>
              ${PT_CONST.barangays.map((b) => `<option ${f.barangay === b ? "selected" : ""}>${b}</option>`).join("")}
            </select></label>
          <label class="field full"><span>Landmark / Notes</span>
            <textarea name="notes" placeholder="Optional · nearest landmark">${esc(f.notes)}</textarea></label>
        </div>
        <div class="cod-bar">✔ Cash on Delivery</div>
        <p class="limit-note">Delivery is limited to nearby Quezon City areas around Bagong Silangan, Batasan, and Litex.</p>
      </form>
      <aside class="cart-summary">
        <h3>Order summary</h3>
        ${state.cart.map((i) => `<div class="sum-row"><span>${i.qty}× ${esc(i.name)}${i.opts.sizeLabel ? " · " + i.opts.sizeLabel : ""}</span><span>${money(i.qty * i.unitPrice)}</span></div>`).join("")}
        <div class="sum-row total"><span>Total</span><span>${money(cartSubtotal())}</span></div>
        <div class="cod-note">💵 Cash on Delivery only</div>
        <button class="btn btn-gold btn-block" data-action="place-order">Place Order</button>
      </aside>
    </div>
  </div>`;
}

async function placeOrder() {
  const form = $("#checkoutForm");
  const fd = new FormData(form);
  const payload = {
    customerName: String(fd.get("name") || "").trim(),
    phone: String(fd.get("phone") || "").trim(),
    address: String(fd.get("address") || "").trim(),
    barangay: String(fd.get("barangay") || ""),
    notes: String(fd.get("notes") || "").trim(),
  };
  if (!payload.customerName || !payload.phone || !payload.address || !payload.barangay) {
    toast("Please complete name, phone, address and area."); return;
  }
  state.form = payload;
  const items = state.cart.map((i) => ({
    menuId: i.menuId, code: i.code, name: i.name, qty: i.qty, unitPrice: i.unitPrice,
    lineTotal: i.qty * i.unitPrice, opts: i.opts, note: i.note,
  }));
  const subtotal = cartSubtotal();
  const order = await DB.addOrder({ ...payload, items, subtotal, total: subtotal });
  await DB.decrementCart(items);
  localStorage.setItem("pt_last_order", order.code);
  state.cart = []; saveCart();
  location.hash = "#/confirm";
  toast("Order placed! Pay cash on delivery.");
}

/* ---------------- Confirmation ---------------- */
function viewConfirm() {
  const code = localStorage.getItem("pt_last_order");
  const order = state.orders.find((o) => o.code === code);
  if (!order) { view.innerHTML = `<div class="wrap"><div class="empty-state"><h2>No order yet</h2><button class="btn btn-gold" data-action="nav-menu">Order now</button></div></div>`; return; }
  view.innerHTML = `
  <div class="wrap">
    <div class="confirm-card">
      <div class="confirm-ic">✔</div>
      <span class="eyebrow">05 / ORDER CONFIRMED</span>
      <h1>Thanks for ordering!</h1>
      <p class="confirm-code">Order ${order.code}</p>
      <span class="status-badge ${order.status}">${PT_CONST.statuses.find((s) => s.key === order.status)?.label || "Preparing"}</span>
      <p style="color:var(--muted)">We're preparing your pastil. Please have cash ready when your order arrives.</p>
      <div class="confirm-line"><span>Total due on delivery</span><span>${money(order.total)}</span></div>
      <div style="margin:12px 0 22px;color:var(--muted);font-size:14px">
        ${order.items.map((it) => `${it.qty} × ${esc(it.name)}${it.opts?.spicy ? " · Spicy" : " · Regular"}`).join("<br>")}
      </div>
      <button class="btn btn-gold" data-action="nav-home">Back to Home</button>
    </div>
  </div>`;
}

/* ---------------- My Orders (customer tracker) ---------------- */
function trackerHTML(status) {
  const idx = statusIndex(status);
  return `<div class="tracker">
    ${PT_CONST.statuses.map((s, i) => `
      <div class="t-step ${i < idx ? "done" : ""} ${i === idx ? "active" : ""}">
        <div class="t-dot">${s.icon}</div>${s.label}
      </div>`).join("")}
  </div>`;
}

function viewOrders() {
  const mine = state.orders.filter((o) => (o.customerName || "").trim().toLowerCase() === state.name.trim().toLowerCase());
  view.innerHTML = `
  <div class="wrap">
    <div class="page-head"><span class="eyebrow">05 / MY ORDERS</span><h1>My orders</h1><p class="sub">Track your order from the kitchen to your doorstep.</p></div>
    ${mine.length === 0 ? `
      <div class="empty-state">
        <div class="big-ic">🧾</div>
        <h2>No orders yet</h2>
        <p>Your order history and live progress show up here.</p>
        <button class="btn btn-gold" data-action="nav-menu">Browse Menu</button>
      </div>` :
      mine.map((o) => `
      <div class="order-card">
        <div class="oc-head">
          <span class="oc-id">${o.code} / ${fmtTime(ordTime(o))}</span>
          <span class="status-badge ${o.status}">${PT_CONST.statuses.find((s) => s.key === o.status)?.label}</span>
        </div>
        <p class="oc-items">${o.items.map((it) => `${it.qty} × ${esc(it.name)}${it.opts?.sizeLabel ? " · " + it.opts.sizeLabel : ""}${it.opts?.spicy ? " · Spicy" : ""}`).join(", ")}</p>
        <p class="oc-total">Total: ${money(o.total)} · Cash on Delivery</p>
        ${trackerHTML(o.status)}
      </div>`).join("")}
  </div>`;
}

/* ---------------- Location (text only, no map) ---------------- */
function viewLocation() {
  view.innerHTML = `
  <div class="wrap">
    <div class="page-head"><span class="eyebrow">02 / FIND US IN QC</span><h1>Our location</h1><p class="sub">Here's where to find us and where we can deliver.</p></div>
    <div class="loc-grid">
      <div class="loc-card">
        <div class="loc-ic">📍</div>
        <h3>Store Address</h3>
        <p>${esc(PT_CONST.address)}</p>
      </div>
      <div class="loc-card">
        <div class="loc-ic">🍃</div>
        <h3>Delivery Area</h3>
        <p>We deliver around Quezon City near:</p>
        <ul class="loc-areas">
          <li>Bagong Silangan area</li>
          <li>Batasan area</li>
          <li>Litex area</li>
        </ul>
      </div>
    </div>
    <div class="info-bar" style="margin-top:22px">💵 Payment: Cash on Delivery only.</div>
    <p style="margin-top:18px"><button class="btn btn-gold" data-action="nav-menu">Browse Menu ↗</button></p>
  </div>`;
}

/* ---------------- Admin ---------------- */
function adminGuard() {
  if (!state.admin) { location.hash = "#/admin/login"; return false; }
  return true;
}

function adminShell(inner) {
  document.body.classList.add("admin");
  const st = DB.status();
  const chip = st.mode === "firebase"
    ? `<span class="admin-chip on">● Firestore live · ${esc(st.projectId)}</span>`
    : `<span class="admin-chip off">◌ Local demo mode · <a href="#/admin/connect">connect Firebase</a></span>`;
  view.innerHTML = `
  <header class="admin-header">
    <div class="brand">Past Till<small>SHOP ADMIN</small>${chip}</div>
    <button class="admin-back" data-action="admin-back-shop">← Back to Shop</button>
  </header>
  <div class="admin-body">
    <aside class="admin-side">
      <h4>MANAGE SHOP</h4>
      <a href="#/admin/stock" class="${location.hash === "#/admin/stock" ? "active" : ""}">📦 Stock Management</a>
      <a href="#/admin/orders" class="${location.hash === "#/admin/orders" ? "active" : ""}">🧾 Orders</a>
      <a href="#/admin/connect" class="${location.hash === "#/admin/connect" ? "active" : ""}">🔌 Connection</a>
    </aside>
    <main class="admin-main">${inner}</main>
  </div>
  <footer class="admin-footer-strip">Past Till / Cash on Delivery only</footer>`;
}

function viewAdminLogin() {
  document.body.classList.remove("admin");
  view.innerHTML = `
  <div class="wrap" style="max-width:480px;padding-top:40px;padding-bottom:60px">
    <div class="panel">
      <span class="eyebrow">ADMIN ACCESS</span>
      <h3 style="font-size:24px;margin-bottom:6px">Past Till Admin</h3>
      <p style="color:var(--muted);margin-bottom:18px">Sign in with your admin name and password. No email required.</p>
      <form id="adminForm">
        <label class="field"><span>Admin Name</span><input name="name" placeholder="Admin name" /></label>
        <label class="field"><span>Password</span><input name="password" type="password" placeholder="••••••••" /></label>
        <button class="btn btn-gold btn-block" data-action="admin-login" type="button">Sign In to Admin</button>
      </form>
      ${DB.status().mode === "firebase"
        ? `<p class="limit-note">● Live on Firestore project <b>${esc(DB.status().projectId)}</b>.</p>`
        : `<p class="limit-note">Running in local demo. <a href="#/admin/connect" style="color:var(--green-700);font-weight:700">Connect your Firebase project →</a></p>`}
      ${DB.status().mode !== "firebase" ? `<p class="limit-note">Demo credentials — name: <b>admin</b>, password: <b>pasttil123</b> (local mode; edit the <code>admin/main</code> document after connecting).</p>` : ""}
      <p style="margin-top:14px"><a href="#/home" class="hero-link">← Back to shop</a></p>
    </div>
  </div>`;
}

function viewAdminOrders() {
  if (!adminGuard()) return;
  const all = state.orders;
  const counts = { all: all.length, preparing: 0, onway: 0, completed: 0 };
  all.forEach((o) => counts[o.status] = (counts[o.status] || 0) + 1);
  const filtered = state.filter === "all" ? all : all.filter((o) => o.status === state.filter);
  adminShell(`
    <span class="eyebrow">02 / ORDER QUEUE</span>
    <h1>Orders</h1>
    <p class="sub">Follow today's orders from your kitchen to the customer.</p>
    <div class="stat-grid">
      <div class="stat-card"><b>${counts.all}</b><span>Total Orders</span></div>
      <div class="stat-card"><b>${counts.preparing}</b><span>Preparing</span></div>
      <div class="stat-card"><b>${counts.onway}</b><span>On the Way</span></div>
      <div class="stat-card"><b>${counts.completed}</b><span>Completed</span></div>
    </div>
    <div class="filter-chips">
      ${["all", "preparing", "onway", "completed"].map((f) => `
        <button class="${state.filter === f ? "active" : ""}" data-action="admin-filter" data-f="${f}">${f === "all" ? "All" : PT_CONST.statuses.find((s) => s.key === f).label}</button>`).join("")}
    </div>
    ${filtered.map((o) => `
    <div class="admin-order">
      <div>
        <div class="ao-id">${o.code} / ${fmtTime(ordTime(o))}</div>
        <h4>${esc(o.customerName)}</h4>
        <div class="ao-contact">${esc(o.phone || "—")}<br />${esc([o.address, o.barangay].filter(Boolean).join(", "))}${o.notes ? `<br />📝 ${esc(o.notes)}` : ""}</div>
      </div>
      <div>
        <div class="ao-items">${o.items.map((it) => `${it.qty} × ${esc(it.name)}${it.opts?.spicy ? " · Spicy" : " · Regular"}${it.opts?.egg ? " · Egg" : ""}${it.opts?.sizeLabel ? " · " + it.opts.sizeLabel : ""}`).join("<br>")}</div>
        <div class="ao-total">${money(o.total)}</div>
      </div>
      <div class="status-controls">
        ${PT_CONST.statuses.map((s) => `
          <button class="active-${s.key}" data-action="set-status" data-id="${o.id || o.code}" data-status="${s.key}"
            ${o.status === s.key ? `style="outline:2px solid var(--gold-deep)"` : ""}>
            ${o.status === s.key ? "● " : "○ "}${s.label}
          </button>`).join("")}
      </div>
    </div>`).join("") || `<p style="color:var(--muted)">No orders in this view yet.</p>`}
  `);
}

function viewAdminStock() {
  if (!adminGuard()) return;
  adminShell(`
    <span class="eyebrow">01 / INVENTORY</span>
    <h1>Stock management</h1>
    <p class="sub">Adjust how many servings are available to order. Zero stock marks the item Sold Out on the shop.</p>
    <div class="stock-head-row"><span>Menu item / Price</span><span>Available servings</span></div>
    ${[...foodItems(), ...drinkItems()].map((m) => {
      const low = m.stock > 0 && m.stock <= 5;
      return `
      <div class="stock-row">
        <div class="thumb ${m.tile}">${m.emoji}</div>
        <div>
          <h4>${m.code} / ${esc(m.name)}</h4>
          <div class="sp">${money(m.cat === "food" ? m.price : Math.min(...m.sizes.map((s) => s.price)))}${m.cat === "drink" ? " starting" : ""} · ${m.stock === 0 ? "Sold Out" : low ? "Low stock" : "Available"}</div>
          ${low ? `<div class="low-stock">● Low stock</div>` : ""}
        </div>
        <div class="stock-controls">
          <button class="reduce" data-action="stock-reduce" data-id="${m.id}" ${m.stock === 0 ? "disabled" : ""}>− Reduce</button>
          <span class="stock-count">${m.stock}</span>
          <button class="add" data-action="stock-add" data-id="${m.id}">+ Add Stock</button>
        </div>
      </div>`;
    }).join("")}
    <p style="margin-top:18px"><button class="btn btn-gold" data-action="stock-save">Save changes</button></p>
  `);
}

/* ---------------- Admin: Firebase connection screen ---------------- */
function viewAdminConnect() {
  if (!adminGuard()) return;
  const cfg = DB.dumpConfig();
  const st = DB.status();
  adminShell(`
    <span class="eyebrow">03 / CONNECTION</span>
    <h1>Connect Firebase</h1>
    <p class="sub">Paste your Firebase web config once — orders, menu stocks and statuses then save in Firestore. No file editing needed.</p>

    <ol class="connect-guide">
      <li>Open <b>console.firebase.google.com</b> → <b>Add project</b> (skip optional Analytics).</li>
      <li><b>Build → Firestore Database → Create database</b> · start in production mode · location <b>asia-southeast1 (Singapore)</b>.</li>
      <li><b>⚙ Project settings → General → Your apps → Web (&lt;/&gt;)</b> · name it <i>Past Till</i> · <b>Register app</b>.</li>
      <li>Copy the <code>firebaseConfig</code> object below into the box → <b>Save &amp; Connect</b>.</li>
      <li>Paste <code>firestore.rules</code> (from the zip) into <b>Firestore → Rules → Publish</b>.</li>
      <li>Click <b>Seed Firestore now</b> to load the 11 menu items and the admin login document.</li>
    </ol>

    <div class="panel">
      <h3>firebaseConfig</h3>
      <label class="field"><span>Web app configuration JSON</span>
        <textarea id="cfgJson" class="cfg-area" rows="9">${esc(JSON.stringify(cfg, null, 2))}</textarea>
      </label>
      <div class="admin-actions">
        <button class="btn btn-gold" data-action="cfg-save">Save &amp; Connect</button>
        <button class="btn btn-green-soft" data-action="cfg-seed">Seed Firestore now</button>
        <button class="btn btn-outline" data-action="cfg-clear">Back to local demo</button>
      </div>
      <p class="limit-note" id="cfgStatus">Current mode: <b>${st.mode}</b> · project: ${esc(st.projectId)}</p>
    </div>
  `);
}

/* ============================================================
   Router
   ============================================================ */
function route() {
  const h = location.hash || "#/home";
  setActiveNav(h);
  document.body.classList.remove("admin");
  closeModal(); $("#photoRoot").innerHTML = "";
  state.filter = "all";

  if (h === "#/home") renderShell(), viewHome();
  else if (h === "#/menu") renderShell(), viewMenu();
  else if (h === "#/cart") renderShell(), viewCart();
  else if (h === "#/checkout") renderShell(), viewCheckout();
  else if (h === "#/confirm") renderShell(), viewConfirm();
  else if (h === "#/orders") renderShell(), viewOrders();
  else if (h === "#/location") renderShell(), viewLocation();
  else if (h === "#/admin/login") viewAdminLogin();
  else if (h === "#/admin/orders") viewAdminOrders();
  else if (h === "#/admin/stock") viewAdminStock();
  else if (h === "#/admin/connect") viewAdminConnect();
  else location.hash = "#/home";
  updateBadge();
  window.scrollTo(0, 0);
}

/* ============================================================
   Events (delegated)
   ============================================================ */
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const a = btn.dataset.action;

  switch (a) {
    case "nav-home": location.hash = "#/home"; break;
    case "nav-menu": location.hash = "#/menu"; break;
    case "nav-location": location.hash = "#/location"; break;
    case "nav-orders": location.hash = "#/orders"; break;
    case "nav-cart": location.hash = "#/cart"; break;

    case "open-detail": openDetail(btn.dataset.id); break;
    case "close-modal": closeModal(); break;
    case "close-modal-backdrop": if (e.target === btn) closeModal(); break;
    case "seg-spicy": state.detail.spicy = btn.dataset.val === "true"; renderDetailModal(); break;
    case "egg-toggle": state.detail.egg = !state.detail.egg; renderDetailModal(); break;
    case "size": state.detail.sizeIndex = Number(btn.dataset.i); renderDetailModal(); break;
    case "qty-plus": state.detail.qty = Math.min(99, state.detail.qty + 1); renderDetailModal(); break;
    case "qty-minus": state.detail.qty = Math.max(1, state.detail.qty - 1); renderDetailModal(); break;
    case "photo-open": renderPhoto(); break;
    case "photo-close": $("#photoRoot").innerHTML = ""; break;
    case "add-cart": {
      const m = findMenu(state.detail.menuId);
      if (!m) break;
      addToCart(m, state.detail, state.detail.qty, false); break;
    }
    case "add-cart-go": {
      const m = findMenu(state.detail.menuId);
      if (!m) break;
      closeModal();
      addToCart(m, state.detail, state.detail.qty, true); break;
    }

    case "cart-plus": {
      const it = state.cart.find((i) => i.key === btn.dataset.key);
      if (it) it.qty = Math.min(99, it.qty + 1);
      saveCart(); viewCart(); break;
    }
    case "cart-minus": {
      const it = state.cart.find((i) => i.key === btn.dataset.key);
      if (it) { it.qty -= 1; if (it.qty <= 0) state.cart = state.cart.filter((x) => x.key !== it.key); }
      saveCart(); viewCart(); break;
    }
    case "cart-remove": {
      state.cart = state.cart.filter((i) => i.key !== btn.dataset.key);
      saveCart(); viewCart(); toast("Item removed"); break;
    }
    case "go-checkout":
      if (!state.name) { toast("Please enter your name on the welcome screen."); openLogin(); return; }
      state.form.name = state.name;
      location.hash = "#/checkout"; break;
    case "fill-sample": {
      state.form = { name: state.name || "Maria Santos", phone: "0917 555 0123", address: "18 Mabuhay St.", barangay: "Bagong Silangan", notes: "Gate 2, ask for kuya." };
      viewCheckout(); break;
    }
    case "place-order": placeOrder(); break;

    case "admin-login": {
      const name = $("#adminForm [name=name]").value.trim();
      const password = $("#adminForm [name=password]").value;
      const ok = await DB.verifyAdmin(name, password);
      if (ok) { state.admin = true; localStorage.setItem("pt_admin", "1"); location.hash = "#/admin/orders"; toast("Welcome, admin!"); }
      else toast("Invalid admin name or password.");
      break;
    }
    case "admin-back-shop": state.admin = false; localStorage.removeItem("pt_admin"); location.hash = "#/home"; break;
    case "admin-filter": state.filter = btn.dataset.f; viewAdminOrders(); break;
    case "set-status": await DB.setOrderStatus(btn.dataset.id, btn.dataset.status); toast("Order status updated."); break;
    case "stock-reduce": await DB.adjustStock(btn.dataset.id, -1); break;
    case "stock-add": await DB.adjustStock(btn.dataset.id, +1); break;
    case "stock-save": toast("Stock levels saved."); break;

    case "cfg-save": {
      let cfg;
      try {
        const raw = $("#cfgJson").value;
        try {
          cfg = JSON.parse(raw); // strict JSON (quoted keys)
        } catch {
          // Also accept Firebase's pasted snippet: JS object, comments, const prefix
          const cleaned = raw
            .split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n")
            .replace(/const\s+firebaseConfig\s*=\s*/i, "")
            .replace(/;\s*$/, "")
            .trim();
          cfg = new Function("return (" + cleaned + ")")();
        }
        await DB.saveConfig(cfg);
        toast("Saved — connecting…");
        setTimeout(() => location.reload(), 650);
      } catch (err) {
        const el = $("#cfgStatus");
        if (el) el.textContent = "⚠ Invalid config: " + err.message;
      }
      break;
    }
    case "cfg-seed": {
      const result = await DB.seedMenu();
      const el = $("#cfgStatus");
      if (!el) break;
      if (result === "firestore") el.textContent = "✔ Seeded: 11 menu items + admin/main written to Firestore.";
      else if (result === "error") el.textContent = "⚠ Cannot write to Firestore yet: create the database and publish the Rules first, then retry.";
      else el.textContent = "⚠ Local mode: database config not active.";
      break;
    }
    case "cfg-clear": DB.clearConfig(); location.reload(); break;

    case "drawer-open": $("#drawer").hidden = false; $("#drawerBackdrop").hidden = false; break;
    case "drawer-close": $("#drawer").hidden = true; $("#drawerBackdrop").hidden = true; break;
  }
});

/* Note input inside detail modal (captures typing without re-render) */
document.addEventListener("input", (e) => {
  if (e.target.matches('[data-action="note-input"]') && state.detail) state.detail.note = e.target.value;
});
document.addEventListener("change", (e) => {
  if (e.target.form && e.target.form.id === "checkoutForm") {
    const fd = new FormData(e.target.form);
    state.form = { ...state.form, name: fd.get("name"), phone: fd.get("phone"), address: fd.get("address"), barangay: fd.get("barangay"), notes: fd.get("notes") };
  }
});

/* Drawer close on link click */
document.addEventListener("click", (e) => {
  if (e.target.matches("#drawer a")) { $("#drawer").hidden = true; $("#drawerBackdrop").hidden = true; }
});

/* ---------------- Login overlay ---------------- */
function openLogin() { $("#loginOverlay").hidden = false; $("#loginNameInput").focus(); }
function closeLogin() { $("#loginOverlay").hidden = true; }

$("#loginContinue").addEventListener("click", () => {
  const name = $("#loginNameInput").value.trim();
  if (!name) { $("#loginError").hidden = false; return; }
  state.name = name; localStorage.setItem("pt_name", name);
  closeLogin(); renderShell(); route(); toast(`Kumusta, ${name}!`);
});
$("#loginNameInput").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#loginContinue").click(); });
$("#loginNameInput").addEventListener("input", () => { $("#loginError").hidden = true; });

/* Hamburger */
$("#hamburger").addEventListener("click", () => {
  const d = $("#drawer"); d.hidden = !d.hidden; $("#drawerBackdrop").hidden = d.hidden;
});
$("#drawerClose").addEventListener("click", () => { $("#drawer").hidden = true; $("#drawerBackdrop").hidden = true; });
$("#drawerBackdrop").addEventListener("click", () => { $("#drawer").hidden = true; $("#drawerBackdrop").hidden = true; });

/* ---------------- Toast ---------------- */
function toast(msg) {
  const root = $("#toastRoot");
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  root.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .3s"; }, 1900);
  setTimeout(() => t.remove(), 2300);
}

/* ---------------- Boot ---------------- */
(async function boot() {
  await DB.init();
  DB.subscribeMenu((list) => { state.menu = list; route(); });
  DB.subscribeOrders((list) => { state.orders = list; route(); });
  window.addEventListener("hashchange", route);
  if (!state.name) openLogin(); else closeLogin();
  route();
})();
