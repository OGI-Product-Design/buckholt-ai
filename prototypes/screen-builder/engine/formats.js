/* Screen Builder engine: .tst parser/serialiser, ZIP writer, .tst-to-journey converter, .tpj/.tsd model
 *
 * Lifted verbatim from Joe Gardner's screen-designer-v2.8.2.html (in this folder), script lines 1-468.
 * Brand-free file-format logic: keep it byte-for-byte in step with the original so the
 * .tpj/.tsd/.trv/.tst and journey JSON it writes stay identical. Do not restyle or "tidy" it.
 * test/screen-builder.js checks the outputs against the original tool.
 */
/* ---- .tst model: lossless parse / serialise ---------------------------- */
const TST = (() => {
  const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  const decode = s => s.replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);/g, (m, e) =>
    e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
                 : (ENT[e] !== undefined ? ENT[e] : m));
  const escText = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const escAttr = s => escText(s).replace(/"/g, "&quot;");

  // Node: { tag, attrs: [[k,v]], children: [], text: string|null, parent }
  function parse(src) {
    let i = 0;
    const n = src.length;
    if (src.charCodeAt(0) === 0xfeff) i = 1;
    const root = { tag: "#doc", attrs: [], children: [], text: null, parent: null };
    const stack = [root];
    let buf = "";
    while (i < n) {
      const lt = src.indexOf("<", i);
      if (lt < 0) break;
      buf += src.slice(i, lt);
      if (src.startsWith("<?", lt)) { i = src.indexOf("?>", lt) + 2; buf = ""; continue; }
      if (src.startsWith("<!--", lt)) { i = src.indexOf("-->", lt) + 3; continue; }
      if (src.startsWith("<![CDATA[", lt)) { const e = src.indexOf("]]>", lt); buf += src.slice(lt + 9, e); i = e + 3; continue; }
      const gt = src.indexOf(">", lt);
      const raw = src.slice(lt + 1, gt);
      i = gt + 1;
      const top = stack[stack.length - 1];
      if (raw[0] === "/") {
        if (top.children.length === 0) top.text = buf.length ? decode(buf) : null;
        buf = "";
        stack.pop();
        continue;
      }
      buf = "";
      const selfClose = raw.endsWith("/");
      const body = selfClose ? raw.slice(0, -1) : raw;
      const m = body.match(/^\s*([^\s/>]+)/);
      const node = { tag: m[1], attrs: [], children: [], text: null, parent: top };
      const re = /([^\s=]+)\s*=\s*"([^"]*)"/g;
      let a;
      const rest = body.slice(m[0].length);
      while ((a = re.exec(rest))) node.attrs.push([a[1], decode(a[2])]);
      top.children.push(node);
      if (!selfClose) stack.push(node);
    }
    return root.children[0];
  }

  function serialise(root, opts) {
    const ind = (opts && opts.indent) || "    ", bom = opts && opts.bom;
    const out = ['<?xml version="1.0" encoding="utf-8"?>'];
    const walk = (el, d) => {
      const pad = ind.repeat(d);
      const at = el.attrs.map(([k, v]) => ` ${k}="${escAttr(v)}"`).join("");
      if (el.children.length) {
        out.push(`${pad}<${el.tag}${at}>`);
        el.children.forEach(c => walk(c, d + 1));
        out.push(`${pad}</${el.tag}>`);
      } else if (el.text) {
        out.push(`${pad}<${el.tag}${at}>${escText(el.text)}</${el.tag}>`);
      } else {
        out.push(`${pad}<${el.tag}${at} />`);
      }
    };
    walk(root, 0);
    return (bom ? "\uFEFF" : "") + out.join("\r\n");
  }

  // helpers
  const attr = (n, k) => { const a = n.attrs.find(x => x[0] === k); return a ? a[1] : null; };
  const setAttr = (n, k, v) => { const a = n.attrs.find(x => x[0] === k); if (a) a[1] = v; else n.attrs.push([k, v]); };
  const child = (n, tag) => n.children.find(c => c.tag === tag) || null;
  const val = (n, tag) => { const c = child(n, tag); return c ? (c.text || "") : null; };
  const setVal = (n, tag, v) => { let c = child(n, tag); if (!c) { c = mk(tag, null, n); n.children.push(c); } c.text = v === "" ? null : String(v); return c; };
  const mk = (tag, text, parent) => ({ tag, attrs: [], children: [], text: text ?? null, parent });
  const num = (n, tag, d = 0) => { const v = parseFloat(val(n, tag)); return isNaN(v) ? d : v; };
  const isTrue = (n, tag) => (val(n, tag) || "").toLowerCase() === "true";
  const controlsOf = n => { const c = child(n, "controls"); return c ? c.children.filter(x => x.tag === "control") : []; };
  function allControls(n, out = []) { controlsOf(n).forEach(c => { out.push(c); allControls(c, out); }); return out; }
  function clone(n, parent = null) {
    const c = { tag: n.tag, attrs: n.attrs.map(a => [a[0], a[1]]), children: [], text: n.text, parent };
    c.children = n.children.map(x => clone(x, c));
    return c;
  }
  function find(n, pred, out = []) { if (pred(n)) out.push(n); n.children.forEach(c => find(c, pred, out)); return out; }
  function color(n, tag) {
    const c = child(n, tag);
    if (!c) return null;
    return `rgb(${val(c, "r") || 0},${val(c, "g") || 0},${val(c, "b") || 0})`;
  }
  return { parse, serialise, attr, setAttr, child, val, setVal, mk, num, isTrue, controlsOf, allControls, clone, find, color };
})();

