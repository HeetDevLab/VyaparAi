/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/assistant.js
   Kaam : Vyapaar Assistant — bolke/likhke pura kaam karne wala AI munim.
   Is file me:
     - Chat UI: messages, mini tables, download buttons
     - Period helpers: aaj / kal / hafte / mahine ka hisaab
     - CA report: sale, GST, munafa, kharcha, udhaar — sab ek jagah
     - runClause(): har command ko samajhna aur sahi jawab dena
     - History, counts, sale/munafa, udhaar, stock — sawaal-jawab
     - Bill banana, payment, kharcha, stock — action commands
     - Confirm + Undo: bade kaam se pehle poochhna, galti par wapas
     - Chaaro languages ke commands, jawab bhi usi language me
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — full-automatic assistant: maximum commands, accurate answers.
   Commands understood in Hinglish, English, Hindi and Gujarati:
   bill/order, udhaar/payment entry, stock/price change, kharcha, purchase,
   history (bills/customer/product/payment/udhaar/kharcha/purchase),
   CA/GST report, counts (products/customers/bills), sale/profit/net for
   aaj/kal/parso/hafte/mahine/kul, comparisons, top/slow products, supplier,
   target, bill lookup/cancel, navigation, add customer/product, help.
   Every number comes from the shop's real data — never a guess.
   Replies are written in Hinglish and translated by i18n.js phrase rules,
   so the answer always comes in the selected language. */
