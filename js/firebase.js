/* ============================================================
   firebase.js — Past Till data layer
   - If firebaseConfig.projectId is filled in, talks to Cloud
     Firestore (collections: menu, orders; doc admin/main).
   If left blank (or Firestore unreachable), runs in LOCAL mode:
     data seeded from data.js and persisted in localStorage, so
     every screen and interaction works before you connect Firebase.
   ============================================================ */

/* Project config (formywebstil). The app also accepts a config pasted inside the
   shop's Admin → Connection screen (saved in localStorage, wins over this). */
const firebaseConfig = {
  apiKey: "AIzaSyCsttaU0u5oMwWCSgWYrTZfGySIZIhmeQ",
  authDomain: "formywebstil.firebaseapp.com",
  projectId: "formywebstil",
  storageBucket: "formywebstil.firebasestorage.app",
  messagingSenderId: "528187827129",
  appId: "1:528187827129:web:98b596efa75cfa044c68",
  measurementId: "G-94Q9YTF5V",
};

function resolveConfig() {
  try {
    const raw = localStorage.getItem("pt_fb_config");
    if (raw) {
      const c = JSON.parse(raw);
      if (c && c.projectId) return c;
    }
  } catch {}
  return firebaseConfig;
}

const DB = (() => {
  let app = null, db = null;
  let activeConfig = resolveConfig();
  const FIREBASE_ENABLED =
    Boolean(activeConfig.projectId) &&
    typeof window.firebase !== "undefined" &&
    firebase.firestore;

  /* ---------- Local mode state ---------- */
  const ls = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  const localMenu = PT_SEED_MENU.map((m) => {
    const overrides = ls.get("pt_menu_stock", {});
    return { ...m, stock: overrides[m.id] ?? m.stock };
  });
  const localOrders = ls.get("pt_orders", []);
  let localCreds = ls.get("pt_admin_creds", null) || { ...PT_CONST.adminDefault };

  const menuListeners = [];
  const orderListeners = [];

  function emitMenu() {
    const list = localMenu.map((m) => ({ ...m }));
    menuListeners.forEach((cb) => cb(list));
  }
  function emitOrders() {
    orderListeners.forEach((cb) => cb([...localOrders]));
  }
  function persistMenuStock() {
    const map = {};
    localMenu.forEach((m) => (map[m.id] = m.stock));
    ls.set("pt_menu_stock", map);
  }
  function persistOrders() { ls.set("pt_orders", localOrders); }

  /* ---------- Firestore helpers ---------- */
  function fs() {
    const c = firebase.firestore;
    return {
      col: (name) => c().collection(name),
      doc: (name, id) => c().collection(name).doc(id),
      serverTs: c.FieldValue.serverTimestamp,
      increment: c.FieldValue.increment,
    };
  }

  return {
    mode: FIREBASE_ENABLED ? "firebase" : "local",

    status() {
      return {
        enabled: FIREBASE_ENABLED,
        mode: this.mode,
        projectId: activeConfig.projectId || "(none)",
      };
    },
    dumpConfig() { return JSON.parse(JSON.stringify(activeConfig)); },

    /* Save a pasted firebaseConfig in the browser; reload applies it. */
    async saveConfig(cfg) {
      if (!cfg || typeof cfg !== "object") throw new Error("Invalid JSON.");
      if (!cfg.projectId || !cfg.apiKey) throw new Error("Project ID and API key are required.");
      localStorage.setItem("pt_fb_config", JSON.stringify(cfg));
      return true;
    },
    clearConfig() { localStorage.removeItem("pt_fb_config"); },

    async init() {
      if (!FIREBASE_ENABLED) { emitMenu(); emitOrders(); return "local"; }
      try {
        app = firebase.initializeApp(activeConfig);
        db = firebase.firestore(app);
        return "firebase";
      } catch (err) {
        console.warn("Firestore init failed, falling back to local mode:", err);
        emitMenu(); emitOrders();
        this.mode = "local";
        return "local-fallback";
      }
    },

    /* ----- Menu ----- */
    subscribeMenu(cb) {
      menuListeners.push(cb);
      if (!FIREBASE_ENABLED || !db) { cb(localMenu.map((m) => ({ ...m }))); return; }
      const q = firebase.firestore().collection("menu").orderBy("code");
      q.onSnapshot(
        (snap) => {
          this.mode = "firebase";
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          cb(list);
        },
        (err) => { console.warn("menu stream offline, local fallback", err); this.mode = "local"; cb(localMenu.map((m) => ({ ...m }))); }
      );
    },

    /* ----- Orders ----- */
    subscribeOrders(cb) {
      orderListeners.push(cb);
      if (!FIREBASE_ENABLED || !db) { cb([...localOrders]); return; }
      const q = firebase.firestore().collection("orders").orderBy("createdAt", "desc");
      q.onSnapshot(
        (snap) => { this.mode = "firebase"; cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))); },
        (err) => { console.warn("orders stream offline, local fallback", err); this.mode = "local"; cb([...localOrders]); }
      );
    },

    async addOrder(payload) {
      const code = "PT-" + (1000 + Math.floor(Math.random() * 9000));
      const order = { ...payload, code, status: "preparing", createdAt: Date.now() };
      if (!FIREBASE_ENABLED || !db) {
        localOrders.unshift(order); persistOrders(); emitOrders();
        return order;
      }
      try {
        const ref = await firebase.firestore().collection("orders").add({
          ...payload, code, status: "preparing", createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
        return { id: ref.id, ...order };
      } catch (err) {
        console.warn("Firestore order write offline, saving locally:", err);
        localOrders.unshift(order); persistOrders(); emitOrders();
        return order;
      }
    },

    async setOrderStatus(orderId, status) {
      if (!FIREBASE_ENABLED || !db) {
        const o = localOrders.find((x) => (x.id || x.code) === orderId);
        if (o) { o.status = status; persistOrders(); emitOrders(); }
        return;
      }
      try {
        await firebase.firestore().collection("orders").doc(orderId).update({ status });
      } catch (err) {
        console.warn("Firestore status update offline, updating locally:", err);
        const o = localOrders.find((x) => (x.id || x.code) === orderId);
        if (o) { o.status = status; persistOrders(); emitOrders(); }
      }
    },

    /* Admin: + / - stock; also used when an order is placed */
    async adjustStock(menuId, delta) {
      if (!FIREBASE_ENABLED || !db) {
        const item = localMenu.find((m) => m.id === menuId);
        if (item) { item.stock = Math.max(0, item.stock + delta); persistMenuStock(); emitMenu(); }
        return;
      }
      try {
        const ref = firebase.firestore().collection("menu").doc(menuId);
        await firebase.firestore().runTransaction(async (tx) => {
          const snap = await tx.get(ref);
          const next = Math.max(0, (snap.data()?.stock || 0) + delta);
          tx.update(ref, { stock: next });
        });
      } catch (err) {
        console.warn("Firestore stock write offline, updating locally:", err);
        const item = localMenu.find((m) => m.id === menuId);
        if (item) { item.stock = Math.max(0, item.stock + delta); persistMenuStock(); emitMenu(); }
      }
    },

    async decrementCart(items) {
      for (const it of items) await this.adjustStock(it.menuId, -it.qty);
    },

    /* Admin auth (name + password, no email) */
    async verifyAdmin(name, password) {
      if (!FIREBASE_ENABLED || !db) {
        return name.trim().toLowerCase() === localCreds.name.toLowerCase() && password === localCreds.password;
      }
      try {
        const snap = await firebase.firestore().collection("admin").doc("main").get();
        const creds = snap.exists ? snap.data() : localCreds;
        return name.trim().toLowerCase() === String(creds.name).toLowerCase() && password === creds.password;
      } catch {
        return name.trim().toLowerCase() === localCreds.name.toLowerCase() && password === localCreds.password;
      }
    },

    /* One-click seed: write every seed menu item + admin credential into Firestore */
    async seedMenu() {
      if (!FIREBASE_ENABLED || !db) { emitMenu(); return "local"; }
      try {
        const fs = firebase.firestore();
        const batch = fs.batch();
        PT_SEED_MENU.forEach((m) => batch.set(fs.collection("menu").doc(m.id), m));
        batch.set(fs.collection("admin").doc("main"), { ...PT_CONST.adminDefault });
        await batch.commit();
        return "firestore";
      } catch (err) {
        console.warn("Firestore seed failed:", err);
        return "error";
      }
    },

    get localMenuSnapshot() { return localMenu.map((m) => ({ ...m })); },
  };
})();
