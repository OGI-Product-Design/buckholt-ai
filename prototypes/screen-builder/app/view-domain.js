/* Screen Builder: Design view. Objects (screens) on the left, the selected
   object's sections and questions in the middle, an inspector on the right. */

const TYPE_LABEL = k => Domain.TYPES[k].label.replace(" (list table)", "");
/* One icon and expressive tone per question type, so a section scans at a glance. */
const TYPE_ICON = { text: ["fa-regular fa-input-text", ""], number: ["fa-regular fa-hashtag", ""], money: ["fa-regular fa-sterling-sign", "quaternary"], date: ["fa-regular fa-calendar-day", "quaternary"],
  yesno: ["fa-regular fa-toggle-on", "secondary"], tick: ["fa-regular fa-square-check", "secondary"], choice: ["fa-regular fa-list", "tertiary"], info: ["fa-regular fa-circle-info", ""] };
const typeIcon = (t, size) => { const [ic, tone] = TYPE_ICON[t] || TYPE_ICON.text; return h("div", { class: `icon-block icon-block-${size || "sm"} expressive-light${tone ? " expressive-" + tone : ""}`, "aria-hidden": "true" }, h("i", { class: ic })); };
const sevStatus = { error: "error", warning: "warning", note: "info" };

/* ---------- sidebar: object outline ---------- */
function renderDomainSide() {
  const kids = f => S.D.objects.filter(o => o.parent === f && (!o.deleted || S.showRemoved)).sort((a, b) => (b.nav - a.nav) || a.order - b.order);
  const rows = [];
  const row = (o, depth) => {
    const errs = domainChecks(o).filter(x => x.sev === "error").length;
    const changed = o.props.some(p => (!p.created && !p.deletedIn && p.type !== "info") || p.deletedIn === "next");
    const on = o.id === (curObj() || {}).id;
    rows.push(h("li", { class: "sb-outline-item", style: `--depth:${depth}` },
      h("button", { type: "button", class: "sb-outline-btn" + (on ? " is-current" : "") + (o.deleted ? " is-removed" : ""), "aria-current": on ? "true" : null, "data-fk": "obj-" + o.id,
        onclick: () => { S.dsel = { obj: o.id, prop: null }; S.dtab = "object"; render({ top: true }); } },
        h("span", { class: "sb-outline-title" }, depth ? h("i", { class: "fa-regular fa-arrow-turn-down-right sb-muted", "aria-hidden": "true" }) : null, h("span", { class: "label-01" }, o.title || o.name)),
        h("span", { class: "sb-outline-meta body-00" }, [o.name, o.instance === "M" ? "repeats" : null, relLabel(o), o.risk ? "risk" : null, o.deleted ? "removed" : null].filter(Boolean).join(" · ")),
        h("span", { class: "sb-outline-tags" }, o.isNew ? tag("New", { sm: true, status: "info" }) : changed ? tag("Changed", { sm: true, status: "info", title: "Has database changes" }) : null, errs ? tag(String(errs), { sm: true, status: "error", title: plural(errs, "error") }) : null))));
    kids(o.file).forEach(k => row(k, depth + 1));
  };
  S.D.objects.filter(o => !o.parent && (!o.deleted || S.showRemoved)).sort((a, b) => (b.nav - a.nav) || a.order - b.order).forEach(o => row(o, 0));
  const ch = S.gen.changes;
  const bits = [ch.newObjects.length && plural(ch.newObjects.length, "new object"), ch.newProps.length && plural(ch.newProps.length, "new field"), ch.deletedProps.length && `${ch.deletedProps.length} removed`, ch.deletedObjects.length && plural(ch.deletedObjects.length, "object") + " removed"].filter(Boolean);
  const src = S.D.project.source;
  sidebar("Objects",
    [h("div", { class: "sb-side-actions" }, btn("Add object", { size: "sm", icon: "fa-regular fa-plus", onclick: addObjectDialog })),
      rows.length ? h("ul", { class: "list list-unstyled sb-outline" }, rows) : h("p", { class: "body-01 sb-muted" }, "No objects yet.")],
    [kvList([
      ["Changes", bits.length ? bits.join(", ") : "No database changes"],
      src ? ["Source", src.kind === "git" ? `Git · ${src.branch}${src.mock ? " (mock-up)" : ""}` : src.kind === "new" ? (src.clonedFrom ? `Cloned from ${src.clonedFrom}` : "New, not built yet") : src.kind === "sample" ? "Built-in sample" : `Local · ${src.path}`] : null]),
      switchInput("Show removed", { small: true, checked: S.showRemoved, onchange: v => { S.showRemoved = v; render(); } })]);
}

