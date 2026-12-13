# Past Till — Pastil Eatery Website (HTML + CSS + JavaScript + Firebase)

A simple, responsive single-shop website for **Past Till** — a Bagong Silangan pastil eatery.
Plain HTML, CSS and vanilla JavaScript (no framework, no build step), with a **Cloud Firestore**
database for the menu, stocks, orders and admin login.

- Customer: name-only welcome login → browse menu → cart → Cash-on-Delivery checkout → live order tracking.
- Admin (footer **Admin** link): orders queue with status controls (Preparing → On the Way → Completed) and stock management (+/− servings).

---

## 1. Files

```
past-till-site/
├── index.html          # App shell: topbar, views, footer, login overlay, modals
├── css/styles.css      # Full theme (cream / green / brown / gold), desktop + mobile responsive
├── js/data.js          # Seed menu (all meals + drinks, prices, codes, stock) and constants
├── js/firebase.js      # Firestore data layer; automatic local-mode fallback when no config
├── js/app.js           # Routing, cart, checkout, order tracker, admin panel, events
├── seed.html           # One-click Firestore seeder (menu + admin credentials)
├── firestore.rules     # Firestore security rules to paste in the console
└── README.md
```

## 2. Run it locally (no Firebase needed to preview)

1. Open `index.html` directly in a browser, **or** serve the folder:
   ```bash
   cd past-till-site
   python3 -m http.server 8080
   # open http://localhost:8080
   ```
2. Without a Firebase config the site runs in **local mode**: menu, cart, orders and stock
   are kept in the browser (localStorage), so every button works for a demo.
3. Demo admin login in local mode: name `admin`, password `pasttil123`.

## 3. Connect your own Firebase (Firestore)

1. Go to <https://console.firebase.google.com> → **Add project** (disable Analytics if asked).
2. **Build → Firestore Database → Create database** → start in **Test mode** (or paste
   `firestore.rules` later) → choose server location `asia-southeast1` (Singapore).
3. **Project settings → General → Your apps → Web (`</>`)** → register app → copy the
   `firebaseConfig` object. (The shipped `js/firebase.js` already carries the config for
   project `formywebstil`; replace it only if you create a different project.)
4. Connect the app — **choose one option:**
   - **Option B (already applied, file edit):** the `firebaseConfig` object lives in
     `js/firebase.js`; every visitor uses it with no per-browser setup. Replace that block
     if you switch to another Firebase project.
   - **Option A (optional override):** open the shop → footer **Admin ↗** → sign in
     (`admin` / `pasttil123` in local demo) → **Connection** in the side menu → paste a
     `firebaseConfig` block (JSON or the Firebase snippet) → **Save & Connect**; the browser
     stores it locally and it overrides the file config.
5. Open **Admin → Connection → Seed Firestore now**. It writes:
   - `menu/` — 5 meals + 6 drinks with prices, codes and starting stock.
   - `admin/main` — admin login document (name `admin`, password `pasttil123`).
6. Paste `firestore.rules` into **Firestore → Rules → Publish** (tighten the commented
   production rules once Firebase Authentication is added).

### Data model

