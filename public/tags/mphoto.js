/* VJ Tags - "Missing photos" (owner 03/12/2026 12:16, Brain T-20261203-MISSINGPHOTOS; built 05/12/2026 by VJ TAGS).
   Loaded by shim.js only for Abhinav, Shilpiji, Mihir (me.enq) and Shyam (tagger login) - the server still checks every photo upload
   (same /api/vj/photo store and the same tag update the 'Add photo' button on a tag uses).
   Shows every in-stock piece (not sample, not order, not sold) that has NO photo: tag no., design no., category, gross weight, box.
   No customer names, no prices. Tap a piece -> take / choose a photo -> it is shrunk, saved to that piece, and the piece leaves the list.
   Built with DOM nodes only (no innerHTML). */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const el = (tag, props, kids) => { const e = document.createElement(tag); Object.assign(e, props || {}); (kids || []).forEach(k => e.append(k)); return e; };
  const netOf = t => { const s = (t.gold || []).reduce((a, x) => a + (Number(x.net) || 0), 0); return s > 0 ? s : ((t.metal && Number(t.metal.net)) || 0); };
  const grossOf = t => netOf(t) + (t.dias || []).reduce((a, d) => a + (Number(d.ct) || 0), 0) * 0.2;
  const boxOf = t => { try { return window.VJ_BOX ? (window.VJ_BOX(t) || "") : ""; } catch (e) { return ""; } };
  const boxNo = t => { const m = /(\d+)/.exec(boxOf(t)); return m ? Number(m[1]) : 1e9; };
  const inStock = t => t && t.kind !== "sample" && t.kind !== "order" && t.status !== "sample" && t.status !== "order" && t.status !== "sold" && !t.sold;
  const done = new Set(); // saved in this visit (the page copy may update a moment later)
  let sec = null, busy = false;

  function missing() { const all = window.VJ_TAGS ? window.VJ_TAGS() : []; return all.filter(t => inStock(t) && !t.photo && !done.has(t.id)); }

  async function shrink(f) {
    const bm = await createImageBitmap(f); const mx = 1600, sc = Math.min(1, mx / Math.max(bm.width, bm.height));
    const c = document.createElement("canvas"); c.width = Math.round(bm.width * sc); c.height = Math.round(bm.height * sc);
    c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); // redrawn: drops hidden data (GPS) from phone photos
    return await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error("photo could not be read")), "image/jpeg", 0.85));
  }

  async function save(t, file, msg) {
    if (busy) return; busy = true; msg.textContent = "Saving photo of " + t.label + "…"; msg.style.color = "";
    try {
      if (!/^image\//.test(file.type || "image/")) throw new Error("not a photo");
      const C = window.claude, db = await C.use("db"), assets = await C.use("assets"), user = await C.use("user");
      if (!db || !assets) throw new Error("not signed in");
      let me = null; try { me = user ? await user.id() : null; } catch (e) {}
      const cur = await db.doc("tags/" + t.id).get(); if (!cur.exists) throw new Error("piece not found");
      if ((cur.data() || {}).photo) { done.add(t.id); msg.textContent = t.label + " already has a photo (someone added it just now)."; draw(); return; }
      const up = await assets.upload(await shrink(file), { type: "image/jpeg" });
      await db.doc("tags/" + t.id).update({ photo: up.id, photoAt: new Date().toISOString(), photoBy: me || null });
      done.add(t.id); msg.textContent = "Photo saved for " + t.label + "."; msg.style.color = "#1e7b34"; draw();
    } catch (e) { msg.textContent = "Not saved for " + t.label + " (" + ((e && (e.message || e.code)) || e) + "). Try again."; msg.style.color = "#c0392b"; }
    finally { busy = false; }
  }

  function draw() {
    if (!sec) return; const body = $("mpBody"); if (!body) return; body.textContent = "";
    const cat = $("mpCat").value, all = missing();
    const cats = [...new Set(all.map(t => t.catName || t.cat || "Other"))].sort();
    const cs = $("mpCat"), keep = cs.value; cs.textContent = ""; cs.append(new Option("All categories (" + all.length + ")", ""));
    cats.forEach(c => cs.append(new Option(c + " (" + all.filter(t => (t.catName || t.cat || "Other") === c).length + ")", c)));
    cs.value = cats.includes(keep) ? keep : "";
    const list = all.filter(t => !cs.value || (t.catName || t.cat || "Other") === cs.value).sort((a, b) => boxNo(a) - boxNo(b) || String(boxOf(a)).localeCompare(String(boxOf(b))) || String(a.label).localeCompare(String(b.label)));
    $("mpCount").textContent = all.length ? all.length + " photo" + (all.length === 1 ? "" : "s") + " missing" : "All in-stock pieces have a photo ✓";
    const tb = el("tbody");
    list.forEach(t => {
      const inp = el("input", { type: "file", accept: "image/*" }); inp.hidden = true; inp.setAttribute("aria-label", "Photo for " + t.label);
      const gal = el("input", { type: "file", accept: "image/*" }); gal.hidden = true;
      inp.setAttribute("capture", "environment");
      const on = e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) save(t, f, $("mpMsg")); };
      inp.addEventListener("change", on); gal.addEventListener("change", on);
      const b1 = el("button", { type: "button", className: "btn", textContent: "📷 Camera" }); b1.addEventListener("click", () => inp.click());
      const b2 = el("button", { type: "button", className: "btn ghost", textContent: "Gallery" }); b2.addEventListener("click", () => gal.click());
      const tr = el("tr", {}, [el("td", { textContent: boxOf(t) || "-" }), el("td", { textContent: t.label || "" }), el("td", { textContent: t.designNo || "" }),
        el("td", { textContent: t.catName || t.cat || "" }), el("td", { textContent: grossOf(t) ? grossOf(t).toFixed(3) + " g" : "" }), el("td", { className: "mpact" }, [b1, b2, inp, gal])]);
      tb.append(tr);
    });
    const th = el("thead", {}, [el("tr", {}, ["Box", "Tag no.", "Design no.", "Category", "G.Wt.", "Photo"].map(x => el("th", { textContent: x })))]);
    body.append(list.length ? el("table", { className: "mptab" }, [th, tb]) : el("p", { className: "hint", textContent: all.length ? "No piece in this category." : "Nothing left to photograph." }));
  }

  function build() {
    const nav = document.querySelector("nav"); if (!nav || $("t-mphoto")) return;
    const st = document.createElement("style");
    st.textContent = "#p-mphoto .mpbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:6px 0 10px}#p-mphoto .mpbig{font-size:22px;font-weight:700}" +
      "#p-mphoto .mpwrap{max-height:62vh;overflow:auto}#p-mphoto table.mptab{width:100%;border-collapse:collapse}#p-mphoto th,#p-mphoto td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left;font-size:14px}" +
      "#p-mphoto th{position:sticky;top:0;background:var(--surface,#fff)}#p-mphoto .mpact{white-space:nowrap}#p-mphoto .mpact .btn{padding:6px 10px;margin-right:4px}" +
      "@media (max-width:700px){#p-mphoto th:nth-child(3),#p-mphoto td:nth-child(3){display:none}#p-mphoto th,#p-mphoto td{padding:6px 4px;font-size:13px}}";
    document.head.append(st);
    const b = el("button", { id: "t-mphoto", textContent: "Missing photos" }); b.setAttribute("role", "tab"); b.dataset.tab = "mphoto"; b.setAttribute("aria-selected", "false");
    nav.append(b);
    sec = el("section", { id: "p-mphoto", className: "card", hidden: true }, [el("h2", { textContent: "Missing photos - in-stock pieces without a photo" }),
      el("div", { className: "mpbar" }, [el("span", { id: "mpCount", className: "mpbig" }), el("select", { id: "mpCat" })]),
      el("p", { id: "mpMsg", className: "hint", textContent: "Go box by box: tap Camera (or Gallery), the piece leaves the list once its photo is saved." }),
      el("div", { id: "mpBody", className: "mpwrap" })]);
    const anchor = $("p-rates"); (anchor ? anchor.parentNode : document.body).insertBefore(sec, anchor || null);
    sec.querySelector("#mpCat").setAttribute("aria-label", "Category");
    sec.querySelector("#mpCat").addEventListener("change", draw);
    nav.addEventListener("click", e => { const x = e.target.closest("button[data-tab]"); if (!x) return; const on = x.dataset.tab === "mphoto"; sec.hidden = !on;
      if (on) { document.querySelectorAll('[id^="p-"]').forEach(p => { if (p !== sec) p.hidden = true; }); nav.querySelectorAll("button").forEach(y => y.setAttribute("aria-selected", y === x ? "true" : "false")); draw(); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