/* ---- Chat UI: message bubbles aur mini tables ---- */
function addMsg(role, text, extra) {
  const box = $("#msgs"),
    div = document.createElement("div");
  div.className = "msg " + role;
  div.textContent = text;
  if (extra && extra.steps && extra.steps.length) {
    const s = document.createElement("div");
    s.className = "steps";
    s.textContent = extra.steps.map((x) => "✓ " + x).join("\n");
    div.appendChild(s);
  }
  if (extra && extra.receipt) {
    const b = extra.receipt,
      r = document.createElement("div");
    r.className = "receipt";
    r.innerHTML = `<b>🧾 Bill #${b.no} — ${esc(b.customer)}</b><br>${b.items.map((l) => `${esc(l.name)} × ${l.qty} = ${rs(l.amount)}`).join("<br>")}${b.discount ? `<br>Discount −${rs(b.discount)}` : ""}${b.gst ? `<br>GST +${rs(b.gst)}` : ""}<br><b>Total: ${rs(b.total)} (${b.mode.toUpperCase()})</b>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
   <a class="btn small" href="https://wa.me/?text=${encodeURIComponent(receiptText(b))}" target="_blank" rel="noopener">💬 WhatsApp Bill</a>
   ${S.settings.upi ? `<a class="btn soft small" href="upi://pay?pa=${encodeURIComponent(S.settings.upi)}&pn=${encodeURIComponent(S.settings.shop)}&am=${b.total}&cu=INR">📱 UPI Pay ${rs(b.total)}</a>` : ""}
  </div>`;
    div.appendChild(r);
  }
  if (extra && extra.html) {
    const h = document.createElement("div");
    h.innerHTML = extra.html;
    div.appendChild(h);
  }
  if (role === "bot") localizeDOM(div);
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}
function miniTable(title, head, rows) {
  return `<div style="margin-top:10px">${title ? `<b>${title}</b>` : ""}<div class="tblwrap"><table><tr>${head.map((h, i) => `<th class="${i ? "num" : ""}">${h}</th>`).join("")}</tr>${rows.join("")}</table></div></div>`;
}
function downloadBtns() {
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
 <button class="btn soft small" onclick="exportBills()">🧾 Bills CSV</button>
 <button class="btn soft small" onclick="exportGST()">🧾 GST CSV</button>
 <button class="btn soft small" onclick="exportUdhaar()">📒 Udhaar CSV</button>
 <button class="btn soft small" onclick="exportStock()">▦ Stock CSV</button>
 <button class="btn soft small" onclick="exportExpenses()">💸 Kharcha CSV</button>
 <button class="btn small" onclick="exportBackup()">🗂 Pura Backup</button></div>`;
}

/* ---- period helpers: aaj / kal / parso / hafte / mahine / kul ---- */
const DAYMS = 864e5;
const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
function periodOf(s) {
  const now = new Date(),
    today = startOfDay(now);
  if (/parso|day before yesterday|परसों|પરમ દિવસ/.test(s))
    return {
      key: "parso",
      label: "Parso",
      from: new Date(today - 2 * DAYMS),
      to: new Date(today - DAYMS),
    };
  if (
    /kal ki|kal ka|kal sale|kal kitni|kal kitna|kal hua|kal bika|kal ke bills|kal ka kharcha|yesterday|कल की|कल का|कल कितनी|ગઈકાલ/.test(
      s,
    )
  )
    return {
      key: "kal",
      label: "Kal",
      from: new Date(today - DAYMS),
      to: today,
    };
  if (/pichhle hafte|last week|पिछले हफ़्ते|ગયા અઠવાડિય/.test(s))
    return {
      key: "phafte",
      label: "Pichhle hafte",
      from: new Date(today - 13 * DAYMS),
      to: new Date(today - 6 * DAYMS),
    };
  if (/hafte|7 din|week|हफ़्ते|हफ्ते|અઠવાડિય/.test(s))
    return {
      key: "hafte",
      label: "Pichhle 7 din",
      from: new Date(today - 6 * DAYMS),
      to: new Date(today.getTime() + DAYMS),
    };
  if (/pichhle mahine|last month|पिछले महीने|ગયા મહિને/.test(s)) {
    const f = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return {
      key: "pmahine",
      label: "Pichhle mahine",
      from: f,
      to: new Date(now.getFullYear(), now.getMonth(), 1),
    };
  }
  if (/mahine|30 din|month|महीने|મહિને|મહિનાન|મહિનામાં/.test(s))
    return {
      key: "mahine",
      label: "Is mahine",
      from: new Date(now.getFullYear(), now.getMonth(), 1),
      to: new Date(today.getTime() + DAYMS),
    };
  if (/aaj|today|आज|આજ/.test(s))
    return {
      key: "aaj",
      label: "Aaj",
      from: today,
      to: new Date(today.getTime() + DAYMS),
    };
  return null; /* kul / ab tak */
}
const inPeriod = (date, p) =>
  !p || (new Date(date) >= p.from && new Date(date) < p.to);
const billsIn = (p) => S.bills.filter((b) => inPeriod(b.date, p));
const expensesIn = (p) => S.expenses.filter((e) => inPeriod(e.date, p));
const periodLabel = (p) => (p ? p.label : "Ab tak");
function soldMap(bs) {
  const m = {};
  bs.forEach((b) =>
    b.items.forEach((l) => {
      const o = (m[l.name] = m[l.name] || { q: 0, a: 0, pr: 0 });
      o.q += l.qty;
      o.a += l.amount;
      o.pr += (l.price - (l.cost || 0)) * l.qty;
    }),
  );
  return m;
}
function splitOf(bs) {
  const m = { cash: 0, upi: 0, udhaar: 0 };
  bs.forEach((b) => {
    if (m[b.mode] !== undefined) m[b.mode] += b.total;
  });
  return m;
}
function findCustIn(s) {
  return (
    S.customers.find((c) =>
      new RegExp(
        "\\b" + c.name.split(" ")[0].toLowerCase() + "\\b",
      ).test(s),
    ) || null
  );
}
function findSupplierIn(s) {
  return (
    S.suppliers.find((x) =>
      new RegExp(
        "\\b" + x.name.split(" ")[0].toLowerCase() + "\\b",
      ).test(s),
    ) || null
  );
}
const custNameList = () =>
  S.customers.map((c) => c.name).join(", ") || "—";
const rsS = (n) => (n < 0 ? "−" + rs(-n) : rs(n));
const billRow = (b) =>
  `<tr><td>#${b.no}<br><small style="color:var(--dim)">${fmtDate(b.date)}</small></td><td>${esc(b.customer)}</td><td>${b.items.map((l) => esc(l.name.split(" ").slice(0, 2).join(" "))).join(", ")}</td><td class="num">${b.mode.toUpperCase()}</td><td class="num"><b>${rs(b.total)}</b></td></tr>`;
const billTable = (bs) =>
  miniTable(
    "",
    ["Bill", "Customer", "Items", "Mode", "Total"],
    bs.map(billRow),
  );

/* ---- CA / month summary, built only from real data ---- */
function summaryReport(p, title) {
  const bs = billsIn(p),
    sale = saleOf(bs),
    prof = profitOf(bs);
  const exp = expensesIn(p).reduce((x, e) => x + e.amount, 0);
  const gst = bs.reduce((x, b) => x + (b.gst || 0), 0);
  const split = splitOf(bs);
  const top = Object.entries(soldMap(bs)).sort(
    (a, b) => b[1].a - a[1].a,
  )[0];
  const stockCost = S.products.reduce(
    (x, pr) => x + pr.stock * pr.cost,
    0,
  );
  let text =
    `🧾 ${title} — ${periodLabel(p)}\n` +
    `Sale ${rs(sale)} (${bs.length} bills) · Average bill ${rs(bs.length ? sale / bs.length : 0)}\n` +
    `Andazan munafa ${rs(prof)} · Kul kharcha ${rs(exp)} · Net munafa ${rsS(prof - exp)}\n` +
    `Cash sale ${rs(split.cash)} · UPI sale ${rs(split.upi)} · Udhaar sale ${rs(split.udhaar)}\n` +
    `GST bills me laga hai ${rs(gst)}\n` +
    `Udhaar baki (abhi) ${rs(totalUdhaar())} · Stock ki keemat (abhi) ${rs(stockValue())} · Lagat ke hisaab se ${rs(stockCost)}`;
  if (top)
    text += `\nSabse zyada bikne wala: ${top[0]} — ${top[1].q} units, ${rs(top[1].a)}`;
  if (!p) {
    const mp = periodOf(" is mahine "),
      mb = billsIn(mp);
    text += `\nIs mahine ki sale ${rs(saleOf(mb))} (${mb.length} bills)`;
  }
  text += `\n\n⬇ Download karo — CA ko seedha bhej sakte ho:`;
  return { text, html: downloadBtns() };
}

/* ---- Command engine: ek-ek command samajhna aur jawab dena ---- */
function runClause(raw) {
  const s = " " + raw.toLowerCase().trim() + " ";
  const num = (re) => {
    const m = s.match(re);
    return m ? +m[1] : null;
  };
  const p = periodOf(s);
  const custIn = findCustIn(s),
    supIn = findSupplierIn(s),
    prodIn = findProduct(s);

  /* ===== help / greeting / navigation ===== */
  if (
    /help|kya kar sakte|kya kya kar|commands? (batao|dikhao|list)|sab commands|मदद|क्या कर सकते|कमांड|મદદ|શું કરી શકો|કમાન્ડ/.test(
      s,
    )
  )
    return { text: HELP_TEXT[S.lang] };
  if (
    /^\s*(hi|hello|hey|namaste|namaskar|नमस्ते|નમસ્તે|kem cho|kaise ho)[\s!?.]*$/.test(
      s,
    )
  )
    return {
      text: 'Namaste bhai! 🙏 Bolo kya karna hai — bill, history, CA report, sale, udhaar, kuch bhi.\n• "CA ki report do" · "Kitne products hain?" · "Pichhle bills dikhao" · "Kal ki sale kitni thi?"',
    };
  const navM = s.match(
    /\b(home|dashboard|stock|bill|billing|udhaar|business|ai report)\b[^.]*\b(kholo|open|par jao|pe jao|le jao|खोलो|ખોલો)\b/,
  );
  if (navM) {
    const tab = {
      home: "home",
      dashboard: "home",
      stock: "stock",
      bill: "bill",
      billing: "bill",
      udhaar: "udhaar",
      business: "business",
      "ai report": "ai",
    }[navM[1]];
    if (typeof go === "function") go(tab);
    closeChat();
    return { text: `✓ ${navM[1]} khul gaya bhai.` };
  }

  /* ===== CA report / hisaab summary / GST ===== */
  if (
    /\bca\b|accountant|chartered|tax report|सीए|સીએ/.test(s) &&
    /report|hisaab|रिपोर्ट|હિસાબ|રિપોર્ટ|do|batao|dikhao|give|આપો|दो/.test(
      s,
    )
  )
    return summaryReport(p, "CA Report");
  if (
    /(mahine|hafte|kal|aaj) ka hisaab|hisaab kitab|month(ly)? (account|summary)|महीने का हिसाब|हफ़्ते का हिसाब|મહિનાનો હિસાબ|અઠવાડિયાનો હિસાબ/.test(
      s,
    ) &&
    !custIn
  )
    return summaryReport(p || periodOf(" is mahine "), "Pura hisaab");
  if (/gst report|gst kitna|gst batao|जीएसटी|જીએસટી/.test(s)) {
    const bs = billsIn(p),
      g = bs.reduce((x, b) => x + (b.gst || 0), 0);
    if (!g)
      return {
        text: `🧾 ${periodLabel(p)} GST wala bill nahi bana, isliye GST ${rs(0)} hai. Bolo "2 Maggi ka bill GST ke saath" to GST lagake bill bana dunga.`,
        html: downloadBtns(),
      };
    const rows = {};
    bs.forEach((b) => {
      if (!b.gst) return;
      b.items.forEach((l) => {
        const pr = S.products.find((x) => x.id === l.pid);
        const r = pr ? pr.gst : 0;
        const o = (rows[r] = rows[r] || { sale: 0, gst: 0 });
        o.sale += l.amount;
        o.gst += Math.round((l.amount * r) / 100);
      });
    });
    return {
      text: `🧾 GST report — ${periodLabel(p)}: GST bills me laga hai ${rs(g)} (CGST ${rs(g / 2)} + SGST ${rs(g / 2)}).`,
      html:
        miniTable(
          "Rate wise GST",
          ["GST %", "Sale", "GST"],
          Object.entries(rows).map(
            ([r, o]) =>
              `<tr><td>${r}%</td><td class="num">${rs(o.sale)}</td><td class="num">${rs(o.gst)}</td></tr>`,
          ),
        ) + downloadBtns(),
    };
  }

  /* ===== morning / forecast / reorder / expiry ===== */
  if (
    /subah ke kaam|aaj ke kaam|morning|dukaan khol|सुबह के काम|સવારના કામ/.test(
      s,
    )
  ) {
    const tasks = morningTasks().filter((x) => !doneTasks.has(x.id));
    return {
      text: tasks.length
        ? "🌅 Subah ke kaam — pehle ye niptao bhai:\n\n" +
          tasks
            .slice(0, 6)
            .map(
              (x, i) =>
                i + 1 + ". " + x.ic + " " + x.title + "\n   " + x.sub,
            )
            .join("\n")
        : "🌅 Sab set hai bhai ✓ — na udhaar atka, na stock kam. Chai piyo aur bill banao.",
    };
  }
  if (
    /forecast|kal kitna stock|kal ka stock|kal lagega|tomorrow.*stock|कल कितना स्टॉक|કાલે કેટલો સ્ટોક|આવતીકાલે.*સ્ટોક/.test(
      s,
    )
  ) {
    const rows = forecastRows().slice(0, 6);
    return {
      text: "🔮 Kal ka stock forecast (pichhle 7 din ki bikri se):",
      html:
        miniTable(
          "",
          [
            "Product",
            "Roz bikri",
            "Stock",
            "Kal lagega",
            "Din chalega",
          ],
          rows.map(
            (r) =>
              `<tr><td>${esc(r.p.name)}</td><td class="num">${r.avg.toFixed(1)}</td><td class="num">${r.p.stock}</td><td class="num"><b>${r.tomorrow}</b></td><td class="num">${Math.floor(r.cover)} din</td></tr>`,
          ),
        ) +
        `<p style="margin:9px 0 0">${rows.length && rows[0].cover < 8 ? "⚠️ <b>" + esc(rows[0].p.name) + "</b> sabse pehle khatam hoga — pehle wahi mangwao." : "Stock ki haalat theek hai ✓"}</p>`,
    };
  }
  if (
    /kya mangwana|reorder|mangwana hai|what should i order|what to order|क्या मंगवाना|શું મંગાવવું/.test(
      s,
    )
  ) {
    const low = lowStock();
    return {
      text: low.length
        ? "🛒 Ye mangwana hai:\n" +
          low
            .map(
              (pr) =>
                `• ${pr.name} — sirf ${pr.stock} ${pr.unit} bacha, ${Math.max(10, pr.low * 3 - pr.stock)} mangwao`,
            )
            .join("\n") +
          "\n\nBolo 'Maggi ke 20 pack aaye' to stock khud badha dunga."
        : "🛒 Sab stock theek hai, kuch mangwane ki zaroorat nahi ✓",
    };
  }
  if (/expiry|kharab hone|एक्सपायरी|એક્સપાયરી/.test(s)) {
    const expired = S.products.filter(
      (pr) =>
        pr.expiry &&
        pr.stock > 0 &&
        new Date(pr.expiry) < startOfDay(new Date()),
    );
    const ex = S.products.filter(
      (pr) =>
        pr.expiry &&
        pr.stock > 0 &&
        new Date(pr.expiry) - Date.now() < 30 * DAYMS &&
        new Date(pr.expiry) >= startOfDay(new Date()),
    );
    if (!expired.length && !ex.length)
      return { text: "⏳ Koi expiry risk nahi hai ✓" };
    return {
      text:
        "⏳ Expiry report:" +
        (expired.length
          ? "\n🚨 Expiry ho gaya:\n" +
            expired
              .map(
                (pr) =>
                  `• ${pr.name} — ${pr.stock} ${pr.unit}, expiry ${fmtDate(pr.expiry)}`,
              )
              .join("\n")
          : "") +
        (ex.length
          ? "\n⚠️ Expiry ke paas:\n" +
            ex
              .map(
                (pr) =>
                  `• ${pr.name} — ${pr.stock} ${pr.unit}, expiry ${fmtDate(pr.expiry)}`,
              )
              .join("\n")
          : ""),
    };
  }

  /* ===== HISTORY family ===== */
  const wantsHistory =
    /history|इतिहास|हिस्ट्री|હિસ્ટરી|kab kab|कब कब|ક્યારે ક્યારે|pichhle|pichhla|purane|recent|last|aakhri|पिछले|पिछला|આખરી|છેલ્લા|છેલ્લું/.test(
      s,
    );
  if (
    /payment history|kisne payment|payment kisne|भुगतान इतिहास|ચુકવણી હિસ્ટરી|કોણે ચુકવણી/.test(
      s,
    )
  ) {
    const pays = S.entries
      .filter((e) => e.kind === "payment" && inPeriod(e.date, p))
      .slice()
      .reverse();
    if (!pays.length)
      return { text: `💵 ${periodLabel(p)} koi payment nahi mila.` };
    return {
      text: `💵 Payment history — ${periodLabel(p)}: kul ${rs(pays.reduce((x, e) => x + e.amount, 0))} mila (${pays.length} payments).`,
      html: miniTable(
        "",
        ["Date", "Customer", "Amount"],
        pays.slice(0, 10).map((e) => {
          const c = S.customers.find((x) => x.id === e.custId);
          return `<tr><td>${fmtDate(e.date)}</td><td>${esc(c ? c.name : "—")}</td><td class="num">${rs(e.amount)}</td></tr>`;
        }),
      ),
    };
  }
  if (/udhaar history|उधार इतिहास|ઉધાર હિસ્ટરી/.test(s) && !custIn) {
    const credits = S.entries
      .filter((e) => e.kind === "credit" && inPeriod(e.date, p))
      .slice()
      .reverse();
    if (!credits.length)
      return {
        text: `📒 ${periodLabel(p)} koi udhaar entry nahi hai.`,
      };
    return {
      text: `📒 Udhaar history — ${periodLabel(p)}: kul ${rs(credits.reduce((x, e) => x + e.amount, 0))} udhaar diya (${credits.length} entries). Abhi kul baki ${rs(totalUdhaar())}.`,
      html: miniTable(
        "",
        ["Date", "Customer", "Amount"],
        credits.slice(0, 10).map((e) => {
          const c = S.customers.find((x) => x.id === e.custId);
          return `<tr><td>${fmtDate(e.date)}</td><td>${esc(c ? c.name : "—")}</td><td class="num">${rs(e.amount)}</td></tr>`;
        }),
      ),
    };
  }
  if (/kharcha history|kharch history|खर्च इतिहास|ખર્ચ હિસ્ટરી/.test(s)) {
    const ex = expensesIn(p).slice().reverse();
    if (!ex.length)
      return {
        text: `💸 ${periodLabel(p)} koi kharcha nahi likha hai.`,
      };
    return {
      text: `💸 Kharcha history — ${periodLabel(p)}: kul kharcha ${rs(ex.reduce((x, e) => x + e.amount, 0))}.`,
      html: miniTable(
        "",
        ["Date", "Kharcha", "Amount"],
        ex
          .slice(0, 10)
          .map(
            (e) =>
              `<tr><td>${fmtDate(e.date)}</td><td>${esc(e.title)}</td><td class="num">${rs(e.amount)}</td></tr>`,
          ),
      ),
    };
  }
  if (
    /purchase history|kharid history|खरीद इतिहास|ખરીદી હિસ્ટરી/.test(s)
  ) {
    const pus = S.purchases
      .filter((pu) => inPeriod(pu.date, p))
      .slice()
      .reverse();
    if (!pus.length)
      return {
        text: `🚚 ${periodLabel(p)} koi purchase order nahi hai.`,
      };
    return {
      text: `🚚 Purchase history — ${periodLabel(p)}: kul ${rs(pus.reduce((x, pu) => x + pu.total, 0))} ke ${pus.length} orders.`,
      html: miniTable(
        "",
        ["Date", "Supplier", "Items", "Total"],
        pus
          .slice(0, 10)
          .map(
            (pu) =>
              `<tr><td>${fmtDate(pu.date)}</td><td>${esc(pu.supplier)}</td><td>${esc(pu.pname)} × ${pu.qty}</td><td class="num">${rs(pu.total)}</td></tr>`,
          ),
      ),
    };
  }
  /* customer history: "<name> ki history / ka hisaab / ne kya liya / ke bills" */
  if (
    custIn &&
    (wantsHistory ||
      /hisaab|kya liya|kya kharida|ke bills|ka khata|हिसाब|ખાતું|હિસાબ|શું લીધું/.test(
        s,
      ))
  ) {
    const c = custIn,
      cb = S.bills.filter(
        (b) => b.custId === c.id || b.customer === c.name,
      );
    const ce = S.entries
      .filter((e) => e.custId === c.id)
      .slice()
      .reverse();
    const credit = ce
      .filter((e) => e.kind === "credit")
      .reduce((x, e) => x + e.amount, 0);
    const paid = ce
      .filter((e) => e.kind === "payment")
      .reduce((x, e) => x + e.amount, 0);
    const info = udhaarInfo(c.id);
    let text = `📒 ${c.name} ki history:\nKul kharid ${rs(saleOf(cb))} (${cb.length} bills) · Kul udhaar liya ${rs(credit)} · Kul payment diya ${rs(paid)}\nAbhi baki ${rs(info.bal)}${info.bal > 0 ? " (" + info.age + " din se atka, due " + fmtDate(info.due) + ")" : " — khata clear ✓"}`;
    if (!cb.length && !ce.length)
      text += `\nAbhi tak koi bill ya khata entry nahi hai.`;
    return {
      text,
      html:
        (ce.length
          ? miniTable(
              "Khata entries",
              ["Date", "Type", "Amount"],
              ce
                .slice(0, 8)
                .map(
                  (e) =>
                    `<tr><td>${fmtDate(e.date)}</td><td>${e.kind === "credit" ? "📒 Udhaar" : "💵 Payment"}</td><td class="num">${e.kind === "credit" ? "+" : "−"}${rs(e.amount)}</td></tr>`,
                ),
            )
          : "") +
        (cb.length ? billTable(cb.slice().reverse().slice(0, 5)) : ""),
    };
  }
  /* product history: "<product> kab kab bika / ki history / kitna bika" */
  if (
    prodIn &&
    (wantsHistory ||
      /kitna bika|kitni biki|kab bika|how much sold|कितना बिका|કેટલું વેચાયું/.test(
        s,
      )) &&
    !/bill banao|bill bana|order/.test(s)
  ) {
    const pr = prodIn,
      sales = [];
    S.bills.forEach((b) =>
      b.items.forEach((l) => {
        if (l.pid === pr.id) sales.push({ b, l });
      }),
    );
    sales.sort((a, b) => new Date(b.b.date) - new Date(a.b.date));
    const tq = sales.reduce((x, y) => x + y.l.qty, 0),
      ta = sales.reduce((x, y) => x + y.l.amount, 0);
    if (!sales.length)
      return {
        text: `📦 ${pr.name} abhi tak bilkul nahi bika. Abhi stock ${pr.stock} ${pr.unit}, price ${rs(pr.sell)}.`,
      };
    return {
      text: `📦 ${pr.name} ki history:\nKul bika ${tq} ${pr.unit} · Kul sale ${rs(ta)} · Aakhri baar bika ${fmtDate(sales[0].b.date)}\nAbhi stock ${pr.stock} ${pr.unit} · Price ${rs(pr.sell)} · Per piece munafa ${rs(pr.sell - pr.cost)}`,
      html: miniTable(
        "Recent sale",
        ["Date", "Customer", "Qty", "Amount"],
        sales
          .slice(0, 8)
          .map(
            ({ b, l }) =>
              `<tr><td>${fmtDate(b.date)}</td><td>${esc(b.customer)}</td><td class="num">${l.qty}</td><td class="num">${rs(l.amount)}</td></tr>`,
          ),
      ),
    };
  }
  /* bill history / generic history */
  if (
    !/aakhri bill|last bill|आखिरी बिल|છેલ્લું બિલ/.test(s) &&
    /bills? (dikhao|history|batao)|pichhle bills|purane bills|recent bills|bill history|aaj ke bills|kal ke bills|पिछले बिल|બિલ બતાવો|છેલ્લા બિલ/.test(
      s,
    )
  ) {
    const bs = billsIn(p).slice().reverse();
    const n = num(/last\s*(\d+)|pichhle\s*(\d+)|(\d+)\s*bills/) || 8;
    if (!bs.length)
      return { text: `🧾 ${periodLabel(p)} koi bill nahi bana.` };
    return {
      text: `🧾 ${periodLabel(p)} ke bills — kul ${bs.length} bills, sale ${rs(saleOf(bs))}. ${bs.length > n ? "Aakhri " + n + " dikha raha hun:" : ""}`,
      html: billTable(bs.slice(0, n)),
    };
  }
  if (/\bhistory\b|इतिहास|हिस्ट्री|હિસ્ટરી/.test(s)) {
    const events = [];
    S.bills.forEach((b) =>
      events.push({
        date: b.date,
        label: "🧾 Bill #" + b.no + " — " + b.customer,
        amt: b.total,
      }),
    );
    S.entries.forEach((e) => {
      const c = S.customers.find((x) => x.id === e.custId);
      events.push({
        date: e.date,
        label:
          (e.kind === "credit" ? "📒 Udhaar — " : "💵 Payment — ") +
          (c ? c.name : ""),
        amt: e.kind === "credit" ? e.amount : -e.amount,
      });
    });
    S.expenses.forEach((e) =>
      events.push({
        date: e.date,
        label: "💸 Kharcha — " + e.title,
        amt: -e.amount,
      }),
    );
    events.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (!events.length)
      return {
        text: "🕘 History khaali hai — abhi koi bill ya entry nahi bani.",
      };
    return {
      text: `🕘 History — aakhri ${Math.min(10, events.length)} kaam:`,
      html:
        miniTable(
          "",
          ["Date", "Kaam", "Amount"],
          events
            .slice(0, 10)
            .map(
              (e) =>
                `<tr><td>${fmtDate(e.date)}</td><td>${esc(e.label)}</td><td class="num">${e.amt < 0 ? "−" : ""}${rs(Math.abs(e.amt))}</td></tr>`,
            ),
        ) +
        `<p style="margin:9px 0 0">Kisi ek ki history chahiye to bolo — "Ramesh ki history", "Maggi kab kab bika", "Pichhle bills dikhao".</p>`,
    };
  }

  /* ===== bill lookup / cancel ===== */
  const billNoM = s.match(/bill\s*#?\s*(?:number|no\.?)?\s*(\d{3,})/);
  if (
    /bill.*(cancel|return|hatao|delete)|cancel.*bill|बिल.*रद्द|બિલ.*રદ/.test(
      s,
    )
  ) {
    const b = billNoM
      ? S.bills.find((x) => x.no === +billNoM[1])
      : S.bills[S.bills.length - 1];
    if (!b)
      return {
        text: '🧾 Aisa bill nahi mila bhai. Bolo "pichhle bills dikhao" to list de dunga.',
      };
    b.items.forEach((l) => {
      const pr = S.products.find((x) => x.id === l.pid);
      if (pr) pr.stock += l.qty;
    });
    if (b.mode === "udhaar" && b.custId) {
      let idx = S.entries.findIndex(
        (e) =>
          e.custId === b.custId &&
          e.kind === "credit" &&
          e.note === "Bill #" + b.no,
      );
      if (idx < 0)
        idx = S.entries.findIndex(
          (e) =>
            e.custId === b.custId &&
            e.kind === "credit" &&
            e.amount === b.total,
        );
      if (idx >= 0) S.entries.splice(idx, 1);
    }
    S.bills = S.bills.filter((x) => x.id !== b.id);
    return {
      text: `↩ Bill #${b.no} (${rs(b.total)}, ${b.customer}) cancel ho gaya. Stock wapas badha diya${b.mode === "udhaar" ? " aur udhaar khate se entry hata di" : ""}. Galti ho gayi ho to "Undo karo" bolna.`,
      steps: ["Bill cancel kiya", "Stock wapas badha diya"],
    };
  }
  if (billNoM || /aakhri bill|last bill|आखिरी बिल|છેલ્લું બિલ/.test(s)) {
    const b = billNoM
      ? S.bills.find((x) => x.no === +billNoM[1])
      : S.bills[S.bills.length - 1];
    if (!b)
      return {
        text: '🧾 Aisa bill nahi mila bhai. Bolo "pichhle bills dikhao" to list de dunga.',
      };
    return {
      text: `🧾 Bill #${b.no} — ${fmtDate(b.date)}, ${b.customer}, ${b.mode.toUpperCase()}:`,
      receipt: b,
    };
  }

  /* ===== counts: kitne products / customers / bills ===== */
  if (
    /kitne products|kitni products|total products|how many products|products kitne|कितने प्रोडक्ट|કેટલી પ્રોડક્ટ|કેટલા પ્રોડક્ટ|પ્રોડક્ટ કેટલી/.test(
      s,
    )
  ) {
    const cats = {};
    S.products.forEach(
      (pr) => (cats[pr.cat] = (cats[pr.cat] || 0) + 1),
    );
    const units = S.products.reduce((x, pr) => x + pr.stock, 0);
    const stockCost = S.products.reduce(
      (x, pr) => x + pr.stock * pr.cost,
      0,
    );
    const out = S.products.filter((pr) => pr.stock === 0),
      low = lowStock().filter((pr) => pr.stock > 0);
    return {
      text: `📦 Kul products ${S.products.length} (${Object.keys(cats).length} categories me).\nKul units stock me ${units} · Stock ki keemat (abhi) ${rs(stockValue())} · Lagat ke hisaab se ${rs(stockCost)}\nLow stock items ${low.length} · Khatam ho gaye items ${out.length}${out.length ? " (" + out.map((pr) => pr.name).join(", ") + ")" : ""}`,
      html: miniTable(
        "Category wise stock",
        ["Category", "Products"],
        Object.entries(cats)
          .sort((a, b) => b[1] - a[1])
          .map(
            ([c, n]) =>
              `<tr><td>${esc(c)}</td><td class="num">${n}</td></tr>`,
          ),
      ),
    };
  }
  if (
    /kitne customers|total customers|how many customers|customers kitne|कितने ग्राहक|કેટલા ગ્રાહક/.test(
      s,
    )
  ) {
    const withDue = S.customers.filter((c) => balance(c.id) > 0);
    return {
      text: `👥 Kul customers ${S.customers.length} hain. ${withDue.length} customers ka udhaar baki hai — kul ${rs(totalUdhaar())}.`,
      html: miniTable(
        "",
        ["Customer", "Baki"],
        S.customers.map(
          (c) =>
            `<tr><td>${esc(c.name)}</td><td class="num">${rs(Math.max(0, balance(c.id)))}</td></tr>`,
        ),
      ),
    };
  }
  if (
    /kitne bills|total bills|how many bills|bills kitne|कितने बिल|કેટલા બિલ/.test(
      s,
    )
  ) {
    const bs = billsIn(p);
    return {
      text: `🧾 ${periodLabel(p)} kul bills ${bs.length} bane hain, sale ${rs(saleOf(bs))}, average bill ${rs(bs.length ? saleOf(bs) / bs.length : 0)}.`,
    };
  }
  if (
    /kitne suppliers|total suppliers|suppliers kitne|कितने सप्लायर|કેટલા સપ્લાયર/.test(
      s,
    ) ||
    /^ suppliers? (dikhao|batao|list)/.test(s)
  ) {
    return {
      text: `🚚 Kul suppliers ${S.suppliers.length} hain.`,
      html: miniTable(
        "",
        ["Supplier", "Orders", "Kul kharid"],
        S.suppliers.map((sup) => {
          const pus = S.purchases.filter(
            (pu) => pu.supplier === sup.name,
          );
          return `<tr><td>${esc(sup.name)}</td><td class="num">${pus.length}</td><td class="num">${rs(pus.reduce((x, pu) => x + pu.total, 0))}</td></tr>`;
        }),
      ),
    };
  }
  if (
    /category wise|category-wise|kis category|श्रेणी अनुसार|કેટેગરી મુજબ/.test(
      s,
    )
  ) {
    const cats = {};
    S.products.forEach((pr) => {
      const o = (cats[pr.cat] = cats[pr.cat] || {
        n: 0,
        units: 0,
        val: 0,
      });
      o.n++;
      o.units += pr.stock;
      o.val += pr.stock * pr.sell;
    });
    return {
      text: "📦 Category wise stock:",
      html: miniTable(
        "",
        ["Category", "Products", "Units", "Keemat"],
        Object.entries(cats)
          .sort((a, b) => b[1].val - a[1].val)
          .map(
            ([c, o]) =>
              `<tr><td>${esc(c)}</td><td class="num">${o.n}</td><td class="num">${o.units}</td><td class="num">${rs(o.val)}</td></tr>`,
          ),
      ),
    };
  }
  if (
    /khatam ho gaya|khatam items|out of stock|stock khatam|खत्म हो गया|પૂરું થઈ ગયું|સ્ટોક પૂરો/.test(
      s,
    ) &&
    !/bill/.test(s)
  ) {
    const out = S.products.filter((pr) => pr.stock === 0);
    return {
      text: out.length
        ? "🚨 Khatam ho gaye items:\n" +
          out.map((pr) => `• ${pr.name}`).join("\n") +
          "\nBolo 'Maggi ke 20 pack aaye' to stock badha dunga."
        : "✓ Koi item khatam nahi hai — sab me stock hai.",
    };
  }
  if (/sabse mehenga|most expensive|सबसे महंगा|સૌથી મોંઘી/.test(s)) {
    const pr = [...S.products].sort((a, b) => b.sell - a.sell)[0];
    return {
      text: pr
        ? `💎 Sabse mehenga product: ${pr.name} — ${rs(pr.sell)}, stock ${pr.stock} ${pr.unit}.`
        : "📦 Abhi koi product nahi hai.",
    };
  }
  if (/sabse sasta|cheapest|सबसे सस्ता|સૌથી સસ્તી/.test(s)) {
    const pr = [...S.products].sort((a, b) => a.sell - b.sell)[0];
    return {
      text: pr
        ? `💎 Sabse sasta product: ${pr.name} — ${rs(pr.sell)}, stock ${pr.stock} ${pr.unit}.`
        : "📦 Abhi koi product nahi hai.",
    };
  }
  if (
    /sabse zyada stock|highest stock|सबसे ज़्यादा स्टॉक|સૌથી વધુ સ્ટોક/.test(
      s,
    )
  ) {
    const rows = [...S.products]
      .sort((a, b) => b.stock - a.stock)
      .slice(0, 5);
    return {
      text: "📦 Sabse zyada stock wale:",
      html: miniTable(
        "",
        ["Product", "Stock", "Keemat"],
        rows.map(
          (pr) =>
            `<tr><td>${esc(pr.name)}</td><td class="num">${pr.stock} ${pr.unit}</td><td class="num">${rs(pr.stock * pr.sell)}</td></tr>`,
        ),
      ),
    };
  }

  /* ===== product info: price / stock / margin ===== */
  if (
    prodIn &&
    /price|daam|rate|kitne ka|kitne ki|stock kitna|kitna stock|kitna bacha|margin|munafa|barcode|gst kitna|कीमत|कितने का|स्टॉक कितना|કિંમત|કેટલાનું|સ્ટોક કેટલો/.test(
      s,
    ) &&
    !/bill|order|likho|aaye|badha|kar do|add|naya|बिल|બિલ/.test(s)
  ) {
    const pr = prodIn,
      margin = pr.sell
        ? Math.round(((pr.sell - pr.cost) / pr.sell) * 100)
        : 0;
    return {
      text: `📦 ${pr.name}\nPrice ${rs(pr.sell)} · Lagat ${rs(pr.cost)} · Per piece munafa ${rs(pr.sell - pr.cost)} (margin ${margin}%)\nAbhi stock ${pr.stock} ${pr.unit}${pr.stock <= pr.low ? " ⚠️ low stock" : ""}${pr.gst ? " · GST " + pr.gst + "%" : ""}${pr.expiry ? " · Expiry " + fmtDate(pr.expiry) : ""}${pr.barcode ? "\nBarcode " + pr.barcode : ""}`,
    };
  }

  /* ===== top / slow / best / compare ===== */
  if (
    /table analysis|pura analysis|analysis dikhao|टेबल विश्लेषण|ટેબલ વિશ્લેષણ/.test(
      s,
    )
  ) {
    const bs = billsIn(p),
      rows = Object.entries(soldMap(bs))
        .sort((a, b) => b[1].a - a[1].a)
        .slice(0, 5)
        .map(
          ([n, o]) =>
            `<tr><td>${esc(n)}</td><td class="num">${o.q}</td><td class="num">${rs(o.a)}</td></tr>`,
        );
    return {
      text: `📊 Ye raha table analysis — ${periodLabel(p)} sabse zyada bikne wale products:`,
      html:
        miniTable("Top Products", ["Product", "Qty", "Sale"], rows) +
        `<p style="margin:9px 0 0">${periodLabel(p)} sale <b>${rs(saleOf(bs))}</b> · Udhaar baki <b>${rs(totalUdhaar())}</b> · Low stock <b>${lowStock().length} items</b>. Puri report AI Report tab me hai.</p>`,
    };
  }
  if (
    /top products|sabse zyada bik|sabse zyada bika|best seller|शीर्ष प्रोडक्ट|ટોચની પ્રોડક્ટ|સૌથી વધુ વેચા/.test(
      s,
    )
  ) {
    const bs = billsIn(p),
      rows = Object.entries(soldMap(bs))
        .sort((a, b) => b[1].q - a[1].q)
        .slice(0, 6);
    if (!rows.length)
      return { text: `🏆 ${periodLabel(p)} abhi koi bikri nahi hui.` };
    return {
      text: `🏆 Sabse zyada bikne wala: ${rows[0][0]} (${rows[0][1].q} units, ${rs(rows[0][1].a)}) — ${periodLabel(p)}.`,
      html: miniTable(
        "Top Products",
        ["Product", "Units bikey", "Sale"],
        rows.map(
          ([n, o]) =>
            `<tr><td>${esc(n)}</td><td class="num">${o.q}</td><td class="num">${rs(o.a)}</td></tr>`,
        ),
      ),
    };
  }
  if (
    /nahi bik|kam bik|slow|dead stock|band pada|नहीं बिक|ઓછું વેચા|વેચાતું નથી/.test(
      s,
    )
  ) {
    const sold = soldMap(S.bills);
    const never = S.products.filter((pr) => !sold[pr.name]);
    const slow = Object.entries(sold)
      .sort((a, b) => a[1].q - b[1].q)
      .slice(0, 3);
    return {
      text:
        "🐢 Sabse kam bikne wala hisaab:" +
        (never.length
          ? "\nBilkul nahi bika: " +
            never
              .map(
                (pr) =>
                  `${pr.name} (stock ${pr.stock} ${pr.unit}, keemat ${rs(pr.stock * pr.sell)})`,
              )
              .join(", ")
          : "") +
        (slow.length
          ? "\nSabse kam bika: " +
            slow.map(([n, o]) => `${n} — sirf ${o.q} units`).join(", ")
          : "") +
        "\nInpe chhota offer lagao ya counter ke paas rakho, paisa atka hua hai.",
    };
  }
  if (
    /sabse zyada munafa|sabse zyada profit|most profitable|સૌથી વધુ નફો/.test(
      s,
    ) &&
    /product|item|wala|wali|kaunsa|कौनसा|કયું/.test(s)
  ) {
    const rows = Object.entries(soldMap(billsIn(p)))
      .sort((a, b) => b[1].pr - a[1].pr)
      .slice(0, 5);
    if (!rows.length)
      return {
        text: `💰 ${periodLabel(p)} abhi bikri nahi hui, munafa ${rs(0)}.`,
      };
    return {
      text: `💰 Sabse zyada munafa dene wala: ${rows[0][0]} — ${rs(rows[0][1].pr)} munafa (${periodLabel(p)}).`,
      html: miniTable(
        "",
        ["Product", "Qty", "Munafa"],
        rows.map(
          ([n, o]) =>
            `<tr><td>${esc(n)}</td><td class="num">${o.q}</td><td class="num">${rs(o.pr)}</td></tr>`,
        ),
      ),
    };
  }
  if (
    /sabse bada customer|sabse zyada kharid|top customer|best customer|biggest customer|सबसे बड़ा ग्राहक|સૌથી મોટો ગ્રાહક/.test(
      s,
    )
  ) {
    const m = {};
    S.bills.forEach((b) => {
      if (b.customer === "Walk-in Customer") return;
      const o = (m[b.customer] = m[b.customer] || { a: 0, n: 0 });
      o.a += b.total;
      o.n++;
    });
    const rows = Object.entries(m)
      .sort((a, b) => b[1].a - a[1].a)
      .slice(0, 5);
    if (!rows.length)
      return {
        text: "👥 Abhi kisi customer ke naam ka bill nahi bana.",
      };
    return {
      text: `👑 Sabse bada customer: ${rows[0][0]} — kul kharid ${rs(rows[0][1].a)} (${rows[0][1].n} bills).`,
      html: miniTable(
        "",
        ["Customer", "Bills", "Kul kharid"],
        rows.map(
          ([n, o]) =>
            `<tr><td>${esc(n)}</td><td class="num">${o.n}</td><td class="num">${rs(o.a)}</td></tr>`,
        ),
      ),
    };
  }
  if (
    /sabse zyada sale kis din|best day|kis din sabse|किस दिन सबसे|કયા દિવસે સૌથી/.test(
      s,
    )
  ) {
    const m = {};
    S.bills.forEach((b) => {
      const k = new Date(b.date).toDateString();
      m[k] = (m[k] || 0) + b.total;
    });
    const rows = Object.entries(m)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    if (!rows.length) return { text: "📈 Abhi koi bill nahi bana." };
    return {
      text: `📈 Sabse zyada sale wala din: ${fmtDate(rows[0][0])} — ${rs(rows[0][1])}.`,
      html: miniTable(
        "",
        ["Date", "Sale"],
        rows.map(
          ([d, v]) =>
            `<tr><td>${fmtDate(d)}</td><td class="num">${rs(v)}</td></tr>`,
        ),
      ),
    };
  }
  if (
    /kal se (zyada|kam)|sale badhi|sale ghati|compare|तुलना|સરખામણી|ગઈકાલ કરતાં/.test(
      s,
    )
  ) {
    const today = billsOn(new Date()),
      yest = billsOn(daysAgo(1));
    const ts = saleOf(today),
      ys = saleOf(yest),
      diff = ts - ys;
    return {
      text: `📊 Aaj ki sale ${rs(ts)} (${today.length} bills), kal ki sale ${rs(ys)} (${yest.length} bills).\nAaj kal se ${diff >= 0 ? "zyada" : "kam"} hai — ${rs(Math.abs(diff))} ka farak${ys ? " (" + Math.abs(Math.round((diff / ys) * 100)) + "%)" : ""}.`,
    };
  }

  /* ===== sale / profit / net / average / split / target ===== */
  if (
    /payment split|cash upi kitna|cash kitna|upi kitna|भुगतान विभाजन|ચુકવણી વિભાજન|કેશ કેટલું/.test(
      s,
    )
  ) {
    const bs = billsIn(p),
      m = splitOf(bs);
    return {
      text: `💳 Payment split — ${periodLabel(p)} (kul ${rs(saleOf(bs))}):`,
      html: miniTable(
        "",
        ["Mode", "Amount"],
        [
          ["Cash", m.cash],
          ["UPI", m.upi],
          ["Udhaar", m.udhaar],
        ].map(
          ([a, v]) =>
            `<tr><td>${a}</td><td class="num">${rs(v)}</td></tr>`,
        ),
      ),
    };
  }
  if (/average bill|avg bill|औसत बिल|સરેરાશ બિલ/.test(s)) {
    const bs = billsIn(p);
    return {
      text: `🧾 ${periodLabel(p)} average bill ${rs(bs.length ? saleOf(bs) / bs.length : 0)} hai (${bs.length} bills, kul sale ${rs(saleOf(bs))}).`,
    };
  }
  if (/net munafa|net profit|शुद्ध मुनाफ़ा|ચોખ્ખો નફો/.test(s)) {
    const bs = billsIn(p),
      prof = profitOf(bs),
      exp = expensesIn(p).reduce((x, e) => x + e.amount, 0);
    return {
      text: `💰 ${periodLabel(p)} net munafa ${rsS(prof - exp)} hai — andazan munafa ${rs(prof)} minus kul kharcha ${rs(exp)}.`,
    };
  }
  if (
    /target/.test(s) &&
    /kitna|bacha|pura|hua|कितना|કેટલો|બાકી/.test(s) &&
    !/kar do|set|rakho/.test(s)
  ) {
    const ts = saleOf(billsOn(new Date())),
      target = S.settings.target || 5000;
    return {
      text:
        ts >= target
          ? `🎯 Target pura ho gaya bhai! Aaj ki sale ${rs(ts)}, target ${rs(target)} tha — ${Math.round((ts / target) * 100)}% ho gaya.`
          : `🎯 Aaj ka target ${rs(target)} hai, sale ${rs(ts)} hui (${Math.round((ts / target) * 100)}%). Target baki hai ${rs(target - ts)}.`,
    };
  }
  if (
    /(sale|bikri|बिक्री|વેચાણ)/.test(s) &&
    (/kitni|kitna|batao|hai|thi|hua|how much|what|was|show|tell|कितनी|कितना|કેટલું|કેટલી/.test(
      s,
    ) ||
      p) &&
    !/bill banao|bill bana/.test(s)
  ) {
    const bs = billsIn(p),
      sale = saleOf(bs),
      m = splitOf(bs);
    let text = `📈 ${periodLabel(p)} ki sale ${rs(sale)} (${bs.length} bills). Andazan munafa ${rs(profitOf(bs))}. Average bill ${rs(bs.length ? sale / bs.length : 0)}.`;
    if (bs.length)
      text += `\nCash ${rs(m.cash)} · UPI ${rs(m.upi)} · Udhaar ${rs(m.udhaar)}`;
    if (!p || p.key === "aaj")
      text += `\nTarget ${rs(S.settings.target)} ka ${Math.round((saleOf(billsOn(new Date())) / (S.settings.target || 5000)) * 100)}% ho gaya.`;
    return { text };
  }
  if (
    /profit|munafa|मुनाफ़ा|નફો/.test(s) &&
    /kitna|batao|hai|hua|how much|कितना|કેટલો/.test(s)
  ) {
    const bs = billsIn(p);
    return {
      text: `💰 ${periodLabel(p)} ka andazan munafa ${rs(profitOf(bs))} hai (sale ${rs(saleOf(bs))}, ${bs.length} bills). Kharcha katke net munafa ${rsS(profitOf(bs) - expensesIn(p).reduce((x, e) => x + e.amount, 0))}.`,
    };
  }

  /* ===== udhaar queries ===== */
  if (
    /aaj due|aaj kis ka|due aaj|aaj payment lena|आज देय|આજે મુદત|આજે કોનું/.test(
      s,
    )
  ) {
    const dueToday = S.customers
      .map((c) => ({ c, info: udhaarInfo(c.id) }))
      .filter(
        (x) =>
          x.info.bal > 0 &&
          x.info.due &&
          new Date(x.info.due) <=
            new Date(startOfDay(new Date()).getTime() + DAYMS),
      );
    return {
      text: dueToday.length
        ? "📒 Aaj due hai — inse paisa lena hai:\n" +
          dueToday
            .map(
              ({ c, info }) =>
                `• ${c.name} — ${rs(info.bal)} (${info.age} din se atka)`,
            )
            .join("\n")
        : "📒 Aaj koi due nahi hai bhai ✓",
    };
  }
  if (
    /sabse zyada baki|sabse zyada udhaar|highest pending|सबसे ज़्यादा बाकी|સૌથી વધુ બાકી/.test(
      s,
    )
  ) {
    const rows = S.customers
      .map((c) => ({ c, bal: balance(c.id) }))
      .filter((x) => x.bal > 0)
      .sort((a, b) => b.bal - a.bal);
    return {
      text: rows.length
        ? `📒 Sabse zyada baki: ${rows[0].c.name} — ${rs(rows[0].bal)}. Kul udhaar baki ${rs(totalUdhaar())} (${rows.length} customers).`
        : "📒 Koi udhaar baki nahi hai bhai, sab clear ✓",
    };
  }
  if (
    /kul udhaar|total udhaar|udhaar kitna|total credit|कुल उधार|કુલ ઉધાર|ઉધાર કેટલું/.test(
      s,
    )
  ) {
    const rows = S.customers
      .map((c) => ({ c, bal: balance(c.id) }))
      .filter((x) => x.bal > 0)
      .sort((a, b) => b.bal - a.bal);
    return {
      text: `📒 Kul udhaar baki ${rs(totalUdhaar())} hai (${rows.length} customers ka).`,
      html: rows.length
        ? miniTable(
            "",
            ["Customer", "Baki"],
            rows.map(
              ({ c, bal }) =>
                `<tr><td>${esc(c.name)}</td><td class="num">${rs(bal)}</td></tr>`,
            ),
          )
        : "",
    };
  }
  if (
    /atka|recovery|kis ka paisa|paisa lena|overdue|who has.*credit|who owes|किसका उधार|અટકા|અટકેલું|કોનું ઉધાર/.test(
      s,
    )
  ) {
    const ov = overdueCustomers();
    const all = S.customers
      .map((c) => ({ c, info: udhaarInfo(c.id) }))
      .filter((x) => x.info.bal > 0)
      .sort((a, b) => b.info.age - a.info.age);
    return {
      text: all.length
        ? "📒 Udhaar recovery — sabse purana atka paisa sabse upar:"
        : "📒 Koi udhaar baki nahi hai bhai, sab clear ✓",
      html: all.length
        ? miniTable(
            "",
            ["Customer", "Baki", "Din atka", "Due"],
            all.map(
              ({ c, info }) =>
                `<tr><td>${esc(c.name)}${info.overdue ? " 🔴" : ""}</td><td class="num">${rs(info.bal)}</td><td class="num">${info.age} din</td><td class="num">${fmtDate(info.due)}</td></tr>`,
            ),
          ) +
          `<p style="margin:9px 0 0">Kul baki <b>${rs(totalUdhaar())}</b>${ov.length ? " · Overdue <b>" + rs(ov.reduce((x, y) => x + y.info.bal, 0)) + "</b> (" + ov.length + " customers)" : ""}. Bolo "${esc(all[0].c.name.split(" ")[0])} ko reminder bhejo" to WhatsApp hisaab ready kar dunga.</p>`
        : "",
    };
  }
  const remM =
    raw.match(
      /([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:ko|ને)\s+(?:reminder|hisaab|yaad|યાદ)/i,
    ) ||
    raw.match(/reminder\s+(?:to|for)\s+([A-Za-z]+)/i) ||
    raw.match(
      /([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+को\s+(?:याद|रिमाइंडर)/i,
    );
  if (
    remM ||
    (custIn && /reminder|yaad dilao|યાદ અપાવો|याद दिलाओ/.test(s))
  ) {
    const c = custIn || findCust(remM[1]);
    if (!c)
      return {
        text:
          '"' +
          remM[1] +
          '" naam ka customer nahi mila. Customers: ' +
          custNameList(),
      };
    const info = udhaarInfo(c.id);
    if (info.bal <= 0)
      return {
        text:
          "✓ " +
          c.name +
          " ka khata clear hai, reminder ki zaroorat nahi.",
      };
    return {
      text:
        "💬 " +
        c.name +
        " ka hisaab ready hai — " +
        rs(info.bal) +
        " baki, " +
        info.age +
        " din se atka" +
        (S.settings.upi ? ", UPI pay link bhi hisaab me hai" : "") +
        ". Neeche dabate hi WhatsApp khul jayega:",
      html: `<div style="margin-top:10px"><a class="btn small" href="${waLink(c, statementText(c))}" target="_blank" rel="noopener">💬 WhatsApp pe Hisaab Bhejo — ${rs(info.bal)}</a></div>`,
    };
  }
  if (
    custIn &&
    /(ka number|ka phone|ka mobile|का नंबर|નો નંબર|phone number)/.test(s)
  ) {
    return {
      text: custIn.phone
        ? `📱 ${custIn.name} ka number: ${custIn.phone}`
        : `📱 ${custIn.name} ka number nahi hai — khata me save nahi hua.`,
    };
  }
  const balM =
    s.match(
      /([a-z]+)(?:\s+(?:patel|ben|desai|sharma))?\s+ka\s+(?:kitna\s+)?(?:baki|balance|udhaar\s+kitna)/,
    ) ||
    s.match(/([a-z]+)(?:'s)?\s+(?:pending\s+)?balance/) ||
    s.match(/([a-z]+)\s+का\s+(?:कितना\s+)?(?:बाकी|उधार)/) ||
    s.match(/([a-z]+)\s+નું\s+(?:કેટલું\s+)?(?:બાકી|ઉધાર)/);
  if (
    (balM || (custIn && /baki kitna|kitna baki|balance/.test(s))) &&
    !/bill|order|बिल|બિલ/.test(s)
  ) {
    const c = custIn || findCust(balM[1]);
    if (!c)
      return {
        text: `"${balM[1]}" naam ka customer nahi mila. Customers: ${custNameList()}`,
      };
    const info = udhaarInfo(c.id);
    return {
      text:
        info.bal > 0
          ? `📒 ${c.name} ka baki ${rs(info.bal)} hai (${info.age} din se atka, due ${fmtDate(info.due)}).`
          : `📒 ${c.name} ka khata clear hai, baki ${rs(0)}.`,
    };
  }

  /* ===== supplier / purchase queries ===== */
  if (
    /pending order|samaan aana|order pending|kaunse order|लंबित ऑर्डर|બાકી ઓર્ડર|સામાન આવવાનો/.test(
      s,
    )
  ) {
    const pend = S.purchases.filter((pu) => pu.status === "ordered");
    return {
      text: pend.length
        ? `🚚 ${pend.length} pending orders hain — samaan aana baki hai:`
        : "🚚 Koi pending order nahi hai bhai ✓",
      html: pend.length
        ? miniTable(
            "",
            ["Supplier", "Items", "Total"],
            pend.map(
              (pu) =>
                `<tr><td>${esc(pu.supplier)}</td><td>${esc(pu.pname)} × ${pu.qty}</td><td class="num">${rs(pu.total)}</td></tr>`,
            ),
          )
        : "",
    };
  }
  if (supIn && /kitna|hisaab|liya|orders?|कितना|કેટલું|હિસાબ/.test(s)) {
    const pus = S.purchases.filter((pu) => pu.supplier === supIn.name);
    const pend = pus.filter((pu) => pu.status === "ordered");
    return {
      text: `🚚 ${supIn.name} se kul ${pus.length} orders, kul kharid ${rs(pus.reduce((x, pu) => x + pu.total, 0))}. Pending orders ${pend.length}${pend.length ? " (" + rs(pend.reduce((x, pu) => x + pu.total, 0)) + " ka samaan aana baki hai)" : ""}.`,
      html: pus.length
        ? miniTable(
            "",
            ["Date", "Items", "Total"],
            pus
              .slice()
              .reverse()
              .slice(0, 6)
              .map(
                (pu) =>
                  `<tr><td>${fmtDate(pu.date)}</td><td>${esc(pu.pname)} × ${pu.qty}</td><td class="num">${rs(pu.total)}</td></tr>`,
              ),
          )
        : "",
    };
  }
  if (
    /purchase kitna|kharid kitni|supplier se kitna|खरीद कितनी|ખરીદી કેટલી/.test(
      s,
    )
  ) {
    const pus = S.purchases.filter((pu) => inPeriod(pu.date, p));
    return {
      text: `🚚 ${periodLabel(p)} kul purchase ${rs(pus.reduce((x, pu) => x + pu.total, 0))} hai (${pus.length} orders).`,
    };
  }

  /* ===== expense query / day closing / stock queries ===== */
  if (
    /kitna kharcha|kharcha kitna|kharcha batao|kharch kitna|how much expense|कितना खर्च|ખર્ચ કેટલો|કેટલો ખર્ચ/.test(
      s,
    )
  ) {
    const ex = expensesIn(p),
      total = ex.reduce((x, e) => x + e.amount, 0);
    const big = [...ex].sort((a, b) => b.amount - a.amount)[0];
    return {
      text: `💸 ${periodLabel(p)} kul kharcha ${rs(total)} hai (${ex.length} entries).${big ? " Sabse bada kharcha: " + big.title + " — " + rs(big.amount) + "." : ""}`,
      html: ex.length
        ? miniTable(
            "",
            ["Date", "Kharcha", "Amount"],
            ex
              .slice()
              .reverse()
              .slice(0, 8)
              .map(
                (e) =>
                  `<tr><td>${fmtDate(e.date)}</td><td>${esc(e.title)}</td><td class="num">${rs(e.amount)}</td></tr>`,
              ),
          )
        : "",
    };
  }
  if (/day closing|din band|galla|डे क्लोज़िंग|ડે ક્લોઝિંગ/.test(s)) {
    const today = billsOn(new Date());
    const m = splitOf(today);
    const exp = S.expenses
      .filter((e) => new Date(e.date).toDateString() === todayStr())
      .reduce((x, e) => x + e.amount, 0);
    return {
      text: `🌙 Day closing — aaj:\nSale ${rs(saleOf(today))} (${today.length} bills) · Cash ${rs(m.cash)} · UPI ${rs(m.upi)} · Udhaar ${rs(m.udhaar)}\nKharcha ${rs(exp)} · Andazan munafa ${rs(profitOf(today))}\nGalle me cash hona chahiye: ${rsS(m.cash - exp)}`,
    };
  }
  if (
    /stock ki keemat|stock value|stock kitne ka|स्टॉक की कीमत|સ્ટોકની કિંમત/.test(
      s,
    )
  ) {
    const stockCost = S.products.reduce(
      (x, pr) => x + pr.stock * pr.cost,
      0,
    );
    return {
      text: `📦 Stock ki keemat ${rs(stockValue())} hai (bechne par). Lagat ke hisaab se ${rs(stockCost)}. Kul ${S.products.length} products, ${S.products.reduce((x, pr) => x + pr.stock, 0)} units.`,
    };
  }
  if (
    /stock report|pura stock|stock dikhao|show stock|स्टॉक रिपोर्ट|સ્ટોક રિપોર્ટ|સ્ટોક બતાવો/.test(
      s,
    )
  )
    return {
      text: "📦 Stock report:",
      html: miniTable(
        "",
        ["Product", "Stock", "Price"],
        S.products.map(
          (pr) =>
            `<tr><td>${esc(pr.name)}</td><td class="num">${pr.stock} ${pr.unit}${pr.stock <= pr.low ? " ⚠️" : ""}</td><td class="num">${rs(pr.sell)}</td></tr>`,
        ),
      ),
    };
  if (/low stock|kya kam hai|stock kam|कम स्टॉक|ઓછો સ્ટોક/.test(s)) {
    const low = lowStock();
    return {
      text: low.length
        ? "⚠️ Low stock:\n" +
          low
            .map((pr) => `• ${pr.name} — ${pr.stock} ${pr.unit}`)
            .join("\n")
        : "✓ Koi low stock nahi hai",
    };
  }
  if (
    /report download|export|csv download|backup|download report|रिपोर्ट डाउनलोड|રિપોર્ટ ડાઉનલોડ/.test(
      s,
    )
  )
    return {
      text: "⬇ Kaunsi report download karun bhai? Ek tap me CSV mil jayega — CA ko seedha bhej sakte ho:",
      html: downloadBtns(),
    };

  /* ===== shop settings queries + changes ===== */
  if (
    /dukaan ka naam kya|shop name|दुकान का नाम|દુકાનનું નામ/.test(s) &&
    !/kar do|rakho|badlo|change/.test(s)
  )
    return {
      text: `🏪 Dukaan ka naam: ${S.settings.shop}${S.settings.owner ? " · Owner: " + S.settings.owner : ""}${S.settings.address ? " · " + S.settings.address : ""}`,
    };
  if (/upi id|meri upi|upi kya/.test(s))
    return {
      text: S.settings.upi
        ? `📱 UPI ID: ${S.settings.upi}`
        : "📱 UPI ID set nahi hai — Settings (⚙) me daal do, phir receipt pe pay button aayega.",
    };
  const targetSet = s.match(
    /target\s*(?:₹\s*)?(\d+)\s*(?:kar do|kardo|set|rakho|कर दो|કરી દો)/,
  );
  if (targetSet) {
    S.settings.target = +targetSet[1];
    return {
      text: `🎯 Roz ka sale target ${rs(S.settings.target)} kar diya bhai.`,
      steps: ["Target update ho gaya"],
    };
  }
  const shopSet = raw.match(
    /dukaan ka naam\s+(.+?)\s+(?:kar do|rakho|badal do)\s*$/i,
  );
  if (shopSet) {
    S.settings.shop = shopSet[1].trim();
    return {
      text: `🏪 Dukaan ka naam "${S.settings.shop}" kar diya bhai.`,
      steps: ["Naam update ho gaya"],
    };
  }

  /* ===== add customer / add product ===== */
  if (
    /naya customer|customer add|add customer|नया ग्राहक|નવો ગ્રાહક/.test(
      s,
    )
  ) {
    const phoneM = raw.match(/(\d{10})/);
    const nameM = raw
      .replace(
        /naya customer|customer add karo|add customer|customer add|नया ग्राहक|નવો ગ્રાહક/gi,
        "",
      )
      .replace(/\d{10}/, "")
      .replace(
        /\b(phone|mobile|number|naam|name|add karo|add|karo)\b/gi,
        "",
      )
      .replace(/[:,-]/g, " ")
      .trim();
    if (!nameM)
      return {
        text: '👥 Customer ka naam batao bhai — jaise: "Naya customer Vikram Shah 9876543210 add karo".',
      };
    const existing = findCust(nameM.split(" ")[0]);
    if (existing && existing.name.toLowerCase() === nameM.toLowerCase())
      return {
        text: `👥 ${existing.name} pehle se hai bhai, baki ${rs(Math.max(0, balance(existing.id)))}.`,
      };
    const c = {
      id: nid(),
      name: nameM.replace(/\b\w/g, (m) => m.toUpperCase()),
      phone: phoneM ? phoneM[1] : "",
    };
    S.customers.push(c);
    return {
      text: `✓ Naya customer ban gaya — ${c.name}${c.phone ? " (" + c.phone + ")" : ""}. Ab bolo "${c.name.split(" ")[0]} ka 100 rs udhaar likho" to khata shuru ho jayega.`,
      steps: ["Customer add ho gaya"],
    };
  }
  if (
    /naya product|product add|add product|नया प्रोडक्ट|નવી પ્રોડક્ટ/.test(s)
  ) {
    const price =
      num(/price\s*(\d+)|(\d+)\s*(?:rs\s*)?price/) ||
      num(/daam\s*(\d+)/);
    const cost = num(/cost\s*(\d+)|lagat\s*(\d+)/);
    const stock = num(/stock\s*(\d+)/);
    const nameM = raw
      .replace(
        /naya product|product add karo|add product|product add|नया प्रोडक्ट|નવી પ્રોડક્ટ/gi,
        "",
      )
      .replace(/(price|cost|lagat|stock|daam)\s*\d+/gi, "")
      .replace(/\d+\s*(rs\s*)?(price|daam)/gi, "")
      .replace(/\b(add karo|add|karo)\b/gi, "")
      .replace(/[:,-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!nameM || !price)
      return {
        text: '📦 Aise bolo bhai: "Naya product Haldiram Mixture price 60 cost 45 stock 24 add karo" — naam aur price zaroori hai.',
      };
    if (
      S.products.some(
        (pr) => pr.name.toLowerCase() === nameM.toLowerCase(),
      )
    )
      return {
        text: `📦 "${nameM}" pehle se hai bhai. Stock badhana ho to bolo "${nameM.split(" ")[0]} ke 20 pack aaye".`,
      };
    const pr = {
      id: nid(),
      name: nameM.replace(/\b\w/g, (m) => m.toUpperCase()),
      cat: "General",
      sell: price,
      cost: cost || Math.round(price * 0.8),
      stock: stock || 0,
      unit: "pcs",
      low: 5,
      gst: 0,
      hsn: "",
      brand: "",
      barcode: "",
      expiry: "",
      img: "",
    };
    S.products.push(pr);
    return {
      text: `✓ Naya product add ho gaya — ${pr.name}, price ${rs(pr.sell)}, stock ${pr.stock} ${pr.unit}. Ab iska bill bhi bolke ban jayega.`,
      steps: ["Product add ho gaya"],
    };
  }

  /* ===== entries: kharcha / purchase / stock / price ===== */
  if (
    /kharcha|kharch|bijli|rent|transport|expense|electricity|salary|pagaar|खर्च|बिजली|किराया|ખર્ચ|વીજળી|ભાડું|પગાર/.test(
      s,
    ) &&
    !prodIn
  ) {
    const amt = num(/(\d+)\s*(?:rs|rupees|₹|रुपये|રૂપિયા)?/);
    if (
      amt &&
      /likho|hua|diya|kar do|write|add|लिखो|લખો|kharcha|expense|खर्च|ખર્ચ/.test(
        s,
      )
    ) {
      const title = /bijli|electricity|बिजली|વીજળી/.test(s)
        ? "Bijli bill"
        : /rent|kiraya|किराया|ભાડું/.test(s)
          ? "Dukaan rent"
          : /salary|pagaar|पगार|પગાર/.test(s)
            ? "Staff salary"
            : /transport/.test(s)
              ? "Transport"
              : "Kharcha";
      S.expenses.push({
        id: nid(),
        title,
        cat: title.split(" ")[0],
        amount: amt,
        date: new Date().toISOString(),
      });
      return {
        text: `✓ ${title} — ${rs(amt)} kharcha likh diya. Day closing me khud kat jayega.`,
        steps: ["Kharcha entry ho gayi", "Day closing update"],
      };
    }
  }
  if (
    /mangwaya|mangwaye|supplier|order diya|मंगवाया|મંગાવ્યું/.test(s) &&
    !/bill|बिल|બિલ/.test(s)
  ) {
    const pr = prodIn;
    const qty =
      num(
        /(\d+)\s*(?:pack|pkt|bag|btl|pcs|kg)?\s*(?:maggi|atta|salt|namak|milk|doodh|parle|oil|tel|rice|chawal|surf|colgate|coca|cola|bhujia|dove|soap|sabun)/,
      ) || num(/(\d+)/);
    const supM = raw.match(/^([A-Za-z ]+?)\s+se\s/i);
    if (pr && qty) {
      const cost = num(/cost\s*(\d+)/) || pr.cost;
      S.purchases.push({
        id: nid(),
        supplier: supM ? supM[1].trim() : "Supplier",
        pid: pr.id,
        pname: pr.name,
        qty,
        cost,
        total: qty * cost,
        status: "ordered",
        date: new Date().toISOString(),
      });
      return {
        text: `🚚 Purchase order ban gaya — ${supM ? supM[1].trim() : "Supplier"} se ${qty} × ${pr.name} (${rs(qty * cost)}). Samaan aane pe Business tab me "Samaan Aaya" dabana, stock khud badh jayega.`,
        steps: ["Purchase order banaya", "Supplier hisaab me entry"],
      };
    }
  }
  if (
    /aaye|aaya|stock badha|stock badhao|arrived|add stock|आए|आया|આવ્યા|આવ્યું/.test(
      s,
    ) &&
    !/bill|बिल|બિલ/.test(s)
  ) {
    const pr = prodIn;
    const qty = num(/(\d+)/);
    if (pr && qty) {
      pr.stock += qty;
      return {
        text: `✓ ${pr.name} ka stock ${qty} badha diya — ab ${pr.stock} ${pr.unit} hai.`,
        steps: ["Stock update ho gaya"],
      };
    }
  }
  const setM = s.match(/stock\s*(\d+)\s*(?:kar do|kardo|hai|set)/);
  if (setM) {
    const pr = prodIn;
    if (pr) {
      pr.stock = +setM[1];
      return {
        text: `✓ ${pr.name} ka stock ${pr.stock} ${pr.unit} set kar diya.`,
        steps: ["Stock set ho gaya"],
      };
    }
  }
  const priceM = s.match(
    /(?:price|daam|rate)\s*(\d+)\s*(?:kar do|kardo|set)/,
  );
  if (priceM) {
    const pr = prodIn;
    if (pr) {
      pr.sell = +priceM[1];
      return {
        text: `✓ ${pr.name} ki price ${rs(pr.sell)} kar di.`,
        steps: ["Price update ho gayi"],
      };
    }
  }

  /* ===== payment received / udhaar entry ===== */
  const payM =
    raw.match(
      /([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:ne|ने|એ)\s+(?:₹\s*)?(\d+)\s*(?:rs\s*|रुपये\s*|રૂપિયા\s*)?(?:diye|diya|payment|jama|दिए|दिया|આપ્યા|આપ્યા છે)/i,
    ) ||
    raw.match(
      /([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:paid|gave|payment of)\s+(?:₹\s*)?(\d+)/i,
    ) ||
    raw.match(
      /([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+se\s+(?:₹\s*)?(\d+)\s*(?:rs\s*)?(?:mile|mila|aaye|payment mila)/i,
    );
  if (payM) {
    const { c, created } = ensureCust(payM[1]);
    const amt = +payM[2];
    S.entries.push({
      id: nid(),
      custId: c.id,
      kind: "payment",
      amount: amt,
      note: "Payment mila (Assistant)",
      date: new Date().toISOString(),
    });
    return {
      text: `✓ ${c.name} se ${rs(amt)} payment mil gaya${created ? " (naya customer bhi bana diya)" : ""}. Ab unka baki ${rs(balance(c.id))}.`,
      steps: [
        "Khate me payment entry",
        "Balance update: " + rs(balance(c.id)),
      ],
    };
  }
  const udhM =
    raw.match(
      /([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:ka|का|નું)\s+(?:₹\s*)?(\d+)\s*(?:rs\s*|रुपये\s*|રૂપિયા\s*)?(?:udhaar|उधार|ઉધાર)/i,
    ) ||
    raw.match(
      /(?:write|add)\s+(?:₹\s*)?(\d+)\s*(?:rs\s*)?(?:credit|udhaar)\s+for\s+([A-Za-z]+)/i,
    );
  if (udhM && !/bill|order|बिल|બિલ/.test(s)) {
    const enStyle = /^\d+$/.test(udhM[1]);
    const { c, created } = ensureCust(enStyle ? udhM[2] : udhM[1]);
    const amt = +(enStyle ? udhM[1] : udhM[2]);
    S.entries.push({
      id: nid(),
      custId: c.id,
      kind: "credit",
      amount: amt,
      note: "Udhaar (Assistant)",
      date: new Date().toISOString(),
      due: new Date(Date.now() + 7 * DAYMS).toISOString(),
    });
    return {
      text: `✓ ${c.name} ke khate me ${rs(amt)} udhaar likh diya${created ? " (naya customer bhi bana diya)" : ""}. Kul baki ab ${rs(balance(c.id))}.`,
      steps: [
        "Udhaar khata entry",
        "Balance update: " + rs(balance(c.id)),
      ],
    };
  }

  /* ===== AUTO ORDER / BILL ===== */
  const items = [];
  const seen = new Set();
  for (const k in ALIAS) {
    const re = new RegExp(
      "(\\d+)?\\s*(?:pack|packs|pkt|bag|btl|pcs|kg|piece|पैक|પેક)?\\s*(?:of\\s+)?" +
        k +
        "(?![A-Za-z])",
      "i",
    );
    const m = s.match(re);
    if (m) {
      const pr = S.products.find((x) =>
        x.name.toLowerCase().includes(ALIAS[k]),
      );
      if (pr && !seen.has(pr.id)) {
        seen.add(pr.id);
        items.push({ p: pr, qty: m[1] ? +m[1] : 1 });
      }
    }
  }
  if (!items.length && prodIn)
    items.push({ p: prodIn, qty: num(/(\d+)/) || 1 });
  const isOrder =
    /bill|order|becha|becho|diya|de do|chahiye|payment|upi|cash|udhaar|credit|बिल|उधार|भुगतान|બિલ|ઉધાર|ચુકવણી/.test(
      s,
    );
  if (items.length && isOrder) {
    const mode = /upi|online|gpay|phonepe|paytm/.test(s)
      ? "upi"
      : /udhaar|khata|khate|credit|उधार|खाता|ઉધાર|ખાતું|ખાતામાં/.test(s)
        ? "udhaar"
        : "cash";
    let custName = custIn ? custIn.name.split(" ")[0] : null;
    const cm =
      raw.match(
        /([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:ke\s+liye|के\s+लिए|માટે)/i,
      ) ||
      raw.match(
        /\bfor\s+([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?/i,
      ) ||
      raw.match(/^([A-Za-z]+)\s+ka\s+.*bill/i);
    if (cm && !/maggi|atta|bill/i.test(cm[1])) custName = cm[1];
    if (mode === "udhaar" && !custName)
      return {
        text: `📒 Udhaar bill ke liye customer ka naam batao bhai — jaise: "Ramesh ke liye ${items.map((i) => i.qty + " " + i.p.name.split(" ")[0]).join(" aur ")} ka udhaar bill banao". Naam naya hoga to customer khud ban jayega.`,
      };
    const short = items.filter((i) => i.qty > i.p.stock);
    if (short.length)
      return {
        text: `⚠️ Bill rok diya bhai — stock kam hai:\n${short.map((i) => `• ${i.p.name}: chahiye ${i.qty}, hai sirf ${i.p.stock} ${i.p.unit}`).join("\n")}\n\nPehle stock mangwao — bolo "${short[0].p.name.split(" ")[0]} ke 20 pack aaye", phir wahi command dobara do. Galat bill kabhi nahi banega.`,
        steps: ["Stock check kiya", "Stock kam — bill roka"],
      };
    const disc = num(/(\d+)\s*%\s*(?:discount|छूट|ડિસ્કાઉન્ટ)/) || 0;
    const gst = /gst/.test(s);
    const lines = items.map((i) => ({
      pid: i.p.id,
      name: i.p.name,
      qty: i.qty,
      price: i.p.sell,
      cost: i.p.cost,
      amount: i.p.sell * i.qty,
    }));
    const { bill, created } = createBill(
      lines,
      mode,
      custName,
      disc,
      gst,
    );
    const steps = [
      "Stock check ✓ (" +
        items
          .map(
            (i) => i.p.name.split(" ")[0] + " " + i.p.stock + " bacha",
          )
          .join(", ") +
        ")",
      "Bill #" + bill.no + " banaya — " + rs(bill.total),
      "Stock ghata diya ✓",
      mode === "udhaar"
        ? "Udhaar khate me entry ✓ (" +
          bill.customer +
          " baki " +
          rs(balance(bill.custId)) +
          ")"
        : "Payment " + mode.toUpperCase() + " record ✓",
    ];
    if (created)
      steps.push("Naya customer " + bill.customer + " banaya ✓");
    return {
      text: `✓ Ho gaya bhai! ${items.map((i) => i.qty + " × " + i.p.name).join(", ")} ka bill ban gaya — ${rs(bill.total)} ${mode.toUpperCase()}${disc ? " (" + disc + "% discount ke saath)" : ""}${gst ? " GST ke saath" : ""}.`,
      steps,
      receipt: bill,
    };
  }

  /* ===== smart fallback: guess nahi, sahi example do ===== */
  const HINTS = {
    hinglish: {
      sale: '"Kal ki sale kitni thi?" ya "Is mahine ki sale batao"',
      stock: '"Kitne products hain?" ya "Stock report dikhao"',
      udhaar: '"Kul udhaar kitna hai?" ya "Ramesh ki history dikhao"',
      report: '"CA ki report do" ya "GST report batao"',
      bill: '"12 pack Maggi ka bill banao, UPI payment"',
      history: '"Pichhle bills dikhao" ya "History dikhao"',
    },
    english: {
      sale: '"What was yesterday\'s sale?" or "This month sale"',
      stock: '"How many products are there?" or "Show stock"',
      udhaar: '"Total credit pending?" or "Ramesh history"',
      report: '"Give me the CA report" or "GST report"',
      bill: '"Make a bill for 12 packs of Maggi, UPI payment"',
      history: '"Show recent bills" or "Show history"',
    },
    hindi: {
      sale: '"कल की बिक्री कितनी थी?" या "इस महीने की बिक्री बताओ"',
      stock: '"कितने प्रोडक्ट हैं?" या "स्टॉक रिपोर्ट दिखाओ"',
      udhaar: '"कुल उधार कितना है?" या "Ramesh की हिस्ट्री दिखाओ"',
      report: '"CA की रिपोर्ट दो" या "GST रिपोर्ट बताओ"',
      bill: '"12 पैक मैगी का बिल बनाओ, UPI भुगतान"',
      history: '"पिछले बिल दिखाओ" या "हिस्ट्री दिखाओ"',
    },
    gujarati: {
      sale: '"ગઈકાલનું વેચાણ કેટલું હતું?" અથવા "આ મહિનાનું વેચાણ કહો"',
      stock: '"કેટલી પ્રોડક્ટ છે?" અથવા "સ્ટોક રિપોર્ટ બતાવો"',
      udhaar: '"કુલ ઉધાર કેટલું છે?" અથવા "Ramesh ની હિસ્ટરી બતાવો"',
      report: '"CA નો રિપોર્ટ આપો" અથવા "GST રિપોર્ટ કહો"',
      bill: '"12 પેક મેગીનું બિલ બનાવો, UPI ચુકવણી"',
      history: '"છેલ્લા બિલ બતાવો" અથવા "હિસ્ટરી બતાવો"',
    },
  };
  const hintKey = /sale|bikri|बिक्री|વેચાણ/.test(s)
    ? "sale"
    : /stock|product|स्टॉक|પ્રોડક્ટ|સ્ટોક/.test(s)
      ? "stock"
      : /udhaar|khata|baki|उधार|ઉધાર/.test(s)
        ? "udhaar"
        : /report|gst|ca|रिपोर्ट|રિપોર્ટ/.test(s)
          ? "report"
          : /history|pichhle|इतिहास|હિસ્ટરી/.test(s)
            ? "history"
            : /bill|बिल|બિલ/.test(s)
              ? "bill"
              : null;
  const hints = HINTS[S.lang] || HINTS.hinglish;
  return {
    text:
      FALLBACK_TEXT[S.lang] +
      (hintKey
        ? "\n\nShayad tum ye puchhna chahte ho: " + hints[hintKey]
        : ""),
  };
}
/* ---- Confirm + Undo: bade kaam se pehle poochhna ---- */
let pendingConfirm = null;
function confirmReason(text) {
  const s = text.toLowerCase();
  if (
    /bill.*(cancel|return|delete)|cancel.*bill|बिल.*रद्द|બિલ.*રદ/.test(s)
  )
    return "bill cancel ho jayega aur stock wapas badh jayega";
  const disc = s.match(/(\d+)\s*%\s*(?:discount|छूट|ડિસ્કાઉન્ટ)/);
  if (disc && +disc[1] > 20)
    return disc[1] + "% discount bahut zyada hai";
  const qty = s.match(/(\d+)\s*(?:pack|packs|pkt|bag|btl|pcs|kg)\b/);
  if (qty && +qty[1] >= 25 && /bill|order/.test(s))
    return qty[1] + " units ka bada order hai";
  const amt = s.match(/(\d{5,})/);
  if (amt && /udhaar|diye|diya|kharcha|payment/.test(s))
    return rs(+amt[1]) + " ki badi entry hai";
  if (/stock\s*0\s*(?:kar do|kardo|set|कर दो|કરી દો)/.test(s))
    return "stock seedha 0 ho jayega";
  return null;
}
window.confirmPending = function () {
  const text = pendingConfirm;
  pendingConfirm = null;
  addMsg("bot", "✓ Theek hai bhai, kar raha hun…");
  executeClauses(text);
};
window.cancelPending = function () {
  pendingConfirm = null;
  addMsg(
    "bot",
    "✋ Ruk gaya bhai — kuch nahi kiya, data waise ka waisa hai. Chhota karke dobara bolo to kar dunga.",
  );
};
function executeClauses(text) {
  let clauses;
  const lower = text.toLowerCase();
  /* Ek bill command me "aur" items jodta hai ("2 Atta aur 1 Tel ka bill") —
    lekin doosra kaam/sawal saath ho to alag-alag chalao. */
  const secondJob =
    /(?:aur|and|और|અને)\s+.*(?:diye|diya|paid|sale|bikri|batao|dikhao|history|report|kitne|kitna|kitni|udhaar likho|kharcha|बिक्री|વેચાણ|ઇતિહાસ|હિસ્ટરી)/i.test(
      text,
    );
  if (/bill|order|बिल|બિલ/.test(lower) && !secondJob) clauses = [text];
  else
    clauses = text
      .split(/\s+aur\s+|\s+and\s+|\s+और\s+|\s+અને\s+|\s+phir\s+|;/i)
      .map((x) => x.trim())
      .filter(Boolean);
  clauses.forEach((c, i) =>
    setTimeout(() => {
      const before = dataSnapshot(),
        beforeJson = JSON.stringify(before);
      const r = runClause(c);
      if (JSON.stringify(dataSnapshot()) !== beforeJson) {
        undoStack.push({ label: c, state: before });
        if (undoStack.length > 8) undoStack.shift();
        r.html =
          (r.html || "") +
          '<div class="undorow"><button class="btn ghost small" onclick="undoLast()">↩ Galti ho gayi? Undo karo</button></div>';
      }
      addMsg("bot", r.text, r);
      render();
    }, i * 260),
  );
}
/* ---- Poora command chalana (compound commands ke saath) ---- */
function runCommand(text) {
  text = normDigits(text);
  addMsg("user", text);
  if (
    /^\s*(?:↩\s*)?(undo|undo karo|wapas karo|galti ho gayi|वापस करो|પાછું કરો)\s*$/i.test(
      text,
    )
  ) {
    undoLast();
    return;
  }
  const reason = confirmReason(text);
  if (reason) {
    pendingConfirm = text;
    addMsg("bot", "✋ Ek second bhai — pehle confirm kar lo:", {
      html: `<div class="confirmbox"><b>"${esc(text)}"</b><br><span style="color:var(--dim)">${esc(reason)} — galti se type ho gaya ho to abhi rok sakte ho.</span>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:11px">
    <button class="btn small" onclick="confirmPending()">✓ Haan, kar do</button>
    <button class="btn ghost small" onclick="cancelPending()">✋ Nahi, ruk jao</button>
   </div></div>`,
    });
    return;
  }
  executeClauses(text);
}
/* ---- Chat kholna / band karna / mic se bolna ---- */
let chatOpened = false;
window.openChat = function (prefill) {
  $("#chat").classList.add("open");
  $("#fab").style.display = "none";
  if (!chatOpened) {
    chatOpened = true;
    addMsg("bot", GREETING[S.lang]);
    $("#sugg").innerHTML = suggestions()
      .map((s) => `<button type="button">${esc(s)}</button>`)
      .join("");
    $$("#sugg button").forEach(
      (b) => (b.onclick = () => runCommand(b.textContent)),
    );
  }
  if (prefill) setTimeout(() => runCommand(prefill), 180);
  else setTimeout(() => $("#chatInput").focus(), 180);
};
function closeChat() {
  $("#chat").classList.remove("open");
  $("#fab").style.display = "flex";
}
function resetChat() {
  chatOpened = false;
  $("#msgs").innerHTML = "";
  $("#sugg").innerHTML = "";
}
$("#fab").onclick = () => openChat();
$("#chatX").onclick = closeChat;
$("#chatForm").onsubmit = (e) => {
  e.preventDefault();
  const v = $("#chatInput").value.trim();
  if (!v) return;
  $("#chatInput").value = "";
  runCommand(v);
};
$("#micBtn").onclick = () => {
  const Ctor =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) {
    addMsg(
      "bot",
      "🎙 Is browser me mic support nahi hai — Chrome (Android/PC) me mic chalega. Abhi type karke bhejo, kaam waisa hi hoga.",
    );
    return;
  }
  const rec = new Ctor();
  rec.lang = {
    hinglish: "hi-IN",
    english: "en-IN",
    hindi: "hi-IN",
    gujarati: "gu-IN",
  }[S.lang];
  rec.interimResults = false;
  const btn = $("#micBtn");
  btn.classList.add("rec");
  btn.textContent = "●";
  rec.onresult = (e) => {
    const txt = e.results[0][0].transcript;
    $("#chatInput").value = txt;
    runCommand(txt);
  };
  rec.onend = () => {
    btn.classList.remove("rec");
    btn.textContent = "🎙";
  };
  rec.onerror = () => {
    btn.classList.remove("rec");
    btn.textContent = "🎙";
    addMsg(
      "bot",
      "🎙 Mic se sun nahi paya — dobara try karo ya type karo.",
    );
  };
  try {
    rec.start();
  } catch (_) {
    btn.classList.remove("rec");
    btn.textContent = "🎙";
  }
};
