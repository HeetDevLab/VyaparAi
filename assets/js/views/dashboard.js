/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/views/dashboard.js
   Kaam : Home screen — dashboard, navigation aur AI insights.
   Is file me:
     - renderNav(): sidebar + bottom navigation banana
     - insights(): stock/udhaar/expiry par smart sujhaav
     - analysisTables(): sale aur product analysis ki tables
     - viewHome(): poori Home screen ka HTML
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — Home dashboard view + AI insights + table analysis */
/* ============ views ============ */
function thumb(p, size) {
  const c = CATCOLOR[p.cat] || CATCOLOR.General;
  return `<div class="thumb" style="background:linear-gradient(135deg,${c},${c}bb);${size ? `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.34)}px` : ""}">${p.img ? `<img src="${p.img}" alt="${esc(p.name)}">` : CATICON[p.cat] || "📦"}</div>`;
}
/* ---- Navigation: desktop sidebar + mobile bottom nav ---- */
function renderNav() {
  const d = t();
  $("#sideNav").innerHTML = TABS.map(
    ([k, ic]) =>
      `<button class="navbtn ${S.tab === k ? "on" : ""}" data-tab="${k}"><span>${ic}</span>${d[k]}</button>`,
  ).join("");
  $("#bottomNav").innerHTML = TABS.map(
    ([k, ic]) =>
      `<button class="${S.tab === k ? "on" : ""}" data-tab="${k}"><span class="ic">${ic}</span>${d[k]}</button>`,
  ).join("");
  $$("[data-tab]").forEach(
    (b) =>
      (b.onclick = () => {
        S.tab = b.dataset.tab;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }),
  );
  $("#shopTitle").textContent = S.settings.shop || "VyapaarAI";
  $("#shopSub").textContent =
    window.innerWidth < 640
      ? "VyapaarAI · Web Live"
      : "VyapaarAI · " + d.tagline + " · Web Live";
  $$("[data-i]").forEach((el) => {
    if (d[el.dataset.i]) el.textContent = d[el.dataset.i];
  });
}
/* ---- AI insights: stock, udhaar, expiry par sujhaav ---- */
function insights() {
  const out = [],
    today = billsOn(new Date()),
    yest = billsOn(daysAgo(1));
  const ts = saleOf(today),
    ys = saleOf(yest);
  if (ys > 0)
    out.push([
      "📈",
      ts >= ys
        ? `Aaj ki sale kal se ${Math.round(((ts - ys) / ys) * 100)}% zyada hai`
        : `Aaj ki sale kal se ${Math.round(((ys - ts) / ys) * 100)}% kam hai`,
      `Aaj ${rs(ts)} · Kal ${rs(ys)}. ${ts >= ys ? "Yahi speed rakho bhai!" : "Shaam ko offer lagao, fast items counter pe rakho."}`,
    ]);
  lowStock().forEach((p) =>
    out.push([
      p.stock === 0 ? "🚨" : "⚠️",
      p.stock === 0
        ? `${p.name} khatam ho gaya!`
        : `${p.name} sirf ${p.stock} ${p.unit} bacha`,
      `Roz bikne wala item hai — aaj hi mangwao. Assistant ko bolo: "${p.name.split(" ")[0]} ke 20 pack aaye".`,
    ]),
  );
  const top = [...S.customers].sort(
    (a, b) => balance(b.id) - balance(a.id),
  )[0];
  if (top && balance(top.id) > 0)
    out.push([
      "📒",
      `Sabse zyada udhaar: ${top.name} — ${rs(balance(top.id))}`,
      "WhatsApp reminder bhejo, bina awkward hue paisa aa jayega. Udhaar tab se ek tap me.",
    ]);
  const sold = {};
  S.bills.forEach((b) =>
    b.items.forEach((l) => {
      sold[l.name] = (sold[l.name] || 0) + l.qty;
    }),
  );
  const best = Object.entries(sold).sort((a, b) => b[1] - a[1])[0];
  if (best)
    out.push([
      "🏆",
      `Sabse zyada bikne wala: ${best[0]} (${best[1]} units)`,
      "Iska stock kabhi khatam mat hone do — yahi dukaan ki jaan hai.",
    ]);
  const exp = S.products.filter(
    (p) =>
      p.expiry &&
      new Date(p.expiry) - Date.now() < 7 * 864e5 &&
      p.stock > 0,
  );
  exp.forEach((p) =>
    out.push([
      "⏳",
      `${p.name} expiry ke paas hai (${fmtDate(p.expiry)})`,
      `${p.stock} ${p.unit} bacha hai — pehle ye becho ya offer lagao.`,
    ]),
  );
  const margin = S.products.length
    ? Math.round(
        S.products.reduce(
          (s, p) => s + ((p.sell - p.cost) / p.sell) * 100,
          0,
        ) / S.products.length,
      )
    : 0;
  if (margin)
    out.push([
      "💰",
      `Average profit margin ${margin}% hai`,
      "Snacks aur Personal Care me margin sabse acha hai — wahan focus badhao.",
    ]);
  const modes = { cash: 0, upi: 0, udhaar: 0 };
  S.bills.forEach((b) => (modes[b.mode] += b.total));
  const tot = modes.cash + modes.upi + modes.udhaar;
  if (tot)
    out.push([
      "💳",
      `Payment pattern: UPI ${Math.round((modes.upi / tot) * 100)}% · Cash ${Math.round((modes.cash / tot) * 100)}% · Udhaar ${Math.round((modes.udhaar / tot) * 100)}%`,
      "UPI badh raha hai — counter pe QR bada karke lagao.",
    ]);
  if (!out.length)
    out.push([
      "✦",
      "Abhi data kam hai",
      "Demo shop load karo ya pehla bill banao — insights khud ban jayenge.",
    ]);
  return out;
}
function analysisTables() {
  const sold = {};
  S.bills.forEach((b) =>
    b.items.forEach((l) => {
      const o = (sold[l.name] = sold[l.name] || {
        qty: 0,
        amt: 0,
        profit: 0,
      });
      o.qty += l.qty;
      o.amt += l.amount;
      o.profit += (l.price - (l.cost || 0)) * l.qty;
    }),
  );
  const prodRows = Object.entries(sold)
    .sort((a, b) => b[1].amt - a[1].amt)
    .slice(0, 6);
  const cat = {};
  S.bills.forEach((b) =>
    b.items.forEach((l) => {
      const p = S.products.find((x) => x.id === l.pid);
      const c = p ? p.cat : "General";
      cat[c] = (cat[c] || 0) + l.amount;
    }),
  );
  const modes = { cash: 0, upi: 0, udhaar: 0 };
  S.bills.forEach((b) => (modes[b.mode] += b.total));
  const tbl = (title, head, rows, note) =>
    `<div class="card"><h3 style="margin-bottom:8px">${title}</h3><div class="tblwrap"><table><tr>${head.map((h, i) => `<th class="${i ? "num" : ""}">${h}</th>`).join("")}</tr>${rows.join("") || '<tr><td colspan="4">Data nahi hai</td></tr>'}</table></div><p style="color:var(--dim);font-size:13.5px;line-height:1.5;margin:10px 0 0">${note}</p></div>`;
  return `<div class="grid cols2">
 ${tbl(
   "🏆 Product Performance",
   ["Product", "Qty", "Sale", "Munafa"],
   prodRows.map(
     ([n, o]) =>
       `<tr><td>${esc(n)}</td><td class="num">${o.qty}</td><td class="num">${rs(o.amt)}</td><td class="num">${rs(o.profit)}</td></tr>`,
   ),
   "Upar wale products dukaan chala rahe hain — inka stock hamesha full rakho.",
 )}
 ${tbl(
   "🗂 Category Sale",
   ["Category", "Sale"],
   Object.entries(cat)
     .sort((a, b) => b[1] - a[1])
     .map(
       ([c, v]) =>
         `<tr><td>${CATICON[c] || "📦"} ${esc(c)}</td><td class="num">${rs(v)}</td></tr>`,
     ),
   "Jo category zyada bikti hai, usi me naye products try karo.",
 )}
 ${tbl(
   "💳 Payment Split",
   ["Mode", "Amount"],
   [
     ["Cash", modes.cash],
     ["UPI", modes.upi],
     ["Udhaar", modes.udhaar],
   ].map(
     ([m, v]) => `<tr><td>${m}</td><td class="num">${rs(v)}</td></tr>`,
   ),
   "Udhaar zyada badhe to reminder bhejna shuru karo.",
 )}
 ${tbl(
   "📒 Udhaar Khata — kitne din se atka",
   ["Customer", "Baki", "Din"],
   [...S.customers]
     .sort((a, b) => udhaarInfo(b.id).age - udhaarInfo(a.id).age)
     .map((c) => {
       const i = udhaarInfo(c.id);
       return `<tr><td>${esc(c.name)}${i.overdue ? ' <span class="pill bad">Overdue</span>' : ""}</td><td class="num">${rs(i.bal)}</td><td class="num">${i.bal > 0 ? i.age + " din" : "—"}</td></tr>`;
     }),
   "Sabse purana atka paisa sabse upar — pehle usi ko WhatsApp hisaab bhejo.",
 )}
 </div>`;
}
/* ---- Home screen ka poora HTML ---- */
function viewHome() {
  const d = t(),
    today = billsOn(new Date()),
    week = [...Array(7)].map((_, i) => daysAgo(6 - i));
  const weekSales = week.map((x) => saleOf(billsOn(x))),
    max = Math.max(...weekSales, 1);
  const ts = saleOf(today),
    target = S.settings.target || 5000;
  const modes = { cash: 0, upi: 0, udhaar: 0 };
  today.forEach((b) => (modes[b.mode] += b.total));
  const tot = Math.max(1, modes.cash + modes.upi + modes.udhaar);
  const cPct = (modes.cash / tot) * 100,
    uPct = (modes.upi / tot) * 100;
  const health = S.products.length
    ? Math.round(
        (S.products.filter((p) => p.stock > p.low).length /
          S.products.length) *
          100,
      )
    : 0;
  return `<div class="fade">
 <section class="hero"><img src="${IMG_SHOP_HERO}" alt="Kirana shop illustration"><div class="in">
  <span class="livepill"><span class="livedot"></span> WEB LIVE · DEMO SHOP READY</span>
  <h2 style="margin-top:13px">${d.greet}${S.settings.owner ? ", " + esc(S.settings.owner.split(" ")[0]) : ""}! Bolke bill, khata aur stock.</h2>
  <p>Assistant ko bas bolo — <b>"12 pack Maggi ka bill banao, UPI payment"</b> — stock check, bill, stock ghata, payment record, sab khud ho jayega.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" onclick="go('bill')">${d.newBill}</button>
  <button class="btn ghost" onclick="openChat('12 pack Maggi ka bill banao, UPI payment')">✦ Assistant Try Karo</button></div>
 </div></section>
 <div class="quick">
  <button class="qtile" onclick="go('bill')"><div class="ic">🧾</div><b>Bill Banao</b><span>Counter pe 10 second me bill</span></button>
  <button class="qtile" onclick="go('stock')"><div class="ic">▦</div><b>Stock Dekho</b><span>${S.products.length} products · ${lowStock().length} low stock</span></button>
  <button class="qtile" onclick="go('udhaar')"><div class="ic">📒</div><b>Udhaar Khata</b><span>${rs(totalUdhaar())} baki hai</span></button>
  <button class="qtile" onclick="go('ai')"><div class="ic">✦</div><b>AI Report</b><span>Insights + table analysis</span></button>
 </div>
 ${aiBriefCard()}
 ${morningCard()}
 <div class="sec"><h2>Aaj ka Command Center</h2></div>
 <div class="grid stats">
  <div class="card stat"><div class="lab">${d.todaySale}</div><div class="val">${rs(ts)}</div><div class="sub">${today.length} bills aaj</div></div>
  <div class="card stat"><div class="lab">${d.profit}</div><div class="val">${rs(profitOf(today))}</div><div class="sub">cost ke hisaab se</div></div>
  <div class="card stat"><div class="lab">Udhaar Baki</div><div class="val">${rs(totalUdhaar())}</div><div class="sub">${S.customers.length} customers</div></div>
  <div class="card stat ${lowStock().length ? "warn" : ""}"><div class="lab">Low Stock</div><div class="val">${lowStock().length} items</div><div class="sub">stock health ${health}%</div></div>
 </div>
 <div class="grid cols2" style="margin-top:13px">
  <div class="card"><h3>🎯 Aaj ka Target — ${rs(target)}</h3>
   <div class="bar" style="margin:14px 0 9px"><i style="width:${Math.min(100, (ts / target) * 100)}%"></i></div>
   <p style="color:var(--dim);margin:0;font-size:14px">${rs(ts)} ho gaya (${Math.round((ts / target) * 100)}%) · ${ts >= target ? "Target pura! 🎉" : rs(target - ts) + " aur chahiye"}</p>
   <div class="totrow" style="margin-top:12px"><span>💵 Cash aaj</span><b>${rs(modes.cash)}</b></div>
   <div class="totrow"><span>📱 UPI aaj</span><b>${rs(modes.upi)}</b></div>
   <div class="totrow"><span>📒 Udhaar aaj</span><b>${rs(modes.udhaar)}</b></div>
   <div class="totrow"><span>📦 Stock ki kul keemat</span><b>${rs(stockValue())}</b></div>
  </div>
  <div class="card"><h3>💳 Aaj ka Payment Split</h3><div style="display:flex;gap:16px;align-items:center;margin-top:12px;flex-wrap:wrap">
   <div class="donut" style="background:conic-gradient(#1d4ed8 0 ${cPct}%,#38bdf8 ${cPct}% ${cPct + uPct}%,#f59e0b ${cPct + uPct}% 100%)"><div class="hole">${rs(ts)}<br><small style="color:var(--dim)">aaj</small></div></div>
   <div class="legend"><span class="dot" style="background:#1d4ed8"></span>Cash ${rs(modes.cash)}<br><span class="dot" style="background:#38bdf8"></span>UPI ${rs(modes.upi)}<br><span class="dot" style="background:#f59e0b"></span>Udhaar ${rs(modes.udhaar)}</div>
  </div></div>
 </div>
 <div class="card" style="margin-top:13px"><h3>📊 Pichhle 7 din ki sale — kul ${rs(weekSales.reduce((a, b) => a + b, 0))}</h3>
  <div class="chart">${week.map((x, i) => `<div class="col ${i === 6 ? "today" : ""}"><span class="amt">${weekSales[i] ? rs(weekSales[i]) : ""}</span><i style="height:${Math.max(4, (weekSales[i] / max) * 100)}%"></i><small>${i === 6 ? "Aaj" : fmtWeekday(x)}</small></div>`).join("")}</div>
 </div>
 <div class="sec"><h2>✦ AI Insights</h2><button class="btn soft small" onclick="go('ai')">Puri Report →</button></div>
 <div class="card">${insights()
   .slice(0, 4)
   .map(
     ([ic, h, p]) =>
       `<div class="insight"><div class="ic">${ic}</div><div><b>${esc(h)}</b><p>${esc(p)}</p></div></div>`,
   )
   .join("")}</div>
 </div>`;
}
window.go = (tab) => {
  S.tab = tab;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
};