/* ---- minimal ZIP writer (stored, no compression) ----------------------- */
const Zip = (() => {
  const table = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function build(files) { // [{name, text}]
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const d = new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const f of files) {
      const name = enc.encode(f.name), data = f.data || enc.encode(f.text), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, dosTime, true); h.setUint16(12, dosDate, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, dosTime, true); c.setUint16(14, dosDate, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true);
      c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    }
    const cdSize = central.reduce((s, p) => s + p.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: "application/zip" });
  }
  return { build, crc32 };
})();


/* ---- .tst project  ->  journey JSON (Insurance Gateway product format) ---- */
var Journey;
Journey = (() => {
  const REQ_MSG = "This question must be answered before you can continue";
  const YESNO = [{ ID: "true", Text: "Yes" }, { ID: "false", Text: "No" }];
  const nmOf = n => TST.attr(n, "name"), tyOf = n => TST.attr(n, "type");
  const clean = s => (s || "").replace(/&&/g, "\u0000").replace(/&/g, "").replace(/\u0000/g, "&").replace(/\s+/g, " ").trim();
  const strip = s => (s || "").split("\\").pop();
  const entityOf = screen => { const b = screen.replace(/\.tst$/i, "").replace(/^frm(?=[A-Z])/, ""); return b === b.toUpperCase() ? b.toLowerCase() : b[0].toLowerCase() + b.slice(1); };
  const fieldOf = col => { const p = col.toLowerCase().split(/_+/).filter(Boolean); return p.map((w, i) => i ? w[0].toUpperCase() + w.slice(1) : w).join(""); };
  function guid(seed) {
    let h = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x7f4a7c15];
    for (let i = 0; i < seed.length; i++) for (let k = 0; k < 4; k++) h[k] = Math.imul(h[k] ^ seed.charCodeAt(i), 16777619 + k * 2654435761) >>> 0;
    const x = h.map(v => v.toString(16).padStart(8, "0")).join("");
    return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
  }
  const copy = o => JSON.parse(JSON.stringify(o));
  function mkItem(sk, type, props) { const it = copy(sk.items[type] || sk.items.question); it.Type = type; return Object.assign(it, props); }
  const sortTab = (a, b) => (TST.num(a, "tabIndex", 999) - TST.num(b, "tabIndex", 999)) || (TST.num(a, "top") - TST.num(b, "top")) || (TST.num(a, "left") - TST.num(b, "left"));

  function pairLabels(container) {
    const kids = TST.controlsOf(container), labels = kids.filter(k => tyOf(k) === "WisLabel"), used = new Set(), map = new Map();
    const data = kids.filter(k => !["WisLabel", "GroupBox", "WisButton", "WisListView"].includes(tyOf(k)) && tyOf(k) !== "WisCheckBox");
    const box = n => ({ l: TST.num(n, "left"), t: TST.num(n, "top"), r: TST.num(n, "left") + TST.num(n, "width"), b: TST.num(n, "top") + TST.num(n, "height") });
    const pick = (c, cands) => { if (!cands.length) return; cands.sort((a, b) => a[1] - b[1]); map.set(c, cands[0][0]); used.add(cands[0][0]); };
    for (const c of [...data].sort(sortTab)) {
      const cb = box(c), mid = (cb.t + cb.b) / 2;
      pick(c, labels.filter(l => !used.has(l)).map(l => [l, box(l)]).filter(([, lb]) => lb.r <= cb.l + 6 && lb.t - 4 <= mid && lb.b + 4 >= mid).map(([l, lb]) => [l, cb.l - lb.r]));
      if (!map.has(c)) pick(c, labels.filter(l => !used.has(l)).map(l => [l, box(l)]).filter(([, lb]) => lb.b <= cb.t + 3 && cb.t - lb.b < 30 && lb.l < cb.r && lb.r > cb.l).map(([l, lb]) => [l, cb.t - lb.b]));
    }
    return { map, unused: labels.filter(l => !used.has(l)) };
  }

  function codeHints(root) {
    const hidden = new Set(), disabled = new Set();
    TST.find(root, x => /Code$/.test(x.tag) && x.text && x.tag === "formLoadCode").forEach(c => {
      for (const m of c.text.matchAll(/GetControl\("(\w+)"[^)]*\)\.Visible\s*=\s*False/gi)) hidden.add(m[1]);
      for (const m of c.text.matchAll(/GetControl\("(\w+)"[^)]*\)\.Enabled\s*=\s*False/gi)) disabled.add(m[1]);
    });
    return { hidden, disabled };
  }
  function codePurpose(tag, text) {
    if (/sUserXML|SelectNodes/.test(text)) return "reads data from other screens";
    if (tag === "formValidateCode") return "validates the form";
    if (/Items\.Count/.test(text)) return "switches controls on list row count";
    if (/Select Case|SelectedID/.test(text) && /\.Enabled/.test(text)) return "switches controls on a list value";
    if (/\.Visible|\.Enabled/.test(text)) return "shows or enables controls";
    return "custom logic";
  }

  // Convert one .tst screen into items. ctx: { screens, sk, notes, mapping, stack, project }
  function convertScreen(name, refBase, ctx, gridCols) {
    const rec = ctx.screens.get(name);
    if (!rec) return null;
    const root = rec.root, hints = codeHints(root), byName = new Map();
    const note = (sev, msg, ctl) => ctx.notes.push({ sev, msg, ctl: ctl || null, screen: name });
    // code that isn't converted
    TST.find(root, x => /Code$/.test(x.tag) && !["SecurityCode", "Postcode"].includes(x.tag) && !x.children.length && x.text && x.text.trim()).forEach(c => {
      const owner = c.parent.tag === "control" ? nmOf(c.parent) : null, ev = c.tag === "formLoadCode" ? "FormLoad" : c.tag === "formValidateCode" ? "FormValidate" : c.tag.replace(/Code$/, "");
      const loadOnly = c.tag === "formLoadCode" && (hints.hidden.size || hints.disabled.size);
      note(loadOnly ? "note" : "warning", loadOnly ? `FormLoad code: fields it hides were marked hidden; anything else it does needs rebuilding.` : `${ev} code isn't converted (${codePurpose(c.tag, c.text)}). Rebuild it as a dependency or bespoke rule.`, owner);
    });
    // search buttons consume address fields
    const consumed = new Map(); // control -> search button
    TST.allControls(root).filter(c => tyOf(c) === "WisButton" && TST.val(c, "type") === "6").forEach(btn => {
      const st = TST.val(btn, "searchType") || "", sp = TST.child(btn, "searchProperties");
      if (/postcode/i.test(st) && sp) sp.children.forEach(m => { if (m.text) { const t = TST.allControls(root).find(x => nmOf(x) === m.text); if (t) consumed.set(t, btn); } });
      else if (st) note("warning", `${st} has no journey equivalent; it needs a bespoke component. Its fields were kept as normal questions.`, nmOf(btn));
    });
    const tempField = c => { const b = nmOf(c); return b[0].toLowerCase() + b.slice(1); };
    const refFor = c => { const hook = Journey.refHook && Journey.refHook(name, nmOf(c)); if (hook) return `${refBase}.${hook}`; const col = TST.val(c, "columnName"); return col ? `${refBase}.${fieldOf(col)}` : `${refBase}.${tempField(c)}`; };

    function question(c, labelNode) {
      const t = tyOf(c), col = TST.val(c, "columnName"), ref = refFor(c);
      let label = clean(labelNode ? TST.val(labelNode, "text") : t === "WisCheckBox" ? TST.val(c, "text") : "");
      if (!label) { label = clean(TST.val(c, "description")) || nmOf(c); if (t !== "WisCheckBox") note("note", `No label found beside it; used “${label}” from its description.`, nmOf(c)); }
      if (!col) note(ctx.ruleSources.has(nmOf(c)) ? "error" : "warning", `${ctx.ruleSources.has(nmOf(c)) ? "Controls other fields but has" : "Has"} no database column, so its answer won't be saved. The journey is using a temporary reference (${ref}) until you add one in Design.`, nmOf(c));
      const p = { LabelText: label, TargetReferenceId: ref, GridTitleText: ref ? ref.split(".").pop() : "", IsVisible: true };
      if (TST.isTrue(c, "required")) { p.IsRequired = true; p.RequiredValidationMsg = REQ_MSG; }
      if (hints.hidden.has(nmOf(c))) p.Hidden = true;
      if (hints.disabled.has(nmOf(c)) || (TST.child(c, "enabled") && !TST.isTrue(c, "enabled") && !ctx.ruleTargets.has(nmOf(c)))) p.Disabled = true;
      const ml = TST.num(c, "maxLength", 0);
      if (ml > 0 && ["WisTextBox", "tgsCurrencyField"].includes(t)) p.DataAttributes = `data-maxLength-Value:${ml};data-maxLength-ErrorMessage:Maximum length should not be over ${ml} characters`;
      const dv = TST.val(c, "defaultValue"); if (dv) p.DefaultValue = dv;
      const help = clean(TST.val(c, "helpText")); if (help) p.TranscriptText = help;
      switch (t) {
        case "WisTextBox":
          if (TST.isTrue(c, "numeric")) { p.QuestionType = "numeric"; p.WholeNumbersOnly = TST.num(c, "decimalPlaces", 0) === 0; } else p.QuestionType = "textbox";
          break;
        case "WisMaskedBox": p.QuestionType = /#{2}\/#{2}\/#{4}/.test(TST.val(c, "mask") || "") ? "datetime" : "textbox"; break;
        case "tgsCurrencyField": p.QuestionType = "moneyfield"; break;
        case "WisCheckBox": p.QuestionType = "checkbox"; break;
        case "WisComboBox": {
          const lt = TST.val(c, "listTable") || "";
          Object.assign(p, { QuestionType: "listtable", RenderListType: "dropdown", DataSourceList: lt, PreviousDataSourceList: lt });
          if (!lt) note("warning", "Drop-down has no list table.", nmOf(c));
          break;
        }
        case "tgsYesNo": Object.assign(p, { QuestionType: "listtable", RenderListType: "radio", DataSourceJson: copy(YESNO), DataSourceJsonString: JSON.stringify(YESNO) }); break;
      }
      if (gridCols && gridCols.has(nmOf(c))) { p.RenderInGrid = true; p.GridTitleText = gridCols.get(nmOf(c)) || p.GridTitleText; }
      const it = mkItem(ctx.sk, "question", p);
      byName.set(nmOf(c), [it]);
      if (labelNode) byName.set(nmOf(labelNode), [it]);
      ctx.mapping.push({ screen: name, ctl: nmOf(c), type: t, item: it });
      return it;
    }

    function container(cont) {
      const out = [];
      const { map: labelFor, unused } = pairLabels(cont);
      const kids = TST.controlsOf(cont).filter(k => tyOf(k) !== "WisLabel").sort(sortTab);
      // unpaired labels: place before the first control at or below them
      const placed = kids.map(k => ({ k })), extra = [];
      unused.filter(l => clean(TST.val(l, "text"))).forEach(l => {
        const idx = placed.findIndex(p => TST.num(p.k, "top") + TST.num(p.k, "height") > TST.num(l, "top"));
        extra.push({ l, idx: idx < 0 ? placed.length : idx });
      });
      const emittedSearch = new Set();
      placed.forEach((p, i) => {
        extra.filter(e => e.idx === i).forEach(e => { const it = mkItem(ctx.sk, "header", { LabelText: clean(TST.val(e.l, "text")), IsVisible: true }); out.push(it); byName.set(nmOf(e.l), [it]); ctx.mapping.push({ screen: name, ctl: nmOf(e.l), type: "WisLabel", item: it, note: "Label with no question beside it, kept as a heading" }); });
        const c = p.k, t = tyOf(c);
        if (consumed.has(c)) {
          const btn = consumed.get(c);
          if (emittedSearch.has(btn)) return;
          emittedSearch.add(btn);
          const sp = TST.child(btn, "searchProperties"), get = tag => { const m = TST.child(sp, tag); return m && m.text ? TST.allControls(root).find(x => nmOf(x) === m.text) : null; };
          const pc = get("Postcode"), house = get("House");
          const subs = sp.children.filter(m => m.text && !["Postcode", "House"].includes(m.tag)).map(m => { const ctl = get(m.tag); if (!ctl) return null; const it = question(ctl, pairLabels(containerOfCtl(ctl)).map.get(ctl)); it.ResultSource = m.tag; return it; }).filter(Boolean);
          const it = mkItem(ctx.sk, "postcodesearch", { LabelText: "House Name/Number", PostcodeLabelText: "Postcode", IsVisible: true, HouseApiModelReferenceId: house ? refFor(house) : "", PostcodeApiModelReferenceId: pc ? refFor(pc) : "", Items: subs });
          if (pc && TST.isTrue(pc, "required")) { it.IsRequired = true; it.RequiredValidationMsg = REQ_MSG; }
          [pc, house].filter(Boolean).forEach(x => { byName.set(nmOf(x), [it]); ctx.mapping.push({ screen: name, ctl: nmOf(x), type: tyOf(x), item: it, note: "Part of the postcode search" }); });
          ctx.mapping.push({ screen: name, ctl: nmOf(btn), type: "WisButton", item: it, note: `${TST.val(btn, "searchType")} became a postcode search` });
          out.push(it); return;
        }
        if (t === "GroupBox") {
          const hdr = mkItem(ctx.sk, "header", { LabelText: clean(TST.val(c, "text")), IsVisible: true });
          ctx.mapping.push({ screen: name, ctl: nmOf(c), type: t, item: hdr, note: "Group box became a heading" });
          const inner = container(c);
          byName.set(nmOf(c), [hdr, ...flat(inner)]);
          out.push(hdr, ...inner); return;
        }
        if (t === "WisButton") {
          const bt = TST.val(c, "type");
          if (["3", "4", "5"].includes(bt)) ctx.mapping.push({ screen: name, ctl: nmOf(c), type: t, item: null, note: "Add/Edit/Remove buttons are built into the list" });
          else if (bt !== "6") ctx.mapping.push({ screen: name, ctl: nmOf(c), type: t, item: null, note: "Button has no journey equivalent" });
          else if (!consumed.size || ![...consumed.values()].includes(c)) ctx.mapping.push({ screen: name, ctl: nmOf(c), type: t, item: null, note: `${TST.val(c, "searchType") || "Search"} not converted` });
          return;
        }
        if (t === "WisListView") {
          const child = strip(TST.val(c, "boundScreen")), cols = new Map(TST.find(c, x => x.tag === "column").map(col => [TST.val(col, "bindControl"), clean(TST.val(col, "text"))]));
          const ref = `${refBase}.${entityOf(child || nmOf(c))}`;
          const caption = ctx.screens.get(child) ? clean(TST.val(ctx.screens.get(child).root, "caption")) : child;
          const lab = labelFor.get(c) ? clean(TST.val(labelFor.get(c), "text")) : clean(TST.val(c, "description")) || caption;
          let items = [];
          if (!child) note("warning", "List isn't bound to a child screen, so it has no questions.", nmOf(c));
          else if (!ctx.screens.get(child)) note("error", `Child screen ${child} isn't in this project, so the list is empty.`, nmOf(c));
          else if (ctx.stack.includes(child)) note("error", `${child} contains itself; stopped to avoid a loop.`, nmOf(c));
          else { ctx.stack.push(child); items = convertScreen(child, ref, ctx, cols) || []; ctx.stack.pop(); }
          const it = mkItem(ctx.sk, "bladearrayitem", { LabelText: lab, TargetReferenceId: ref, IsVisible: true, AddButtonText: `Add ${caption.toLowerCase()}`, EmptyArrayText: `No ${caption.toLowerCase()} entered`, Items: items });
          byName.set(nmOf(c), [it]);
          ctx.mapping.push({ screen: name, ctl: nmOf(c), type: t, item: it, note: child ? `Repeating list built from ${child}` : "" });
          out.push(it); return;
        }
        out.push(question(c, labelFor.get(c)));
      });
      extra.filter(e => e.idx === placed.length).forEach(e => { const it = mkItem(ctx.sk, "header", { LabelText: clean(TST.val(e.l, "text")), IsVisible: true }); out.push(it); });
      return out;
    }
    const containerOfCtl = c => c.parent.parent;
    const flat = items => items.flatMap(i => [i, ...flat(i.Items || [])]);
    const items = container(root);

    // rules -> dependencies
    const targets = new Map();
    TST.allControls(root).forEach(src => (TST.child(src, "enableControls")?.children || []).forEach(ec => {
      const sc = strip(TST.val(ec, "boundScreen")), tgt = TST.val(ec, "control");
      if (sc && sc !== name) { note("warning", `Rule switches ${tgt} on ${sc}; rules across screens need a journey-level dependency.`, nmOf(src)); return; }
      if (!targets.has(tgt)) targets.set(tgt, []);
      targets.get(tgt).push({ src, enable: TST.isTrue(ec, "enable") });
    }));
    const resolve = tgt => {
      if (byName.has(tgt)) return byName.get(tgt);
      const ctl = TST.allControls(root).find(x => nmOf(x) === tgt);
      if (ctl && tyOf(ctl) === "WisButton" && TST.val(ctl, "listView")) return byName.get(TST.val(ctl, "listView"));
      return null;
    };
    const merged = new Map(); // item -> {rules, names}
    for (const [tgt, rules] of targets) {
      const its = resolve(tgt);
      if (!its) {
        const ctl = TST.allControls(root).find(x => nmOf(x) === tgt);
        if (ctl && tyOf(ctl) === "WisButton") note("note", `Rule also switches button ${tgt}, which has no journey equivalent.`, nmOf(rules[0].src));
        else note("error", `Rule targets ${tgt}, which wasn't converted.`, nmOf(rules[0].src));
        continue;
      }
      its.forEach(it => { if (!merged.has(it)) merged.set(it, { rules: [], tgts: new Set() }); const m = merged.get(it); m.tgts.add(tgt); rules.forEach(r => { if (!m.rules.some(x => x.src === r.src && x.enable === r.enable)) m.rules.push(r); }); });
    }
    for (const [it, { rules, tgts }] of merged) {
      const its = [it], tgt = [...tgts][0];
      if (!its) {
        const ctl = TST.allControls(root).find(x => nmOf(x) === tgt);
        if (ctl && tyOf(ctl) === "WisButton") note("note", `Rule also switches button ${tgt}, which has no journey equivalent.`, nmOf(rules[0].src));
        else note("error", `Rule targets ${tgt}, which wasn't converted.`, nmOf(rules[0].src));
        continue;
      }
      const rr = rules.map(r => {
        const srcIt = byName.get(nmOf(r.src))?.[0], field = srcIt ? srcIt.TargetReferenceId : "";
        if (!field) note("warning", `Rule source ${nmOf(r.src)} has no reference, so the dependency can't be evaluated.`, nmOf(r.src));
        return { field, operator: "=", value: r.enable ? "true" : "false" };
      });
      const cond = rr.length > 1 ? "or" : "and";
      const dep = { action: "SHOW", query: { condition: cond, rules: rr }, expression: rr.map(r => `([${r.field}]='${r.value}')`).join(cond === "or" ? " or " : " and ") };
      its.forEach(it => { it.MulitpleDependency = copy(dep); it.Hidden = true; });
      ctx.mapping.filter(m => m.screen === name && m.item === it && !/Shown when/.test(m.note || "")).forEach(m => m.note = (m.note ? m.note + ". " : "") + `Shown when ${rules.map(r => `${nmOf(r.src)} is ${r.enable ? "Yes" : "No"}`).join(" or ")}`);
    }
    return items;
  }

  function topLevel(screens) {
    const children = new Set();
    for (const r of screens.values()) TST.allControls(r.root).filter(c => tyOf(c) === "WisListView").forEach(c => { const b = strip(TST.val(c, "boundScreen")); if (b) children.add(b); });
    return { top: [...screens.keys()].filter(n => !children.has(n)), children };
  }

  function buildFromProject(project, screens, sk, proj, excluded) {
    const notes = [], mapping = [], perScreen = [];
    const product = copy(sk.product); product.Name = project;
    const flow = copy(sk.flow);
    Object.assign(flow, { Id: 1, Name: project, Type: "0", ProductTypeId: 0, Current: true, Locked: false, Screens: [], ActionRules: [], HTMLFormats: {} });
    const ruleTargets = new Set(), ruleSources = new Set();
    for (const r of screens.values()) TST.find(r.root, x => x.tag === "enableControl").forEach(ec => { ruleTargets.add(TST.val(ec, "control")); ruleSources.add(TST.attr(ec.parent.parent, "name")); });
    const steps = proj.forms.filter(f => f.nav).sort((a, b) => a.order - b.order);
    const nestedIn = f => { const par = f.parent && proj.byFile.get(f.parent); return par && par.instance === "M" && par.nav ? par : null; };
    const mkScreen = (f, names) => {
      const rec = screens.get(f.file);
      if (!rec) { notes.push({ sev: "error", msg: `${f.file} is in the project but hasn't been opened, so this step is empty.`, ctl: null, screen: f.file }); }
      const ctx = { screens, sk, notes, mapping, stack: [f.file], ruleTargets, ruleSources };
      const items = rec ? convertScreen(f.file, proj.refPath(f), ctx, null) : [];
      names.push(f.file);
      const collect = n => { const r = screens.get(n); if (!r) return; TST.allControls(r.root).filter(c => tyOf(c) === "WisListView").forEach(c => { const k = strip(TST.val(c, "boundScreen")); if (k && !names.includes(k)) { names.push(k); collect(k); } }); };
      collect(f.file);
      const title = rec ? (clean(TST.val(rec.root, "text")) || clean(TST.val(rec.root, "caption"))) : f.description || f.name;
      return { items, title };
    };
    for (const f of steps) {
      if (nestedIn(f) || excluded.has(f.file)) continue;
      const names = [];
      const { items, title } = mkScreen(f, names);
      let scr;
      if (f.instance === "M") {
        scr = copy(sk.repeatScreen);
        const d = (f.description || f.name).toLowerCase();
        const subs = steps.filter(k => nestedIn(k) === f && !excluded.has(k.file)).map(k => {
          const s = copy(sk.screen), r = mkScreen(k, names);
          Object.assign(s, { SaveRiskData: true, Items: r.items, ScreenTitle: r.title || k.description, ScreenId: guid(project + "/" + k.file) });
          return s;
        });
        Object.assign(scr, { ScreenId: guid(project + "/" + f.file), SaveRiskData: true, Repeatable: true, RepeatableType: f.required ? "required" : "optional", Items: items, Screens: subs,
          RepeatableAddItemLabel: `Add another ${d}?`, RepeatableEmptyMessage: `There are no ${d} records added.`, RepeatableRequiredMessage: f.required ? `You must add at least one ${d}.` : "",
          RepeatableMaxItems: "20", ScreenTitle: title || f.description, TargetReference: proj.refPath(f) });
      } else {
        scr = copy(sk.screen);
        Object.assign(scr, { SaveRiskData: true, Items: items, ScreenTitle: title || f.description, ScreenId: guid(project + "/" + f.file) });
      }
      flow.Screens.push(scr);
      perScreen.push({ name: f.file, names, screen: scr, form: f });
    }
    // list views that disagree with the project
    for (const r of screens.values()) {
      const f = proj.byFile.get(r.name); if (!f) continue;
      TST.allControls(r.root).filter(c => tyOf(c) === "WisListView").forEach(c => {
        const k = strip(TST.val(c, "boundScreen")), kf = k && proj.byFile.get(k);
        if (kf && kf.parent !== r.name) notes.push({ sev: "warning", msg: `List shows ${k}, but the project says ${k} belongs to ${kf.parent || "nothing"}.`, ctl: nmOf(c), screen: r.name });
      });
    }
    product.Flows = [flow];
    return { product, notes, mapping, perScreen };
  }

  function build(project, screens, order, sk) {
    const notes = [], mapping = [], perScreen = [];
    const product = copy(sk.product);
    product.Name = project;
    const flow = copy(sk.flow);
    Object.assign(flow, { Id: 1, Name: project, Type: "0", ProductTypeId: 0, Current: true, Locked: false, Screens: [], ActionRules: [], HTMLFormats: {} });
    const ruleTargets = new Set(), ruleSources = new Set();
    for (const r of screens.values()) TST.find(r.root, x => x.tag === "enableControl").forEach(ec => { ruleTargets.add(TST.val(ec, "control")); ruleSources.add(TST.attr(ec.parent.parent, "name")); });
    for (const name of order) {
      const rec = screens.get(name); if (!rec) continue;
      const ctx = { screens, sk, notes, mapping, stack: [name], ruleTargets, ruleSources };
      const items = convertScreen(name, `root.${entityOf(name)}`, ctx, null);
      const scr = copy(sk.screen);
      Object.assign(scr, { SaveRiskData: true, Items: items, ScreenTitle: clean(TST.val(rec.root, "text")) || clean(TST.val(rec.root, "caption")) || name, ScreenId: guid(project + "/" + name) });
      flow.Screens.push(scr);
      perScreen.push({ name, screen: scr });
    }
    product.Flows = [flow];
    return { product, notes, mapping, perScreen };
  }
  const api = { build, buildFromProject, topLevel, entityOf, fieldOf, pairLabels, sortTab, clean, refHook: null };
  return api;
})();

