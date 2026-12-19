/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/settings.js
   Kaam : Shop settings sheet aur language switch.
   Is file me:
     - openSheet()/closeSheet(): neeche wali sheet kholna-band karna
     - Dukaan ka naam, UPI ID, GST number, target set karna
     - Demo data load karna / data saaf karna
     - Language badalne par poori screen dobara banana
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — shop settings sheet, demo load / data clear, language switch */
/* ============ settings / sheet ============ */
/* ---- Neeche wali sheet (modal) kholna-band karna ---- */
function openSheet(html) {
  $("#sheet").innerHTML = html;
  localizeDOM($("#sheet"));
  $("#overlay").classList.add("open");
}
window.closeSheet = () => $("#overlay").classList.remove("open");
$("#overlay").addEventListener("click", (e) => {
  if (e.target.id === "overlay") closeSheet();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeSheet();
    closeChat();
  }
});
$("#settingsBtn").onclick = () => {
  const st = S.settings;
  openSheet(`<div class="sheethead"><h2>⚙ Shop Settings</h2><button class="mini" onclick="closeSheet()" aria-label="Close">✕</button></div>
 <p style="color:var(--dim);margin:0 0 15px;line-height:1.55">Tumhari dukaan, tumhare style me — naam header, dashboard aur bill pe dikhega.</p>
 <form id="setForm"><div class="formgrid">
  <div class="full mfull"><label>Dukaan ka Naam</label><input name="shop" value="${esc(st.shop)}"></div>
  <div><label>Owner ka Naam</label><input name="owner" value="${esc(st.owner)}"></div>
  <div><label>Mobile Number</label><input name="phone" inputmode="tel" value="${esc(st.phone)}"></div>
  <div class="full mfull"><label>Dukaan ka Address</label><input name="address" value="${esc(st.address)}"></div>
  <div><label>GSTIN</label><input name="gstin" placeholder="24ABCDE1234F1Z5" value="${esc(st.gstin)}"></div>
  <div><label>UPI ID (receipt pe pay button ke liye)</label><input name="upi" placeholder="naam@okhdfcbank" value="${esc(st.upi)}"></div>
  <div><label>Roz ka Sale Target ₹</label><input name="target" type="number" min="0" value="${st.target}"></div>
  <div><label>Bhasha / Language</label><select name="lang">
   <option value="hinglish" ${S.lang === "hinglish" ? "selected" : ""}>Hinglish</option>
   <option value="english" ${S.lang === "english" ? "selected" : ""}>English</option>
   <option value="hindi" ${S.lang === "hindi" ? "selected" : ""}>हिंदी (Hindi)</option>
   <option value="gujarati" ${S.lang === "gujarati" ? "selected" : ""}>ગુજરાતી (Gujarati)</option></select></div>
 </div>
 <button class="btn" style="margin-top:16px;width:100%">✓ Save Karo</button></form>
 <div style="border-top:1.5px solid var(--border);margin-top:20px;padding-top:16px">
  <h3 style="margin-bottom:8px">Demo Data</h3>
  <p style="color:var(--dim);font-size:13.5px;line-height:1.55;margin:0 0 12px">Ye web-live demo version hai — data isi session me rehta hai, page refresh karne pe demo shop wapas aa jayegi.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap">
   <button class="btn soft small" id="demoBtn">↺ Demo Shop Dobara Load Karo</button>
   <button class="btn danger small" id="clearBtn">Data Saaf — Apni Dukaan Shuru Karo</button>
  </div></div>`);
  $("#setForm").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    S.settings = {
      shop: fd.get("shop").trim() || "VyapaarAI",
      owner: fd.get("owner").trim(),
      phone: fd.get("phone").trim(),
      address: fd.get("address").trim(),
      gstin: fd.get("gstin").trim(),
      upi: fd.get("upi").trim(),
      target: +fd.get("target") || 5000,
    };
    S.lang = fd.get("lang");
    $("#langSel").value = S.lang;
    resetChat();
    closeSheet();
    render();
    toast("✓ Settings save ho gaye");
  };
  $("#demoBtn").onclick = () => {
    const lang = S.lang;
    seedDemo();
    S.lang = lang;
    cart = {};
    editId = null;
    undoStack.length = 0;
    doneTasks.clear();
    udhaarFilter = "sab";
    closeSheet();
    render();
    toast("✓ Demo shop load ho gaya — 12 products, 4 customers");
  };
  const cb = $("#clearBtn");
  cb.onclick = () => {
    if (cb.dataset.armed) {
      emptyShop();
      cart = {};
      editId = null;
      undoStack.length = 0;
      doneTasks.clear();
      udhaarFilter = "sab";
      closeSheet();
      render();
      toast("✓ Data saaf — ab apne products add karo");
    } else {
      cb.dataset.armed = "1";
      cb.textContent = "Pakka saaf karo? Dobara dabao";
      setTimeout(() => {
        if (cb.isConnected) {
          cb.dataset.armed = "";
          cb.textContent = "Data Saaf — Apni Dukaan Shuru Karo";
        }
      }, 3000);
    }
  };
};
$("#langSel").onchange = (e) => {
  S.lang = e.target.value;
  resetChat();
  render();
  toast("✓ Bhasha badal gayi");
};