/* ---------- main ---------- */
/* Rules can be long, so they are a line of text, not a Tag (Tags don't wrap). */
const ruleLine = text => h("p", { class: "body-01 sb-rule-line mb-0" }, h("i", { class: "fa-regular fa-eye", "aria-hidden": "true" }), " ", text);
function condText(o, conds) { return conds.map(c => { const s = o.props.find(x => x.name === c.prop); const tick = s && s.type === "tick"; return `${s ? s.label : c.prop} is ${tick ? (c.value === "Yes" ? "ticked" : "not ticked") : c.value}`; }).join(" or "); }
function renderDomain() {
  renderDomainSide();
  const o = curObj();
  if (!o) {
    mainFrame(h("div", { class: "page-pane" }, h("div", { class: "page-panel" }, emptyState({ art: "screen-builder-no-screens-yet", level: "h1",
      title: `${S.D.project.name} has no screens yet`, body: "Add screens one at a time, or scan a proposal form to suggest screens and questions for you to review.",
      actions: [btn("Add object", { variant: "primary", icon: "fa-regular fa-plus", onclick: addObjectDialog }), btn("Scan a document", { icon: "fa-solid fa-sparkles", onclick: scanDialog })] }))));
    return;
  }
  const checks = domainChecks(o), errs = checks.filter(c => c.sev === "error").length;
  const head = h("div", { class: "page-panel" },
    isLocked() ? alertBox("warning", `New version ${S.D.lock.base + 1}`, `Everything from version ${S.D.lock.base} is locked. You can add new questions, and new list tables for them.`, [btn("Change", { size: "sm", onclick: askVersionMode })]) : null,
    headingAttach(o.title || o.name, [tagSet(
      o.isNew ? tag("New object", { sm: true, status: "info" }) : null,
      o.instance === "M" ? tag("Repeats", { sm: true }) : null, o.risk ? tag("Risk", { sm: true }) : null,
      lockedObj(o) ? tag("Locked", { sm: true, status: "warning", icon: "fa-solid fa-lock" }) : null,
      errs ? tag(plural(errs, "error"), { sm: true, status: "error" }) : tag("Passes checks", { sm: true, status: "success" }))],
      { level: "h1", size: "headline-03", eyebrow: `${o.name} · ${o.file} · ${relLabel(o)}` }),
    h("div", { class: "grid key-value-grid", style: "--columns: 4;" }, [
      ["Questions", o.props.filter(p => !p.deletedIn && p.type !== "info").length], ["Sections", o.sections.length],
      ["Repeating lists", o.lists.length], ["Database changes", o.props.filter(p => (!p.created && !p.deletedIn && p.type !== "info") || p.deletedIn === "next").length]]
      .map(([k, v]) => h("div", { class: "key-value-item" }, h("div", { class: "key-value key-value-stacked" }, h("span", { class: "key" }, k), h("span", { class: "value headline-01" }, String(v)))))),
    tabs([["questions", "Questions"], ["screen", "Generated screen"]], S.dview, v => { S.dview = v; render(); }, { label: "Object view", prefix: "dview" }));
  const content = S.dview === "screen" ? generatedScreen(o) : questionsPane(o);
  mainFrame(h("div", { class: "row" },
    h("div", { class: "col-xl-7" }, h("div", { class: "page-pane" }, head, content)),
    h("div", { class: "col-xl-5" }, h("aside", { class: "sb-inspector", "aria-label": "Inspector" }, inspector(o, checks)))));
}