/* ---- .tpj / .tsd project model ---- */
const Project = (() => {
  function parseTpj(text) {
    const r = TST.parse(text.replace(/^\uFEFF/, ""));
    if (!r || r.tag !== "project") throw new Error("Not a .tpj project file");
    const forms = TST.find(r, n => n.tag === "form").map(f => ({
      name: TST.attr(f, "name"), instance: TST.attr(f, "instance") || "S", deleted: TST.attr(f, "deleted") === "True",
      file: TST.val(f, "filename") || "", description: TST.val(f, "description") || "", parent: TST.val(f, "parentForm") || "",
      order: +(TST.val(f, "screenOrder") || 0), nav: (TST.val(f, "navigationVisibility") || "") === "Included",
      required: TST.isTrue(f, "required"), risk: TST.isTrue(f, "risk"), readSP: TST.val(f, "readSP") || "",
    })).filter(f => !f.deleted);
    return { name: TST.attr(r, "name"), id: TST.attr(r, "iD"), description: TST.val(r, "description") || "", version: TST.val(r, "versionNumber") || "", forms };
  }
  function parseTsd(text) {
    const r = TST.parse(text.replace(/^\uFEFF/, "")), out = new Map();
    TST.find(r, n => n.tag === "form" && n.parent && n.parent.tag === "formDefinition").forEach(f => {
      out.set(TST.attr(f, "name"), TST.find(f, n => n.tag === "field").map(x => ({ name: TST.attr(x, "name"), type: TST.attr(x, "type"), created: TST.val(x, "created"), deleted: TST.val(x, "deleted"), ordinal: +(TST.val(x, "ordinal") || 0) })));
    });
    return out;
  }
  function model(files) {
    if (!files || !files.tpj) return null;
    try {
      const p = parseTpj(files.tpj);
      p.byFile = new Map(p.forms.map(f => [f.file, f]));
      p.byName = new Map(p.forms.map(f => [f.name, f]));
      p.tsd = files.tsd ? parseTsd(files.tsd) : new Map();
      p.kids = file => p.forms.filter(f => f.parent === file);
      p.refPath = f => { const chain = []; let c = f, guard = 0; while (c && guard++ < 20) { chain.unshift(Journey.entityOf(c.name)); c = c.parent ? p.byFile.get(c.parent) : null; } return "root." + chain.join("."); };
      return p;
    } catch (e) { return { error: e.message }; }
  }
  return { model, parseTpj, parseTsd };
})();
