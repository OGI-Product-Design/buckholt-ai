/* Screen Builder: Lists view. List tables (LIST_*), their items, and SQL. */

function renderLists() {
  const use = listUsage(), all = allListNames();
  const names = all.filter(n => !S.lfilter || n.includes(S.lfilter.toUpperCase()));
  if (!S.lcur || !all.includes(S.lcur)) S.lcur = names[0] || null;
  const filter = textInput("Filter list tables", { value: S.lfilter, id: "sb-lfilter", placeholder: "LIST_…", mono: true, oninput: v => { S.lfilter = v.trim(); renderLists(); const f = $("#sb-lfilter"); f.focus(); f.setSelectionRange(v.length, v.length); } });
  filter.control.setAttribute("data-fk", "lfilter");
  sidebar("List tables",
    [h("div", { class: "sb-side-actions" }, btn("New list", { size: "sm", icon: "fa-regular fa-plus", onclick: () => newList() }), btn("Download SQL", { size: "sm", icon: "fa-regular fa-arrow-down-to-bracket", onclick: downloadAllSql })), filter,
      names.length ? h("ul", { class: "list list-unstyled sb-outline" }, names.map(n => {
        const l = S.lists.get(n), u = use.get(n) || [], errs = l ? listIssues(l).filter(i => i.sev === "error").length : 0;
        return h("li", { class: "sb-outline-item" }, h("button", { type: "button", class: "sb-outline-btn" + (n === S.lcur ? " is-current" : ""), "aria-current": n === S.lcur ? "true" : null, "data-fk": "list-" + n, onclick: () => { S.lcur = n; render({ top: true }); } },
          h("span", { class: "sb-outline-title" }, h("code", { class: "sb-code" }, n)),
          h("span", { class: "sb-outline-meta body-00" }, `${l ? plural(l.items.length, "item") : "In database"} · used by ${u.length}`),
          h("span", { class: "sb-outline-tags" }, l && l.isNew ? tag("New", { sm: true, status: "info" }) : null, errs ? tag(String(errs), { sm: true, status: "error" }) : null)));
      })) : h("p", { class: "body-01 sb-muted" }, S.lfilter ? "No list tables match." : "No list tables yet.")],
    kvList([["List tables", all.length], ["With items here", S.lists.size], ["New", [...S.lists.values()].filter(x => x.isNew).length]]));

  const n = S.lcur;
  if (!n) { mainFrame(h("div", { class: "page-pane" }, h("div", { class: "page-panel" }, emptyState({ art: "screen-builder-no-list-tables", level: "h1", title: "No list tables yet", body: "Create one with New list, then pick it on a Choice question in Design.", actions: [btn("New list", { variant: "primary", icon: "fa-regular fa-plus", onclick: () => newList() })] })))); return; }
  const l = S.lists.get(n), usage = use.get(n) || [];
  const issues = l ? listIssues(l) : [];
  const usedBy = h("div", { class: "page-panel" }, h("h2", { class: "title-02" }, `Used by ${plural(usage.length, "field")}`),
    usage.length ? buttonSet(...usage.map(u => { const o = objByFile(u.screen); const p = o && o.props.find(x => x.name === u.ctl);
      return btn(`${o ? o.title : u.screen} › ${p ? p.label : u.ctl}`, { variant: "ghost", size: "sm", icon: "fa-regular fa-arrow-right", onclick: () => { if (o) { S.dsel = { obj: o.id, prop: p ? p.id : null }; S.dtab = "props"; } enterView("domain"); } }); }))
      : h("p", { class: "body-01 sb-muted" }, "Pick this list on a Choice question in Design."));
  const head = h("div", { class: "page-panel" },
    lockedList(n) ? alertBox("warning", `${n} is live`, "Existing list tables are locked for this version; create a new one for new questions.") : null,
    headingAttach(n, [l ? buttonSet(btn("Rename", { size: "sm", icon: "fa-regular fa-pencil", onclick: () => renameList(l), disabled: lockedList(n) }), l.isNew ? btn("Delete", { size: "sm", danger: true, icon: "fa-regular fa-trash-can", onclick: () => deleteList(l) }) : null) : null],
      { level: "h1", size: "headline-03 sb-break", eyebrow: l && l.isNew ? "New list table" : "List table" }));
  let left;
  if (!l) {
    /* The list's empty state: one message with its drawing and its next step,
       in place of an Alert over two empty cards (Checks, SQL script) that
       had nothing to say until items are added. */
    left = [head, usedBy, h("div", { class: "page-panel" }, emptyState({ md: true, art: "screen-builder-list-items-elsewhere", title: "Its items aren't in Screen Builder",
      body: "Your screens use this list, so it probably already exists in the database. Add its items here to preview the drop-down and script them.",
      actions: [btn("Add items here", { variant: "primary", icon: "fa-regular fa-plus", onclick: () => { ensureList(n).isNew = false; saveLists(); render(); } })] }))];
  } else {
    const b = baseOf(n), lk = lockedList(n);
    const upd = fn => { fn(); saveLists(); render(); };
    const rows = l.items.map((it, i) => h("tr", null,
      h("td", null, h("div", { class: "response text-input" }, h("input", { class: "form-control", value: it.id, maxlength: 8, "aria-label": `ID of item ${i + 1}`, disabled: lk, "data-fk": `li-id-${i}`, onchange: e => upd(() => { const old = it.id; it.id = e.target.value.trim().toUpperCase(); if (l.link.defaultId === old) l.link.defaultId = it.id; }) }))),
      h("td", null, h("div", { class: "response text-input" }, h("input", { class: "form-control", value: it.text, maxlength: 255, "aria-label": `Text of item ${i + 1}`, disabled: lk, "data-fk": `li-tx-${i}`, onchange: e => upd(() => { it.text = e.target.value; }) }))),
      h("td", { class: "col-fit" }, h("div", { class: "form-check" }, h("input", { class: "form-check-input", type: "radio", name: "ldef", checked: l.link.defaultId === it.id, disabled: lk, "aria-label": `Make ${it.id} the default`, onchange: () => upd(() => { l.link.defaultId = it.id; }) }))),
      h("td", { class: "col-fit" }, h("div", { class: "form-check" }, h("input", { class: "form-check-input", type: "checkbox", checked: it.abi, disabled: lk, "aria-label": `${it.id} is an ABI value`, onchange: e => upd(() => { it.abi = e.target.checked; }) }))),
      h("td", { class: "col-fit" }, h("div", { class: "form-check" }, h("input", { class: "form-check-input", type: "checkbox", checked: it.deleted, disabled: lk, "aria-label": `${it.id} is deleted`, onchange: e => upd(() => { it.deleted = e.target.checked; }) }))),
      h("td", { class: "col-fit cell-data-right" }, buttonSet(
        iconBtn("fa-regular fa-arrow-up", `Move ${it.id || "item"} up`, () => upd(() => { l.items.splice(i - 1, 0, l.items.splice(i, 1)[0]); }), { disabled: i === 0 || lk, extra: "btn-sm" }),
        iconBtn("fa-regular fa-trash-can", `Remove ${it.id || "item"}`, () => upd(() => { l.items.splice(i, 1); if (l.link.defaultId === it.id) l.link.defaultId = ""; }), { disabled: lk, danger: true, extra: "btn-sm" })))));
    const paste = textArea("Paste several items", { rows: 5, helper: "One item per line: just the text, or an ID and the text separated by a comma or tab. Example: MRS00001,Mrs", disabled: lk });
    left = [head, usedBy,
      h("div", { class: "page-panel" },
        headingAttach(`Items (${l.items.length})`, [btn("Add item", { size: "sm", icon: "fa-regular fa-plus", disabled: lk, onclick: () => upd(() => { l.items.push({ id: newItemId(l), text: "", deleted: false, abi: false }); }) })], { size: "title-02" }),
        rows.length ? table([`${b}_ID`, `${b}_DEBUG (text)`, ["Default", "col-fit"], ["ABI", "col-fit"], ["Deleted", "col-fit"], ["", "col-fit"]], rows, { label: `Items in ${n}` }) : emptyState({ sm: true, art: "screen-builder-no-items", level: "h3", title: "No items yet", body: "Add them one at a time with Add item, or paste several below." }),
        h("small", { class: "form-helper" }, "IDs are up to 8 characters. New items get a random ID; change it if your list uses a coding scheme."),
        formGroup(null, [paste, buttonSet(btn("Add pasted items", { disabled: lk, onclick: () => upd(() => {
          paste.control.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean).forEach(line => {
            const m = line.match(/^([A-Za-z0-9]{1,8})\s*[,\t]\s*(.+)$/);
            const id = m ? m[1].toUpperCase() : newItemId(l), text = m ? m[2] : line;
            const ex = l.items.find(x => x.id === id); if (ex) ex.text = text; else l.items.push({ id, text, deleted: false, abi: false });
          });
        }) }))], { label: "Paste items" })),
      h("div", { class: "page-panel" }, formGroup(`Availability (${n}_LINK)`, [
        textInput("Product ID", { value: l.link.product, mono: true, maxLength: 32, placeholder: "Blank = NULL", disabled: lk, onchange: v => upd(() => { l.link.product = v.trim(); }) }),
        textInput("Agent ID", { value: l.link.agent, mono: true, maxLength: 32, placeholder: "Blank = NULL", disabled: lk, onchange: v => upd(() => { l.link.agent = v.trim(); }) }),
        textInput("Portfolio key", { value: l.link.portfolio, mono: true, maxLength: 12, placeholder: "Blank = NULL", helper: "Whole number.", disabled: lk, onchange: v => upd(() => { l.link.portfolio = v.trim(); }) })],
        { size: "title-02", intro: "Every active item is linked with these values. Fill in at least one, or the script creates the link table without rows." }))];
  }
  // right: checks and SQL
  const sql = l ? listSql(l) : "";
  const copy = btn("Copy", { size: "sm", icon: "fa-regular fa-copy", onclick: e => copyText(sql, e.currentTarget) });
  /* Checks and SQL sit below the items, side by side: beside them, the items
     table (about 710px) would not fit its column at laptop widths. */
  const checks = h("section", { class: "sb-inspector", "aria-label": "List checks" },
    h("div", { class: "page-panel" },
      h("h2", { class: "title-02" }, "Checks"),
      !l ? h("p", { class: "body-01 sb-muted" }, "Nothing to check until items are added here.")
        : issues.length ? h("ul", { class: "list list-unstyled sb-checks" }, issues.map(i => h("li", { class: "sb-check" }, tag(i.sev === "note" ? "Note" : i.sev === "warning" ? "Warning" : "Error", { sm: true, status: sevStatus[i.sev] }), h("p", { class: "body-01 mb-0" }, i.msg))))
        : alertBox("success", "Ready to script")));
  const right = h("section", { class: "sb-inspector", "aria-label": "SQL script" },
    h("div", { class: "page-panel" },
      h("h2", { class: "title-02" }, "SQL script"),
      l ? [textInput("Database", { value: S.db, mono: true, onchange: v => { S.db = v.trim() || "CAS_HX01_QA"; saveLists(); render(); } }),
        h("p", { class: "body-01" }, "Creates both tables if they don't exist, then inserts or updates each item by ID. Safe to run more than once."),
        buttonSet(copy, btn("Download", { size: "sm", icon: "fa-regular fa-arrow-down-to-bracket", onclick: () => offer(`${n}.zip`, Zip.build([{ name: `${n}.sql`, text: sql }])) })),
        h("pre", { class: "sb-pre", tabindex: "0", "aria-label": `SQL for ${n}` }, sql)] : h("p", { class: "body-01 sb-muted" }, "Add items to this list to generate its SQL.")));
  mainFrame(h("div", { class: "page-pane" }, ...left, l ? h("div", { class: "row g-4" }, h("div", { class: "col-lg-5" }, checks), h("div", { class: "col-lg-7" }, right)) : null));
}

