/* Screen Builder: dialogs. Every dialog is a Buckholt Modal. Git and the
   build pipeline are simulated: nothing leaves the browser. */

const MOCK_NOTE = () => alertBox("info", "Mock-up only", "Nothing is sent to Git and the token isn't stored. The real integration needs agreeing with the development team first.");
function viewText(name, text) {
  const pre = h("pre", { class: "sb-pre sb-pre-tall", tabindex: "0", "aria-label": name }, text);
  const copy = btn("Copy", { icon: "fa-regular fa-copy", onclick: e => copyText(text, e.currentTarget) });
  const m = modal({ title: name, size: "xl", body: [pre], footer: [copy, btn("Close", { variant: "primary", onclick: () => m.close() })] });
}
/* Every destructive action confirms first, in a Modal: the consequence in
   plain words, Cancel (Ghost) and the action itself as a Primary danger
   Button with the same label, carrying the Bin icon when it deletes.
   Focus goes back to the control that opened it on Cancel. */
function confirmDanger({ title, body, action, icon, onconfirm }) {
  const from = document.activeElement;
  let done = false;
  const m = modal({ title, body: [textBlock({ body: [].concat(body) })],
    footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() }),
      btn(action, { variant: "primary", danger: true, icon: icon === undefined ? "fa-regular fa-trash-can" : icon, onclick: () => { done = true; m.close(); onconfirm(); } })],
    onclose: () => { if (!done && from && from.isConnected) from.focus(); } });
  return m;
}

/* Runs a list of [label, fn] steps one after another, ticking each off. */
function runSteps(m, title, steps, then) {
  m.lock(true); m.setTitle(title); m.setFooter();
  const items = steps.map(s => h("li", { class: "list-item" }, h("span", { class: "list-icon sb-muted" }, h("i", { class: "fa-regular fa-circle" })), s[0]));
  m.setBody(h("ul", { class: "list sb-steps", "aria-live": "polite" }, items), progress("Progress", 0));
  let i = 0;
  const bar = () => { const p = m.el.querySelector(".progress"); p.setAttribute("aria-valuenow", Math.round(i / steps.length * 100)); p.firstChild.style.width = Math.round(i / steps.length * 100) + "%"; };
  const set = (li, cls, ic) => { li.querySelector(".list-icon").className = "list-icon " + cls; li.querySelector("i").className = ic; };
  const next = () => {
    if (i > 0) set(items[i - 1], "text-success", "fa-solid fa-circle-check");
    bar();
    if (i >= steps.length) { m.lock(false); setTimeout(then, 250); return; }
    set(items[i], "text-active", "fa-regular fa-arrows-rotate"); const f = steps[i][1]; i++;
    setTimeout(() => { try { if (f) f(); } catch (e) { set(items[i - 1], "text-error", "fa-solid fa-circle-exclamation"); m.lock(false); toast(e.message, { kind: "error" }); return; } next(); }, window.SB_FAST ? 0 : 350 + Math.random() * 250);
  };
  next();
}

/* ---------- new project ---------- */
function newProjectDialog() {
  confirmDiscard("start a new project", () => {
    const name = textInput("Project name", { mono: true, maxLength: 20, required: true, helper: "Capitals and numbers, starting with a letter. Becomes the LOB, the .tpj name and the USER_ table prefix.", placeholder: "e.g. JEWELLERY" });
    const desc = textInput("Description", { required: true, placeholder: "e.g. Specialist jewellery insurance" });
    const pid = textInput("Product type ID", { mono: true, inputmode: "numeric", required: true, placeholder: "e.g. 190" });
    const typ = textInput("Type", { mono: true, value: "1", helper: "Existing products use 1. Change it only if the product family is different." });
    const scan = checkboxField("Start from a document", "Scan a proposal form or similar for questions next");
    const err = h("div", { role: "alert" });
    const ok = () => {
      const n = name.control.value.trim().toUpperCase();
      const bad = (f, msg) => { err.replaceChildren(alertBox("error", msg)); f.control.focus(); };
      if (!/^[A-Z][A-Z0-9]{1,19}$/.test(n)) return bad(name, "Project name: capitals and numbers, starting with a letter.");
      if (!desc.control.value.trim()) return bad(desc, "Give the project a description.");
      if (!/^\d+$/.test(pid.control.value.trim())) return bad(pid, "Product type ID must be a whole number.");
      m.close();
      const files = newProjectFiles(n, desc.control.value.trim(), pid.control.value.trim(), typ.control.value.trim() || "1");
      const D = Domain.importProject(files, new Map());
      D.project.baseVersion = 0; D.project.source = { kind: "new" }; D.lock = { on: false };
      activate(D, null, `Created ${n}`, true);
      if (scan.control.checked) setTimeout(scanDialog, 400);
    };
    [name, desc, pid, typ].forEach(f => f.control.addEventListener("keydown", e => { if (e.key === "Enter") ok(); }));
    const m = modal({ title: "New project", body: [err, formGroup(null, [name, desc, pid, typ, scan], { label: "New project" })], footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() }), btn("Create project", { variant: "primary", onclick: ok })] });
  });
}
function addObjectDialog() {
  if (!S.D) return;
  const inp = textInput("Object name", { mono: true, placeholder: "e.g. Item", helper: "One word or a short phrase. It becomes the screen (frm<Name>.tst), the database table and the journey reference." });
  const err = h("div", { role: "alert" });
  const ok = () => {
    const name = Domain.pascal(inp.control.value);
    if (!name) { err.replaceChildren(alertBox("error", "Give the object a name.")); return; }
    if (S.D.objects.some(o => o.name.toLowerCase() === name.toLowerCase())) { err.replaceChildren(alertBox("error", `${name} already exists.`)); return; }
    m.close(); S.view = "domain";
    dmut(() => { const o = Domain.newObject(S.D, name, { order: nextOrder() }); o.formDesc = o.title; S.D.objects.push(o); S.dsel = { obj: o.id, prop: null }; S.dtab = "props"; });
    toast(`Added ${name}`, { kind: "success", note: "Add its questions, then set its relationship in the inspector." });
  };
  inp.control.addEventListener("keydown", e => { if (e.key === "Enter") ok(); });
  const m = modal({ title: "Add object", body: [err, inp], footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() }), btn("Add object", { variant: "primary", onclick: ok })] });
}

