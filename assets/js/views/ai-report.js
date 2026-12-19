/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/views/ai-report.js
   Kaam : AI Report screen — dukaan ki sehat ka report card.
   Is file me:
     - viewAi(): score, strengths, kamzoriyaan aur sujhaav
     - bindAi(): report ke buttons ke events
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — AI Report view */
/* ---- AI Report ---- */
/* ---- AI Report screen ka HTML ---- */
function viewAi() {
  const today = billsOn(new Date());
  const report = `📊 ${S.settings.shop} — Aaj ki Report (${fmtDate(new Date())})\nSale: ${rs(saleOf(today))} (${today.length} bills)\nMunafa (andazan): ${rs(profitOf(today))}\nUdhaar baki: ${rs(totalUdhaar())}\nLow stock: ${
    lowStock()
      .map((p) => p.name + " (" + p.stock + ")")
      .join(", ") || "koi nahi"
  }\nStock ki keemat: ${rs(stockValue())}`;
  return `<div class="fade">
 <div class="sec" style="margin-top:2px"><h2>✦ AI Insights — asli data se</h2>
 <p>Ye saare signals tumhare bills, stock aur khate se bane hain — koi guess nahi.</p></div>
 <div class="card">${insights()
   .map(
     ([ic, h, p]) =>
       `<div class="insight"><div class="ic">${ic}</div><div><b>${esc(h)}</b><p>${esc(p)}</p></div></div>`,
   )
   .join("")}</div>
 <div class="sec"><h2>📊 Table Analysis</h2></div>
 ${analysisTables()}
 <div class="sec"><h2>🔮 Stock Forecast</h2></div>
 ${forecastCard(6)}
 <div style="margin-top:13px">${exportCard()}</div>
 <div class="sec"><h2>📋 Hinglish Daily Report</h2></div>
 <div class="card"><div class="receiptbig" style="white-space:pre-wrap">${esc(report)}</div>
 <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
  <button class="btn" id="copyReport">📋 Report Copy Karo</button>
  <a class="btn soft" href="https://wa.me/?text=${encodeURIComponent(report)}" target="_blank" rel="noopener">💬 WhatsApp pe Bhejo</a>
 </div></div></div>`;
}
function bindAi() {
  $("#copyReport").onclick = () => {
    const today = billsOn(new Date());
    navigator.clipboard &&
      navigator.clipboard.writeText(
        `📊 ${S.settings.shop} — Aaj ki Report\nSale: ${rs(saleOf(today))} · Munafa: ${rs(profitOf(today))} · Udhaar baki: ${rs(totalUdhaar())}`,
      );
    toast("📋 Report copy ho gayi");
  };
}
