/* Screen Builder engine: domain model: import, version changes, generation
 *
 * Lifted verbatim from Joe Gardner's screen-designer-v2.8.2.html (in this folder), script lines 1893-2247.
 * Brand-free file-format logic: keep it byte-for-byte in step with the original so the
 * .tpj/.tsd/.trv/.tst and journey JSON it writes stay identical. Do not restyle or "tidy" it.
 * test/screen-builder.js checks the outputs against the original tool.
 */
/* =================== v2 domain model: import, edit, generate =================== */
const Domain = (() => {
  const TYPES = {
    text: { ctl: "WisTextBox", pfx: "txt", label: "Text" }, number: { ctl: "WisTextBox", pfx: "txt", label: "Number" },
    money: { ctl: "tgsCurrencyField", pfx: "cfd", label: "Money" }, date: { ctl: "WisMaskedBox", pfx: "msk", label: "Date" },
    yesno: { ctl: "tgsYesNo", pfx: "opt", label: "Yes/No" }, tick: { ctl: "WisCheckBox", pfx: "chk", label: "Tick box" },
    choice: { ctl: "WisComboBox", pfx: "cbo", label: "Choice (list table)" }, info: { ctl: "WisLabel", pfx: "lbl", label: "Information text" },
  };
  const typeOfCtl = c => {
    const t = TST.attr(c, "type");
    if (t === "WisTextBox") return TST.isTrue(c, "numeric") ? "number" : "text";
    return { tgsCurrencyField: "money", WisMaskedBox: "date", tgsYesNo: "yesno", WisCheckBox: "tick", WisComboBox: "choice" }[t] || null;
  };
  const nm = n => TST.attr(n, "name");
  const clean = s => Journey.clean(s);
  const strip = s => (s || "").split("\\").pop();
  let seq = 1; const uid = p => p + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);
  const pascal = s => (s || "").replace(/[^A-Za-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean).slice(0, 5).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join("");
  const camel = s => { const p = pascal(s); return p ? p[0].toLowerCase() + p.slice(1) : ""; };

  /* ---------- import from .tpj + .tsd + .tst ---------- */
  function importProject(files, screens) {
    const pm = Project.model(files);
    if (!pm || pm.error) throw new Error(pm ? pm.error : "No .tpj project file");
    const D = { v: 2, project: { name: pm.name, id: pm.id, description: pm.description, baseVersion: +pm.version || 1, tpj: files.tpj, tsd: files.tsd || "", trv: files.trv || "" }, objects: [] };
    for (const f of pm.forms) {
      const rec = screens.get(f.file);
      const tsd = pm.tsd.get(f.name) || [];
      const tsdBy = new Map(tsd.map(x => [x.name, x]));
      const o = { id: uid("o"), name: f.name, file: f.file, title: f.description, formDesc: f.description, instance: f.instance, parent: f.parent, order: f.order, nav: f.nav, required: f.required, risk: f.risk,
        isNew: false, deleted: false, source: rec ? TST.serialise(rec.root) : null, sections: [], props: [], searches: [], lists: [], missing: !rec };
      if (rec) {
        o.title = clean(TST.val(rec.root, "text")) || o.title; o.caption = TST.val(rec.root, "caption") || "";
        const root = rec.root, byName = new Map(TST.allControls(root).map(c => [nm(c), c]));
        const secOf = new Map(); // control name -> section id (for rule targets)
        const general = () => { let s = o.sections.find(x => x.general); if (!s) { s = { id: uid("s"), title: "Other details", group: null, showWhen: [], general: true }; o.sections.push(s); } return s; };
        const walk = (cont, sec) => {
          const { map: labelFor, unused } = Journey.pairLabels(cont);
          const kids = TST.controlsOf(cont).slice().sort(Journey.sortTab);
          for (const c of kids) {
            const t = TST.attr(c, "type");
            if (t === "GroupBox") { const s = { id: uid("s"), title: clean(TST.val(c, "text")) || nm(c), group: nm(c), showWhen: [] }; o.sections.push(s); secOf.set(nm(c), s); walk(c, s); continue; }
            const target = sec || general();
            const pt = typeOfCtl(c);
            if (pt) {
              const lab = labelFor.get(c), tx = tsdBy.get(nm(c));
              const p = { id: uid("p"), name: nm(c), type: pt, section: target.id, label: clean(lab ? TST.val(lab, "text") : (pt === "tick" ? TST.val(c, "text") : "")) || clean(TST.val(c, "description")) || nm(c),
                labelName: lab ? nm(lab) : null, help: TST.val(c, "helpText") || "", column: TST.val(c, "columnName") || "", ref: "", list: TST.val(c, "listTable") || "",
                required: TST.isTrue(c, "required"), maxLength: TST.num(c, "maxLength", 0) || 0, def: TST.val(c, "defaultValue") || "", multi: TST.isTrue(c, "multiLine"),
                showWhen: [], created: tx ? tx.created : null, deletedIn: null, ctlType: t, grid: null };
              if (lab) secOf.set(nm(lab), p);
              o.props.push(p); secOf.set(nm(c), p); continue;
            }
            if (t === "WisListView") {
              const cols = TST.find(c, x => x.tag === "column").map(col => ({ heading: TST.val(col, "text") || "", width: TST.num(col, "Width", 80), prop: TST.val(col, "bindControl") || "" }));
              const l = { id: uid("l"), name: nm(c), child: strip(TST.val(c, "boundScreen")), section: target.id, label: clean(TST.val(c, "description")) || "", cols, showWhen: [] };
              o.lists.push(l); secOf.set(nm(c), l); continue;
            }
            if (t === "WisButton") {
              const bt = TST.val(c, "type");
              if (bt === "6") { const sp = TST.child(c, "searchProperties"); const q = { id: uid("q"), name: nm(c), searchType: TST.val(c, "searchType") || "", section: target.id, map: sp ? Object.fromEntries(sp.children.map(m => [m.tag, m.text || ""])) : {}, showWhen: [] }; o.searches.push(q); secOf.set(nm(c), q); }
              else if (TST.val(c, "listView")) { const l = o.lists.find(x => x.name === TST.val(c, "listView")); secOf.set(nm(c), l || null); }
              continue;
            }
          }
          unused.filter(l => clean(TST.val(l, "text"))).forEach(l => {
            const p = { id: uid("p"), name: nm(l), type: "info", section: (sec || general()).id, label: clean(TST.val(l, "text")), labelName: null, help: "", column: "", ref: "", list: "", required: false, maxLength: 0, def: "", multi: false, showWhen: [], created: "info", deletedIn: null, ctlType: "WisLabel", top: TST.num(l, "top") };
            const before = o.props.findIndex(x => x.section === p.section && x.type !== "info" && (byName.get(x.name) ? TST.num(byName.get(x.name), "top") >= p.top : false));
            if (before >= 0) o.props.splice(before, 0, p); else o.props.push(p);
            secOf.set(nm(l), p);
          });
        };
        walk(root, null);
        // list buttons resolve after lists exist
        TST.allControls(root).filter(c => TST.attr(c, "type") === "WisButton" && TST.val(c, "listView")).forEach(c => { const l = o.lists.find(x => x.name === TST.val(c, "listView")); if (l) secOf.set(nm(c), l); });
        // rules
        TST.allControls(root).forEach(src => (TST.child(src, "enableControls")?.children || []).forEach(ec => {
          if (strip(TST.val(ec, "boundScreen")) !== f.file) return;
          const tname = TST.val(ec, "control"), tgt = secOf.get(tname); if (!tgt) return;
          if (tgt.labelName === tname) tgt.labelRules = true;
          const cond = { prop: nm(src), value: TST.isTrue(ec, "enable") ? "Yes" : "No" };
          if (!tgt.showWhen.some(x => x.prop === cond.prop && x.value === cond.value)) tgt.showWhen.push(cond);
        }));
        // FormLoad hidden fields
        TST.find(root, x => x.tag === "formLoadCode" && x.text).forEach(c => { for (const m of c.text.matchAll(/GetControl\("(\w+)"[^)]*\)\.Visible\s*=\s*False/gi)) { const p = o.props.find(x => x.name === m[1]); if (p) p.hidden = true; } });
        // grid columns from parent list views are attached to the child's props later
        o.legacyCode = TST.find(root, x => /Code$/.test(x.tag) && !["SecurityCode", "Postcode"].includes(x.tag) && !x.children.length && x.text && x.text.trim()).length;
      }
      // deleted fields from the schema keep their history
      tsd.filter(x => x.deleted !== "0" && x.type !== "tgsUserInstance" && !o.props.some(p => p.name === x.name)).forEach(x => {
        const pt = { WisTextBox: "text", tgsYesNo: "yesno", WisComboBox: "choice", WisCheckBox: "tick", tgsCurrencyField: "money", WisMaskedBox: "date" }[x.type];
        if (pt) o.props.push({ id: uid("p"), name: x.name, type: pt, section: o.sections[0] ? o.sections[0].id : null, label: x.name, labelName: null, help: "", column: "", ref: "", list: "", required: false, maxLength: 0, def: "", multi: false, showWhen: [], created: x.created, deletedIn: x.deleted, ctlType: x.type, wasDeleted: true });
      });
      o.tsdExtra = tsd.filter(x => x.type === "WisButton").map(x => x.name);
      D.objects.push(o);
    }
    // grid columns: child props shown in the parent's list
    for (const o of D.objects) for (const l of o.lists) {
      const ch = D.objects.find(x => x.file === l.child); if (!ch) continue;
      l.cols.forEach(col => { const p = ch.props.find(x => x.name === col.prop); if (p) p.grid = { heading: col.heading, width: col.width }; });
    }
    return D;
  }

  /* ---------- version & schema ---------- */
  function changes(D) {
    const out = { newProps: [], deletedProps: [], newObjects: [], deletedObjects: [] };
    for (const o of D.objects) {
      if (o.isNew && !o.deleted) out.newObjects.push(o);
      if (o.deleted && !o.isNew && !o.wasDeleted) out.deletedObjects.push(o);
      if (o.deleted) continue;
      for (const p of o.props) {
        if (p.type === "info") continue;
        if (!p.created && !p.deletedIn) out.newProps.push([o, p]);
        if (p.deletedIn === "next") out.deletedProps.push([o, p]);
      }
    }
    out.any = out.newProps.length + out.deletedProps.length + out.newObjects.length + out.deletedObjects.length > 0;
    out.version = D.project.baseVersion + (out.any ? 1 : 0);
    return out;
  }

  /* ---------- generation ---------- */
  const LAYOUT = { W: 760, gx: 8, lblX: 10, lblW: 300, ctlX: 318, rowGap: 6, top: 20 };
  const CTL_W = { text: 260, number: 120, money: 130, date: 90, yesno: 93, tick: 0, choice: 260 };
  const CTL_H = { text: 21, number: 21, money: 21, date: 21, yesno: 27, tick: 20, choice: 21 };
  const lblHeight = (s, w) => { const per = Math.max(10, Math.floor(w / 6.2)); const lines = Math.max(1, Math.ceil((s || "").length / per)); return Math.max(17, lines * 13 + 4); };
  function setIf(n, tag, v) { if (TST.child(n, tag)) TST.setVal(n, tag, v); }
  function color(n) { return n; }
  function tpl(type) { return TST.parse(SEED.templates[type]); }
  function ruleNodes(proj, file, conds, all) { return conds; }
  function generateTst(D, o, version) {
    const proj = D.project.name;
    const src = o.source ? TST.parse(o.source) : null;
    const root = src ? TST.clone(src) : TST.parse(SEED.screenTemplate);
    TST.setAttr(root, "name", o.file);
    if (!src || o.titleEdited) { setIf(root, "text", o.title); setIf(root, "caption", o.title); setIf(root, "description", o.title); }
    const srcCtl = new Map(src ? TST.allControls(src).map(c => [nm(c), c]) : []);
    const ctls = TST.child(root, "controls"); ctls.children = [];
    const styleLabel = (src && TST.allControls(src).find(c => TST.attr(c, "type") === "WisLabel" && TST.child(c, "font"))) || TST.allControls(TST.parse(SEED.samples[Object.keys(SEED.samples)[0]])).find(c => TST.attr(c, "type") === "WisLabel");
    const restyle = n => { if (!styleLabel || srcCtl.has(nm(n))) return; const f = TST.child(styleLabel, "font"), mine = TST.child(n, "font"); if (f && mine) { const c = TST.clone(f, n); n.children[n.children.indexOf(mine)] = c; } };
    const cloneOr = (name, type) => { const s = srcCtl.get(name); if (s && TST.attr(s, "type") === type) { const c = TST.clone(s); const k = TST.child(c, "controls"); if (k) k.children = []; return c; } return tpl(type); };
    const live = o.props.filter(p => !p.deletedIn);
    const rules = new Map(); // source name -> [{target, enable}]
    const addRule = (src, target, value) => { if (!rules.has(src)) rules.set(src, []); rules.get(src).push({ target, enable: value === "Yes" ? "True" : "False" }); };
    let tab = 0, y = 8;
    const W = LAYOUT.W, gw = W - LAYOUT.gx * 2;
    const order = o.sections.filter(s => live.some(p => p.section === s.id) || o.lists.some(l => l.section === s.id) || o.searches.some(q => q.section === s.id));
    for (const s of order) {
      const g = cloneOr(s.group || ("grp" + pascal(s.title)), "GroupBox");
      const gname = s.group || ("grp" + pascal(s.title) || "grpSection");
      TST.setAttr(g, "name", gname); setIf(g, "text", s.title);
      s.showWhen.forEach(c => addRule(c.prop, gname, c.value));
      const kids = []; let gy = LAYOUT.top;
      const place = (node, l, t, w, hh) => { TST.setVal(node, "left", String(l)); TST.setVal(node, "top", String(t)); TST.setVal(node, "width", String(w)); TST.setVal(node, "height", String(hh)); if (TST.child(node, "tabIndex")) TST.setVal(node, "tabIndex", String(tab++)); kids.push(node); };
      const sp = live.filter(p => p.section === s.id);
      const searchFor = name => o.searches.find(q => q.section === s.id && (q.map.Postcode === name || q.map.Membership === name));
      for (const p of sp) {
        if (p.type === "info") { const l = cloneOr(p.name, "WisLabel"); TST.setAttr(l, "name", p.name); setIf(l, "text", p.label); const hh = lblHeight(p.label, gw - 20); place(l, LAYOUT.lblX, gy, gw - 20, hh); p.showWhen.forEach(c => addRule(c.prop, p.name, c.value)); gy += hh + LAYOUT.rowGap; continue; }
        const ct = TYPES[p.type].ctl;
        const c = cloneOr(p.name, ct); TST.setAttr(c, "name", p.name); TST.setAttr(c, "type", ct);
        setIf(c, "description", p.label); setIf(c, "columnName", p.column); setIf(c, "listTable", p.type === "choice" ? p.list : (TST.val(c, "listTable") || ""));
        setIf(c, "required", p.required ? "True" : "False"); if (p.maxLength) setIf(c, "maxLength", String(p.maxLength));
        setIf(c, "defaultValue", p.def); setIf(c, "helpText", p.help); setIf(c, "showHelpText", p.help ? "True" : "False");
        if (ct === "WisTextBox") { setIf(c, "numeric", p.type === "number" ? "True" : "False"); setIf(c, "multiLine", p.multi ? "True" : "False"); }
        if (p.type === "tick") setIf(c, "text", p.label);
        const ec = TST.child(c, "enableControls"); if (ec) ec.children = [];
        p.showWhen.forEach(cnd => addRule(cnd.prop, p.name, cnd.value));
        if (p.labelName && p.labelRules) p.showWhen.forEach(cnd => addRule(cnd.prop, p.labelName, cnd.value));
        let ch = p.type === "text" && p.multi ? 60 : CTL_H[p.type];
        if (p.type === "tick") { place(c, LAYOUT.ctlX, gy, Math.min(gw - LAYOUT.ctlX - 10, 400), 20); gy += 20 + LAYOUT.rowGap; continue; }
        const lname = p.labelName || ("lbl" + p.name.replace(/^(txt|cfd|msk|opt|chk|cbo)/, ""));
        p.labelName = lname;
        const lab = cloneOr(lname, "WisLabel"); TST.setAttr(lab, "name", lname); setIf(lab, "text", p.label); restyle(lab);
        const lh = lblHeight(p.label, LAYOUT.lblW);
        const rowH = Math.max(lh, ch);
        place(lab, LAYOUT.lblX, gy, LAYOUT.lblW, lh);
        const q = searchFor(p.name);
        let cw = p.type === "text" && p.multi ? gw - LAYOUT.ctlX - 12 : CTL_W[p.type];
        if (q) cw = Math.min(cw, 180);
        place(c, LAYOUT.ctlX, gy, cw, ch);
        if (q) { const b = cloneOr(q.name, "WisButton"); TST.setAttr(b, "name", q.name); setIf(b, "type", "6"); place(b, LAYOUT.ctlX + cw + 4, gy - 1, 24, 23); (q.showWhen || []).forEach(cnd => addRule(cnd.prop, q.name, cnd.value)); }
        gy += rowH + LAYOUT.rowGap;
      }
      // searches not attached to a field
      o.searches.filter(q => q.section === s.id && !sp.some(p => p.name === q.map.Postcode || p.name === q.map.Membership)).forEach(q => { const b = cloneOr(q.name, "WisButton"); TST.setAttr(b, "name", q.name); place(b, LAYOUT.ctlX, gy, 24, 23); gy += 23 + LAYOUT.rowGap; });
      // lists
      for (const l of o.lists.filter(x => x.section === s.id)) {
        const child = D.objects.find(x => x.file === l.child && !x.deleted);
        const lv = cloneOr(l.name, "WisListView"); TST.setAttr(lv, "name", l.name);
        setIf(lv, "boundScreen", `${proj}\\${l.child}`); setIf(lv, "description", l.label || (child ? child.title : ""));
        const colsEl = TST.child(lv, "columns");
        if (colsEl && child) {
          const gp = child.props.filter(p => p.grid && !p.deletedIn);
          colsEl.children = gp.map(p => { const col = TST.mk("column", null, colsEl); col.children = [TST.mk("text", p.grid.heading || p.label, col), TST.mk("Width", String(p.grid.width || 100), col), TST.mk("bindControl", p.name, col)]; return col; });
        }
        l.showWhen.forEach(cnd => addRule(cnd.prop, l.name, cnd.value));
        place(lv, LAYOUT.lblX, gy, gw - 20, 90); gy += 90 + 6;
        const bnames = l.buttons || (l.buttons = { add: srcBtn(src, l.name, "3") || ("cmd" + pascal(child ? child.name : l.name) + "Add"), edit: srcBtn(src, l.name, "4") || ("cmd" + pascal(child ? child.name : l.name) + "Edit"), remove: srcBtn(src, l.name, "5") || ("cmd" + pascal(child ? child.name : l.name) + "Remove") });
        [["add", "3", "  &Add"], ["edit", "4", "  &Edit"], ["remove", "5", "    &Remove"]].forEach(([k, bt, txt], i) => {
          const b = cloneOr(bnames[k], "WisButton"); TST.setAttr(b, "name", bnames[k]); setIf(b, "type", bt); setIf(b, "listView", l.name); if (!srcCtl.has(bnames[k])) setIf(b, "text", txt);
          const sp2 = TST.child(b, "searchProperties"); if (sp2 && !srcCtl.has(bnames[k])) sp2.children = [];
          l.showWhen.forEach(cnd => addRule(cnd.prop, bnames[k], cnd.value));
          place(b, gw - 10 - (3 - i) * 98, gy, 92, 27);
        });
        gy += 27 + LAYOUT.rowGap;
      }
      const gh = gy + 6;
      TST.setVal(g, "left", String(LAYOUT.gx)); TST.setVal(g, "top", String(y)); TST.setVal(g, "width", String(gw)); TST.setVal(g, "height", String(gh));
      if (TST.child(g, "tabIndex")) TST.setVal(g, "tabIndex", String(tab++));
      const gc = TST.child(g, "controls") || (g.children.push(TST.mk("controls", null, g)), TST.child(g, "controls"));
      gc.children = kids; kids.forEach(k => k.parent = gc);
      ctls.children.push(g); g.parent = ctls;
      y += gh + 8;
    }
    // write rules onto sources
    const all = TST.allControls(root), byName = new Map(all.map(c => [nm(c), c]));
    for (const [srcName, list] of rules) {
      const sc = byName.get(srcName); if (!sc) continue;
      let ec = TST.child(sc, "enableControls"); if (!ec) { ec = TST.mk("enableControls", null, sc); sc.children.unshift(ec); }
      list.forEach(r => { if (!byName.has(r.target)) return; const e = TST.mk("enableControl", null, ec); e.children = [TST.mk("boundScreen", `${proj}\\${o.file}`, e), TST.mk("control", r.target, e), TST.mk("enable", r.enable, e)]; ec.children.push(e); });
    }
    TST.setVal(root, "width", String(W)); TST.setVal(root, "height", String(Math.max(120, y + 4)));
    return root;
  }
  function srcBtn(src, lv, bt) { if (!src) return null; const b = TST.allControls(src).find(c => TST.attr(c, "type") === "WisButton" && TST.val(c, "listView") === lv && TST.val(c, "type") === bt); return b ? nm(b) : null; }

  function generateTpj(D, ver) {
    const r = TST.parse(D.project.tpj.replace(/^\uFEFF/, ""));
    TST.setVal(r, "versionNumber", String(ver));
    const forms = TST.child(r, "forms"), existing = new Map(forms.children.map(f => [TST.attr(f, "name"), f])), proto = forms.children[0] || TST.parse(SEED.tpjForm);
    const out = [];
    for (const o of D.objects) {
      let f = existing.get(o.name);
      if (!f) { if (o.deleted) continue; f = TST.clone(proto, forms); }
      f.parent = forms;
      TST.setAttr(f, "name", o.name); TST.setAttr(f, "instance", o.instance); TST.setAttr(f, "deleted", o.deleted ? "True" : "False");
      const sv = (k, v) => TST.setVal(f, k, v);
      sv("filename", o.file); sv("description", o.formDesc || o.title); sv("parentForm", o.parent || "");
      if (o.isNew) { sv("readSP", `USER_READ_${D.project.name}_${o.name.toUpperCase()}`); sv("saveTransform", `${o.name}.xsl`); sv("linkedScreen", ""); sv("linkedObject", ""); sv("linkedInstance", ""); sv("postQuoteNavigation", "False"); sv("excessLink", "False"); sv("endorsementLink", "False"); sv("showOnWebsite", "True"); }
      sv("required", o.required ? "True" : "False"); sv("navigationVisibility", o.nav ? "Included" : "Not Included");
      sv("screenOrder", String(o.nav ? o.order : 0)); sv("risk", o.risk ? "True" : "False");
      out.push(f);
    }
    forms.children = out;
    userSummary(D, r);
    return TST.serialise(r);
  }
  // The old build summarises the risk object through <userSummary>: a list view bound to the risk screen.
  function userSummary(D, r) {
    let us = TST.child(r, "userSummary"); if (!us) { us = TST.mk("userSummary", null, r); r.children.push(us); }
    let ctls = TST.child(us, "controls"); if (!ctls) { ctls = TST.mk("controls", null, us); us.children.push(ctls); }
    const live = D.objects.filter(o => !o.deleted);
    const risk = live.find(o => o.risk && o.instance === "M") || live.find(o => o.risk);
    const files = new Set(live.map(o => o.file));
    const cols = o => { const ps = o.props.filter(p => !p.deletedIn && p.type !== "info"); return (ps.some(p => p.grid) ? ps.filter(p => p.grid) : ps).slice(0, 3).map(p => ({ text: (p.grid && p.grid.heading) || p.label.slice(0, 20), w: (p.grid && p.grid.width) || 90, b: p.name })); };
    const setCols = (c, o) => { const ce = TST.child(c, "columns") || (c.children.unshift(TST.mk("columns", null, c)), TST.child(c, "columns")); ce.children = cols(o).map(x => { const col = TST.mk("column", null, ce); col.children = [TST.mk("text", x.text, col), TST.mk("Width", String(x.w), col), TST.mk("bindControl", x.b, col)]; return col; }); };
    const existing = ctls.children.filter(c => c.tag === "control");
    existing.forEach(c => {
      const bs = TST.val(c, "boundScreen") || "", file = bs.split("\\").pop();
      if (files.has(file)) { TST.setVal(c, "boundScreen", `${D.project.name}\\${file}`); return; }
      if (risk) { TST.setVal(c, "boundScreen", `${D.project.name}\\${risk.file}`); TST.setVal(c, "description", `Summary of ${risk.title.toLowerCase()}`); setCols(c, risk); }
      else ctls.children.splice(ctls.children.indexOf(c), 1);
    });
    if (!ctls.children.length && risk) {
      const c = TST.parse(SEED.userSummaryCtl); c.parent = ctls;
      TST.setAttr(c, "name", "lvw" + pascal(risk.title || risk.name)); TST.setVal(c, "boundScreen", `${D.project.name}\\${risk.file}`); TST.setVal(c, "description", `Summary of ${(risk.title || risk.name).toLowerCase()}`); setCols(c, risk);
      ctls.children.push(c);
    }
    if (!ctls.children.length) { us.children = []; }
  }
  function generateTsd(D, ver) {
    const r = D.project.tsd ? TST.parse(D.project.tsd.replace(/^\uFEFF/, "")) : TST.mk("formDefinition", null, null);
    const forms = new Map(r.children.filter(n => n.tag === "form").map(f => [TST.attr(f, "name"), f]));
    for (const o of D.objects) {
      let f = forms.get(o.name);
      if (!f) {
        if (o.deleted) continue;
        f = TST.mk("form", null, r); f.attrs = [["name", o.name]];
        f.children = [TST.mk("created", String(ver), f), TST.mk("deleted", "0", f), TST.mk("fields", null, f)];
        r.children.push(f); forms.set(o.name, f);
      }
      if (o.deleted && TST.val(f, "deleted") === "0") TST.setVal(f, "deleted", String(ver));
      const fields = TST.child(f, "fields") || (f.children.push(TST.mk("fields", null, f)), TST.child(f, "fields"));
      const byName = new Map(fields.children.map(x => [TST.attr(x, "name"), x]));
      let maxOrd = fields.children.reduce((m, x) => Math.max(m, TST.num(x, "ordinal")), 0);
      const add = (name, type) => { const x = TST.mk("field", null, fields); x.attrs = [["name", name], ["type", type]]; x.children = [TST.mk("created", String(ver), x), TST.mk("deleted", "0", x), TST.mk("ordinal", String(++maxOrd), x)]; fields.children.push(x); byName.set(name, x); };
      for (const p of o.props) {
        if (p.type === "info") continue;
        const x = byName.get(p.name);
        if (p.deletedIn === "next") { if (x && TST.val(x, "deleted") === "0") TST.setVal(x, "deleted", String(ver)); continue; }
        if (p.deletedIn) continue;
        if (!x) add(p.name, TYPES[p.type].ctl);
      }
      o.searches.forEach(q => { if (!byName.has(q.name) && (o.tsdExtra || []).includes(q.name) === false && o.isNew) add(q.name, "WisButton"); });
      if (!byName.has("tgsUserInstance") && !o.deleted) add("tgsUserInstance", "tgsUserInstance");
    }
    return TST.serialise(r, { indent: "  ", bom: true });
  }
  function generateTrv(D) {
    if (!D.project.trv) return "";
    const r = TST.parse(D.project.trv.replace(/^\uFEFF/, ""));
    const have = new Set(r.children.map(n => TST.attr(n, "name")));
    let i = 0;
    D.objects.filter(o => !o.deleted && !have.has(o.file) && (o.isNew)).forEach(o => {
      const f = TST.mk("form", null, r); f.attrs = [["name", o.file]];
      f.children = [TST.mk("top", String(520 + Math.floor(i / 2) * 120), f), TST.mk("left", String(20 + (i % 2) * 170), f)]; r.children.push(f); i++;
    });
    return TST.serialise(r, { indent: "  ", bom: true });
  }
  function generate(D) {
    const ch = changes(D), ver = ch.version, screens = new Map();
    for (const o of D.objects) { if (o.deleted) continue; if (o.missing && !o.source && !o.isNew) continue; const root = generateTst(D, o, ver); screens.set(o.file, { root, text: TST.serialise(root) }); }
    return { version: ver, changes: ch, screens, tpj: generateTpj(D, ver), tsd: generateTsd(D, ver), trv: generateTrv(D) };
  }
  function newObject(D, name, opts) {
    const o = Object.assign({ id: uid("o"), name, file: `frm${name}.tst`, title: name.replace(/([a-z])([A-Z])/g, "$1 $2"), instance: "S", parent: "", order: 0, nav: true, required: false, risk: false, isNew: true, deleted: false, source: null, sections: [], props: [], searches: [], lists: [], legacyCode: 0 }, opts || {});
    o.sections.push({ id: uid("s"), title: o.title, group: null, showWhen: [] });
    return o;
  }
  function newProp(o, type, label, sectionId) {
    const base = pascal(label) || "Field", pfx = TYPES[type].pfx;
    let name = pfx + base, i = 2; while (o.props.some(p => p.name === name)) name = pfx + base + i++;
    return { id: uid("p"), name, type, section: sectionId, label, labelName: null, help: "", column: type === "info" ? "" : base.toUpperCase().slice(0, 30), ref: type === "info" ? "" : camel(label), list: "", required: false, maxLength: type === "text" ? 50 : 0, def: "", multi: false, showWhen: [], created: null, deletedIn: null, ctlType: TYPES[type].ctl, grid: null, autoName: true };
  }
  function renameFromLabel(o, p) {
    if (p.created || p.autoName === false) return;
    const base = pascal(p.label) || "Field", pfx = TYPES[p.type].pfx, old = p.name;
    let name = pfx + base, i = 2; while (o.props.some(x => x !== p && x.name === name)) name = pfx + base + i++;
    p.name = name; p.labelName = null;
    if (p.type !== "info") { let col = base.toUpperCase().slice(0, 30), j = 2; while (o.props.some(x => x !== p && x.column === col)) col = (base.toUpperCase().slice(0, 28) + j++); p.column = col; p.ref = camel(p.label); }
    o.props.forEach(x => x.showWhen.forEach(c => { if (c.prop === old) c.prop = name; }));
    o.sections.forEach(s => s.showWhen.forEach(c => { if (c.prop === old) c.prop = name; }));
    o.lists.forEach(l => l.showWhen.forEach(c => { if (c.prop === old) c.prop = name; }));
  }
  // Effective database column per question. Two questions can carry the same column on the screen
  // (e.g. Title and JP Title both TITLE_ID, both using LIST_TITLE); the build keeps the one whose
  // control name matches and names the others from their control name (cboJPTitle -> JPTITLE_ID).
  function dbColumns(o) {
    const out = new Map(), groups = new Map();
    o.props.filter(p => p.type !== "info" && p.column && !(p.deletedIn && p.deletedIn !== "next")).forEach(p => {
      const k = p.column.toUpperCase(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p);
    });
    const taken = new Set(groups.keys());
    for (const [col, ps] of groups) {
      if (ps.length === 1) { out.set(ps[0].id, col); continue; }
      const derive = p => p.name.replace(/^(cbo|txt|opt|chk|msk|cfd)/i, "").toUpperCase() + (p.type === "choice" && !/_ID$/.test(p.name.toUpperCase()) ? "_ID" : "");
      const keeper = ps.find(p => derive(p) === col) || ps[0];
      out.set(keeper.id, col);
      ps.filter(p => p !== keeper).forEach(p => { let c = derive(p), i = 2; while (taken.has(c)) c = derive(p).replace(/(_ID)?$/, `${i++}$1`); taken.add(c); out.set(p.id, c); });
    }
    return out;
  }
  return { TYPES, importProject, generate, changes, newObject, newProp, renameFromLabel, dbColumns, uid, pascal, camel };
})();