/* ---------- open ---------- */
function openProjectChooser() {
  confirmDiscard("open another project", () => {
    const pick = fn => () => { m.close(); fn(); };
    const m = modal({ title: "Open project", body: [h("div", { class: "content-group" },
      versatile("From this computer", "Pick the folder that holds the .tpj with its .tsd, .trv and .tst files.", { icon: "fa-regular fa-folder-open", actions: [btn("Choose folder", { onclick: pick(() => $("#sb-folder").click()) })] }),
      versatile("From Git", "Clone a branch from Azure DevOps and open the project in it. Mock-up.", { icon: "fa-regular fa-code-branch", actions: [btn("Connect", { onclick: pick(gitOpenForm) })] }),
      versatile("A saved domain or loose files", "A domain saved from Screen Builder (.json), or a .tpj with its files.", { icon: "fa-regular fa-file-import", actions: [btn("Choose files", { onclick: pick(() => $("#sb-files").click()) })] }))],
      footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() })] });
  });
}
function readFolder(fileList) {
  const all = [...fileList], tpjs = all.filter(f => /\.tpj$/i.test(f.name));
  if (!tpjs.length) { toast("No .tpj project file in that folder", { kind: "error", note: "Pick the folder that contains it." }); return; }
  const go = tpj => importFolder(tpj, all);
  if (tpjs.length === 1) { go(tpjs[0]); return; }
  let choice = 0;
  const m = modal({ title: `${tpjs.length} projects in that folder`, body: [radioGroup("Which one do you want to open?", tpjs.map((f, i) => [i, f.name.replace(/\.tpj$/i, ""), f.webkitRelativePath || f.name]), { value: 0, onchange: v => { choice = +v; } })],
    footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() }), btn("Open", { variant: "primary", onclick: () => { m.close(); go(tpjs[choice]); } })] });
}
async function importFolder(tpjFile, all) {
  const dirOf = f => (f.webkitRelativePath || f.name).split("/").slice(0, -1).join("/");
  const home = dirOf(tpjFile), base = tpjFile.name.replace(/\.tpj$/i, "").toLowerCase();
  const pick = (re, prefer) => { const c = all.filter(f => re.test(f.name)); return c.find(f => dirOf(f) === home && f.name.toLowerCase().startsWith(prefer)) || c.find(f => dirOf(f) === home) || c.find(f => f.name.toLowerCase().startsWith(prefer)) || null; };
  const tpjText = await tpjFile.text();
  let forms;
  try { forms = Project.parseTpj(tpjText).forms; } catch (e) { toast(`Couldn't read ${tpjFile.name}`, { kind: "error", note: e.message }); return; }
  const tsdF = pick(/\.tsd$/i, base), trvF = pick(/\.trv$/i, base);
  const tsts = all.filter(f => /\.tst$/i.test(f.name));
  const byName = n => tsts.find(f => f.name.toLowerCase() === n.toLowerCase() && dirOf(f) === home) || tsts.find(f => f.name.toLowerCase() === n.toLowerCase());
  const sc = new Map(), missing = [], bad = [];
  for (const fm of forms) {
    const f = byName(fm.file);
    if (!f) { missing.push(fm.file); continue; }
    try { const r = TST.parse(await f.text()); if (!r || r.tag !== "screen") throw 0; sc.set(fm.file, { name: fm.file, root: r }); } catch (e) { bad.push(f.name); }
  }
  const used = new Set(forms.map(fm => fm.file.toLowerCase()));
  const extra = tsts.filter(f => dirOf(f) === home && !used.has(f.name.toLowerCase())).length;
  let D;
  try { D = Domain.importProject({ tpj: tpjText, tsd: tsdF ? await tsdF.text() : "", trv: trvF ? await trvF.text() : "" }, sc); } catch (e) { toast("Couldn't import the project", { kind: "error", note: e.message }); return; }
  D.project.source = { kind: "local", path: home || "(selected folder)" };
  if (S.cloneNext) { S.cloneNext = false; cloneDialog(D, null, `folder ${home || "(selected folder)"}`); return; }
  activate(D, null, null, true);
  showOpenReport(D, { tsd: tsdF && tsdF.name, trv: trvF && trvF.name, loaded: sc.size, total: forms.length, missing, bad, extra, folder: home || "(selected folder)" });
}
function reportList(lines) { return h("ul", { class: "list list-unstyled sb-checks" }, lines.filter(Boolean).map(([ok, text]) => h("li", { class: "sb-check" }, tag(ok ? "OK" : "Check", { sm: true, status: ok ? "success" : "warning" }), h("p", { class: "body-01 mb-0" }, text)))); }
function showOpenReport(D, r) {
  const m = modal({ title: `Opened ${D.project.name} v${D.project.baseVersion}`, body: [
    h("p", { class: "body-01" }, `${D.project.description || ""} · from ${r.folder}`),
    reportList([[r.loaded === r.total, `${r.loaded} of ${r.total} screens loaded`],
      [!!r.tsd, r.tsd ? `Schema history from ${r.tsd}` : "No .tsd found: field history starts fresh, and every field counts as new"],
      [true, r.trv ? `Diagram layout from ${r.trv}` : "No .trv found: one will be generated"],
      r.missing.length ? [false, `Missing: ${r.missing.join(", ")}. Those objects open with no questions.`] : null,
      r.bad.length ? [false, `Couldn't read: ${r.bad.join(", ")}.`] : null,
      r.extra ? [true, `${plural(r.extra, "other .tst file")} in the folder aren't in the project and were left out.`] : null])],
    footer: [btn("Continue", { variant: "primary", onclick: () => m.close() })], onclose: () => setTimeout(askVersionMode, 0) });
}
function saveDomainFile() { S.unsaved = false; save(); offer(`${S.D.project.name}_domain.json`, new Blob([JSON.stringify({ format: "screen-designer-domain", version: 2, domain: S.D, lists: [...S.lists.values()], db: S.db }, null, 1)], { type: "application/json" })); render(); }
function openDomainFiles(fileList) {
  const all = [...fileList];
  Promise.all(all.map(f => f.text().then(t => [f.name, t]))).then(res => {
    const json = res.find(([n]) => /\.json$/i.test(n));
    if (json) {
      let d; try { d = JSON.parse(json[1]); if (!d.domain || d.domain.v !== 2) throw 0; } catch (e) { toast("That isn't a saved Screen Builder domain", { kind: "error" }); return; }
      confirmDiscard("open another project", () => { if (d.db) S.db = d.db; activate(d.domain, d.lists ? new Map(d.lists.map(l => [l.name, l])) : null, `Opened ${d.domain.project.name}`); }); return;
    }
    const tpj = res.find(([n]) => /\.tpj$/i.test(n));
    if (!tpj) { toast("Choose a project's .tpj with its files, or a saved domain (.json)", { kind: "error" }); return; }
    const files = { tpj: tpj[1], tsd: (res.find(([n]) => /\.tsd$/i.test(n)) || [])[1] || "", trv: (res.find(([n]) => /\.trv$/i.test(n)) || [])[1] || "" };
    const sc = new Map(res.filter(([n]) => /\.tst$/i.test(n)).map(([n, t]) => { const nn = n.split(/[\\/]/).pop(); return [nn, { name: nn, root: TST.parse(t) }]; }));
    let D; try { D = Domain.importProject(files, sc); } catch (e) { toast("Couldn't import the project", { kind: "error", note: e.message }); return; }
    D.project.source = { kind: "local", path: "(chosen files)" };
    confirmDiscard("open another project", () => { const missing = D.objects.filter(o => o.missing).map(o => o.file); activate(D, null, `Imported ${D.project.name}: ${plural(D.objects.length, "object")}${missing.length ? `; missing ${missing.join(", ")}` : ""}`); });
  });
}
function downloadDomainProject() {
  const errs = projectErrors();
  if (errs.length) { toast(`Fix ${plural(errs.length, "error")} first`, { kind: "error", note: `Starting with ${errs[0][0].title}: ${errs[0][1].msg}` }); S.view = "domain"; S.dsel = { obj: errs[0][0].id, prop: errs[0][1].prop }; S.dtab = errs[0][1].prop ? "props" : "checks"; render({ top: true }); return; }
  S.unsaved = false; save();
  offer(`${S.D.project.name}_v${S.gen.version}.zip`, Zip.build(projectFiles())); render();
}

