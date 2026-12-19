/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/data.js
   Kaam : Dukaan ka data aur us par chalne wala core logic.
   Is file me:
     - seedDemo(): demo dukaan ka data (products, bills, udhaar...)
     - Derived totals: balance, kul udhaar, sale, munafa, low stock
     - Product ke nicknames (ALIAS) — chaaro languages me pehchan
     - createBill(): bill banana, stock ghatana, GST/discount lagana
     - receiptText(): WhatsApp par bhejne layak receipt ka text
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — shop data: demo seed, derived totals, bill creation, receipt text */
/* ---- Dukaan ka poora data isi ek object (S) me rehta hai ---- */
let S;
/* ---- Demo dukaan ka data: products, customers, bills, udhaar ---- */
function seedDemo() {
  const P = (
    name,
    cat,
    sell,
    cost,
    stock,
    unit,
    low,
    gst,
    hsn,
    brand,
    barcode,
    exp,
  ) => ({
    id: nid(),
    name,
    cat,
    sell,
    cost,
    stock,
    unit,
    low,
    gst: gst || 0,
    hsn: hsn || "",
    brand: brand || "",
    barcode: barcode || "",
    expiry: exp ? daysAgo(-exp).toISOString().slice(0, 10) : "",
    img: "",
  });
  const products = [
    P(
      "Aashirvaad Atta 10kg",
      "Atta & Rice",
      420,
      365,
      14,
      "bag",
      5,
      5,
      "1101",
      "Aashirvaad",
      "8901725120011",
    ),
    P(
      "Tata Salt 1kg",
      "Grocery",
      28,
      22,
      40,
      "pkt",
      10,
      0,
      "2501",
      "Tata",
      "8904043901015",
    ),
    P(
      "Amul Taaza Milk 500ml",
      "Dairy",
      27,
      24,
      18,
      "pkt",
      12,
      0,
      "0401",
      "Amul",
      "8901262150012",
      2,
    ),
    P(
      "Parle-G Gold 800g",
      "Snacks",
      60,
      48,
      25,
      "pkt",
      8,
      18,
      "1905",
      "Parle",
      "8901719101018",
      45,
    ),
    P(
      "Maggi Noodles 12-Pack",
      "Snacks",
      168,
      140,
      24,
      "pack",
      6,
      18,
      "1902",
      "Maggi",
      "8901058001013",
      120,
    ),
    P(
      "Fortune Oil 1L",
      "Grocery",
      145,
      128,
      18,
      "btl",
      6,
      5,
      "1512",
      "Fortune",
      "8906007281017",
      90,
    ),
    P(
      "Basmati Rice 5kg",
      "Atta & Rice",
      340,
      295,
      9,
      "bag",
      4,
      5,
      "1006",
      "India Gate",
      "8901719102015",
    ),
    P(
      "Surf Excel 1kg",
      "Household",
      118,
      98,
      11,
      "pkt",
      5,
      18,
      "3402",
      "Surf Excel",
      "8901030865016",
    ),
    P(
      "Colgate MaxFresh 150g",
      "Personal Care",
      95,
      76,
      4,
      "pcs",
      6,
      18,
      "3306",
      "Colgate",
      "8901314015017",
    ),
    P(
      "Coca-Cola 750ml",
      "Beverages",
      40,
      32,
      30,
      "btl",
      10,
      28,
      "2202",
      "Coca-Cola",
      "8901764015018",
    ),
    P(
      "Haldiram Bhujia 400g",
      "Snacks",
      55,
      42,
      3,
      "pkt",
      8,
      12,
      "2106",
      "Haldiram",
      "8904063201019",
      20,
    ),
    P(
      "Dove Soap 100g",
      "Personal Care",
      42,
      34,
      22,
      "pcs",
      8,
      18,
      "3401",
      "Dove",
      "8901030865020",
    ),
  ];
  const customers = [
    { id: nid(), name: "Ramesh Patel", phone: "9876543210" },
    { id: nid(), name: "Sunita Ben", phone: "9825011223" },
    { id: nid(), name: "Mohammed Farhan", phone: "9898033445" },
    { id: nid(), name: "Kiran Desai", phone: "9909044556" },
  ];
  const by = (n) => products.find((p) => p.name === n);
  const bills = [],
    entries = [];
  const specs = [
    [
      5,
      [
        ["Aashirvaad Atta 10kg", 1],
        ["Tata Salt 1kg", 2],
      ],
      "upi",
      null,
    ],
    [
      4,
      [
        ["Amul Taaza Milk 500ml", 4],
        ["Parle-G Gold 800g", 1],
      ],
      "cash",
      null,
    ],
    [
      3,
      [
        ["Fortune Oil 1L", 2],
        ["Basmati Rice 5kg", 1],
      ],
      "udhaar",
      0,
    ],
    [
      2,
      [
        ["Maggi Noodles 12-Pack", 2],
        ["Coca-Cola 750ml", 3],
      ],
      "upi",
      null,
    ],
    [
      1,
      [
        ["Aashirvaad Atta 10kg", 2],
        ["Surf Excel 1kg", 1],
        ["Tata Salt 1kg", 1],
      ],
      "cash",
      null,
    ],
    [
      0,
      [
        ["Amul Taaza Milk 500ml", 6],
        ["Parle-G Gold 800g", 2],
        ["Coca-Cola 750ml", 2],
      ],
      "upi",
      null,
    ],
    [
      0,
      [
        ["Basmati Rice 5kg", 1],
        ["Fortune Oil 1L", 1],
      ],
      "udhaar",
      1,
    ],
  ];
  specs.forEach(([d, items, mode, ci], i) => {
    const lines = items.map(([n, q]) => {
      const p = by(n);
      return {
        pid: p.id,
        name: n,
        qty: q,
        price: p.sell,
        cost: p.cost,
        amount: p.sell * q,
      };
    });
    const total = lines.reduce((s, l) => s + l.amount, 0);
    const cust = ci === null ? null : customers[ci];
    bills.push({
      id: nid(),
      no: 1001 + i,
      date: daysAgo(d).toISOString(),
      customer: cust ? cust.name : "Walk-in Customer",
      custId: cust ? cust.id : null,
      items: lines,
      subtotal: total,
      gst: 0,
      discount: 0,
      total,
      mode,
    });
    if (mode === "udhaar" && cust)
      entries.push({
        id: nid(),
        custId: cust.id,
        kind: "credit",
        amount: total,
        note: "Bill (demo)",
        date: daysAgo(d).toISOString(),
        due: new Date(daysAgo(d).getTime() + 7 * 864e5).toISOString(),
      });
  });
  entries.push({
    id: nid(),
    custId: customers[2].id,
    kind: "credit",
    amount: 1250,
    note: "Mahine ka samaan",
    date: daysAgo(12).toISOString(),
    due: daysAgo(5).toISOString(),
  });
  entries.push({
    id: nid(),
    custId: customers[3].id,
    kind: "credit",
    amount: 640,
    note: "Ghar ka samaan",
    date: daysAgo(18).toISOString(),
    due: daysAgo(11).toISOString(),
  });
  entries.push({
    id: nid(),
    custId: customers[0].id,
    kind: "payment",
    amount: 200,
    note: "Cash diya",
    date: daysAgo(1).toISOString(),
  });
  S = {
    products,
    customers,
    bills,
    entries,
    suppliers: [
      { id: nid(), name: "Sharma Traders", phone: "9825112233" },
      { id: nid(), name: "Patel Wholesale", phone: "9909988776" },
    ],
    purchases: [
      {
        id: nid(),
        supplier: "Sharma Traders",
        pid: by("Maggi Noodles 12-Pack").id,
        pname: "Maggi Noodles 12-Pack",
        qty: 20,
        cost: 140,
        total: 2800,
        status: "ordered",
        date: daysAgo(1).toISOString(),
      },
      {
        id: nid(),
        supplier: "Patel Wholesale",
        pid: by("Haldiram Bhujia 400g").id,
        pname: "Haldiram Bhujia 400g",
        qty: 24,
        cost: 42,
        total: 1008,
        status: "ordered",
        date: daysAgo(1).toISOString(),
      },
    ],
    expenses: [
      {
        id: nid(),
        title: "Bijli bill",
        cat: "Bijli",
        amount: 850,
        date: new Date().toISOString(),
      },
      {
        id: nid(),
        title: "Transport — samaan laana",
        cat: "Transport",
        amount: 300,
        date: daysAgo(1).toISOString(),
      },
    ],
    settings: {
      shop: "Sharma Kirana Store",
      owner: "Heet Shah",
      phone: "",
      address: "Bhavnagar, Gujarat",
      gstin: "",
      upi: "",
      target: 5000,
    },
    lang: "hinglish",
    tab: "home",
    billNo: 1008,
  };
}
/* ---- Khali dukaan (data clear karne par) ---- */
function emptyShop() {
  const keep = S ? S.settings : null,
    lang = S ? S.lang : "hinglish";
  S = {
    products: [],
    customers: [],
    bills: [],
    entries: [],
    suppliers: [],
    purchases: [],
    expenses: [],
    settings: keep || {
      shop: "Meri Dukaan",
      owner: "",
      phone: "",
      address: "",
      gstin: "",
      upi: "",
      target: 5000,
    },
    lang,
    tab: "home",
    billNo: 1001,
  };
}
seedDemo();
const t = () => I18N[S.lang];
/* derived */
/* ---- Derived totals: data se hisaab nikaalna ---- */
const balance = (cid) =>
  S.entries
    .filter((e) => e.custId === cid)
    .reduce(
      (s, e) => s + (e.kind === "credit" ? e.amount : -e.amount),
      0,
    );
