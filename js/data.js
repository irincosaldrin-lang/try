/* ============================================================
   data.js — Past Till seed data & constants
   Used both as the offline/local-mode fallback and as the seed
   source that can be pushed into Firestore (see firebase.js seedMenu).
   ============================================================ */

const PT_CONST = {
  shopName: "Past Till",
  address: "Eagle Street, Sitio Veterans, Barangay Bagong Silangan, Quezon City 1119",
  areas: ["Bagong Silangan", "Batasan", "Litex"],
  barangays: ["Bagong Silangan", "Batasan", "Litex area"],
  // Demo admin login (no email). Change in Firestore > admin/main after setup.
  adminDefault: { name: "admin", password: "pasttil123" },
  statuses: [
    { key: "preparing", label: "Preparing", icon: "🍲" },
    { key: "onway", label: "On the Way", icon: "🛵" },
    { key: "completed", label: "Completed", icon: "✅" },
  ],
};

/* Menu seed.
   Foods: base price, spicy toggle, optional fried egg (+₱10).
   Drinks: sizes array with prices; no spicy / no egg.
   tile: emoji key used to pick a CSS gradient tile. */
const PT_SEED_MENU = [
  {
    id: "1-A", code: "1-A", name: "Chicken Pastil", cat: "food",
    desc: "Sweet Chicken Pastil with rice", price: 30,
    spicy: true, egg: true, eggPrice: 10, emoji: "🍗", tile: "f1", stock: 14,
  },
  {
    id: "1-B", code: "1-B", name: "Pork Pastil", cat: "food",
    desc: "Sweet Pork Pastil with rice", price: 40,
    spicy: true, egg: true, eggPrice: 10, emoji: "🥓", tile: "f2", stock: 9,
  },
  {
    id: "1-C", code: "1-C", name: "Beef Pastil", cat: "food",
    desc: "Sweet Beef Pastil with rice", price: 50,
    spicy: true, egg: true, eggPrice: 10, emoji: "🥩", tile: "f3", stock: 4,
  },
  {
    id: "1-D", code: "1-D", name: "Bangus Pastil", cat: "food",
    desc: "Sweet Boneless Bangus Pastil with rice", price: 30,
    spicy: true, egg: true, eggPrice: 10, emoji: "🐟", tile: "f4", stock: 2,
  },
  {
    id: "2-A", code: "2-A", name: "Pastil Overload", cat: "food",
    desc: "Four pastil flavors, 3 rice servings, 3 lumpiang shanghai, 2 pork barbecue, 2 fried eggs",
    price: 160, spicy: true, egg: false, emoji: "🍱", tile: "f5", stock: 7,
  },
  {
    id: "d1", code: "D-1", name: "Lemonade", cat: "drink",
    desc: "Fresh, tangy lemonade served chilled.", emoji: "🍋", tile: "d1", stock: 24,
    sizes: [
      { label: "Small 12oz", price: 20 },
      { label: "Medium 16oz", price: 30 },
      { label: "Large 22oz", price: 35 },
    ],
  },
  {
    id: "d2", code: "D-2", name: "Classic Milk Tea", cat: "drink",
    desc: "Creamy classic milk tea with a smooth finish.", emoji: "🧋", tile: "d2", stock: 20,
    sizes: [
      { label: "Small 12oz", price: 30 },
      { label: "Medium 16oz", price: 40 },
      { label: "Large 22oz", price: 50 },
    ],
  },
  {
    id: "d3", code: "D-3", name: "Okinawa Milk Tea", cat: "drink",
    desc: "Roasted brown-sugar Okinawa milk tea.", emoji: "🍵", tile: "d3", stock: 20,
    sizes: [
      { label: "Small 12oz", price: 32 },
      { label: "Medium 16oz", price: 42 },
      { label: "Large 22oz", price: 52 },
    ],
  },
  {
    id: "d4", code: "D-4", name: "Wintermelon Milk Tea", cat: "drink",
    desc: "Sweet, light wintermelon milk tea.", emoji: "🥤", tile: "d4", stock: 20,
    sizes: [
      { label: "Small 12oz", price: 30 },
      { label: "Medium 16oz", price: 40 },
      { label: "Large 22oz", price: 50 },
    ],
  },
  {
    id: "d5", code: "D-5", name: "Blue Lemonade", cat: "drink",
    desc: "Refreshing blue citrus lemonade.", emoji: "🫐", tile: "d5", stock: 20,
    sizes: [
      { label: "Small 12oz", price: 25 },
      { label: "Medium 16oz", price: 35 },
      { label: "Large 22oz", price: 40 },
    ],
  },
  {
    id: "d6", code: "D-6", name: "Iced Tea", cat: "drink",
    desc: "Classic iced tea, perfectly chilled and sweet.", emoji: "🧃", tile: "d6", stock: 30,
    sizes: [
      { label: "Small 12oz", price: 15 },
      { label: "Medium 16oz", price: 25 },
      { label: "Large 22oz", price: 30 },
    ],
  },
];