/* ---------- Git (mock-up) ---------- */
function gitOpenForm() {
  const m = modal({ title: "Open project from Git", size: "lg" });
  const repo = textInput("Repository", { mono: true, value: S.gitRepo, placeholder: "https://dev.azure.com/<organisation>/<project>/_git/<repository>" });
  const tok = textInput("Personal access token", { type: "password", mono: true, helper: "Code (read) scope. Used once and never stored." });
  const connect = btn("Connect", { variant: "primary", disabled: !(repo.control.value.trim()), onclick: () => {
    S.gitRepo = repo.control.value.trim(); tok.control.value = "";
    runSteps(m, "Connecting to Git (mock-up)", [["Authenticating with the access token (simulated)"], ["Listing branches"], ["Looking for .tpj projects"]], picker);
  } });
  const chk = () => { connect.disabled = !(repo.control.value.trim() && tok.control.value.trim()); };
  [repo, tok].forEach(f => f.control.addEventListener("input", chk)); chk();
  const form = () => { m.setTitle("Open project from Git"); m.setBody(MOCK_NOTE(), formGroup(null, [repo, tok], { label: "Repository" })); m.setFooter(btn("Cancel", { variant: "ghost", onclick: () => m.close() }), connect); };
  const picker = () => {
    let branch = "main", pick = "HFISLAND";
    const projects = [["HFISLAND", "HFISLAND · Hamilton Fraser Landlords", "Products/HFISLAND/HFISLAND.tpj"], ["JEWELLERY", "JEWELLERY · Stanhope Cooper jewellery", "Not in the mock-up yet: add Joe's files to the repository"]];
    m.setTitle("Choose a project");
    m.setBody(alertBox("success", "Connected (simulated)", S.gitRepo),
      selectInput("Branch", ["main", "develop", "feature/hfisland-v9", "release/2026.12"].map(b => [b, b]), { value: branch, onchange: v => { branch = v; } }),
      radioGroup("Projects found on this branch", projects.map(([v, t, hint]) => [v, t, hint]), { value: pick, onchange: v => { pick = v; } }));
    m.setFooter(btn("Back", { variant: "ghost", onclick: form }), btn("Open project", { variant: "primary", onclick: () => {
      if (pick !== "HFISLAND") { toast("Only HFISLAND is available in the mock-up", { kind: "warning" }); return; }
      runSteps(m, `Opening HFISLAND from ${branch}`, [[`Cloning ${branch} (simulated)`], ["Reading HFISLAND.tpj"], ["Reading HFISLAND.tsd and HFISLAND.trv"], ["Reading the .tst screens"], ["Building the domain"]], () => {
        m.close();
        const sc = new Map(Object.entries(SEED.samples).map(([n, t]) => [n, { name: n, root: TST.parse(t) }]));
        const D = Domain.importProject(SEED.project, sc);
        D.project.source = { kind: "git", repo: S.gitRepo, branch, path: "Products/HFISLAND", mock: true };
        if (S.cloneNext) { S.cloneNext = false; cloneDialog(D, null, `Git ${branch} (mock-up)`); return; }
        confirmDiscard("open another project", () => activate(D, null, `Opened HFISLAND from ${branch} (mock-up)`));
      });
    } }));
  };
  form();
}

