/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/insights.js
   Kaam : Smart layer — dukaan ko khud samajhne wale features.
   Is file me:
     - Undo: galti ho jaye to pichhla kaam wapas
     - Udhaar aging: kitna purana baki, recovery list, WhatsApp reminder
     - Stock forecast: kaunsa product kab khatam hoga
     - Subah ke Kaam: aaj ke zaroori kaam ki list
     - CSV / JSON export aur pura data backup download
     - AI Munim Brief: din ki 4 sabse zaroori baatein
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — smart layer: undo, udhaar aging, stock forecast, morning tasks, CSV/JSON export */
/* ---- improvement pack: undo, udhaar aging, forecast, morning tasks, export ---- */
/* ---- Undo: pichhle kaam ki copy, galti par wapas ---- */
const undoStack = [];
const doneTasks = new Set();
const dataSnapshot = () =>
  JSON.parse(
    JSON.stringify({
      products: S.products,
      customers: S.customers,
      bills: S.bills,
      entries: S.entries,
      suppliers: S.suppliers,
      purchases: S.purchases,
      expenses: S.expenses,
      billNo: S.billNo,
    }),
  );
window.undoLast = function () {
  if (!undoStack.length) {
    toast("↩ Undo karne ko kuch nahi hai");
    addMsg(
      "bot",
      "↩ Undo karne ko kuch nahi hai bhai — abhi koi change nahi hua.",
    );
    return;
  }
  const last = undoStack.pop();
  Object.assign(S, last.state);
  render();
  toast("↩ Undo ho gaya");
  addMsg(
    "bot",
    '↩ Undo ho gaya bhai — "' +
      last.label +
      '" wala change wapas le liya. Data pehle jaisa hai.',
  );
};
window.toggleTask = function (id) {
  doneTasks.has(id) ? doneTasks.delete(id) : doneTasks.add(id);
  render();
};
/* ---- Udhaar aging: baki kitna purana hai ---- */
function unpaidLots(cid) {
  const lots = [];
  [...S.entries]
    .filter((e) => e.custId === cid)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .forEach((e) => {
      if (e.kind === "credit")
        lots.push({
          amount: e.amount,
          date: e.date,
          due:
            e.due ||
            new Date(
              new Date(e.date).getTime() + 7 * 864e5,
            ).toISOString(),
          note: e.note,
        });
      else {
        let pay = e.amount;
        while (pay > 0 && lots.length) {
          const take = Math.min(pay, lots[0].amount);
          lots[0].amount -= take;
          pay -= take;
          if (lots[0].amount <= 0) lots.shift();
        }
      }
    });
  return lots;
}
function udhaarInfo(cid) {
  const bal = balance(cid),
    lots = unpaidLots(cid);
  if (bal <= 0 || !lots.length)
    return { bal, age: 0, due: null, overdue: false, lots };
  const oldest = lots[0];
  const age = Math.max(
    0,
    Math.floor((Date.now() - new Date(oldest.date)) / 864e5),
  );
  return {
    bal,
    age,
    due: oldest.due,
    overdue: new Date(oldest.due) < new Date(new Date().toDateString()),
    lots,
  };
}
const overdueCustomers = () =>
  S.customers
    .map((c) => ({ c, info: udhaarInfo(c.id) }))
    .filter((x) => x.info.bal > 0 && x.info.overdue)
    .sort((a, b) => b.info.age - a.info.age);