function questionsPane(o) {
  const panel = h("div", { class: "page-panel", role: "tabpanel", "aria-labelledby": "dview-questions-tab" });
  o.sections.forEach((s, si) => {
    const props = o.props.filter(p => p.section === s.id && (!p.deletedIn || S.showRemoved));
    const lists = o.lists.filter(l => l.section === s.id), searches = o.searches.filter(q => q.section === s.id);
    const locked = lockedSec(s), empty = !props.length && !lists.length && !searches.length;
    const sid = "sec-" + s.id;
    const card = h("section", { class: "card sb-section", "aria-labelledby": sid }, h("div", { class: "card-body" },
      headingAttach(s.title, [buttonSet(
        iconBtn("fa-regular fa-pencil", `Rename ${s.title}`, () => renameSection(o, s), { disabled: locked, extra: "btn-sm" }),
        iconBtn("fa-regular fa-arrow-up", `Move ${s.title} up`, () => dmut(() => o.sections.splice(si - 1, 0, o.sections.splice(si, 1)[0])), { disabled: si === 0 || locked, extra: "btn-sm" }),
        iconBtn("fa-regular fa-arrow-down", `Move ${s.title} down`, () => dmut(() => o.sections.splice(si + 1, 0, o.sections.splice(si, 1)[0])), { disabled: si === o.sections.length - 1 || locked, extra: "btn-sm" }),
        iconBtn("fa-regular fa-trash-can", empty ? `Delete ${s.title}` : "Only an empty section can be deleted", () => confirmDanger({ title: `Delete ${s.title}?`, action: "Delete section", body: "The section is empty, so nothing else changes.", onconfirm: () => dmut(() => o.sections.splice(si, 1)) }), { disabled: !empty || o.sections.length < 2 || locked, danger: true, extra: "btn-sm" }))],
        { size: "title-02", id: sid, level: "h2",
          body: [s.showWhen.length ? ruleLine(`Shown when ${condText(o, s.showWhen)}`) : null, locked ? tagSet(tag("Locked", { sm: true, status: "warning", icon: "fa-solid fa-lock" })) : null].filter(Boolean) }),
      props.length || lists.length || searches.length ? h("ul", { class: "list list-unstyled sb-qlist", "aria-label": `Questions in ${s.title}` },
        props.map(p => questionRow(o, s, p)),
        searches.map(q => h("li", { class: "sb-qrow is-static" }, h("div", { class: "sb-qmain" }, h("span", { class: "label-02" }, q.searchType || "Search"),
          tagSet(tag("Search", { sm: true })), h("p", { class: "body-00 sb-muted mb-0" }, Object.entries(q.map).filter(([, v]) => v).map(([k, v]) => `${k} → ${(o.props.find(p => p.name === v) || {}).label || v}`).join(", "))))),
        lists.map(l => { const ch = objByFile(l.child); return h("li", { class: "sb-qrow is-static" }, h("div", { class: "sb-qmain" }, h("span", { class: "label-02" }, l.label || (ch ? ch.title : l.child)),
          tagSet(tag("Repeating list", { sm: true, icon: "fa-regular fa-list" }), ch ? null : tag(`${l.child} missing`, { sm: true, status: "error" })),
          ch ? buttonSet(btn(`Open ${ch.title}`, { variant: "ghost", size: "sm", icon: "fa-regular fa-arrow-right", onclick: () => { S.dsel = { obj: ch.id, prop: null }; S.dtab = "object"; render({ top: true }); } })) : null,
          l.showWhen.length ? ruleLine(`Shown when ${condText(o, l.showWhen)}`) : null)); }))
        : emptyState({ sm: true, art: "screen-builder-empty-section", level: "h3", title: "No questions yet", body: "Add the first with Add question, below." }),
      menuButton("Add question", Object.entries(Domain.TYPES).map(([k, v]) => ({ label: v.label, onclick: () => addQuestion(o, s, k) })), { size: "sm" })));
    panel.append(card);
  });
  panel.append(buttonSet(btn("Add section", { icon: "fa-regular fa-plus", onclick: () => dmut(() => o.sections.push({ id: Domain.uid("s"), title: "New section", group: null, showWhen: [] })) })));
  return panel;
}
function questionRow(o, s, p) {
  const sib = o.props.filter(x => x.section === s.id && !x.deletedIn), pos = sib.indexOf(p);
  const swap = d => dmut(() => { const other = sib[pos + d], i = o.props.indexOf(p), j = o.props.indexOf(other); o.props[i] = other; o.props[j] = p; });
  const on = S.dsel.prop === p.id;
  const lk = lockedProp(p);
  return h("li", { class: "sb-qrow" + (on ? " is-current" : "") + (p.deletedIn ? " is-removed" : "") },
    h("button", { type: "button", class: "sb-qmain sb-qbtn", "data-type": p.type, "aria-pressed": String(on), "data-fk": "q-" + p.id, onclick: () => { S.dsel.prop = p.id; S.dtab = "props"; render(); } },
      typeIcon(p.type),
      h("span", { class: "label-02 sb-qlabel" }, p.label || "(no question text)", p.required ? h("span", { class: "sb-req", "aria-label": "required" }, " *") : null),
      tagSet(tag(TYPE_LABEL(p.type), { sm: true }),
        p.hidden ? tag("Hidden on load", { sm: true }) : null,
        !p.created && p.type !== "info" && !p.deletedIn ? tag("New field", { sm: true, status: "info" }) : null,
        lk ? tag("Locked", { sm: true, status: "warning", icon: "fa-solid fa-lock" }) : null,
        p.deletedIn ? tag(p.deletedIn === "next" ? `Removed in v${S.gen.version}` : `Removed in v${p.deletedIn}`, { sm: true, status: "error" }) : null,
        p.grid ? tag("In parent list", { sm: true }) : null),
      p.column || p.list ? h("p", { class: "body-00 sb-ids mb-0" }, p.column ? h("code", { class: "sb-code" }, p.column) : null, p.list ? h("code", { class: "sb-code" }, p.list) : null) : null,
      p.showWhen.length ? ruleLine(`Shown when ${condText(o, p.showWhen)}`) : null),
    p.deletedIn ? null : buttonSet(
      iconBtn("fa-regular fa-arrow-up", `Move ${p.label} up`, () => swap(-1), { disabled: pos <= 0 || lk || lockedProp(sib[pos - 1] || {}), extra: "btn-sm" }),
      iconBtn("fa-regular fa-arrow-down", `Move ${p.label} down`, () => swap(1), { disabled: pos < 0 || pos >= sib.length - 1 || lk || lockedProp(sib[pos + 1] || {}), extra: "btn-sm" })));
}
function addQuestion(o, s, type) {
  let np;
  dmut(() => { np = Domain.newProp(o, type, type === "info" ? "New information text" : "New question", s.id); o.props.push(np); S.dsel.prop = np.id; S.dtab = "props"; });
  setTimeout(() => { const f = $("#p-label"); if (f) { f.focus(); f.select(); } }, 0);
}
function renameSection(o, s) {
  const inp = textInput("Section title", { value: s.title, onenter: () => ok() });
  const ok = () => { const v = inp.control.value.trim(); if (!v) return; m.close(); dmut(() => { s.title = v; }); };
  const m = modal({ title: "Rename section", body: [inp], footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() }), btn("Rename", { variant: "primary", onclick: ok })] });
}

