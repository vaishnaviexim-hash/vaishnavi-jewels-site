/* VJ Tags - Bill tab (owner 16/10/2026, C-20261016-BILLS). Loaded by shim.js for owners and staff (not sales).
   Pieces are picked by design / tag number; the customer, bill number, date, gold rate (F, fine 24K per g) and
   W/s or Nett are typed in. The figures on screen are a preview; on "Save bill & make PDF" the server works the bill out
   again from the tags it holds, saves it under its number, and the PDF is printed from the saved figures. */
const VJ_BSRC = [["ref","Reference (friend / family)"],["old","Old customer"],["walk","Walk-in (passing by)"],["insta","Instagram / Facebook"],["ad","Meta ad / WhatsApp ad"],["google","Google search / Maps"],["web","Our website / Diamond Search"],["ai","ChatGPT / AI"],["quora","Quora"],["exh","Exhibition / event"],["other","Other"]]; // C-20261201-BILLSRC
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const fmt = n => "Rs " + Math.round(n).toLocaleString("en-IN");
  const B = { items: [], mode: "ws", settle: "fine", title: "Bill", g2g: "ws", photos: true, estPhotos: false, summ: true, nbb: false, disc: {}, rates: {}, quals: {}, oth: {}, frates: {}, prates: {}, pdrates: {}, mkamt: {}, designs: [], option: "", usd: 0 }; // designs / option / usd: C-20261027-ESTBILL // prates: polki rate per pc for this bill (C-20261017-POLKI)
  const MODES = { ws: "W/s", nett: "Nett", g2g: "Gold to Gold", item: "Gold Item" };
  const fineMode = () => B.mode === "g2g" || B.mode === "item";
  const g3 = n => Number(n || 0).toFixed(3) + " g";
  const tags0 = () => (window.VJ_TAGS_ALL ? window.VJ_TAGS_ALL() : window.VJ_TAGS ? window.VJ_TAGS() : []); // includes sold pieces so saved bills can be edited (C-20261026-SOLD)
  const tags = () => tags0().concat(vtags()); // + the new designs typed on an estimate (C-20261027-ESTBILL)
  // owner 27/10/2026 17:39 (C-20261027-ESTBILL): an Estimate is made exactly like a Bill (same formulas, modes, PDF) for stock pieces AND for new
  // designs typed without a tag (karat, net gold, chain tunch, diamond lines as Pcs x Ct/pc = total ct, polki, other). A "Diamonds" choice (as on the
  // tag / Natural VS GH / Natural VS IJ / Lab-grown Rs 23,000) prices every diamond line from the default rates. A USD rate (market USD-INR + Rs 1.50,
  // editable, remembered on this device) shows the amounts in US$ and prints them. The server prices everything again from the typed figures.
  const DKARATS = ["14K", "18K", "22K", "9K", "24K"], DQUALS = ["CVD", "VS IJ", "VS HI", "VS GH", "VVS EF"], DSHAPES = ["Round", "Choki", "Fancy", "Solitaire", "Polki"], QC = { "CVD": "42", "VS IJ": "2", "VS HI": "3", "VS GH": "4", "VVS EF": "5" };
  const DEF_RATES = { "CVD|Round": 23000, "CVD|Choki": 23000, "CVD|Fancy": 23000, "CVD|Solitaire": 23000, "VS GH|Round": 46000, "VS GH|Choki": 46000, "VS GH|Fancy": 85000, "VS HI|Round": 40000, "VS HI|Choki": 40000, "VS IJ|Round": 35000, "VS IJ|Choki": 35000 };
  const NON_DIAMOND = /POL|EMR|MOZ|RUBY|PEARL|MOTI|STONE|KUNDAN/i, OPT_NAMES = { gh: "Natural VS GH", ij: "Natural VS IJ", fg: "Natural VVS FG", lgd: "Laboratory-grown diamond" };
  // owner 07/11 13:52: "Other quality" on the bill - any quality typed (e.g. VS SI FG) with its own rate per ct (fancy rate optional)
  const optName = b => b && b.option === "own" ? (b.ownQ || (B.own && B.own.q) || "Other quality") : OPT_NAMES[b && b.option] || "";
  const num = v => { const n = parseFloat(String(v == null ? "" : v).replace(/,/g, "")); return isFinite(n) ? n : 0; };
  const defRate = (q, sh) => { const r = settings().defaultRates || DEF_RATES, v = Number(r[q + "|" + sh]) || Number(r[q + "|Round"]); return v > 0 ? v : 0; };
  // the rate a diamond line gets under the Diamonds choice (same rule as the server's vjQOptRate): polki / coloured stones keep their own rate
  function optRate(d, opt) { if (!opt || d.shape === "Polki" || /party/i.test(String(d.q || "")) || NON_DIAMOND.test(String(d.q || "") + " " + String(d.code || ""))) return Number(d.rate) || 0; if (opt === "lgd") return 23000;
    if (opt === "own") { const o = B.own || {}; return d.shape === "Fancy" && num(o.fancy) > 0 ? num(o.fancy) : num(o.rate); }
    if (opt === "fg") { const s3 = ["Round", "Choki", "Fancy"].includes(d.shape) ? d.shape : "Round", r3 = (settings().defaultRates || {})["VVS FG|" + s3]; return Number(r3) > 0 ? Number(r3) : (s3 === "Fancy" ? 95000 : 65000); } // owner 29/10 (C-20261029-VVSFG): natural VVS FG round / choki (baguette) 65,000, fancy 95,000 per ct
    const q = opt === "gh" ? "VS GH" : "VS IJ", sh = ["Round", "Choki", "Fancy"].includes(d.shape) ? d.shape : "Round"; return defRate(q, sh); }
  const newDesign = () => ({ desc: "", k: "14K", net: "", tunch: "", dias: [], ppcs: "", prate: "300", other: "" });
  // a typed design as a piece for vjBillCalc (id new-1, new-2 …); the same shape the server builds, so the preview matches the saved estimate
  function vtags() { return B.designs.map((d, i) => { const tv = String(d.tunch || "").trim(), tn = tv === "" ? 0 : Math.round(num(tv) * 1000) / 1000;
    const dias = d.dias.filter(x => num(x.ct) > 0).map(x => ({ q: x.q, shape: x.shape, pcs: Math.max(0, Math.round(num(x.pcs))), ct: Math.round(num(x.ct) * 1000) / 1000, rate: String(x.rate).trim() === "" ? defRate(x.q, x.shape) : Math.round(num(x.rate)) }));
    const ppcs = Math.max(0, Math.round(num(d.ppcs))), prate = String(d.prate).trim() === "" ? 300 : Math.round(num(d.prate)), other = Math.round(num(d.other));
    return { id: "new-" + (i + 1), label: String(d.desc || "").trim().slice(0, 60) || "New design", designNo: "", catName: "", kind: "design", newDesign: true,
      gold: [{ k: d.k, net: Math.round(num(d.net) * 1000) / 1000, ...(tn ? { tunch: tn } : {}) }], dias, ...(ppcs ? { polki: { pcs: ppcs, rate: prate } } : {}), ...(other ? { other: { amt: other } } : {}) }; }); }
  function designBad(d) { const bad = [], net = num(d.net), tv = String(d.tunch || "").trim(), tn = tv === "" ? 0 : num(tv), ppcs = num(d.ppcs), prate = String(d.prate).trim() === "" ? 300 : num(d.prate), other = num(d.other);
    if (!(net > 0)) bad.push("net gold weight"); if (tv !== "" && !(tn >= 0.3 && tn <= 1.1)) bad.push("chain tunch (0.300-1.100 or empty)");
    if (d.dias.some(x => num(x.ct) > 0 && !(String(x.rate).trim() === "" ? defRate(x.q, x.shape) : num(x.rate)) && x.shape !== "Polki")) bad.push("a diamond rate per ct");
    if (!(Number.isInteger(ppcs) && ppcs >= 0 && ppcs <= 10000) || ppcs > 0 && !(Number.isInteger(prate) && prate >= 1 && prate <= 100000)) bad.push("polki pcs and rate per pc"); if (!(Number.isInteger(other) && other >= 0)) bad.push("other charges in whole rupees"); return bad; }
  const el = (tag, props, kids) => { const e = document.createElement(tag); Object.assign(e, props || {}); (kids || []).forEach(k => e.append(k)); return e; };
  const fld = (label, input, flex) => { const l = el("label", {}, [label, input]); if (flex) l.style.flex = flex; return l; };
  const sel = (opts, val, txt) => { const s = el("select"); opts.forEach(o => s.append(el("option", { value: o, textContent: txt ? txt(o) : o, selected: o === val }))); return s; };
  function codeKeys(q) { const BY = {}; Object.keys(QC).forEach(k => { BY[QC[k]] = k; }); let buf = "", tm = 0; // shop codes on the keyboard: 42 CVD, 2 VS IJ, 3 VS HI, 4 VS GH, 5 VVS EF
    q.addEventListener("keydown", e => { if (!/^[0-9]$/.test(e.key)) return; e.preventDefault(); const t = Date.now(); buf = (t - tm < 900 ? buf : "") + e.key; tm = t;
      const v = BY[buf] || (buf.length > 1 ? BY[e.key] : null); if (v && q.value !== v) { q.value = v; q.dispatchEvent(new Event("change", { bubbles: true })); } if (!BY[buf] && BY[e.key]) buf = e.key; }); }
  function drawDesigns() {
    const box = $("bdes"); if (!box) return; box.textContent = "";
    if (B.designs.length) { B.title = "Estimate"; document.querySelectorAll("input[name=btitle]").forEach(x => { x.checked = x.value === "Estimate"; }); numField(); }
    B.designs.forEach((d, i) => {
      const card = el("div"); card.style.cssText = "border:1px dashed #b8963e;border-radius:8px;padding:10px;margin:8px 0;display:flex;flex-direction:column;gap:8px";
      // owner 27/10 18:05: a code typed here picks the stock piece (the line below is then not needed); blank = a new design typed in
      const cd = el("input", { value: "", autocomplete: "off", placeholder: "our code / tag no. / design no. - leave blank for a new design" }), cmsg = el("span", { className: "hint" }), cpick = el("div", { className: "row", style: "gap:8px" });
      const useCode = () => { const v = cd.value.trim(); cpick.textContent = ""; if (!v) { cmsg.textContent = ""; return; } const r = find(v);
        if (!r.length) { cmsg.textContent = "No piece with that code - fill the new design below."; return; }
        const take = t => { add(t); B.designs.splice(i, 1); drawDesigns(); render(); };
        if (r.length === 1) { take(r[0]); return; }
        cmsg.textContent = "Which one?"; r.forEach(t => { const b = el("button", { type: "button", className: "btn ghost", textContent: (t.designNo ? t.designNo + " · " : "") + t.label }); b.addEventListener("click", () => take(t)); cpick.append(b); }); };
      cd.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); useCode(); } }); cd.addEventListener("change", useCode);
      card.append(el("div", { className: "row", style: "align-items:end" }, [fld("Our code (stock piece)", cd, "2 1 260px"), cmsg]), cpick);
      const desc = el("input", { value: d.desc, maxLength: 60, autocomplete: "off", placeholder: "e.g. Bangles, new design" }), k = sel(DKARATS, d.k);
      const net = el("input", { value: d.net, inputMode: "decimal", autocomplete: "off", placeholder: "0.000" }), tu = el("input", { value: d.tunch || "", inputMode: "decimal", autocomplete: "off", placeholder: "chain only, e.g. 0.920" });
      desc.addEventListener("input", () => { d.desc = desc.value; render(); }); k.addEventListener("change", () => { d.k = k.value; render(); }); net.addEventListener("input", () => { d.net = net.value; render(); }); tu.addEventListener("input", () => { d.tunch = tu.value; render(); });
      const rm = el("button", { type: "button", className: "btn ghost", textContent: "Remove line" }); rm.addEventListener("click", () => { B.designs.splice(i, 1); drawDesigns(); render(); });
      card.append(el("strong", { textContent: "Line " + (i + 1) + " - new design (no code)" }), el("div", { className: "row" }, [fld("Description", desc, "2 1 220px"), fld("Karat", k), fld("Net gold (g)", net), fld("Chain tunch", tu)]));
      const dbox = el("div", { style: "display:flex;flex-direction:column;gap:6px" });
      d.dias.forEach((x, j) => {
        const std = DQUALS.includes(x.q), q = sel(DQUALS.concat(["Other"]), std ? x.q : "Other", o => QC[o] ? QC[o] + " · " + o : "Other (type)"), qo = el("input", { value: std ? "" : (x.q || ""), maxLength: 24, autocomplete: "off", placeholder: "e.g. VS SI FG", hidden: std }), sh = sel(DSHAPES, x.shape), pc = el("input", { value: x.pcs || "", inputMode: "numeric", autocomplete: "off", placeholder: "0" });
        const ce = el("input", { value: x.cents || "", inputMode: "decimal", autocomplete: "off", placeholder: "e.g. 0.22" }), ct = el("input", { value: x.ct, inputMode: "decimal", autocomplete: "off", placeholder: "0.00" });
        const rt = el("input", { value: x.rate, inputMode: "numeric", autocomplete: "off" }), xx = el("button", { type: "button", className: "btn ghost", textContent: "✕", ariaLabel: "Remove diamond line" });
        codeKeys(q);
        // Pcs x Ct/pc (typed in carats, 0.22 = 22 cents) fills the total carats: 121 x 0.22 = 26.62 ct (owner 27/10 17:27); carats typed by hand still work
        const auto = () => { const p = num(x.pcs), c = num(x.cents); if (p > 0 && c > 0) { x.ct = (Math.round(p * c * 100) / 100).toFixed(2); ct.value = x.ct; } render(); };
        const fill = () => { const def = defRate(x.q, x.shape); rt.placeholder = def ? "default " + def.toLocaleString("en-IN") : "enter rate"; if (!x.edited) { x.rate = def ? String(def) : ""; rt.value = x.rate; } };
        q.addEventListener("change", () => { const o = q.value === "Other"; qo.hidden = !o; x.q = o ? qo.value.trim().toUpperCase() : q.value; if (o) qo.focus(); fill(); render(); }); qo.addEventListener("input", () => { x.q = qo.value.trim().toUpperCase(); fill(); render(); }); // owner 07/11 13:52: any quality typed, rate typed by hand sh.addEventListener("change", () => { x.shape = sh.value; fill(); render(); });
        pc.addEventListener("input", () => { x.pcs = pc.value; auto(); }); ce.addEventListener("input", () => { x.cents = ce.value; auto(); });
        ct.addEventListener("input", () => { x.ct = ct.value; x.cents = ""; ce.value = ""; render(); }); rt.addEventListener("input", () => { x.rate = rt.value; x.edited = rt.value.trim() !== ""; render(); });
        xx.addEventListener("click", () => { d.dias.splice(j, 1); drawDesigns(); render(); }); fill();
        dbox.append(el("div", { className: "row", style: "align-items:end" }, [fld("Shape", sh), fld("Quality", el("span", {}, [q, qo])), fld("Pcs", pc), fld("Ct/pc", ce), fld("D Wt (ct)", ct), fld("Rate ₹/ct", rt), el("div", {}, [xx])]));
      });
      const addD = el("button", { type: "button", className: "btn ghost", textContent: "+ Diamond line" }); addD.addEventListener("click", () => { d.dias.push({ q: "CVD", pcs: "", cents: "", shape: "Round", ct: "", rate: "", edited: false }); drawDesigns(); render(); });
      const pp = el("input", { value: d.ppcs, inputMode: "numeric", autocomplete: "off", placeholder: "0" }), pr = el("input", { value: d.prate, inputMode: "numeric", autocomplete: "off" }), ot = el("input", { value: d.other, inputMode: "numeric", autocomplete: "off", placeholder: "0" });
      pp.addEventListener("input", () => { d.ppcs = pp.value; render(); }); pr.addEventListener("input", () => { d.prate = pr.value; render(); }); ot.addEventListener("input", () => { d.other = ot.value; render(); });
      card.append(el("strong", { textContent: "Diamonds" }), dbox, el("div", {}, [addD]), el("div", { className: "row", style: "align-items:end" }, [fld("Polki pcs", pp), fld("Polki rate per pc (Rs)", pr), fld("Other charges (Rs)", ot)]), el("div", { className: "actions", style: "margin:0" }, [rm]));
      box.append(card);
    });
  }
  // USD (C-20261027-ESTBILL): rate = market USD-INR + Rs 1.50 once a day; a rate typed by staff wins for the day (kept on this device)
  const USD_KEY = "vj_bill_usd", USD_ADD = 1.5;
  const usdLoad = () => { try { return JSON.parse(localStorage.getItem(USD_KEY) || "null") || null; } catch (e) { return null; } };
  const usdSave = (rate, manual) => { try { localStorage.setItem(USD_KEY, JSON.stringify({ rate, day: today(), manual: !!manual })); } catch (e) {} };
  const usdTxt = n => B.usd > 0 && n > 0 ? "US$ " + Math.round(n / B.usd).toLocaleString("en-US") : "";
  async function usdInit() {
    const u = usdLoad(), box = $("busd"), info = $("busdinfo"); if (!box) return;
    if (u && u.rate > 0 && u.manual && u.day === today()) { B.usd = u.rate; box.value = u.rate; info.textContent = "Rate typed today."; return; }
    if (u && u.rate > 0) { B.usd = u.rate; box.value = u.rate; }
    try { const r = await fetch("https://api.frankfurter.app/latest?from=USD&to=INR", { cache: "no-store" }); const j = await r.json(); const m = Number(j && j.rates && j.rates.INR); if (!(m > 50 && m < 200)) throw new Error("rate");
      B.usd = Math.round((m + USD_ADD) * 100) / 100; box.value = B.usd; usdSave(B.usd, false); info.textContent = `Market ${m.toFixed(2)} + Rs ${USD_ADD.toFixed(2)} (${j.date || today()}). Change it if needed.`; render();
    } catch (e) { info.textContent = B.usd ? "Could not fetch today's market rate - last rate kept." : "Could not fetch the market rate - type it."; }
  }
  const stockTags = () => tags().filter(t => t.status !== "sold");
  const settings = () => (window.VJ_SETTINGS && window.VJ_SETTINGS()) || {};
  const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const dmy = d => d.split("-").reverse().join("-");
  // VJ_BILL_CALC_START (same function in tags/bill.js - keep both copies identical)
  // Bills (owner 16/10/2026, C-20261016-BILLS / BILLS2), formulas from the owner's bills_and_estimates_1.xlsm sheet 'BILLS DIAMONDS'.
  // karat rate = F (fine 24K per g, typed on the bill) x purity. Making per g = Rs 650 if the first gold line is over 5 g, else 750.
  // W/s: gold = net x karat rate x 1.10 (10% wastage, none on 24K), making 650/750 per g.
  // Nett: gold = net x karat rate, making per g = (650 or 750) + 10% of the karat rate, rounded up to Rs 100.
  // Gold to Gold: fine gold due = net x (9K 0.4235, 14K 0.66, 18K 0.836, 22K 1.06, 24K 1), making 650/750 per g in rupees.
  // Gold Item: fine gold due = net x (9K 0.54, 14K 0.74, 18K 0.90, 22K 1.06, 24K 1), making already in the gold (none in rupees).
  // For Gold to Gold / Gold Item, settle 'fine' = customer gives the fine gold; 'amount' = fine x F is charged in rupees.
  // Diamonds = ct x the tag's rate, polki = pcs x rate per pc, plus other charges. Discount (C-20261016-BILLDISC) per piece, rupees or 'n%' of that piece's
  // rupee amount, never more than it. Rupee total less discount, rounded UP to Rs 500 (owner 17 Oct 2026; the rounding is never printed - the Total shown is the rounded figure, and with a discount the printed discount is reduced so the arithmetic holds); GST to the nearest rupee.
  // owner 28/10/2026 20:25 / 20:51 / 20:59 (C-20261028-SIGHRATE) 'universal rule': a diamond line with NO rate on its tag takes the default rate of its quality
  // (a rate written on the tag is always kept, e.g. a natural solitaire in a stock ring):
  // - VS SI GH codes (RVS-SI-GH, BVS.SI.GH, MVS-SI-GH, PSIGH, PVSGH, MSIGH ...) = VS GH: Round 46,000, Choki (baguette) 46,000, Fancy (marquise, pear ...) 85,000/ct
  // - SI IJ codes (RVS-SI-IJ ...) = VS IJ (Round 35,000/ct); SI HI codes (RSIHI, RVS-SI-HI, R+B+SIHI, BVS-SI-H) and SI I (RSI-I) = VS HI (Round 40,000/ct)
  // - lab-grown = the CVD rate: CVD/LGD codes, all solitaires (SOL...), C-VVS-VS-EF, C-B-VS-EF, C.DIA, DIAMOND, VVS-2-E, and on SAMPLE tags the VS FG codes
  //   (RVSFG, PVSFG, PAN-VVS-VS-FG, EM-VVS-VS-FG). Polki / stones are never filled in. Rates come from Gold rate & settings (default table below).
  const VJ_AUTO_DEF = { 'CVD|Round': 23000, 'CVD|Choki': 23000, 'CVD|Fancy': 23000, 'VS GH|Round': 46000, 'VS GH|Choki': 46000, 'VS GH|Fancy': 85000, 'VS HI|Round': 40000, 'VS HI|Choki': 40000, 'VS HI|Fancy': 75000, 'VS IJ|Round': 35000, 'VS IJ|Choki': 40000, 'VS IJ|Fancy': 75000 };
  function vjAutoRate(d, R, kind) { const q0 = String(d && d.q || ''), q = q0 + ' ' + String(d && d.code || ''), s0 = String(d && d.shape || '').toLowerCase(), sh = s0 === 'choki' ? 'Choki' : s0 === 'round' ? 'Round' : s0 === 'fancy' ? 'Fancy' : '';
    if (!sh || /POL|EMR|MOZ|RUBY|PEARL|MOTI|STONE|KUNDAN/i.test(q)) return 0;
    const fam = (/CVD|LGD|DIAMOND|VVS-?2-?E/i.test(q) || /^\s*(SOL|C-|C\.)/i.test(q0) || (kind === 'sample' && /FG/i.test(q))) ? 'CVD'
      : (/GH/i.test(q) && /SI|VS/i.test(q)) ? 'VS GH' : (/SI/i.test(q) && /IJ/i.test(q)) ? 'VS IJ' : (/SI/i.test(q) && (/HI/i.test(q) || /SI-?H\b/i.test(q) || /SI-?I\b/i.test(q))) ? 'VS HI' : ''; if (!fam) return 0;
    const T = R && typeof R === 'object' ? R : {}; return Number(T[fam + '|' + sh]) || VJ_AUTO_DEF[fam + '|' + sh] || 0; }
  const VJ_FINE = { g2g: { '9K': 0.4235, '14K': 0.66, '18K': 0.836, '22K': 1.06, '24K': 1 }, item: { '9K': 0.54, '14K': 0.74, '18K': 0.90, '22K': 1.06, '24K': 1 } };
  function vjBillCalc(tags, o) {
    const pur = Object.assign({ '24K': 1, '22K': 0.92, '18K': 0.76, '14K': 0.60, '9K': 0.385 }, o.purity || {}); // 9K = 38.5 tunch (owner 26/10 19:00)
    const m = Object.assign({ base: 650, small: 750, limit: 5, pct: 10, min: 1000 }, o.making || {}), F = Number(o.F) || 0;
    const mode = ['ws', 'nett', 'g2g', 'item'].includes(o.mode) ? o.mode : 'ws', fineMode = mode === 'g2g' || mode === 'item';
    const settle = fineMode ? (o.settle === 'amount' ? 'amount' : 'fine') : '';
  const g2gN = mode === 'g2g' && o.g2g === 'nett'; // owner 26/10 18:55 (C-20261026-G2GNETT): Gold to Gold on Nett = fine is net x purity (14K 0.60), making Rs 650/g (750 up to 5 g, min 1,000) + 10% wastage in rupees; on W/s = fine with 10% wastage (14K 0.66) + making
    const gstPct = o.gst == null ? 3 : Number(o.gst);
    const rows = tags.map(t => {
      const gl = (t.kind === 'sample' ? [{ k: '14K', net: Number(t.metal && t.metal.net) || 0 }] : (Array.isArray(t.gold) ? t.gold : []))
        .map(g => ({ k: String(g && g.k || ''), net: Number(g && g.net) || 0, tn: (n => n >= 0.3 && n <= 1.1 ? n : 0)(Number(g && g.tunch)) })).filter(g => g.net > 0);
      const tr0 = Number(t.kind === 'order' && t.order && t.order.rate), trT = tr0 >= 2000 && tr0 <= 50000 ? tr0 : (t.kind === 'order' && Number(t.gold24gAtTag) >= 2000 && Number(t.gold24gAtTag) <= 50000 ? Number(t.gold24gAtTag) : 0), Fo = trT || F; // the gold rate typed on the tag is used; only tags without one use today's rate F (owner 17/10, C-20261017-TAGRATE; was C-20261016-ORDERRATE)
      const Fx = Number(o.frates && o.frates[t.id]), Fr = Fx >= 2000 && Fx <= 50000 ? Fx : Fo; // rate typed for this piece on the bill (C-20261016-PIECERATE)
      // owner 17/10/2026 18:16 / 18:19 (C-20261017-CHAINTUNCH): a gold line marked as a chain (its own tunch tn) is gold = net x tunch x the fine rate,
      // fine gold (Gold to Gold / Gold Item) = net x tunch, with no making and no extra wastage. Making, its 5 g limit (first non-chain line) and the
      // Rs 1,000 minimum apply to the non-chain lines only.
      const kr = k => Fr * (Number(pur[k]) || 0), g0 = gl.find(g => !g.tn);
      let mk = 0;
      // owner 17/10/2026 17:00 (C-20261017-MAKINGMIN): making Rs 650/g (750/g when the first gold line is up to 5 g), never below Rs 1,000 a piece,
      // plus 10% wastage on the gold - in every mode (W/s: wastage in the gold value; Nett: wastage added to the making; Gold to Gold: in the fine factor)
      const tmk = Number(t.makingPerG), b = g0 ? (tmk >= 1 && tmk <= 100000 ? Math.round(tmk) : (g0.net > m.limit ? m.base : m.small)) : 0; if (g0 && mode !== 'item') mk = b; // C-20261101-TAGMAKING (owner 01/11 13:43): the tag's own making per g (Italian / special pieces) replaces 650/750; Rs 1,000 minimum, wastage and modes unchanged
      let gold = 0, net = 0, fine = 0, nc = 0, ng = 0;
      gl.forEach(g => { net += g.net;
        if (g.tn) { if (fineMode) fine += g.net * g.tn; else gold += g.net * g.tn * Fr * (mode === 'ws' ? 1.1 : 1); return; } // C-20261218-CHAINWST (owner 18/12): chain follows the mode's wastage - W/s +10%, Nett/g2g/Item as before
        nc += g.net;
        if (fineMode) { fine += g.net * (g2gN ? (Number(pur[g.k]) || 0) : (VJ_FINE[mode][g.k] || 0)); if (g2gN) ng += g.net * kr(g.k); }
        else { const v = g.net * kr(g.k) * (mode === 'ws' && g.k !== '24K' ? 1.1 : 1); gold += v; ng += v; } });
      fine = Math.round(fine * 1000) / 1000;
      if (settle === 'amount') gold = fine * Fr;
      const ov = o.rates && Array.isArray(o.rates[t.id]) ? o.rates[t.id] : []; // rates edited on the bill (C-20261016-BILLALL); the tag is not changed
      const dl = (Array.isArray(t.dias) ? t.dias : []).filter(Boolean).map((d, i) => ({ q: String(d.q || ''), shape: String(d.shape || '').slice(0, 20), ct: Number(d.ct) || 0, pcs: Math.max(0, Math.round(Number(d.pcs) || 0)), ratePc: Number(d.ratePc) > 0 ? Math.round(Number(d.ratePc)) : 0, tagRate: Number(d.rate) || 0, rate: Number(ov[i]) > 0 ? Number(ov[i]) : Number(ov[i]) === -1 ? 0 : (Number(d.rate) || vjAutoRate(d, o.defRates, t.kind)), auto: !(Number(ov[i]) !== 0 || Number(d.rate) > 0) && vjAutoRate(d, o.defRates, t.kind) > 0, idx: i })) // -1 = rate typed as 0 on the bill (owner 26/10 18:38: party diamond with no charge); ratePc: per-piece rate (C-20261218-DIAPC)
        .sort((x, y) => { const rk = s => { const v = { round: 0, choki: 1, fancy: 2 }[String(s || '').toLowerCase()]; return v === undefined ? 3 : v; }; return rk(x.shape) - rk(y.shape) || x.idx - y.idx; }); // owner 26/10: Round first, then Choki, then Fancy (C-20261026-DIAORDER)
      const ct = dl.reduce((a, d) => a + d.ct, 0), dia = dl.reduce((a, d) => a + (d.ratePc > 0 ? d.pcs * d.ratePc : d.ct * d.rate), 0), oth = Number(t.other && t.other.amt) || 0; // C-20261218-DIAPC: per-piece rate line = pcs x ratePc
      // polki (C-20261017-POLKI): pcs x the tag's rate per pc; the rate can be changed on the bill (prates), the tag is not changed
      const pk = t.polki && typeof t.polki === 'object' ? t.polki : null, ppcs = pk ? Math.max(0, Math.round(Number(pk.pcs) || 0)) : 0, ptag = pk ? Math.round(Number(pk.rate) || 0) : 0;
      const px = Number(o.prates && o.prates[t.id]), prate = ppcs ? (px >= 1 && px <= 100000 ? Math.round(px) : ptag) : 0;
    // party diamond (C-20261026-PARTYDIA, owner 26/10 18:14): the customer's own diamonds - setting charge ct x rate per ct (Rs 3,000 default), rate changeable on the bill (pdrates)
    const pdo = t.pdia && typeof t.pdia === 'object' ? t.pdia : null, pdCt = pdo ? Math.max(0, Math.round((Number(pdo.ct) || 0) * 1000) / 1000) : 0, pdPcs = pdo ? Math.max(0, Math.round(Number(pdo.pcs) || 0)) : 0, pdTag = pdCt ? (Math.round(Number(pdo.rate)) || 3000) : 0;
    const pdx = Number(o.pdrates && o.pdrates[t.id]), pdRate = pdCt ? (pdx >= 1 && pdx <= 100000 ? Math.round(pdx) : pdTag) : 0;
      const r = { id: t.id, label: String(t.label || ''), design: String(t.designNo || ''), cat: String(t.catName || ''),
        gold: gl.map(g => g.k + ' ' + g.net.toFixed(3) + ' g' + (g.tn ? ', tunch ' + g.tn.toFixed(3) : '')).join(' + '), chain: gl.length > 0 && !g0, mkWt: Math.round(nc * 1000) / 1000, F: Fr, Fdef: Fo, orderRate: Fo !== F, rateEdited: Fr !== Fo, net: Math.round(net * 1000) / 1000, fine, goldAmt: Math.round(gold),
        mkRate: 0, making: 0, ct: Math.round(ct * 100) / 100, diaAmt: Math.round(dia), polkiPcs: ppcs, polkiRate: prate, polkiTagRate: ppcs ? ptag : 0, polki: ppcs * prate, pdCt, pdPcs, pdRate, pdTagRate: pdTag, pd: Math.round(pdCt * pdRate), cert: String(t.remark || '').slice(0, 10), certNo: String(t.certNo || '').slice(0, 30), other: Math.round(oth), dias: dl };
      if (g0 && mode !== 'item' && nc > 0) { let mkAmt = Math.max(mk * nc, Number(m.min) || 0); if (mode === 'nett' || g2gN) mkAmt += ng * m.pct / 100; r.making = Math.round(mkAmt); r.mkRate = Math.round(r.making / nc); }
      { const mkx = o.mkamt && o.mkamt[t.id]; if (mkx != null && mkx !== '' && Number(mkx) >= 0 && mode !== 'item' && nc > 0) { r.making = Math.round(Number(mkx)); r.mkRate = Math.round(r.making / nc); r.mkFrozen = true; } } // C-20261029-BILLFROZEN (owner 29/10 13:27): a saved bill opened for Edit keeps its billed making; only a hand edit changes it
      r.amount = r.goldAmt + r.making + r.diaAmt + r.polki + r.pd + r.other;
      const dv = String(o.disc && o.disc[t.id] != null ? o.disc[t.id] : '').trim(), pm = dv.match(/^(\d+(?:\.\d+)?)\s*%$/), dn = Number(dv.replace(/[,\s]/g, ''));
      r.discTxt = pm ? Math.min(100, Number(pm[1])) + '%' : '';
      r.disc = Math.round(Math.min(r.amount, pm ? r.amount * Math.min(100, Number(pm[1])) / 100 : (dn > 0 ? dn : 0)));
      r.wt = r.net; r.net = r.amount - r.disc;
      return r;
    });
    let sum = rows.reduce((a, r) => a + r.amount, 0); const disc = rows.reduce((a, r) => a + r.disc, 0);
    // owner 27/10/2026 12:39 (C-20261027-OGBAL): Gold to Gold where the customer gives fine gold - the old gold received (OG no. + fine g, typed as a plain
    // plus figure) is set against the fine due; the balance fine x the party's fine gold rate (24K/g, default F) is added in rupees (more gold received = taken off)
    const fineDue = Math.round(rows.reduce((a, r) => a + r.fine, 0) * 1000) / 1000; let og = null, ogAmt = 0;
    if (mode === 'g2g' && settle === 'fine' && o.og && Number(o.og.fine) > 0) { const recv = Math.round(Number(o.og.fine) * 1000) / 1000, rt = Number(o.og.rate) >= 2000 && Number(o.og.rate) <= 50000 ? Number(o.og.rate) : F, bal = Math.round((fineDue - recv) * 1000) / 1000, amt = Math.round(bal * rt);
      const keep = !!o.og.keep; og = { no: String(o.og.no || '').slice(0, 20), due: fineDue, recv, bal, rate: rt, amt: keep ? 0 : amt }; if (keep) og.keep = true; else ogAmt = amt; } // owner 23/11 16:56 (C-20261123-G2GKEEP); 11/12 (C-20261211-G2GNET) ogAmt kept apart so the goods subtotal + GST are not floored to 0 when the old gold is a surplus: 'Keep balance as gold' - the balance fine stays as gold (grams), never rupees
    const after = Math.max(0, sum - disc);
    // owner 27/10/2026 13:35 (C-20261027-FINALAMT): a final amount typed for the bill - the discount is set so that total less discount + GST = that
    // amount exactly (no Rs 500 round-up); the bill prints only 'Final amount', the GST inside it stays in the record for the accountant
    const fin = Math.round(Number(o.final) || 0), finOk = fin > 0 && Math.abs((fin - after) - after * gstPct / 100) <= 2;
    const sub = finOk ? after : (ogAmt ? after : Math.ceil(after / 500) * 500), gst = finOk ? fin - after : Math.round(sub * gstPct / 100); // C-20261211-G2GNET: no Rs 500 round-up on a gold-settlement bill (the net stays exact)
    // owner 17/10 15:29 ('i dont want 26093, straight 26500'): the round-up sits inside the biggest piece's making charge (its
    // rate per g is shown for the new making), or in Other for Gold Item / no gold, so every printed figure adds up to the total.
    // A piece that is only chain has no making (C-20261017-CHAINTUNCH): the biggest other piece takes it; a bill of chains only puts it in Other.
    rows.forEach(r => { r.amt0 = r.amount; }); /* C-20261027-FINALAMT: amount before the round-up, for the discount spread */ const roundIn = sub - after;
    if (roundIn > 0 && rows.length) { const rc = rows.some(x => !x.chain) ? rows.filter(x => !x.chain) : rows, r = rc.reduce((a, x) => x.net > a.net ? x : a, rc[0]);
      if (mode !== 'item' && r.mkWt > 0) { r.making += roundIn; r.mkRate = Math.round(r.making / r.mkWt); } else r.other += roundIn;
      r.amount += roundIn; r.net += roundIn; sum += roundIn; }
    const fine = Math.round(rows.reduce((a, r) => a + r.fine, 0) * 1000) / 1000;
    return { mode, settle, g2g: mode === 'g2g' ? (g2gN ? 'nett' : 'ws') : '', rows, fine: settle === 'fine' ? (og ? (og.keep ? og.bal : 0) : fine) : 0, fineIn: fine, og, ogAmt, sum, disc, after, roundOff: 0, roundIn, sub, gstPct, gst, total: sub + gst + ogAmt, final: finOk ? fin : 0 };
  }
  // VJ_BILL_CALC_END

  function find(q) {
    q = String(q || "").trim().toUpperCase().replace(/\s+/g, ""); if (!q) return [];
    const n = x => String(x || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), nq = n(q);
    if (/^[A-Z]{3}\d+[A-Z]{3}$/.test(q)) { const c = stockTags().filter(t => t.code && String(t.code).toUpperCase() === q); if (c.length) return c; } // price code on the tag (C-20261016-BILLCODE)
    return stockTags().filter(t => String(t.no) === q && /^\d+$/.test(q) || nq && (n(t.designNo) === nq || n(t.label) === nq)).slice(0, 12);
  }
  function build() {
    const nav = document.querySelector("nav"); if (!nav || $("t-bill")) return;
    const b = document.createElement("button"); b.setAttribute("role", "tab"); b.id = "t-bill"; b.dataset.tab = "bill"; b.textContent = "Bill"; b.setAttribute("aria-selected", "false"); b.textContent = "Saved bills"; // owner 26/10/2026: new bills start from Price check > Bill now; this tab shows the saved bills (17:43 'where did my bills go?')
    const nt = nav.querySelector('[data-tab="new"]'); nav.insertBefore(b, nt ? nt.nextSibling : nav.querySelector('[data-tab="rates"]')); // owner 16/10: New tag, Bill, then the rest
    // owner 26/10/2026 17:48: menu order New tag, Tag, Tagged pieces, Find lost tag, Saved bills, (Ledger), Quote, Gold rate & settings
    const order = () => { const n = document.querySelector("nav"); if (!n) return; ["new", "check", "orders", "list", "find", "bill", "ledger", "quote", "rates"].forEach(k => { const x = n.querySelector('[data-tab="' + k + '"]'); if (x) n.appendChild(x); }); };
    order(); setTimeout(order, 1500); setTimeout(order, 5000);
    const sec = document.createElement("section"); sec.id = "p-bill"; sec.className = "card"; sec.hidden = true;
    // owner 01/12/2026 (C-20261201-BILLSRC): where the customer came from - for the monthly "Sales by source" (data + analytics)
    sec.innerHTML = `<div id="bform">
      <div class="actions" style="margin:0 0 8px"><button type="button" class="btn ghost" id="bback">&larr; Back to Bill</button></div>
      <h2>1 · Customer &amp; bill</h2>
      <p class="hint" id="bcusthint"></p>
      <div class="row" style="align-items:center"><button type="button" class="btn ghost" id="bshot">&#128247; Contact screenshot &rarr; fill name &amp; mobile<#128247; Contact screenshot &rarr; fill name, mobile &amp; city</button><input type="file" id="bshotf" accept="image/*" hidden><span class="hint" id="bshotmsg">or paste a screenshot here (Ctrl+V)</span></div>
      <div class="row"><label>Mobile No. <input id="bmob" inputmode="tel" autocomplete="off" maxlength="20" placeholder="98xxxxxxxx"></label>
        <label>Name <input id="bname" autocomplete="off" maxlength="60"></label>
        <label>City <input id="bcity" autocomplete="off" maxlength="40"></label>
        <label>How did they find us? <select id="bsrc"><option value="">- choose -</option>${VJ_BSRC.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label></div>
      <div class="row"><label style="flex:2 1 260px">Address (line) <input id="baddr" autocomplete="off" maxlength="160" placeholder="house / flat / shop no., building, street"></label>
        <label>Area / Society <input id="barea" autocomplete="off" maxlength="80"></label>
        <label>State <input id="bstate" autocomplete="off" maxlength="40" placeholder="e.g. Gujarat"></label>
        <label>PIN code <input id="bpin" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="395007"></label></div>
      <p class="hint" style="margin-top:0">Address is optional - fill it when the goods go by courier (it prints on the delivery challan).</p>
      <div class="row"><label>Number <input id="bno" autocomplete="off" maxlength="20" placeholder="bill book number"></label>
        <label>Date <input id="bdate" type="date"></label>
        <label><span id="bFl">Gold Rate (F) per g, 24K</span> <input id="bF" inputmode="decimal" autocomplete="off"><input id="bFtag" inputmode="decimal" autocomplete="off" title="Type a new gold rate - it is used for every piece on this bill" style="display:none"></label></div>
      <div class="seg" role="radiogroup" aria-label="Gold calculation">
        <label><input type="radio" name="bmode" value="ws" checked> W/s</label>
        <label><input type="radio" name="bmode" value="nett"> Nett</label>
        <label><input type="radio" name="bmode" value="g2g"> Gold to Gold</label>
        <label><input type="radio" name="bmode" value="item"> Gold Item</label></div>
      <p class="hint" id="bmodehint"></p>
      <div class="seg" role="radiogroup" aria-label="Settle gold as" id="bsettle" hidden style="margin-top:8px">
        <label><input type="radio" name="bset" value="fine" checked> Customer gives fine gold</label>
        <label><input type="radio" name="bset" value="amount"> Charge the gold in rupees</label></div>
      <div class="seg" role="radiogroup" aria-label="Gold to Gold on" id="bg2g" hidden style="margin-top:8px">
        <label><input type="radio" name="bg2g" value="ws" checked> Gold to Gold on W/s (10% wastage in the fine)</label>
        <label><input type="radio" name="bg2g" value="nett"> Gold to Gold on Nett (wastage in the making)</label></div>
      <div class="row" id="bog" hidden style="margin-top:8px"><label>OG no. (old gold, if received) <input id="bogno" list="bogdl" autocomplete="off" maxlength="80" placeholder="pick or type"><datalist id="bogdl"></datalist><span class="hint" id="bognext" style="display:block"></span><button type="button" class="btn ghost" id="bogregb" style="margin-top:4px">OG register</button></label></label><label>Old gold received, fine g <input id="bogfine" inputmode="decimal" autocomplete="off" maxlength="10" placeholder="e.g. 8.000"></label><label>Party fine gold rate, 24K/g <input id="bograte" inputmode="decimal" autocomplete="off" maxlength="8" placeholder="rate at order time"></label><label style="display:flex;align-items:center;gap:6px;margin-top:6px"><input type="checkbox" id="bogkeep"> Keep balance as gold (grams, not rupees)</label></div>
      <div class="seg" role="radiogroup" aria-label="Title" style="margin-top:8px">
        <label><input type="radio" name="btitle" value="Bill" checked> Bill</label>
        <label><input type="radio" name="btitle" value="Estimate"> Estimate</label></div>
      <div class="seg" role="radiogroup" aria-label="Whose customer" style="margin-top:8px">
        <label><input type="radio" name="bcust" value="" checked> Whose customer: not set</label>
        <label><input type="radio" name="bcust" value="mihir"> Mihir</label>
        <label><input type="radio" name="bcust" value="shilpi"> Shilpi ji</label>
        <label><input type="radio" name="bcust" value="abhinav"> Abhinav</label></div>
      <div class="seg" role="radiogroup" aria-label="Diamonds priced as" style="margin-top:8px">
        <label><input type="radio" name="bopt" value="" checked> Diamonds as on the tag</label>
        <label><input type="radio" name="bopt" value="gh"> Natural VS GH</label>
        <label><input type="radio" name="bopt" value="ij"> Natural VS IJ</label>
        <label><input type="radio" name="bopt" value="fg"> Natural VVS FG (Rs 65,000/ct, fancy 95,000)</label>
        <label><input type="radio" name="bopt" value="lgd"> Lab-grown (Rs 23,000/ct)</label>
        <label><input type="radio" name="bopt" value="own"> Other quality <input id="boq" maxlength="24" autocomplete="off" placeholder="e.g. VS SI FG" style="width:120px"> Rs/ct <input id="bor" inputmode="numeric" autocomplete="off" placeholder="rate" style="width:90px"> fancy Rs/ct <input id="borf" inputmode="numeric" autocomplete="off" placeholder="same" style="width:90px"></label></div>
      <h2>2 · Pieces</h2>
      <div class="row" style="align-items:end"><label style="flex:2 1 220px">Code on the tag, tag number or design number <input id="bq" autocomplete="off" placeholder="e.g. abc270xyz, 803 or 1436"></label>
      <div><button type="button" class="btn" id="badd">Add piece</button></div><div><button type="button" class="btn ghost" id="bnewdes">+ Add line (estimate): our code, or blank = new design</button></div></div>
      <div id="bpick" class="row" style="gap:8px"></div>
      <div id="bdes"></div>
      <div class="list"><table class="items" style="min-width:820px"><thead><tr><th>Piece</th><th>Gold</th><th>Gold value</th><th>Making</th><th>Diamonds</th><th id="bpolh" hidden>Polki / Party dia.</th><th>Other</th><th>Amount</th><th>Discount<br><span style="font-weight:400;text-transform:none">Rs or %</span></th><th>Net</th><th></th></tr></thead><tbody id="brows"></tbody></table></div>
      <label style="flex-direction:row;align-items:center;gap:8px;color:var(--fg);margin-top:8px"><input type="checkbox" id="bphoto" checked style="width:auto"> <span id="bphotol">Show piece photos on the bill</span></label>
      <label id="bsummrow" hidden style="flex-direction:row;align-items:center;gap:8px;color:var(--fg);margin-top:4px;margin-left:26px"><input type="checkbox" id="bsumm" checked style="width:auto"> Summary only – no breakup (gold g, karat, total diamond ct, final amount)</label>
      <label style="flex-direction:row;align-items:center;gap:8px;color:var(--fg);margin-top:4px"><input type="checkbox" id="bnbb" style="width:auto"> Stamp <b>No Buy Back · No Exchange</b> on this bill</label>
      <div id="bdlv" style="margin-top:8px;padding:8px 10px;border:1px dashed var(--line);border-radius:8px"><b>Delivered with</b> <span class="hint">(boxes / bags given + certificates - printed on the bill)</span>
        <div id="bdlvrows" class="row" style="gap:8px;margin-top:6px"></div>
        <div class="row" style="gap:8px;margin-top:4px"><button type="button" class="btn ghost" id="bdlvbox">+ Box</button><button type="button" class="btn ghost" id="bdlvbag">+ Bag</button>
        <label style="flex-direction:row;align-items:center;gap:6px;color:var(--fg)"><input type="checkbox" id="bdcert" style="width:auto"> Diamond certificate</label>
        <label style="flex-direction:row;align-items:center;gap:6px;color:var(--fg)"><input type="checkbox" id="bhcert" checked style="width:auto"> Hallmark certificate</label></div></div>
      <div class="row" style="margin-top:8px;align-items:end"><label>Final amount - what the customer pays (optional) <input id="bfinal" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="e.g. 152000" style="max-width:180px"></label><button type="button" class="btn ghost" id="bfinalgo">Set final amount</button></div><p class="hint" id="bfinalhint">Type the final figure (e.g. 152000): the discount is worked out so the bill closes at exactly that amount. The bill prints only the final amount.</p>
      <table class="sum"><tr id="bfinerow" hidden><td><b>Fine gold to receive</b></td><td id="bfine"><b>—</b></td></tr><tr id="bogrow" hidden><td id="bogl">Balance fine gold</td><td id="bogamt">—</td></tr><tr><td>Total</td><td id="bsum">—</td></tr><tr id="bdiscrow" hidden><td>Less discount</td><td id="bdisc">—</td></tr><tr hidden><td>Total after discount</td><td id="bsub">—</td></tr>
        <tr><td id="bgstl">GST 3%</td><td id="bgst">—</td></tr><tr class="total"><td>Bill total</td><td id="btotal">—</td></tr><tr><td>In US dollars (approx.)</td><td id="busdtot">—</td></tr></table>
      <div class="row" style="align-items:end"><label style="max-width:220px">USD rate (Rs per US$) <input id="busd" inputmode="decimal" autocomplete="off" placeholder="e.g. 89.50"></label><span class="hint" id="busdinfo" style="flex:1 1 200px"></span></div>
      <p class="hint" id="bnote"></p>
      <p class="hint" id="beditnote" hidden style="color:#8a5a00;font-weight:600"></p>
      <div class="actions"><button type="button" class="btn" id="bsave">Save bill &amp; make PDF</button><button type="button" class="btn ghost" id="bclear">Clear</button></div>
      <p class="hint" id="bmsg"></p><div class="actions" id="bout" hidden></div>
      </div>
      <h2>Saved bills</h2>
      <p class="hint">A new bill starts from Tag &gt; Bill now. A vendor chain is tagged on New tag (Chain + vendor name) and billed like any piece.</p>
      <div class="actions" style="margin:0 0 8px"><button type="button" class="btn" id="bnewest">New estimate (stock pieces or a new design)</button></div>
      <div class="row" style="align-items:end"><label style="flex:0 1 200px">Month <input id="bmonth" type="month"></label><label style="flex:0 1 220px">Customer name, mobile or code (all bills) <input id="bfmob" autocomplete="off" maxlength="40" placeholder="name, mobile, design / bill no."></label>
        <div class="actions" style="margin:0"><button type="button" class="btn ghost" id="bxl">Download summary (Excel)</button><button type="button" class="btn ghost" id="bxlall">All months (Excel)</button><button type="button" class="btn ghost" id="bxwa" hidden>WhatsApp party bills</button><button type="button" class="btn ghost" id="bchselb" title="Tick bills of one party below, then make one challan for the parcel">&#128424; Delivery challan for selected</button></div></div>
      <div class="row" style="align-items:end;margin-top:6px"><label style="flex:0 1 170px">Print from <input id="bpfrom" type="date"></label><label style="flex:0 1 170px">to <input id="bpto" type="date"></label>
        <div class="actions" style="margin:0"><button type="button" class="btn" id="bpall" title="One copy of every bill for these dates (and the customer typed above) - or only the ticked bills">&#128424; Print all bills (1 copy each)</button></div></div>
      <div class="list"><table class="items" style="min-width:640px"><thead><tr><th>Date</th><th>Number</th><th>Type</th><th>Customer</th><th>Design · item</th><th>Amount (without GST)</th><th>Fine gold</th><th>By</th><th></th></tr></thead><tbody id="bbook"></tbody></table></div>
      <p class="hint" id="bbookmsg"></p>
      <div id="bsrcsum" style="margin-top:10px"></div>
      <details id="bboxst" style="margin-top:12px;border:1px solid var(--line);border-radius:8px;padding:8px 10px"><summary style="cursor:pointer"><b>&#128230; Box &amp; bag stock</b> <span class="hint" id="bboxsum"></span></summary>
        <div class="list" style="margin-top:6px"><table class="items" style="min-width:520px"><thead><tr><th>Box / bag</th><th style="text-align:right">In stock</th><th style="text-align:right">Reorder at</th><th style="text-align:right">On order</th><th style="text-align:right">Used (bills)</th></tr></thead><tbody id="bboxrows"></tbody></table></div>
        <div id="bboxed" hidden style="margin-top:8px"><div class="row" style="align-items:end"><label style="flex:0 1 210px">Received (Chaman invoice) <select id="bboxt"></select></label><label style="flex:0 1 90px">Qty <input id="bboxq" inputmode="numeric" maxlength="5"></label><label style="flex:0 1 150px">Invoice no. <input id="bboxinv" maxlength="40" autocomplete="off"></label><div class="actions" style="margin:0"><button type="button" class="btn" id="bboxadd">+ Add to stock</button></div></div>
          <p class="hint">Stock goes down by itself from 'Delivered with' on every saved bill. Reorder: minimum 25 per size.</p></div>
        <p class="hint" id="bboxmsg"></p></details>`;
    $("p-rates").parentNode.insertBefore(sec, $("p-rates"));
    document.querySelectorAll("nav button").forEach(x => x.addEventListener("click", () => {
      const on = x.dataset.tab === "bill"; sec.hidden = !on; if (on) { document.querySelectorAll('[id^="p-"]').forEach(p => { if (p !== sec) p.hidden = true; }); prefill(); numField(); render(); loadBook(); boxInit(); $("bform").hidden = true; window.scrollTo({ top: 0 }); } // owner 26/10 17:49: the Saved bills tab shows only saved bills & estimates
      document.querySelectorAll("nav button").forEach(y => y.setAttribute("aria-selected", y === x ? "true" : "false"));
    }));
    $("badd").addEventListener("click", pick); $("bq").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); pick(); } });
    document.querySelectorAll("input[name=bmode]").forEach(r => r.addEventListener("change", () => { B.mode = r.value; render(); }));
    document.querySelectorAll("input[name=bset]").forEach(r => r.addEventListener("change", () => { B.settle = r.value; render(); }));
    document.querySelectorAll("input[name=bg2g]").forEach(r => r.addEventListener("change", () => { B.g2g = r.value; render(); })); // C-20261026-G2GNETT
    document.querySelectorAll("input[name=btitle]").forEach(r => r.addEventListener("change", () => { if (r.value === "Bill" && B.designs.length) { r.checked = false; document.querySelector('input[name=btitle][value=Estimate]').checked = true; $("bmsg").textContent = "A new design (no tag) can only go on an Estimate. Remove the design to make a Bill."; return; } if (r.value === "Estimate" && B.title !== "Estimate") estDefaults(); B.title = r.value; numField(); }));
    { const oq = $("boq"), orr = $("bor"), orf = $("borf"), upd = () => { B.own = { q: oq.value.trim().toUpperCase(), rate: orr.value.trim(), fancy: orf.value.trim() }; const r = document.querySelector("input[name=bopt][value=own]"); if (!r.checked) { r.checked = true; B.option = "own"; } render(); }; B.own = B.own || { q: "", rate: "", fancy: "" }; [oq, orr, orf].forEach(i => i.addEventListener("input", upd)); }
    document.querySelectorAll("input[name=bopt]").forEach(r => r.addEventListener("change", () => { B.option = r.value; if (!B.editNo && !B.revOf) B.rates = {}; render(); })); /* C-20261029-BILLFROZEN: on Edit the billed diamond rates stay */ // C-20261027-ESTBILL: diamonds choice resets the per-line rate edits
    document.querySelectorAll("input[name=bcust]").forEach(r => r.addEventListener("change", () => { B.cust = r.value; })); // C-20261027-ESTOWNER: whose customer (Mihir / Shilpi ji / Abhinav) - for the follow-up reminder and the morning report, not printed
    $("bnewdes").addEventListener("click", () => { B.designs.push(newDesign()); drawDesigns(); render(); $("bmsg").textContent = ""; });
    $("bnewest").addEventListener("click", () => { $("bclear").click(); $("bform").hidden = false; B.title = "Estimate"; document.querySelectorAll("input[name=btitle]").forEach(x => { x.checked = x.value === "Estimate"; }); numField(); window.scrollTo({ top: 0, behavior: "smooth" }); setTimeout(() => { const n = $("bq"); if (n) n.focus(); }, 120); });
    $("busd").addEventListener("input", () => { const v = Math.round(num($("busd").value) * 100) / 100; B.usd = v > 50 && v < 200 ? v : 0; if (B.usd) { usdSave(B.usd, true); $("busdinfo").textContent = "Rate typed today."; } render(); }); usdInit();
    $("bmonth").value = today().slice(0, 7); bShotInit(); $("bmonth").addEventListener("change", e => { if (e.isTrusted) B.monthPicked = true; loadBook(); }); /* C-20261201-BILLPREVMONTH: a month the user picks stays */ { let tm = 0; $("bfmob").addEventListener("input", () => { B.fcity = null; clearTimeout(tm); tm = setTimeout(loadBook, 350); }); } // owner 26/10 17:58: type a mobile no. and see all that customer's bills
    $("bxl").addEventListener("click", () => xl($("bmonth").value || today().slice(0, 7))); $("bxlall").addEventListener("click", () => xl("all")); $("bxwa").addEventListener("click", e => partyWA(e.currentTarget));
    $("bF").addEventListener("input", () => { editF(); render(); }); /* C-20261101-EDITRATES */
    /* owner 01/12 19:00: the gold rate box "from the tag" is now typeable - a new rate is put on every piece's Gold cell (same as typing it per piece) */
    { const ft = $("bFtag"), go = () => { const v = Number(String(ft.value).replace(/[^0-9.]/g, "")) || 0; if (!(v >= 2000 && v <= 50000)) return; document.querySelectorAll("input.brate[data-frate]").forEach(i => { i.value = String(v); i.dispatchEvent(new Event("input", { bubbles: true })); }); render(); };
      ft.addEventListener("change", go); ft.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } }); } $("bogregb").addEventListener("click", ogReg); /* C-20261101-OGREG */ /* owner 27/10 18:08: "Amount before GST" box removed - only the final amount is typed */ $("bfinalgo").addEventListener("click", applyFinal); $("bfinal").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); applyFinal(); } }); /* C-20261027-FINALAMT */  ["bogno", "bogfine", "bograte"].forEach(i => $(i).addEventListener("input", () => totals())); $("bogkeep").addEventListener("change", () => totals()); /* C-20261123-G2GKEEP */ /* C-20261027-OGBAL */  /* owner 27/10 12:21 (C-20261027-BILLTARGET) */ $("bdate").addEventListener("change", numField); $("bphoto").addEventListener("change", () => { if (B.title === "Estimate") { B.estPhotos = $("bphoto").checked; if (!B.estPhotos) B.summ = true; } else B.photos = $("bphoto").checked; phSync(); render(); }); $("bsumm").addEventListener("change", () => { B.summ = $("bsumm").checked; }); /* C-20261101-ESTSUMMARY */ $("bnbb").addEventListener("change", () => { B.nbb = $("bnbb").checked; });
    $("bclear").addEventListener("click", () => { estDefaults(); dlvLoad(null); B.editNo = null; B.revOf = null; /* C-20261105-ESTREOPEN */ B.final = 0; { const bf = $("bfinal"); if (bf) bf.value = ""; } { const bt = $("btarget"); if (bt) bt.value = ""; ["bogno", "bogfine", "bograte"].forEach(i => { const x = $(i); if (x) x.value = ""; }); } { const n = $("beditnote"); if (n) { n.hidden = true; n.textContent = ""; } } $("bsave").textContent = "Save bill & make PDF"; document.querySelectorAll("input[name=btitle]").forEach(x => { x.disabled = false; }); B.items = []; B.designs = []; drawDesigns(); B.option = ""; document.querySelectorAll("input[name=bopt]").forEach(x => { x.checked = x.value === ""; }); B.cust = ""; document.querySelectorAll("input[name=bcust]").forEach(x => { x.checked = x.value === ""; }); B.nbb = false; $("bnbb").checked = false; B.nbbAuto = false; B.disc = {}; B.rates = {}; B.quals = {}; B.oth = {}; B.frates = {}; B.prates = {}; B.pdrates = {}; B.mkamt = {}; $("bcusthint").textContent = ""; ["bname", "bcity", "bmob", "bno", "bq", "bF", "baddr", "barea", "bstate", "bpin", "bsrc"].forEach(i => $(i).value = ""); $("bdate").value = ""; $("bmsg").textContent = ""; $("bout").hidden = true; prefill(); numField(); render(); });
    $("bsave").addEventListener("click", save); $("bchselb").addEventListener("click", chSel); $("bpall").addEventListener("click", e => printAll(e.currentTarget)); // owner 07/11 16:25 (C-20261107-PRINTALL) // C-20261102-CHMULTI
    $("bback").addEventListener("click", () => { const c = document.querySelector('nav button[data-tab="check"]'); if (c) c.click(); });
  }
  // owner 26/10/2026 (C-20261026-BILLNOW): Price check > Bill now opens a fresh bill with that piece; weights come from the tag (not editable),
  // the gold rate and diamond / polki rates can be changed for this bill only; name, mobile and city are asked first.
  window.VJ_BILL_NOW = id => { if (!$("p-bill")) return; $("bclear").click(); $("bform").hidden = false; const t = tags().find(x => x.id === id);
    B.title = "Bill"; B.fromEst = ""; document.querySelectorAll("input[name=btitle]").forEach(x => { x.checked = x.value === "Bill"; }); /* C-20261104-SAVEBILLFIX: Bill now / Save & make bill always open a BILL (B- series) - before, an earlier Estimate left the screen in Estimate */
    document.querySelectorAll('[id^="p-"]').forEach(p => { p.hidden = p.id !== "p-bill"; });
    document.querySelectorAll("nav button").forEach(y => y.setAttribute("aria-selected", "false"));
    prefill(); numField(); if (t) add(t); loadBook();  window.scrollTo({ top: 0, behavior: "smooth" }); setTimeout(() => { const n = $("bmob"); if (n) n.focus(); }, 120); }; // owner 26/10 17:51: mobile first, the party's name and city fill in
  window.VJ_BILL_ADD = id => { const t = tags().find(x => x.id === id); if (t) add(t); }; // Orders pending > Bill all (C-20261026-ORDERSDUE)
  // owner 27/10 17:54 (C-20261027-ESTBILL): "New estimate" on the Bill (price check) tab - a fresh Estimate, stock pieces by code and / or a new design
  window.VJ_EST_NEW = () => { if (!$("p-bill")) return; $("bclear").click(); $("bform").hidden = false;
    document.querySelectorAll('[id^="p-"]').forEach(p => { p.hidden = p.id !== "p-bill"; }); document.querySelectorAll("nav button").forEach(y => y.setAttribute("aria-selected", "false"));
    prefill(); B.title = "Estimate"; document.querySelectorAll("input[name=btitle]").forEach(x => { x.checked = x.value === "Estimate"; }); numField(); loadBook(); window.scrollTo({ top: 0, behavior: "smooth" }); setTimeout(() => { const n = $("bq"); if (n) n.focus(); }, 120); };
  // C-20261016-BILLBOOK: estimate numbers are given by the server (E-YYMM-NN, from 01 each month); bill numbers are typed
  // C-20261029-CONTACTSHOT (owner 29/10/2026 11:26): choose or paste a screenshot of a saved phone contact -> name and mobile are filled
  // (the server asks Claude to read only the name and number; the screenshot is not kept). Typing a name / mobile still works as before.
  function bShotInit() {
    const btn = $("bshot"), fi = $("bshotf"), msg = $("bshotmsg"), form = $("bform"); if (!btn || !fi || !msg || btn.dataset.ok) return; btn.dataset.ok = "1";
    const shrink = f => new Promise((res, rej) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL("image/jpeg", 0.85).split(",")[1]); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("not an image")); }; im.src = u; });
    const read = async f => {
      if (!f || !/^image\//.test(f.type || "")) { msg.textContent = "Please choose a screenshot (an image)."; return; }
      btn.disabled = true; msg.textContent = "Reading the screenshot...";
      try {
        const photo = await shrink(f);
        const r = await fetch("/api/vj/contactshot", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ photo, type: "image/jpeg", city: true }) }); // owner 17/11 14:12: city from the screenshot too
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.status);
        if (!j.name && !j.mobile && !j.city) { msg.textContent = "Could not read a name or number in this screenshot - please type them."; return; }
        if (j.city) setTimeout(() => { const c = $("bcity"); if (c && !c.value.trim()) { c.value = j.city; c.dispatchEvent(new Event("input", { bubbles: true })); } }, 1600);
        if (j.mobile) { const m = $("bmob"); m.value = j.mobile; m.dispatchEvent(new Event("input", { bubbles: true })); m.dispatchEvent(new Event("change", { bubbles: true })); }
        if (j.name && !$("bname").value.trim()) $("bname").value = j.name;
        setTimeout(() => { if (j.name && !$("bname").value.trim()) $("bname").value = j.name; }, 1500);
        msg.textContent = "From screenshot: " + (j.name || "(no name)") + ", " + (j.mobile || "(no number)") + ", " + (j.city || "(no city)") + (j.others && j.others.length ? " - other numbers: " + j.others.join(", ") : "") + ". Please check before saving.";
      } catch (e) { msg.textContent = "Could not read the screenshot (" + (e.message || e) + "). Please type the name and mobile."; }
      finally { btn.disabled = false; fi.value = ""; }
    };
    btn.addEventListener("click", () => fi.click());
    fi.addEventListener("change", () => read(fi.files && fi.files[0]));
    if (form) form.addEventListener("paste", e => { const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(x => /^image\//.test(x.type)); if (it) { e.preventDefault(); read(it.getAsFile()); } });
  }
  function numField() { const e = B.title === "Estimate", n = $("bno"); n.disabled = true; n.value = ""; const d = $("bdate").value || today(); // owner 16/10: bill numbers automatic too
    n.placeholder = B.revOf && e ? "revision of " + B.revOf + " (-R2, -R3 …)" : "automatic (" + (e ? "E-" : "B-") + d.slice(2, 4) + d.slice(5, 7) + "-01, 02 …)";
    { const sv = $("bsave"); if (sv && !B.editNo && !B.revOf) sv.textContent = e ? "Send on my WhatsApp" : "Save bill & make PDF"; } phSync(); } // C-20261028-ESTNOTBILL
  // owner 01/11/2026 13:30 (C-20261101-ESTSUMMARY): on an ESTIMATE the photo option starts OFF every time (not remembered) and under it
  // "Summary only" starts ON: the PDF then shows per piece only gold g + karat and total diamond ct, and the final amount as the full estimate.
  // Photo ON = the full estimate with photos (summary ignored); photo OFF + summary OFF = full breakup without photos. Bills are unchanged.
  function estDefaults() { B.estPhotos = false; B.summ = true; }
  const phOn = () => B.title === "Estimate" ? B.estPhotos : B.photos;
  function phSync() { const p = $("bphoto"), s = $("bsumm"), row = $("bsummrow"), l = $("bphotol"); if (!p || !s || !row) return; const e = B.title === "Estimate";
    p.checked = !!phOn(); if (l) l.textContent = e ? "Show piece photos on the estimate (full details)" : "Show piece photos on the bill";
    row.hidden = !e; s.disabled = !!B.estPhotos; s.checked = !B.estPhotos && !!B.summ; row.style.opacity = B.estPhotos ? "0.5" : ""; }
  // owner 27/10/2026 12:48 (C-20261027-BILLNAME): Saved bills - type a name (e.g. Prachi) and every Prachi's bills show, with one button per party
  // (name · city · mobile, bill count) to narrow to that party; a party with a mobile then works exactly like typing the mobile (Excel, WhatsApp).
  function partyPick(list) { let w = $("bfpick"); if (!w) { w = document.createElement("div"); w.id = "bfpick"; w.className = "row"; w.style.cssText = "gap:8px;flex-wrap:wrap;margin:6px 0"; $("bfmob").closest(".row").after(w); } w.textContent = "";
    const ps = new Map(); list.filter(b => !b.cancelled).forEach(b => { const d = String(b.mobile || "").replace(/\D/g, "").slice(-10), k = d.length === 10 ? "m" + d : "n" + String(b.name || "").toLowerCase() + "|" + String(b.city || "").toLowerCase(); const p = ps.get(k) || { name: b.name || "", city: b.city || "", mob: d.length === 10 ? d : "", n: 0 }; p.n++; ps.set(k, p); });
    if (!ps.size || (ps.size < 2 && B.fcity == null)) return;
    w.appendChild(Object.assign(document.createElement("span"), { className: "hint", textContent: ps.size > 1 ? ps.size + " parties - tap one:" : "Party:" }));
    ps.forEach(p => { const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost"; b.textContent = p.name + (p.city ? " · " + p.city : "") + (p.mob ? " · " + p.mob : "") + " (" + p.n + (p.n === 1 ? " bill)" : " bills)");
      b.addEventListener("click", () => { if (p.mob) { $("bfmob").value = p.mob; B.fcity = null; } else { $("bfmob").value = p.name; B.fcity = String(p.city).toLowerCase(); } loadBook(); }); w.appendChild(b); }); }
  // owner 28/10/2026 19:53 (C-20261028-ESTNOTBILL): estimates are not bills - only name, number and whose customer are kept, for the follow-up
  // C-20261104-SAVEBILLFIX (owner 04/11 11:48): an estimate becomes a real bill - the Bill screen opens in BILL mode with its pieces and party (same format and
  // formulas as any bill); Save gives the next B- number and the server marks the estimate "Converted → B-xxxx" (kept, linked both ways). Abhinav / Shilpiji only.
  function estConv(e, m) { const all = tags().filter(t => t.status !== "sold"), ids = (Array.isArray(e.ids) && e.ids.length ? e.ids.filter(i => all.some(t => t.id === i)) : [])
      .concat(...(Array.isArray(e.ids) && e.ids.length ? [] : String(e.items || "").split(",").map(s => s.trim().split(/\s+/)[0]).filter(Boolean).map(d => { const h = all.filter(t => String(t.designNo || "") === d || String(t.label || "").toUpperCase() === d.toUpperCase()); return h.length === 1 ? [h[0].id] : []; })));
    const u = [...new Set(ids)]; if (!u.length) { m.textContent = "Could not find the piece(s) of " + e.no + " in stock (" + (e.items || "no list") + ") - open Bill now on the piece and press Save."; return; }
    window.VJ_BILL_NOW(u[0]); u.slice(1).forEach(i => window.VJ_BILL_ADD(i)); B.fromEst = e.no;
    if (!$("bname").value.trim()) $("bname").value = String(e.name || "").replace(/\s*ji$/i, ""); if (!$("bmob").value.trim() && e.mobile) $("bmob").value = e.mobile; if (!$("bcity").value.trim() && e.city) $("bcity").value = e.city;
    { const n = $("beditnote"); if (n) { n.hidden = false; n.textContent = "Converting estimate " + e.no + " (" + fmt(e.total) + ") into a BILL - check and press Save. The bill is worked out with today's bill formulas."; } } render(); }
  async function loadEst() {
    let pn = $("estpanel"); const host = $("bbookmsg"); if (!host) return;
    if (!pn) { pn = document.createElement("div"); pn.id = "estpanel"; pn.style.marginTop = "18px";
      pn.innerHTML = `<h2>Estimates sent - follow-ups</h2><p class="hint">Estimates are not saved as bills. Only the customer's name and number are kept here; the person whose customer it is gets a WhatsApp reminder 2 days after the estimate (and once more 3 days later) until it is marked below.</p>
        <div class="row" style="align-items:end;gap:8px"><label style="flex:0 1 200px">Show <select id="estst"><option value="open">To follow up</option><option value="done">Followed up</option><option value="all">All</option></select></label></div>
        <div class="list"><table class="items" style="min-width:640px"><thead><tr><th>Date</th><th>Number</th><th>Customer</th><th>Mobile</th><th>Amount</th><th>Whose customer</th><th>Reminder</th><th></th></tr></thead><tbody id="estrows"></tbody></table></div><p class="hint" id="estmsg"></p>`;
      host.after(pn); $("estst").addEventListener("change", loadEst);
      /* C-20261105-ESTREOPEN: on a phone each estimate is a small card (no sideways scrolling to reach Reopen / Edit) */
      const css = document.createElement("style"); css.textContent = "@media (max-width:640px){#estpanel table.items{min-width:0!important}#estpanel thead{display:none}#estpanel tbody tr{display:flex;flex-wrap:wrap;gap:2px 12px;padding:10px 0;border-bottom:1px solid rgba(0,0,0,.12)}#estpanel tbody td{border:0;padding:0;white-space:normal!important}#estpanel tbody td:nth-child(3){flex-basis:100%;order:-1;font-weight:600}#estpanel tbody td:last-child{flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}#estpanel tbody td:last-child select{flex:1 1 140px}}"; pn.appendChild(css); }
    const body = $("estrows"), m = $("estmsg");
    try { const r = await fetch("/api/vj/estimates?status=" + encodeURIComponent($("estst").value), { credentials: "same-origin" }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
      body.textContent = "";
      // owner 01/12/2026 (C-20261201-ESTAUTOHIDE): estimates older than 10 days drop off "To follow up" by themselves (kept, still under "All")
      let hid = 0; if ($("estst").value === "open") { const lim = new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10); j.estimates = j.estimates.filter(e => { const ok = String(e.date || "") >= lim; if (!ok) hid++; return ok; }); }
      setTimeout(() => { if (hid && m) m.textContent = hid + " older estimate" + (hid === 1 ? "" : "s") + " (over 10 days) hidden here - choose 'All' to see " + (hid === 1 ? "it" : "them") + "."; }, 0);
      j.estimates.forEach(e => { const tr = document.createElement("tr"); const td = x => { const c = document.createElement("td"); c.textContent = x; tr.appendChild(c); return c; };
        td(dmy(e.date)); { const c = td(""); if (e.convTo) { const a = document.createElement("button"); a.type = "button"; a.className = "btn ghost"; a.textContent = e.no + " → " + e.convTo; a.title = "Open bill " + e.convTo + " (PDF)"; a.addEventListener("click", () => reprint(e.convTo, a)); c.appendChild(a); } else c.textContent = e.no; } /* C-20261104-SAVEBILLFIX */ { const c = td(e.name + (e.city ? ", " + e.city : "")); if (e.items) { const h = document.createElement("div"); h.className = "hint"; h.textContent = e.items; c.appendChild(h); } }
        td(e.mobile || ""); td(fmt(e.total)); td(e.custName || "-");
        td(e.status === "open" ? (e.reminders ? e.reminders + " sent" : e.due ? "on " + dmy(e.due) : "-") : ({ won: "Bought", lost: "Not buying", done: "Followed up", converted: "Converted → " + (e.convTo || "bill"), revised: "Revised → " + String(e.revTo || "").replace(/^.*-(R\d+)$/, "$1") })[e.status] + (e.doneByName ? " (" + e.doneByName + ")" : "") + (e.note ? " - " + e.note : ""));
        const x = document.createElement("td"); x.style.whiteSpace = "nowrap";
        const setSt = async (st, ctl) => { if (st === "won" && j.canConv && e.status === "open") { estConv(e, m); return; } /* C-20261104-SAVEBILLFIX: Bought = make the bill */
          const note = st === "open" ? "" : (prompt("Note (optional) for " + e.no + " - " + e.name, "") || "").slice(0, 120); ctl.disabled = true;
          try { const r = await fetch("/api/vj/estimate/done", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ no: e.no, status: st, note }) }); const k = await r.json().catch(() => ({})); if (!r.ok) throw new Error(k.error || r.status); await loadEst(); if (st !== "open") m.textContent = e.no + " (" + e.name + ") moved to \"Followed up\" - choose Show: Followed up or All to see it. Nothing is deleted."; }
          catch (er) { ctl.disabled = false; m.textContent = "Not changed: " + (er.message || er); } };
        const live = e.status !== "converted" && e.status !== "revised";
        // C-20261105-ESTREOPEN: Reopen / Edit for every login (latest version only; a revised one shows where it went, a converted one its bill)
        if (live) { const ro = document.createElement("button"); ro.type = "button"; ro.className = "btn"; ro.textContent = "Reopen / Edit"; ro.title = "Open " + e.no + " on the Bill screen, change it and send it again (saved as the next revision)"; ro.addEventListener("click", () => estOpen(e, ro, m)); x.appendChild(ro); }
        if (live && (e.status === "open" || e.status === "won" || e.status === "done") && j.canConv) { const cb = document.createElement("button"); cb.type = "button"; cb.className = "btn ghost"; cb.textContent = "Convert to bill"; cb.addEventListener("click", () => estConv(e, m)); x.appendChild(cb); } /* C-20261104-SAVEBILLFIX: Abhinav / Shilpiji */
        if (live) { const sl = document.createElement("select"); sl.setAttribute("aria-label", "Mark " + e.no); sl.style.cssText = "width:auto;margin-left:4px";
          (e.status === "open" ? [["", "Mark as…"], ["won", "Bought"], ["lost", "Not buying"], ["done", "Followed up"]] : [["", "Mark as…"], ["open", "Back to follow-up"]]).forEach(([v, t]) => sl.append(Object.assign(document.createElement("option"), { value: v, textContent: t })));
          sl.addEventListener("change", () => { const v = sl.value; sl.value = ""; if (v) setSt(v, sl); }); x.appendChild(sl); }
        tr.appendChild(x); body.appendChild(tr); });
      m.textContent = j.estimates.length ? j.estimates.length + " shown. " + j.open + " still to follow up." : ($("estst").value === "open" ? "Nothing to follow up." : "None.");
      if (j.fix && !B.fixShown && ((j.fix.done || []).length || (j.fix.candidates || []).length || (j.fix.skipped || []).length)) { B.fixShown = true; m.textContent += ((j.fix.done || []).length ? " Made into bills (Save & make bill fix 04/11): " + j.fix.done.join("; ") + "." : "") + ((j.fix.candidates || []).length ? " Other estimates on Generate-tag pieces (use Convert to bill if they were bills): " + j.fix.candidates.join("; ") + "." : "") + ((j.fix.skipped || []).length ? " Not converted: " + j.fix.skipped.join("; ") + "." : ""); }
    } catch (e) { m.textContent = "Could not load the estimates (" + (e.message || e) + ")."; }
  }
  // C-20261103-BILLDISC (owner 16:29-16:30): quick entry in the Saved bills row - Received ₹ (a normal receipt) and, for Abhinav / Shilpiji, Discount ₹
  // (a plain amount off the balance, after GST; the bill itself is not changed; the server checks who may do it). "= GST" fills the bill's GST amount.
  function payQuick(b, cell, canDisc, canFinal) { /* C-20261204-FINALEDIT: canFinal = Mihir bhai / Shyam / owners: "Final ₹" = what the party finally pays */ const mk = (t, p) => Object.assign(document.createElement(t), p || {}), wrap = mk("div", { style: "display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:3px;justify-content:flex-end" }), open = mk("button", { type: "button", className: "btn ghost", textContent: "+ Pay", title: "Enter money received" + (canDisc ? " / a discount" : "") + " for " + b.no });
    open.style.cssText = "padding:2px 8px;font-size:12.5px";
    const box = mk("span", { hidden: true }), rc = mk("input", { placeholder: "Recd ₹", inputMode: "decimal", title: "Received now (₹)" }), md = mk("select", { title: "How paid" });
    box.style.cssText = "display:inline-flex;flex-wrap:wrap;gap:4px;align-items:center"; rc.style.cssText = "width:84px;padding:3px 5px"; md.style.cssText = "width:auto;padding:3px 4px";
    [["cash", "Cash"], ["upi", "UPI"], ["bank", "Bank (NEFT)"]].forEach(([v, t]) => md.appendChild(mk("option", { value: v, textContent: t }))); /* owner rule 03/11: no card payments */
    const rf = mk("input", { placeholder: "NEFT ref / UTR", hidden: true, maxLength: 40, title: "Bank transfer reference (needed)" }); rf.style.cssText = "width:120px;padding:3px 5px"; md.addEventListener("change", () => { rf.hidden = md.value !== "bank"; if (!rf.hidden) rf.focus(); });
    const ds = mk("input", { placeholder: "Disc ₹", inputMode: "decimal", title: "Discount allowed (₹, off the balance - the bill stays the same)" }), gc = mk("button", { type: "button", className: "btn ghost", textContent: "= GST", title: "Discount = this bill's GST " + fmt(b.gst || 0) }), ok = mk("button", { type: "button", className: "btn", textContent: "✓", title: "Save" }), ms = mk("span", { className: "hint" });
    ds.style.cssText = "width:76px;padding:3px 5px"; gc.style.cssText = "padding:2px 6px;font-size:12px"; ok.style.cssText = "padding:3px 10px";
    gc.addEventListener("click", () => { ds.value = String(Math.min(Number(b.gst) || 0, Number(b.balance) || 0)); ds.focus(); });
    const fn = mk("input", { placeholder: "Final ₹", inputMode: "decimal", title: "Final amount the party pays (e.g. bill 33,000 -> 32,000). Only lowers the amount due; the bill items stay the same." }); fn.style.cssText = "width:84px;padding:3px 5px";
    box.append(rc, md, rf); if (canFinal) box.append(fn); if (canDisc) box.append(ds); if (canDisc && Number(b.gst) > 0) box.append(gc); box.append(ok, ms);
    open.addEventListener("click", () => { box.hidden = !box.hidden; open.textContent = box.hidden ? "+ Pay" : "×"; if (!box.hidden) rc.focus(); });
    const go = async () => { const r = num(rc.value), d = canDisc ? num(ds.value) : 0, f = canFinal && fn.value.trim() !== "" ? num(fn.value) : null;
      if (f !== null) { if (!(f >= 0)) { ms.textContent = "type the final ₹"; return; } ok.disabled = true; ms.textContent = "…";
        try { const x = await fetch("/api/vj/bill/disc", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ no: b.no, final: String(Math.round(f)), date: today() }) }); const jj = await x.json().catch(() => ({})); if (!x.ok) throw new Error(jj.error || x.status);
          fn.value = ""; ms.textContent = "✓"; $("bbookmsg").textContent = b.no + ": final amount " + fmt(f) + " saved (balance now " + fmt(jj.balance) + ")."; ok.disabled = false; if (!(r > 0) && !(d > 0)) { setTimeout(loadBook, 600); return; } }
        catch (e) { ms.textContent = ""; $("bbookmsg").textContent = b.no + ": final amount not saved (" + (e.message || e) + ")."; ok.disabled = false; return; } }
      if (!(r > 0) && !(d > 0)) { ms.textContent = "type an amount"; return; } if (r + d > (Number(b.balance) || 0)) { ms.textContent = "more than Bal " + fmt(b.balance); return; } if (r > 0 && md.value === "bank" && rf.value.trim().length < 3) { ms.textContent = "type the NEFT ref"; rf.hidden = false; rf.focus(); return; } ok.disabled = true; ms.textContent = "…";
      const P = (u, body) => fetch(u, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(async x => { const jj = await x.json().catch(() => ({})); if (!x.ok) throw new Error(jj.error || x.status); return jj; });
      try { if (r > 0) await P("/api/vj/receipt", { bill: b.no, mode: md.value, ref: md.value === "bank" ? rf.value.trim() : "", amount: String(Math.round(r)), date: today(), note: "Saved bills quick entry" }); if (d > 0) await P("/api/vj/bill/disc", { no: b.no, amount: String(Math.round(d)), date: today() });
        ms.textContent = "✓"; $("bbookmsg").textContent = b.no + ": " + (r > 0 ? "received " + fmt(r) : "") + (r > 0 && d > 0 ? ", " : "") + (d > 0 ? "discount " + fmt(d) : "") + " saved."; setTimeout(loadBook, 600); }
      catch (e) { ms.textContent = ""; $("bbookmsg").textContent = b.no + ": not saved (" + (e.message || e) + ")."; ok.disabled = false; } };
    ok.addEventListener("click", go); [rc, ds, fn].forEach(i => i.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } }));
    wrap.append(open, box); cell.appendChild(wrap); }
  // C-20261201-BILLSRC (owner 01/12/2026): "Sales by source" for the month shown - which channel actually brings sales (data + analytics)
  function srcSum(list) {
    const w = $("bsrcsum"); if (!w) return; w.textContent = ""; const L = Object.fromEntries(VJ_BSRC); const g = new Map();
    list.filter(b => !b.cancelled).forEach(b => { const k = b.src || ""; const v = g.get(k) || { n: 0, amt: 0 }; v.n++; v.amt += Number(b.sub != null ? b.sub : b.total) || 0; g.set(k, v); });
    if (!g.size) return; const h = document.createElement("h3"); h.textContent = "Sales by source (this month)"; h.style.margin = "6px 0"; w.appendChild(h);
    const t = document.createElement("table"); t.className = "tbl"; const tr0 = document.createElement("tr"); ["Source", "Bills", "Sale (Rs, before GST)"].forEach(x => { const th = document.createElement("th"); th.textContent = x; tr0.appendChild(th); }); t.appendChild(tr0);
    [...g.entries()].sort((a, b) => b[1].amt - a[1].amt).forEach(([k, v]) => { const tr = document.createElement("tr"); [k ? L[k] || k : "Not filled (old bills)", String(v.n), fmt(v.amt)].forEach((x, i) => { const td = document.createElement("td"); td.textContent = x; if (i) td.style.textAlign = "right"; tr.appendChild(td); }); t.appendChild(tr); });
    w.appendChild(t); }
  // owner 02/12/2026 14:49: Saved bills search also by our code number - design / tag no. (40489, VP14/360), bill no. (B-2612-01) or any part of the mobile
  function billCodeHit(b, q) { const d = q.replace(/\D/g, ""); if (String(b.no || "").toLowerCase().replace(/\s+/g, "").includes(q)) return true;
    if ((b.rows || []).some(r => [r.design, r.label, r.tag, r.code].some(x => x != null && String(x).toLowerCase().replace(/\s+/g, "").includes(q)))) return true;
    return /^\d+$/.test(q) && d.length >= 4 && String(b.mobile || "").replace(/\D/g, "").includes(d); }
  async function loadBook() { loadEst();
    const body = $("bbook"), m = $("bbookmsg"); if (!body) return; const mo = $("bmonth").value || today().slice(0, 7); const fraw = String(($("bfmob") || {}).value || "").trim(), fq = /[a-z]/i.test(fraw) ? "" : fraw.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""), byMob = fq.length >= 7, codeQ = !byMob && /\d/.test(fraw) && fraw.replace(/\s/g, "").length >= 3 ? fraw.toLowerCase().replace(/\s+/g, "") : "", fnm = !byMob && !codeQ && /[a-z]/i.test(fraw) && fraw.replace(/\s/g, "").length >= 2 ? fraw.toLowerCase().replace(/\s*ji$/, "").replace(/\s+/g, " ") : ""; /* owner 27/10 12:48 (C-20261027-BILLNAME): name or mobile */
    try { const r = await fetch("/api/vj/bills?month=" + encodeURIComponent(byMob || fnm || codeQ ? "all" : mo), { credentials: "same-origin" }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); if (codeQ) j.bills = j.bills.filter(b => billCodeHit(b, codeQ)); /* owner 02/12 14:49: our code no. (design/tag no. e.g. 40489, VP14), bill no. or part of a mobile also finds the bills */ if (byMob) j.bills = j.bills.filter(b => String(b.mobile || "").replace(/\D/g, "").includes(fq)); if (fnm) { j.bills = j.bills.filter(b => String(b.name || "").toLowerCase().replace(/\s+/g, " ").includes(fnm)); if (B.fcity != null) j.bills = j.bills.filter(b => String(b.city || "").toLowerCase() === B.fcity); } partyPick(fnm ? j.bills : []); { const pb = byMob ? j.bills.find(b => !b.cancelled) : null; B.party = pb ? { name: pb.name, city: pb.city, mobile: pb.mobile } : null; $("bxwa").hidden = !pb; $("bxl").textContent = pb ? "Download party bills (Excel)" : "Download summary (Excel)"; $("bxlall").hidden = !!pb; }
      if (B.isAb === undefined) { try { const u = await window.claude.use("user"); const em = u ? await u.id() : ""; B.isAb = !!(j.canCancel && em && em !== "vaishnavijewels@gmail.com"); } catch (e) { B.isAb = false; } } // C-20261029-TALLY: Abhinav only
      if (!B.monthPicked && !byMob && !fnm && mo === today().slice(0, 7) && !(j.bills || []).some(b => !b.cancelled)) { const [yy, mm] = mo.split("-").map(Number); $("bmonth").value = mm === 1 ? (yy - 1) + "-12" : yy + "-" + String(mm - 1).padStart(2, "0"); m.textContent = "No bills yet this month - showing last month."; return loadBook(); } // C-20261201-BILLPREVMONTH (owner: 'bills disappeared' on 1st of month)
      try { srcSum(j.bills || []); } catch (e) {} // C-20261201-BILLSRC
      body.textContent = ""; let tot = 0, ft = 0; // ft: fine gold to receive (Gold to Gold / Gold Item bills) - kept apart from the rupees (owner 26/10 18:54)
      let nc = 0;
      // owner 16/10: a cancelled bill's line leaves the screen for everyone (still kept, still in the Excel) (C-20261016-HIDECANCELLED, C-20261016-NOSHOWCANCELLED)
      j.bills.slice().reverse().forEach(b => { if (b.cancelled) { nc++; return; } else { tot += (b.sub != null ? b.sub : b.total) || 0; ft += Number(b.fine) || 0; } const tr = document.createElement("tr"); const td = (x, cl) => { const e = document.createElement("td"); if (cl) e.className = cl; e.textContent = x; tr.appendChild(e); return e; };
        td(dmy(b.date)); td(b.no); const ty = td(b.title); if (b.cancelled) { const s = document.createElement("div"); s.style.cssText = "color:#a12b2b;font-weight:600"; s.textContent = "CANCELLED"; const r = document.createElement("div"); r.className = "hint"; r.textContent = b.cancelled; ty.append(s, r); tr.style.opacity = "0.75"; }
        td(b.name + (b.city ? ", " + b.city : "") + (String(b.mobile || "").trim() ? " · " + String(b.mobile).trim() : "")); /* owner 02/11 15:13 (C-20261102-BILLPARTYMOB): name, city · mobile in one cell to copy */ { const pc = td((b.rows || []).map(r => (r.design ? r.design + " · " : "") + (r.cat || "") + (r.label ? " (" + r.label + ")" : "")).join("\n")); pc.style.whiteSpace = "pre-line"; } /* owner 27/10 12:49 (C-20261027-BILLDESIGN): design no. + category on Saved bills */ { const tt = td(fmt(b.sub != null ? b.sub : b.total), "num"); if (b.sub != null && b.gst) tt.appendChild(Object.assign(document.createElement("div"), { className: "hint", textContent: "with GST " + fmt(b.total) })); /* owner 29/10/2026 13:23 (C-20261029-NOGST): amount without GST for everyone */ if (b.received != null) { const dsc = Number(b.discount) || 0; tt.appendChild(Object.assign(document.createElement("div"), { className: "hint", textContent: b.settled ? "Settled" : "Paid " + fmt(b.received) + (dsc ? " · Disc " + fmt(dsc) : "") + (b.balance <= 0 && !(b.fineDue > 0) ? " · Fully paid ✓" : " · Bal " + fmt(b.balance)) }));
          if (!b.settled && b.balance > 0) payQuick(b, tt, !!j.canDisc, !!j.canFinal); } /* C-20261103-BILLDISC: Received ₹ + Discount ₹ right in the row */ } /* C-20261017-LEDGER */ td(b.fine ? g3(b.fine) : "—", "num"); td(b.by || "");
        const x = document.createElement("td"); x.style.whiteSpace = "nowrap";
        /* owner 29/10/2026 13:16 (C-20261029-TALLY): tick = this bill is entered in Tally; the line is struck through so nobody enters it twice.
           Kept in settings/main.tally. Owner 29/10 13:20: shown ONLY to Abhinav - for everyone else Saved bills stays exactly as before. */
        if (B.isAb) { const tl = (window.VJ_SETTINGS ? (window.VJ_SETTINGS().tally || {}) : {}); const lb = document.createElement("label"); lb.title = "Ticked = entered in Tally"; lb.style.cssText = "display:inline-flex;align-items:center;gap:4px;margin-right:6px;flex-direction:row;font-size:14px;color:var(--fg);cursor:pointer";
          const ck = document.createElement("input"); ck.type = "checkbox"; ck.style.cssText = "width:20px;height:20px;margin:0"; ck.checked = !!tl[b.no]; ck.disabled = !j.canCancel; lb.append(ck, "Tally"); x.appendChild(lb);
          const st = () => { [...tr.children].forEach(c => { if (c !== x) { c.style.textDecoration = ck.checked ? "line-through" : ""; c.style.opacity = ck.checked ? "0.5" : ""; } }); }; st();
          ck.addEventListener("change", async () => { st(); ck.disabled = true; try { const db = await window.claude.use("db"); const cur = Object.assign({}, ((window.VJ_SETTINGS && window.VJ_SETTINGS()) || {}).tally || {}); if (ck.checked) cur[b.no] = new Date().toISOString(); else delete cur[b.no]; await db.doc("settings/main").update({ tally: cur }); $("bbookmsg").textContent = b.no + (ck.checked ? " marked as entered in Tally." : " - Tally tick removed."); }
            catch (e) { ck.checked = !ck.checked; st(); $("bbookmsg").textContent = "Could not save the Tally tick for " + b.no + " (" + (e.message || e) + ")."; } ck.disabled = false; }); }
        const o = document.createElement("button"); o.type = "button"; o.className = "btn ghost"; o.textContent = "PDF"; o.addEventListener("click", () => reprint(b.no, o)); x.appendChild(o);
        { const pp = document.createElement("button"); pp.type = "button"; pp.className = "btn ghost"; pp.textContent = "\u{1F5A8} Print"; pp.title = "Send this bill to the printer"; pp.addEventListener("click", () => reprint(b.no, pp, true)); x.appendChild(pp); } // C-20261101-DIRECTPRINT
        if (b.title === "Bill") { (B.bk || (B.bk = {}))[b.no] = b; { const ck = document.createElement("input"); ck.type = "checkbox"; ck.className = "bchsel"; ck.dataset.no = b.no; ck.title = "Tick to put this bill in one delivery challan with other ticked bills"; ck.setAttribute("aria-label", "Select " + b.no + " for a delivery challan"); ck.style.cssText = "width:20px;height:20px;margin:0 4px 0 6px;vertical-align:middle"; x.appendChild(ck); } /* C-20261102-CHMULTI */ const dc = document.createElement("button"); dc.type = "button"; dc.className = "btn ghost"; dc.textContent = "\u{1F5A8} Delivery challan"; dc.title = "Delivery challan for the courier (Sequel) - against this bill"; // C-20261102-CHALLAN
          dc.addEventListener("click", async () => { dc.disabled = true; try { const r = await fetch("/api/vj/bill?no=" + encodeURIComponent(b.no), { credentials: "same-origin" }); const jj = await r.json(); if (!r.ok) throw new Error(jj.error || r.status); if (!window.vjChallan) throw new Error("challan page still loading - try again"); window.vjChallan.fromBill(jj.bill); } catch (e) { $("bbookmsg").textContent = "Could not open " + b.no + " (" + (e.message || e) + ")."; } dc.disabled = false; }); x.appendChild(dc); }
        if (j.canCancel && !b.cancelled && !b.settled) { const ed = document.createElement("button"); ed.type = "button"; ed.className = "btn ghost"; ed.textContent = "Edit"; ed.title = "Change this bill (same number) - owners only"; ed.addEventListener("click", () => editBill(b.no, ed)); x.appendChild(ed); } // C-20261026-BILLEDIT
        { const w = document.createElement("button"); w.type = "button"; w.className = "btn ghost"; w.textContent = "WhatsApp"; w.title = "Send this bill from your own WhatsApp"; // C-20261026-MYWA
          w.addEventListener("click", async () => { try { if (!w._b) { w.textContent = "Preparing…"; const r = await fetch("/api/vj/bill?no=" + encodeURIComponent(b.no), { credentials: "same-origin" }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); w._b = j.bill; w._blob = await makePdf(j.bill, B.photos); w.textContent = "Tap to send ✓"; $("bbookmsg").textContent = b.no + " is ready - tap 'Tap to send' to open WhatsApp."; return; }
            await myWA(w._b, w._blob, $("bbookmsg")); w.textContent = "WhatsApp"; } catch (e) { w.textContent = "WhatsApp"; $("bbookmsg").textContent = "Could not prepare " + b.no + " (" + (e.message || e) + ")."; } }); x.appendChild(w); }
        if (j.canCancel || (j.canCancelOnly && !b.cancelled)) { const c = document.createElement("button"); c.type = "button"; c.className = "btn ghost"; c.style.color = "#a12b2b"; c.textContent = j.canCancel ? "Cancel / Erase" : "Cancel"; c.addEventListener("click", () => actBox(b, x, !!j.canCancel)); x.appendChild(c); }
        tr.appendChild(x); body.appendChild(tr); });
      m.textContent = j.bills.length ? `${j.bills.length} in this month${nc ? " (" + nc + " cancelled)" : ""}, total ${fmt(tot)}${nc ? " without the cancelled ones" : ""}.` : "Nothing saved in this month.";
      const live = j.bills.length - nc; // C-20261016-HIDECANCELLED
      // owner 01/11/2026 15:00 (C-20261101-LEDGERTOT): a TOTAL line under the list - amount AND fine gold; for one party also what is still due (rupees + fine gold)
      let due = 0, fdue = 0; j.bills.forEach(b => { if (!b.cancelled && b.title === "Bill") { due += Number(b.balance) || 0; fdue += Math.max(0, Number(b.fineDue) || 0); } });
      if (live) { const tr = document.createElement("tr"); tr.style.fontWeight = "700"; const td = (x, cl) => { const e = document.createElement("td"); if (cl) e.className = cl; e.textContent = x; tr.appendChild(e); };
        td("TOTAL"); td(live + " bill" + (live === 1 ? "" : "s")); td(""); td(""); td((byMob || fnm) ? "Still due: " + fmt(due) + (fdue ? " + " + g3(fdue) + " fine gold" : "") : ""); td(fmt(tot), "num"); td(ft ? g3(ft) : "—", "num"); td(""); td(""); body.appendChild(tr); }
      const dueTxt = (byMob || fnm) && live ? " Still due: " + fmt(due) + (fdue ? " + fine gold " + g3(fdue) : "") + "." : "";
      m.textContent = byMob ? (live ? live + " bill" + (live === 1 ? "" : "s") + " for mobile " + fq + " (all months): amount " + fmt(tot) + (ft ? " + fine gold " + g3(ft) : "") + "." + dueTxt : "No bills for mobile " + fq + ".") : fnm ? (live ? live + " bill" + (live === 1 ? "" : "s") + " for '" + fraw + "' (all months): amount " + fmt(tot) + (ft ? " + fine gold " + g3(ft) : "") + "." + dueTxt : "No bills for '" + fraw + "'.") : (live ? live + " in this month: amount " + fmt(tot) + (ft ? " + fine gold " + g3(ft) : "") + "." : "Nothing saved in this month.") + (nc ? " " + nc + " cancelled " + (nc === 1 ? "bill" : "bills") + " hidden (kept in the Excel, marked CANCELLED)." : "");
    } catch (e) { m.textContent = "Could not load the saved bills (" + (e.message || e) + ")."; }
  }
  // owners only (C-20261016-BILL3WAY): 1 erase everything, 2 cancel the bill only (pieces stay - orders stay orders), 3 cancel and move order pieces to stock
  function actBox(b, cell, owner) { // owner: all 3 choices; anyone else: only 2 (cancel the bill, pieces unchanged)
    cell.textContent = ""; const w = document.createElement("div"); w.style.cssText = "display:flex;flex-direction:column;gap:6px;max-width:360px;white-space:normal";
    const nm = "bact" + Math.random().toString(36).slice(2), opts = [];
    const add = (v, l) => { const lb = document.createElement("label"); lb.style.cssText = "flex-direction:row;align-items:flex-start;gap:8px;color:var(--fg);font-size:14px"; const r = document.createElement("input"); r.type = "radio"; r.name = nm; r.value = v; r.style.cssText = "width:auto;margin-top:3px"; lb.append(r, l); w.appendChild(lb); opts.push(r); };
    if (owner) add("1", `1 · Erase all (the bill and its ${b.pieces} piece${b.pieces === 1 ? "" : "s"} are removed for good)`);
    if (!b.cancelled) add("2", "2 · Cancel the bill (an order stays a pending order)");
    if (owner) add("3", b.cancelled ? "3 · Cancel order (piece goes to stock)" : "3 · Cancel order (bill cancelled, piece goes to stock)");
    const sel = document.createElement("select"); sel.setAttribute("aria-label", "Reason for cancelling");
    [["", "Reason…"], ["Customer cancelled", "Customer cancelled"], ["Wrong entry", "Wrong entry"], ["Made again", "Made again (new bill)"], ["Other", "Other"]].forEach(([v, l]) => { const o = document.createElement("option"); o.value = v; o.textContent = l; sel.appendChild(o); });
    const note = document.createElement("input"); note.placeholder = "note (needed for Other)"; note.maxLength = 120;
    const rs = document.createElement("div"); rs.style.cssText = "display:flex;gap:6px;flex-wrap:wrap"; rs.append(sel, note); rs.hidden = true;
    const y = document.createElement("button"); y.type = "button"; y.className = "btn danger"; y.textContent = "Do it"; y.disabled = true;
    const n = document.createElement("button"); n.type = "button"; n.className = "btn ghost"; n.textContent = "Keep";
    const row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px"; row.append(y, n);
    let sure = false; const pick = () => (opts.find(r => r.checked) || {}).value || "";
    const ok = () => { const v = pick(), needR = (v === "2" || v === "3") && !b.cancelled; rs.hidden = !needR; rs.style.display = needR ? "flex" : "none"; sure = false;
      y.textContent = v === "1" ? "Erase for good" : "Do it"; y.disabled = !v || (needR && (!sel.value || (sel.value === "Other" && !note.value.trim()))); };
    opts.forEach(r => r.addEventListener("change", ok)); sel.addEventListener("change", ok); note.addEventListener("input", ok); n.addEventListener("click", loadBook); if (opts.length === 1) opts[0].checked = true; ok();
    y.addEventListener("click", async () => {
      const v = pick(); if (v === "1" && !sure) { sure = true; y.textContent = "Yes, erase " + b.no + " for good"; return; }
      y.disabled = true;
      try { const r = await fetch(v === "1" ? "/api/vj/bill/erase" : "/api/vj/bill/cancel", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
          body: JSON.stringify(v === "1" ? { no: b.no, confirm: b.no } : { no: b.no, reason: sel.value, note: note.value.trim(), stock: v === "3" }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(r.status === 403 ? "only Abhinav or Shilpiji can do this" : (j.error || r.status));
        const done = v === "1" ? `${b.title} ${b.no} and its ${j.pieces} piece${j.pieces === 1 ? "" : "s"} were erased.` : v === "2" ? `${b.title} ${b.no} cancelled; its pieces are unchanged.` : `${b.title} ${b.no} cancelled; ${j.moved} order piece${j.moved === 1 ? "" : "s"} moved to stock.`;
        await loadBook(); $("bbookmsg").textContent = done + " " + $("bbookmsg").textContent;
      } catch (e) { $("bbookmsg").textContent = "Could not do it: " + (e.message || e) + "."; y.disabled = false; sure = false; } });
    w.append(rs, row); cell.appendChild(w);
  }
  // owners only (the server refuses anyone else): cancel with a reason; the bill stays in the records, marked CANCELLED (C-20261016-BILLCANCEL)
  function cancelBox(b, cell) {
    cell.textContent = ""; const sel = document.createElement("select"); sel.setAttribute("aria-label", "Reason for cancelling");
    [["", "Reason…"], ["Customer cancelled", "Customer cancelled"], ["Wrong entry", "Wrong entry"], ["Made again", "Made again (new bill)"], ["Other", "Other"]].forEach(([v, l]) => { const o = document.createElement("option"); o.value = v; o.textContent = l; sel.appendChild(o); });
    const note = document.createElement("input"); note.placeholder = "note (needed for Other)"; note.maxLength = 120; note.style.width = "160px";
    const y = document.createElement("button"); y.type = "button"; y.className = "btn danger"; y.textContent = "Cancel " + b.no; y.disabled = true;
    const n = document.createElement("button"); n.type = "button"; n.className = "btn ghost"; n.textContent = "Keep";
    const ok = () => { y.disabled = !sel.value || (sel.value === "Other" && !note.value.trim()); }; sel.addEventListener("change", ok); note.addEventListener("input", ok);
    n.addEventListener("click", loadBook);
    y.addEventListener("click", async () => { y.disabled = true;
      try { const r = await fetch("/api/vj/bill/cancel", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ no: b.no, reason: sel.value, note: note.value.trim() }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(r.status === 403 ? "only Abhinav or Shilpiji can cancel" : (j.error || r.status));
        const why = sel.value; await loadBook(); $("bbookmsg").textContent = `${b.title} ${b.no} cancelled (${why}). It stays in the records. ` + $("bbookmsg").textContent;
      } catch (e) { $("bbookmsg").textContent = "Could not cancel: " + (e.message || e) + "."; y.disabled = false; } });
    const wrap = document.createElement("div"); wrap.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;align-items:center"; wrap.append(sel, note, y, n); cell.appendChild(wrap);
  }
  // owners only: erase a completed bill for good - the bill, its pieces' tags, photos and history (C-20261016-BILLERASE)
  function eraseBox(b, cell) {
    cell.textContent = ""; const w = document.createElement("div"); w.style.cssText = "display:flex;flex-direction:column;gap:6px;max-width:320px;white-space:normal";
    const t = document.createElement("div"); t.style.cssText = "color:#a12b2b;font-weight:600"; t.textContent = `Erase ${b.title} ${b.no} for good? Its ${b.pieces} piece${b.pieces === 1 ? "" : "s"} (tags, codes, photos, history) are removed too. This cannot be undone.`;
    const inp = document.createElement("input"); inp.placeholder = "type " + b.no + " to confirm"; inp.autocomplete = "off";
    const row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px";
    const y = document.createElement("button"); y.type = "button"; y.className = "btn danger"; y.textContent = "Erase for good"; y.disabled = true;
    const n = document.createElement("button"); n.type = "button"; n.className = "btn ghost"; n.textContent = "Keep";
    inp.addEventListener("input", () => { y.disabled = inp.value.trim().toUpperCase() !== String(b.no).toUpperCase(); }); n.addEventListener("click", loadBook);
    y.addEventListener("click", async () => { y.disabled = true;
      try { const r = await fetch("/api/vj/bill/erase", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ no: b.no, confirm: inp.value.trim() }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(r.status === 403 ? "only Abhinav or Shilpiji can erase" : (j.error || r.status));
        await loadBook(); $("bbookmsg").textContent = `${b.title} ${b.no} and its ${j.pieces} piece${j.pieces === 1 ? "" : "s"} were erased. ` + $("bbookmsg").textContent;
      } catch (e) { $("bbookmsg").textContent = "Could not erase: " + (e.message || e) + "."; y.disabled = false; } });
    row.append(y, n); w.append(t, inp, row); cell.appendChild(w); inp.focus();
  }
  // Send the bill PDF to the customer on WhatsApp from Aashvi (owner 17/10/2026, C-20261017-BILLWA). First tap asks to confirm the
  // number; the server sends to the mobile saved on the bill only, and the status is shown here when Aashvi reports back.
  async function sendWA(b, blob, btn, msg) {
    const mob = String(b.mobile || ""); if (!/^[6-9]\d{9}$/.test(mob)) { msg.textContent = "This bill has no 10-digit mobile number, so it cannot go on WhatsApp."; return; }
    if (btn.dataset.sure !== "1") { btn.dataset.sure = "1"; btn.textContent = "Tap again to send to +91 " + mob; setTimeout(() => { if (btn.dataset.sure === "1") { btn.dataset.sure = ""; btn.textContent = "Send on WhatsApp (Aashvi)"; } }, 8000); return; }
    btn.dataset.sure = ""; btn.disabled = true; btn.textContent = "Sending…";
    try { const pdf = await new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(",")[1] || ""); f.onerror = rej; f.readAsDataURL(blob); });
      const r = await fetch("/api/vj/bill/send", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ no: b.no, pdf }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ("server " + r.status));
      msg.textContent = `${b.title} ${b.no}: handed to Aashvi for ${j.to}…`;
      for (let i = 0; i < 30; i++) { await new Promise(z => setTimeout(z, 3000));
        const s = await (await fetch("/api/vj/bill/sendstatus?t=" + j.token, { credentials: "same-origin" })).json().catch(() => ({}));
        if (s.status === "sent") { msg.textContent = `${b.title} ${b.no} sent on WhatsApp to ${j.to} ✓`; btn.textContent = "Sent ✓"; return; }
        if (s.status === "failed" || s.status === "expired") throw new Error(s.error || "Aashvi could not send it"); }
      msg.textContent = `${b.title} ${b.no}: Aashvi has not confirmed yet. Check WhatsApp before sending again.`; btn.textContent = "Send on WhatsApp (Aashvi)";
    } catch (e) { msg.textContent = "Not sent on WhatsApp: " + (e.message || e) + "."; btn.textContent = "Send on WhatsApp (Aashvi)"; }
    btn.disabled = false;
  }
  // owner 26/10/2026 17:32 (C-20261026-BILLEDIT): open a saved bill in the form; saving updates it under the same number (owners only, the server keeps the old version)
  // C-20261105-ESTREOPEN: the Bill screen filled from a saved bill / estimate (shared by Edit bill and Reopen estimate)
  /* C-20261203-DELIVBOX (owner 03/12 17:02): delivery boxes / bags given with the bill + Diamond / Hallmark certificate ticks (both ticked when the bill has diamonds, else Hallmark only) */
  const DLV_BOX = ["Ring box", "Tops box", "Bali box", "Pendant box", "Jhumki box", "Bangle box (single)", "Pendant set box", "Double bangle box", "Chain box", "Set box 7x8", "Set box 8x8.5", "Choker box small", "Choker box big", "Ranihaar box"], DLV_BAG = ["Small bag 10x8", "Big bag 12x10"];
  B.dlv = B.dlv || { items: [], dcert: null, hcert: true };
  function dlvDraw() { const box = $("bdlvrows"); if (!box) return; box.textContent = ""; B.dlv.items.forEach((it, i) => { const w = document.createElement("span"); w.style.cssText = "display:inline-flex;gap:4px;align-items:center;border:1px solid var(--line);border-radius:6px;padding:3px 6px";
      const sel = document.createElement("select"); (it.kind === "bag" ? DLV_BAG : DLV_BOX).forEach(n => { const o = document.createElement("option"); o.value = n; o.textContent = n; sel.appendChild(o); }); sel.value = it.type === "Bracelet box" ? "Bangle box (single)" : it.type === "Choker box" ? "Choker box small" : it.type; it.type = sel.value || it.type; sel.addEventListener("change", () => { it.type = sel.value; if (it.kind === "box") B.dlv.manual = true; });
      const q = document.createElement("input"); q.inputMode = "numeric"; q.style.cssText = "width:44px;text-align:right;padding:3px 5px"; q.value = String(it.qty || 1); q.addEventListener("input", () => { it.qty = Math.max(1, Math.min(99, parseInt(q.value, 10) || 1)); if (it.kind === "box") B.dlv.manual = true; });
      const x = document.createElement("button"); x.type = "button"; x.className = "btn ghost"; x.textContent = "✕"; x.style.padding = "2px 8px"; x.addEventListener("click", () => { if (it.kind === "box") B.dlv.manual = true; B.dlv.items.splice(i, 1); dlvDraw(); });
      w.append(sel, " × ", q, x); box.appendChild(w); }); }
  async function boxLoad(post) { /* C-20261203-BOXSTOCK */ const m = $("bboxmsg"); try { const r = await fetch("/api/vj/boxstock", post ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(post) } : {}); const j = await r.json(); if (!r.ok || !j.ok) { m.textContent = (j && j.error) || "Could not load box stock"; return; }
      const tb = $("bboxrows"); tb.textContent = ""; j.rows.forEach(x => { const tr = document.createElement("tr"); const low = x.level > 0 && x.stock <= x.level; [x.type, x.stock, x.level, x.onOrder || "", x.used || ""].forEach((v, i) => { const td = document.createElement("td"); td.textContent = String(v); if (i) td.style.textAlign = "right"; if (low && (i === 0 || i === 1)) { td.style.color = "#b00020"; td.style.fontWeight = "700"; } tr.appendChild(td); }); tb.appendChild(tr); });
      const low = j.rows.filter(x => x.level > 0 && x.stock <= x.level); $("bboxsum").textContent = low.length ? "· " + low.length + " low" + (j.reorder.length ? " (" + j.reorder.length + " to reorder)" : " - already on order") : "· all OK";
      $("bboxed").hidden = !j.canEdit; const sel = $("bboxt"); if (!sel.options.length) j.rows.forEach(x => { const o = document.createElement("option"); o.value = x.type; o.textContent = x.type; sel.appendChild(o); }); m.textContent = post ? "Saved." : ""; } catch (e) { m.textContent = "Could not load box stock"; } }
  function boxInit() { const d = $("bboxst"); if (!d || d.dataset.on) return; d.dataset.on = "1"; d.addEventListener("toggle", () => { if (d.open) boxLoad(); });
    $("bboxadd").addEventListener("click", () => { const q = parseInt($("bboxq").value, 10) || 0; if (q <= 0) { $("bboxmsg").textContent = "Type the quantity received."; return; } boxLoad({ act: "receipt", inv: $("bboxinv").value.trim(), items: [{ type: $("bboxt").value, qty: q }] }); $("bboxq").value = ""; }); }
  function dlvBoxFor(cat) { const c = String(cat || "").toLowerCase(); /* C-20261203-DELIVAUTO (owner 17:11): one box per piece by item, changeable */
    return /pendant\s*set/.test(c) ? "Pendant set box" : /pendant/.test(c) ? "Pendant box" : /ring/.test(c) && !/ear/.test(c) ? "Ring box" : /bali|hoop/.test(c) ? "Bali box" : /jhum/.test(c) ? "Jhumki box" : /ear|tops|stud/.test(c) ? "Tops box" : /brace|bangle|kada/.test(c) ? "Bangle box (single)" : /choker/.test(c) ? "Choker box small" : /rani/.test(c) ? "Ranihaar box" : /mangal|chain/.test(c) ? "Chain box" : /neck|set/.test(c) ? "Set box 7x8" : ""; }
  function dlvAutoBoxes(c) { if (B.dlv.manual) return; const cnt = {}; (c && c.rows || []).forEach(r => { const b = dlvBoxFor(r.cat); if (b) cnt[b] = (cnt[b] || 0) + 1; }); const bags = B.dlv.items.filter(x => x.kind === "bag"); const want = Object.keys(cnt).map(t => ({ kind: "box", type: t, qty: cnt[t] })).concat(bags);
    if (JSON.stringify(want) !== JSON.stringify(B.dlv.items)) { B.dlv.items = want; dlvDraw(); } }
  function dlvAuto(c) { dlvAutoBoxes(c); const dc = $("bdcert"); if (!dc) return; if (B.dlv.dcert === null) dc.checked = (c && c.rows || []).some(r => (r.dias || []).some(d => d.ct > 0) || r.pdCt > 0); }
  function dlvBody() { return { items: B.dlv.items.map(x => ({ kind: x.kind, type: x.type, qty: x.qty || 1 })), dcert: !!($("bdcert") && $("bdcert").checked), hcert: !!($("bhcert") && $("bhcert").checked) }; }
  function dlvText(d) { if (!d) return ""; const parts = (d.items || []).map(x => (x.qty || 1) + " " + x.type); if (d.dcert) parts.push("Diamond certificate"); if (d.hcert) parts.push("Hallmark certificate"); return parts.length ? "Delivered with: " + parts.join(", ") : ""; }
  function dlvInit() { if (!$("bdlvbox") || $("bdlvbox").dataset.on) return; $("bdlvbox").dataset.on = "1"; $("bdlvbox").addEventListener("click", () => { B.dlv.manual = true; B.dlv.items.push({ kind: "box", type: DLV_BOX[0], qty: 1 }); dlvDraw(); }); $("bdlvbag").addEventListener("click", () => { B.dlv.items.push({ kind: "bag", type: DLV_BAG[0], qty: 1 }); dlvDraw(); }); $("bdcert").addEventListener("change", () => { B.dlv.dcert = $("bdcert").checked; }); }
  function dlvLoad(d) { B.dlv = { manual: !!d, items: Array.isArray(d && d.items) ? d.items.map(x => ({ kind: x.kind === "bag" ? "bag" : "box", type: String(x.type || ""), qty: x.qty || 1 })) : [], dcert: d ? !!d.dcert : null, hcert: d ? !!d.hcert : true }; if ($("bdcert") && d) $("bdcert").checked = !!d.dcert; if ($("bhcert")) $("bhcert").checked = B.dlv.hcert; dlvDraw(); }
  function fillDoc(b) {
      $("bclear").click(); $("bform").hidden = false; B.items = b.rows.filter(x => !x.src).map(x => x.id); B.mode = b.mode || "ws";
      B.designs = b.rows.filter(x => x.src).map(x => ({ desc: x.src.desc || "", k: x.src.k || "14K", net: String(x.src.net || ""), tunch: x.src.tunch ? String(x.src.tunch) : "", dias: (x.src.dias || []).map(d => ({ q: d.q, shape: d.shape, pcs: d.pcs ? String(d.pcs) : "", cents: "", ct: String(d.ct), rate: String(d.rate), edited: true })), ppcs: x.src.ppcs ? String(x.src.ppcs) : "", prate: String(x.src.prate || 300), other: x.src.other ? String(x.src.other) : "" })); drawDesigns();
      B.option = ["gh", "ij", "fg", "lgd", "own"].includes(b.option) ? b.option : ""; B.own = { q: b.ownQ || "", rate: b.ownRate ? String(b.ownRate) : "", fancy: b.ownFancy ? String(b.ownFancy) : "" }; { const oq = $("boq"); if (oq) { oq.value = B.own.q; $("bor").value = B.own.rate; $("borf").value = B.own.fancy; } } document.querySelectorAll("input[name=bopt]").forEach(x => { x.checked = x.value === B.option; }); /* C-20261027-ESTBILL */ B.cust = ["mihir", "shilpi", "abhinav"].includes(b.cust) ? b.cust : ""; document.querySelectorAll("input[name=bcust]").forEach(x => { x.checked = x.value === B.cust; }); B.settle = b.settle || "fine"; B.g2g = b.g2g === "nett" ? "nett" : "ws"; document.querySelectorAll("input[name=bg2g]").forEach(x => { x.checked = x.value === B.g2g; }); B.title = b.title || "Bill"; B.nbb = !!b.nbb; $("bnbb").checked = B.nbb; B.nbbAuto = true; dlvLoad(b.deliv || null);
      document.querySelectorAll("input[name=bmode]").forEach(x => { x.checked = x.value === B.mode; }); document.querySelectorAll("input[name=bset]").forEach(x => { x.checked = x.value === B.settle; });
      document.querySelectorAll("input[name=btitle]").forEach(x => { x.checked = x.value === B.title; x.disabled = true; });
      $("bname").value = b.name || ""; $("bcity").value = b.city || ""; $("baddr").value = b.addr || ""; $("barea").value = b.area || ""; $("bstate").value = b.state || ""; $("bpin").value = b.pin || ""; /* C-20261102-BILLADDR */ $("bsrc").value = b.src || ""; /* C-20261201-BILLSRC */ $("bmob").value = b.mobile || ""; $("bdate").value = b.date; $("bF").value = b.F; B.final = Number(b.final) || 0; $("bfinal").value = B.final ? String(B.final) : ""; { const g = b.og || null; $("bogno").value = g ? g.no || "" : ""; $("bogfine").value = g ? String(g.recv) : ""; $("bograte").value = g ? String(g.rate) : ""; $("bogkeep").checked = !!(g && g.keep); }
      b.rows.forEach(x => { if (x.discTxt) B.disc[x.id] = x.discTxt; else if (x.disc > 0) B.disc[x.id] = String(x.disc);
        // C-20261029-BILLFROZEN (owner 29/10 13:27): every billed rate is kept as billed - gold rate, each diamond line (0 stays 0), polki, party diamond, making
        if (Number(x.F) >= 2000) B.frates[x.id] = x.F;
        const ds = x.dias || []; if (ds.length) { const a = []; ds.forEach((d, k) => { a[d.idx != null ? d.idx : k] = Number(d.rate) > 0 ? Number(d.rate) : -1; }); for (let k = 0; k < a.length; k++) if (a[k] == null) a[k] = 0; B.rates[x.id] = a; }
        if (ds.length && b.quals && Array.isArray(b.quals[x.id])) B.quals[x.id] = b.quals[x.id].slice(); if (b.oth && b.oth[x.id] != null) B.oth[x.id] = b.oth[x.id];
        if (x.polkiPcs && x.polkiRate >= 1) B.prates[x.id] = x.polkiRate;
        if (x.pdCt && x.pdRate >= 1) B.pdrates[x.id] = x.pdRate;
        if (Number(x.making) > 0) B.mkamt[x.id] = Math.max(0, Number(x.making) - (x.amt0 != null ? (Number(x.amount) || 0) - (Number(x.amt0) || 0) : 0)); });
        if (b.roundIn > 0 && !(b.rows || []).some(x => x.amt0 != null)) { const rc = b.rows.filter(x => !x.chain && B.mkamt[x.id] != null), r0 = rc.reduce((a, x) => (!a || x.net > a.net) ? x : a, null); if (r0) B.mkamt[r0.id] = Math.max(0, B.mkamt[r0.id] - b.roundIn); } // bills before 27/10: the Rs 500 round-up sat in the biggest piece's making
  }
  // C-20261105-ESTREOPEN (owner 05/11 10:23): "Reopen / Edit" on the Estimates list - the Bill screen opens in ESTIMATE mode with the party, pieces
  // (stock + new-design lines), gold rate, rates, making and discounts exactly as saved; Save makes the next revision (E-2611-09-R2, -R3 …), the old one is kept
  async function estOpen(e, btn, m) { btn.disabled = true;
    try { const r = await fetch("/api/vj/estimate?no=" + encodeURIComponent(e.no), { credentials: "same-origin", cache: "no-store" }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
      const d = j.doc, all = tags0(); let note = "";
      if (d && Array.isArray(d.rows) && d.rows.length) { const miss = d.rows.filter(x => !x.src && !all.some(t => t.id === x.id)); d.rows = d.rows.filter(x => !miss.includes(x)); d.title = "Estimate";
        if (miss.length) note = " Not in stock any more (left out): " + miss.map(x => (x.design ? x.design + " " : "") + (x.label || x.id)).join(", ") + ".";
        fillDoc(d); }
      else { $("bclear").click(); $("bform").hidden = false; const est = j.est || e; $("bname").value = String(est.name || "").replace(/\s*ji$/i, ""); $("bmob").value = est.mobile || ""; $("bcity").value = est.city || "";
        B.cust = ["mihir", "shilpi", "abhinav"].includes(est.cust) ? est.cust : ""; document.querySelectorAll("input[name=bcust]").forEach(x => { x.checked = x.value === B.cust; });
        B.items = (est.ids || []).filter(i => all.some(t => t.id === i)); note = " Old estimate - items were not stored; add them again." + (B.items.length ? " (Its stock pieces are put back at today's rates - check them.)" : ""); }
      B.title = "Estimate"; document.querySelectorAll("input[name=btitle]").forEach(x => { x.checked = x.value === "Estimate"; x.disabled = true; }); if (!B.estPhotos) B.summ = true;
      document.querySelectorAll('[id^="p-"]').forEach(p => { p.hidden = p.id !== "p-bill"; }); $("bdate").value = today(); B.revOf = e.no; B.editF0 = F(); B.editNo = null; numField();
      $("bcusthint").textContent = `Reopened estimate ${e.no} - saving makes the next revision; ${e.no} is kept.`; /* shown at the top too */
      const n = $("beditnote"); n.hidden = false; n.textContent = `Reopened estimate ${e.no} (${e.name}, ${fmt(e.total)}). Change what you need, then Send on my WhatsApp - it is saved as the next revision (${e.no.replace(/-R\d+$/, "")}-R…) with today's date; ${e.no} is kept, marked revised. Clear = stop.` + note;
      $("bsave").textContent = "Save revision & send on my WhatsApp"; render(); window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (er) { m.textContent = "Cannot reopen " + e.no + ": " + (er.message || er) + "."; }
    btn.disabled = false; }
  async function editBill(no, btn) { btn.disabled = true;
    try { const r = await fetch("/api/vj/bill?no=" + encodeURIComponent(no), { credentials: "same-origin" }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
      const b = j.bill, all = tags0(); const miss = (b.rows || []).filter(x => !x.src && !all.some(t => t.id === x.id)); if (miss.length) throw new Error("a piece on it is no longer in stock (" + miss.map(x => x.label).join(", ") + ")");
      fillDoc(b);
      B.editNo = b.no; B.editF0 = Number(b.F) || 0; if (!$("bogno").value && b.ogNo) $("bogno").value = b.ogNo; $("bno").value = b.no; const n = $("beditnote"); n.hidden = false;
      n.textContent = `Editing ${b.title} ${b.no} (${b.name}). Change what you need, then Update - it keeps the same number. Clear = stop editing.`;
      $("bsave").textContent = "Update bill & make PDF"; render(); $("p-bill").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) { $("bbookmsg").textContent = "Cannot edit " + no + ": " + (e.message || e) + "."; }
    btn.disabled = false; }
  // owner 26/10/2026 17:33 (C-20261026-MYWA): bills go from the owner's OWN WhatsApp, not Aashvi. Phone (or a computer with the WhatsApp
  // app installed): the share box opens with the PDF - choose WhatsApp, then the customer. Computer without it: the customer's chat opens in
  // WhatsApp with the message typed, and the PDF is saved to Downloads to drag into the chat.
  function waText(b) { return `Dear ${b.name}, thank you for choosing Vaishnavi Jewels. Please find your ${b.title.toLowerCase()} ${b.no} for ${fmt(b.total)} attached.\n\nShilpi & Abhinav\nMihir Bhai`; }
  // owner 29/10/2026 12:44 (C-20261029-ESTWA): an Estimate has ONE button, "Send on my WhatsApp" - the estimate is noted for the
  // follow-up reminder, the PDF is made and the phone's share box opens (choose WhatsApp + the customer). If the phone needs a fresh
  // tap before it allows sharing, a big "Tap to send on WhatsApp" button appears; nothing is downloaded or kept.
  async function estSend(b, blob, m, out) {
    const fname = `${b.title} ${b.no.replace(/[^A-Z0-9\-]/g, "-")} ${String(b.name || "").replace(/[^A-Za-z0-9 .\-]/g, "").trim().slice(0, 40)}.pdf`, file = new File([blob], fname, { type: "application/pdf" });
    const who = ({ mihir: "Mihir", shilpi: "Shilpi ji", abhinav: "Abhinav" })[b.cust] || "the owner";
    const share = async () => { try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: waText(b) }); return "ok"; } return "no"; } catch (e) { return e && e.name === "AbortError" ? "ok" : "retry"; } };
    out.textContent = ""; out.hidden = true;
    // C-20261029-ESTTEAM (owner 29/10 15:03): on a computer the PDF goes straight from Aashvi to whose customer it is; the share box only if that fails
    if (!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") && B.cust_ok !== false) {
      try { m.textContent = `Estimate ${b.no}: sending to ${who} on WhatsApp (Aashvi)…`;
        const pdf = await new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(",")[1] || ""); f.onerror = rej; f.readAsDataURL(blob); });
        const r0 = await fetch("/api/vj/bill/send", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ no: b.no, pdf, team: true }) });
        const j0 = await r0.json().catch(() => ({})); if (!r0.ok) throw new Error(j0.error || ("server " + r0.status));
        for (let i = 0; i < 30; i++) { await new Promise(z => setTimeout(z, 3000));
          const s = await (await fetch("/api/vj/bill/sendstatus?t=" + j0.token, { credentials: "same-origin" })).json().catch(() => ({}));
          if (s.status === "sent") { m.textContent = `Estimate ${b.no} (${fmt(b.total)}) sent on WhatsApp to ${j0.to} ✓ - forward it to the customer from there. ${who} gets the follow-up reminder in 2 days.`; return; }
          if (s.status === "failed" || s.status === "expired") throw new Error(s.error || "Aashvi could not send it"); }
        m.textContent = `Estimate ${b.no}: Aashvi has not confirmed yet - check ${j0.to}'s WhatsApp before sending again.`; return;
      } catch (e) { m.textContent = `Could not send ${b.no} by Aashvi (${e.message || e}) - use the share box instead.`; }
    }
    const r = await share();
    if (r === "ok") { m.textContent = `Estimate ${b.no} (${fmt(b.total)}): choose WhatsApp and the customer. ${who} gets the follow-up reminder in 2 days.`; return; }
    if (r === "no") { await myWA(b, blob, m); return; } // computer without a share box: WhatsApp Web + the PDF file
    const t = document.createElement("button"); t.type = "button"; t.className = "btn"; t.style.cssText = "font-size:18px;padding:14px 22px"; t.textContent = "Tap to send on WhatsApp ✓";
    t.addEventListener("click", async () => { const r2 = await share(); if (r2 === "ok") { out.hidden = true; m.textContent = `Estimate ${b.no} (${fmt(b.total)}): choose WhatsApp and the customer. ${who} gets the follow-up reminder in 2 days.`; } else await myWA(b, blob, m); });
    out.append(t); out.hidden = false; m.textContent = `Estimate ${b.no} (${fmt(b.total)}) is ready - tap the button below to send it.`;
  }
  async function myWA(b, blob, msgEl) {
    const fname = `${b.title} ${b.no.replace(/[^A-Z0-9\-]/g, "-")} ${String(b.name || "").replace(/[^A-Za-z0-9 .\-]/g, "").trim().slice(0, 40)}.pdf`, file = new File([blob], fname, { type: "application/pdf" });
    let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
    if (can) { try { await navigator.share({ files: [file], text: waText(b) }); msgEl.textContent = `${b.title} ${b.no}: choose WhatsApp and the customer in the share box.`; return; } catch (e) { if (e && e.name === "AbortError") return; } }
    const mob = String(b.mobile || ""); const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = fname; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    window.open((/^[6-9]\d{9}$/.test(mob) ? "https://wa.me/91" + mob : "https://wa.me/") + "?text=" + encodeURIComponent(waText(b)), "_blank", "noopener");
    msgEl.textContent = `${b.title} ${b.no}: WhatsApp opened` + (/^[6-9]\d{9}$/.test(mob) ? ` for +91 ${mob}` : "") + ` with the message. The PDF "${fname}" is in Downloads - drag it into the chat. (Install the WhatsApp app for Windows to send the PDF straight from the share box, with no download.)`;
  }
  // owner 01/11/2026 14:49 (C-20261101-DIRECTPRINT): 'Print' sends the bill PDF straight to the printer - the PDF is loaded in a hidden frame and
  // the print command is given at once (Chrome started with --kiosk-printing prints to the default printer with no box). Phones: the PDF opens instead.
  function printBlob(blob, msgEl) { const url = URL.createObjectURL(blob);
    if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "")) { window.open(url, "_blank", "noopener"); if (msgEl) msgEl.textContent = "PDF opened - use Print / Share there."; return; }
    const old = document.getElementById("vjprintf"); if (old) old.remove();
    const f = document.createElement("iframe"); f.id = "vjprintf"; f.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0"; f.src = url;
    f.onload = () => setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); if (msgEl) msgEl.textContent = "Sent to the printer."; } catch (e) { window.open(url, "_blank", "noopener"); } }, 400);
    document.body.appendChild(f); setTimeout(() => { URL.revokeObjectURL(url); f.remove(); }, 120000); }
  async function reprint(no, btn, pr) { btn.disabled = true;
    try { const r = await fetch("/api/vj/bill?no=" + encodeURIComponent(no), { credentials: "same-origin" }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
      const b = j.bill, blob = await makePdf(b, B.photos); if (pr) { printBlob(blob, $("bbookmsg")); btn.disabled = false; return; } const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = `${b.title} ${b.no.replace(/[^A-Z0-9\-]/g, "-")} ${String(b.name).replace(/[^A-Za-z0-9 .\-]/g, "").trim().slice(0, 40)}.pdf`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
    } catch (e) { $("bbookmsg").textContent = "Could not open " + no + " (" + (e.message || e) + ")."; } btn.disabled = false; }
  // owner 26/10 18:03: with a customer mobile typed, Excel = that party's bills (all months), file named "Party name, City"; WhatsApp sends it from his own WhatsApp
  const partyQ = () => { const q = String(($("bfmob") || {}).value || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""); return q.length >= 4 && B.party ? q : ""; };
  const partyName = () => [B.party.name, B.party.city].map(x => String(x || "").replace(/[^A-Za-z0-9 .\-]/g, "").trim()).filter(Boolean).join(", ").slice(0, 60) || "Party bills";
  async function partyFile() { const q = partyQ(); const r = await fetch("/api/vj/bills.xlsx?month=all", { credentials: "same-origin", headers: { "x-vj-mob": q } }); if (!r.ok) throw new Error(r.status);
    return new File([await r.blob()], partyName() + ".xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }); }
  async function partyWA(btn) { const m = $("bbookmsg"); btn.disabled = true; try { const f = await partyFile(), p = B.party, mob = String(p.mobile || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
      const txt = `Dear ${p.name},\nPlease find attached the summary of your bills with Vaishnavi Jewels.\n\nShilpi & Abhinav\nMihir Bhai`;
      let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) {}
      if (can) { try { await navigator.share({ files: [f], text: txt }); m.textContent = "Choose WhatsApp and " + p.name + " in the share box."; return; } catch (e) { if (e && e.name === "AbortError") return; } }
      const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      window.open((/^[6-9]\d{9}$/.test(mob) ? "https://wa.me/91" + mob : "https://wa.me/") + "?text=" + encodeURIComponent(txt), "_blank", "noopener");
      m.textContent = `WhatsApp opened for ${p.name} with the message. The Excel "${f.name}" is in Downloads - drag it into the chat.`;
    } catch (e) { m.textContent = "Could not make the Excel (" + (e.message || e) + ")."; } finally { btn.disabled = false; } }
  async function xl(mo) {
    try { if (partyQ()) { const f = partyFile(), a = document.createElement("a"); a.href = URL.createObjectURL(await f); a.download = (await f).name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); return; }
      const r = await fetch("/api/vj/bills.xlsx?month=" + encodeURIComponent(mo), { credentials: "same-origin" }); if (!r.ok) throw new Error(r.status);
      const a = document.createElement("a"); a.href = URL.createObjectURL(await r.blob()); a.download = "VJ_Bills_" + (mo === "all" ? "all" : mo.split("-").reverse().join("-")) + ".xlsx";
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
    } catch (e) { $("bbookmsg").textContent = "Could not make the Excel (" + (e.message || e) + ")."; } }
  function prefill() { if (!$("bdate").value) $("bdate").value = today(); if (!$("bF").value) { const g = settings().gold24g; if (g) $("bF").value = Math.round(g); } }
  function pick() {
    const box = $("bpick"); box.textContent = ""; const r = find($("bq").value);
    if (!r.length) { box.textContent = "No piece with that design or tag number."; return; }
    if (r.length === 1) { add(r[0]); return; }
    r.forEach(t => { const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost"; b.textContent = (t.designNo ? t.designNo + " · " : "") + t.label; b.addEventListener("click", () => { add(t); box.textContent = ""; }); box.appendChild(b); });
  }
  function add(t) { if (!B.items.includes(t.id)) B.items.push(t.id); $("bq").value = ""; $("bpick").textContent = ""; fillCustomer(t); render(); $("bq").focus(); }
  // an Order piece brings its customer: only empty boxes are filled; a different customer is flagged, never overwritten
  function fillCustomer(t) { const o = t.kind === "order" && t.order, h = $("bcusthint"); if (!o || !o.name) return;
    const nj = v => String(v || "").trim().replace(/\s*ji$/i, "").toLowerCase(), same = !$("bname").value.trim() || nj($("bname").value) === nj(o.name);
    if (!same) { h.textContent = `Note: ${t.label} is an order for ${o.name}${o.mobile ? " (" + o.mobile + ")" : ""}, not ${$("bname").value.trim()}.`; return; }
    if (!$("bname").value.trim()) $("bname").value = o.name; if (!$("bmob").value.trim() && o.mobile) $("bmob").value = o.mobile; if (!$("bcity").value.trim() && o.city) $("bcity").value = o.city;
    /* C-20261103-G2GRATE (owner 16:50): the order's gold rate is the party's fine rate for any balance fine; a Gold to Gold karigar order opens in Gold to Gold */
    { const orr = Number(o.rate) || Number(t.gold24gAtTag) || 0; /* the order tag keeps its order rate as gold24gAtTag (same as the bill row rate) */ if (!$("bograte").value.trim() && orr >= 2000 && orr <= 50000) $("bograte").value = String(Math.round(orr)); }
    if (((t.korder && t.korder.basis) || (window.VJ_KO_LAST && window.VJ_KO_LAST.id === t.id && window.VJ_KO_LAST.basis)) === "g2g" && B.items.length <= 1) { const r = document.querySelector('input[name=bmode][value="g2g"]'); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } }
    h.textContent = `Filled from order ${t.label}: ${o.name}${o.mobile ? ", " + o.mobile : ""}${o.city ? ", " + o.city : ""}.`;
    // owner 26/10 18:31 (C-20261026-ORDERTAG): no mobile on the order -> take it from the saved parties when exactly one party has this name; otherwise it is typed at billing
    if (!$("bmob").value.trim()) fetch("/api/vj/parties?q=" + encodeURIComponent(o.name), { credentials: "same-origin", cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => {
      const m = ((j && j.parties) || []).filter(p => String(p.name || "").trim().replace(/\s*ji$/i, "").toLowerCase() === String(o.name).trim().replace(/\s*ji$/i, "").toLowerCase() && p.mobile), mobs = [...new Set(m.map(p => p.mobile))];
      if (mobs.length === 1 && !$("bmob").value.trim()) { $("bmob").value = mobs[0]; if (!$("bcity").value.trim() && m[0].city) $("bcity").value = m[0].city; h.textContent += " Mobile " + mobs[0] + " taken from saved parties."; }
      else if (!$("bmob").value.trim()) h.textContent += " Type the mobile number."; }).catch(() => {}); }
  const F = () => Number(String($("bF").value).replace(/[^0-9.]/g, "")) || 0;
  function calcNow() { const s = settings(), all = tags(); const list = B.items.map(id => all.find(t => t.id === id)).filter(Boolean).concat(vtags())
      .map(t => B.oth[t.id] != null ? Object.assign({}, t, { other: { amt: Number(B.oth[t.id]) || 0 } }) : t) // owner 07/11 16:17: colour stones / other charges typed on the bill
      .map(t => B.quals[t.id] ? Object.assign({}, t, { dias: (Array.isArray(t.dias) ? t.dias : []).filter(Boolean).map((d, i) => B.quals[t.id][i] ? Object.assign({}, d, { q: B.quals[t.id][i] }) : d) }) : t) // owner 07/11 14:02: quality typed on the bill line
      .map(t => B.option ? Object.assign({}, t, { dias: (Array.isArray(t.dias) ? t.dias : []).filter(Boolean).map(d => Object.assign({}, d, { rate: optRate(d, B.option) })) }) : t); // C-20261027-ESTBILL
    return vjBillCalc(list, { F: F(), mode: B.mode, settle: B.settle, g2g: B.g2g, disc: B.disc, rates: B.rates, frates: B.frates, prates: B.prates, pdrates: B.pdrates, mkamt: B.mkamt, og: ogNow(), final: B.final || 0, purity: s.purity, making: s.making, gst: s.gst, defRates: s.defaultRates }); }
  function goldCell(r, c) { return c.settle === "fine" ? g3(r.fine) + " fine" : fmt(r.goldAmt) + (c.settle ? " (" + g3(r.fine) + " fine)" : ""); }
  function mkCell(r, c) { return r.chain ? "— (chain)" /* C-20261017-CHAINTUNCH: no making on chain lines */ : c.mode === "item" ? "in gold" : fmt(r.making) + " (" + r.mkRate + "/g" + (r.mkWt > 0 && Math.abs(r.mkWt - r.wt) > 0.0005 ? " on " + r.mkWt.toFixed(3) + " g" : "") + ")"; }
  function noteText(mode, rows, g2g) { if (mode === "g2g" && g2g === "nett") mode = "g2gn"; // C-20261026-G2GNETT
    const ch = (rows || []).some(r => /tunch/.test(r.gold || "")); // C-20261017-CHAINTUNCH
    return (mode === "g2gn" ? "Fine gold on net weight; 10% wastage charged in the making. " : "") + (mode === "ws" || mode === "g2g" ? "Gold includes 10% wastage" + (ch ? " (chains: gold x tunch, no making)" : "") + ". " : ch ? "Chains: gold x tunch, no making. " : "") + (mode === "item" ? "Making is included in the gold. " : ""); }
  function render() {
    const body = $("brows"); if (!body) return; body.textContent = "";
    const c = calcNow(), ok = F() >= 2000, hasPol = c.rows.some(r => r.polkiPcs > 0 || r.pdCt > 0); $("bpolh").hidden = !hasPol;
    c.rows.forEach((r, i) => {
      const tr = document.createElement("tr"); const td = (x, cl) => { const e = document.createElement("td"); if (cl) e.className = cl; e.textContent = x; tr.appendChild(e); };
      td((r.design ? r.design + " · " : "") + r.label + (r.cat ? " · " + r.cat : "")); { // fine gold rate (24K per g) for this piece: an order's own rate, otherwise today's rate; editable (C-20261016-PIECERATE)
        const gt = document.createElement("td"); gt.append(r.gold || "—"); const ln = document.createElement("div"); ln.style.cssText = "white-space:nowrap;margin-top:4px;font-size:12px";
        var fi = document.createElement("input"); fi.className = "brate"; fi.dataset.frate = "1"; fi.dataset.fr = r.id; fi.inputMode = "decimal"; fi.autocomplete = "off"; fi.style.cssText = "width:78px;text-align:right;padding:4px 6px"; fi.value = B.frates[r.id] || Math.round(r.Fdef) || "";
        fi.addEventListener("input", () => { const v = Number(fi.value.replace(/[^0-9.]/g, "")) || 0; if (v && v !== Math.round(r.Fdef)) B.frates[r.id] = v; else delete B.frates[r.id]; totals(); });
        ln.append(r.orderRate ? "tag rate " : "rate ", fi); gt.appendChild(ln); tr.appendChild(gt); }
      const t0 = tags().find(t => t.id === r.id); if (phOn() && t0 && t0.photo) { const im = document.createElement("img"); im.alt = ""; im.src = "/_blob/" + t0.photo; im.style.cssText = "width:56px;height:56px;object-fit:cover;border-radius:4px;display:block;margin-bottom:4px"; tr.firstChild.prepend(im); }
      td(ok || c.settle === "fine" ? goldCell(r, c) : "—", "num"); tr.lastChild.dataset.gold = r.id; vjLoss(tr.lastChild, r, c, fi); if (ok && (B.editNo || B.revOf) && c.mode !== "item" && !r.chain) { // owner 01/11/2026 14:55 (C-20261101-EDITRATES): on Edit the making is typed by hand
        const mt = document.createElement("td"); mt.className = "num"; const mi = document.createElement("input"); mi.className = "brate"; mi.inputMode = "numeric"; mi.autocomplete = "off"; mi.style.cssText = "width:84px;text-align:right;padding:4px 6px"; mi.value = Math.round(r.making) || ""; mi.title = "Making in Rs for this piece (" + r.mkRate + "/g)";
        mi.addEventListener("input", () => { const v = mi.value.replace(/[^0-9]/g, ""); if (v !== "") B.mkamt[r.id] = Number(v); else delete B.mkamt[r.id]; totals(); });
        mt.append("Rs ", mi); tr.appendChild(mt); } else { td(ok ? mkCell(r, c) : "—", "num"); tr.lastChild.dataset.mk = r.id; }
      // diamonds: the rate saved on the tag, editable here for this bill only (C-20261016-BILLALL)
      const dt = document.createElement("td"); dt.className = "num"; if (!r.dias.length) dt.textContent = "—";
      r.dias.forEach((d, k) => { const ln = document.createElement("div"); ln.style.cssText = "white-space:nowrap;margin:2px 0";
        const ri = document.createElement("input"); ri.className = "brate"; ri.inputMode = "numeric"; ri.autocomplete = "off"; ri.style.cssText = "width:78px;text-align:right;padding:4px 6px"; ri.value = d.rate === 0 && (d.tagRate > 0 || /party/i.test(d.q)) ? "0" : (d.rate || ""); ri.title = "Rate per ct (tag: " + (d.tagRate || "-") + ")";
        ri.addEventListener("input", () => { const a = B.rates[r.id] = (B.rates[r.id] || r.dias.map(() => 0)).slice(); a[d.idx != null ? d.idx : k] = ri.value.replace(/[^0-9.]/g, "") !== "" && Number(ri.value.replace(/[^0-9.]/g, "")) === 0 ? -1 : Number(ri.value.replace(/[^0-9.]/g, "")) || 0; totals(); });
        const qi = document.createElement("input"); qi.className = "brate"; qi.autocomplete = "off"; qi.maxLength = 24; qi.style.cssText = "width:96px;padding:4px 6px"; qi.value = d.q; qi.title = "Quality - type any (e.g. VS SI FG) for this bill; set its rate per ct";
        qi.addEventListener("change", () => { const ix = d.idx != null ? d.idx : k, v = qi.value.trim().toUpperCase(), a = B.quals[r.id] = (B.quals[r.id] || []).slice(); a[ix] = v; for (let j = 0; j < a.length; j++) if (a[j] == null) a[j] = ""; if (!a.some(Boolean)) delete B.quals[r.id]; render(); });
        ln.append(`${d.shape ? d.shape + " " : ""}`, qi, ` ${d.ct.toFixed(2)} ct @ `, ri); /* owner 26/10: diamond shape shown (C-20261026-DIASHAPE) */ dt.appendChild(ln); });
      if (r.dias.length) { const dv = document.createElement("div"); dv.dataset.dia = r.id; dv.style.fontWeight = "600"; dv.textContent = "= " + fmt(r.diaAmt); dt.appendChild(dv); }
      tr.appendChild(dt);
      if (hasPol) { // polki pcs x rate per pc; the rate can be changed for this bill only (C-20261017-POLKI)
        const pt = document.createElement("td"); pt.className = "num"; if (!r.polkiPcs && !r.pdCt) pt.textContent = "—"; if (r.pdCt) { // party diamond setting ct x rate per ct, changeable for this bill (C-20261026-PARTYDIA)
          const ln = document.createElement("div"); ln.style.cssText = "white-space:nowrap;margin:2px 0"; const pi = document.createElement("input"); pi.className = "brate"; pi.inputMode = "numeric"; pi.autocomplete = "off"; pi.style.cssText = "width:64px;text-align:right;padding:4px 6px"; pi.value = r.pdRate || ""; pi.title = "Setting rate per ct (tag: " + (r.pdTagRate || "-") + ")";
          pi.addEventListener("input", () => { const v = Number(pi.value.replace(/[^0-9.]/g, "")) || 0; if (Number.isInteger(v) && v >= 1 && v <= 100000 && v !== r.pdTagRate) B.pdrates[r.id] = v; else delete B.pdrates[r.id]; totals(); });
          ln.append(`Party ${r.pdCt} ct${r.pdPcs ? " (" + r.pdPcs + ")" : ""} @ `, pi); const pv = document.createElement("div"); pv.dataset.pd = r.id; pv.style.fontWeight = "600"; pv.textContent = "= " + fmt(r.pd); pt.append(ln, pv); }
        if (r.polkiPcs) {
          const ln = document.createElement("div"); ln.style.cssText = "white-space:nowrap;margin:2px 0";
          const pi = document.createElement("input"); pi.className = "brate"; pi.inputMode = "numeric"; pi.autocomplete = "off"; pi.style.cssText = "width:64px;text-align:right;padding:4px 6px"; pi.value = r.polkiRate || ""; pi.title = "Rate per pc (tag: " + (r.polkiTagRate || "-") + ")";
          pi.addEventListener("input", () => { const v = Number(pi.value.replace(/[^0-9.]/g, "")) || 0; if (Number.isInteger(v) && v >= 1 && v <= 100000 && v !== r.polkiTagRate) B.prates[r.id] = v; else delete B.prates[r.id]; totals(); });
          ln.append(`${r.polkiPcs} pc @ `, pi); const pv = document.createElement("div"); pv.dataset.pol = r.id; pv.style.fontWeight = "600"; pv.textContent = "= " + fmt(r.polki); pt.append(ln, pv); }
        tr.appendChild(pt); }
      if (ok && !/^new-\d+$/.test(r.id)) { const ot = document.createElement("td"); ot.className = "num"; const oi = document.createElement("input"); oi.className = "brate"; oi.inputMode = "numeric"; oi.autocomplete = "off"; oi.style.cssText = "width:84px;text-align:right;padding:4px 6px"; oi.placeholder = "0"; oi.value = r.other ? String(r.other) : ""; oi.title = "Colour stones / other charges in Rs for this piece (this bill only)";
        oi.addEventListener("change", () => { const v = oi.value.replace(/[^0-9]/g, ""); const t0 = tags().find(t => t.id === r.id), tagO = Math.round(Number(t0 && t0.other && t0.other.amt) || 0); if (v === "" ? tagO === 0 : Number(v) === tagO) delete B.oth[r.id]; else B.oth[r.id] = v === "" ? 0 : Number(v); render(); });
        ot.append("Rs ", oi); tr.appendChild(ot); } else td(r.other ? fmt(r.other) : "—", "num"); const am = document.createElement("td"); am.className = "num"; am.dataset.amt = r.id; am.textContent = ok ? fmt(r.amount) : "—"; tr.appendChild(am);
      const dc = document.createElement("td"), di = document.createElement("input"); di.className = "bdisc"; di.dataset.id = r.id; di.value = B.disc[r.id] || ""; di.placeholder = "0"; di.maxLength = 12; di.autocomplete = "off"; di.style.cssText = "width:84px;text-align:right";
      di.addEventListener("input", () => { B.disc[r.id] = di.value.trim(); totals(); }); dc.appendChild(di); tr.appendChild(dc);
      const nt = document.createElement("td"); nt.className = "num"; nt.dataset.net = r.id; nt.textContent = ok ? fmt(r.net) : "—"; tr.appendChild(nt);
      const x = document.createElement("td"), rm = document.createElement("button"); rm.type = "button"; rm.className = "btn ghost"; rm.textContent = "Remove";
      rm.addEventListener("click", () => { delete B.disc[r.id]; delete B.rates[r.id]; delete B.frates[r.id]; delete B.prates[r.id]; delete B.pdrates[r.id]; if (/^new-\d+$/.test(r.id)) { B.designs.splice(Number(r.id.slice(4)) - 1, 1); drawDesigns(); } else { const k = B.items.indexOf(r.id); if (k >= 0) B.items.splice(k, 1); } render(); }); x.appendChild(rm); tr.appendChild(x); body.appendChild(tr);
    });
    totals(c);
  }
  // owner 27/10/2026 12:21 (C-20261027-BILLTARGET): 'discount before amount like 80000 + gst' - type the amount before GST and the
  // discount (total less that amount) is spread over the pieces by their amount, the rest on the biggest piece. Only the per-piece
  // discounts are saved, so the server works the bill out exactly as before.
  // owner 01/11/2026 14:55 (C-20261101-EDITRATES): on Edit, a new gold rate in the top box goes to every piece that carried the bill's old rate
  function editF() { if (!B.editNo && !B.revOf) return; const nf = F(); if (!(nf >= 2000)) return; const o = B.editF0; Object.keys(B.frates).forEach(id => { if (Number(B.frates[id]) === o) B.frates[id] = nf; }); B.editF0 = nf; }
  // owner 01/11/2026 14:55 (C-20261101-OGREG): the OG list runs in number order (151, 152, 153 ...) - the next free numbers (and any skipped ones)
  // are offered in the drop-down, and 'OG register' shows every OG no. with its bill, date, party and fine gold. Optional (owner 15:00).
  let ogAt = 0; async function ogLoad(force) { if (!force && Date.now() - ogAt < 60000) return; ogAt = Date.now();
    try { const r = await fetch("/api/vj/ogs", { credentials: "same-origin", cache: "no-store" }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); B.ogs = j;
      // C-20261101-OGTAB (owner 15:11): only the FREE OGs from the OG register tab (entered there with party name) are offered, in number order
      const dl = $("bogdl"); dl.textContent = ""; (j.free || []).forEach(x => { const o = document.createElement("option"); o.value = String(x.no); o.label = [x.name, x.city].filter(Boolean).join(", ") + (x.fine ? " · " + g3(x.fine) : ""); dl.appendChild(o); });
      const fr = j.free || []; $("bognext").textContent = fr.length ? `Free OGs: ${fr.slice(0, 6).map(x => x.no + " " + x.name).join(", ")}${fr.length > 6 ? " +" + (fr.length - 6) + " more" : ""} - new old gold goes in the OG register tab first. Leave empty if the gold comes later.` : "No free OG in the OG register - enter the old gold there first (OG register tab), or leave empty if the gold comes later.";
      const n = $("bogno"); if (!n.dataset.og) { n.dataset.og = "1"; n.addEventListener("change", () => { const x = ((B.ogs && B.ogs.free) || []).find(f => String(f.no) === n.value.trim().toUpperCase()); if (!x) { if (n.value.trim()) $("bognext").textContent = "OG " + n.value.trim() + " is not a free OG in the OG register."; return; } if (x.fine && !$("bogfine").value) { $("bogfine").value = String(x.fine); render(); } $("bognext").textContent = "OG " + x.no + ": " + x.name + (x.fine ? ", " + g3(x.fine) + " fine" : "") + (x.date ? ", " + String(x.date).split("-").reverse().join("-") : "") + "."; }); }
    } catch (e) { $("bognext").textContent = "Could not load the OG list (" + (e.message || e) + ")."; } }
  async function ogReg() { await ogLoad(true); const j = B.ogs || {}; let w = $("bogreg"); if (w) { w.remove(); return; } w = document.createElement("div"); w.id = "bogreg"; w.className = "list"; w.style.cssText = "margin-top:8px;max-height:420px;overflow:auto";
    // owner 07/11 14:18 (C-20261107-OGPICK): all FREE OGs with a tick - ticked ones fill the OG no. (199,200,201) and the fine (sum); on saving the bill they show as adjusted
    { const fr = j.free || [], cur = new Set($("bogno").value.split(/[,;&+\s]+/).map(x => x.trim().toUpperCase()).filter(Boolean)), pk = document.createElement("div"); pk.style.cssText = "padding:8px 10px;border:1px solid var(--line);border-radius:8px;margin-bottom:8px";
      const hd = document.createElement("b"); hd.textContent = fr.length ? "Tick the old gold (OG) for this bill:" : "No free OG in the register - enter the old gold in the OG register tab first."; pk.appendChild(hd);
      const upd = () => { const sel = fr.filter(x => pk.querySelector('input[data-og="' + x.no + '"]').checked); $("bogno").value = sel.map(x => x.no).join(","); const f = sel.reduce((a, x) => a + (Number(x.fine) || 0), 0); $("bogfine").value = f > 0 ? String(Math.round(f * 1000) / 1000) : ""; $("bognext").textContent = sel.length ? "OG " + sel.map(x => x.no).join(", ") + " · " + g3(f) + " fine (party credit)." : ""; render(); };
      fr.forEach(x => { const l = document.createElement("label"); l.style.cssText = "display:flex;gap:8px;align-items:center;padding:4px 0;font-size:16px"; const c = document.createElement("input"); c.type = "checkbox"; c.dataset.og = x.no; c.checked = cur.has(String(x.no).toUpperCase()); c.style.cssText = "width:20px;height:20px"; c.addEventListener("change", upd);
        l.append(c, "OG " + x.no + " · " + [x.name, x.city].filter(Boolean).join(", ") + (x.fine ? " · " + g3(x.fine) + " fine" : "") + (x.date ? " · " + String(x.date).split("-").reverse().join("-") : "")); pk.appendChild(l); });
      w.appendChild(pk); }
    const t = document.createElement("table"); t.className = "items"; t.innerHTML = "<thead><tr><th>OG no.</th><th>Bill</th><th>Date</th><th>Party</th><th>Old gold, fine g</th></tr></thead>"; const tb = document.createElement("tbody");
    (j.list || []).forEach(x => { const tr = document.createElement("tr"); [x.og, x.no + (x.cancelled ? " (cancelled)" : ""), String(x.date || "").split("-").reverse().join("-"), [x.name, x.city].filter(Boolean).join(", "), x.fine ? g3(x.fine) : "-"].forEach(v => { const td = document.createElement("td"); td.textContent = v; tr.appendChild(td); }); if (x.cancelled) tr.style.opacity = "0.5"; tb.appendChild(tr); });
    if (!(j.list || []).length) tb.innerHTML = "<tr><td colspan=5>No OG no. used yet.</td></tr>"; t.appendChild(tb); w.appendChild(t); $("bog").after(w); }
  function ogNow() { const f = Number(String($("bogfine").value).replace(/[^0-9.]/g, "")) || 0; return f > 0 ? { no: $("bogno").value.trim().slice(0, 80), fine: Math.round(f * 1000) / 1000, rate: Math.round(Number(String($("bograte").value).replace(/[^0-9.]/g, "")) || 0), keep: !!($("bogkeep") && $("bogkeep").checked) } : null; } // C-20261027-OGBAL
  // owner 27/10/2026 13:35 (C-20261027-FINALAMT): final amount -> taxable = final less GST inside it; the discount is spread over the pieces to reach it
  function applyFinal() {
    const h = $("bfinalhint"), T = Number(String($("bfinal").value).replace(/[^0-9]/g, "")) || 0, s = settings(), pct = s.gst == null ? 3 : Number(s.gst);
    if (!T) { h.textContent = "Type the final amount, e.g. 152000."; return; }
    if (!B.items.length || F() < 2000) { h.textContent = "Add the pieces and the gold rate first."; return; }
    const keep = B.disc; B.disc = {}; B.final = 0; const c0 = calcNow(); B.disc = keep;
    const A = r => r.amt0 || r.amount, rows = c0.rows.filter(r => A(r) > 0), S = rows.reduce((a, r) => a + A(r), 0), sub = T - Math.round(T * pct / (100 + pct));
    if (!rows.length) { h.textContent = "Add the pieces first."; return; }
    if (sub > S) { h.textContent = "The pieces come to " + fmt(S) + " before GST - a final amount of " + fmt(T) + " is more than that, so no discount applies."; B.disc = {}; B.final = 0; $("bfinal").value = ""; render(); return; }
    const X = S - sub, nd = {}; let given = 0;
    rows.forEach(r => { const d = Math.floor(X * A(r) / S); nd[r.id] = d; given += d; });
    const big = rows.reduce((a, r) => A(r) > A(a) ? r : a, rows[0]); nd[big.id] += X - given;
    B.disc = {}; Object.keys(nd).forEach(id => { if (nd[id] > 0) B.disc[id] = String(nd[id]); }); B.final = T; { const bt = $("btarget"); if (bt) bt.value = ""; }
    render(); const c1 = calcNow();
    h.textContent = c1.final ? "Discount " + fmt(c1.sum - c1.sub) + " - final amount " + fmt(c1.total) + " (GST " + fmt(c1.gst) + " inside it, kept in the record, not printed)." : "Could not set the final amount - check the discounts.";
  }
  function applyTarget() {
    const h = $("btargethint"), T = Number(String($("btarget").value).replace(/[^0-9]/g, "")) || 0;
    if (!T) { h.textContent = "Type the amount before GST, e.g. 80000."; return; }
    if (!B.items.length || F() < 2000) { h.textContent = "Add the pieces and the gold rate first."; return; }
    const keep = B.disc; B.disc = {}; const c0 = calcNow(); B.disc = keep;
    const A = r => r.amt0 || r.amount, rows = c0.rows.filter(r => A(r) > 0), S = rows.reduce((a, r) => a + A(r), 0);
    if (!rows.length) { h.textContent = "Add the pieces first."; return; }
    if (T >= S) { B.disc = {}; render(); h.textContent = "The total is " + fmt(S) + " - that is not more than " + fmt(T) + ", so no discount."; return; }
    const X = S - T, nd = {}; let given = 0;
    rows.forEach(r => { const d = Math.floor(X * A(r) / S); nd[r.id] = d; given += d; });
    const big = rows.reduce((a, r) => A(r) > A(a) ? r : a, rows[0]); nd[big.id] += X - given;
    B.disc = {}; Object.keys(nd).forEach(id => { if (nd[id] > 0) B.disc[id] = String(nd[id]); }); B.final = 0; $("bfinal").value = "";
    render(); const c1 = calcNow();
    h.textContent = "Discount " + fmt(c1.sum - c1.sub) + " - amount before GST " + fmt(c1.sub) + " + GST " + fmt(c1.gst) + " = " + fmt(c1.total) + "." + (c1.sub !== T ? " (Totals round up to Rs 500, so use a figure in 500s.)" : "");
  }
  /* C-20261203-RATELOSS (owner 03/12 16:01): the piece is billed at the party's booked rate; when today's (purchase) rate is HIGHER than that rate the line is marked red - our loss on the gold */
  function vjLoss(cell, r, c, inp) { try { const s = settings(), today = Number(s.gold24g) || 0, fr = Number(r.F) || 0; if (!cell) return; const old = cell.querySelector(".vjloss"); if (old) old.remove();
      const bad = c.mode !== "g2g" && c.mode !== "item" && today >= 2000 && fr >= 2000 && today > fr + 0.5 && r.goldAmt > 0; if (inp) { inp.style.borderColor = bad ? "#c0392b" : ""; inp.style.background = bad ? "#fdecea" : ""; inp.title = bad ? "Party rate " + Math.round(fr) + " is below today's purchase rate " + Math.round(today) : ""; }
      if (!bad) return; const loss = Math.round(r.goldAmt * (today - fr) / fr), w = document.createElement("div"); w.className = "vjloss"; w.style.cssText = "color:#c0392b;font-weight:700;font-size:12px;white-space:nowrap"; w.textContent = "⚠ purchase rate " + Math.round(today) + " > party " + Math.round(fr) + ": loss " + fmt(loss); cell.appendChild(w); } catch (e) {} }
  function totals(c) {
    c = c || calcNow(); const ok = F() >= 2000, has = c.rows.length && ok;
    { // owner 26/10 18:52 (C-20261026-NBBLAB): a lab-grown (CVD) diamond under Rs 20,000/ct is sold no buy back / no exchange - the stamp is ticked by default (can be unticked)
      const need = c.rows.some(r => (r.dias || []).some(d => (/CVD|LAB|LGD|^C-/i.test(String(d.q || "")) || /solitaire/i.test(String(d.shape || ""))) && d.ct > 0 && d.rate > 0 && d.rate < 20000)); // owner 27/10 18:08: CVD or solitaire under Rs 20,000/ct = no buy back, no exchange
      if (need && !B.nbbAuto) { B.nbb = true; $("bnbb").checked = true; B.nbbAuto = true; } else if (!need) B.nbbAuto = false; } dlvInit(); dlvAuto(c);
    c.rows.forEach(r => { { const gc = document.querySelector('[data-gold="' + r.id + '"]'); if (gc) { gc.textContent = ok || c.settle === "fine" ? goldCell(r, c) : "—"; vjLoss(gc, r, c, document.querySelector('[data-fr="' + r.id + '"]')); } const mc = document.querySelector('[data-mk="' + r.id + '"]'); if (mc) mc.textContent = ok ? mkCell(r, c) : "—"; } /* C-20261203-BILLGOLDREFRESH: gold + making cells follow the rate typed on the line */ const n = document.querySelector('[data-net="' + r.id + '"]'); if (n) n.textContent = ok ? fmt(r.net) + (r.discTxt ? " (" + r.discTxt + ")" : "") : "—";
      const dv = document.querySelector('[data-dia="' + r.id + '"]'); if (dv) dv.textContent = "= " + fmt(r.diaAmt); const pv = document.querySelector('[data-pol="' + r.id + '"]'); if (pv) pv.textContent = "= " + fmt(r.polki); const pdv = document.querySelector('[data-pd="' + r.id + '"]'); if (pdv) pdv.textContent = "= " + fmt(r.pd); const am = document.querySelector('[data-amt="' + r.id + '"]'); if (am) am.textContent = ok ? fmt(r.amount) + (usdTxt(r.amount) ? " ≈ " + usdTxt(r.amount) : "") : "—"; });
    { const u = $("busdtot"); if (u) u.textContent = has && B.usd > 0 ? usdTxt(c.total) + ` (at Rs ${B.usd.toFixed(2)}/$)` : "—"; }
    $("bdiscrow").hidden = !c.disc; $("bdisc").textContent = "- " + fmt(c.sum - c.sub);
    $("bsettle").hidden = !fineMode(); $("bsettle").style.display = fineMode() ? "" : "none"; $("bg2g").style.display = B.mode === "g2g" ? "" : "none"; $("bg2g").hidden = B.mode !== "g2g"; /* .seg sets display:flex, which beats [hidden] */ $("bfinerow").hidden = !(c.settle === "fine" && c.rows.length) || !!(c.og && !c.og.keep); { const on = B.mode === "g2g" && B.settle === "fine"; $("bog").hidden = !on; $("bog").style.display = on ? "" : "none"; if (on) ogLoad(); $("bogrow").hidden = !c.og; if (c.og) { $("bogl").textContent = `Fine gold ${g3(c.og.due)} - old gold${c.og.no ? " (OG " + c.og.no + ")" : ""} ${g3(c.og.recv)} = balance ${g3(c.og.bal)}` + (c.og.keep ? " kept as gold" : ` @ ${fmt(c.og.rate)}/g`); $("bogamt").textContent = c.og.keep ? g3(c.og.bal) + " (gold)" : fmt(c.og.amt); } } $("bfine").firstChild.textContent = g3(c.fine);
    $("bmodehint").textContent = { ws: "Gold x karat rate + 10% wastage; making Rs 650/g (750/g up to 5 g), minimum Rs 1,000 a piece.", nett: "Gold x karat rate; making Rs 650/g (750 up to 5 g), minimum Rs 1,000, + 10% wastage on the gold.",
      g2g: B.g2g === "nett" ? "Fine gold = net weight x karat (14K 0.60 / 18K 0.76 / 22K 0.92 / 9K 0.385); making Rs 650/g (750 up to 5 g), minimum Rs 1,000, + 10% wastage on the gold, in rupees." : "Fine gold = weight x 14K 0.66 / 18K 0.836 / 9K 0.4235 / 22K 1.06 (10% wastage in the fine); making Rs 650/g (750 up to 5 g), minimum Rs 1,000, in rupees.", item: "Fine gold = weight x 14K 0.74 / 18K 0.90 / 9K 0.54 / 22K 1.06; making included in the gold." }[B.mode];
    $("bsum").textContent = has ? fmt(c.disc ? c.sum : c.sub) : "—"; $("bsub").textContent = has ? fmt(c.sub) : "—";
    // owner 17/10 15:33: when every piece carries its own gold rate (typed on the tag), that rate is what this box shows;
    // today's rate (F) is asked for only when a piece has no rate on its tag (C-20261017-TAGRATE)
    const allOwn = c.rows.length > 0 && c.rows.every(r => r.orderRate || r.rateEdited), rts = [...new Set(c.rows.map(r => Math.round(r.F)))];
    $("bF").style.display = allOwn ? "none" : ""; $("bFtag").style.display = allOwn ? "" : "none";
    $("bFtag").value = allOwn ? (rts.length === 1 ? String(rts[0]) : "as on each piece") : "";
    $("bFl").textContent = allOwn ? "Gold Rate per g, 24K (from the tag)" : c.rows.some(r => r.orderRate || r.rateEdited) ? "Today's gold rate (F) per g, 24K - for pieces without a rate on the tag" : "Gold Rate (F) per g, 24K";
    $("bgstl").textContent = "GST " + c.gstPct + "%"; $("bgst").textContent = has ? fmt(c.gst) : "—"; $("btotal").textContent = has ? fmt(c.total) : "—";
    { const miss = B.designs.map((d, i) => ({ i, bad: designBad(d) })).filter(x => x.bad.length && (num(B.designs[x.i].net) > 0 || B.designs[x.i].dias.length)); const bm = $("bmsg"); if (bm && (miss.length || /^New design/.test(bm.textContent))) bm.textContent = miss.map(x => "New design " + (x.i + 1) + ": check " + x.bad.join(", ")).join(". "); }
    $("bnote").textContent = !ok ? "Type the gold rate (F): fine 24K per gram." : (B.option ? "Diamonds priced as " + optName(B) + (B.option === "own" ? (num(B.own && B.own.rate) > 0 ? " @ Rs " + num(B.own.rate).toLocaleString("en-IN") + "/ct. " : " - type its rate per ct. ") : " (default rates). ") : "") + noteText(B.mode, c.rows, B.g2g) + "Diamond rates come from the tag; change them here for this bill if needed." + (c.rows.some(r => r.orderRate) ? " Pieces with a gold rate on their tag are billed at that rate; F is used only for pieces without one." : "") + " Each piece's gold rate can be changed in its Gold cell.";
  }
  async function dataUrl(src) { const r = await fetch(src, { credentials: "same-origin" }); if (!r.ok) throw new Error("img"); const b = await r.blob(); return await new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(b); }); }
  // photo for the PDF: drawn onto a small canvas and saved as JPEG, so PNG / WebP photos work too
  async function thumb(id) { try { const u = await dataUrl("/_blob/" + id), im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
    const s = 360 / Math.max(im.width, im.height), c = document.createElement("canvas"); c.width = Math.round(im.width * Math.min(1, s)); c.height = Math.round(im.height * Math.min(1, s));
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return { d: c.toDataURL("image/jpeg", 0.85), w: c.width, h: c.height }; } catch (e) { return null; } }
  // owner 29/10/2026 12:46 (C-20261029-DIACODE): diamonds print as ONE short code line, then ct @ rate below, on bills and estimates:
  // N = natural / LG = lab-grown (CVD); R = round, C = choki, F = fancy, S = solitaire, P = polki; then quality and colour (VS-SI GH).
  function diaCode(d, b) {
    const q0 = String(d.q || "").trim(), lab = (b && b.option === "lgd") || /cvd|lab|lgd|\blg\b/i.test(q0), party = /party/i.test(q0);
    const sh = ({ round: "R", choki: "C", fancy: "F", solitaire: "S", polki: "P" })[String(d.shape || "").trim().toLowerCase()] || (d.shape ? String(d.shape).trim().slice(0, 1).toUpperCase() : "");
    let q = q0.replace(/\b(cvd|lgd|lab[- ]?grown|lab)\b/ig, "").replace(/\s+/g, " ").trim().replace(/^[- ]+|[- ]+$/g, "");
    q = q.replace(/^(.*?)[- ]([D-N]{1,2})$/i, "$1 $2");
    // owner 25/11/2026 14:56 (C-20261125-POLKINAME): polki never shows a quality (no VS SI IJ) - only "Natural Polki" or "CVD Polki"
    if (!party && (String(d.shape || "").trim().toLowerCase() === "polki" || /polki/i.test(q0 + " " + String(d.code || "")))) return /cvd|lab|lgd|\blg\b/i.test(q0 + " " + String(d.code || "")) ? "CVD Polki" : "Natural Polki";
    if (!party && b && b.option === "own" && d.shape !== "Polki" && !NON_DIAMOND.test(q0 + " " + String(d.code || ""))) return [/cvd|lab|lgd|\blg\b/i.test(String(b.ownQ || "")) ? "LG" : "N", sh, String(b.ownQ || "").replace(/\b(cvd|lgd|lab[- ]?grown|lab)\b/ig, "").trim()].filter(Boolean).join(" ");
    if (!party && b && ({ gh: 1, ij: 1, fg: 1 })[b.option] && d.shape !== "Polki" && !NON_DIAMOND.test(q0 + " " + String(d.code || ""))) return ["N", sh, ({ gh: "VS GH", ij: "VS IJ", fg: "VVS FG" })[b.option]].filter(Boolean).join(" "); // diamonds choice decides the quality shown
    return [party ? "Party" : lab ? "LG" : "N", sh, party ? "" : q].filter(Boolean).join(" ");
  }
  // C-20261101-ESTSUMMARY: summary estimate - per piece code / design, piece type, gold g + karat, total diamond ct; no rates or part amounts;
  // the final total is the same b.total the full estimate prints (same rounding and GST), nothing is recomputed here
  // owner 01/11/2026 13:42 (C-20261101-EST24K): every estimate PDF prints that day's 24K (999 fine) gold rate - b.F, the rate per g typed / prefilled on the estimate; no line when there is none
  const r24 = b => { const f = Math.round(Number(b && b.F) || 0); return f >= 2000 ? `Gold rate today (24K / 999 fine): ${fmt(f * 10)} per 10 g (${fmt(f)}/g)` : ""; };
  function summaryPdf(b) {
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: "mm", format: "a4" });
    const W = 210, M = 14; let y = 20;
    doc.setTextColor(20); doc.setFont("helvetica", "bold"); doc.setFontSize(18); doc.text(b.title, M, y);
    doc.setFontSize(12); doc.text(`No. ${b.no}`, W - M, y - 3, { align: "right" }); doc.setFont("helvetica", "normal"); doc.text(`Date ${dmy(b.date)}`, W - M, y + 3, { align: "right" });
    y += 10; doc.text(`Name: ${b.name}`, M, y); y += 6.5; doc.text(`City: ${b.city || "-"}`, M, y); doc.text(`Mobile: ${!b.mobile ? "-" : /^\d{10}$/.test(b.mobile) ? "+91 " + b.mobile : b.mobile}`, M + 90, y); y += 6.5; { const gr = r24(b); if (gr) { doc.setFont("helvetica", "bold"); doc.text(gr, M, y); doc.setFont("helvetica", "normal"); y += 6.5; } } y += 4.5; // C-20261101-EST24K
    const cols = [["#", 9, "l"], ["Piece", 75, "l"], ["Gold", 50, "l"], ["Diamonds", 48, "l"]];
    const row = (vals, bold) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(11); let x = M, h = 0;
      const lines = vals.map((v, i) => doc.splitTextToSize(String(v), cols[i][1] - 2)); lines.forEach(l => h = Math.max(h, l.length));
      lines.forEach((l, i) => { doc.text(l, x, y); x += cols[i][1]; }); y += h * 5.2 + 2.5; };
    doc.setFillColor(243, 230, 211); doc.rect(M, y - 5, W - 2 * M, 8, "F"); row(cols.map(c => c[0]), true); y += 1;
    const STONE = /EMR|MOZ|RUBY|PEARL|MOTI|STONE|KUNDAN/i;
    (b.rows || []).forEach((r, i) => { if (y > 250) { doc.addPage(); y = 20; }
      const gl = String(r.gold || "").split(" + ").map(g => { const m = g.match(/^(\S+)\s+([\d.]+) g/); return m ? m[2] + " g · " + m[1] : g; }).filter(Boolean);
      const ds = (r.dias || []).filter(d => d.ct > 0), dct = ds.filter(d => !STONE.test(String(d.q || "") + " " + String(d.code || ""))).reduce((a, d) => a + d.ct, 0), sct = ds.reduce((a, d) => a + d.ct, 0) - dct;
      const dd = [dct > 0 ? "Diamonds " + dct.toFixed(2) + " ct" : "", Number(r.pdCt) > 0 ? "Party diamonds " + Number(r.pdCt).toFixed(2) + " ct" : "", Number(r.polkiPcs) > 0 ? "Polki " + r.polkiPcs + " pc" : "", sct > 0.0001 ? "Stones " + sct.toFixed(2) + " ct" : ""].filter(Boolean).join("\n") || "-";
      row([String(i + 1), (r.design ? r.design + " - " : "") + r.label + (r.cat ? "\n" + r.cat : "") + (r.certNo ? "\n" + (r.cert && r.cert !== "TGL" ? r.cert : "Cert.") + " " + r.certNo : ""), gl.join("\n") || "-", dd]);
      doc.setDrawColor(225); doc.line(M, y - 3, W - M, y - 3); });
    y += 3; if (y > 240) { doc.addPage(); y = 20; }
    const tot = (l, v, big) => { doc.setFont("helvetica", big ? "bold" : "normal"); doc.setFontSize(big ? 15 : 12); doc.text(l, W - M - 50, y, { align: "right" }); doc.text(v, W - M, y, { align: "right" }); y += big ? 9 : 7; };
    if (b.og) { tot("Fine gold due", g3(b.og.due)); tot("Old gold received" + (b.og.no ? " (OG " + b.og.no + ")" : ""), "- " + g3(b.og.recv)); tot(b.og.keep ? "Balance fine gold (kept as gold)" : "Balance fine gold (in the total)", g3(b.og.bal), !!b.og.keep); y += 2; } else if (b.settle === "fine") { tot("Fine gold to receive", g3(b.fine), true); y += 2; }
    doc.setDrawColor(180, 150, 80); doc.line(W - M - 95, y - 4, W - M, y - 4); y += 2; tot(b.final ? "Final amount" : (Number(b.total) < 0 ? "Payable to customer" : b.title + " total"), fmt(Math.abs(Number(b.total) || 0)), true); { const dt = dlvText(b.deliv); if (dt) { doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(20); const ls = doc.splitTextToSize(dt, W - 2 * M); doc.text(ls, M, y + 2); y += 5 * ls.length + 3; } } /* C-20261203-DELIVBOX */
    if (b.gstPct) { doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(90); doc.text(`incl. GST ${b.gstPct}%`, W - M, y - 4, { align: "right" }); doc.setTextColor(20); y += 3; }
    if (b.usd) tot(`In US$ (approx., at Rs ${Number(b.usd).toFixed(2)} per US$)`, "US$ " + Math.round(b.total / b.usd).toLocaleString("en-US"));
    y += 2; doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(20); doc.text("Above are approximate estimates. Actual may vary when the final product is ready.", M, y); y += 8;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor(80);
    const notes = ["All diamonds are third-party certified (IGI / EGL / TGL) and all gold is BIS HUID hallmarked.", b.option ? "Diamonds: " + (optName(b) || b.option) + "." : "", b.usd ? "US dollar figures are indicative only; billing is in Indian rupees." : ""].filter(Boolean);
    doc.text(doc.splitTextToSize(notes.join(" "), W - 2 * M), M, y);
    return into ? into : doc.output("blob");
  }
  // owner 07/11/2026 16:25 (C-20261107-PRINTALL): many bills printed together, one copy each - by date range and / or the customer typed in the search box;
  // if bills are ticked in the list, only the ticked ones. One PDF, each bill starting on a new page, sent to the printer once.
  async function printAll(btn) { const m = $("bbookmsg"), fr = $("bpfrom").value, to = $("bpto").value, ticked = [...document.querySelectorAll("input.bchsel:checked")].map(x => x.dataset.no);
    const fraw = String(($("bfmob") || {}).value || "").trim(), mob = /[a-z]/i.test(fraw) ? "" : fraw.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""), nm = /[a-z]/i.test(fraw) && !/\d/.test(fraw) ? fraw.toLowerCase().replace(/\s*ji$/, "").replace(/\s+/g, " ").trim() : "", cq = /\d/.test(fraw) && fraw.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").length < 7 && fraw.replace(/\s/g, "").length >= 3 ? fraw.toLowerCase().replace(/\s+/g, "") : "";
    if (!ticked.length && !fr && !to && mob.length < 4 && nm.length < 2 && !cq) { m.textContent = "Choose dates (Print from / to), type a customer above, or tick bills - then Print all."; return; }
    btn.disabled = true; const t0 = btn.textContent;
    try { const mo = $("bmonth").value || today().slice(0, 7), all = !!(fr || to || mob.length >= 4 || nm.length >= 2 || cq);
      const r = await fetch("/api/vj/bills?month=" + encodeURIComponent(all ? "all" : mo), { credentials: "same-origin" }), j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
      let L = (j.bills || []).filter(b => b.title === "Bill" && !b.cancelled);
      if (ticked.length) L = L.filter(b => ticked.includes(b.no)); else {
        if (fr) L = L.filter(b => String(b.date) >= fr); if (to) L = L.filter(b => String(b.date) <= to);
        if (cq) L = L.filter(b => billCodeHit(b, cq)); else if (mob.length >= 4) L = L.filter(b => String(b.mobile || "").replace(/\D/g, "").includes(mob)); if (nm.length >= 2) L = L.filter(b => String(b.name || "").toLowerCase().replace(/\s+/g, " ").includes(nm)); }
      L.sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.no).localeCompare(String(b.no)));
      if (!L.length) { m.textContent = "No bills for that choice."; return; } if (L.length > 60 && !confirm(L.length + " bills will print. Go ahead?")) return;
      let doc = null; for (let i = 0; i < L.length; i++) { btn.textContent = "Preparing " + (i + 1) + " / " + L.length + "…";
        const rr = await fetch("/api/vj/bill?no=" + encodeURIComponent(L[i].no), { credentials: "same-origin" }), jj = await rr.json(); if (!rr.ok) throw new Error(L[i].no + ": " + (jj.error || rr.status));
        if (!doc) { doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" }); await makePdf(jj.bill, B.photos, false, doc); doc.deletePage(1); } else await makePdf(jj.bill, B.photos, false, doc);
        if (i < L.length - 1 && doc.getNumberOfPages() % 2 === 1) doc.addPage(); } // owner 16:31: the printer prints both sides - a blank back page so every bill starts on a NEW sheet
      printBlob(doc.output("blob"), m); m.textContent = L.length + " bill" + (L.length === 1 ? "" : "s") + " (" + L[0].no + (L.length > 1 ? " … " + L[L.length - 1].no : "") + ") sent to the printer, 1 copy each.";
    } catch (e) { m.textContent = "Could not print all (" + (e.message || e) + ")."; } finally { btn.disabled = false; btn.textContent = t0; } }
  async function makePdf(b, photos, summ, into) {
    if (summ && b.title === "Estimate" && !into) return summaryPdf(b); // C-20261101-ESTSUMMARY: estimates only, never bills
    const { jsPDF } = window.jspdf, doc = into || new jsPDF({ unit: "mm", format: "a4" }); if (into) into.addPage(); // C-20261107-PRINTALL: several bills in one PDF
    const W = 210, M = 14; let y = 14;
    y += 6; // owner 16/10/2026 19:31: no company name, logo or address on bills / estimates
    doc.setTextColor(20); doc.setFont("helvetica", "bold"); doc.setFontSize(18); doc.text(b.title, M, y);
    if (b.cancelled) { doc.setTextColor(161, 43, 43); doc.text("CANCELLED", M + 40, y); doc.setFont("helvetica", "normal"); doc.setFontSize(10);
      doc.text(`${b.cancelled.reason}${b.cancelled.note ? ": " + b.cancelled.note : ""} (${b.cancelled.byName}, ${dmy(String(b.cancelled.at).slice(0, 10))})`, M + 40, y + 5); doc.setTextColor(20); doc.setFont("helvetica", "bold"); doc.setFontSize(18); }
    doc.setFontSize(12); doc.text(`No. ${b.no}`, W - M, y - 3, { align: "right" }); doc.setFont("helvetica", "normal"); doc.text(`Date ${dmy(b.date)}`, W - M, y + 3, { align: "right" });
    y += 10; doc.setFontSize(12);
    doc.text(`Name: ${b.name}`, M, y); y += 6.5; doc.text(`City: ${b.city || "-"}`, M, y); doc.text(`Mobile: ${!b.mobile ? "-" : /^\d{10}$/.test(b.mobile) ? "+91 " + b.mobile : b.mobile}`, M + 90, y); y += 6.5;
    const rts = [...new Set((b.rows || []).map(r => Math.round(r.F || b.F)))], hF = rts.length === 1 ? rts[0] : b.F; // owner 17/10: the rate shown is the one the pieces were billed at (tag rate)
    const est24 = b.title === "Estimate" ? r24(b) : ""; if (est24) { doc.setFont("helvetica", "bold"); doc.text(est24, M, y); doc.setFont("helvetica", "normal"); y += 6.5; } // C-20261101-EST24K: estimates only; bills unchanged
    if (!est24 || hF !== Math.round(b.F)) doc.text(`Gold Rate (F): ${fmt(hF)} per g (24K)`, M, y); doc.text(`Gold Calculation: ${MODES[b.mode] || b.mode}${b.settle === "fine" ? " (fine gold)" : b.settle === "amount" ? " (in rupees)" : ""}`, M + 90, y);
    if (rts.length > 1) { y += 5.5; doc.setFontSize(10); doc.text("Other gold rates are shown under each piece.", M, y); doc.setFontSize(12); } y += 9;
    const pics = {}; if (photos) for (const r of b.rows) { const ph = r.photo || ((tags0().find(t => t.id === r.id) || {}).photo); if (ph) pics[r.id] = await thumb(ph); } // C-20261029-SOLDPHOTO: a photo added after billing also prints
    const P = Object.values(pics).some(Boolean) ? 22 : 0; // photo column (mm) only when a piece has a photo
    const D = (b.disc || 0) > 0; // owner 16/10: own Discount and Net columns when a piece has a discount (amounts then without 'Rs', said once above)
    const cols = D ? (P ? [["Piece", 37, "l"], ["Gold", 19, "l"], ["Gold value", 17, "r"], ["Making", 16, "r"], ["Diamonds", 26, "r"], ["Other", 12, "r"], ["Amount", 17, "r"], ["Discount", 19, "r"], ["Net", 19, "r"]]
        : [["Piece", 26, "l"], ["Gold", 20, "l"], ["Gold value", 19, "r"], ["Making", 18, "r"], ["Diamonds", 26, "r"], ["Other", 11, "r"], ["Amount", 19, "r"], ["Discount", 21, "r"], ["Net", 22, "r"]])
      : P ? [["Piece", 54, "l"], ["Gold", 23, "l"], ["Gold value", 21, "r"], ["Making", 20, "r"], ["Diamonds", 28, "r"], ["Other", 14, "r"], ["Amount", 22, "r"]] // 182 mm = page width less margins; Diamonds wider so the code stays on one line (C-20261029-DIACODE)
      : [["Piece", 38, "l"], ["Gold", 25, "l"], ["Gold value", 23, "r"], ["Making", 22, "r"], ["Diamonds", 29, "r"], ["Other", 19, "r"], ["Amount", 26, "r"]];
    const PK = (b.rows || []).some(r => Number(r.polkiPcs) > 0 || Number(r.pdCt) > 0); // owner 17/10: a Polki column only when a piece has polki (C-20261017-POLKI)
    if (PK) { const sc = (182 - 18) / 182; cols.forEach(c => { c[1] = Math.round(c[1] * sc * 10) / 10; }); cols.splice(cols.findIndex(c => c[0] === "Diamonds") + 1, 0, [(b.rows || []).some(r => Number(r.pdCt) > 0) ? ((b.rows || []).some(r => Number(r.polkiPcs) > 0) ? "Polki/Party" : "Party dia.") : "Polki", 18, "r"]); }
    const fm = D ? (n => Math.round(n).toLocaleString("en-IN")) : fmt;
    if (D) { doc.setFont("helvetica", "italic"); doc.setFontSize(9); doc.setTextColor(90); doc.text("Amounts in Rs", W - M, y - 1.5, { align: "right" }); doc.setTextColor(20); y += 4; }
    const row = (vals, bold, size, pic) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size || 10.5); let x = M, h = 0;
      const lines = vals.map((v, i) => doc.splitTextToSize(String(v), cols[i][1] - 2 - (i === 0 && pic !== undefined ? P : 0))); lines.forEach(l => h = Math.max(h, l.length));
      if (pic) { const s = 20 / Math.max(pic.w, pic.h); doc.addImage(pic.d, "JPEG", M + (20 - pic.w * s) / 2, y - 3.5 + (20 - pic.h * s) / 2, pic.w * s, pic.h * s); }
      lines.forEach((l, i) => { const [, w, al] = cols[i]; doc.text(l, al === "r" ? x + w - 1 : x + (i === 0 && pic !== undefined ? P : 0), y, al === "r" ? { align: "right" } : undefined); x += w; });
      y += Math.max(h * 5, pic !== undefined && P ? 21 : 0) + 2.5; };
    doc.setFillColor(243, 230, 211); doc.rect(M, y - 5, W - 2 * M, 8, "F"); row(cols.map(c => c[0]), true, PK && D ? 9 : undefined); y += 1;
    b.rows.forEach(r => { if (y > 250) { doc.addPage(); y = 20; }
      const dd = (r.ct || r.diaAmt) ? (r.dias || []).filter(d => d.ct > 0 || Number(d.ratePc) > 0).map(d => Number(d.ratePc) > 0 ? diaCode(d, b) + "\n" + (d.pcs || 0) + " pc @ " + Math.round(d.ratePc).toLocaleString("en-IN") + "/pc" : diaCode(d, b) + "\n" + d.ct.toFixed(2) + " ct @ " + Math.round(d.rate).toLocaleString("en-IN")).join("\n") + "\n= " + fm(r.diaAmt) : "-"; /* C-20261029-DIACODE; per-piece rate C-20261218-DIAPC */ // owner 26/10: every diamond line with its shape, quality, ct and rate (C-20261026-DIASHAPE)
      const base = [(r.design ? r.design + " - " : "") + r.label + (r.cat ? "\n" + r.cat : "") + (r.certNo ? "\n" + (r.cert && r.cert !== "TGL" ? r.cert : "Cert.") + " " + r.certNo : ""), /* owner 26/10 18:14: certificate no. on the bill (C-20261026-PARTYDIA) */ (/tunch/.test(r.gold || "") ? r.gold.replace(/ \+ /g, "\n").replace(/, tunch /g, "\ntunch ") : (r.gold || "-")) + (Math.round(r.F) !== hF ? "\n@ " + Math.round(r.F).toLocaleString("en-IN") : ""), b.settle === "fine" ? g3(r.fine) + "\nfine" : fm(r.goldAmt) + (b.settle ? "\n" + g3(r.fine) + " fine" : ""), r.chain ? "-" : b.mode === "item" ? "in gold" : fm(r.making) /* owner 17/10 15:38: no making rate per g on the printed bill */, dd, ...(PK ? [[r.polkiPcs ? "Polki " + r.polkiPcs + " pc\n@ " + Math.round(r.polkiRate).toLocaleString("en-IN") + "\n" + fm(r.polki) : "", r.pdCt ? "Party " + r.pdCt + " ct\n@ " + Math.round(r.pdRate).toLocaleString("en-IN") + "\n" + fm(r.pd) : ""].filter(Boolean).join("\n") || "-"] : []), r.other ? fm(r.other) : "-"];
      const amU = fm(r.amount) + (b.usd ? "\nUS$ " + Math.round(r.amount / b.usd).toLocaleString("en-US") : ""); // C-20261027-ESTBILL
      row(D ? base.concat([amU, r.disc ? fm(r.disc) + (r.discTxt ? "\n(" + r.discTxt + ")" : "") : "-", fm(r.net)]) : base.concat([amU]), false, D || PK ? 10 : 10.5, P ? (pics[r.id] || null) : undefined);
      doc.setDrawColor(225); doc.line(M, y - 3, W - M, y - 3); });
    y += 3; if (y > 240) { doc.addPage(); y = 20; }
    const tot = (l, v, big) => { doc.setFont("helvetica", big ? "bold" : "normal"); doc.setFontSize(big ? 15 : 12); doc.text(l, W - M - 50, y, { align: "right" }); doc.text(v, W - M, y, { align: "right" }); y += big ? 9 : 7; };
    if (b.nbb) { // owner 17/10: 'No Buy Back No Exchange' stamp, red double border, left of the totals (C-20261017-NBB)
      const sx = M, sy = y - 4, sw = 72, sh = 24; doc.setDrawColor(176, 32, 32); doc.setLineWidth(0.9); doc.roundedRect(sx, sy, sw, sh, 2, 2); doc.setLineWidth(0.3); doc.roundedRect(sx + 1.6, sy + 1.6, sw - 3.2, sh - 3.2, 1.5, 1.5);
      doc.setTextColor(176, 32, 32); doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.text("NO BUY BACK", sx + sw / 2, sy + 10.2, { align: "center" }); doc.text("NO EXCHANGE", sx + sw / 2, sy + 18.4, { align: "center" });
      doc.setTextColor(20); doc.setLineWidth(0.2); doc.setDrawColor(0); }
    if (b.og) { tot("Fine gold due", g3(b.og.due)); tot("Old gold received" + (b.og.no ? " (OG " + b.og.no + ")" : ""), "- " + g3(b.og.recv)); if (b.og.keep) tot("Balance fine gold (kept as gold)", g3(b.og.bal), true); else tot(`Balance ${g3(b.og.bal)} @ ${fmt(b.og.rate)}/g`, fmt(b.og.amt), true); y += 2; } else if (b.settle === "fine") { tot("Fine gold to receive", g3(b.fine), true); y += 2; }
    if (b.final) { tot("Total", fmt(b.sum)); if (b.disc) tot("Less discount", "- " + fmt(b.sum - b.total)); } else { tot("Total", fmt(b.disc ? b.sum : b.sub)); if (b.disc) { tot("Less discount", "- " + fmt(b.sum - b.sub)); tot("Total after discount", fmt(b.sub)); } tot(`GST ${b.gstPct}%`, fmt(b.gst)); } /* C-20261027-FINALAMT: a final-amount bill prints Total, Less discount, Final amount only */ doc.setDrawColor(180, 150, 80); doc.line(W - M - 95, y - 4, W - M, y - 4); y += 2; tot(b.final ? "Final amount" : (Number(b.total) < 0 ? "Payable to customer" : b.title + " total"), fmt(Math.abs(Number(b.total) || 0)), true); { const dt = dlvText(b.deliv); if (dt) { doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(20); const ls = doc.splitTextToSize(dt, W - 2 * M); doc.text(ls, M, y + 2); y += 5 * ls.length + 3; } } /* C-20261203-DELIVBOX */
    { const da = (Array.isArray(b.discs) ? b.discs : []).reduce((a, d) => a + (Number(d.amount) || 0), 0); if (da > 0) { tot("Discount allowed", "- " + fmt(da)); tot("Net payable", fmt((Number(b.total) || 0) - da), true); } } /* C-20261103-BILLDISC */
    if (b.usd) tot(`In US$ (approx., at Rs ${Number(b.usd).toFixed(2)} per US$)`, "US$ " + Math.round(b.total / b.usd).toLocaleString("en-US")); // C-20261027-ESTBILL
    if (b.title === "Estimate") { y += 2; doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(20); doc.text("Above are approximate estimates. Actual may vary when the final product is ready.", M, y); y += 4; } // owner 27/10 17:29
    y += 4; doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor(80);
    const notes = [noteText(b.mode, b.rows, b.g2g).trim(), "All diamonds are third-party certified (IGI / EGL / TGL) and all gold is BIS HUID hallmarked.", (b.rows || []).some(r => r.ct) ? "Diamond code: N = natural, LG = laboratory-grown diamond (growth method CVD/HPHT as per certificate); R = round, C = choki, F = fancy, S = solitaire, P = polki; then quality and colour (e.g. N R VS-SI GH)." : "", b.title === "Estimate" && b.usd ? "US dollar figures are indicative only; billing is in Indian rupees." : b.usd ? "US dollar figures are indicative only." : "", b.option ? "Diamonds priced as " + (OPT_NAMES[b.option] || b.option) + "." : "", b.nbb ? "Sold on a no buy back, no exchange basis." : b.title === "Estimate" ? "" : "Please keep this ORIGINAL bill and the ORIGINAL certificate safely - both are needed for exchange or buy back. Photocopies, photos or soft copies are not accepted." /* owner 09/11 15:11 (F-20261109-EXCHANGE) */, b.ogNo && !b.og ? "Old gold OG no. " + b.ogNo + "." : "",
      b.settled ? `Settled: settlement discount ${fmt(b.settled.discount)} given on ${dmy(String(b.settled.at).slice(0, 10))}` + (b.original ? ` (bill total ${fmt(b.original.total)} reduced to ${fmt(b.total)}, the amount received)` : "") + "." + (b.settled.fineWaived ? ` Fine gold waived ${g3(b.settled.fineWaived)}.` : "") : ""].filter(Boolean); // C-20261017-LEDGER
    doc.text(doc.splitTextToSize(notes.join(" "), W - 2 * M), M, y);
    return doc.output("blob");
  }
  async function save() {
    const m = $("bmsg"), out = $("bout"); out.hidden = true;
    { const lw = [...document.querySelectorAll("#brows .vjloss")].map(x => x.textContent); if (lw.length && !B.lossOk) { B.lossOk = true; m.textContent = "Purchase rate loss on this bill: " + lw.join(" | ") + " - press Save again to save anyway."; m.style.color = "#c0392b"; return; } B.lossOk = false; m.style.color = ""; } /* C-20261203-RATELOSS: warn once on save */
    if (B.title === "Bill" && !B.dlv.items.some(x => x.kind === "box" && (x.qty || 1) > 0)) { m.textContent = "Which box went? Add the box under 'Delivered with' - a bill cannot be saved without a box (bags are optional)."; m.style.color = "#c0392b"; const bb = $("bdlvbox"); if (bb) { bb.scrollIntoView({ block: "center" }); bb.focus(); } return; } /* T-20261203-BOXBAGSTOCK (owner 02/12 F-20261202-BOXREGISTER-2): box MANDATORY on every bill, estimates excluded */
    const body = { no: $("bno").value.trim(), name: (n => n && !/ji$/i.test(n) ? n + " ji" : n)($("bname").value.trim().slice(0, 57)) /* owner 26/10 18:45: 'ji' added on the bill automatically (Prachi -> Prachi ji) */, city: $("bcity").value.trim(), mobile: $("bmob").value.trim().slice(0, 20), addr: $("baddr").value.trim().slice(0, 160), area: $("barea").value.trim().slice(0, 80), state: $("bstate").value.trim().slice(0, 40), pin: $("bpin").value.replace(/\s/g, "").slice(0, 6), /* C-20261102-BILLADDR */ src: $("bsrc").value, /* C-20261201-BILLSRC */
      date: $("bdate").value, F: F(), mode: B.mode, settle: B.settle, g2g: B.g2g, title: B.title, nbb: !!B.nbb, deliv: dlvBody(), ids: B.items.slice(), disc: Object.assign({}, B.disc), rates: JSON.parse(JSON.stringify(B.rates)), quals: JSON.parse(JSON.stringify(B.quals)), oth: Object.assign({}, B.oth), frates: Object.assign({}, B.frates), prates: Object.assign({}, B.prates), pdrates: Object.assign({}, B.pdrates), mkamt: Object.assign({}, B.mkamt), og: ogNow(), final: B.final || 0, edit: B.editNo || "", fromEst: B.title === "Bill" && !B.editNo ? B.fromEst || "" : "", option: B.option || "", ...(B.option === "own" ? { ownQ: (B.own && B.own.q) || "", ownRate: num(B.own && B.own.rate), ownFancy: num(B.own && B.own.fancy) } : {}), usd: B.usd || 0, cust: B.cust || "", rev: B.title === "Estimate" && B.revOf ? B.revOf : "" /* C-20261105-ESTREOPEN */,
      designs: B.designs.map(d => { const v = vtags()[B.designs.indexOf(d)]; return { desc: v.label, k: d.k, net: v.gold[0].net, tunch: v.gold[0].tunch || 0, dias: v.dias, ppcs: v.polki ? v.polki.pcs : 0, prate: v.polki ? v.polki.rate : 300, other: v.other ? v.other.amt : 0 }; }) }; // C-20261027-ESTBILL
    body.ogNo = $("bogno").value.trim().slice(0, 80); // C-20261101-OGREG (owner 15:00: optional - the party may give the gold later)
    if (!body.name) { m.textContent = "Enter the customer's name."; return; }
    if (!body.src && !body.edit) { m.textContent = "Choose 'How did they find us?' (next to City)."; try { $("bsrc").focus(); } catch (e) {} return; } // C-20261201-BILLSRC: new bills only; old bills can be edited without it
    let dg = body.mobile.replace(/\D/g, ""); if (dg.length === 12 && dg.startsWith("91")) dg = dg.slice(2); // phone copy like "+91 98xxx xxxxx" is fine
    const mobNote = body.mobile && !/^[6-9]\d{9}$/.test(dg) ? ` Note: the mobile has ${dg.replace(/^91/, "").length} digits after +91 (a mobile usually has 10) - saved as typed.` : "";
    if (body.pin && !/^[1-9]\d{5}$/.test(body.pin)) { m.textContent = "PIN code must be 6 digits (e.g. 395007) - or leave it empty."; return; }
    if (!(body.F >= 2000)) { m.textContent = "Type the gold rate (F) per gram, 24K."; return; }
    if (!body.ids.length && !body.designs.length) { m.textContent = "Add at least one piece or a new design."; return; }
    { const bad = B.designs.findIndex(d => designBad(d).length); if (bad >= 0) { m.textContent = "New design " + (bad + 1) + ": check " + designBad(B.designs[bad]).join(", ") + "."; return; } }
    if (body.designs.length && body.title !== "Estimate") { m.textContent = "A new design (no tag) can only go on an Estimate."; return; }
    if (body.title === "Estimate" && !body.cust) { m.textContent = "Choose whose customer this is (Mihir / Shilpi ji / Abhinav) - the follow-up reminder goes to them."; const r0 = document.querySelector("input[name=bcust][value=mihir]"), gr = r0 && r0.closest("div"); if (gr) { gr.scrollIntoView({ behavior: "smooth", block: "center" }); gr.style.outline = "3px solid #b3261e"; gr.style.borderRadius = "8px"; setTimeout(() => { gr.style.outline = ""; }, 6000); } return; } // C-20261027-ESTOWNER; 29/10 12:38 owner missed the message - jump to the choice
    $("bsave").disabled = true; m.textContent = body.title === "Estimate" ? "Making the estimate…" : "Saving the bill…";
    try {
      const r = await fetch("/api/vj/bill", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ("server " + r.status));
      const b = j.bill; m.textContent = "Making the PDF…";
      const est = b.title === "Estimate", blob = await makePdf(b, est ? B.estPhotos : B.photos, est && !B.estPhotos && B.summ), fname = `${b.title} ${b.no.replace(/[^A-Z0-9\-]/g, "-")} ${b.name.replace(/[^A-Za-z0-9 .\-]/g, "").trim().slice(0, 40)}.pdf`;
      const file = new File([blob], fname, { type: "application/pdf" }), url = URL.createObjectURL(file);
      loadBook(); m.textContent = j.estimate ? `Estimate ${b.no} made: ${fmt(b.total)}. It is NOT saved as a bill - download or send the PDF now (no copy is kept). Only the name and number are kept for the follow-up: ${({ mihir: "Mihir", shilpi: "Shilpi ji", abhinav: "Abhinav" })[b.cust] || "the owner"} gets a WhatsApp reminder in 2 days.` + mobNote
        : `${b.title} ${b.no} saved: ${fmt(b.total)}${b.fine ? " + " + g3(b.fine) + " fine gold" : ""}.` + mobNote; // C-20261028-ESTNOTBILL
      if (j.revised) { m.textContent = `Estimate ${j.revised} revised → ${b.no} (${fmt(b.total)}); ${j.revised} is kept, marked revised. The follow-up reminder moved to ${b.no}.` + mobNote; B.revOf = b.no; { const n = $("beditnote"); if (n) { n.hidden = false; n.textContent = `Now showing ${b.no}. Change again and save = the next revision; Clear = a fresh estimate.`; } } } /* C-20261105-ESTREOPEN */
      if (B.fromEst && b.title === "Bill") { m.textContent += " Estimate " + B.fromEst + " marked Converted → " + b.no + "."; B.fromEst = ""; loadEst(); } /* C-20261104-SAVEBILLFIX */
      if (j.estimate) { await estSend(b, blob, m, out); if (j.revised) m.textContent = `Revised ${j.revised} → ${b.no} (${j.revised} kept, follow-up moved to ${b.no}). ` + m.textContent; $("bsave").disabled = false; return; } // owner 29/10 12:44: estimate = one button, straight to my WhatsApp
      out.textContent = ""; out.hidden = false;
      const op = document.createElement("a"); op.className = "btn"; op.href = url; op.target = "_blank"; op.rel = "noopener"; op.textContent = "Open PDF (print)";
      const dl = document.createElement("a"); dl.className = "btn ghost"; dl.href = url; dl.download = fname; dl.textContent = "Download";
      { const pr = document.createElement("button"); pr.type = "button"; pr.className = "btn"; pr.textContent = "\u{1F5A8} Print"; pr.addEventListener("click", () => printBlob(blob, m)); out.append(pr); } // C-20261101-DIRECTPRINT
      if (b.title === "Bill") { const dc = document.createElement("button"); dc.type = "button"; dc.className = "btn"; dc.textContent = "\u{1F5A8} Delivery challan"; dc.addEventListener("click", () => { if (window.vjChallan) window.vjChallan.fromBill(b); else m.textContent = "The challan page is still loading - try again in a moment."; }); out.append(dc); } // C-20261102-CHALLAN
      out.append(op, dl); // owner 26/10 17:30: no automatic download - the bill stays saved here (PDF button below)
      { const wa = document.createElement("button"); wa.type = "button"; wa.className = "btn"; wa.textContent = "Send on my WhatsApp"; wa.addEventListener("click", () => myWA(b, blob, m)); out.prepend(wa); } // C-20261026-MYWA: from the owner's own WhatsApp, not Aashvi
    } catch (e) { m.textContent = "Not saved: " + (e.message || e) + "."; }
    $("bsave").disabled = false;
  }
  // C-20261102-CHMULTI (owner 02/11 13:53): several bills of one party in one parcel - tick them in Saved bills, then one challan
  async function chSel() { const m = $("bbookmsg"), nos = [...document.querySelectorAll("input.bchsel:checked")].map(x => x.dataset.no);
    if (!nos.length) { m.textContent = "Tick the bills that go in one parcel, then press 'Delivery challan for selected'."; return; }
    /* C-20261102-ADDRBOOK (owner 02/11 14:16): bills of different parties may go in one parcel - the challan shows a note to check the receiver */
    try { if (!window.vjChallan || !window.vjChallan.fromBills) throw new Error("challan page still loading - try again"); const full = [];
      for (const n of nos) { const r = await fetch("/api/vj/bill?no=" + encodeURIComponent(n), { credentials: "same-origin" }); const j = await r.json(); if (!r.ok) throw new Error(n + ": " + (j.error || r.status)); full.push(j.bill); }
      window.vjChallan.fromBills(full); } catch (e) { m.textContent = "Could not make the challan (" + (e.message || e) + ")."; } }
  window.vjPrintBlob = printBlob; // C-20261102-CHALLAN: the delivery challan prints the same way
  window.vjBillPdf = (b, photos) => makePdf(b, photos); // C-20261017-LEDGER: the Ledger tab prints a settled bill with the same printer
  /* APPCHAIN v1 - replaced by C-20261027-VCHAIN below (owner 27/10 13:14)
  // owner 27/10/2026 13:06 (C-20261027-APPCHAIN): chains taken ON APPROVAL from vendors (Siddharth and others) are entered at the sale:
  // "+ Approval chain" on the bill - vendor, karat, weight, tunch - makes a chain piece (APCH18/n) and puts it on the bill, billed as
  // weight x tunch x gold rate (the chain rule, no making). Sold approval chains stay listed per vendor ("to pay vendor", grams and fine) so the
  // vendor's bill can be tallied; once the vendor is paid, tick them and "Mark paid (checkout)" - they leave the list.
  const AP = { on: false, arm: false };
  const apNum = v => { const n = parseFloat(String(v || "").replace(/,/g, "")); return isFinite(n) ? n : 0; };
  const apEsc = s => String(s == null ? "" : s);
  function apInit() {
    if (AP.on || !$("badd") || !$("bpick") || !$("bbook")) return; AP.on = true;
    const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost"; b.textContent = "+ Approval chain"; b.style.marginLeft = "8px"; $("badd").after(b);
    const f = document.createElement("div"); f.id = "apform"; f.hidden = true; f.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;align-items:end;border:1px dashed #b8963e;border-radius:8px;padding:10px;margin:8px 0";
    const lab = (t, el) => { const l = document.createElement("label"); l.append(t + " ", el); return l; };
    const inp = (id, ph, w, mode) => { const i = document.createElement("input"); i.id = id; i.placeholder = ph || ""; i.autocomplete = "off"; i.maxLength = 40; if (mode) i.inputMode = mode; if (w) i.style.maxWidth = w + "px"; return i; };
    const v = inp("apv", "e.g. Siddharth", 180); v.setAttribute("list", "apvl"); const dl = document.createElement("datalist"); dl.id = "apvl";
    const k = document.createElement("select"); k.id = "apk"; ["22K", "18K", "14K", "9K"].forEach(x => k.append(Object.assign(document.createElement("option"), { value: x, textContent: x, selected: x === "18K" })));
    const go = Object.assign(document.createElement("button"), { type: "button", className: "btn", id: "apgo", textContent: "Add chain to bill" }), msg = Object.assign(document.createElement("span"), { className: "hint", id: "apmsg" });
    f.append(lab("Vendor", v), dl, lab("Karat", k), lab("Weight (g)", inp("apw", "3.000", 110, "decimal")), lab("Tunch", inp("apt", "0.760", 100, "decimal")), lab("Vendor tag / note", inp("apn", "", 160)), go, msg);
    $("bpick").before(f);
    b.addEventListener("click", () => { f.hidden = !f.hidden; f.style.display = f.hidden ? "none" : "flex"; apVendors(); if (!f.hidden) v.focus(); }); f.style.display = "none";
    go.addEventListener("click", apAdd);
    // vendor list on Saved bills
    const host = $("bbook").closest("table").parentElement, pn = document.createElement("div"); pn.id = "appanel"; pn.style.marginTop = "18px";
    const h = Object.assign(document.createElement("h2"), { textContent: "On-approval chains (vendors)" });
    const fv = document.createElement("select"); fv.id = "apfv"; fv.append(Object.assign(document.createElement("option"), { value: "", textContent: "All vendors" }));
    const fs = Object.assign(document.createElement("input"), { type: "checkbox", id: "apfs" }); fs.style.width = "auto";
    const fsl = document.createElement("label"); fsl.style.cssText = "flex-direction:row;align-items:center;gap:6px"; fsl.append(fs, " Show paid");
    const rf = Object.assign(document.createElement("button"), { type: "button", className: "btn ghost", textContent: "Refresh" });
    const row = document.createElement("div"); row.className = "row"; row.style.cssText = "align-items:end;gap:8px"; row.append(lab("Vendor", fv), fsl, rf);
    const tw = document.createElement("div"); tw.className = "list"; const tb = document.createElement("table"); tb.className = "items";
    tb.innerHTML = "<thead><tr><th></th><th>Chain</th><th>Vendor</th><th>Gold</th><th>Fine</th><th>Sold on</th><th>Status</th></tr></thead>"; const body = document.createElement("tbody"); body.id = "aprows"; tb.append(body); tw.append(tb);
    const sum = Object.assign(document.createElement("p"), { className: "hint", id: "apsum" }), pay = Object.assign(document.createElement("button"), { type: "button", className: "btn", id: "appaid", textContent: "Mark ticked as paid (checkout)" }), pm = Object.assign(document.createElement("span"), { className: "hint", id: "appmsg" });
    pm.style.marginLeft = "8px"; pn.append(h, row, tw, sum, pay, pm); host.after(pn);
    [fv, fs].forEach(x => x.addEventListener("change", apList)); rf.addEventListener("click", apList); pay.addEventListener("click", apPaid);
    apList(); setInterval(() => { if (!document.hidden && pn.offsetParent) apList(true); }, 20000);
  }
  function apTags() { return tags().filter(t => t && t.approval && t.approval.vendor); }
  function apVendors() { const vs = [...new Set(apTags().map(t => t.approval.vendor))].sort(); const dl = $("apvl"); if (dl) { dl.textContent = ""; vs.forEach(x => dl.append(Object.assign(document.createElement("option"), { value: x }))); } return vs; }
  async function apAdd() {
    const m = $("apmsg"), v = $("apv").value.trim().replace(/\s+/g, " ").slice(0, 40), k = $("apk").value, w = Math.round(apNum($("apw").value) * 1000) / 1000, tn = Math.round(apNum($("apt").value) * 1000) / 1000, note = $("apn").value.trim().slice(0, 30);
    if (!v) { m.textContent = "Type the vendor name."; return; } if (!(w > 0 && w <= 500)) { m.textContent = "Type the weight in grams (e.g. 3.000)."; return; }
    if (!(tn >= 0.3 && tn <= 1.1)) { m.textContent = "Tunch must be from 0.300 to 1.100 (e.g. 0.760)."; return; }
    $("apgo").disabled = true; m.textContent = "Saving…";
    try {
      const db = await window.claude.use("db"), prefix = "APCH" + ({ "22K": "22", "18K": "18", "14K": "14", "9K": "9" })[k], cref = db.doc("counters/main"), me = "ap" + Math.random();
      let lease = await cref.acquire({ holder: me, ttlMs: 8000 });
      for (let i = 0; i < 5 && !lease.acquired; i++) { await new Promise(r => setTimeout(r, 700 + Math.random() * 500)); lease = await cref.acquire({ holder: me, ttlMs: 8000 }); }
      if (!lease.acquired) throw { message: "someone else is saving a tag - try again in a few seconds" };
      const snap = await cref.get(), last = Object.assign({}, (snap.exists && snap.data().last) || {});
      let no = Math.max(last[prefix] || 0, ...tags().filter(x => x.prefix === prefix).map(x => x.no || 0)) + 1;
      for (;;) { if (!(await db.doc("tags/" + prefix + "-" + no).get()).exists) break; no++; }
      const id = prefix + "-" + no, now = new Date().toISOString();
      await db.doc("tags/" + id).set({ label: prefix + "/" + no, prefix, no, kind: "sale", cat: "CH", catName: "Chain", pcode: "CH" + prefix.slice(4), gold: [{ k, net: w, tunch: tn }], dias: [], other: { amt: 0 },
        remark: ("On approval - " + v).slice(0, 120), designNo: note, status: "in_stock", createdBy: null, createdAt: now, source: "On approval (vendor chain)", approval: { vendor: v, at: now, settled: false } });
      last[prefix] = Math.max(last[prefix] || 0, no); await cref.set({ last });
      m.textContent = "Saved - adding to the bill…"; let t = null; for (let i = 0; i < 40 && !(t = tags().find(x => x.id === id)); i++) await new Promise(r => setTimeout(r, 300));
      if (t) { if (!B.items.includes(id)) B.items.push(id); render(); m.textContent = `${prefix}/${no} on the bill: ${k} ${w.toFixed(3)} g, tunch ${tn.toFixed(3)} (${v}).`; ["apw", "apt", "apn"].forEach(i => { $(i).value = ""; }); }
      else m.textContent = `Saved as ${prefix}/${no}. Type ${prefix}/${no} in the box above and tap Add piece.`;
      apVendors(); apList(true);
    } catch (e) { m.textContent = "Could not save: " + ((e && (e.message || e.code)) || "error") + "."; }
    $("apgo").disabled = false;
  }
  function apList(quiet) {
    const body = $("aprows"); if (!body) return; const fv = $("apfv"), cur = fv.value, vs = apVendors();
    fv.textContent = ""; fv.append(Object.assign(document.createElement("option"), { value: "", textContent: "All vendors" })); vs.forEach(x => fv.append(Object.assign(document.createElement("option"), { value: x, textContent: x, selected: x === cur })));
    const showPaid = $("apfs").checked, L = apTags().filter(t => (!cur || t.approval.vendor === cur) && (showPaid || !t.approval.settled))
      .sort((a, b) => String(a.approval.vendor).localeCompare(String(b.approval.vendor)) || String(a.approval.at).localeCompare(String(b.approval.at)));
    body.textContent = ""; const due = {};
    L.forEach(t => { const g = (t.gold || [])[0] || {}, net = Number(g.net) || 0, tn = Number(g.tunch) || 0, fine = Math.round(net * tn * 1000) / 1000, sold = t.status === "sold" && t.sold, paid = !!t.approval.settled;
      const tr = document.createElement("tr"), td = x => { const e = document.createElement("td"); e.textContent = x; tr.append(e); return e; };
      const c = document.createElement("td"); if (sold && !paid) { const cb = Object.assign(document.createElement("input"), { type: "checkbox" }); cb.style.width = "auto"; cb.dataset.id = t.id; c.append(cb); } tr.append(c);
      td(t.label + (t.designNo ? " · " + t.designNo : "")); td(apEsc(t.approval.vendor)); td(`${g.k || ""} ${net.toFixed(3)} g @ ${tn.toFixed(3)}`); td(fine.toFixed(3) + " g");
      td(sold ? `${t.sold.no || ""} · ${t.sold.date ? dmy(t.sold.date) : ""}${t.sold.name ? " · " + t.sold.name : ""}` : "not billed yet");
      const st = td(paid ? "Paid " + (t.approval.settledAt ? dmy(String(t.approval.settledAt).slice(0, 10)) : "") : sold ? "Sold - pay vendor" : "With us (on approval)"); if (sold && !paid) st.style.cssText = "color:#a12b2b;font-weight:600";
      if (sold && !paid) { const d = due[t.approval.vendor] = due[t.approval.vendor] || { n: 0, g: 0, f: 0 }; d.n++; d.g += net; d.f += fine; }
      body.append(tr); });
    const ks = Object.keys(due); $("apsum").textContent = !L.length ? "No on-approval chains." : ks.length ? "To pay vendor: " + ks.map(v => `${v} - ${due[v].n} chain${due[v].n > 1 ? "s" : ""}, ${due[v].g.toFixed(3)} g, fine ${due[v].f.toFixed(3)} g`).join(" | ") : "Nothing sold that is unpaid.";
    if (!quiet) { $("appmsg").textContent = ""; AP.arm = false; $("appaid").textContent = "Mark ticked as paid (checkout)"; }
  }
  async function apPaid() {
    const ids = [...document.querySelectorAll("#aprows input[type=checkbox]:checked")].map(x => x.dataset.id), m = $("appmsg");
    if (!ids.length) { m.textContent = "Tick the chains you have paid the vendor for."; return; }
    if (!AP.arm) { AP.arm = true; $("appaid").textContent = `Confirm: ${ids.length} chain${ids.length > 1 ? "s" : ""} paid`; m.textContent = "Tap again to confirm."; return; }
    AP.arm = false; $("appaid").disabled = true; m.textContent = "Saving…";
    try { const db = await window.claude.use("db"), now = new Date().toISOString(); let n = 0;
      for (const id of ids) { const t = tags().find(x => x.id === id); if (!t) continue; await db.doc("tags/" + id).update({ approval: Object.assign({}, t.approval, { settled: true, settledAt: now }) }); t.approval = Object.assign({}, t.approval, { settled: true, settledAt: now }); n++; }
      m.textContent = `${n} chain${n > 1 ? "s" : ""} marked paid.`; apList(true); $("appaid").textContent = "Mark ticked as paid (checkout)";
    } catch (e) { m.textContent = "Could not save: " + ((e && (e.message || e.code)) || "error") + "."; }
    $("appaid").disabled = false;
  }
  setInterval(apInit, 1000);
  */
  // owner 27/10/2026 13:14 (C-20261027-VCHAIN, replaces APPCHAIN v1): chains taken ON APPROVAL from vendors. On the bill, "+ Approval chain":
  // vendor (required), karat, weight, sale tunch -> a chain piece VCH18/n on the bill, billed as weight x tunch x gold rate (no making).
  // The purchase side (purchase tunch and 24K rate, default = the sale tunch and the bill's gold rate, both changeable) is kept only on the
  // piece - never printed on the bill. Owner tab "Chains (vendors)" (renamed "Sundry Creditors" 03/11 C-20261103-SUNDRY): every vendor chain - vendor, date received, grams, sale / purchase tunch,
  // purchase rate and amount, which bill it went on - with per-vendor totals; "Entered in Tally - remove" takes the ticked chains off the list.
  const VC = { on: false, arm: false, pay: [], payAt: 0, payBusy: false }; /* pay: C-20261103-CHAINVEND hand-typed chain parts from karigar receives (server /api/vj/payables) */
  function vcPayLoad(force) { if (VC.payBusy || (!force && Date.now() - VC.payAt < 15000)) return; VC.payBusy = true;
    fetch("/api/vj/payables", { credentials: "same-origin", cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => { VC.payBusy = false; VC.payAt = Date.now(); if (j && Array.isArray(j.lines)) { const sig = JSON.stringify(j.lines); if (sig !== VC.paySig) { VC.paySig = sig; VC.pay = j.lines; vcList(true); } } }).catch(() => { VC.payBusy = false; VC.payAt = Date.now(); }); }
  const vcNum = v => { const n = parseFloat(String(v || "").replace(/,/g, "")); return isFinite(n) ? n : 0; };
  const vcR3 = n => Math.round(n * 1000) / 1000;
  const vcEl = (tag, props, kids) => { const e = Object.assign(document.createElement(tag), props || {}); (kids || []).forEach(k => e.append(k)); return e; };
  const vcLab = (t, el) => vcEl("label", {}, [t + " ", el]);
  const vcInp = (id, ph, w, mode) => { const i = vcEl("input", { id, placeholder: ph || "", autocomplete: "off", maxLength: 40 }); if (mode) i.inputMode = mode; if (w) i.style.maxWidth = w + "px"; return i; };
  const vcOwner = () => /owner/i.test(String(($("who") || {}).textContent || ""));
  /* C-20261124-CHAINLOCK (owner 24/11 17:47): a vendor chain tag can carry a Chain line and a Lock line, each with its own tunch; purchase tunch is kept per part (approval.pTunch = chain, approval.pTunchLock = lock) */
  function vcParts(t) { const a = t.approval || {}, gl = (t.gold || []).filter(g => Number(g.net) > 0), P = (gl.length ? gl : [(t.gold || [])[0] || {}]).map(g => { const lk = g.k === "Lock", tn = Number(g.tunch) || 0, pt = (lk ? Number(a.pTunchLock) : Number(a.pTunch)) || tn; return { k: g.k || "", lock: lk, net: Number(g.net) || 0, tn, pt, fine: (Number(g.net) || 0) * pt }; });
    return { parts: P, net: P.reduce((x, y) => x + y.net, 0), fine: P.reduce((x, y) => x + y.fine, 0), hasLock: P.some(x => x.lock) }; }
  function vcTags() { return tags().filter(t => t && t.approval && t.approval.vendor); }
  function vcVendors() { const vs = [...new Set(vcTags().map(t => t.approval.vendor).concat(VC.pay.map(x => x.vendor)))].sort(); const dl = $("vcvl"); if (dl) { dl.textContent = ""; vs.forEach(x => dl.append(vcEl("option", { value: x }))); } return vs; }
  function vcInit() {
    if (VC.on || !$("badd") || !$("bpick") || !$("p-rates") || !document.querySelector("nav")) return; VC.on = true;
    // 1. on the bill
    const b = vcEl("button", { type: "button", className: "btn ghost", textContent: "+ Approval chain" }); b.style.marginLeft = "8px"; b.hidden = true; /* owner 27/10 13:22 (C-20261027-CHAINVENDOR): vendor chains are tagged on New tag (Chain + vendor), then billed like any piece; this form is kept for a chain with no tag */ $("badd").after(b);
    const f = vcEl("div", { id: "vcform" }); f.style.cssText = "display:none;gap:8px;flex-wrap:wrap;align-items:end;border:1px dashed #b8963e;border-radius:8px;padding:10px;margin:8px 0";
    const v = vcInp("vcv", "e.g. Siddharth", 180); v.setAttribute("list", "vcvl");
    const k = vcEl("select", { id: "vck" }); ["22K", "18K", "14K", "9K"].forEach(x => k.append(vcEl("option", { value: x, textContent: x, selected: x === "18K" })));
    f.append(vcLab("Vendor (required)", v), vcEl("datalist", { id: "vcvl" }), vcLab("Karat", k), vcLab("Weight (g)", vcInp("vcw", "3.000", 110, "decimal")), vcLab("Sale tunch", vcInp("vct", "0.760", 100, "decimal")),
      vcLab("Purchase tunch", vcInp("vcpt", "same", 100, "decimal")), vcLab("Purchase rate 24K/g", vcInp("vcpr", "bill rate", 120, "decimal")), vcLab("Vendor tag / note", vcInp("vcn", "", 150)),
      vcEl("button", { type: "button", className: "btn", id: "vcgo", textContent: "Add chain to bill", onclick: vcAdd }), vcEl("span", { className: "hint", id: "vcmsg" }),
      vcEl("div", { className: "hint", textContent: "Purchase tunch and rate stay in VJ Tags only - they are not printed on the bill." }));
    $("bpick").before(f);
    b.addEventListener("click", () => { const on = f.style.display === "none"; f.style.display = on ? "flex" : "none"; vcVendors(); if (on) v.focus(); });
    // 2. owner tab
    if (!vcOwner()) return;
    const nav = document.querySelector("nav"), tb = vcEl("button", { id: "t-vchain", textContent: "Sundry Creditors" }); /* 04/11 17:02 C-20261104-CASHBOOKOFF: only two registers inside (Chains, Colour stones / malas) + Tally check; accounts and payments are in Tally */ /* C-20261103-SUNDRY (owner 17:47): was "Chains (vendors)" - vendor chains now; the purchase register (diamonds / other vendors) comes here after Diwali */ tb.setAttribute("role", "tab"); tb.dataset.tab = "vchain"; tb.setAttribute("aria-selected", "false");
    const place = () => { const after = nav.querySelector('[data-tab="bill"]'); if (after && after.nextSibling !== tb) after.after(tb); else if (!after && !tb.parentNode) nav.append(tb); };
    place(); setTimeout(place, 1600); setTimeout(place, 5200);
    const sec = vcEl("section", { id: "p-vchain", className: "card", hidden: true });
    const fv = vcEl("select", { id: "vcfv" }), fs = vcEl("input", { type: "checkbox", id: "vcfs" }); fs.style.width = "auto";
    const fsl = vcEl("label", {}, [fs, " Show removed"]); fsl.style.cssText = "flex-direction:row;align-items:center;gap:6px";
    const vreg = vcEl("select", { id: "vcreg" }); [["chain", "Register: Chains"], ["cs", "Register: Colour stones / malas"], ["tally", "Tally check (payable vs Tally)"], ["out", "To Tally outbox (bills + purchases)"]].forEach(([v, l]) => vreg.append(vcEl("option", { value: v, textContent: l })));
    const fm = vcEl("input", { type: "month", id: "vcfm" }), crx = vcEl("select", { id: "vcx" }); [["", "Export…"], ["xlsx", "Excel (vendor + month chosen)"], ["pdf", "PDF (vendor + month chosen)"]].forEach(([v, l]) => crx.append(vcEl("option", { value: v, textContent: l })));
    crx.addEventListener("change", () => { const v = crx.value; crx.value = ""; if (v) vcReg(v); });
    const row = vcEl("div", { className: "row" }, [vcLab("Register", vreg), vcLab("Vendor", fv), vcLab("Month", fm), fsl, crx, vcEl("button", { type: "button", className: "btn ghost", textContent: "Refresh", onclick: () => vcList() })]); row.style.cssText = "align-items:end;gap:8px";
    const t = vcEl("table", { className: "items" }); t.style.minWidth = "900px";
    t.innerHTML = "<thead><tr><th></th><th>Chain</th><th>Vendor</th><th>Received</th><th>Gold</th><th>Sale tunch</th><th>Purchase tunch</th><th>Purchase rate 24K/g</th><th>Purchase amount</th><th>Sold on</th><th>Status</th></tr></thead>";
    t.append(vcEl("tbody", { id: "vcrows" }));
    sec.append(vcEl("h2", { textContent: "Sundry Creditors" }), vcEl("div", { id: "vcpay" }), vcEl("h3", { id: "vch3", textContent: "Vendor chains and chain parts", style: "margin:12px 0 4px" }), vcEl("p", { className: "hint", id: "vchint", textContent: "Every chain tagged with a vendor name (New tag > Chain > Vendor), sold on a bill or used in a karigar piece. Chains with no vendor are the karigar's / own and are not listed. Tally the vendor's bill with the totals; after the entry in Tally, tick the chains and remove them." }),
      row, vcEl("div", { className: "list", id: "vcwrap" }, [t]), vcEl("div", { id: "vccs" }), vcEl("p", { className: "hint", id: "vcsum" }),
      vcEl("button", { type: "button", className: "btn", id: "vcdone", textContent: "Entered in Tally - remove ticked", onclick: vcDone }), vcEl("span", { className: "hint", id: "vcdmsg" }));
    $("p-rates").parentNode.insertBefore(sec, $("p-rates"));
    nav.addEventListener("click", e => { const x = e.target.closest("button"); if (!x || !nav.contains(x)) return; const on = x === tb; sec.hidden = !on;
      if (on) { document.querySelectorAll('[id^="p-"]').forEach(p => { if (p !== sec) p.hidden = true; }); nav.querySelectorAll("button").forEach(y => y.setAttribute("aria-selected", y === tb ? "true" : "false")); vcList(); window.scrollTo({ top: 0 }); } });
    [fv, fs, fm].forEach(x => x.addEventListener("change", () => vcList())); vreg.addEventListener("change", () => vcList());
    setInterval(() => { if (!document.hidden && !sec.hidden && !(document.activeElement && document.activeElement.closest && document.activeElement.closest("#vcrows"))) vcList(true); }, 20000);
  }
  async function vcAdd() {
    const m = $("vcmsg"), v = $("vcv").value.trim().replace(/\s+/g, " ").slice(0, 40), k = $("vck").value, w = vcR3(vcNum($("vcw").value)), tn = vcR3(vcNum($("vct").value)), note = $("vcn").value.trim().slice(0, 30);
    const pt = String($("vcpt").value).trim() === "" ? tn : vcR3(vcNum($("vcpt").value)), pr = String($("vcpr").value).trim() === "" ? Math.round(F() * 100) / 100 : Math.round(vcNum($("vcpr").value) * 100) / 100;
    if (!v) { m.textContent = "Type the vendor name - it is needed to know where the chain came from."; return; }
    if (!(w > 0 && w <= 500)) { m.textContent = "Type the weight in grams (e.g. 3.000)."; return; }
    if (!(tn >= 0.3 && tn <= 1.1)) { m.textContent = "Sale tunch must be from 0.300 to 1.100 (e.g. 0.760)."; return; }
    if (!(pt >= 0.3 && pt <= 1.1)) { m.textContent = "Purchase tunch must be from 0.300 to 1.100, or empty (= sale tunch)."; return; }
    if (!(pr >= 2000 && pr <= 50000)) { m.textContent = "Type the gold rate on the bill first, or a purchase rate 24K/g."; return; }
    $("vcgo").disabled = true; m.textContent = "Saving…";
    try {
      const db = await window.claude.use("db"), kn = ({ "22K": "22", "18K": "18", "14K": "14", "9K": "9" })[k], prefix = "VCH" + kn, cref = db.doc("counters/main"), me = "vc" + Math.random();
      let lease = await cref.acquire({ holder: me, ttlMs: 8000 });
      for (let i = 0; i < 5 && !lease.acquired; i++) { await new Promise(r => setTimeout(r, 700 + Math.random() * 500)); lease = await cref.acquire({ holder: me, ttlMs: 8000 }); }
      if (!lease.acquired) throw { message: "someone else is saving a tag - try again in a few seconds" };
      const snap = await cref.get(), last = Object.assign({}, (snap.exists && snap.data().last) || {});
      let no = Math.max(last[prefix] || 0, ...tags().filter(x => x.prefix === prefix).map(x => x.no || 0)) + 1;
      for (;;) { if (!(await db.doc("tags/" + prefix + "-" + no).get()).exists) break; no++; }
      const id = prefix + "-" + no, now = new Date().toISOString();
      await db.doc("tags/" + id).set({ label: prefix + "/" + no, prefix, no, kind: "sale", cat: "CH", catName: "Chain", pcode: "CH" + kn, gold: [{ k, net: w, tunch: tn }], dias: [], other: { amt: 0 },
        remark: "", designNo: "", status: "in_stock", createdBy: null, createdAt: now, source: "Vendor chain on approval",
        approval: { vendor: v, at: now, note, pTunch: pt, pRate: pr, settled: false } });
      last[prefix] = Math.max(last[prefix] || 0, no); await cref.set({ last });
      m.textContent = "Saved - adding to the bill…"; let t = null; for (let i = 0; i < 40 && !(t = tags().find(x => x.id === id)); i++) await new Promise(r => setTimeout(r, 300));
      if (t) { if (!B.items.includes(id)) B.items.push(id); render(); m.textContent = `${prefix}/${no} on the bill: ${k} ${w.toFixed(3)} g, tunch ${tn.toFixed(3)} (from ${v}).`; ["vcw", "vct", "vcpt", "vcpr", "vcn"].forEach(i => { $(i).value = ""; }); }
      else m.textContent = `Saved as ${prefix}/${no}. Type ${prefix}/${no} in the box above and tap Add piece.`;
      vcVendors(); vcList(true);
    } catch (e) { m.textContent = "Could not save: " + ((e && (e.message || e.code)) || "error") + "."; }
    $("vcgo").disabled = false;
  }
  async function vcSet(t, ch) { const db = await window.claude.use("db"), a = Object.assign({}, t.approval, ch); await db.doc("tags/" + t.id).update({ approval: a }); t.approval = a; }
  // C-20261104-CASHBOOKOFF (owner 17:02): register 2 (colour stones / malas from a vendor) and the Tally check come from the server
  // owner 17:03 / 17:04: To Tally outbox - sales bills (narration with design no. + tag) and creditor purchases, Pending / Sent / Failed + Tally voucher no.
  async function vcOut(box) { const r = await fetch("/api/vj/tally-outbox?view=screen", { credentials: "same-origin", cache: "no-store" }), j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
    box.textContent = ""; const fs = vcEl("select"); [["", "All (" + (j.rows.length) + ")"], ["pending", "Pending (" + (j.count.pending || 0) + ")"], ["sent", "Sent (" + (j.count.sent || 0) + ")"], ["failed", "Failed (" + (j.count.failed || 0) + ")"]].concat(j.count.void ? [["void", "Cancelled before sending (" + j.count.void + ")"]] : []).forEach(([v, l]) => fs.append(vcEl("option", { value: v, textContent: l })));
    const fk = vcEl("select"); [["", "Rupee + gold"], ["rs", "Rupee vouchers (bills, purchases)"], ["g", "Gold vouchers (grams)"]].forEach(([v, l]) => fk.append(vcEl("option", { value: v, textContent: l }))); const TY = { gold_og: "Gold OG (Receipt)", gold_issue: "Gold issue (Payment)", gold_stock: "Gold to stock (Payment)" };
    const t = vcEl("table", { className: "items" }), hd = vcEl("tr"), bd = vcEl("tbody"); t.style.minWidth = "0"; t.style.width = "100%"; ["Date", "Type", "Ledger (Dr / Cr)", "Amount", "Narration", "Status", "Tally voucher"].forEach(h => hd.append(vcEl("th", { textContent: h }))); t.append(vcEl("thead", {}, [hd]), bd);
    const draw = () => { bd.textContent = ""; const R = j.rows.filter(x => (!fs.value || x.status === fs.value) && (!fk.value || (fk.value === "g") === (x.unit === "g"))); R.slice(0, 500).forEach(x => { const tr = vcEl("tr");
        [dmy(x.date || ""), TY[x.type] || x.type, x.dr ? "Dr " + x.dr + " / Cr " + x.cr : x.ledger, x.unit === "g" ? Number(x.amount).toFixed(3) + " g" : Math.round(x.amount).toLocaleString("en-IN"), x.narr, x.status === "sent" ? "Sent" : x.status === "failed" ? "Failed" : x.status === "void" ? "Cancelled" : "Pending", x.vno || (x.err ? x.err : "")].forEach((c, i) => tr.append(vcEl("td", { textContent: c, style: (i === 3 ? "text-align:right;" : "") + (i === 4 ? "white-space:normal;min-width:220px;" : "") + (i === 5 && x.status === "failed" ? "color:var(--bad);font-weight:700" : "") })));
        if (x.status === "failed") { const b = vcEl("button", { type: "button", className: "btn ghost", textContent: "Retry", onclick: async () => { const q = await fetch("/api/vj/tally-outbox", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "retry", src: x.src }) }); if (q.ok) vcSrv("out"); } }); tr.lastChild.append(" ", b); }
        bd.append(tr); }); if (!R.length) bd.append(vcEl("tr", {}, [vcEl("td", { textContent: "Nothing here." })])); };
    fs.addEventListener("change", draw); fk.addEventListener("change", draw); draw();
    box.append(vcEl("div", { className: "row" }, [vcLab("Show", fs), vcLab("Kind", fk)]), vcEl("div", { className: "list" }, [t]), vcEl("p", { className: "hint", textContent: (j.bridge ? "" : "Tally bridge not connected yet - everything waits as Pending. ") + "Each bill / purchase / gold entry goes to Tally only once. Gold vouchers carry fine grams as the amount." })); }
  // the gold ledgers in his Tally (owner 04/11, Gold Fine Showroom export) - offered as a drop-down, still typeable
  const VC_TG = ["Gold Fine Showroom", "Gold Old Gold", "Gold Montu", "Gold Hiru", "G Badshah", "Gold Nr", "Gold Aa Home", "Gold Refinery", "Gold Safe", "Gold Sold", "Gold in Payment(Gm)", "Gold Priyank", "Gold Priyank Mounting", "Chain Siddharth Creditor Fine Gold", "Chain Arun Creditor Fine Gold", "Nanu Bhai Gold", "Profit From Old Gold", "Gold Profit", "Reconciled"];
  async function vcSrv(reg) { const box = $("vccs"), fv = $("vcfv"), cur = fv.value; box.textContent = "Loading…";
    try { if (reg === "out") { await vcOut(box); return; } const q = reg === "tally" ? "?view=tally" : "?reg=cs&vendor=" + encodeURIComponent(cur) + "&month=" + encodeURIComponent($("vcfm").value || ""), r = await fetch("/api/vj/chainreg" + q, { credentials: "same-origin", cache: "no-store" }), j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
      box.textContent = ""; const t = vcEl("table", { className: "items" }), hd = vcEl("tr"), bd = vcEl("tbody"); t.style.minWidth = "0"; t.style.width = "100%";
      const H = reg === "tally" ? ["Vendor", "Tally ledger", "Payable (VJ Tags)", "Paid (from Tally)", "Balance", "Tally ledger balance", "Difference"] : ["Date", "Vendor", "Karigar entry", "Design", "Item", "Wt", "Pcs", "Rate", "Amount payable"];
      H.forEach(h => hd.append(vcEl("th", { textContent: h }))); t.append(vcEl("thead", {}, [hd]), bd); const n0 = v => v ? Math.round(v).toLocaleString("en-IN") : "";
      const tr = (cells, bold, warn) => { const x = vcEl("tr"); cells.forEach((c, i) => x.append(vcEl("td", { textContent: c == null ? "" : String(c), style: (i >= (reg === "tally" ? 2 : 5) ? "text-align:right;" : "") + (bold ? "font-weight:700;" : "") + (warn && i === cells.length - 1 ? "color:var(--bad);font-weight:700" : "") }))); bd.append(x); };
      if (reg === "tally") { j.rows.forEach(x => tr([x.vendor, x.ledger, n0(x.payable), n0(x.paid), n0(x.balance), x.tallyBal == null ? "not synced" : n0(x.tallyBal), x.diff == null ? "" : n0(x.diff)], false, x.diff)); if (!j.rows.length) tr(["Nothing payable yet."]);
        // C-20261104-TALLYGOLD: gold check (grams) - VJ Tags fine in hand vs Tally "Gold Fine Showroom", each karigar's gold vs his Tally gold ledger
        const gt = vcEl("table", { className: "items" }), gh = vcEl("tr"), gb = vcEl("tbody"); gt.style.minWidth = "0"; gt.style.width = "100%"; ["Gold (grams)", "Tally ledger", "VJ Tags", "Tally", "Difference"].forEach(h => gh.append(vcEl("th", { textContent: h }))); gt.append(vcEl("thead", {}, [gh]), gb);
        (j.gold || []).forEach(x => { const r = vcEl("tr"); [x.what, x.ledger, x.vj.toFixed(3), x.tally == null ? "not synced" : Number(x.tally).toFixed(3), x.diff == null ? "" : x.diff.toFixed(3)].forEach((c, i) => r.append(vcEl("td", { textContent: c, style: (i >= 2 ? "text-align:right;" : "") + (i === 4 && x.diff ? "color:var(--bad);font-weight:700" : "") }))); gb.append(r); });
        const nm = vcEl("div", { hidden: true }), ed = vcEl("button", { type: "button", className: "btn ghost", textContent: "Tally ledger names", onclick: () => { if (!nm.hidden) { nm.hidden = true; return; } nm.textContent = ""; nm.hidden = false;
            const K = [["gold:showroom", "Gold - showroom (fine in hand)", (j.gold || [])[0] ? j.gold[0].ledger : "Gold Fine Showroom"], ["gold:og", "OG from a party (Cr)", j.ogLedger], ["gold:own", "OG own gold / own piece (Cr)", (j.ownLedgers || [])[0]], ["gold:home", "OG own gold marked 'home' (Cr)", (j.ownLedgers || [])[1]], ["gold:refinery", "OG refinery gold (Cr)", (j.ownLedgers || [])[2] || "Gold Refinery"], ["gold:stock", "OG gold moved to our stock (Dr)", (j.ownLedgers || [])[3] || "Gold Aa Home"]].concat((j.ogVendors || []).map(([v, l]) => ["gold:v:" + v, "OG bought from " + v + " (Cr)", l]),(j.gold || []).slice(1).map(x => [x.key, x.what.replace("Gold with ", "Karigar gold - "), x.ledger]), j.rows.map(x => [x.vendor, "Vendor - " + x.vendor, x.ledger]));
            const it = vcEl("table", { className: "items" }), ib = vcEl("tbody"); it.style.minWidth = "0"; it.style.width = "100%"; it.append(ib);
            K.forEach(([k, l, v]) => { const r = vcEl("tr"), inp = vcEl("input", { value: v || "", style: "width:100%" }); if (String(k).startsWith("gold:")) inp.setAttribute("list", "vctgl"); inp.dataset.k = k; r.append(vcEl("td", { textContent: l }), vcEl("td", {}, [inp])); ib.append(r); });
            const sv = vcEl("button", { type: "button", className: "btn", textContent: "Save names", onclick: async () => { const m = Object.assign({}, j.map); it.querySelectorAll("input").forEach(i => { if (i.value.trim()) m[i.dataset.k] = i.value.trim(); });
                const r2 = await fetch("/api/vj/chainreg", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "map", map: m }) }); if (r2.ok) vcSrv("tally"); else sv.textContent = "Not saved - try again"; } });
            const dl = vcEl("datalist", { id: "vctgl" }); VC_TG.forEach(n => dl.append(vcEl("option", { value: n }))); nm.append(dl, vcEl("div", { className: "list" }, [it]), sv); } });
        box.append(vcEl("h3", { textContent: "Rupees (Sundry Creditors)", style: "margin:8px 0 4px" }));
        box.append(vcEl("div", { className: "list" }, [t]), vcEl("p", { className: "hint", textContent: (j.bridge ? "" : "Tally bridge not connected yet - Paid and Tally balance fill in by themselves once it is. ") + "Payments come back from Tally; bills, purchases and gold go to Tally through the To Tally outbox." }), vcEl("h3", { textContent: "Gold (fine grams)", style: "margin:12px 0 4px" }), vcEl("div", { className: "list" }, [gt]), ed, nm); return; }
      j.rows.forEach(x => tr([dmy(x.date || ""), x.vendor, x.ref, x.design, x.item, x.wt === "" ? "" : x.wt + " " + x.unit, x.pcs, n0(x.rate), n0(x.amount)])); if (!j.rows.length) tr(["No colour stones / malas from a vendor for this filter."]);
      Object.entries(j.tot).forEach(([v, s]) => tr(["TOTAL", v + " (" + s.n + ")", "", "", "", "", "", "Paid " + n0(s.paid) + " · Bal " + n0(s.balance), n0(s.amount)], true));
      box.append(vcEl("div", { className: "list" }, [t])); } catch (e) { box.textContent = "Could not load (" + (e.message || e) + ")."; } }
  function vcList(quiet) {
    const body = $("vcrows"); if (!body) return; const vrg = ($("vcreg") || {}).value || "chain";
    ["vcwrap", "vcsum", "vcdone", "vcpay", "vcfs", "vchint"].forEach(i => { const e = $(i); if (e) (i === "vcfs" ? e.parentNode : e).style.display = vrg === "chain" ? "" : "none"; }); ["vcfv", "vcfm", "vcx"].forEach(i => { const e = $(i); if (e) (i === "vcx" ? e : e.parentNode).style.display = vrg === "tally" || vrg === "out" ? "none" : ""; }); $("vch3").textContent = vrg === "chain" ? "Vendor chains and chain parts" : vrg === "cs" ? "Colour stones / malas from vendors" : vrg === "out" ? "To Tally outbox" : "Tally check";
    if (vrg !== "chain") { vcSrv(vrg); return; } $("vccs").textContent = ""; vcPayLoad(!quiet); const fv = $("vcfv"), cur = fv.value, vs = vcVendors();
    fv.textContent = ""; fv.append(vcEl("option", { value: "", textContent: "All vendors" })); vs.forEach(x => fv.append(vcEl("option", { value: x, textContent: x, selected: x === cur })));
    const showOld = $("vcfs").checked, mon = ($("vcfm") || {}).value || "", L = vcTags().filter(t => (!cur || t.approval.vendor === cur) && (showOld || !t.approval.settled) && (!mon || String(t.approval.at || "").slice(0, 7) === mon))
      .sort((a, b) => String(a.approval.vendor).localeCompare(String(b.approval.vendor)) || String(a.approval.at).localeCompare(String(b.approval.at)));
    body.textContent = ""; const tot = {};
    L.forEach(t => { const a = t.approval, VP = vcParts(t), g = VP.parts.find(x => !x.lock) || VP.parts[0] || {}, gL = VP.parts.find(x => x.lock), net = VP.net, tn = Number(g.tn) || 0, pt = Number(g.pt) || tn, pr = Number(a.pRate) || 0, fine = vcR3(VP.fine), amt = Math.round(VP.fine * pr);
      const sold = t.status === "sold" && t.sold, done = !!a.settled, tr = document.createElement("tr"), td = x => { const e = document.createElement("td"); if (x instanceof Node) e.append(x); else e.textContent = x; tr.append(e); return e; };
      const cb = vcEl("input", { type: "checkbox" }); cb.style.width = "auto"; cb.dataset.id = t.id; td(done ? "" : cb);
      td(t.label + (a.note ? " · " + a.note : "")); td(a.vendor); td(a.at ? dmy(String(a.at).slice(0, 10)) : ""); td(VP.parts.map(x => `${x.k || ""} ${x.net.toFixed(3)} g`).join(" + ")); td(VP.parts.map(x => (x.lock ? "L " : "") + x.tn.toFixed(3)).join(" / "));
      const ip = (val, w, ok, key) => { const i = vcEl("input", { value: String(val), inputMode: "decimal" }); i.style.cssText = `width:${w}px;text-align:right;padding:4px 6px`; i.disabled = done;
        i.addEventListener("change", async () => { const n = vcNum(i.value); if (!ok(n)) { i.style.borderColor = "#a12b2b"; return; } i.style.borderColor = ""; try { await vcSet(t, { [key]: /^pTunch/.test(key) ? vcR3(n) : Math.round(n * 100) / 100 }); vcList(true); } catch (e) { i.style.borderColor = "#a12b2b"; $("vcdmsg").textContent = "Could not save: " + ((e && (e.message || e.code)) || "error"); } }); return i; };
      { const c = td(ip(pt.toFixed(3), 80, n => n >= 0.3 && n <= 1.1, "pTunch")); if (gL) { const li = ip(Number(gL.pt).toFixed(3), 80, n => n >= 0.3 && n <= 1.1, "pTunchLock"); li.title = "Lock purchase tunch"; c.append(vcEl("div", { className: "hint", textContent: "Lock:" }), li); } } td(ip(pr || "", 100, n => n >= 2000 && n <= 50000, "pRate"));
      td(`${fmt(amt)} (fine ${fine.toFixed(3)} g)`);
      td(sold ? (t.sold.ko ? `${t.sold.no || ""} · ${t.sold.date ? dmy(t.sold.date) : ""}` /* C-20261103-CHAINREC: used whole in a karigar piece */ : `${t.sold.no || ""} · ${t.sold.date ? dmy(t.sold.date) : ""}${t.sold.name ? " · " + t.sold.name : ""}`) : "not billed yet");
      const st = td(done ? "Removed " + (a.settledAt ? dmy(String(a.settledAt).slice(0, 10)) : "") : sold ? (t.sold.ko ? "Used in piece" : "Sold") : "With us"); if (!done && sold) st.style.fontWeight = "600";
      if (!done) { const s = tot[a.vendor] = tot[a.vendor] || { n: 0, g: 0, f: 0, a: 0 }; s.n++; s.g += net; s.f += fine; s.a += amt; }
      body.append(tr); });
    VC.pay.filter(x => (!cur || x.vendor === cur) && (showOld || !x.settled) && (!mon || String(x.date || "").slice(0, 7) === mon)).forEach(x => { const tr = document.createElement("tr"), td = v => { const e = document.createElement("td"); if (v instanceof Node) e.append(v); else e.textContent = v; tr.append(e); return e; }; /* CHAINVEND: a part typed in a karigar receive */
      const cb = vcEl("input", { type: "checkbox" }); cb.style.width = "auto"; cb.dataset.pay = x.id; td(x.settled ? "" : cb);
      td(x.part + " · " + x.karigar + " " + x.no); td(x.vendor); td(x.date ? dmy(x.date) : ""); td(Number(x.net).toFixed(3) + " g"); td(Number((window.vjSellT && window.vjSellT(Number(x.tunch))) || x.tunch).toFixed(3) /* sale tunch from the CHAINSELLT rule */); td(Number(x.tunch).toFixed(3));
      if (x.rate || x.settled) td(x.rate ? fmt(x.rate) : "no rate"); else { /* C-20261203-CHAINRATEKEEP: type the missing purchase rate here */ const ri = vcEl("input", { inputMode: "decimal", placeholder: "type rate" }); ri.style.cssText = "width:96px;border-color:#b00020"; ri.title = "Purchase rate 24K Rs/g - press Enter to save"; ri.addEventListener("keydown", async e => { if (e.key !== "Enter") return; const v = Number(ri.value); if (!(v >= 2000 && v <= 50000)) { ri.value = ""; ri.placeholder = "2000-50000"; return; } ri.disabled = true; const r = await fetch("/api/vj/payables", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "rate", id: x.id, rate: v }) }).catch(() => null); if (r && r.ok) { VC.paySig = ""; vcPayLoad(true); } else { ri.disabled = false; ri.title = "not saved - try again"; } }); td(ri); }
      td((x.rate ? fmt(x.amt) : "-") + " (fine " + Number(x.fine).toFixed(3) + " g)"); td("Karigar order " + x.karigar + " " + x.no + (x.date ? " · " + dmy(x.date) : "") + (x.cancelled ? " (order cancelled)" : ""));
      td(x.settled ? "Removed " + (x.settledAt ? dmy(String(x.settledAt).slice(0, 10)) : "") : "Used in piece");
      if (!x.settled) { const s = tot[x.vendor] = tot[x.vendor] || { n: 0, g: 0, f: 0, a: 0 }; s.n++; s.g += Number(x.net) || 0; s.f += Number(x.fine) || 0; s.a += Number(x.amt) || 0; } body.append(tr); });
    { const box = $("vcpay"), P = {}; if (box) { vcTags().filter(t => !t.approval.settled && t.status === "sold" && t.sold).forEach(t => { const a = t.approval, VF = vcParts(t).fine, x = P[a.vendor] = P[a.vendor] || { n: 0, f: 0, a: 0, m: 0 }; x.n++; x.f += VF; x.a += Math.round(VF * (Number(a.pRate) || 0)); if (!(Number(a.pRate) > 0)) x.m++; });
      VC.pay.filter(x => !x.settled).forEach(y => { const x = P[y.vendor] = P[y.vendor] || { n: 0, f: 0, a: 0, m: 0 }; x.n++; x.f += Number(y.fine) || 0; x.a += Number(y.amt) || 0; if (!(y.rate > 0)) x.m++; }); /* CHAINVEND */
      box.textContent = ""; const ks2 = Object.keys(P).sort(); /* C-20261103-SUNDRY: amount to pay per vendor = chains sold or used in a piece, not yet entered in Tally */
      if (!ks2.length) box.append(vcEl("p", { className: "hint", textContent: "Nothing to pay - no vendor chain sold or used that is not yet entered in Tally." }));
      else { const tb = vcEl("table", { className: "items" }); tb.style.cssText = "min-width:0;width:auto;max-width:100%;font-variant-numeric:tabular-nums"; tb.innerHTML = "<thead><tr><th>Vendor</th><th>Chains used / sold</th><th>Fine to pay</th><th>Amount to pay</th></tr></thead>"; const bd = vcEl("tbody");
        ks2.forEach(v => { const tr = vcEl("tr"); [v, String(P[v].n), P[v].f.toFixed(3) + " g", P[v].m ? (P[v].a ? fmt(P[v].a) + " + " : "") + P[v].m + " without rate - type it below" : fmt(P[v].a)].forEach((x, k) => tr.append(vcEl("td", { textContent: x, style: k ? "text-align:right" + (k === 3 ? ";font-weight:700" : "") : "font-weight:600" }))); bd.append(tr); }); tb.append(bd); box.append(vcEl("div", { className: "list" }, [tb])); } } }
    const ks = Object.keys(tot); $("vcsum").textContent = !L.length && !VC.pay.length ? "No vendor chains." : ks.length ? ks.map(v => `${v}: ${tot[v].n} chain${tot[v].n > 1 ? "s" : ""}, ${tot[v].g.toFixed(3)} g, fine ${tot[v].f.toFixed(3)} g, ${fmt(tot[v].a)}`).join("  |  ") : "All removed.";
    if (!quiet) { $("vcdmsg").textContent = ""; VC.arm = false; $("vcdone").textContent = "Entered in Tally - remove ticked"; }
  }
  // C-20261104-CASHBOOKOFF (owner 16:55): Chain register export - every vendor chain / chain part, payable to vendor, vendor totals (server /api/vj/chainreg)
  async function vcReg(kind) { const rg = ($("vcreg") || {}).value === "cs" ? "cs" : "chain", q = "?reg=" + rg + "&vendor=" + encodeURIComponent($("vcfv").value || "") + "&month=" + encodeURIComponent(($("vcfm") || {}).value || ""), m = $("vcdmsg");
    try { if (kind === "xlsx") { const r = await fetch("/api/vj/chainreg.xlsx" + q, { credentials: "same-origin" }); if (!r.ok) throw new Error(r.status); const u = URL.createObjectURL(await r.blob()), a = vcEl("a", { href: u, download: "VJ_Chain_Register.xlsx" }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(u); a.remove(); }, 3000); return; }
      const r = await fetch("/api/vj/chainreg" + q, { credentials: "same-origin", cache: "no-store" }), j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); if (!window.jspdf) throw new Error("PDF maker not loaded");
      const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4", orientation: "landscape" }); let y = 14; const X = [10, 30, 60, 125, 150, 165, 185, 205, 228, 250, 287], P = (s, i, b) => { doc.setFont("helvetica", b ? "bold" : "normal"); doc.setFontSize(8); doc.text(String(s == null ? "" : s), X[i], y, i >= 5 ? { align: "right" } : undefined); };
      doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text((rg === "cs" ? "Colour stones / malas" : "Chain register") + (($("vcfm") || {}).value ? " - " + $("vcfm").value : "") + ($("vcfv").value ? " - " + $("vcfv").value : ""), 10, y); y += 8;
      ["Date", "Vendor", "Karigar entry / tag", "Design", "KT", "Wt g", "Tunch", "Fine g", "Rate", "Amount", "Payable"].forEach((h, i) => P(h, i, 1)); y += 5;
      const nl = () => { y += 5; if (y > 200) { doc.addPage(); y = 14; } }, n0 = v => v ? Math.round(v).toLocaleString("en-IN") : "";
      if (rg === "cs") { ["Date", "Vendor", "Karigar entry", "Design", "Item", "Wt", "Pcs", "", "Rate", "Amount", "Payable"].forEach((h, i) => P(h, i, 1)); nl(); j.rows.forEach(x => { [dmy(x.date || ""), x.vendor, String(x.ref).slice(0, 40), String(x.design).slice(0, 14), String(x.item).slice(0, 12), x.wt === "" ? "" : x.wt + " " + x.unit, x.pcs, "", n0(x.rate), n0(x.amount), n0(x.payable)].forEach((v, i) => P(v, i)); nl(); }); }
      else j.rows.forEach(x => { [dmy(x.date || ""), x.vendor, String(x.ref).slice(0, 40), String(x.design).slice(0, 14), x.kt, x.wt.toFixed(3), x.tunch, x.fine.toFixed(3), n0(x.rate), n0(x.amount), n0(x.payable) + (x.tally ? " (Tally)" : "")].forEach((v, i) => P(v, i)); nl(); });
      Object.entries(j.tot).forEach(([v, t]) => { ["TOTAL", v + " (" + t.n + ")", "", "", "", rg === "cs" ? "" : t.wt.toFixed(3), "", rg === "cs" ? "" : t.fine.toFixed(3), "Paid " + n0(t.paid), n0(t.amount), n0(t.payable) + " / bal " + n0(t.balance)].forEach((s, i) => P(s, i, 1)); nl(); });
      doc.save("VJ_Chain_Register.pdf"); } catch (e) { m.textContent = "Could not export (" + (e.message || e) + ")."; } }
  async function vcDone() {
    const ids = [...document.querySelectorAll("#vcrows input[type=checkbox]:checked")].map(x => x.dataset.id).filter(Boolean), pids = [...document.querySelectorAll("#vcrows input[type=checkbox]:checked")].map(x => x.dataset.pay).filter(Boolean), m = $("vcdmsg");
    if (!ids.length && !pids.length) { m.textContent = "Tick the chains you have entered in Tally."; return; } const nn = ids.length + pids.length;
    if (!VC.arm) { VC.arm = true; $("vcdone").textContent = `Confirm: remove ${nn} line${nn > 1 ? "s" : ""}`; m.textContent = "Tap again to confirm."; return; }
    VC.arm = false; $("vcdone").disabled = true; m.textContent = "Saving…";
    try { const now = new Date().toISOString(); let n = 0; for (const id of ids) { const t = tags().find(x => x.id === id); if (!t) continue; await vcSet(t, { settled: true, settledAt: now }); n++; }
      if (pids.length) { const r = await fetch("/api/vj/payables", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "settle", ids: pids }) }), j = await r.json().catch(() => ({})); if (!r.ok) throw { message: j.error || r.status }; n += pids.length; VC.paySig = ""; vcPayLoad(true); } /* CHAINVEND */
      vcList(true); m.textContent = `${n} line${n > 1 ? "s" : ""} removed (tick "Show removed" to see them again).`; $("vcdone").textContent = "Entered in Tally - remove ticked";
    } catch (e) { m.textContent = "Could not save: " + ((e && (e.message || e.code)) || "error") + "."; }
    $("vcdone").disabled = false;
  }
  setInterval(vcInit, 1000);
  function boot() { if (document.querySelector("nav") && $("p-rates")) { build(); setInterval(() => { const s = $("p-bill"); if (s && !s.hidden && !(document.activeElement && (document.activeElement.classList.contains("bdisc") || document.activeElement.classList.contains("brate")))) render(); }, 20000); } else setTimeout(boot, 300); }
  boot();
})();

