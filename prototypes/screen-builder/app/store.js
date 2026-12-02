/* Screen Builder: application model.

   State, persistence and the domain rules the screens share. The functions
   from "Lifted" onwards are taken from screen-designer-v2.8.2.html with only
   their render calls changed, so checks, rules and generated JSON behave as
   Joe's tool does. Depends on engine/*.js and data/seed.js.
*/
const S = {
  D: null, gen: null, screens: new Map(), proj: null, project: "",
  lists: new Map(), db: "CAS_HX01_QA", jexcluded: new Set(), unsaved: false,
  view: "domain", dsel: { obj: null, prop: null }, dview: "questions", dtab: "props", showRemoved: false,
  lcur: null, lfilter: "", jstep: -1, ja: {}, jerr: {}, jblade: null, jc: null, jcerr: {}, jtab: "map", jb: null,
  gitRepo: "", lastSession: null, lastBuild: null, ratingsRequired: false, cloneNext: false,
};
const STORE = "screenBuilder.v1";

const objById = id => S.D.objects.find(o => o.id === id);
const curObj = () => (S.D && (objById(S.dsel.obj) || S.D.objects.find(o => !o.deleted))) || null;
const curProp = () => { const o = curObj(); return o && o.props.find(p => p.id === S.dsel.prop); };
const objByFile = f => S.D.objects.find(o => o.file === f);
const nm = n => TST.attr(n, "name");
const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + "s")}`;

/* Generated files are rebuilt after every change: the journey, list usage and
   checks all read them, as they do in the original tool. */
function regen() {
  S.gen = Domain.generate(S.D);
  S.screens = new Map([...S.gen.screens].map(([n, s]) => [n, { name: n, root: s.root, original: s.text }]));
  S.proj = Project.model({ tpj: S.gen.tpj, tsd: S.gen.tsd, trv: S.gen.trv });
  S.project = S.D.project.name;
  rebuildJourney();
}
Journey.refHook = (screen, ctl) => {
  if (!S.D) return null; const o = objByFile(screen); const p = o && o.props.find(x => x.name === ctl); if (!p) return null;
  if (p.ref) return p.ref;
  const c = Domain.dbColumns(o).get(p.id); return c && p.column && c !== p.column.toUpperCase() ? Journey.fieldOf(c) : null;
};
function rebuildJourney() {
  if (!S.D || !S.proj) { S.jb = null; return; }
  S.jb = Journey.buildFromProject(S.project, S.screens, SEED.journey, S.proj, S.jexcluded);
  postJson(S.jb.product);
  const max = S.jb.perScreen.length + POST.length;
  if (S.jstep > max) S.jstep = S.jb.perScreen.length;
  if (S.jstep < -1) S.jstep = -1;
}

function save() {
  clearTimeout(save.t);
  save.t = setTimeout(() => {
    recentTouch();
    try { localStorage.setItem(STORE, JSON.stringify(S.D ? { D: S.D, lists: [...S.lists.values()], db: S.db, jexcluded: [...S.jexcluded], unsaved: S.unsaved } : { closed: true })); } catch (e) { /* storage unavailable: this tab only */ }
  }, 250);
}
/* Recent projects: what the home page lists. Only the last session can be
   reopened from the browser; others are reopened from their folder or Git. */
const RECENT = "screenBuilder.recent";
function recentList() { try { return JSON.parse(localStorage.getItem(RECENT) || "[]"); } catch (e) { return []; } }
function recentTouch() {
  if (!S.D || !S.gen) return;
  const P = S.D.project, live = S.D.objects.filter(o => !o.deleted);
  const row = { name: P.name, description: P.description || "", version: S.gen.version, base: P.baseVersion, objects: live.length,
    questions: live.reduce((n, o) => n + o.props.filter(p => !p.deletedIn && p.type !== "info").length, 0), errors: projectErrors().length,
    kind: (P.source || {}).kind || "local", at: new Date().toISOString() };
  try { localStorage.setItem(RECENT, JSON.stringify([row, ...recentList().filter(r => r.name !== P.name)].slice(0, 6))); } catch (e) {}
}
function loadSaved() {
  try { const s = JSON.parse(localStorage.getItem(STORE) || "null"); return s && s.D && s.D.v === 2 ? s : null; } catch (e) { return null; }
}
/* Every edit to the domain goes through here. */
function dmut(fn) { fn(); regen(); S.unsaved = true; save(); render(); }
function postMut(fn) { fn(); S.unsaved = true; save(); rebuildJourney(); render(); }
function saveLists() { S.unsaved = true; save(); }

function activate(D, lists, note, noAsk) {
  Object.assign(S, { D, lists: lists || new Map(), jexcluded: new Set(), ja: {}, jerr: {}, jc: null, jcerr: {}, jstep: -1, jblade: null, lcur: null, dview: "questions", dtab: "props" });
  S.dsel = { obj: (D.objects.find(o => !o.deleted) || {}).id || null, prop: null };
  regen(); S.unsaved = false; save();
  S.view = "domain"; render();
  if (note) toast(note, { kind: "success" });
  if (!noAsk) setTimeout(askVersionMode, 0);
}
function closeProject() {
  if (!S.D) return;
  const name = S.D.project.name;
  confirmDanger({ title: `Close ${name}?`, action: "Close project", icon: "fa-regular fa-xmark",
    body: S.unsaved ? [`${name} has changes you haven't downloaded. Closing removes them from this browser and they can't be recovered.`, "Save the domain or download the project first if you want to keep them."]
      : [`${name} closes and is removed from this browser. Open it again from its folder or Git.`],
    onconfirm: () => {
    Object.assign(S, { D: null, gen: null, lists: new Map(), jexcluded: new Set(), ja: {}, jc: null, jstep: -1, screens: new Map(), proj: null, jb: null, unsaved: false, view: "domain" });
    save(); render(); toast(`Closed ${name}`);
  } });
}
function loadSample() {
  confirmDiscard("open another project", () => {
    const sc = new Map(Object.entries(SEED.samples).map(([n, t]) => [n, { name: n, root: TST.parse(t) }]));
    const D = Domain.importProject(SEED.project, sc); D.project.source = { kind: "sample" };
    activate(D, null, "Opened the HFISLAND sample");
  });
}
function resumeLast() {
  const s = S.lastSession; if (!s) return; S.lastSession = null;
  if (s.db) S.db = s.db;
  activate(s.D, s.lists ? new Map(s.lists.map(l => [l.name, l])) : null, `Resumed ${s.D.project.name}`, true);
  S.jexcluded = new Set(s.jexcluded || []); S.unsaved = !!s.unsaved; rebuildJourney(); save(); render();
}
function projectErrors() { return S.D.objects.filter(o => !o.deleted).flatMap(o => domainChecks(o).filter(c => c.sev === "error").map(c => [o, c])); }
function projectFiles() {
  const n = S.D.project.name, files = [{ name: `${n}/${n}.tpj`, text: S.gen.tpj }, { name: `${n}/${n}.tsd`, text: S.gen.tsd }];
  if (S.gen.trv) files.push({ name: `${n}/${n}.trv`, text: S.gen.trv });
  for (const [f, s] of S.gen.screens) files.push({ name: `${n}/${f}`, text: s.text });
  return files;
}

/* ===================== Lifted from screen-designer-v2.8.2.html ===================== */
/* ---- checks ---- */
function domainChecks(o) {
  const out = [], add = (sev, msg, p) => out.push({ sev, msg, prop: p ? p.id : null, name: p ? (p.label || p.name) : null });
  const live = o.props.filter(p => !p.deletedIn), names = {}, cols = {}, dbc = Domain.dbColumns(o);
  live.forEach(p => { names[p.name] = (names[p.name] || 0) + 1; const c = dbc.get(p.id); if (c) (cols[c] = cols[c] || []).push(p); });
  Object.entries(names).filter(([, n]) => n > 1).forEach(([n]) => add("error", `${n} is used by more than one question.`, live.find(p => p.name === n)));
  Object.entries(cols).filter(([, a]) => a.length > 1).forEach(([c, a]) => add("error", `Database column ${c} is used by ${a.length} questions.`, a[0]));
  for (const p of live) {
    if (p.type === "info") continue;
    if (!p.column) add("error", "Has no database column, so its answer can't be saved.", p);
    else if (!/^[A-Z][A-Z0-9_]{0,29}$/.test(p.column)) add("warning", "Database column should be capitals, numbers and underscores, up to 30 characters.", p);
    if (!p.label.trim()) add("warning", "Has no question text.", p);
    if (p.type === "choice" && !p.list) add(p.created || p.legacy ? "warning" : "error", p.created || p.legacy ? "Choice question has no list table (the old screen fills it with code)." : "Choice question has no list table.", p);
    if (p.type === "choice" && p.list && S.lists.has(p.list) && !S.lists.get(p.list).items.length) add("warning", `${p.list} has no items yet.`, p);
    p.showWhen.forEach(c => { const s = o.props.find(x => x.name === c.prop); if (!s) add("error", `Shown when ${c.prop}, which doesn't exist.`, p); else if (s.deletedIn) add("error", `Shown when “${s.label}”, which has been removed.`, p); else if (!["yesno", "tick"].includes(s.type)) add((p.created || p.legacy) && (s.created || s.legacy) ? "warning" : "error", (p.created || p.legacy) && (s.created || s.legacy) ? `Depends on “${s.label}”, a choice question. The old build accepts this, but the web journey can't evaluate it.` : `Rules can only depend on Yes/No or tick-box questions.`, p); });
    if (!p.created && !p.deletedIn) add("note", `New field: added to the database in version ${S.gen.version}.`, p);
    if (p.column && dbc.get(p.id) && dbc.get(p.id) !== p.column.toUpperCase()) add("note", `Shares ${p.column} with another question on this screen, so the database column is ${dbc.get(p.id)}.`, p);
  }
  o.sections.forEach(s => s.showWhen.forEach(c => { if (!o.props.some(x => x.name === c.prop && !x.deletedIn)) add("error", `Section “${s.title}” depends on a question that doesn't exist.`, null); }));
  o.props.filter(p => p.deletedIn === "next").forEach(p => add("note", `Marked removed: deleted from the schema in version ${S.gen.version}; the column stays in the database.`, p));
  if (o.instance === "M" && o.parent && !o.nav && !live.some(p => p.grid)) add("warning", "Repeating list has no columns. Tick “Show in the parent's list” on at least one question.", null);
  if (!live.some(p => p.type !== "info") && !o.lists.length) add("warning", "This object has no questions yet.", null);
  if (o.legacyCode) add("note", `${o.legacyCode} block${o.legacyCode > 1 ? "s" : ""} of legacy VB code are carried over unchanged in the generated .tst.`, null);
  if (o.missing && !o.source) add("error", `${o.file} wasn't supplied, so this object has no questions.`, null);
  const ord = { error: 0, warning: 1, note: 2 }; return out.sort((a, b) => ord[a.sev] - ord[b.sev]);
}