/* ---------- generated .tst preview ---------- */
function generatedScreen(o) {
  const rec = S.screens.get(o.file);
  const panel = h("div", { class: "page-panel", role: "tabpanel", "aria-labelledby": "dview-screen-tab" },
    textBlock({ body: [h("p", { class: "body-01" }, "Laid out automatically from the questions. This is the .tst the old build reads; there is nothing to position by hand.")] }),
    buttonSet(btn("Download this .tst", { icon: "fa-regular fa-arrow-down-to-bracket", disabled: !rec, onclick: () => offer(o.file.replace(/\.tst$/i, "") + ".zip", Zip.build([{ name: o.file, text: rec.original }])) }),
      btn("View .tst", { icon: "fa-regular fa-file-lines", disabled: !rec, onclick: () => viewText(o.file, rec.original) })));
  if (!rec) { panel.append(alertBox("warning", "No screen generated", `${o.file} wasn't supplied, so there is nothing to lay out.`)); return panel; }
  panel.append(h("div", { class: "card sb-wf-card" }, h("div", { class: "card-body" }, legacyScreen(rec.root))));
  return panel;
}
/* A reduced, read-only drawing of a generated .tst: group boxes, labels and
   control outlines at their real positions. It shows layout, not legacy chrome. */
function legacyScreen(root) {
  const W = TST.num(root, "width"), H = TST.num(root, "height");
  const form = h("div", { class: "sb-wf", style: `width:${W}px;height:${H}px`, role: "img", "aria-label": `Generated layout of ${TST.val(root, "text") || "the screen"}, ${W} by ${H} pixels` });
  const draw = (cont, into) => TST.controlsOf(cont).forEach(c => {
    const t = TST.attr(c, "type"), st = `left:${TST.num(c, "left")}px;top:${TST.num(c, "top")}px;width:${TST.num(c, "width")}px;height:${TST.num(c, "height")}px`;
    let el;
    if (t === "GroupBox") { el = h("div", { class: "sb-wf-group", style: st }, h("span", { class: "sb-wf-legend" }, Journey.clean(TST.val(c, "text")))); draw(c, el); }
    else if (t === "WisLabel") el = h("div", { class: "sb-wf-label", style: st }, Journey.clean(TST.val(c, "text")));
    else if (t === "tgsYesNo") el = h("div", { class: "sb-wf-ctl sb-wf-yn", style: st }, "Yes · No");
    else if (t === "WisCheckBox") el = h("div", { class: "sb-wf-label", style: st }, "☐ ", Journey.clean(TST.val(c, "text")));
    else if (t === "WisButton") el = h("div", { class: "sb-wf-ctl sb-wf-btn", style: st }, Journey.clean(TST.val(c, "text")) || "⌕");
    else if (t === "WisListView") el = h("div", { class: "sb-wf-ctl sb-wf-list", style: st }, TST.find(c, x => x.tag === "column").map(col => h("span", null, TST.val(col, "text"))));
    else el = h("div", { class: "sb-wf-ctl", style: st }, t === "WisComboBox" ? (TST.val(c, "listTable") || "") + " ▾" : t === "tgsCurrencyField" ? "£" : t === "WisMaskedBox" ? "__/__/____" : "");
    into.append(el);
  });
  draw(root, form);
  return h("div", { class: "sb-wf-scroll", tabindex: "0", "aria-label": "Generated screen, scrollable" }, h("div", { class: "label-01 sb-wf-cap" }, TST.val(root, "text")), form);
}