// owner 23/11/2026 16:58 (C-20261123-BILLFINEBAL): when a bill is made for a gold-account party (e.g. Tiniji), show at once
// how much fine gold (and rupees) is still pending from them. Reads the party gold account (/api/vj/g2g?key=m:<mobile>),
// which only Abhinav / Shilpiji can see - for anyone else nothing is shown.
(() => {
  let last = "", tmr = 0;
  const g3x = n => (Math.round((Number(n) || 0) * 1000) / 1000).toFixed(3) + " g";
  const rs = n => "Rs " + Math.round(Math.abs(Number(n) || 0)).toLocaleString("en-IN");
  const box = () => { const m = document.getElementById("bmob"); if (!m) return null; let h = document.getElementById("bfinebal");
    if (!h) { h = document.createElement("div"); h.id = "bfinebal"; h.className = "hint"; h.style.cssText = "margin-top:4px;font-weight:600"; (m.closest("label") || m).insertAdjacentElement("afterend", h); } return h; };
  const look = async mob => { const h = box(); if (!h) return; h.textContent = "";
    try { const r = await fetch("/api/vj/g2g?key=" + encodeURIComponent("m:" + mob), { credentials: "same-origin" }); if (!r.ok) return; const a = await r.json(); if (!a || !a.bal) return;
      const f = Number(a.bal.fine) || 0, amt = Number(a.bal.amount) || 0; if (!f && !amt) { h.textContent = (a.name || "Party") + ": gold account clear (nothing pending)."; return; }
      const parts = []; if (f) parts.push(f > 0 ? "fine gold pending from party: " + g3x(f) : "fine gold with us (jama): " + g3x(-f)); if (amt) parts.push(amt > 0 ? "amount pending: " + rs(amt) : "amount with us: " + rs(amt));
      h.textContent = (a.name || "Party") + " - " + parts.join(" · "); h.style.color = f > 0 || amt > 0 ? "#b45309" : ""; } catch (e) {} };
  const chk = () => { const m = document.getElementById("bmob"); if (!m) return; const mob = String(m.value || "").replace(/\D/g, "").slice(-10);
    if (mob.length !== 10) { last = ""; const h = document.getElementById("bfinebal"); if (h) h.textContent = ""; return; } if (mob === last) return; last = mob; look(mob); };
  ["input", "change"].forEach(ev => document.addEventListener(ev, e => { if (e.target && e.target.id === "bmob") { clearTimeout(tmr); tmr = setTimeout(chk, 400); } }, true));
  setInterval(chk, 2500); // a bill opened for Edit / a party picked from the list fills the mobile without typing
})();