/* ---- relationships ---- */
function relLabel(o) {
  if (!o.parent) return o.nav ? `Step ${o.order}` : "Not in navigation";
  const par = objByFile(o.parent);
  return o.nav ? `Inside each ${par ? par.title.toLowerCase() : o.parent}` : `List in ${par ? par.name : o.parent}`;
}
function condText(o, conds) { return conds.map(c => { const s = o.props.find(x => x.name === c.prop); return `${s ? s.label : c.prop} is ${c.value}`; }).join(" or "); }
function isAncestor(a, b) { let c = b, g = 0; while (c && g++ < 20) { if (c.parent === a.file) return true; c = objByFile(c.parent); } return false; }
function removeParentList(o) { const par = o.parent && objByFile(o.parent); if (par) par.lists = par.lists.filter(l => l.child !== o.file); }
function ensureParentList(o) {
  const par = objByFile(o.parent); if (!par || par.lists.some(l => l.child === o.file)) return;
  let s = par.sections[par.sections.length - 1]; if (!s) { s = { id: Domain.uid("s"), title: par.title, group: null, showWhen: [] }; par.sections.push(s); }
  par.lists.push({ id: Domain.uid("l"), name: "lvw" + o.name, child: o.file, section: s.id, label: o.title, cols: [], showWhen: [] });
  if (!o.props.some(p => p.grid)) o.props.filter(p => !p.deletedIn && p.type !== "info").slice(0, 3).forEach(p => p.grid = { heading: p.label.slice(0, 20), width: 120 });
}
function setParent(o, file) { removeParentList(o); o.parent = file; if (!file) { o.nav = true; o.order = o.order || nextOrder(); } else if (o.instance === "M") { o.nav = false; ensureParentList(o); } else o.nav = true; }
function setPlacement(o, v) {
  if (v === "step") { o.nav = true; if (!o.order) o.order = nextOrder(); }
  else if (v === "hidden") o.nav = false;
  else if (v === "inside") { removeParentList(o); o.nav = true; }
  else if (v === "list") { o.nav = false; ensureParentList(o); }
}
function nextOrder() { return S.D.objects.filter(x => !x.parent && x.nav && !x.deleted).reduce((m, x) => Math.max(m, x.order), 0) + 1; }