/* ---------- inspector ---------- */
function inspector(o, checks) {
  const p = curProp();
  const tabsList = [["props", p ? "Question" : "Object"], ...(p ? [["object", "Object"]] : []), ["checks", "Checks", checks.filter(c => c.sev !== "note").length || null]];
  if (!tabsList.some(t => t[0] === S.dtab)) S.dtab = tabsList[0][0];
  const which = S.dtab === "props" ? (p ? "question" : "object") : S.dtab;
  let body;
  if (which === "checks") body = checksPanel(o, checks);
  else if (which === "question") body = lockedProp(p) ? [alertBox("warning", `Live in version ${S.D.lock.base}`, "Locked for this version."), ...freeze(questionEditor(o, p))] : questionEditor(o, p);
  else body = lockedObj(o) ? [alertBox("warning", `Live in version ${S.D.lock.base}`, "Settings are locked. You can still add questions."), ...freeze(objectEditor(o))] : objectEditor(o);
  return [tabs(tabsList, S.dtab, k => { S.dtab = k; render(); }, { label: "Inspector", prefix: "insp", controls: "sb-insp-body", countNoun: ["to fix or review", "to fix or review"] }),
    h("div", { class: "sb-insp-body", id: "sb-insp-body", role: "tabpanel" }, body)];
}
function freeze(nodes) { nodes.forEach(n => n && n.querySelectorAll && n.querySelectorAll("input,select,textarea,button").forEach(x => { x.disabled = true; })); return nodes; }

function checksPanel(o, list) {
  if (!list.length) return [alertBox("success", "This object passes every check")];
  const all = projectErrors().length;
  return [
    h("p", { class: "body-01" }, all ? `${plural(all, "error")} across the project. Errors stop the build.` : "The rest of the project passes."),
    h("ul", { class: "list list-unstyled sb-checks" }, list.map(c => h("li", { class: "sb-check" },
      tag(c.sev === "note" ? "Note" : c.sev === "warning" ? "Warning" : "Error", { sm: true, status: sevStatus[c.sev] }),
      h("div", null, h("p", { class: "body-01 mb-0" }, c.msg), c.prop ? btn(c.name || "Show question", { variant: "ghost", size: "sm", icon: "fa-regular fa-arrow-right", onclick: () => { S.dsel.prop = c.prop; S.dtab = "props"; render(); } }) : null))))];
}