/* ---------- clone ---------- */
function cloneChooser() {
  const go = fn => () => { m.close(); fn(); };
  const m = modal({ title: "Clone a project", body: [
    h("p", { class: "body-01" }, "Copy an existing project's screens, questions, rules and journey set-up into a new project with its own name and product type."),
    h("div", { class: "content-group" },
      S.D ? versatile(`The open project (${S.D.project.name})`, "Includes unsaved changes and list tables defined in Lists.", { icon: "fa-regular fa-copy", actions: [btn("Clone", { onclick: go(() => confirmDiscard("switch to the copy", () => cloneDialog(S.D, S.lists, "the open project"))) })] }) : null,
      versatile("A project folder on this computer", "Pick the folder that holds the .tpj and its files.", { icon: "fa-regular fa-folder-open", actions: [btn("Choose folder", { onclick: go(() => confirmDiscard("clone another project", () => { S.cloneNext = true; $("#sb-folder").click(); })) })] }),
      versatile("A project in Git", "Pick a repository, branch and project. Mock-up.", { icon: "fa-regular fa-code-branch", actions: [btn("Connect", { onclick: go(() => confirmDiscard("clone another project", () => { S.cloneNext = true; gitOpenForm(); })) })] }),
      versatile("The HFISLAND sample", "Start a new line of business from the sample's screens.", { icon: "fa-regular fa-box-open", actions: [btn("Clone", { onclick: go(() => { const sc = new Map(Object.entries(SEED.samples).map(([n, t]) => [n, { name: n, root: TST.parse(t) }])); cloneDialog(Domain.importProject(SEED.project, sc), null, "the HFISLAND sample"); }) })] }))],
    footer: [btn("Cancel", { variant: "ghost", onclick: () => { S.cloneNext = false; m.close(); } })] });
}
function cloneDialog(src, srcLists, from) {
  const nq = src.objects.filter(o => !o.deleted).reduce((n, o) => n + o.props.filter(p => !p.deletedIn && p.type !== "info").length, 0);
  const lists = srcLists ? [...srcLists.values()] : [];
  const r = TST.parse(src.project.tpj.replace(/^﻿/, ""));
  const name = textInput("New project name", { mono: true, maxLength: 20, required: true, placeholder: "e.g. HFISLAND2", helper: "Becomes the LOB, the .tpj name and the USER_ table prefix." });
  const desc = textInput("Description", { value: `${src.project.description || src.project.name} (copy)` });
  const pid = textInput("Product type ID", { mono: true, inputmode: "numeric", required: true, placeholder: TST.attr(r, "iD") || "", helper: "A whole number, different from the original's." });
  const typ = textInput("Type", { mono: true, value: TST.attr(r, "type") || "1", helper: "Keep the original's type unless the product family is different." });
  const copyLists = checkboxField("List tables", lists.length ? `Copy the ${plural(lists.length, "list table")} defined in Lists` : "The copy uses the same list tables as the original", { disabled: !lists.length });
  const err = h("div", { role: "alert" });
  const ok = () => {
    const n = name.control.value.trim().toUpperCase(), bad = (f, msg) => { err.replaceChildren(alertBox("error", msg)); f.control.focus(); };
    if (!/^[A-Z][A-Z0-9]{1,19}$/.test(n)) return bad(name, "Project name: capitals and numbers, starting with a letter.");
    if (n === src.project.name.toUpperCase()) return bad(name, `Choose a name different from ${src.project.name}.`);
    if (!/^\d+$/.test(pid.control.value.trim())) return bad(pid, "Product type ID must be a whole number.");
    if (pid.control.value.trim() === (TST.attr(r, "iD") || "")) return bad(pid, `Product type ${pid.control.value.trim()} belongs to ${src.project.name}; give the copy its own.`);
    m.close();
    const res = cloneDomain(src, { name: n, desc: desc.control.value.trim() || n, id: pid.control.value.trim(), type: typ.control.value.trim() || "1", from });
    const newLists = new Map();
    if (copyLists.control.checked) lists.forEach(l => { const c = JSON.parse(JSON.stringify(l)); newLists.set(c.name, c); });
    activate(res.D, newLists, `Cloned ${src.project.name} as ${n}: ${res.objects} screens, ${res.props} questions`, true);
  };
  const m = modal({ title: `Clone ${src.project.name}`, size: "lg", body: [
    h("p", { class: "body-01" }, `From ${from}: version ${src.project.baseVersion}, ${plural(src.objects.filter(o => !o.deleted).length, "screen")}, ${plural(nq, "question")}.`), err,
    formGroup(null, [name, desc, pid, typ, copyLists], { label: "Copy settings" }),
    h("div", { class: "text-block" }, h("h3", { class: "title-01" }, "What the copy gets"), h("ul", { class: "list" },
      ["Every screen, section, question and rule, the journey order and the after-the-quote set-up", "Database columns and journey names unchanged; table and procedure names use the new project name", "A fresh schema history: everything counts as new, so the first build is version 1", "Fields removed in the original aren't copied"].map(t => h("li", { class: "list-item" }, t))))],
    footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() }), btn("Create copy", { variant: "primary", onclick: ok })] });
}

