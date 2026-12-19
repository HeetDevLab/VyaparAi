/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/app.js
   Kaam : App ka entry point — screen badalna aur global search.
   Is file me:
     - render(): chuni hui screen dikhana, nav highlight karna
     - Global search: product, customer ya bill — kuch bhi dhundo
     - Favicon aur Assistant avatar image lagana
     - Pehli baar app start karna
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — app entry: render router + global search */
/* Images assets/js/images.js ke data-URI constants se (koi .webp file reference nahi) */
$("#assistantImg").src = IMG_ASSISTANT;
$("#favicon").href = IMG_ASSISTANT;
/* ============ render ============ */
/* ---- Screen badalna (router) ---- */
function render() {
  renderNav();
  const v = $("#view");
  if (S.tab === "home") v.innerHTML = viewHome();
  else if (S.tab === "stock") {
    v.innerHTML = viewStock();
    bindStock();
  } else if (S.tab === "bill") {
    v.innerHTML = viewBill();
    bindBill();
  } else if (S.tab === "udhaar") {
    v.innerHTML = viewUdhaar();
    bindUdhaar();
  } else if (S.tab === "business") {
    v.innerHTML = viewBusiness();
    bindBusiness();
  } else if (S.tab === "ai") {
    v.innerHTML = viewAi();
    bindAi();
  }
  localizeDOM(v);
  localizeShell();
}

/* ============ global search: product, customer ya bill ============ */
function closeSearch() {
  $("#searchResults").classList.remove("open");
}
$("#globalSearch").addEventListener("input", (e) => {
  const q = e.target.value.trim().toLowerCase(),
    box = $("#searchResults");
  if (q.length < 2) {
    closeSearch();
    box.innerHTML = "";
    return;
  }
  const prods = S.products
    .filter((p) =>
      (p.name + " " + p.brand + " " + p.barcode + " " + p.cat)
        .toLowerCase()
        .includes(q),
    )
    .slice(0, 5);
  const custs = S.customers
    .filter((c) => (c.name + " " + c.phone).toLowerCase().includes(q))
    .slice(0, 4);
  const bills = S.bills
    .filter((b) =>
      (
        "#" +
        b.no +
        " " +
        b.customer +
        " " +
        b.items.map((l) => l.name).join(" ")
      )
        .toLowerCase()
        .includes(q),
    )
    .slice(-4)
    .reverse();
  const row = (ic, title, sub, act) =>
    `<button type="button" class="searchrow" data-act="${act}"><span class="ic">${ic}</span><span class="grow"><b>${esc(title)}</b><small>${esc(sub)}</small></span></button>`;
  let html = "";
  prods.forEach(
    (p) =>
      (html += row(
        CATICON[p.cat] || "📦",
        p.name,
        "Stock: " + p.stock + " " + p.unit + " · " + rs(p.sell),
        "stock:" + p.id,
      )),
  );
  custs.forEach(
    (c) =>
      (html += row(
        "📒",
        c.name,
        "Udhaar baki " + rs(Math.max(0, balance(c.id))),
        "udhaar:" + c.id,
      )),
  );
  bills.forEach(
    (b) =>
      (html += row(
        "🧾",
        "Bill #" + b.no + " — " + b.customer,
        fmtDate(b.date) +
          " · " +
          b.mode.toUpperCase() +
          " · " +
          rs(b.total),
        "bill:" + b.id,
      )),
  );
  box.innerHTML =
    html || `<div class="searchempty">Kuch nahi mila</div>`;
  localizeDOM(box);
  box.classList.add("open");
  $$("#searchResults [data-act]").forEach(
    (btn) =>
      (btn.onclick = () => {
        const [tab, id] = btn.dataset.act.split(":");
        if (tab === "stock") {
          const p = S.products.find((x) => x.id == id);
          stockQ = p ? p.name : "";
          stockCat = "Sab";
        }
        S.tab = tab;
        closeSearch();
        $("#globalSearch").value = "";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }),
  );
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".searchbox")) closeSearch();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeSearch();
});

render();