function questionEditor(o, p) {
  const existing = !!p.created && p.type !== "info";
  const out = [];
  out.push(headingAttach(p.label || "(no question text)", [], { size: "title-02", level: "h2", eyebrow: `${Domain.TYPES[p.type].label}${existing ? ` · in database since v${p.created}` : p.type === "info" ? "" : " · new field"}`, body: [h("code", { class: "sb-code" }, p.name)] }));
  if (p.deletedIn) {
    out.push(alertBox("info", p.deletedIn === "next" ? "Marked removed" : `Removed in version ${p.deletedIn}`, p.deletedIn === "next" ? `It comes off the screen and is marked deleted in the schema for version ${S.gen.version}. The column stays in the database.` : "Kept for the schema history.",
      p.deletedIn === "next" ? [btn("Restore", { size: "sm", onclick: () => dmut(() => { p.deletedIn = null; }) })] : null));
    return out;
  }
  out.push(formGroup("Question", [
    textArea(p.type === "info" ? "Text" : "Question text", { id: "p-label", value: p.label, rows: 2, onchange: v => dmut(() => { p.label = v.replace(/\s+/g, " ").trim(); Domain.renameFromLabel(o, p); }) }),
    p.type !== "info" ? textInput("Help text", { value: p.help, optional: true, helper: "Shown to the person answering, and as call-centre prompts.", onchange: v => dmut(() => { p.help = v; }) }) : null]));
  if (p.type !== "info") {
    const dbc = Domain.dbColumns(o).get(p.id);
    const ref = `${S.proj && S.proj.byFile.get(o.file) ? S.proj.refPath(S.proj.byFile.get(o.file)) : "root." + Journey.entityOf(o.name)}.${p.ref || Journey.fieldOf(p.column || "")}`;
    out.push(formGroup("Data", [
      existing ? kvTable([["Type", Domain.TYPES[p.type].label]]) : selectInput("Type", Object.entries(Domain.TYPES).filter(([k]) => k !== "info").map(([k, v]) => [k, v.label]), { value: p.type, onchange: v => dmut(() => { p.type = v; p.name = p.name.replace(/^(txt|cfd|msk|opt|chk|cbo|lbl)/, Domain.TYPES[v].pfx); p.ctlType = Domain.TYPES[v].ctl; }) }),
      existing ? h("small", { class: "form-helper" }, "The type is fixed once the field is in the database.") : null,
      textInput("Database column", { value: p.column, mono: true, maxLength: 30, onchange: v => dmut(() => { p.column = v.trim().toUpperCase(); p.autoName = false; }),
        helper: dbc && p.column && dbc !== p.column.toUpperCase() ? `Another question on this screen also uses ${p.column}, so the database column is ${dbc}.` : existing ? "Changing it on an existing field points it at a different column." : "Capitals, numbers and underscores, up to 30 characters." }),
      textInput("Journey name", { value: p.ref, mono: true, placeholder: Journey.fieldOf(p.column || "x"), onchange: v => dmut(() => { p.ref = v.trim(); p.autoName = false; }), helper: `Reference: ${ref}` }),
      p.type === "choice" ? listPicker(p) : null,
      checkboxField("Required", "Must be answered", { checked: p.required, onchange: v => dmut(() => { p.required = v; }) }),
      p.type === "text" ? textInput("Maximum length", { type: "number", min: 0, value: p.maxLength || "", onchange: v => dmut(() => { p.maxLength = +v || 0; }) }) : null,
      p.type === "text" ? checkboxField("Multi-line", "Larger text box", { checked: p.multi, onchange: v => dmut(() => { p.multi = v; }) }) : null,
      textInput("Default value", { value: p.def, optional: true, onchange: v => dmut(() => { p.def = v; }) }),
      checkboxField("Hidden on load", "Hide unless a rule shows it", { checked: p.hidden, helper: p.hidden ? "Hidden by legacy FormLoad code; kept in the .tst as it is." : null, onchange: v => dmut(() => { p.hidden = v; }) })]));
  }
  // rules
  const sources = o.props.filter(x => x !== p && !x.deletedIn && ["yesno", "tick"].includes(x.type));
  const ans = (c, v) => { const tick = (sources.find(s => s.name === c.prop) || {}).type === "tick"; return v === "Yes" ? (tick ? "is ticked" : "is Yes") : (tick ? "is not ticked" : "is No"); };
  out.push(formGroup("Show when", [
    ...p.showWhen.map((c, i) => h("div", { class: "row g-2 align-items-end sb-rule" },
      h("div", { class: "col" }, selectInput(i ? "Or when" : "When", (sources.some(s => s.name === c.prop) ? sources : [o.props.find(x => x.name === c.prop) || { name: c.prop, label: c.prop }, ...sources]).map(s => [s.name, s.label]), { value: c.prop, onchange: v => dmut(() => { c.prop = v; }) })),
      h("div", { class: "col-4" }, selectInput("Answer", ["Yes", "No"].map(v => [v, ans(c, v)]), { value: c.value, onchange: v => dmut(() => { c.value = v; }) })),
      h("div", { class: "col-auto" }, iconBtn("fa-regular fa-trash-can", "Remove condition", () => dmut(() => { p.showWhen.splice(i, 1); }), { danger: true })))),
    sources.length ? buttonSet(btn("Add condition", { size: "sm", icon: "fa-regular fa-plus", onclick: () => dmut(() => { p.showWhen.push({ prop: sources[0].name, value: "Yes" }); }) })) : null],
    { intro: sources.length ? "Shown when any of these is true; otherwise switched off." : "Add a Yes/No or tick-box question to this object to use rules." }));
  out.push(formGroup("Placement", [selectInput("Section", o.sections.map(s => [s.id, s.title]), { value: p.section, onchange: v => dmut(() => { p.section = v; }) })]));
  const par = o.parent && objByFile(o.parent);
  if (p.type !== "info" && o.instance === "M" && par && par.lists.some(l => l.child === o.file)) {
    out.push(formGroup(`In the ${par.title} list`, [
      switchInput("Show as a column in the parent's list", { checked: !!p.grid, onchange: v => dmut(() => { p.grid = v ? { heading: p.label.slice(0, 20), width: 100 } : null; }) }),
      p.grid ? textInput("Column heading", { value: p.grid.heading, onchange: v => dmut(() => { p.grid.heading = v; }) }) : null,
      p.grid ? textInput("Column width", { type: "number", value: p.grid.width, suffix: "px", onchange: v => dmut(() => { p.grid.width = +v || 100; }) }) : null]));
  }
  const removable = p.created && p.type !== "info";
  out.push(h("div", { class: "sb-danger-zone" }, buttonSet(btn(removable ? "Remove field" : "Delete question", { danger: true, icon: "fa-regular fa-trash-can", onclick: () => {
    const deps = o.props.filter(x => x.showWhen.some(c => c.prop === p.name) && !x.deletedIn).length + o.sections.filter(s => s.showWhen.some(c => c.prop === p.name)).length;
    if (deps) { toast(`${deps} other question${deps > 1 ? "s depend" : " depends"} on this one. Remove those rules first.`, { kind: "warning" }); return; }
    if (!removable) confirmDanger({ title: `Delete “${p.label}”?`, action: "Delete question", body: "It isn't in the database yet, so it's deleted outright.", onconfirm: () => dmut(() => { o.props.splice(o.props.indexOf(p), 1); S.dsel.prop = null; }) });
    else confirmDanger({ title: `Remove “${p.label}”?`, action: "Remove field", body: [`It comes off the screen and is marked deleted in the schema for version ${S.gen.version}. The column stays in the database.`, "You can restore it until you build."], onconfirm: () => dmut(() => { p.deletedIn = "next"; }) });
  } })), removable ? h("small", { class: "form-helper" }, "Existing fields are soft-deleted: marked deleted in the .tsd, never dropped from the database.") : null));
  return out;
}
function listPicker(p) {
  const names = allListNames();
  const el = selectInput("List table", [["", "(none)"], ...(p.list && !names.includes(p.list) ? [p.list, ...names] : names).map(n => [n, n]), ["__new", "New list table…"]], {
    value: p.list, onchange: (v, e) => { if (v === "__new") { e.target.value = p.list; newList(n => dmut(() => { p.list = n; })); return; } dmut(() => { p.list = v; }); } });
  if (p.list) { const l = S.lists.get(p.list); el.append(buttonSet(btn(l ? `Edit ${plural(l.items.length, "item")}` : "Add items", { variant: "ghost", size: "sm", icon: "fa-regular fa-arrow-right", onclick: () => { S.lcur = p.list; enterView("lists"); } }))); }
  return el;
}