/* ---------- new version lock ---------- */
function askVersionMode() {
  if (!S.D || !S.D.project.baseVersion) return;
  const v = S.D.project.baseVersion;
  let choice = isLocked() ? "yes" : "no";
  const m = modal({ title: `Is this a new version of ${S.D.project.name}?`, body: [
    h("div", { class: "sb-dialog-illus" }, illus("screen-builder-start-new-version", 180, { eager: true })),
    h("p", { class: "body-01" }, `Version ${v} is the latest in the project. A new version builds on what's already live.`),
    h("div", { class: "content-group", role: "radiogroup", "aria-label": "Version" }, [["yes", `Yes, start version ${v + 1}`, `Everything already in version ${v} is locked. You can only add new questions, and new list tables for them.`], ["no", "No, carry on editing", "Everything stays editable, except the type of fields already live in the database."]].map(([k, t, d]) => {
      const id = uid("vm");
      const inp = h("input", { class: "form-check-input", type: "radio", name: "sb-version", id, checked: k === choice, onchange: () => { choice = k; } });
      return h("div", { class: "card card-selectable" }, inp, h("div", { class: "card-body" }, h("div", { class: "text-block" }, h("h4", { class: "title-01" }, t), h("p", null, d))));
    }))],
    footer: [btn("Continue", { variant: "primary", onclick: () => { m.close(); setLock(choice === "yes"); if (choice === "yes") toast(`Version ${v + 1}: existing content locked`, { kind: "info" }); } })] });
}