/* ---- new version lock ---- */
const isLocked = () => !!(S.D && S.D.lock && S.D.lock.on);
const lockedObj = o => isLocked() && S.D.lock.objects.includes(o.id);
const lockedProp = p => isLocked() && S.D.lock.props.includes(p.id);
const lockedSec = s => isLocked() && S.D.lock.sections.includes(s.id);
const lockedList = n => isLocked() && (S.D.lock.lists || []).includes(n);
function setLock(on) {
  if (on) S.D.lock = { on: true, base: S.D.project.baseVersion, at: new Date().toISOString(), objects: S.D.objects.map(o => o.id), sections: S.D.objects.flatMap(o => o.sections.map(s => s.id)), props: S.D.objects.flatMap(o => o.props.map(p => p.id)), lists: [...S.lists.keys()] };
  else S.D.lock = { on: false };
  save(); render();
}
function lockMerge(res, D0, lists0) {
  const D = JSON.parse(JSON.stringify(D0)), lists = new Map(JSON.parse(JSON.stringify([...lists0.entries()])));
  let added = 0, newLists = 0;
  for (const o of D.objects) {
    const n = res.D.objects.find(x => x.id === o.id); if (!n) continue;
    const have = new Set(o.props.map(p => p.id)), secs = new Set(o.sections.map(s => s.id));
    n.props.filter(p => !have.has(p.id)).forEach(p => {
      if (!secs.has(p.section)) { const s = n.sections.find(x => x.id === p.section); if (s) { o.sections.push(s); secs.add(s.id); } else p.section = o.sections[o.sections.length - 1].id; }
      o.props.push(p); added++;
    });
  }
  for (const [k, l] of res.lists) if (!lists.has(k)) { lists.set(k, l); newLists++; }
  const ignored = Math.max(0, res.total - added - newLists);
  const warn = [...res.warn]; if (ignored) warn.unshift(`Version ${D0.lock.base} is locked: ${ignored} change${ignored > 1 ? "s" : ""} to existing content ignored. Only new questions and new list tables were taken.`);
  return { D, lists, warn, total: added + newLists, log: { objects: {}, sections: {}, questions: { added }, lists: { added: newLists } } };
}