const totalUdhaar = () =>
  S.customers.reduce((s, c) => s + Math.max(0, balance(c.id)), 0);
const billsOn = (d) =>
  S.bills.filter(
    (b) => new Date(b.date).toDateString() === d.toDateString(),
  );
const saleOf = (bs) => bs.reduce((s, b) => s + b.total, 0);
const profitOf = (bs) =>
  bs.reduce(
    (s, b) =>
      s +
      b.items.reduce(
        (x, l) => x + (l.price - (l.cost || 0)) * l.qty,
        0,
      ) -
      (b.discount || 0),
    0,
  );
const lowStock = () => S.products.filter((p) => p.stock <= p.low);
const stockValue = () =>
  S.products.reduce((s, p) => s + p.stock * p.sell, 0);
const findCust = (name) => {
  if (!name) return null;
  const n = name.toLowerCase().trim();
  return (
    S.customers.find((c) => c.name.toLowerCase() === n) ||
    S.customers.find((c) =>
      c.name.toLowerCase().startsWith(n.split(" ")[0]),
    ) ||
    null
  );
};
function ensureCust(name) {
  let c = findCust(name);
  if (!c) {
    c = {
      id: nid(),
      name: name.replace(/\b\w/g, (m) => m.toUpperCase()),
      phone: "",
    };
    S.customers.push(c);
    return { c, created: true };
  }
  return { c, created: false };
}
/* Product nicknames in Hinglish, English, Hindi and Gujarati script —
   so the assistant understands "मैगी", "મેગી", "doodh" and "milk" alike. */