function statementText(c) {
  const info = udhaarInfo(c.id);
  const hist = S.entries.filter((e) => e.custId === c.id).slice(-6);
  let x =
    "Namaste " +
    c.name +
    " ji 🙏\n" +
    S.settings.shop +
    " se aapka hisaab:\n--------------------------\n";
  hist.forEach((e) => {
    x +=
      (e.kind === "credit" ? "📒 Udhaar" : "💵 Payment") +
      " " +
      fmtDate(e.date) +
      " — " +
      (e.kind === "credit" ? "+" : "−") +
      rs(e.amount) +
      (e.note ? " (" + e.note + ")" : "") +
      "\n";
  });
  x +=
    "--------------------------\nKul baki: " +
    rs(info.bal) +
    (info.due ? "\nDue date: " + fmtDate(info.due) : "") +
    "\n";
  if (S.settings.upi)
    x +=
      "UPI se pay karo: upi://pay?pa=" +
      S.settings.upi +
      "&pn=" +
      encodeURIComponent(S.settings.shop) +
      "&am=" +
      info.bal +
      "&cu=INR\n";
  x += "Jab suvidha ho payment kar dijiyega. Dhanyavaad! 🙏";
  return translateText(x);
}
const waLink = (c, text) =>
  c.phone
    ? "https://wa.me/91" +
      c.phone.replace(/\D/g, "").slice(-10) +
      "?text=" +
      encodeURIComponent(text)
    : "https://wa.me/?text=" + encodeURIComponent(text);
