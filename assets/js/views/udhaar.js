/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/views/udhaar.js
   Kaam : Udhaar khata screen — kis ka kitna baki hai.
   Is file me:
     - viewUdhaar(): customer list, filter, Recovery Center
     - bindUdhaar(): payment lena, naya udhaar likhna, reminder bhejna
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — Udhaar khata / recovery center view */
/* ---- Udhaar ---- */
let udhaarFilter = "sab";
/* ---- Udhaar khata + Recovery Center ka HTML ---- */
function viewUdhaar() {
  const infos = S.customers.map((c) => ({ c, info: udhaarInfo(c.id) }));
  const overdue = infos.filter((x) => x.info.overdue);
  const atka7 = infos.filter((x) => x.info.bal > 0 && x.info.age >= 7);
  const shown = infos
    .filter(
      (x) =>
        udhaarFilter === "sab" ||
        (udhaarFilter === "overdue" && x.info.overdue) ||
        (udhaarFilter === "atka" &&
          x.info.bal > 0 &&
          x.info.age >= 7) ||
        (udhaarFilter === "clear" && x.info.bal <= 0),
    )
    .sort((a, b) => b.info.age - a.info.age || b.info.bal - a.info.bal);
  return `<div class="fade">
 <div class="sec" style="margin-top:2px"><h2>${t().khata} — Recovery Center</h2><span class="pill warn">Kul baki ${rs(totalUdhaar())}</span>
 <p>Kiska paisa kitne din se atka hai, due date kab thi — sab saaf dikhega. Ek tap me WhatsApp pe pura hisaab${S.settings.upi ? " + UPI pay link" : ""} bhej do. Jaldi hai? Assistant ko bolo: "Ramesh ka 100 rs udhaar likho".</p></div>
 <div class="grid stats" style="margin-bottom:13px">
  <div class="card stat"><div class="lab">Kul Udhaar Baki</div><div class="val">${rs(totalUdhaar())}</div><div class="sub">${infos.filter((x) => x.info.bal > 0).length} customers ke paas</div></div>
  <div class="card stat warn"><div class="lab">Overdue (due date nikal gayi)</div><div class="val">${rs(overdue.reduce((s, x) => s + x.info.bal, 0))}</div><div class="sub">${overdue.length} customers</div></div>
  <div class="card stat warn"><div class="lab">7+ din se atka</div><div class="val">${rs(atka7.reduce((s, x) => s + x.info.bal, 0))}</div><div class="sub">${atka7.length} customers</div></div>
  <div class="card stat"><div class="lab">Sabse purana</div><div class="val">${infos.length ? Math.max(...infos.map((x) => x.info.age)) : 0} din</div><div class="sub">${overdue.length ? esc(overdue.sort((a, b) => b.info.age - a.info.age)[0].c.name) : "koi overdue nahi ✓"}</div></div>
 </div>
 <div class="grid cols2">
  <form class="card" id="custForm"><h3 style="margin-bottom:12px">+ Naya Customer</h3>
   <div class="formgrid"><div class="mfull"><label>Naam *</label><input name="name" required placeholder="e.g. Ramesh Patel"></div>
   <div class="mfull"><label>Mobile</label><input name="phone" inputmode="tel" placeholder="98765 43210"></div></div>
   <button class="btn" style="margin-top:13px">Customer Add Karo</button></form>
  <form class="card" id="entryForm"><h3 style="margin-bottom:12px">📝 Udhaar / Payment Entry</h3>
   <div class="formgrid">
    <div class="mfull"><label>Customer</label><select name="cust">${S.customers.map((c) => `<option value="${c.id}">${esc(c.name)} — baki ${rs(balance(c.id))}</option>`).join("")}</select></div>
    <div><label>Type</label><select name="kind"><option value="credit">Udhaar diya (+)</option><option value="payment">Payment mila (−)</option></select></div>
    <div><label>Amount ₹ *</label><input name="amount" type="number" min="1" required placeholder="100"></div>
    <div><label>Due Date (udhaar ke liye)</label><input name="due" type="date" value="${new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10)}"></div>
    <div><label>Note</label><input name="note" placeholder="e.g. Mahine ka samaan"></div>
   </div><button class="btn" style="margin-top:13px">Entry Karo</button></form>
 </div>
 <div class="sec"><h2>Customers — sabse purana atka paisa sabse upar</h2></div>
 <div class="chips">${[
   ["sab", "Sab"],
   ["overdue", "🔴 Overdue"],
   ["atka", "⏳ 7+ din atka"],
   ["clear", "✓ Clear"],
 ]
   .map(
     ([k, lab]) =>
       `<button class="chip ${udhaarFilter === k ? "on" : ""}" data-ufilter="${k}">${lab}</button>`,
   )
   .join("")}
 <button class="chip" onclick="exportUdhaar()">⬇ Udhaar CSV</button></div>
 <div class="grid cols2">${
   shown
     .map(({ c, info }) => {
       const bal = info.bal;
       const hist = S.entries
         .filter((e) => e.custId === c.id)
         .slice(-4)
         .reverse();
       const agePill =
         bal <= 0
           ? '<span class="pill ok">Clear ✓</span>'
           : info.overdue
             ? `<span class="pill bad">🔴 ${info.age} din se atka · due ${fmtDate(info.due)}</span>`
             : info.age >= 7
               ? `<span class="pill warn">⏳ ${info.age} din se atka · due ${fmtDate(info.due)}</span>`
               : `<span class="pill">🕐 ${info.age} din · due ${fmtDate(info.due)}</span>`;
       return `<div class="card"><div style="display:flex;gap:12px;align-items:center">
   <div class="thumb" style="background:linear-gradient(135deg,var(--accent),var(--sky))">${esc(c.name[0] || "?")}</div>
   <div style="flex:1;min-width:0"><b style="font-size:16.5px">${esc(c.name)}</b><div style="color:var(--dim);font-size:13px">${c.phone ? "📱 " + esc(c.phone) : "Mobile nahi hai"}</div>
   <div style="margin-top:6px">${agePill}</div></div>
   <div style="text-align:right"><div style="font-size:21px;font-weight:900;color:${bal > 0 ? "var(--warn)" : "var(--ok)"}">${rs(bal)}</div><small style="color:var(--dim)">${bal > 0 ? "baki hai" : "clear ✓"}</small></div></div>
   ${hist.length ? `<div style="margin-top:11px;font-size:13.5px">${hist.map((e) => `<div class="totrow"><span>${e.kind === "credit" ? "📒" : "💵"} ${esc(e.note || "Entry")} <small style="color:var(--dim)">${fmtDate(e.date)}</small></span><b style="color:${e.kind === "credit" ? "var(--warn)" : "var(--ok)"}">${e.kind === "credit" ? "+" : "−"}${rs(e.amount)}</b></div>`).join("")}</div>` : ""}
   ${
     bal > 0
       ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
    <a class="btn soft small" href="${waLink(c, statementText(c))}" target="_blank" rel="noopener">💬 WhatsApp Hisaab Bhejo</a>
    <button class="btn ghost small" data-copy-stmt="${c.id}">📋 Hisaab Copy</button>
    ${[100, 500]
      .filter((a) => a < bal)
      .map(
        (a) =>
          `<button class="btn ghost small" data-quickpay="${c.id}:${a}">💵 ${rs(a)} mila</button>`,
      )
      .join("")}
    <button class="btn small" data-quickpay="${c.id}:${bal}">✓ Pura ${rs(bal)} mila</button>
   </div>`
       : ""
   }
  </div>`;
     })
     .join("") ||
   '<div class="empty">Is filter me koi customer nahi hai.</div>'
 }</div>
 </div>`;
}
/* ---- Udhaar ke events: payment, naya baki, reminder ---- */
function bindUdhaar() {
  $("#custForm").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    S.customers.push({
      id: nid(),
      name: fd.get("name").trim(),
      phone: fd.get("phone").trim(),
    });
    toast("✓ Customer add ho gaya");
    render();
  };
  $("#entryForm").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const cid = +fd.get("cust"),
      amt = +fd.get("amount"),
      kind = fd.get("kind");
    if (!cid || !amt) return;
    S.entries.push({
      id: nid(),
      custId: cid,
      kind,
      amount: amt,
      note:
        fd.get("note").trim() ||
        (kind === "credit" ? "Udhaar" : "Payment"),
      date: new Date().toISOString(),
      due:
        kind === "credit" && fd.get("due")
          ? new Date(fd.get("due")).toISOString()
          : undefined,
    });
    const c = S.customers.find((x) => x.id === cid);
    toast(`✓ ${c.name} ka balance ab ${rs(balance(cid))}`);
    render();
  };
  $$("[data-ufilter]").forEach(
    (b) =>
      (b.onclick = () => {
        udhaarFilter = b.dataset.ufilter;
        render();
      }),
  );
  $$("[data-quickpay]").forEach(
    (b) =>
      (b.onclick = () => {
        const [cid, amt] = b.dataset.quickpay.split(":").map(Number);
        S.entries.push({
          id: nid(),
          custId: cid,
          kind: "payment",
          amount: amt,
          note: "Payment mila",
          date: new Date().toISOString(),
        });
        const c = S.customers.find((x) => x.id === cid);
        toast(
          `✓ ${c.name} se ${rs(amt)} mila — baki ab ${rs(balance(cid))}`,
        );
        render();
      }),
  );
  $$("[data-copy-stmt]").forEach(
    (b) =>
      (b.onclick = () => {
        const c = S.customers.find((x) => x.id == b.dataset.copyStmt);
        navigator.clipboard &&
          navigator.clipboard.writeText(statementText(c));
        toast("📋 " + c.name + " ka hisaab copy ho gaya");
      }),
  );
}