const ALIAS = {
  maggi: "maggi",
  atta: "atta",
  aata: "atta",
  namak: "salt",
  salt: "salt",
  doodh: "milk",
  milk: "milk",
  parle: "parle",
  biscuit: "parle",
  tel: "oil",
  oil: "oil",
  chawal: "rice",
  rice: "rice",
  surf: "surf",
  detergent: "surf",
  colgate: "colgate",
  coca: "coca",
  cola: "coca",
  cold: "coca",
  bhujia: "bhujia",
  namkeen: "bhujia",
  dove: "dove",
  sabun: "dove",
  soap: "dove",
  flour: "atta",
  wheat: "atta",
  मैगी: "maggi",
  आटा: "atta",
  नमक: "salt",
  दूध: "milk",
  पारले: "parle",
  बिस्कुट: "parle",
  तेल: "oil",
  चावल: "rice",
  सर्फ: "surf",
  कोलगेट: "colgate",
  कोला: "coca",
  भुजिया: "bhujia",
  नमकीन: "bhujia",
  साबुन: "dove",
  મેગી: "maggi",
  લોટ: "atta",
  આટો: "atta",
  મીઠું: "salt",
  દૂધ: "milk",
  પારલે: "parle",
  બિસ્કિટ: "parle",
  તેલ: "oil",
  ચોખા: "rice",
  સર્ફ: "surf",
  કોલગેટ: "colgate",
  કોલા: "coca",
  ભુજિયા: "bhujia",
  નમકીન: "bhujia",
  સાબુ: "dove",
};
function aliasHit(s, k) {
  return /^[\x00-\x7F]+$/.test(k)
    ? new RegExp("\\b" + k + "\\b").test(s)
    : s.includes(k);
}
function findProduct(q) {
  if (!q) return null;
  const s = q.toLowerCase();
  for (const k in ALIAS) {
    if (aliasHit(s, k)) {
      const p = S.products.find((p) =>
        p.name.toLowerCase().includes(ALIAS[k]),
      );
      if (p) return p;
    }
  }
  return (
    S.products.find((p) =>
      p.name
        .toLowerCase()
        .split(/[\s-]+/)
        .some(
          (w) =>
            w.length > 3 &&
            new RegExp(
              "\\b" + w.replace(/[^a-z0-9]/g, "") + "\\b",
            ).test(s),
        ),
    ) || null
  );
}
/* ---- Bill banana: stock ghatta hai, udhaar/cash/UPI record hota hai ---- */
function createBill(lines, mode, customerName, discountPct, applyGst) {
  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  const discount = Math.round((subtotal * (discountPct || 0)) / 100);
  const gst = applyGst
    ? Math.round(
        lines.reduce((s, l) => {
          const p = S.products.find((x) => x.id === l.pid);
          return s + l.amount * ((p ? p.gst : 0) / 100);
        }, 0),
      )
    : 0;
  const total = subtotal - discount + gst;
  let cust = null,
    created = false;
  if (mode === "udhaar" || customerName) {
    const r = ensureCust(customerName || "Walk-in Customer");
    cust = r.c;
    created = r.created;
  }
  lines.forEach((l) => {
    const p = S.products.find((x) => x.id === l.pid);
    if (p) p.stock = Math.max(0, p.stock - l.qty);
  });
  const bill = {
    id: nid(),
    no: S.billNo++,
    date: new Date().toISOString(),
    customer: cust ? cust.name : "Walk-in Customer",
    custId: cust ? cust.id : null,
    items: lines,
    subtotal,
    gst,
    discount,
    total,
    mode,
  };
  S.bills.push(bill);
  if (mode === "udhaar" && cust)
    S.entries.push({
      id: nid(),
      custId: cust.id,
      kind: "credit",
      amount: total,
      note: "Bill #" + bill.no,
      date: new Date().toISOString(),
      due: new Date(Date.now() + 7 * 864e5).toISOString(),
    });
  return { bill, created };
}
/* ---- Receipt ka text (WhatsApp par bhejne ke liye) ---- */
function receiptText(b) {
  let x = `🧾 ${S.settings.shop}\nBill #${b.no} · ${fmtDate(b.date)}\nCustomer: ${b.customer}\n--------------------------\n`;
  b.items.forEach(
    (l) => (x += `${l.name} × ${l.qty} = ${rs(l.amount)}\n`),
  );
  x += `--------------------------\nSubtotal: ${rs(b.subtotal)}\n`;
  if (b.discount) x += `Discount: -${rs(b.discount)}\n`;
  if (b.gst) x += `GST: +${rs(b.gst)}\n`;
  x += `TOTAL: ${rs(b.total)} (${b.mode.toUpperCase()})\nDhanyavaad! 🙏`;
  return translateText(x);
}
let toastTimer;
/* ---- Neeche chhota sa message dikhana (toast) ---- */
function toast(m) {
  const el = $("#toast");
  el.textContent = translateText(m);
  el.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.style.display = "none"), 3200);
}