/* ---------- build + commit (mock-up) ---------- */
function openBuild() {
  if (!S.D) return;
  const errs = projectErrors();
  const r = TST.parse(S.gen.tpj.replace(/^﻿/, ""));
  const opt = { pt: TST.attr(r, "iD") || "", type: TST.attr(r, "type") || "1", lists: true, ratings: !!S.ratingsRequired };
  const lists = [...S.lists.values()].filter(l => l.items.length);
  const st = Build.script(S.D, S.gen, { pt: +opt.pt, type: +opt.type }).stats;
  const ch = S.gen.changes;
  const m = modal({ title: `Build ${S.D.project.name} version ${S.gen.version}`, size: "lg" });
  let out = null;
  const stage1 = () => {
    opt.lists = lists.length > 0;
    const warns = releaseWarnings(opt);
    m.setTitle(`Build ${S.D.project.name} version ${S.gen.version}`);
    m.setBody(
      errs.length ? alertBox("error", `${plural(errs.length, "error")} to fix first`, `Starting with ${errs[0][0].title}: ${errs[0][1].msg}`, [btn("Show me", { size: "sm", onclick: () => { m.close(); S.view = "domain"; S.dsel = { obj: errs[0][0].id, prop: errs[0][1].prop }; S.dtab = errs[0][1].prop ? "props" : "checks"; render({ top: true }); } })]) : null,
      warns.length ? alertBox("warning", "Release check", h("ul", { class: "list" }, warns.map(w => h("li", { class: "list-item" }, w)))) : null,
      h("p", { class: "body-01" }, ch.any ? `Version ${S.D.project.baseVersion} → ${S.gen.version}: ${[ch.newObjects.length && plural(ch.newObjects.length, "new object"), ch.newProps.length && plural(ch.newProps.length, "new field"), ch.deletedProps.length && `${ch.deletedProps.length} removed`].filter(Boolean).join(", ")}.` : `No database changes since version ${S.gen.version}; the build recreates the same tables.`),
      h("div", { class: "grid key-value-grid", style: "--columns: 4;" }, [[st.tables, "USER_ tables"], [st.columns, "Columns"], [st.procs, "Procedures"], [st.listFks, "List foreign keys"]].map(([n, k]) => h("div", { class: "key-value-item" }, h("div", { class: "key-value key-value-stacked" }, h("span", { class: "key" }, k), h("span", { class: "value headline-01" }, String(n)))))),
      formGroup("Settings", [kvTable([["LOB", S.D.project.name.toUpperCase()]]),
        textInput("Product type", { mono: true, value: opt.pt, inputmode: "numeric", helper: "From the .tpj project ID.", onchange: v => { opt.pt = v.trim(); } }),
        textInput("Type", { mono: true, value: opt.type, onchange: v => { opt.type = v.trim(); } }),
        checkboxField("List tables", lists.length ? `Include ${plural(lists.length, "list table")} defined in Lists` : "None defined in Lists", { checked: opt.lists, disabled: !lists.length, onchange: v => { opt.lists = v; } }),
        checkboxField("Ratings domain", "Ratings domain required", { checked: opt.ratings, helper: "Recorded in the build so the Ratings team can pick it up; no rating files are generated.", onchange: v => { opt.ratings = v; S.ratingsRequired = v; } })]),
      h("div", { class: "text-block" }, h("h3", { class: "title-01" }, "The build produces"), h("ul", { class: "list" },
        h("li", { class: "list-item" }, "Project files: .tpj, .tsd, .trv and every .tst"),
        h("li", { class: "list-item" }, `${S.D.project.name.toUpperCase()}_Build.sql: install record and version, the USER_DROP_BUILD procedure, then each USER_ table with keys, defaults, index, grants, list and parent foreign keys, and its READ, SAVE, UPDATE and DELETE procedures`)),
        h("p", { class: "body-01 sb-muted" }, "Not generated yet: navigation (NAV_) tables, SYSTEM_QUESTIONS link objects and the clone, copy and delete procedures.")));
    m.setFooter(btn("Cancel", { variant: "ghost", onclick: () => m.close() }), btn("Preview script", { onclick: () => viewText(`${S.D.project.name.toUpperCase()}_Build.sql`, Build.script(S.D, S.gen, { pt: +opt.pt, type: +opt.type, lists: opt.lists ? lists.map(listSql) : [] }).text) }), btn("Build", { variant: "primary", icon: "fa-regular fa-rocket", disabled: errs.length > 0, onclick: run }));
  };
  const run = () => {
    const lob = S.D.project.name.toUpperCase();
    runSteps(m, `Building ${S.D.project.name} version ${S.gen.version}`, [
      ["Checking the domain"], ["Generating .tpj, .tsd and .trv", () => regen()], [`Laying out ${S.gen.screens.size} .tst screens`],
      [`Writing ${lob}_Build.sql`, () => { out = Build.script(S.D, S.gen, { pt: +opt.pt, type: +opt.type, lists: opt.lists ? lists.map(listSql) : [] }); }],
      ...(opt.ratings ? [["Flagging the build for a Ratings domain"]] : []),
      ["Packaging the build", () => {
        const files = projectFiles(), n = S.D.project.name;
        files.push({ name: `${n}/${lob}_Build.sql`, data: Build.utf16(out.text) });
        files.push({ name: `${n}/build-manifest.json`, text: JSON.stringify({ project: n, lob, version: S.gen.version, productType: +opt.pt, type: +opt.type, builtAt: new Date().toISOString(), ratingsDomainRequired: !!opt.ratings, tables: out.stats.tables, procedures: out.stats.procs, files: files.map(f => f.name.split("/").pop()) }, null, 2) });
        out.files = files; out.zip = Zip.build(files); out.zipName = `${n}_v${S.gen.version}_build.zip`;
        S.lastBuild = { at: new Date(), version: S.gen.version, files: files.map(f => f.name), lob };
      }]], built);
  };
  const built = () => {
    const s = out.stats;
    /* The build form needs the wide dialog; the result does not. Back to the
       standard width so the drawing and message read as one, not lost in space. */
    m.setSize(null);
    m.setTitle(`Build succeeded: ${S.D.project.name} v${S.gen.version}`);
    m.setBody(h("div", { class: "sb-dialog-illus" }, illus("screen-builder-build-succeeded", 240, { eager: true })), alertBox("success", `${s.tables} USER_ tables, ${s.columns} columns, ${s.procs} procedures and ${out.files.length} files`, opt.ratings ? "Ratings domain: required. Recorded in build-manifest.json for the Ratings team." : "Ratings domain: not required."),
      s.skipped.length ? h("p", { class: "body-01" }, `Left out (no database column): ${s.skipped.join(", ")}.`) : null,
      buttonSet(btn("Download build", { icon: "fa-regular fa-arrow-down-to-bracket", onclick: () => { S.unsaved = false; save(); offer(out.zipName, out.zip); render(); } }), btn("View script", { icon: "fa-regular fa-file-lines", onclick: () => viewText(`${S.lastBuild.lob}_Build.sql`, out.text) })),
      h("div", { class: "card card-secondary" }, h("div", { class: "card-body" }, textBlock({ level: "h3", size: "title-01", title: "Commit this build to Git?", body: ["Committing puts the files where the release pipeline picks them up and brings them into Mobius."] }))));
    m.setFooter(btn("No, thanks", { variant: "ghost", onclick: () => m.close() }), btn("Commit to Git", { variant: "primary", icon: "fa-regular fa-code-branch", onclick: gitForm }));
  };
  const gitForm = () => {
    const lob = S.lastBuild.lob, v = S.gen.version, src = S.D.project.source;
    const repo = textInput("Repository", { mono: true, value: S.gitRepo || (src && src.kind === "git" ? src.repo : ""), placeholder: "https://dev.azure.com/<organisation>/<project>/_git/<repository>" });
    const branch = textInput("Branch", { mono: true, value: `feature/${lob.toLowerCase()}-v${v}` });
    const msg = textArea("Commit message", { rows: 2, value: `${lob} v${v}: Screen Builder build (${out.stats.tables} tables, ${out.files.length} files)${opt.ratings ? " [Ratings domain required]" : ""}` });
    const tok = textInput("Personal access token", { type: "password", mono: true, helper: "Code (read and write) scope." });
    const go = btn("Commit and push", { variant: "primary", disabled: true, onclick: () => {
      S.gitRepo = repo.control.value.trim(); const br = branch.control.value.trim(), message = msg.control.value.trim(); tok.control.value = "";
      runSteps(m, "Committing to Git (mock-up)", [["Authenticating with the access token (simulated)"], [`Creating branch ${br}`], [`Staging ${out.files.length} files`], ["Committing"], ["Pushing to origin"]], () => {
        const hash = Array.from({ length: 7 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
        m.setTitle("Committed (simulated)");
        m.setBody(h("div", { class: "sb-dialog-illus" }, illus("screen-builder-committed-to-git", 200, { eager: true })), alertBox("success", `Would have pushed commit ${hash} to ${br}`, `“${message}”`), alertBox("info", "Simulated", "No network request was made and no token was used."), kvTable([["Repository", S.gitRepo], ["Files", out.files.length]]));
        m.setFooter(btn("Done", { variant: "primary", onclick: () => m.close() }));
      });
    } });
    const chk = () => { go.disabled = !(repo.control.value.trim() && tok.control.value.trim() && branch.control.value.trim()); };
    [repo, branch, tok].forEach(f => f.control.addEventListener("input", chk));
    m.setTitle("Commit build to Git");
    m.setBody(MOCK_NOTE(), formGroup(null, [repo, branch, msg, tok], { label: "Commit" }),
      h("details", { class: "sb-details" }, h("summary", { class: "label-01" }, `Files to commit (${out.files.length})`), h("pre", { class: "sb-pre" }, out.files.map(f => f.name).join("\n"))));
    m.setFooter(btn("Back", { variant: "ghost", onclick: built }), go);
  };
  stage1();
}

/* ---------- Excel import ---------- */
function importExcel(file) {
  if (!S.D || !file) return;
  file.arrayBuffer().then(buf => Xlsx.read(buf)).then(sheets => {
    let res;
    try { res = DomainXl.importWorkbook(sheets, S.D, S.lists); if (isLocked()) res = lockMerge(res, S.D, S.lists); } catch (e) { toast(e.message, { kind: "error" }); return; }
    const L = res.log;
    const line = (label, o) => { const bits = Object.entries(o).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`); return [label, bits.length ? bits.join(", ") : "No changes"]; };
    const m = modal({ title: `Import ${file.name}`, size: "lg", body: [
      h("p", { class: "body-01" }, res.total ? `${plural(res.total, "change")} found. Nothing is applied until you choose Apply changes.` : "No changes found compared with the open domain."),
      kvTable([line("Objects", L.objects), line("Sections", L.sections), line("Questions", L.questions), line("List tables", L.lists)]),
      res.warn.length ? alertBox("warning", `${plural(res.warn.length, "row needs", "rows need")} attention`, h("ul", { class: "list" }, res.warn.map(w => h("li", { class: "list-item" }, w)))) : null,
      h("p", { class: "body-01 sb-muted" }, "Rows missing from the workbook are left unchanged.")],
      footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() }), btn("Apply changes", { variant: "primary", disabled: !res.total, onclick: () => {
        m.close(); S.D = res.D; S.lists = res.lists; if (!S.D.objects.some(o => o.id === S.dsel.obj)) S.dsel = { obj: S.D.objects[0]?.id, prop: null };
        if (S.dsel.prop && !curObj()?.props.some(p => p.id === S.dsel.prop)) S.dsel.prop = null;
        regen(); S.unsaved = true; save(); render(); toast(`Applied ${plural(res.total, "change")} from Excel`, { kind: "success" });
      } })] });
  }).catch(e => toast("Couldn't read that workbook", { kind: "error", note: e.message }));
}

/* ---------- scan a document ---------- */
function scanDialog() {
  if (!S.D) return;
  let ctl = null, text = "", fname = "";
  const m = modal({ title: "Scan a document for questions", size: "xl", onclose: () => { if (ctl) ctl.abort(); } });
  const pickFile = h("input", { type: "file", accept: ".docx,.pdf,.txt,.md,.csv", hidden: true, onchange: async e => {
    const f = e.target.files[0]; if (!f) return; fname = f.name; step1(`Reading ${f.name}…`);
    try { text = await docText(f); step2(); } catch (err) { step1(null, err.message || "Couldn't read that file."); }
  } });
  const step1 = (busy, error) => {
    m.setTitle("Scan a document for questions");
    const drop = h("div", { class: "card card-secondary sb-drop", ondragover: e => e.preventDefault(), ondrop: e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) { const dt = new DataTransfer(); dt.items.add(f); pickFile.files = dt.files; pickFile.dispatchEvent(new Event("change")); } } },
      h("div", { class: busy ? "card-body" : "card-body sb-empty sb-empty-md" }, busy ? progress(busy, 50) : [illus("screen-builder-scan-document", 160, { eager: true }), textBlock({ level: "h3", size: "title-01", title: "Choose a proposal form or statement of fact", body: ["Word (.docx), PDF or text. You can also drop the file here."] }), buttonSet(btn("Choose file", { variant: "primary", icon: "fa-regular fa-arrow-up-from-bracket", onclick: () => pickFile.click() }))]));
    m.setBody(h("p", { class: "body-01" }, "Questions are found and suggested for you to review before anything is added."), error ? alertBox("error", error) : null, drop,
      h("p", { class: "body-01 sb-muted" }, "Files are read in your browser. Only Scan with Claude sends the text to Claude."), pickFile);
    m.setFooter(btn("Cancel", { variant: "ghost", onclick: () => m.close() }));
  };
  const step2 = () => {
    m.setTitle(`Scan ${fname}`);
    m.setBody(h("p", { class: "body-01" }, `${plural(text.split(/\n/).filter(x => x.trim()).length, "line")} of text read.`), h("div", { class: "content-group" },
      versatile("Quick scan", "Pattern-based, in your browser. Finds lines that look like questions, options and headings. Fast, but expect to tidy the results.", { icon: "fa-regular fa-magnifying-glass", actions: [btn("Quick scan", { onclick: () => review(quickScan(text), "Quick scan") })] }),
      versatile("Scan with Claude", sampleFn ? "Claude reads the document and suggests sections, questions, types and answer lists. Takes up to a minute." : "Available when Screen Builder runs inside Claude. For now, use Quick scan.", { icon: "fa-solid fa-sparkles", actions: [btn("Scan with Claude", { disabled: !sampleFn, onclick: runClaude })] })));
    m.setFooter(btn("Back", { variant: "ghost", onclick: () => step1() }));
  };
  const runClaude = () => {
    ctl = new AbortController(); m.setTitle("Scanning with Claude");
    m.setBody(h("div", { class: "progress-container" }, h("div", { class: "progress-header" }, h("label", { class: "progress-label" }, "Claude is reading the document. This can take up to a minute.")), h("div", { class: "progress", role: "progressbar", "aria-label": "Scanning" }, h("div", { class: "progress-bar progress-bar-indeterminate" }))));
    m.setFooter(btn("Stop", { onclick: () => { ctl.abort(); step2(); } }));
    claudeScan(text, ctl.signal).then(secs => { ctl = null; review(secs, "Claude"); }).catch(e => {
      ctl = null; if (e && e.name === "AbortError") return;
      step2(); toast({ not_granted: "Claude wasn't allowed for this page", rate_limited: "Claude is busy; try again in a moment" }[e && e.code] || "Claude couldn't scan this document", { kind: "error", note: "Try Quick scan." });
    });
  };
  const review = (secs, how) => {
    const live = S.D.objects.filter(o => !o.deleted), locked = isLocked();
    secs.forEach(s => { s.target = (live.find(o => o.title.toLowerCase() === s.title.toLowerCase()) || {}).id || (locked ? (live[0] || {}).id : "new"); s.questions.forEach(q => { q.client = CLIENT_RX.test(q.text); q.include = !q.client && !q.skip; }); });
    const total = () => secs.reduce((n, s) => n + s.questions.filter(q => q.include).length, 0);
    const add = btn("Add questions", { variant: "primary", onclick: () => { applyScan(secs); m.close(); } });
    const upd = () => { add.querySelector(".button-label").textContent = `Add ${plural(total(), "question")}`; add.disabled = !total(); };
    const typeOpts = Object.entries(Domain.TYPES).filter(([k]) => k !== "info").map(([k, v]) => [k, v.label.replace(" (list table)", "")]);
    const wrap = h("div", { class: "content-group" });
    const rows = () => {
      wrap.replaceChildren(...secs.map(s => h("div", { class: "card" }, h("div", { class: "card-body" },
        h("div", { class: "row g-3" }, h("div", { class: "col-md-7" }, textInput("Section", { value: s.title, onchange: v => { s.title = v; } })),
          h("div", { class: "col-md-5" }, selectInput("Add to", [...(locked ? [] : [["new", "A new screen"]]), ...live.map(o => [o.id, o.title])], { value: s.target, onchange: v => { s.target = v; } }))),
        table([["Include", "col-fit"], "Question", "Type", ["Required", "col-fit"]], s.questions.map(q => h("tr", null,
          h("td", { class: "col-fit" }, h("div", { class: "form-check" }, h("input", { class: "form-check-input", type: "checkbox", checked: q.include, "aria-label": `Include ${q.text}`, onchange: e => { q.include = e.target.checked; upd(); } }))),
          h("td", null, h("div", { class: "response text-input" }, h("input", { class: "form-control", value: q.text, "aria-label": "Question text", onchange: e => { q.text = e.target.value; } })),
            q.client ? h("small", { class: "form-helper" }, "Captured on the platform's Client details screen, so left out by default.") : q.skip ? h("small", { class: "form-helper" }, "Looks like a declaration or signature, so left out by default.") : null,
            q.type === "choice" ? h("div", { class: "response text-input mt-2" }, h("input", { class: "form-control", value: q.options.join(", "), "aria-label": "Answers, separated by commas", placeholder: "Answers, separated by commas", onchange: e => { q.options = e.target.value.split(",").map(x => x.trim()).filter(Boolean); } })) : null),
          h("td", null, selectInput(null, typeOpts, { value: q.type, ariaLabel: "Type", onchange: v => { q.type = v; rows(); } })),
          h("td", { class: "col-fit" }, h("div", { class: "form-check" }, h("input", { class: "form-check-input", type: "checkbox", checked: q.required, "aria-label": "Required", onchange: e => { q.required = e.target.checked; } }))))), { label: `Questions in ${s.title}` })))));
      upd();
    };
    m.setTitle(`Review questions from ${fname}`);
    m.setBody(secs.length ? h("p", { class: "body-01" }, `${how} found ${plural(secs.reduce((n, s) => n + s.questions.length, 0), "question")} in ${plural(secs.length, "section")}. Untick what you don't want, fix wording and types, and choose where each section goes.${locked ? " This version is locked, so questions can only be added to existing screens." : ""}`) : alertBox("warning", "No questions found", "Try the other scan, or a Word version of the document."), wrap);
    m.setFooter(btn("Back", { variant: "ghost", onclick: step2 }), add);
    rows();
  };
  step1();
}