/* ---------- Clone an existing project ---------- */

/* ---- clone and release ---- */
function cloneDomain(src, o) {
  const D = JSON.parse(JSON.stringify(src)), old = src.project.name;
  const files = newProjectFiles(o.name, o.desc, o.id, o.type);
  try { const sr = TST.parse(src.project.tpj.replace(/^\uFEFF/, "")), su = TST.child(sr, "userSummary"); if (su && su.children.length) { const nr = TST.parse(files.tpj), nu = TST.child(nr, "userSummary"); nu.children = TST.clone(su, nu).children; nu.children.forEach(c => c.parent = nu); files.tpj = TST.serialise(nr); } } catch (e) {}
  D.project = { name: o.name, id: o.id, description: o.desc, baseVersion: 0, tpj: files.tpj, tsd: files.tsd, trv: src.project.trv ? src.project.trv : files.trv, source: { kind: "new", clonedFrom: `${old} v${src.project.baseVersion}` } };
  D.lock = { on: false };
  D.objects = D.objects.filter(x => !x.deleted);
  let props = 0;
  const swap = s => s ? s.split(`${old}\\`).join(`${o.name}\\`) : s;
  for (const ob of D.objects) {
    ob.isNew = true; ob.wasDeleted = false; ob.missing = false;
    ob.props = ob.props.filter(p => !p.deletedIn);
    ob.props.forEach(p => { if (p.type !== "info") { if (p.created) p.legacy = true; p.created = null; props++; } p.autoName = false; });
    if (ob.source) ob.source = swap(ob.source);
    ob.tsdExtra = [];
  }
  return { D, objects: D.objects.length, props };
}

function releaseWarnings(opt) {
  const out = [], first = [...S.gen.screens.values()][0];
  const pt = first ? TST.val(first.root, "projectType") : null;
  if (pt && String(opt.type) !== pt) out.push(`Type ${opt.type} doesn't match the screens' project type ${pt}. Existing products use ${pt}; a different type can stop the old build finding the project's files.`);
  const live = S.D.objects.filter(o => !o.deleted);
  if (!live.some(o => o.risk)) out.push("No object is marked as the risk. The old build's risk summary needs one (Object settings › Risk object).");
  if (!/<userSummary>[\s\S]*<boundScreen>/.test(S.gen.tpj)) out.push("The .tpj has no risk summary list, which the old build expects.");
  return out;
}


