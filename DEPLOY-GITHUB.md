# Hosting on GitHub Pages + Firebase Firestore (database only)

This site is **pure static files** (HTML + CSS + vanilla JS) — perfect for GitHub Pages.
Firebase here is used **only as the database (Cloud Firestore)**; you do **not** need
Firebase Hosting, Firebase Storage, or a `firebase.json`.

```
GitHub Pages  →  serves index.html, css/, js/
Firestore     →  menu (stocks), orders, admin credentials
Browser       →  cart (localStorage, temporary)
```

---

## 1. Prepare Firebase first (database)

1. `console.firebase.google.com` → create project → **Build → Firestore Database → Create**
   (production mode, asia-southeast1).
2. Publish `firestore.rules` in **Firestore → Rules → Publish**.
3. The `firebaseConfig` for project `formywebstil` is already filled in `js/firebase.js`, so
   every visitor connects automatically (Admin → Connection remains an optional per-browser
   override).
4. Open the site → **Admin → Connection → Seed Firestore now**. It writes `menu/*` (11 items)
   and `admin/main`. This step only works after the database exists and the Rules are
   published; otherwise the button reports an offline warning and the shop keeps its local
   demo data so testing can continue.

> The web `apiKey` in the config is public by design; the Firestore Rules protect the data.

---

## 2. Deploy to GitHub Pages

### Method A — Upload in the browser (easiest, no command line)

1. Go to <https://github.com/new>
2. Repository name: `past-till` (any name works) → set **Public** → **Create repository**.
3. Click the **“uploading an existing file”** link.
4. Drag **all contents of this `past-till-site` folder** (so that `index.html` sits at the
   top level, not inside a subfolder) → **Commit changes**.
5. Repository **Settings → Pages**:
   - Source: **Deploy from a branch**
   - Branch: `main` · folder `/(root)` → **Save**.
6. Wait 1–2 minutes. Your shop runs at:
   `https://<your-username>.github.io/past-till/`
7. Open `/seed.html` once (`https://<your-username>.github.io/past-till/seed.html`) if you
   have not seeded yet, or use Admin → Connection → **Seed Firestore now**.

### Method B — Git push

```bash
cd past-till-site
git init
git add .
git commit -m "Past Till shop: static site + Firestore data layer"

# create an empty repo on github.com first, then:
git remote add origin https://github.com/<your-username>/past-till.git
git branch -M main
git push -u origin main
```
Then **Settings → Pages → Deploy from branch → main / (root) → Save**.

---

## 3. After it goes live

- Test: welcome name screen → add items → checkout → order appears in Admin → status changes
  to On the Way / Completed and the customer tracker updates live.
- The admin login page is reachable at `#/admin/login`; the **Admin ↗** link sits in the footer.
- Orders and stocks persist in Firestore across devices; the cart itself stays in the
  visitor's browser until checkout (expected for this simple build).

## 4. Optional hardening (later)

- Google Cloud Console → APIs & Services → Credentials → restrict the web API key to your
  GitHub Pages domain.
- Add Firebase Authentication for the admin, then switch `firestore.rules` to the
  commented production version (staff-only writes).
