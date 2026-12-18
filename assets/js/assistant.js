/* VyapaarAI — full-automatic assistant: command parser, confirm + undo, mic */
/* ============ Assistant — full automatic, rule-based ============
   Commands are understood in Hinglish, English, Hindi and Gujarati;
   replies are shown in the selected language (see i18n.js). */
function addMsg(role,text,extra){
 const box=$("#msgs"),div=document.createElement("div");
 div.className="msg "+role;div.textContent=text;
 if(extra&&extra.steps&&extra.steps.length){const s=document.createElement("div");s.className="steps";s.textContent=extra.steps.map(x=>"✓ "+x).join("\n");div.appendChild(s)}
 if(extra&&extra.receipt){const b=extra.receipt,r=document.createElement("div");r.className="receipt";
  r.innerHTML=`<b>🧾 Bill #${b.no} — ${esc(b.customer)}</b><br>${b.items.map(l=>`${esc(l.name)} × ${l.qty} = ${rs(l.amount)}`).join("<br>")}${b.discount?`<br>Discount −${rs(b.discount)}`:""}${b.gst?`<br>GST +${rs(b.gst)}`:""}<br><b>Total: ${rs(b.total)} (${b.mode.toUpperCase()})</b>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
   <a class="btn small" href="https://wa.me/?text=${encodeURIComponent(receiptText(b))}" target="_blank" rel="noopener">💬 WhatsApp Bill</a>
   ${S.settings.upi?`<a class="btn soft small" href="upi://pay?pa=${encodeURIComponent(S.settings.upi)}&pn=${encodeURIComponent(S.settings.shop)}&am=${b.total}&cu=INR">📱 UPI Pay ${rs(b.total)}</a>`:""}
  </div>`;
  div.appendChild(r)}
 if(extra&&extra.html){const h=document.createElement("div");h.innerHTML=extra.html;div.appendChild(h)}
 if(role==="bot")localizeDOM(div);
 box.appendChild(div);box.scrollTop=box.scrollHeight;
}
function miniTable(title,head,rows){return `<div style="margin-top:10px"><b>${title}</b><div class="tblwrap"><table><tr>${head.map((h,i)=>`<th class="${i?'num':''}">${h}</th>`).join("")}</tr>${rows.join("")}</table></div></div>`}
function runClause(raw){
 const s=" "+raw.toLowerCase().trim()+" ";
 const num=(re)=>{const m=s.match(re);return m?+m[1]:null};
 /* queries */
 if(/table analysis|pura analysis|analysis dikhao|टेबल विश्लेषण|ટેબલ વિશ્લેષણ/.test(s)){
  const sold={};S.bills.forEach(b=>b.items.forEach(l=>{const o=sold[l.name]=sold[l.name]||{q:0,a:0};o.q+=l.qty;o.a+=l.amount}));
  const rows=Object.entries(sold).sort((a,b)=>b[1].a-a[1].a).slice(0,5).map(([n,o])=>`<tr><td>${esc(n)}</td><td class="num">${o.q}</td><td class="num">${rs(o.a)}</td></tr>`);
  return{text:"📊 Ye raha table analysis — sabse zyada bikne wale products:",html:miniTable("Top Products",["Product","Qty","Sale"],rows)+`<p style="margin:9px 0 0">Aaj ki sale <b>${rs(saleOf(billsOn(new Date())))}</b> · Udhaar baki <b>${rs(totalUdhaar())}</b> · Low stock <b>${lowStock().length} items</b>. Puri report AI Report tab me hai.</p>`}}
 if(/top products|शीर्ष प्रोडक्ट|ટોચની પ્રોડક્ટ/.test(s)){const sold={};S.bills.forEach(b=>b.items.forEach(l=>sold[l.name]=(sold[l.name]||0)+l.qty));
  return{text:"🏆 Top products:",html:miniTable("",["Product","Units bikey"],Object.entries(sold).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([n,q])=>`<tr><td>${esc(n)}</td><td class="num">${q}</td></tr>`))}}
 if(/payment split|cash upi kitna|भुगतान विभाजन|ચુકવણી વિભાજન/.test(s)){const m={cash:0,upi:0,udhaar:0};S.bills.forEach(b=>m[b.mode]+=b.total);
  return{text:"💳 Payment split (saare bills):",html:miniTable("",["Mode","Amount"],[["Cash",m.cash],["UPI",m.upi],["Udhaar",m.udhaar]].map(([a,v])=>`<tr><td>${a}</td><td class="num">${rs(v)}</td></tr>`))}}
 if(/stock report|pura stock|stock dikhao|show stock|स्टॉक रिपोर्ट|સ્ટોક રિપોર્ટ|સ્ટોક બતાવો/.test(s))
  return{text:"📦 Stock report:",html:miniTable("",["Product","Stock","Price"],S.products.map(p=>`<tr><td>${esc(p.name)}</td><td class="num">${p.stock} ${p.unit}${p.stock<=p.low?" ⚠️":""}</td><td class="num">${rs(p.sell)}</td></tr>`))};
 if(/day closing|din band|galla|डे क्लोज़िंग|ડે ક્લોઝિંગ/.test(s)){const today=billsOn(new Date());
  const cash=today.filter(b=>b.mode==="cash").reduce((x,b)=>x+b.total,0),upi=today.filter(b=>b.mode==="upi").reduce((x,b)=>x+b.total,0);
  const exp=S.expenses.filter(e=>new Date(e.date).toDateString()===todayStr()).reduce((x,e)=>x+e.amount,0);
  return{text:`🌙 Day closing — aaj:\nCash sale ${rs(cash)} · UPI ${rs(upi)} · Kharcha ${rs(exp)}\nGalle me cash hona chahiye: ${rs(cash-exp)}`}}
 if(/gst report|accountant/.test(s)){const g=S.bills.reduce((x,b)=>x+b.gst,0);
  return{text:g?`🧾 Ab tak bills me kul GST ${rs(g)} laga hai. Rate-wise CGST/SGST report Business tab me hai, CSV bhi wahi se download hoga.`:`🧾 Abhi GST wala bill nahi bana. Bolo "2 Maggi ka bill GST ke saath" to GST lagake bill bana dunga.`}}
 if(/expiry|kharab hone|एक्सपायरी|એક્સપાયરી/.test(s)){const ex=S.products.filter(p=>p.expiry&&p.stock>0&&(new Date(p.expiry)-Date.now())<30*864e5);
  return{text:ex.length?"⏳ Expiry ke paas:\n"+ex.map(p=>`• ${p.name} — ${p.stock} ${p.unit}, expiry ${fmtDate(p.expiry)}`).join("\n"):"⏳ Koi expiry risk nahi hai ✓"}}
 if(/kya mangwana|reorder|mangwana hai|what should i order|what to order|क्या मंगवाना|શું મંગાવવું/.test(s)){const low=lowStock();
  return{text:low.length?"🛒 Ye mangwana hai:\n"+low.map(p=>`• ${p.name} — sirf ${p.stock} ${p.unit} bacha, ${Math.max(10,p.low*3-p.stock)} mangwao`).join("\n")+"\n\nBolo 'Maggi ke 20 pack aaye' to stock khud badha dunga.":"🛒 Sab stock theek hai, kuch mangwane ki zaroorat nahi ✓"}}
 if(/aaj ki sale|aaj sale|sale kitni|sale batao|today'?s sale|today sale|आज की बिक्री|આજનું વેચાણ/.test(s)){const today=billsOn(new Date());
  return{text:`📈 Aaj ki sale ${rs(saleOf(today))} (${today.length} bills). Andazan munafa ${rs(profitOf(today))}. Target ${rs(S.settings.target)} ka ${Math.round(saleOf(today)/S.settings.target*100)}% ho gaya.`}}
 if(/profit|munafa|मुनाफ़ा|નફો/.test(s)&&/kitna|batao|hai|how much|कितना|કેટલો/.test(s))return{text:`💰 Aaj ka andazan munafa ${rs(profitOf(billsOn(new Date())))}. Saare bills ka kul munafa ${rs(profitOf(S.bills))}.`};
 if(/low stock|kya kam hai|stock kam|कम स्टॉक|ઓછો સ્ટોક/.test(s)){const low=lowStock();
  return{text:low.length?"⚠️ Low stock:\n"+low.map(p=>`• ${p.name} — ${p.stock} ${p.unit}`).join("\n"):"✓ Koi low stock nahi hai"}}
 if(/kul udhaar|total udhaar|udhaar kitna|total credit|कुल उधार|કુલ ઉધાર/.test(s))return{text:`📒 Kul udhaar baki ${rs(totalUdhaar())} (${S.customers.length} customers). Sabse zyada: ${[...S.customers].sort((a,b)=>balance(b.id)-balance(a.id)).slice(0,3).map(c=>c.name+" "+rs(balance(c.id))).join(", ")}`};
 if(/help|kya kar sakte|kya kya|मदद|મદદ/.test(s))return{text:HELP_TEXT[S.lang]};
 if(/subah ke kaam|aaj ke kaam|morning|dukaan khol|सुबह के काम|સવારના કામ/.test(s)){const tasks=morningTasks().filter(x=>!doneTasks.has(x.id));
  return{text:tasks.length?"🌅 Subah ke kaam — pehle ye niptao bhai:\n\n"+tasks.slice(0,6).map((x,i)=>(i+1)+". "+x.ic+" "+x.title+"\n   "+x.sub).join("\n"):"🌅 Sab set hai bhai ✓ — na udhaar atka, na stock kam. Chai piyo aur bill banao."}}
 if(/forecast|kal kitna stock|kal ka stock|kal lagega|tomorrow.*stock|कल कितना स्टॉक|કાલે કેટલો સ્ટોક/.test(s)){const rows=forecastRows().slice(0,6);
  return{text:"🔮 Kal ka stock forecast (pichhle 7 din ki bikri se):",html:miniTable("",["Product","Roz bikri","Stock","Kal lagega","Din chalega"],rows.map(r=>`<tr><td>${esc(r.p.name)}</td><td class="num">${r.avg.toFixed(1)}</td><td class="num">${r.p.stock}</td><td class="num"><b>${r.tomorrow}</b></td><td class="num">${Math.floor(r.cover)} din</td></tr>`))+`<p style="margin:9px 0 0">${rows.length&&rows[0].cover<8?"⚠️ <b>"+esc(rows[0].p.name)+"</b> sabse pehle khatam hoga — pehle wahi mangwao.":"Stock ki haalat theek hai ✓"}</p>`}}
 if(/atka|recovery|kis ka paisa|paisa lena|overdue|who has.*credit|who owes|किसका उधार|અટકા|અટકેલું|કોનું ઉધાર/.test(s)){const ov=overdueCustomers();
  const all=S.customers.map(c=>({c,info:udhaarInfo(c.id)})).filter(x=>x.info.bal>0).sort((a,b)=>b.info.age-a.info.age);
  return{text:all.length?"📒 Udhaar recovery — sabse purana atka paisa sabse upar:":"📒 Koi udhaar baki nahi hai bhai, sab clear ✓",
   html:all.length?miniTable("",["Customer","Baki","Din atka","Due"],all.map(({c,info})=>`<tr><td>${esc(c.name)}${info.overdue?" 🔴":""}</td><td class="num">${rs(info.bal)}</td><td class="num">${info.age} din</td><td class="num">${fmtDate(info.due)}</td></tr>`))+`<p style="margin:9px 0 0">Kul baki <b>${rs(totalUdhaar())}</b>${ov.length?" · Overdue <b>"+rs(ov.reduce((x,y)=>x+y.info.bal,0))+"</b> ("+ov.length+" customers)":""}. Bolo "${esc(all[0].c.name.split(" ")[0])} ko reminder bhejo" to WhatsApp hisaab ready kar dunga.</p>`:""}}
 const remM=raw.match(/([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:ko|ને)\s+(?:reminder|hisaab|yaad|યાદ)/i)
  ||raw.match(/reminder\s+(?:to|for)\s+([A-Za-z]+)/i)
  ||raw.match(/([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+को\s+(?:याद|रिमाइंडर)/i);
 if(remM){const c=findCust(remM[1]);
  if(!c)return{text:'"'+remM[1]+'" naam ka customer nahi mila. Customers: '+S.customers.map(x=>x.name).join(", ")};
  const info=udhaarInfo(c.id);
  if(info.bal<=0)return{text:"✓ "+c.name+" ka khata clear hai, reminder ki zaroorat nahi."};
  return{text:"💬 "+c.name+" ka hisaab ready hai — "+rs(info.bal)+" baki, "+info.age+" din se atka"+(S.settings.upi?", UPI pay link bhi hisaab me hai":"")+". Neeche dabate hi WhatsApp khul jayega:",
   html:`<div style="margin-top:10px"><a class="btn small" href="${waLink(c,statementText(c))}" target="_blank" rel="noopener">💬 WhatsApp pe Hisaab Bhejo — ${rs(info.bal)}</a></div>`}}
 if(/report download|export|csv download|backup|download report|रिपोर्ट डाउनलोड|રિપોર્ટ ડાઉનલોડ/.test(s))
  return{text:"⬇ Kaunsi report download karun bhai? Ek tap me CSV mil jayega — CA ko seedha bhej sakte ho:",
   html:`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
    <button class="btn soft small" onclick="exportBills()">🧾 Bills</button>
    <button class="btn soft small" onclick="exportUdhaar()">📒 Udhaar</button>
    <button class="btn soft small" onclick="exportStock()">▦ Stock</button>
    <button class="btn soft small" onclick="exportGST()">🧾 GST</button>
    <button class="btn small" onclick="exportBackup()">🗂 Pura Backup</button></div>`};
 const balM=s.match(/([a-z]+)(?:\s+(?:patel|ben|desai|sharma))?\s+ka\s+(?:kitna\s+)?(?:baki|balance|udhaar\s+kitna)/)
  ||s.match(/([a-z]+)(?:'s)?\s+(?:pending\s+)?balance/)
  ||s.match(/([a-z]+)\s+का\s+(?:कितना\s+)?(?:बाकी|उधार)/)
  ||s.match(/([a-z]+)\s+નું\s+(?:કેટલું\s+)?(?:બાકી|ઉધાર)/);
 if(balM&&!/bill|order|बिल|બિલ/.test(s)){const c=findCust(balM[1]);
  return{text:c?`📒 ${c.name} ka baki ${rs(balance(c.id))}.`:`"${balM[1]}" naam ka customer nahi mila. Customers: ${S.customers.map(c=>c.name).join(", ")}`}}
 /* expense */
 if(/kharcha|kharch|bijli|rent|transport|expense|electricity|खर्च|बिजली|किराया|ખર્ચ|વીજળી|ભાડું/.test(s)&&!findProduct(s)){const amt=num(/(\d+)\s*(?:rs|rupees|₹|रुपये|રૂપિયા)?/);
  if(amt){const title=/bijli|electricity|बिजली|વીજળી/.test(s)?"Bijli bill":/rent|kiraya|किराया|ભાડું/.test(s)?"Dukaan rent":/transport/.test(s)?"Transport":"Kharcha";
   S.expenses.push({id:nid(),title,cat:title.split(" ")[0],amount:amt,date:new Date().toISOString()});
   return{text:`✓ ${title} — ${rs(amt)} kharcha likh diya. Day closing me khud kat jayega.`,steps:["Kharcha entry ho gayi","Day closing update"]}}}
 /* purchase */
 if(/mangwaya|mangwaye|supplier|order diya|मंगवाया|મંગાવ્યું/.test(s)&&!/bill|बिल|બિલ/.test(s)){const p=findProduct(s);const qty=num(/(\d+)\s*(?:pack|pkt|bag|btl|pcs|kg)?\s*(?:maggi|atta|salt|namak|milk|doodh|parle|oil|tel|rice|chawal|surf|colgate|coca|cola|bhujia|dove|soap|sabun)/)||num(/(\d+)/);
  const supM=raw.match(/^([A-Za-z ]+?)\s+se\s/i);
  if(p&&qty){const cost=num(/cost\s*(\d+)/)||p.cost;
   S.purchases.push({id:nid(),supplier:supM?supM[1].trim():"Supplier",pid:p.id,pname:p.name,qty,cost,total:qty*cost,status:"ordered",date:new Date().toISOString()});
   return{text:`🚚 Purchase order ban gaya — ${supM?supM[1].trim():"Supplier"} se ${qty} × ${p.name} (${rs(qty*cost)}). Samaan aane pe Business tab me "Samaan Aaya" dabana, stock khud badh jayega.`,steps:["Purchase order banaya","Supplier hisaab me entry"]}}}
 /* stock add / set */
 if(/aaye|aaya|stock badha|stock badhao|arrived|add stock|आए|आया|આવ્યા|આવ્યું/.test(s)&&!/bill|बिल|બિલ/.test(s)){const p=findProduct(s);const qty=num(/(\d+)/);
  if(p&&qty){p.stock+=qty;return{text:`✓ ${p.name} ka stock ${qty} badha diya — ab ${p.stock} ${p.unit} hai.`,steps:["Stock update ho gaya"]}}}
 const setM=s.match(/stock\s*(\d+)\s*(?:kar do|kardo|hai|set)/);
 if(setM){const p=findProduct(s);if(p){p.stock=+setM[1];return{text:`✓ ${p.name} ka stock ${p.stock} ${p.unit} set kar diya.`,steps:["Stock set ho gaya"]}}}
 const priceM=s.match(/(?:price|daam|rate)\s*(\d+)\s*(?:kar do|kardo|set)/);
 if(priceM){const p=findProduct(s);if(p){p.sell=+priceM[1];return{text:`✓ ${p.name} ki price ${rs(p.sell)} kar di.`,steps:["Price update ho gayi"]}}}
 /* payment received */
 const payM=raw.match(/([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:ne|ने|એ)\s+(?:₹\s*)?(\d+)\s*(?:rs\s*|रुपये\s*|રૂપિયા\s*)?(?:diye|diya|payment|jama|दिए|दिया|આપ્યા|આપ્યા છે)/i)
  ||raw.match(/([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:paid|gave|payment of)\s+(?:₹\s*)?(\d+)/i);
 if(payM){const{c,created}=ensureCust(payM[1]);const amt=+payM[2];
  S.entries.push({id:nid(),custId:c.id,kind:"payment",amount:amt,note:"Payment mila (Assistant)",date:new Date().toISOString()});
  return{text:`✓ ${c.name} se ${rs(amt)} payment mil gaya${created?" (naya customer bhi bana diya)":""}. Ab unka baki ${rs(balance(c.id))}.`,steps:["Khate me payment entry","Balance update: "+rs(balance(c.id))]}}
 /* udhaar entry (no bill) */
 const udhM=raw.match(/([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:ka|का|નું)\s+(?:₹\s*)?(\d+)\s*(?:rs\s*|रुपये\s*|રૂપિયા\s*)?(?:udhaar|उधार|ઉધાર)/i)
  ||raw.match(/(?:write|add)\s+(?:₹\s*)?(\d+)\s*(?:rs\s*)?(?:credit|udhaar)\s+for\s+([A-Za-z]+)/i);
 if(udhM&&!/bill|order|बिल|બિલ/.test(s)){const enStyle=/^\d+$/.test(udhM[1]);
  const{c,created}=ensureCust(enStyle?udhM[2]:udhM[1]);const amt=+(enStyle?udhM[1]:udhM[2]);
  S.entries.push({id:nid(),custId:c.id,kind:"credit",amount:amt,note:"Udhaar (Assistant)",date:new Date().toISOString(),due:new Date(Date.now()+7*864e5).toISOString()});
  return{text:`✓ ${c.name} ke khate me ${rs(amt)} udhaar likh diya${created?" (naya customer bhi bana diya)":""}. Kul baki ab ${rs(balance(c.id))}.`,steps:["Udhaar khata entry","Balance update: "+rs(balance(c.id))]}}
 /* ---- AUTO ORDER / BILL ---- */
 const items=[];const seen=new Set();
 for(const k in ALIAS){
  const re=new RegExp("(\\d+)?\\s*(?:pack|packs|pkt|bag|btl|pcs|kg|piece|पैक|પેક)?\\s*(?:of\\s+)?"+k+"(?![A-Za-z])","i");
  const m=s.match(re);
  if(m){const p=S.products.find(x=>x.name.toLowerCase().includes(ALIAS[k]));
   if(p&&!seen.has(p.id)){seen.add(p.id);items.push({p,qty:m[1]?+m[1]:1})}}
 }
 if(!items.length){const p=findProduct(s);if(p)items.push({p,qty:num(/(\d+)/)||1})}
 const isOrder=/bill|order|becha|becho|diya|de do|chahiye|payment|upi|cash|udhaar|credit|बिल|उधार|भुगतान|બિલ|ઉધાર|ચુકવણી/.test(s);
 if(items.length&&isOrder){
  const mode=/upi|online|gpay|phonepe|paytm/.test(s)?"upi":/udhaar|khata|khate|credit|उधार|खाता|ઉધાર|ખાતું|ખાતામાં/.test(s)?"udhaar":"cash";
  let custName=null;
  const cm=raw.match(/([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?\s+(?:ke\s+liye|के\s+लिए|માટે)/i)
   ||raw.match(/\bfor\s+([A-Za-z]+)(?:\s+(?:Patel|Ben|Desai|Sharma))?/i)
   ||raw.match(/^([A-Za-z]+)\s+ka\s+.*bill/i);
  if(cm&&!/maggi|atta|bill/i.test(cm[1]))custName=cm[1];
  if(mode==="udhaar"&&!custName)return{text:`📒 Udhaar bill ke liye customer ka naam batao bhai — jaise: "Ramesh ke liye ${items.map(i=>i.qty+" "+i.p.name.split(" ")[0]).join(" aur ")} ka udhaar bill banao". Naam naya hoga to customer khud ban jayega.`};
  const short=items.filter(i=>i.qty>i.p.stock);
  if(short.length)return{text:`⚠️ Bill rok diya bhai — stock kam hai:\n${short.map(i=>`• ${i.p.name}: chahiye ${i.qty}, hai sirf ${i.p.stock} ${i.p.unit}`).join("\n")}\n\nPehle stock mangwao — bolo "${short[0].p.name.split(" ")[0]} ke 20 pack aaye", phir wahi command dobara do. Galat bill kabhi nahi banega.`,
   steps:["Stock check kiya","Stock kam — bill roka"]};
  const disc=num(/(\d+)\s*%\s*(?:discount|छूट|ડિસ્કાઉન્ટ)/)||0;
  const gst=/gst/.test(s);
  const lines=items.map(i=>({pid:i.p.id,name:i.p.name,qty:i.qty,price:i.p.sell,cost:i.p.cost,amount:i.p.sell*i.qty}));
  const{bill,created}=createBill(lines,mode,custName,disc,gst);
  const steps=["Stock check ✓ ("+items.map(i=>i.p.name.split(" ")[0]+" "+i.p.stock+" bacha").join(", ")+")",
   "Bill #"+bill.no+" banaya — "+rs(bill.total),
   "Stock ghata diya ✓",
   mode==="udhaar"?"Udhaar khate me entry ✓ ("+bill.customer+" baki "+rs(balance(bill.custId))+")":"Payment "+mode.toUpperCase()+" record ✓"];
  if(created)steps.push("Naya customer "+bill.customer+" banaya ✓");
  return{text:`✓ Ho gaya bhai! ${items.map(i=>i.qty+" × "+i.p.name).join(", ")} ka bill ban gaya — ${rs(bill.total)} ${mode.toUpperCase()}${disc?" ("+disc+"% discount ke saath)":""}${gst?" GST ke saath":""}.`,steps,receipt:bill};
 }
 return{text:FALLBACK_TEXT[S.lang]};
}
let pendingConfirm=null;
function confirmReason(text){
 const s=text.toLowerCase();
 const disc=s.match(/(\d+)\s*%\s*(?:discount|छूट|ડિસ્કાઉન્ટ)/);
 if(disc&&+disc[1]>20)return disc[1]+"% discount bahut zyada hai";
 const qty=s.match(/(\d+)\s*(?:pack|packs|pkt|bag|btl|pcs|kg)\b/);
 if(qty&&+qty[1]>=25&&/bill|order/.test(s))return qty[1]+" units ka bada order hai";
 const amt=s.match(/(\d{5,})/);
 if(amt&&/udhaar|diye|diya|kharcha|payment/.test(s))return rs(+amt[1])+" ki badi entry hai";
 if(/stock\s*0\s*(?:kar do|kardo|set|कर दो|કરી દો)/.test(s))return "stock seedha 0 ho jayega";
 return null;
}
window.confirmPending=function(){const text=pendingConfirm;pendingConfirm=null;
 addMsg("bot","✓ Theek hai bhai, kar raha hun…");executeClauses(text)};
window.cancelPending=function(){pendingConfirm=null;
 addMsg("bot","✋ Ruk gaya bhai — kuch nahi kiya, data waise ka waisa hai. Chhota karke dobara bolo to kar dunga.")};
function executeClauses(text){
 let clauses;
 if(/bill|order|बिल|બિલ/.test(text.toLowerCase())&&!/(?:aur|and|और|અને)\s+.*(?:diye|sale|batao|udhaar likho|paid|बिक्री|વેચાણ)/i.test(text))clauses=[text];
 else clauses=text.split(/\s+aur\s+|\s+and\s+|\s+और\s+|\s+અને\s+|\s+phir\s+|;/i).map(x=>x.trim()).filter(Boolean);
 clauses.forEach((c,i)=>setTimeout(()=>{
  const before=dataSnapshot(),beforeJson=JSON.stringify(before);
  const r=runClause(c);
  if(JSON.stringify(dataSnapshot())!==beforeJson){
   undoStack.push({label:c,state:before});if(undoStack.length>8)undoStack.shift();
   r.html=(r.html||"")+'<div class="undorow"><button class="btn ghost small" onclick="undoLast()">↩ Galti ho gayi? Undo karo</button></div>';
  }
  addMsg("bot",r.text,r);render();
 },i*260));
}
function runCommand(text){
 text=normDigits(text);
 addMsg("user",text);
 if(/^\s*(?:↩\s*)?(undo|undo karo|wapas karo|galti ho gayi|वापस करो|પાછું કરો)\s*$/i.test(text)){undoLast();return}
 const reason=confirmReason(text);
 if(reason){pendingConfirm=text;
  addMsg("bot","✋ Ek second bhai — pehle confirm kar lo:",{html:`<div class="confirmbox"><b>"${esc(text)}"</b><br><span style="color:var(--dim)">${esc(reason)} — galti se type ho gaya ho to abhi rok sakte ho.</span>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:11px">
    <button class="btn small" onclick="confirmPending()">✓ Haan, kar do</button>
    <button class="btn ghost small" onclick="cancelPending()">✋ Nahi, ruk jao</button>
   </div></div>`});
  return}
 executeClauses(text);
}
let chatOpened=false;
window.openChat=function(prefill){
 $("#chat").classList.add("open");$("#fab").style.display="none";
 if(!chatOpened){chatOpened=true;
  addMsg("bot",GREETING[S.lang]);
  $("#sugg").innerHTML=suggestions().map(s=>`<button type="button">${esc(s)}</button>`).join("");
  $$("#sugg button").forEach(b=>b.onclick=()=>runCommand(b.textContent));
 }
 if(prefill)setTimeout(()=>runCommand(prefill),180);
 else setTimeout(()=>$("#chatInput").focus(),180);
};
function closeChat(){$("#chat").classList.remove("open");$("#fab").style.display="flex"}
function resetChat(){chatOpened=false;$("#msgs").innerHTML="";$("#sugg").innerHTML=""}
$("#fab").onclick=()=>openChat();
$("#chatX").onclick=closeChat;
$("#chatForm").onsubmit=e=>{e.preventDefault();const v=$("#chatInput").value.trim();if(!v)return;$("#chatInput").value="";runCommand(v)};
$("#micBtn").onclick=()=>{
 const Ctor=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Ctor){addMsg("bot","🎙 Is browser me mic support nahi hai — Chrome (Android/PC) me mic chalega. Abhi type karke bhejo, kaam waisa hi hoga.");return}
 const rec=new Ctor();rec.lang={hinglish:"hi-IN",english:"en-IN",hindi:"hi-IN",gujarati:"gu-IN"}[S.lang];rec.interimResults=false;
 const btn=$("#micBtn");btn.classList.add("rec");btn.textContent="●";
 rec.onresult=e=>{const txt=e.results[0][0].transcript;$("#chatInput").value=txt;runCommand(txt)};
 rec.onend=()=>{btn.classList.remove("rec");btn.textContent="🎙"};
 rec.onerror=()=>{btn.classList.remove("rec");btn.textContent="🎙";addMsg("bot","🎙 Mic se sun nahi paya — dobara try karo ya type karo.")};
 try{rec.start()}catch(_){btn.classList.remove("rec");btn.textContent="🎙"}
};
