/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/views/business.js
   Kaam : Business screen — din ka hisaab, GST aur kharche.
   Is file me:
     - viewBusiness(): day closing, GST report, munafa
     - Supplier purchase aur kharcha (expense) entry
     - bindBusiness(): saare forms aur buttons ke events
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — Business view: day closing, GST, supplier purchase, expenses */
/* ---- Business ---- */
/* ---- Business screen: day closing, GST, kharcha, purchase ---- */
function viewBusiness() {
  const today = billsOn(new Date());
  const cash = today
    .filter((b) => b.mode === "cash")
    .reduce((s, b) => s + b.total, 0);
  const upi = today
    .filter((b) => b.mode === "upi")
    .reduce((s, b) => s + b.total, 0);
  const udh = today
    .filter((b) => b.mode === "udhaar")
    .reduce((s, b) => s + b.total, 0);
  const expToday = S.expenses
    .filter((e) => new Date(e.date).toDateString() === todayStr())
    .reduce((s, e) => s + e.amount, 0);
  const gstRows = {};
  S.bills.forEach((b) => {
    if (!b.gst) return;
    b.items.forEach((l) => {
      const p = S.products.find((x) => x.id === l.pid);
      const r = p ? p.gst : 0;
      const o = (gstRows[r] = gstRows[r] || { sale: 0, gst: 0 });
      o.sale += l.amount;
      o.gst += Math.round((l.amount * r) / 100);
    });
  });
  const expiry = S.products
    .filter(
      (p) =>
        p.expiry &&
        p.stock > 0 &&
        new Date(p.expiry) - Date.now() < 30 * 864e5,
    )
    .sort((a, b) => new Date(a.expiry) - new Date(b.expiry));
  return `<div class="fade">
 <div class="sec" style="margin-top:2px"><h2>💼 Business — din ka pura hisaab</h2>
 <p>Day closing, GST report, supplier purchase, kharcha aur expiry — accountant ko dene layak sab kuch ek jagah.</p></div>
 <div class="grid cols2">
  <div class="card"><h3>🌙 Day Closing — Aaj</h3>
   <div class="totrow" style="margin-top:10px"><span>💵 Cash sale</span><b>${rs(cash)}</b></div>
   <div class="totrow"><span>📱 UPI sale</span><b>${rs(upi)}</b></div>
   <div class="totrow"><span>📒 Udhaar sale</span><b>${rs(udh)}</b></div>
   <div class="totrow"><span>🧾 Aaj ka kharcha</span><b>−${rs(expToday)}</b></div>
   <div class="totrow grand"><span>Galle me cash hona chahiye</span><span>${rs(cash - expToday)}</span></div>
   <p style="color:var(--dim);font-size:13.5px;line-height:1.55">Din band karne se pehle galla gin lo — upar wale number se milna chahiye.</p></div>
  <div class="card"><h3>🧾 GST Report (rate-wise)</h3>
   ${
     Object.keys(gstRows).length
       ? `<div class="tblwrap"><table><tr><th>Rate</th><th class="num">Sale</th><th class="num">CGST</th><th class="num">SGST</th><th class="num">Kul GST</th></tr>
   ${Object.entries(gstRows)
     .map(
       ([r, o]) =>
         `<tr><td>${r}%</td><td class="num">${rs(o.sale)}</td><td class="num">${rs(o.gst / 2)}</td><td class="num">${rs(o.gst / 2)}</td><td class="num"><b>${rs(o.gst)}</b></td></tr>`,
     )
     .join("")}</table></div>`
       : '<p style="color:var(--dim);line-height:1.6">Abhi GST wala bill nahi bana. Billing me "GST lagao — Haan" karke bill banao, report yahan khud ban jayegi.</p>'
   }
   <button class="btn soft small" id="csvBtn" style="margin-top:12px">⬇ Bills CSV Download Karo</button></div>
 </div>
 <div style="margin-top:13px">${exportCard()}</div>
 <div style="margin-top:13px">${forecastCard(8)}</div>
 <div class="grid cols2" style="margin-top:13px">
  <form class="card" id="purForm"><h3 style="margin-bottom:12px">🚚 Supplier se Stock Mangwao</h3>
   <div class="formgrid">
    <div class="mfull"><label>Supplier</label><input name="supplier" list="supList" placeholder="e.g. Sharma Traders" required>
     <datalist id="supList">${S.suppliers.map((s) => `<option value="${esc(s.name)}">`).join("")}</datalist></div>
    <div class="mfull"><label>Product</label><select name="pid">${S.products.map((p) => `<option value="${p.id}">${esc(p.name)} (stock ${p.stock})</option>`).join("")}</select></div>
    <div><label>Quantity</label><input name="qty" type="number" min="1" value="20" required></div>
    <div><label>Cost / unit ₹</label><input name="cost" type="number" min="0" placeholder="140"></div>
   </div><button class="btn" style="margin-top:13px">Purchase Order Banao</button>
   ${
     S.purchases.length
       ? `<div style="margin-top:14px">${[...S.purchases]
           .reverse()
           .map(
             (
               pu,
             ) => `<div class="totrow"><span>🚚 <b>${esc(pu.pname)}</b> × ${pu.qty}<br><small style="color:var(--dim)">${esc(pu.supplier)} · ${rs(pu.total)} · ${fmtDate(pu.date)}</small></span>
    ${pu.status === "ordered" ? `<button type="button" class="btn soft small" data-recv="${pu.id}">✓ Samaan Aaya</button>` : '<span class="pill ok">Mil gaya ✓</span>'}</div>`,
           )
           .join("")}</div>`
       : ""
   }
  </form>
  <form class="card" id="expForm"><h3 style="margin-bottom:12px">🧾 Kharcha Likho</h3>
   <div class="formgrid">
    <div class="mfull"><label>Kharcha kya hai?</label><input name="title" placeholder="e.g. Bijli bill" required></div>
    <div><label>Category</label><select name="cat">${["Bijli", "Rent", "Transport", "Staff", "General"].map((c) => `<option>${c}</option>`).join("")}</select></div>
    <div><label>Amount ₹</label><input name="amount" type="number" min="1" required placeholder="500"></div>
   </div><button class="btn" style="margin-top:13px">Kharcha Add Karo</button>
   ${
     S.expenses.length
       ? `<div style="margin-top:14px">${[...S.expenses]
           .reverse()
           .slice(0, 6)
           .map(
             (e) =>
               `<div class="totrow"><span>${esc(e.title)} <small style="color:var(--dim)">· ${esc(e.cat)} · ${fmtDate(e.date)}</small></span><b>−${rs(e.amount)}</b></div>`,
           )
           .join("")}</div>`
       : ""
   }
  </form>
 </div>
 <div class="grid cols2" style="margin-top:13px">
  <div class="card"><h3>⏳ Expiry Alert</h3>
   ${
     expiry.length
       ? expiry
           .map((p) => {
             const days = Math.ceil(
               (new Date(p.expiry) - Date.now()) / 864e5,
             );
             return `<div class="totrow"><span>${esc(p.name)}<br><small style="color:var(--dim)">stock ${p.stock} ${p.unit} · expiry ${fmtDate(p.expiry)}</small></span><span class="pill ${days <= 3 ? "bad" : "warn"}">${days} din bache</span></div>`;
           })
           .join("")
       : '<p style="color:var(--dim)">Koi expiry risk nahi hai ✓</p>'
   }</div>
  <div class="card"><h3>🛒 Reorder List — kya mangwana hai</h3>
   ${
     lowStock().length
       ? lowStock()
           .map(
             (p) =>
               `<div class="totrow"><span>${esc(p.name)}<br><small style="color:var(--dim)">stock sirf ${p.stock} ${p.unit}</small></span><b>${Math.max(10, p.low * 3 - p.stock)} ${p.unit} mangwao</b></div>`,
           )
           .join("")
       : '<p style="color:var(--dim)">Sab stock theek hai ✓</p>'
   }
   <button class="btn soft small" style="margin-top:11px" onclick="openChat('Kya mangwana hai')">✦ Assistant se poochho</button></div>
 </div></div>`;
}
/* ---- Business screen ke events ---- */
function bindBusiness() {
  $("#purForm").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const p = S.products.find((x) => x.id == fd.get("pid"));
    const qty = +fd.get("qty"),
      cost = +fd.get("cost") || p.cost;
    if (
      !S.suppliers.find(
        (s) =>
          s.name.toLowerCase() ===
          fd.get("supplier").trim().toLowerCase(),
      )
    )
      S.suppliers.push({
        id: nid(),
        name: fd.get("supplier").trim(),
        phone: "",
      });
    S.purchases.push({
      id: nid(),
      supplier: fd.get("supplier").trim(),
      pid: p.id,
      pname: p.name,
      qty,
      cost,
      total: qty * cost,
      status: "ordered",
      date: new Date().toISOString(),
    });
    toast(
      "🚚 Purchase order ban gaya — samaan aane pe 'Samaan Aaya' dabao",
    );
    render();
  };
  $$("[data-recv]").forEach(
    (b) =>
      (b.onclick = () => {
        const pu = S.purchases.find((x) => x.id == b.dataset.recv);
        pu.status = "received";
        const p = S.products.find((x) => x.id === pu.pid);
        if (p) p.stock += pu.qty;
        toast(`✓ ${pu.pname} stock ab ${p ? p.stock : ""} ho gaya`);
        render();
      }),
  );
  $("#expForm").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    S.expenses.push({
      id: nid(),
      title: fd.get("title").trim(),
      cat: fd.get("cat"),
      amount: +fd.get("amount"),
      date: new Date().toISOString(),
    });
    toast("✓ Kharcha likh diya");
    render();
  };
  $("#csvBtn").onclick = () => {
    const rows = [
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
    ];
    const csv = rows
      .map((r) =>
        r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "vyapaarai-bills.csv";
    a.click();
    toast("⬇ CSV download ho gaya — accountant ko bhej do");
  };
}