/* ---- after the quote ---- */
const POST = [["risk", "Risk summary"], ["record", "Record summary"], ["amend", "Amend record"], ["checklist", "Checklist"]];
const PT = () => SEED.journey.post;
const pid = () => Domain.uid("x");
function ensurePost(D) {
  if (!D.post) D.post = {
    risk: { platform: true, items: [] },
    record: { client: true, policy: true, panels: [] },
    amend: { platform: PT().amend.Screens.map(() => true), screens: [] },
    checklist: { items: PT().checklist.Questions.map(q => ({ id: pid(), label: q.LabelText, type: q.QuestionType === "checkbox" ? "tick" : "text", key: q.TargetReferenceId, required: q.IsRequired })) },
  };
  return D.post;
}
const liveProps = o => o.props.filter(p => p.type !== "info" && !p.deletedIn);
const propLabel = (file, name) => { const o = objByFile(file), p = o && o.props.find(x => x.name === name); return p ? `${o.title}: ${p.label}` : `${file} › ${name} (missing)`; };
function journeyItemFor(file, name) { const m = S.jb && S.jb.mapping.find(x => x.screen === file && x.ctl === name); return m && m.item ? m.item : null; }
function objRef(file) { const f = S.proj && S.proj.byFile.get(file); return f ? S.proj.refPath(f) : "root." + Journey.entityOf(file); }
function postJson(product) {
  if (!S.D) return product;
  const P = ensurePost(S.D), cp = o => JSON.parse(JSON.stringify(o)), sk = SEED.journey;
  const itemFor = (f, n) => { const it = journeyItemFor(f, n); return it ? cp(it) : null; };
  product.RiskSummary = { Questions: [...(P.risk.platform ? cp(PT().risk.Questions) : []), ...P.risk.items.map(x => itemFor(x.file, x.name)).filter(Boolean)] };
  const tp = PT().record.Panels, itemTpl = tp[0].Items[0];
  const panelItem = it => { const o = objByFile(it.file), p = o && o.props.find(x => x.name === it.name), ji = journeyItemFor(it.file, it.name);
    return Object.assign(cp(itemTpl), { ShowForPrivateIndividual: true, ShowForCompany: true, Label: it.label, CompanyLabel: it.label, ReferenceId: ji ? ji.TargetReferenceId : "", ListTableName: p && p.type === "choice" ? p.list : "", MultipleReferences: null, MissingValueNotation: "N/A", ColWidth: "col-lg-4", RenderAsMoney: !!it.money, Items: [] }); };
  product.RecordSummary = { Panels: [...(P.record.client ? [cp(tp[0])] : []), ...(P.record.policy ? [cp(tp[1])] : []),
    ...P.record.panels.map(pn => Object.assign(cp(tp[0]), { Name: pn.name, Type: pn.kind === "grid" ? "GridItem" : "PanelItem", ReferenceId: pn.kind === "grid" ? objRef(pn.object) : "", Items: pn.items.map(panelItem) }))] };
  const custom = P.amend.screens.map(sc => { const o = objByFile(sc.object); const s = cp(sk.screen);
    return Object.assign(s, { SaveRiskData: false, ScreenTitle: sc.title, ScreenId: (S.jb && S.jb.perScreen[0] ? sc.id : sc.id), Items: [Object.assign(cp(sk.items.header), { LabelText: o ? o.title : sc.title, IsVisible: true }), ...sc.props.map(n => itemFor(sc.object, n)).filter(Boolean).map(it => { it.Hidden = false; it.MulitpleDependency = { action: null, query: { condition: "and", rules: [] } }; return it; })] }); });
  product.AmendRecord = { Screens: [...PT().amend.Screens.filter((s, i) => P.amend.platform[i] !== false).map(cp), ...custom], ActionRules: [] };
  const qT = PT().checklist.Questions[0];
  product.Checklist = { Questions: P.checklist.items.map(it => Object.assign(cp(qT), { LabelText: it.label, TargetReferenceId: it.key, IsRequired: !!it.required, RequiredValidationMsg: it.required ? "This question must be answered before you can continue" : "",
    QuestionType: it.type === "tick" ? "checkbox" : it.type === "yesno" ? "listtable" : "textbox", RenderListType: it.type === "yesno" ? "radio" : "", DataSourceJson: it.type === "yesno" ? [{ ID: "true", Text: "Yes" }, { ID: "false", Text: "No" }] : "", DataSourceJsonString: it.type === "yesno" ? '[{"ID":"true","Text":"Yes"},{"ID":"false","Text":"No"}]' : "" })) };
  return product;
}
function postSummary(k) {
  const P = ensurePost(S.D);
  if (k === "risk") return `${(P.risk.platform ? PT().risk.Questions.length : 0) + P.risk.items.length} items`;
  if (k === "record") return `${(P.record.client ? 1 : 0) + (P.record.policy ? 1 : 0) + P.record.panels.length} panels`;
  if (k === "amend") return `${P.amend.platform.filter(x => x !== false).length + P.amend.screens.length} screens`;
  return `${P.checklist.items.length} questions`;
}

/* =================== New project + scan a document for questions =================== */
if (window.claude && window.claude.use) window.claude.use("sample").then(s => { sampleFn = s || null; }).catch(() => { sampleFn = null; });


/* ---- new project ---- */
function newProjectFiles(name, desc, id, type) {
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const tpj = TST.serialise(TST.parse(`<project name="${esc(name)}" type="${esc(type)}" iD="${esc(id)}"><description>${esc(desc)}</description><versionNumber>0</versionNumber><deleteSP>USER_DELETE_${esc(name)}</deleteSP><live>False</live><edit>True</edit><forms /><userSummary /></project>`));
  const tsd = TST.serialise(TST.parse("<formDefinition />"), { indent: "  ", bom: true });
  const trv = TST.serialise(TST.parse("<relationships />"), { indent: "  ", bom: true });
  return { tpj, tsd, trv };
}

