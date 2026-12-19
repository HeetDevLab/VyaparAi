/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/views/billing.js
   Kaam : Billing screen — cart, discount, GST aur receipt.
   Is file me:
     - Cart ka state aur cartLines() ka hisaab
     - viewBill(): product picker + cart + totals
     - showReceipt(): bill ke baad receipt sheet (WhatsApp/UPI)
     - bindBill(): quantity, discount, payment mode ke events
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — Billing view + receipt sheet */
/* ---- Billing ---- */
let cart = {},
  billMode = "cash",
  billCust = "",
  billDisc = 0,
  billGst = false,
  billQ = "";
function cartLines() {
  return Object.entries(cart)
    .filter(([, q]) => q > 0)
    .map(([pid, qty]) => {
      const p = S.products.find((x) => x.id == pid);
      return {
        pid: p.id,
        name: p.name,
        qty,
        price: p.sell,
        cost: p.cost,
        amount: p.sell * qty,
      };
    });
}
/* ---- Billing screen ka HTML ---- */
function viewBill() {
  const lines = cartLines(),
    sub = lines.reduce((s, l) => s + l.amount, 0);
  const disc = Math.round((sub * billDisc) / 100);
  const gst = billGst
    ? Math.round(
        lines.reduce(
          (s, l) =>
            s +
            (l.amount *
              ((S.products.find((p) => p.id === l.pid) || {}).gst ||
                0)) /
              100,
          0,
        ),
      )
    : 0;
  const sold = {};
  S.bills.forEach((b) =>
    b.items.forEach((l) => (sold[l.pid] = (sold[l.pid] || 0) + l.qty)),
  );
  const list = [...S.products]
    .sort((a, b) => (sold[b.id] || 0) - (sold[a.id] || 0))
    .filter((p) =>
      (p.name + " " + p.barcode)
        .toLowerCase()
        .includes(billQ.toLowerCase()),
    );
  return `<div class="fade">
 <div class="sec" style="margin-top:2px"><h2>${t().billing}</h2><span class="pill">Bill #${S.billNo}</span>
 <p>Product pe tap karo, cart banta jayega. Barcode likhke Enter dabao to bhi add ho jayega. Bill bante hi stock khud kam ho jata hai.</p></div>
 <div class="billgrid"><div>
  <input id="billSearch" placeholder="🔍 Product ya barcode search karo, Enter = cart me add" value="${esc(billQ)}" style="margin-bottom:13px">
  <div class="pickgrid">${list.map((p) => `<button class="pick" data-pick="${p.id}" ${p.stock === 0 ? "disabled" : ""}>${cart[p.id] ? `<span class="cnt">${cart[p.id]}</span>` : ""}${thumb(p, 46)}<b>${esc(p.name)}</b><div class="p">${rs(p.sell)}</div><div class="s">${p.stock === 0 ? "❌ Stock khatam" : "Stock: " + p.stock + " " + p.unit}</div></button>`).join("") || '<div class="empty">Product nahi mila</div>'}</div>
 </div>
 <div class="card" style="position:sticky;top:14px"><h3>🧾 Cart — ${lines.reduce((s, l) => s + l.qty, 0)} items</h3>
  ${
    lines.length
      ? lines
          .map(
            (
              l,
            ) => `<div class="cartline"><div class="grow"><b>${esc(l.name)}</b><small style="color:var(--dim)">${rs(l.price)} × ${l.qty}</small></div>
   <div class="qty"><button data-cdec="${l.pid}" aria-label="Kam karo">−</button><b>${l.qty}</b><button data-cinc="${l.pid}" aria-label="Badhao">+</button></div>
   <b style="min-width:64px;text-align:right">${rs(l.amount)}</b></div>`,
          )
          .join("")
      : '<p style="color:var(--dim);line-height:1.6">Cart khaali hai — left se product tap karo, ya Assistant ko bolo "2 Maggi ka bill banao".</p>'
  }
  <div style="margin-top:14px"><label>Customer ka naam (udhaar ke liye zaroori)</label>
   <input id="billCust" list="custList" placeholder="e.g. Ramesh Patel" value="${esc(billCust)}">
   <datalist id="custList">${S.customers.map((c) => `<option value="${esc(c.name)}">`).join("")}</datalist></div>
  <div style="margin-top:12px"><label>Payment mode</label>
   <div class="seg">${[
     ["cash", "💵 Cash"],
     ["upi", "📱 UPI"],
     ["udhaar", "📒 Udhaar"],
   ]
     .map(
       ([m, lab]) =>
         `<button type="button" data-mode="${m}" class="${billMode === m ? "on" : ""}">${lab}</button>`,
     )
     .join("")}</div></div>
  <div class="formgrid" style="margin-top:12px">
   <div><label>Discount %</label><input id="billDisc" type="number" min="0" max="90" value="${billDisc}"></div>
   <div><label>GST lagao?</label><select id="billGst"><option value="0" ${!billGst ? "selected" : ""}>Nahi</option><option value="1" ${billGst ? "selected" : ""}>Haan — product-wise rate</option></select></div>
  </div>
  <div style="margin-top:13px">
   <div class="totrow"><span>Subtotal</span><span>${rs(sub)}</span></div>
   ${disc ? `<div class="totrow"><span>Discount ${billDisc}%</span><span>−${rs(disc)}</span></div>` : ""}
   ${gst ? `<div class="totrow"><span>GST</span><span>+${rs(gst)}</span></div>` : ""}
   <div class="totrow grand"><span>Total</span><span>${rs(sub - disc + gst)}</span></div>
  </div>
  <button class="btn" id="genBill" style="width:100%;margin-top:14px;font-size:16.5px" ${lines.length ? "" : "disabled"}>🧾 Bill Generate Karo — ${rs(sub - disc + gst)}</button>
  ${S.settings.upi ? `<p style="font-size:13px;color:var(--dim);text-align:center;margin:10px 0 0">UPI ID set hai — receipt pe "UPI se pay karo" button aayega</p>` : `<p style="font-size:13px;color:var(--dim);text-align:center;margin:10px 0 0">Settings me UPI ID daalo to receipt pe pay button aayega</p>`}
 </div></div>
 ${
   S.bills.length
     ? `<div class="sec"><h2>Recent Bills</h2></div><div class="card"><div class="tblwrap"><table>
  <tr><th>Bill</th><th>Customer</th><th>Items</th><th>Mode</th><th class="num">Total</th></tr>
  ${[...S.bills]
    .reverse()
    .slice(0, 8)
    .map(
      (b) =>
        `<tr><td>#${b.no}<br><small style="color:var(--dim)">${fmtDate(b.date)}</small></td><td>${esc(b.customer)}</td><td>${b.items.map((l) => esc(l.name.split(" ").slice(0, 2).join(" ")) + " ×" + l.qty).join(", ")}</td><td><span class="pill">${b.mode.toUpperCase()}</span></td><td class="num"><b>${rs(b.total)}</b></td></tr>`,
    )
    .join("")}
 </table></div></div>`
     : ""
 }
 </div>`;
}
/* ---- Bill ke baad receipt sheet ---- */
function showReceipt(b) {
  const wa =
    "https://wa.me/?text=" + encodeURIComponent(receiptText(b));
  const upi = S.settings.upi
    ? `upi://pay?pa=${encodeURIComponent(S.settings.upi)}&pn=${encodeURIComponent(S.settings.shop)}&am=${b.total}&cu=INR&tn=${encodeURIComponent("Bill #" + b.no)}`
    : "";
  openSheet(`<div class="sheethead"><h2>✓ Bill #${b.no} ban gaya!</h2><button class="mini" onclick="closeSheet()" aria-label="Close">✕</button></div>
 <div class="receiptbig"><b style="font-size:17px">${esc(S.settings.shop)}</b><br>
 <small style="color:var(--dim)">Bill #${b.no} · ${fmtDate(b.date)} · ${esc(b.customer)}</small>
 <div style="margin:12px 0">${b.items.map((l) => `<div class="totrow"><span>${esc(l.name)} × ${l.qty}</span><span>${rs(l.amount)}</span></div>`).join("")}</div>
 ${b.discount ? `<div class="totrow"><span>Discount</span><span>−${rs(b.discount)}</span></div>` : ""}
 ${b.gst ? `<div class="totrow"><span>GST</span><span>+${rs(b.gst)}</span></div>` : ""}
 <div class="totrow grand"><span>Total (${b.mode.toUpperCase()})</span><span>${rs(b.total)}</span></div>
 <p style="margin:9px 0 0;color:var(--dim)">Stock khud kam ho gaya hai ✓${b.mode === "udhaar" ? " · Udhaar khate me entry ho gayi ✓" : ""}</p></div>
 <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
  <a class="btn" href="${wa}" target="_blank" rel="noopener">💬 WhatsApp pe Bill Bhejo</a>
  ${upi ? `<a class="btn soft" href="${upi}">📱 UPI se Pay Karo — ${rs(b.total)}</a>` : ""}
  <button class="btn ghost" id="copyBill">📋 Bill Copy Karo</button>
 </div>`);
  $("#copyBill").onclick = () => {
    navigator.clipboard &&
      navigator.clipboard.writeText(receiptText(b));
    toast("📋 Bill copy ho gaya");
  };
}
/* ---- Billing ke events: quantity, discount, payment ---- */
function bindBill() {
  const bs = $("#billSearch");
  bs.oninput = (e) => {
    billQ = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const n = $("#billSearch");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
  bs.onkeydown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const q = billQ.trim().toLowerCase();
    const p = S.products.find((p) => p.barcode === q) || findProduct(q);
    if (p && p.stock > (cart[p.id] || 0)) {
      cart[p.id] = (cart[p.id] || 0) + 1;
      billQ = "";
      toast("✓ " + p.name + " cart me add");
      render();
    } else
      toast(
        p
          ? "⚠️ " + p.name + " ka stock itna hi hai"
          : "⚠️ Aisa product nahi mila",
      );
  };
  $$("[data-pick]").forEach(
    (b) =>
      (b.onclick = () => {
        const p = S.products.find((x) => x.id == b.dataset.pick);
        if ((cart[p.id] || 0) >= p.stock) {
          toast("⚠️ Stock sirf " + p.stock + " " + p.unit + " hai");
          return;
        }
        cart[p.id] = (cart[p.id] || 0) + 1;
        render();
      }),
  );
  $$("[data-cinc]").forEach(
    (b) =>
      (b.onclick = () => {
        const p = S.products.find((x) => x.id == b.dataset.cinc);
        if (cart[p.id] < p.stock) cart[p.id]++;
        else toast("⚠️ Stock khatam");
        render();
      }),
  );
  $$("[data-cdec]").forEach(
    (b) =>
      (b.onclick = () => {
        cart[b.dataset.cdec]--;
        if (cart[b.dataset.cdec] <= 0) delete cart[b.dataset.cdec];
        render();
      }),
  );
  $("#billCust").oninput = (e) => (billCust = e.target.value);
  $$("[data-mode]").forEach(
    (b) =>
      (b.onclick = () => {
        billMode = b.dataset.mode;
        render();
      }),
  );
  $("#billDisc").onchange = (e) => {
    billDisc = Math.min(90, Math.max(0, +e.target.value || 0));
    render();
  };
  $("#billGst").onchange = (e) => {
    billGst = e.target.value === "1";
    render();
  };
  const g = $("#genBill");
  if (g)
    g.onclick = () => {
      if (billMode === "udhaar" && !billCust.trim()) {
        toast("📒 Udhaar bill ke liye customer ka naam likho");
        $("#billCust").focus();
        return;
      }
      const { bill } = createBill(
        cartLines(),
        billMode,
        billCust.trim() || null,
        billDisc,
        billGst,
      );
      cart = {};
      billDisc = 0;
      render();
      showReceipt(bill);
    };
}