| Collection | Key fields |
|---|---|
| `menu/{id}` | `code`, `name`, `cat: food|drink`, `desc`, `price`, `sizes[]` (drinks), `spicy`, `egg`, `eggPrice`, `stock`, `emoji`, `tile` |
| `orders/{auto}` | `code` (PT-####), `customerName`, `phone`, `address`, `barangay`, `notes`, `items[]`, `subtotal`, `total`, `status: preparing|onway|completed`, `createdAt` |
| `admin/main` | `name`, `password` |

## 4. User flow (customer)

1. **Welcome screen** — enter name only (no email/password); site greets "Kumusta, {Name}!".
2. **Home** — motto hero ("Budget-friendly meals. Premium-quality taste."), Why Past Till, best sellers, gold **Order Now** button.
3. **Order Now** — Pastil Meals (1-A…2-A) and Drinks (D-1…D-6). Detail view shows a large
   item tile, **Regular / Spicy**, **Additional Fried Egg +₱10** (fried, sunny-side up —
   not boiled), quantity stepper, item total; drinks use **Small 12oz / Medium 16oz / Large 22oz** pills.
4. **Cart** — quantities, options chips, remove, subtotal; **Cash on Delivery only**.
5. **Checkout** — name, phone, address, area (Bagong Silangan / Batasan / Litex), notes; Place Order.
6. **Confirmation → My Orders** — live tracker: Preparing 🍲 → On the Way 🛵 → Completed ✅.
7. **Location** — text-only store address and delivery areas (no map embedded).

## 5. Admin panel

- Entry: the **Admin ↗** link in the footer of every page.
- Login: admin **name + password** (no email).
- **Orders tab** — totals today, filters, every order with customer contact/address/items/total,
  and buttons to move Preparing → On the Way → Completed; customers see the change live.
- **Stock tab** — Reduce / Add Stock per item; stock ≤ 5 shows **Low stock**; stock 0 marks the
  item **Sold Out** and disables ordering on the shop. Placing an order automatically reduces stock.

## 6. Menu reference (seed data)

**Meals** — spicy optional; fried egg add-on +₱10:

| Code | Item | Price |
|---|---|---|
| 1-A | Chicken Pastil — Sweet Chicken Pastil with rice | ₱30 |
| 1-B | Pork Pastil — Sweet Pork Pastil with rice | ₱40 |
| 1-C | Beef Pastil — Sweet Beef Pastil with rice | ₱50 |
| 1-D | Bangus Pastil — Sweet Boneless Bangus Pastil with rice | ₱30 |
| 2-A | Pastil Overload — 4 pastil flavors, 3 rice, 3 lumpiang shanghai, 2 pork barbecue, 2 fried eggs | ₱160 |

**Drinks** (Small 12oz / Medium 16oz / Large 22oz):

| Drink | Small | Medium | Large |
|---|---|---|---|
| Lemonade | 20 | 30 | 35 |
| Classic Milk Tea | 30 | 40 | 50 |
| Okinawa Milk Tea | 32 | 42 | 52 |
| Wintermelon Milk Tea | 30 | 40 | 50 |
| Blue Lemonade | 25 | 35 | 40 |
| Iced Tea | 15 | 25 | 30 |

## 7. Customization notes

- **Colors / fonts:** all tokens are CSS variables at the top of `css/styles.css`;
  fonts are Poppins (headings) + Nunito Sans (body), both sans-serif.
- **Prices & items:** edit `js/data.js` `PT_SEED_MENU`, then re-run `seed.html` (or edit docs in the console).
- **Real photos:** replace the emoji tiles with images in an `assets/` folder and swap
  `.food-media` / `.drink-media` backgrounds for `<img>` tags; the layout stays the same.
- **Admin password:** change the `admin/main` document in Firestore (local mode: edit
  `PT_CONST.adminDefault` in `js/data.js`). For production, hash the password and add Firebase Auth.
- **Hosting:** upload the folder to any static host (Firebase Hosting: `firebase init hosting` →
  `firebase deploy`, Netlify, GitHub Pages). The Firebase SDK loads from jsDelivr CDN, so internet is required for Firestore.

## 8. Layout & responsiveness

- Desktop (≥960px): top navigation, 3-column menu grid, two-column cart/checkout, two-column admin.
- Mobile (≤640px): hamburger drawer menu, single-column cards, bottom-sheet style detail view,
  stacked admin panel; tap targets sized for thumbs.

## 9. Hosting — GitHub Pages + Firebase as database only

This build has no backend/framework: GitHub Pages serves the static HTML/CSS/JS, while
Firebase **Firestore** is the database (no Firebase Hosting or Storage required).
Step-by-step upload and git-push instructions are in **`DEPLOY-GITHUB.md`**.
After deploying, open `/seed.html` once (or Admin → Connection → Seed Firestore now).