function objectEditor(o) {
  const out = [], others = S.D.objects.filter(x => x !== o && !x.deleted && x.file !== o.file && !isAncestor(o, x));
  const placement = !o.parent ? (o.nav ? "step" : "hidden") : (o.nav ? "inside" : "list");
  out.push(headingAttach(o.title || o.name, [], { size: "title-02", level: "h2", eyebrow: o.isNew ? "New object" : `Object · ${o.file}`, body: [o.isNew ? null : h("code", { class: "sb-code" }, o.name)] }));
  out.push(formGroup("Screen", [
    o.isNew ? textInput("Object name", { value: o.name, mono: true, helper: `Becomes ${o.file}, the USER_ table and the journey reference.`, onchange: v => dmut(() => { o.name = Domain.pascal(v) || o.name; o.file = `frm${o.name}.tst`; }) }) : null,
    textInput("Title", { value: o.title, onchange: v => dmut(() => { o.title = v; o.titleEdited = true; }) }),
    textInput("Description", { value: o.formDesc, placeholder: o.title, helper: "Shown in the project (.tpj).", onchange: v => dmut(() => { o.formDesc = v; }) })]));
  out.push(formGroup("Relationship", [
    selectInput("Parent", [["", "None: top level"], ...others.map(x => [x.file, `${x.title} (${x.name})`])], { value: o.parent, onchange: v => dmut(() => setParent(o, v)) }),
    switchInput("Repeats: more than one can be added", { checked: o.instance === "M", onchange: v => dmut(() => { o.instance = v ? "M" : "S"; if (o.instance === "S" && placement === "list") { o.nav = true; removeParentList(o); } }) }),
    selectInput("Appears as", (o.parent ? [["inside", "A step inside each parent"], ...(o.instance === "M" ? [["list", "A list on the parent's screen"]] : [])] : [["step", "A journey step"], ["hidden", "Not in navigation"]]), { value: placement, onchange: v => dmut(() => setPlacement(o, v)) }),
    placement === "step" ? textInput("Step number", { type: "number", min: 1, value: o.order, onchange: v => dmut(() => { o.order = +v || 0; }) }) : null,
    checkboxField("Required", "At least one must be completed", { checked: o.required, onchange: v => dmut(() => { o.required = v; }) }),
    checkboxField("Risk object", "This is the insured risk", { checked: o.risk, onchange: v => dmut(() => { o.risk = v; }) })]));
  const ch = domainChecks(o);
  out.push(formGroup("Summary", [kvTable([["Questions", o.props.filter(p => !p.deletedIn && p.type !== "info").length], ["Sections", o.sections.length], ["Repeating lists", o.lists.length], ["Errors", ch.filter(c => c.sev === "error").length]])]));
  const hasKids = S.D.objects.some(x => x.parent === o.file && !x.deleted);
  out.push(h("div", { class: "sb-danger-zone" },
    o.deleted ? buttonSet(btn("Restore object", { onclick: () => dmut(() => { o.deleted = false; }) }))
      : buttonSet(btn(o.isNew ? "Delete object" : "Remove object", { danger: true, icon: "fa-regular fa-trash-can", disabled: hasKids, onclick: () => confirmDanger({
        title: `${o.isNew ? "Delete" : "Remove"} ${o.title || o.name}?`, action: o.isNew ? "Delete object" : "Remove object",
        body: o.isNew ? `Nothing is live yet, so ${o.file} and its ${plural(o.props.filter(p => p.type !== "info").length, "question")} are deleted outright.` : [`${o.file} is marked deleted in the project and schema for version ${S.gen.version}. Its table stays in the database.`, "You can restore it until you build."],
        onconfirm: () => dmut(() => { removeParentList(o); if (o.isNew) S.D.objects.splice(S.D.objects.indexOf(o), 1); else o.deleted = true; S.dsel = { obj: (S.D.objects.find(x => !x.deleted) || {}).id, prop: null }; }) }) })),
    h("small", { class: "form-helper" }, hasKids ? "Move or remove its child objects first." : o.isNew ? "Nothing is live yet, so it is deleted outright." : "Marked deleted in the project and schema, never dropped.")));
  return out;
}