/* ---- Stock forecast: product kab khatam hoga ---- */
function forecastRows() {
  const since = Date.now() - 7 * 864e5,
    sold = {};
  S.bills
    .filter((b) => new Date(b.date).getTime() >= since)
    .forEach((b) =>
      b.items.forEach(
        (l) => (sold[l.pid] = (sold[l.pid] || 0) + l.qty),
      ),
    );
  return S.products
    .map((p) => {
      const avg = (sold[p.id] || 0) / 7;
      return {
        p,
        avg,
        cover: avg > 0 ? p.stock / avg : Infinity,
        tomorrow: Math.ceil(avg),
        order14: Math.max(0, Math.ceil(avg * 14 - p.stock)),
      };
    })
    .filter((r) => r.avg > 0)
    .sort((a, b) => a.cover - b.cover);
}
function forecastCard(limit) {
  const rows = forecastRows().slice(0, limit || 8);
  return `<div class="card"><h3>🔮 Stock Forecast — kal kitna lagega</h3>
 <p style="color:var(--dim);font-size:13.5px;line-height:1.55;margin:8px 0 4px">Pichhle 7 din ki asli bikri se andaz. Jo item jaldi khatam hoga, wo sabse upar.</p>
 ${
   rows.length
     ? `<div class="tblwrap"><table class="forecasttbl"><tr><th>Product</th><th class="num">Roz bikri</th><th class="num">Stock</th><th class="num">Kitne din chalega</th><th class="num">Kal lagega</th><th class="num">2 hafte ke liye order</th></tr>
 ${rows.map((r) => `<tr><td>${esc(r.p.name)}</td><td class="num">${r.avg.toFixed(1)} ${r.p.unit}</td><td class="num">${r.p.stock} ${r.p.unit}</td><td class="num">${r.cover === Infinity ? "—" : Math.floor(r.cover) + " din"}${r.cover < 4 ? ' <span class="pill bad">Jaldi khatam</span>' : r.cover < 8 ? ' <span class="pill warn">Dhyan do</span>' : ""}</td><td class="num"><b>${r.tomorrow} ${r.p.unit}</b></td><td class="num">${r.order14 ? r.order14 + " " + r.p.unit : "Theek hai ✓"}</td></tr>`).join("")}</table></div>`
     : '<p style="color:var(--dim);line-height:1.6">Abhi bikri ka data kam hai — kuch bill bante hi forecast khud ban jayega.</p>'
 }
 </div>`;
}
/* ---- Subah ke Kaam: aaj ke zaroori kaam ---- */
function morningTasks() {
  const tasks = [];
  overdueCustomers()
    .slice(0, 3)
    .forEach(({ c, info }) =>
      tasks.push({
        id: "collect-" + c.id,
        ic: "📒",
        title: c.name + " se " + rs(info.bal) + " lena hai",
        sub:
          info.age +
          " din se atka hai · due date " +
          fmtDate(info.due) +
          " nikal gayi. WhatsApp pe pura hisaab bhej do, awkward bhi nahi hoga.",
        href: waLink(c, statementText(c)),
        act: "💬 Hisaab Bhejo",
      }),
    );
  S.products
    .filter(
      (p) =>
        p.expiry &&
        p.stock > 0 &&
        new Date(p.expiry) - Date.now() < 4 * 864e5,
    )
    .sort((a, b) => new Date(a.expiry) - new Date(b.expiry))
    .slice(0, 2)
    .forEach((p) =>
      tasks.push({
        id: "expiry-" + p.id,
        ic: "⏳",
        title: p.name + " expiry ke paas hai",
        sub:
          p.stock +
          " " +
          p.unit +
          " bacha hai, expiry " +
          fmtDate(p.expiry) +
          ". Aaj pehle ye becho ya chhota offer lagao.",
        onclick: "go('stock')",
        act: "Stock Dekho",
      }),
    );
  lowStock()
    .filter((p) => p.stock === 0)
    .slice(0, 2)
    .forEach((p) =>
      tasks.push({
        id: "out-" + p.id,
        ic: "🚨",
        title: p.name + " khatam ho gaya",
        sub: "Roz bikne wala item hai — supplier ko aaj hi order do.",
        onclick: "go('business')",
        act: "Order Karo",
      }),
    );
  S.purchases
    .filter((pu) => pu.status === "ordered")
    .slice(0, 2)
    .forEach((pu) =>
      tasks.push({
        id: "pur-" + pu.id,
        ic: "🚚",
        title: pu.supplier + " ka samaan aana hai",
        sub:
          pu.pname +
          " × " +
          pu.qty +
          " (" +
          rs(pu.total) +
          ") — aa gaya ho to Business tab me 'Samaan Aaya' dabao, stock khud badhega.",
        onclick: "go('business')",
        act: "Business Kholo",
      }),
    );
  lowStock()
    .filter((p) => p.stock > 0)
    .slice(0, 2)
    .forEach((p) =>
      tasks.push({
        id: "low-" + p.id,
        ic: "⚠️",
        title: p.name + " sirf " + p.stock + " " + p.unit + " bacha",
        sub: "Forecast ke hisaab se pehle mangwa lo, counter pe 'nahi hai' bolna na pade.",
        onclick: "go('business')",
        act: "Reorder Dekho",
      }),
    );
  const ts = saleOf(billsOn(new Date())),
    target = S.settings.target || 5000;
  if (ts < target)
    tasks.push({
      id: "target",
      ic: "🎯",
      title:
        "Aaj ka target " +
        rs(target) +
        " — " +
        rs(target - ts) +
        " aur chahiye",
      sub:
        "Abhi " +
        rs(ts) +
        " hua hai (" +
        Math.round((ts / target) * 100) +
        "%). Fast items counter pe rakho, shaam ki bheed pakdo.",
      onclick: "go('bill')",
      act: "Bill Banao",
    });
  return tasks;
}
function morningCard() {
  const tasks = morningTasks(),
    open = tasks.filter((x) => !doneTasks.has(x.id)).length;
  return `<div class="card" style="margin-top:13px;border-color:var(--accent)">
 <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h3 style="flex:1;min-width:180px">🌅 Subah ke Kaam — dukaan kholte hi ye list</h3>
 <span class="pill ${open ? "warn" : "ok"}">${open ? open + " kaam baki" : "Sab ho gaya ✓"}</span></div>
 ${
   tasks.length
     ? tasks
         .map(
           (
             x,
           ) => `<div class="taskrow ${doneTasks.has(x.id) ? "done" : ""}">
  <div class="ic">${x.ic}</div><div class="grow"><b>${esc(x.title)}</b><p>${esc(x.sub)}</p></div>
  <div class="taskacts">
   ${x.href ? `<a class="btn soft small" href="${x.href}" target="_blank" rel="noopener">${x.act}</a>` : `<button class="btn soft small" onclick="${x.onclick}">${x.act}</button>`}
   <button class="btn ghost small" onclick="toggleTask('${x.id}')">${doneTasks.has(x.id) ? "↩ Wapas" : "✓ Ho gaya"}</button>
  </div></div>`,
         )
         .join("")
     : '<p style="color:var(--dim);line-height:1.6;margin:10px 0 0">Sab set hai bhai ✓ — na udhaar atka, na stock kam, na expiry risk. Chai piyo aur bill banao.</p>'
 }
 </div>`;
}
/* ---- CSV / JSON export aur backup download ---- */
function downloadFile(name, content, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], { type: type || "text/csv" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const csvOf = (rows) =>
  rows
    .map((r) =>
      r
        .map((x) => '"' + String(x ?? "").replace(/"/g, '""') + '"')
        .join(","),
    )
    .join("\n");
window.exportBills = function () {
  downloadFile(
    "vyapaarai-bills.csv",
    csvOf([
      [
        "Bill",
        "Date",
        "Customer",
        "Mode",
        "Subtotal",
        "Discount",
        "GST",
        "Total",
      ],
      ...S.bills.map((b) => [
        b.no,
        fmtDate(b.date),
        b.customer,
        b.mode,
        b.subtotal,
        b.discount,
        b.gst,
        b.total,
      ]),
    ]),
  );
  toast("⬇ Bills CSV download ho gaya");
};
window.exportUdhaar = function () {
  downloadFile(
    "vyapaarai-udhaar.csv",
    csvOf([
      ["Customer", "Mobile", "Baki", "Kitne din se atka", "Due date"],
      ...S.customers.map((c) => {
        const i = udhaarInfo(c.id);
        return [
          c.name,
          c.phone,
          i.bal,
          i.age,
          i.due ? fmtDate(i.due) : "",
        ];
      }),
    ]),
  );
  toast("⬇ Udhaar CSV download ho gaya");
};
window.exportStock = function () {
  downloadFile(
    "vyapaarai-stock.csv",
    csvOf([
      [
        "Product",
        "Category",
        "Brand",
        "Sell",
        "Cost",
        "Stock",
        "Unit",
        "GST%",
        "HSN",
        "Barcode",
        "Expiry",
      ],
      ...S.products.map((p) => [
        p.name,
        p.cat,
        p.brand,
        p.sell,
        p.cost,
        p.stock,
        p.unit,
        p.gst,
        p.hsn,
        p.barcode,
        p.expiry,
      ]),
    ]),
  );
  toast("⬇ Stock CSV download ho gaya");
};
window.exportGST = function () {
  const rows = {};
  S.bills.forEach((b) => {
    if (!b.gst) return;
    b.items.forEach((l) => {
      const p = S.products.find((x) => x.id === l.pid);
      const r = p ? p.gst : 0;
      const o = (rows[r] = rows[r] || { sale: 0, gst: 0 });
      o.sale += l.amount;
      o.gst += Math.round((l.amount * r) / 100);
    });
  });
  downloadFile(
    "vyapaarai-gst-report.csv",
    csvOf([
      ["GST Rate %", "Sale", "CGST", "SGST", "Kul GST"],
      ...Object.entries(rows).map(([r, o]) => [
        r,
        o.sale,
        Math.round(o.gst / 2),
        Math.round(o.gst / 2),
        o.gst,
      ]),
    ]),
  );
  toast("⬇ GST report CSV download ho gaya — CA ko bhej do");
};
window.exportExpenses = function () {
  downloadFile(
    "vyapaarai-kharcha.csv",
    csvOf([
      ["Date", "Kharcha", "Category", "Amount"],
      ...S.expenses.map((e) => [
        fmtDate(e.date),
        e.title,
        e.cat,
        e.amount,
      ]),
    ]),
  );
  toast("⬇ Kharcha CSV download ho gaya");
};
window.exportBackup = function () {
  downloadFile(
    "vyapaarai-backup.json",
    JSON.stringify(
      {
        shop: S.settings,
        exportedAt: new Date().toISOString(),
        products: S.products.map(({ img, ...p }) => p),
        customers: S.customers,
        bills: S.bills,
        entries: S.entries,
        suppliers: S.suppliers,
        purchases: S.purchases,
        expenses: S.expenses,
      },
      null,
      2,
    ),
    "application/json",
  );
  toast("⬇ Pura backup download ho gaya");
};
function exportCard() {
  return `<div class="card"><h3>⬇ Report / Export — CA ko dene layak</h3>
 <p style="color:var(--dim);font-size:13.5px;line-height:1.55;margin:8px 0 0">Ek tap me CSV download — Excel me khulega, accountant ko seedha bhej sakte ho.</p>
 <div class="exportgrid">
  <button class="btn soft small" onclick="exportBills()">🧾 Bills CSV</button>
  <button class="btn soft small" onclick="exportUdhaar()">📒 Udhaar CSV</button>
  <button class="btn soft small" onclick="exportStock()">▦ Stock CSV</button>
  <button class="btn soft small" onclick="exportGST()">🧾 GST Report CSV</button>
  <button class="btn soft small" onclick="exportExpenses()">💸 Kharcha CSV</button>
  <button class="btn small" onclick="exportBackup()">🗂 Pura Backup</button>
 </div></div>`;
}

/* ---- AI Munim Brief: the day in four tappable signals ---- */
function aiBriefCard() {
  const rows = forecastRows(),
    risk = rows.find((r) => r.cover < 8);
  const ov = overdueCustomers(),
    ovAmt = ov.reduce((s, x) => s + x.info.bal, 0);
  const exp = S.products
    .filter(
      (p) =>
        p.expiry &&
        p.stock > 0 &&
        new Date(p.expiry) - Date.now() < 7 * 864e5,
    )
    .sort((a, b) => new Date(a.expiry) - new Date(b.expiry))[0];
  const today = billsOn(new Date()),
    ts = saleOf(today),
    target = S.settings.target || 5000;
  const cards = [];
  if (risk)
    cards.push({
      ic: "🔮",
      tab: "business",
      title: "Kal ka stock risk",
      sub:
        risk.p.name +
        " sirf " +
        risk.p.stock +
        " " +
        risk.p.unit +
        " bacha — kal " +
        risk.tomorrow +
        " " +
        risk.p.unit +
        " lagega",
    });
  if (ov.length)
    cards.push({
      ic: "📒",
      tab: "udhaar",
      title: "Udhaar recovery",
      sub:
        rs(ovAmt) +
        " overdue hai — sabse purana " +
        ov[0].c.name +
        " (" +
        ov[0].info.age +
        " din)",
    });
  if (exp)
    cards.push({
      ic: "⏳",
      tab: "stock",
      title: "Expiry risk",
      sub:
        exp.name +
        " — expiry " +
        fmtDate(exp.expiry) +
        ", " +
        exp.stock +
        " " +
        exp.unit +
        " bacha hai",
    });
  cards.push({
    ic: "🎯",
    tab: "ai",
    title: "Aaj ka target aur munafa",
    sub:
      rs(ts) +
      " sale · " +
      rs(profitOf(today)) +
      " munafa · target ka " +
      Math.round((ts / target) * 100) +
      "%",
  });
  if (cards.length < 2)
    cards.push({
      ic: "✦",
      tab: "ai",
      title: "Sab badhiya hai",
      sub: "Stock, udhaar aur expiry — koi bada risk nahi",
    });
  return `<div class="card brief" style="margin-top:13px">
 <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
  <h3 style="flex:1;min-width:200px">✦ AI Munim Brief — aaj kya karna hai</h3>
  <span class="pill">Tap karo, sahi tab khul jayega</span></div>
 <div class="briefgrid">${cards
   .map(
     (c) => `<button class="briefcard" onclick="go('${c.tab}')">
  <span class="ic">${c.ic}</span><span class="grow"><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></span><span class="arr">→</span>
 </button>`,
   )
   .join("")}</div></div>`;
}