/* ---- scan ---- */
function applyScan(secs) {
  let added = 0, screens = 0, lists = 0;
  dmut(() => {
    for (const s of secs) {
      const qs = s.questions.filter(q => q.include && q.text.trim()); if (!qs.length) continue;
      let o = s.target !== "new" ? S.D.objects.find(x => x.id === s.target) : null;
      if (!o) {
        let base = Domain.pascal(s.title) || "Screen", name = base, i = 2; while (S.D.objects.some(x => x.name.toLowerCase() === name.toLowerCase())) name = base + i++;
        o = Domain.newObject(S.D, name, { order: nextOrder() }); o.title = s.title; o.formDesc = s.title; o.sections[0].title = s.title; S.D.objects.push(o); screens++;
      }
      let sec = o.sections.find(x => x.title.toLowerCase() === s.title.toLowerCase());
      if (!sec) { sec = { id: Domain.uid("s"), title: s.title, group: null, showWhen: [] }; o.sections.push(sec); }
      for (const q of qs) {
        const p = Domain.newProp(o, q.type, q.text.trim(), sec.id); o.props.push(p); Domain.renameFromLabel(o, p);
        p.required = !!q.required; if (q.multi && p.type === "text") { p.multi = true; p.maxLength = 0; } added++;
        if (q.type === "choice" && q.options.length) {
          let ln = ("LIST_" + S.D.project.name + "_" + (Domain.pascal(q.text).toUpperCase() || "OPTIONS")).slice(0, 60), k = 2; while (S.lists.has(ln)) ln = ln.slice(0, 56) + "_" + k++;
          const l = ensureList(ln); const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789", used = new Set();
          l.items = q.options.map(t => { let id; do { id = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join(""); } while (used.has(id)); used.add(id); return { id, text: t.slice(0, 255), abi: false, deleted: false }; });
          p.list = ln; lists++;
        }
      }
      S.dsel = { obj: o.id, prop: null };
    }
  });
  toast(`Added ${added} question${added === 1 ? "" : "s"}${screens ? ` on ${screens} new screen${screens === 1 ? "" : "s"}` : ""}${lists ? ` and ${lists} list table${lists === 1 ? "" : "s"}` : ""}`);
}

