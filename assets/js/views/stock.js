/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/views/stock.js
   Kaam : Stock screen — products ki list, search aur add/edit.
   Is file me:
     - viewStock(): product cards, category filter, search
     - bindStock(): add product, stock badhana, price badalna
     - Product photo upload ka support
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — Stock / inventory view */
/* ---- Stock ---- */
let stockQ = "",
  stockCat = "Sab",
  editId = null,
  formImg = "";
/* ---- Stock screen ka HTML ---- */
function viewStock() {
  const cats = ["Sab", ...new Set(S.products.map((p) => p.cat))];
  const list = S.products.filter(
    (p) =>
      (stockCat === "Sab" || p.cat === stockCat) &&
      (p.name + " " + p.brand + " " + p.barcode)
        .toLowerCase()
        .includes(stockQ.toLowerCase()),
  );
  const ed = editId ? S.products.find((p) => p.id === editId) : null;
  return `<div class="fade">
 <div class="sec" style="margin-top:2px"><h2>${t().inventory}</h2><span class="pill">${S.products.length} products</span><span class="pill ${lowStock().length ? "warn" : "ok"}">${lowStock().length} low stock</span>
 <p>Product ki photo lagao — nahi lagayi to category ki default image dikhegi. Pencil dabake koi bhi product edit karo.</p></div>
 <form class="card" id="prodForm" style="margin-bottom:15px">
  <h3 style="margin-bottom:13px">${ed ? "✎ Product Edit Karo — " + esc(ed.name) : "+ Naya Product Add Karo"}</h3>
  <div class="formgrid">
   <div class="full mfull"><label>Product ka naam *</label><input name="name" required placeholder="e.g. Tata Salt 1kg" value="${ed ? esc(ed.name) : ""}"></div>
   <div><label>Category</label><select name="cat">${Object.keys(
     CATCOLOR,
   )
     .map(
       (c) =>
         `<option ${ed && ed.cat === c ? "selected" : ""}>${c}</option>`,
     )
     .join("")}</select></div>
   <div><label>Brand</label><input name="brand" placeholder="e.g. Tata" value="${ed ? esc(ed.brand) : ""}"></div>
   <div><label>Sell Price ₹ *</label><input name="sell" type="number" min="0" step="any" required value="${ed ? ed.sell : ""}"></div>
   <div><label>Cost Price ₹</label><input name="cost" type="number" min="0" step="any" value="${ed ? ed.cost : ""}"></div>
   <div><label>Stock *</label><input name="stock" type="number" min="0" required value="${ed ? ed.stock : ""}"></div>
   <div><label>Unit</label><select name="unit">${["pkt", "pack", "bag", "btl", "pcs", "kg", "L"].map((u) => `<option ${ed && ed.unit === u ? "selected" : ""}>${u}</option>`).join("")}</select></div>
   <div><label>GST %</label><select name="gst">${[0, 5, 12, 18, 28].map((g) => `<option value="${g}" ${ed && ed.gst === g ? "selected" : ""}>${g}%</option>`).join("")}</select></div>
   <div><label>HSN Code</label><input name="hsn" placeholder="e.g. 1902" value="${ed ? esc(ed.hsn) : ""}"></div>
   <div><label>Barcode / SKU</label><input name="barcode" placeholder="8901…" value="${ed ? esc(ed.barcode) : ""}"></div>
   <div><label>Expiry Date</label><input name="expiry" type="date" value="${ed ? ed.expiry : ""}"></div>
   <div class="full mfull"><label>Product Photo</label>
    <div style="display:flex;gap:11px;align-items:center;flex-wrap:wrap">
     <span id="imgPrev">${formImg || (ed && ed.img) ? `<img src="${formImg || ed.img}" alt="Product photo preview" style="width:58px;height:58px;border-radius:14px;object-fit:cover">` : `<span class="thumb" style="background:var(--surface2)">📷</span>`}</span>
     <label class="btn soft small" style="margin:0;cursor:pointer">📷 Photo Lagao<input type="file" accept="image/*" id="photoIn" class="hidden"></label>
     ${formImg || (ed && ed.img) ? `<button type="button" class="btn danger small" id="photoDel">Photo Hatao</button>` : ""}
    </div></div>
  </div>
  <div style="display:flex;gap:10px;margin-top:15px;flex-wrap:wrap">
   <button class="btn">${ed ? "✓ Save Karo" : "+ Product Add Karo"}</button>
   ${ed ? `<button type="button" class="btn ghost" id="editCancel">Cancel</button>` : ""}
  </div>
 </form>
 <input id="stockSearch" placeholder="🔍 Product search karo — naam, brand ya barcode…" value="${esc(stockQ)}">
 <div class="chips">${cats.map((c) => `<button class="chip ${stockCat === c ? "on" : ""}" data-cat="${esc(c)}">${CATICON[c] || "▦"} ${esc(c)}</button>`).join("")}</div>
 <div class="grid">${
   list.length
     ? list
         .map((p) => {
           const pct = Math.min(
             100,
             (p.stock / Math.max(1, p.low * 3)) * 100,
           );
           const st =
             p.stock === 0
               ? ["bad", "Khatam!"]
               : p.stock <= p.low
                 ? ["warn", "Kam hai"]
                 : ["ok", "Theek hai"];
           return `<div class="card prod">${thumb(p)}<div class="grow"><b>${esc(p.name)}</b>
   <div class="meta">${esc(p.cat)}${p.brand ? " · " + esc(p.brand) : ""} · Sell ${rs(p.sell)} · Cost ${rs(p.cost)}${p.gst ? " · GST " + p.gst + "%" : ""}${p.hsn ? " · HSN " + esc(p.hsn) : ""}${p.expiry ? " · Expiry " + fmtDate(p.expiry) : ""}</div>
   <div class="stockbar"><i class="${p.stock === 0 ? "out" : p.stock <= p.low ? "low" : ""}" style="width:${pct}%"></i></div>
   <div style="margin-top:7px;display:flex;gap:7px;align-items:center;flex-wrap:wrap"><span class="pill ${st[0]}">${st[1]}</span><b>${p.stock} ${p.unit}</b></div></div>
   <button class="mini" data-dec="${p.id}" aria-label="Stock kam karo">−</button>
   <button class="mini" data-inc="${p.id}" aria-label="Stock badhao">+</button>
   <button class="mini" data-edit="${p.id}" aria-label="Edit ${esc(p.name)}">✎</button>
   <button class="mini" data-del="${p.id}" aria-label="Delete ${esc(p.name)}" style="color:var(--danger)">🗑</button>
  </div>`;
         })
         .join("")
     : `<div class="empty">Koi product nahi mila.<br>Upar se naya product add karo ya search badlo.</div>`
 }
 </div></div>`;
}
/* ---- Stock screen ke buttons/forms ke events ---- */
function bindStock() {
  const f = $("#prodForm");
  $("#photoIn").onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      formImg = r.result;
      render();
    };
    r.readAsDataURL(file);
  };
  const pd = $("#photoDel");
  if (pd)
    pd.onclick = () => {
      formImg = "__none__";
      render();
    };
  const ec = $("#editCancel");
  if (ec)
    ec.onclick = () => {
      editId = null;
      formImg = "";
      render();
    };
  f.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    const data = {
      name: fd.get("name").trim(),
      cat: fd.get("cat"),
      brand: fd.get("brand").trim(),
      sell: +fd.get("sell") || 0,
      cost: +fd.get("cost") || 0,
      stock: +fd.get("stock") || 0,
      unit: fd.get("unit"),
      gst: +fd.get("gst") || 0,
      hsn: fd.get("hsn").trim(),
      barcode: fd.get("barcode").trim(),
      expiry: fd.get("expiry"),
      low: 5,
    };
    if (editId) {
      const p = S.products.find((x) => x.id === editId);
      Object.assign(p, data);
      if (formImg === "__none__") p.img = "";
      else if (formImg) p.img = formImg;
      toast("✓ " + p.name + " update ho gaya");
      editId = null;
    } else {
      S.products.push({
        id: nid(),
        ...data,
        img: formImg && formImg !== "__none__" ? formImg : "",
      });
      toast("✓ " + data.name + " stock me add ho gaya");
    }
    formImg = "";
    render();
  };
  $("#stockSearch").oninput = (e) => {
    stockQ = e.target.value;
    const v = e.target.value,
      pos = e.target.selectionStart;
    render();
    const n = $("#stockSearch");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
  $$("[data-cat]").forEach(
    (b) =>
      (b.onclick = () => {
        stockCat = b.dataset.cat;
        render();
      }),
  );
  $$("[data-inc]").forEach(
    (b) =>
      (b.onclick = () => {
        S.products.find((p) => p.id == b.dataset.inc).stock++;
        render();
      }),
  );
  $$("[data-dec]").forEach(
    (b) =>
      (b.onclick = () => {
        const p = S.products.find((p) => p.id == b.dataset.dec);
        p.stock = Math.max(0, p.stock - 1);
        render();
      }),
  );
  $$("[data-edit]").forEach(
    (b) =>
      (b.onclick = () => {
        editId = +b.dataset.edit;
        formImg = "";
        render();
        setTimeout(() => {
          $("#prodForm").scrollIntoView({
            behavior: "auto",
            block: "start",
          });
          const n = $('#prodForm input[name="name"]');
          if (n) n.focus({ preventScroll: true });
        }, 60);
        toast("✎ Edit form khul gaya — upar dekho");
      }),
  );
  $$("[data-del]").forEach(
    (b) =>
      (b.onclick = () => {
        const p = S.products.find((x) => x.id == b.dataset.del);
        if (b.dataset.armed) {
          S.products = S.products.filter((x) => x.id !== p.id);
          if (editId === p.id) editId = null;
          toast("🗑 " + p.name + " delete ho gaya");
          render();
        } else {
          b.dataset.armed = "1";
          b.textContent = "Pakka?";
          b.style.width = "auto";
          b.style.padding = "0 10px";
          b.style.fontWeight = "800";
          setTimeout(() => render(), 2600);
        }
      }),
  );
}