/* ---------- actions ---------- */
function askListName(def, title, done) {
  const inp = textInput("List table name", { value: def || "LIST_", mono: true, helper: "Starts with LIST_; capitals, numbers and underscores.", onenter: () => ok() });
  const err = h("div", { class: "invalid-feedback", role: "alert" });
  inp.append(err);
  const ok = () => {
    const v = inp.control.value.trim().toUpperCase().replace(/\s+/g, "_"), name = v.startsWith("LIST_") ? v : "LIST_" + v;
    if (!LIST_RE.test(name)) { err.textContent = "Use LIST_ followed by capitals, numbers and underscores."; inp.control.classList.add("is-invalid"); return; }
    if (name !== def && allListNames().includes(name)) { err.textContent = `${name} already exists.`; inp.control.classList.add("is-invalid"); return; }
    m.close(); done(name);
  };
  const m = modal({ title, body: [inp], footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() }), btn("Save", { variant: "primary", onclick: ok })] });
  inp.control.setAttribute("data-autofocus", "");
}
function newList(after) {
  askListName("LIST_" + (S.D ? S.D.project.name + "_" : ""), "New list table", name => {
    const l = ensureList(name); l.isNew = true; S.lcur = name; saveLists();
    if (after) after(name); else render();
    toast(`Created ${name}`, { kind: "success" });
  });
}
function renameList(l) { askListName(l.name, `Rename ${l.name}`, name => { if (name === l.name) return; doRename(l, name); }); }
function doRename(l, name) {
  const old = l.name; let fields = 0;
  S.D.objects.forEach(o => o.props.forEach(p => { if (p.list === old) { p.list = name; fields++; } }));
  S.lists.delete(old); l.name = name; S.lists.set(name, l); S.lcur = name; regen(); saveLists(); render();
  toast(fields ? `Renamed to ${name} and updated ${plural(fields, "field")}` : `Renamed to ${name}`, { kind: "success" });
}
function deleteList(l) {
  const use = listUsage().get(l.name) || [];
  if (use.length) { toast(`${l.name} is still used by ${plural(use.length, "field")}. Change those first.`, { kind: "warning" }); return; }
  confirmDanger({ title: `Delete ${l.name}?`, action: "Delete list table", body: `Its ${plural(l.items.length, "item")} and SQL are deleted. It isn't used by any field and isn't live yet.`,
    onconfirm: () => { S.lists.delete(l.name); S.lcur = null; saveLists(); render(); toast(`Deleted ${l.name}`); } });
}
function downloadAllSql() {
  const defined = [...S.lists.values()].filter(l => l.items.length || l.isNew);
  if (!defined.length) { toast("No lists with items to script yet.", { kind: "warning" }); return; }
  const bad = defined.filter(l => listIssues(l).some(i => i.sev === "error"));
  if (bad.length) { toast(`Fix the errors in ${bad.map(b => b.name).join(", ")} first.`, { kind: "error" }); S.lcur = bad[0].name; render(); return; }
  offer(`${S.project}_lists.zip`, Zip.build(defined.map(l => ({ name: `${l.name}.sql`, text: listSql(l) }))));
}