/* ---- list tables ---- */
function newItemId(list) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789", taken = new Set(list.items.map(i => i.id));
  let id; do { id = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join(""); } while (taken.has(id));
  return id;
}
function listUsage() { // name -> [{screen, ctl}]
  const use = new Map();
  for (const r of S.screens.values()) TST.allControls(r.root).forEach(c => { const lt = TST.val(c, "listTable"); if (lt) { if (!use.has(lt)) use.set(lt, []); use.get(lt).push({ screen: r.name, ctl: nm(c), label: TST.val(c, "description") || "" }); } });
  return use;
}
function allListNames() { const s = new Set([...S.lists.keys(), ...listUsage().keys()]); return [...s].sort(); }
function ensureList(name) {
  if (!S.lists.has(name)) S.lists.set(name, { name, items: [], link: { product: "", agent: "", portfolio: "", defaultId: "" }, isNew: true });
  return S.lists.get(name);
}
function listIssues(l) {
  const out = [], ids = new Map();
  if (!LIST_RE.test(l.name)) out.push({ sev: "error", msg: "Name must start with LIST_ and use only capitals, numbers and underscores." });
  if (l.name.length > 120) out.push({ sev: "error", msg: "Name is too long for SQL Server." });
  if (!l.items.length) out.push({ sev: "warning", msg: l.isNew ? "Has no items yet, so the drop-down will be empty." : "No items entered here. If it already exists in the database, paste its items to preview them." });
  l.items.forEach((it, i) => {
    if (!it.id) out.push({ sev: "error", msg: `Item ${i + 1} has no ID.` });
    else if (it.id.length > 8) out.push({ sev: "error", msg: `ID ${it.id} is longer than 8 characters.` });
    if (it.id) { if (ids.has(it.id)) out.push({ sev: "error", msg: `ID ${it.id} is used twice.` }); ids.set(it.id, 1); }
    if (!it.text.trim()) out.push({ sev: "warning", msg: `Item ${it.id || i + 1} has no text.` });
    if (it.text.length > 255) out.push({ sev: "error", msg: `Item ${it.id} text is over 255 characters.` });
  });
  if (l.link.defaultId && !l.items.some(i => i.id === l.link.defaultId && !i.deleted)) out.push({ sev: "warning", msg: "The default item no longer exists or is deleted." });
  if (l.link.product && l.link.product.length > 32) out.push({ sev: "error", msg: "Product ID is longer than 32 characters." });
  if (l.link.agent && l.link.agent.length > 32) out.push({ sev: "error", msg: "Agent ID is longer than 32 characters." });
  if (l.link.portfolio && !/^-?\d+$/.test(l.link.portfolio)) out.push({ sev: "error", msg: "Portfolio key must be a whole number." });
  if (!listUsage().has(l.name)) out.push({ sev: "note", msg: "Not used by any field yet." });
  return out;
}
const sq = s => "'" + String(s).replace(/'/g, "''") + "'";
function listSql(l) {
  const b = baseOf(l.name), t = l.name, lt = `${t}_LINK`, L = [];
  L.push(`USE [${S.db}]`, "GO", "", `/* ${t}: created by Screen Designer ${new Date().toISOString().slice(0, 10)} */`, "SET ANSI_NULLS ON", "GO", "SET QUOTED_IDENTIFIER ON", "GO", "");
  L.push(`IF OBJECT_ID(N'[dbo].[${t}]', N'U') IS NULL`, "BEGIN", `CREATE TABLE [dbo].[${t}](`,
    `\t[${b}_ID] [varchar](8) NOT NULL,`, `\t[${b}_DEBUG] [varchar](255) NULL,`, `\t[DELETED] [bit] NOT NULL,`, `\t[ABIVALUE] [bit] NOT NULL,`,
    ` CONSTRAINT [PK_${t}] PRIMARY KEY CLUSTERED `, "(", `\t[${b}_ID] ASC`,
    ")WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, FILLFACTOR = 90, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]",
    ") ON [PRIMARY]", "END", "GO", "");
  L.push(`IF OBJECT_ID(N'[dbo].[${lt}]', N'U') IS NULL`, "BEGIN", `CREATE TABLE [dbo].[${lt}](`,
    `\t[${b}_LINK_ID] [int] NOT NULL,`, `\t[${b}_ID] [varchar](8) NOT NULL,`, `\t[PORTFOLIOKEY] [int] NULL,`, `\t[AGENT_ID] [char](32) NULL,`, `\t[PRODUCT_ID] [char](32) NULL,`, `\t[${b}_DEFAULT] [bit] NOT NULL`,
    ") ON [PRIMARY]", "END", "GO", "");
  if (l.items.length) {
    L.push(`/* Items: inserted or updated by ID */`);
    l.items.forEach(it => {
      L.push(`MERGE [dbo].[${t}] AS tgt USING (SELECT ${sq(it.id)} AS [${b}_ID], ${sq(it.text)} AS [${b}_DEBUG], ${it.deleted ? 1 : 0} AS [DELETED], ${it.abi ? 1 : 0} AS [ABIVALUE]) AS src`,
        `\tON tgt.[${b}_ID] = src.[${b}_ID]`,
        `WHEN MATCHED THEN UPDATE SET [${b}_DEBUG] = src.[${b}_DEBUG], [DELETED] = src.[DELETED], [ABIVALUE] = src.[ABIVALUE]`,
        `WHEN NOT MATCHED THEN INSERT ([${b}_ID], [${b}_DEBUG], [DELETED], [ABIVALUE]) VALUES (src.[${b}_ID], src.[${b}_DEBUG], src.[DELETED], src.[ABIVALUE]);`);
    });
    L.push("GO", "");
    const live = l.items.filter(i => !i.deleted && i.id);
    if (live.length && (l.link.product || l.link.agent || l.link.portfolio)) {
      const cond = [l.link.portfolio ? `[PORTFOLIOKEY] = ${+l.link.portfolio}` : "[PORTFOLIOKEY] IS NULL", l.link.agent ? `[AGENT_ID] = ${sq(l.link.agent)}` : "[AGENT_ID] IS NULL", l.link.product ? `[PRODUCT_ID] = ${sq(l.link.product)}` : "[PRODUCT_ID] IS NULL"].join(" AND ");
      L.push(`/* Links: makes the items available to this product/agent/portfolio */`, `DELETE FROM [dbo].[${lt}] WHERE ${cond};`, `DECLARE @next int = (SELECT ISNULL(MAX([${b}_LINK_ID]), 0) FROM [dbo].[${lt}]);`);
      L.push(`INSERT INTO [dbo].[${lt}] ([${b}_LINK_ID], [${b}_ID], [PORTFOLIOKEY], [AGENT_ID], [PRODUCT_ID], [${b}_DEFAULT]) VALUES`);
      live.forEach((it, i) => L.push(`\t(@next + ${i + 1}, ${sq(it.id)}, ${l.link.portfolio ? +l.link.portfolio : "NULL"}, ${l.link.agent ? sq(l.link.agent) : "NULL"}, ${l.link.product ? sq(l.link.product) : "NULL"}, ${it.id === l.link.defaultId ? 1 : 0})${i === live.length - 1 ? ";" : ","}`));
      L.push("GO", "");
    }
  }
  return L.join("\r\n");
}


/* ---- journey runtime: dependencies, values, validation ---- */
function jval(ref, scope) { if (scope && ref in scope) return scope[ref]; return S.ja[ref]; }
function depMet(item, scope) {
  const d = item.MulitpleDependency; if (!d || !d.action || !d.query || !(d.query.rules || []).length) return null;
  const res = d.query.rules.map(r => {
    const v = jval(r.field, scope), s = v == null ? "" : String(v);
    switch (r.operator) { case "=": return s === String(r.value ?? ""); case "!=": return s !== String(r.value ?? ""); default: return false; }
  });
  return d.query.condition === "or" ? res.some(Boolean) : res.every(Boolean);
}
function jvisible(item, scope) {
  const met = depMet(item, scope), act = item.MulitpleDependency && item.MulitpleDependency.action;
  if (act === "SHOW" && met !== null) return met;
  return !item.Hidden;
}
const jdisabled = (item, scope) => item.Disabled || (item.MulitpleDependency?.action === "DISABLE" && depMet(item, scope) === true);

/* ---------- rendering the live journey ---------- */
function displayValue(item, v) {
  if (v == null || v === "") return "";
  if (Array.isArray(v)) return `${v.length} item${v.length === 1 ? "" : "s"}`;
  if (item.QuestionType === "checkbox") return v ? "Yes" : "No";
  const src = Array.isArray(item.DataSourceJson) && item.DataSourceJson.length ? item.DataSourceJson : (item.DataSourceList && S.lists.get(item.DataSourceList) ? S.lists.get(item.DataSourceList).items.map(x => ({ ID: x.id, Text: x.text })) : null);
  if (src) { const o = src.find(x => String(x.ID) === String(v)); if (o) return o.Text; }
  if (item.QuestionType === "moneyfield") return "£" + v;
  if (item.QuestionType === "datetime" && /^\d{4}-\d\d-\d\d$/.test(v)) { const [y, m, d] = v.split("-"); return `${d}/${m}/${y}`; }
  return String(v);
}
let qid = 0;
function flatQs(items) { return items.flatMap(i => i.Type === "bladearrayitem" ? [] : [i, ...flatQs(i.Items || [])]); }
function gridCols(blade) { const qs = (blade.Items || []).flatMap(i => i.Type === "postcodesearch" ? [{ LabelText: "Postcode", TargetReferenceId: i.PostcodeApiModelReferenceId }] : flatQs([i])).filter(i => i.Type !== "header" && i.TargetReferenceId); const g = qs.filter(i => i.RenderInGrid); return (g.length ? g : qs.slice(0, 3)); }
function validate(items, scope) {
  const errs = {};
  const walk = list => list.forEach(it => {
    if (!jvisible(it, scope)) return;
    if (it.Type === "bladearrayitem") return;
    if (it.Type === "postcodesearch") { if (it.IsRequired && it.PostcodeApiModelReferenceId && !jval(it.PostcodeApiModelReferenceId, scope)) errs[it.PostcodeApiModelReferenceId] = it.RequiredValidationMsg || "Enter a postcode"; walk(it.Items || []); return; }
    if (it.Type === "question" && it.IsRequired && it.TargetReferenceId && !jdisabled(it, scope)) { const v = jval(it.TargetReferenceId, scope); if (v == null || v === "") errs[it.TargetReferenceId] = it.RequiredValidationMsg || "Answer this question"; }
    walk(it.Items || []);
  });
  walk(items); return errs;
}

const CLIENT_DEFAULTS = { kind: "private", title: "Mr", forename: "Sam", initials: "", surname: "Example", dob: "1980-05-14", gender: "Male", credit: "Not asked",
  email: "sam.example@example.com", phones: [{ number: "07700 900123", type: "Mobile", exd: "No" }], house: "12", postcode: "SO21 1TH", street: "High Street", locality: "", city: "Winchester", county: "Hampshire",
  addrType: "House", status: "Homeowner", start: "", target: "0", business: "No" };
Object.assign(S, { jc: null, jcerr: {}, jstep: -1 });
const jc = () => (S.jc || (S.jc = JSON.parse(JSON.stringify(CLIENT_DEFAULTS))));
function fmtDate(v) { if (!/^\d{4}-\d\d-\d\d$/.test(v || "")) return ""; const [y, m, d] = v.split("-"); return `${d}/${m}/${y}`; }
function endDate(v) { if (!/^\d{4}-\d\d-\d\d$/.test(v || "")) return ""; const d = new Date(v + "T00:00:00"); d.setFullYear(d.getFullYear() + 1); d.setDate(d.getDate() - 1); return fmtDate(d.toISOString().slice(0, 10)); }
function clientName() { const c = jc(); return c.kind === "other" ? (c.company || "Company") : [c.title, c.forename, c.surname].filter(Boolean).join(" "); }
