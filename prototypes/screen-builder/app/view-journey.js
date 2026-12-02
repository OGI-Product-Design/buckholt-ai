/* Screen Builder: Journey view. Plays the generated journey JSON the way
   Mobius would ask it, between the two Open GI platform screens, then the
   after-the-quote configuration. Steps on the left, the step in the middle,
   how it was converted on the right. */

const POST_KEY = { risk: "RiskSummary", record: "RecordSummary", amend: "AmendRecord", checklist: "Checklist" };

function jgo(step) { S.jstep = step; S.jerr = {}; S.jcerr = {}; S.jblade = null; render({ top: true }); }

function renderJourney() {
  if (!S.jb) rebuildJourney();
  const list = S.jb.perScreen, n = list.length;
  renderJourneySide(n);
  let body;
  if (S.jstep === -1) body = clientScreen(n);
  else if (S.jstep > n) body = postScreen(POST[S.jstep - n - 1][0], n);
  else if (S.jstep === n) body = quoteScreen(list);
  else if (!n) body = [textBlock({ level: "h1", size: "headline-03", title: "No screens in the journey", body: ["Include at least one step in the list on the left."] })];
  else body = stepScreen(list[S.jstep].screen, S.jstep, n);
  const totalQ = S.jb.mapping.filter(m => m.item && m.item.Type === "question").length;
  const review = S.jb.notes.filter(x => x.sev !== "note").length;
  mainFrame(h("div", { class: "row" },
    h("div", { class: "col-xxl-3 col-xl-3" }, journeyStepper(list, n)),
    h("div", { class: "col-xxl-5 col-xl-9" }, h("div", { class: "page-pane" }, journeyProgress(n),
      h("div", { class: "page-panel" }, alertBox("info", "Preview of the journey Mobius would show", `${plural(n, "step")} · ${totalQ} questions · ${plural(review, "item")} to review across the journey. Answers here are for trying the flow only; nothing is saved or rated.`,
        [btn("Download journey JSON", { size: "sm", icon: "fa-regular fa-arrow-down-to-bracket", onclick: downloadJourney }), btn("Start again", { size: "sm", variant: "ghost", onclick: () => { S.ja = {}; S.jerr = {}; S.jc = null; S.jcerr = {}; jgo(-1); } })])),
      ...[].concat(body))),
    h("div", { class: "col-xxl-4 col-xl-9 offset-xl-3 offset-xxl-0" }, h("aside", { class: "sb-inspector", "aria-label": "Conversion" }, journeyInspector(n)))));
}

/* Journey progress, from documented Buckholt components only. Buckholt lists
   Stepper as "Planned" (no Code & specs; its runtime CSS is pre-release), so
   this is Progress for how far through you are, then a List with the List's
   documented status icons: done is the success check from List's own example,
   the current step a solid circle in the active colour, the rest an outline
   circle, muted (Circle and Circle-solid from the icon catalogue). The state
   is also in text, so colour and icon are not the only carriers. After the
   quote's four screens are a documented level-2 list. */
/* Progress has a 22rem minimum, so it heads the step's own column, not the list's. */
function journeyProgress(n) {
  const at = S.jstep, total = n + 2 + POST.length, pos = at < 0 ? 1 : at + 2;
  return h("div", { class: "page-panel" }, progress("Journey progress", Math.round((pos / total) * 100), `${pos} of ${total}`));
}
function journeyStepper(list, n) {
  const at = S.jstep;
  const item = (label, idx, kids) => {
    const done = idx < at, cur = idx === at;
    const ic = done ? ["text-success", "fa-solid fa-circle-check"] : cur ? ["text-active", "fa-solid fa-circle"] : ["text-muted", "fa-regular fa-circle"];
    return h("li", { class: "list-item", "aria-current": cur ? "step" : null },
      h("span", { class: "list-icon " + ic[0] }, h("i", { class: ic[1], "aria-hidden": "true" })),
      cur ? h("strong", null, label) : label, h("span", { class: "visually-hidden" }, done ? " (done)" : cur ? " (current)" : ""), kids || null);
  };
  return h("nav", { class: "sb-stepper", "aria-label": "Journey steps" },
    h("ul", { class: "list" },
      item("Client details", -1),
      list.map((p, i) => item(p.screen.ScreenTitle, i)),
      item("Quote summary", n),
      h("li", { class: "list-item" }, h("span", { class: "list-icon " + (at > n + POST.length ? "text-success" : at > n ? "text-active" : "text-muted") }, h("i", { class: at > n ? "fa-solid fa-circle" : "fa-regular fa-circle", "aria-hidden": "true" })), "After the quote",
        h("ul", null, POST.map(([, t], i) => item(t, n + 1 + i))))));
}

function renderJourneySide(n) {
  const pr = S.proj, steps = pr ? pr.forms.filter(f => f.nav).sort((a, b) => a.order - b.order) : [];
  const nested = f => { const par = f.parent && pr.byFile.get(f.parent); return par && par.instance === "M" && par.nav ? par : null; };
  const item = (label, meta, step, o = {}) => h("li", { class: "sb-outline-item", style: `--depth:${o.depth || 0}` },
    h("div", { class: "sb-step" }, o.check || h("span", { class: "sb-step-icon", "aria-hidden": "true" }, h("i", { class: o.icon || "fa-regular fa-lock" })),
      h("button", { type: "button", class: "sb-outline-btn" + (S.jstep === step && step != null ? " is-current" : ""), disabled: step == null, "aria-current": S.jstep === step ? "step" : null, "data-fk": "js-" + label, onclick: () => jgo(step) },
        h("span", { class: "sb-outline-title label-01" }, label), h("span", { class: "sb-outline-meta body-00" }, meta))));
  const rows = [item("Client details", "Platform screen · always first", -1)];
  steps.forEach(f => {
    const inc = !S.jexcluded.has(f.file), inside = nested(f);
    const idx = S.jb.perScreen.findIndex(p => p.names.includes(f.file) && (p.name === f.file || inside));
    const kids = pr.kids(f.file).filter(k => !k.nav).map(k => k.name);
    const cb = h("input", { class: "form-check-input", type: "checkbox", checked: inc, "aria-label": `Include ${f.description || f.name} in the journey`, "data-fk": "jinc-" + f.file,
      onchange: e => { if (e.target.checked) S.jexcluded.delete(f.file); else S.jexcluded.add(f.file); save(); rebuildJourney(); render(); } });
    rows.push(item(`${inside ? "" : f.order + ". "}${f.description || f.name}`, [f.instance === "M" ? "repeats" : null, inside ? `inside each ${(inside.description || inside.name).toLowerCase()}` : null, kids.length ? `lists: ${kids.join(", ")}` : null].filter(Boolean).join(" · ") || f.name,
      inc && idx >= 0 && !inside ? idx : null, { depth: inside ? 1 : 0, check: h("div", { class: "form-check" }, cb) }));
  });
  rows.push(item("Quote summary", "Platform screen · always last", n));
  const post = POST.map(([k, t], i) => item(t, postSummary(k), n + 1 + i, { icon: "fa-regular fa-gear" }));
  sidebar("Journey steps",
    [h("ul", { class: "list list-unstyled sb-outline" }, rows), h("h3", { class: "label-01 sb-side-sub" }, "After the quote"), h("ul", { class: "list list-unstyled sb-outline" }, post)],
    h("p", { class: "body-00 sb-muted mb-0" }, `Steps and order come from ${pr ? pr.name : S.project}.tpj. Untick a step to leave it out of the journey file.`));
}

/* ---------- a generated step ---------- */
function stepScreen(scr, step, n) {
  const errs = Object.keys(S.jerr).length;
  const set = (ref, v) => { if (ref) { S.ja[ref] = v; if (S.jerr[ref]) delete S.jerr[ref]; } };
  const content = scr.Repeatable ? repeatScreen(scr) : renderItems(scr.Items, null, set, S.jerr, scr.ScreenId);
  const next = () => {
    const e = scr.Repeatable ? validateRepeat(scr) : validate(scr.Items, null); S.jerr = e;
    if (Object.keys(e).length) { render(); const f = $("#sb-jerr"); if (f) f.focus(); return; }
    jgo(step + 1);
  };
  return [
    h("div", { class: "page-panel" }, textBlock({ level: "h1", size: "headline-03", eyebrow: `Step ${step + 1} of ${n}`, title: scr.ScreenTitle })),
    errs ? h("div", { class: "page-panel", id: "sb-jerr", tabindex: "-1" }, alertBox("error", `Answer ${errs === 1 ? "the highlighted question" : `the ${errs} highlighted questions`} to continue`)) : null,
    h("div", { class: "page-panel sb-journey-form" }, h("form", { class: "form", onsubmit: e => { e.preventDefault(); next(); }, "aria-label": scr.ScreenTitle }, h("div", { class: "form-body" }, content),
      h("div", { class: "form-actions" }, buttonSet(btn(step === n - 1 ? "Get quote" : "Continue", { variant: "primary", onclick: next }), btn("Back", { variant: "ghost", onclick: () => jgo(step - 1) })))))].filter(Boolean);
}

let jq = 0;
function renderQ(item, scope, set, errs) {
  const ref = item.TargetReferenceId, id = "jq_" + (ref || "x" + (jq++)).replace(/\W/g, "_"), v = jval(ref, scope);
  const dis = jdisabled(item, scope), err = errs && ref && errs[ref];
  const o = { id, required: item.IsRequired, disabled: dis, error: err, assist: item.TranscriptText || null };
  const on = (val) => { set(ref, val); render(); };
  switch (item.QuestionType) {
    case "listtable": {
      if (item.RenderListType === "radio" && Array.isArray(item.DataSourceJson) && item.DataSourceJson.length)
        return responseButtons(item.LabelText || "(no label)", item.DataSourceJson.map(x => [String(x.ID), x.Text]), Object.assign(o, { value: v, onchange: on }));
      const list = item.DataSourceList || "", known = list && S.lists.get(list), real = known && known.items.filter(x => !x.deleted && x.id).map(x => ({ ID: x.id, Text: x.text || x.id }));
      const sample = !(Array.isArray(item.DataSourceJson) && item.DataSourceJson.length) && !(real && real.length);
      const opts = !sample ? (Array.isArray(item.DataSourceJson) && item.DataSourceJson.length ? item.DataSourceJson : real) : [1, 2, 3].map(i => ({ ID: `${list || "ITEM"}_${i}`, Text: `Sample option ${i}` }));
      if (!v && known && known.link.defaultId && !(ref in S.ja)) S.ja[ref] = known.link.defaultId;
      return selectInput(item.LabelText || "(no label)", opts.map(x => [x.ID, x.Text]), Object.assign(o, { value: jval(ref, scope) || "", placeholder: "Select…", onchange: on, helper: sample ? `Sample values. The live list comes from ${list || "a list table that isn't set"}.` : null }));
    }
    case "checkbox": {
      const c = checkbox(item.LabelText, { id, checked: !!v, disabled: dis, onchange: x => on(x ? "true" : "") });
      if (err) c.control.classList.add("is-invalid");
      return h("div", { class: "input" }, h("div", { class: "input-label visually-hidden" }, h("label", { class: "form-label" }, item.LabelText)), h("div", { class: "response check-input" }, c), err ? h("div", { class: "invalid-feedback" }, err) : null);
    }
    case "datetime": return textInput(item.LabelText, Object.assign(o, { type: "date", value: v || "", onchange: on }));
    case "moneyfield": return textInput(item.LabelText, Object.assign(o, { prefix: "£", inputmode: "decimal", value: v || "", onchange: on }));
    case "numeric": return textInput(item.LabelText, Object.assign(o, { inputmode: "numeric", value: v || "", onchange: on }));
    default: { const ml = /data-maxLength-Value:(\d+)/.exec(item.DataAttributes || ""); return textInput(item.LabelText || "(no label)", Object.assign(o, { value: v || "", maxLength: ml ? +ml[1] : null, onchange: on })); }
  }
}
function renderItems(items, scope, set, errs, path) {
  const out = [];
  for (const it of items) {
    if (!jvisible(it, scope)) continue;
    if (it.Type === "header") { if (it.LabelText) out.push(h("h2", { class: "title-02 sb-jhead" }, it.LabelText)); continue; }
    if (it.Type === "question") { out.push(renderQ(it, scope, set, errs)); continue; }
    if (it.Type === "postcodesearch") {
      const pcId = "jq" + (jq++), ref = it.PostcodeApiModelReferenceId, err = errs && errs[ref];
      const pcInp = h("input", { type: "text", class: "form-control" + (err ? " is-invalid" : ""), id: pcId, value: jval(ref, scope) || "", onchange: e => { set(ref, e.target.value); render(); } });
      out.push(h("div", { class: "input" }, h("div", { class: "input-label" }, h("label", { for: pcId, class: "form-label" }, it.PostcodeLabelText || "Postcode", it.IsRequired ? [" ", h("small", null, "(required)")] : null)),
        h("div", { class: "input-group" }, h("div", { class: "response text-input" }, pcInp), h("button", { type: "button", class: "btn btn-response", disabled: true }, h("span", { class: "button-label" }, "Find address"))),
        h("small", { class: "form-helper" }, "Address lookup runs on the live platform."), err ? h("div", { class: "invalid-feedback" }, err) : null));
      if (it.HouseApiModelReferenceId) out.push(renderQ({ ...it, Type: "question", QuestionType: "textbox", LabelText: it.LabelText || "House name or number", IsRequired: false, TargetReferenceId: it.HouseApiModelReferenceId }, scope, set, errs));
      out.push(...renderItems(it.Items || [], scope, set, errs, path));
      continue;
    }
    if (it.Type === "bladearrayitem") { out.push(renderBlade(it, scope, set, path)); continue; }
  }
  return out;
}
function renderBlade(it, scope, set, path) {
  const ref = it.TargetReferenceId, rows = jval(ref, scope) || [], key = path + "|" + ref, cols = gridCols(it);
  const ed = S.jblade && S.jblade.key === key ? S.jblade : null;
  const kids = [headingAttach(it.LabelText, [tag(`${rows.length} added`, { sm: true })], { size: "title-02", level: "h3" })];
  if (rows.length) kids.push(table([...cols.map(c => c.GridTitleText && c.RenderInGrid ? c.GridTitleText : c.LabelText), ["", "col-fit"]],
    rows.map((r, i) => h("tr", null, cols.map(c => h("td", null, displayValue(c, r[c.TargetReferenceId]) || "—")),
      h("td", { class: "col-fit cell-data-right" }, buttonSet(
        iconBtn("fa-regular fa-pencil", `Edit row ${i + 1}`, () => { S.jblade = { key, idx: i, draft: { ...r }, errs: {} }; render(); }, { extra: "btn-sm" }),
        iconBtn("fa-regular fa-trash-can", `Remove row ${i + 1}`, () => { const nn = rows.slice(); nn.splice(i, 1); set(ref, nn); render(); }, { danger: true, extra: "btn-sm" }))))), { label: it.LabelText }));
  else if (!ed) kids.push(h("p", { class: "body-01 sb-muted" }, it.EmptyArrayText || "Nothing added yet."));
  if (ed) {
    const dscope = Object.assign(Object.create(null), scope || {}, ed.draft), dset = (r, v) => { ed.draft[r] = v; };
    const saveRow = () => {
      const errs = validate(it.Items || [], Object.assign({}, scope || {}, ed.draft)); ed.errs = errs;
      if (Object.keys(errs).length) { render(); return; }
      const nn = rows.slice(); if (ed.idx < 0) nn.push(ed.draft); else nn[ed.idx] = ed.draft; set(ref, nn); S.jblade = null; render();
    };
    kids.push(h("div", { class: "card card-secondary" }, h("div", { class: "card-body" }, h("div", { class: "form-body" },
      (it.Items || []).length ? renderItems(it.Items || [], dscope, dset, ed.errs, key) : h("p", { class: "body-01" }, "This list has no questions; its child screen wasn't converted.")),
      buttonSet(btn(ed.idx < 0 ? "Add to list" : "Save changes", { onclick: saveRow }), btn("Cancel", { variant: "ghost", onclick: () => { S.jblade = null; render(); } })))));
  } else kids.push(buttonSet(btn(it.AddButtonText || "Add", { icon: "fa-regular fa-plus", onclick: () => { S.jblade = { key, idx: -1, draft: {}, errs: {} }; render(); } })));
  return h("section", { class: "card sb-blade", "aria-label": it.LabelText }, h("div", { class: "card-body" }, ...kids));
}
function repeatScreen(scr) {
  const items = [...scr.Items];
  (scr.Screens || []).forEach(s => { const first = s.Items[0]; if (!(first && first.Type === "header" && first.LabelText === s.ScreenTitle)) items.push(Object.assign(JSON.parse(JSON.stringify(SEED.journey.items.header)), { LabelText: s.ScreenTitle, IsVisible: true })); items.push(...s.Items); });
  const blade = { Type: "bladearrayitem", LabelText: scr.ScreenTitle, TargetReferenceId: scr.TargetReference, Items: items, AddButtonText: `Add ${S.ja[scr.TargetReference]?.length ? "another " : "a "}${scr.ScreenTitle.toLowerCase()}`, EmptyArrayText: scr.RepeatableEmptyMessage, MulitpleDependency: {} };
  const set = (ref, v) => { S.ja[ref] = v; if (S.jerr[ref]) delete S.jerr[ref]; };
  return [h("p", { class: "body-01" }, `Repeats for each ${scr.ScreenTitle.toLowerCase()}${(scr.Screens || []).length ? `, including ${scr.Screens.map(s => s.ScreenTitle).join(", ")}` : ""}. Up to ${scr.RepeatableMaxItems || "20"}.`),
    S.jerr[scr.TargetReference] ? alertBox("error", S.jerr[scr.TargetReference]) : null,
    renderBlade(blade, null, set, scr.ScreenId)];
}
function validateRepeat(scr) {
  const rows = S.ja[scr.TargetReference] || [], e = {};
  if (scr.RepeatableType === "required" && !rows.length) e[scr.TargetReference] = scr.RepeatableRequiredMessage || "Add at least one before you continue.";
  if (S.jblade) e[scr.TargetReference] = "Save or cancel the one you're editing first.";
  return e;
}

/* ---------- platform screens ---------- */
const CLIENT_FIELDS = c => c.kind === "private" ? ["forename", "surname", "dob"] : ["company"];
function clientScreen(n) {
  const c = jc();
  if (!c.start) c.start = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const E = S.jcerr, inp = (label, key, o = {}) => textInput(label, Object.assign({ value: c[key] || "", error: E[key], onchange: v => { c[key] = v; delete E[key]; } }, o));
  const sel = (label, key, opts, o = {}) => selectInput(label, opts.map(x => [x, x]), Object.assign({ value: c[key], onchange: v => { c[key] = v; } }, o));
  const rb = (label, key, opts, o = {}) => responseButtons(label, opts, Object.assign({ value: c[key], onchange: v => { c[key] = v; render(); } }, o));
  const next = () => {
    const e = {}; CLIENT_FIELDS(c).concat(["house", "postcode", "street", "start"]).forEach(k => { if (!String(c[k] || "").trim()) e[k] = "This question must be answered before you can continue"; });
    S.jcerr = e; if (Object.keys(e).length) { render(); return; } jgo(n ? 0 : n);
  };
  const phones = table(["Telephone number", "Type", "Ex-directory?", ["", "col-fit"]], c.phones.map((p, i) => h("tr", null, h("td", null, p.number), h("td", null, p.type), h("td", null, p.exd),
    h("td", { class: "col-fit cell-data-right" }, iconBtn("fa-regular fa-trash-can", `Remove ${p.number}`, () => { c.phones.splice(i, 1); render(); }, { danger: true, extra: "btn-sm" })))), { label: "Telephone numbers" });
  const sec = (title, ...f) => h("section", { class: "page-panel" }, h("h2", { class: "title-02" }, title), h("div", { class: "form-body" }, ...f.flat().filter(Boolean)));
  return [
    h("div", { class: "page-panel" }, headingAttach("Client details", [tag("Platform screen", { sm: true, icon: "fa-solid fa-lock", title: "Owned by Open GI. Customers can't change this screen." })], { level: "h1", size: "headline-03", eyebrow: "Start of every journey", body: ["Captured by Open GI for every product. Your steps follow on from here."] })),
    h("form", { class: "form sb-journey-form", onsubmit: e => { e.preventDefault(); next(); }, "aria-label": "Client details" },
      sec("Personal details",
        rb("Is this a private individual or other?", "kind", [["private", "Private individual"], ["other", "Other"]], { required: true }),
        c.kind === "other" ? inp("Company name", "company", { required: true }) : [
          sel("Title", "title", ["Mr", "Mrs", "Miss", "Ms", "Dr", "Mx"], { required: true }), inp("Forename", "forename", { required: true }), inp("Other initials", "initials", { maxLength: 5 }),
          inp("Surname", "surname", { required: true }), inp("Date of birth", "dob", { type: "date", required: true }),
          rb("Gender", "gender", [["Male", "Male"], ["Female", "Female"], ["Unspecified", "Unspecified"]], { required: true })],
        sel("Credit check consent", "credit", ["Not asked", "Given", "Declined"], { required: true })),
      sec("Contact details", inp("Email address", "email", { type: "email" }), phones,
        buttonSet(btn("Add telephone number", { size: "sm", icon: "fa-regular fa-plus", onclick: () => { c.phones.push({ number: "07700 900" + String(100 + c.phones.length * 7).slice(-3), type: "Landline", exd: "No" }); render(); } }))),
      sec("Address details", inp("House name or number", "house", { required: true }),
        h("div", { class: "input" }, h("div", { class: "input-label" }, h("label", { for: "jc-postcode", class: "form-label" }, "Postcode ", h("small", null, "(required)"))),
          h("div", { class: "input-group" }, h("div", { class: "response text-input" }, h("input", { type: "text", class: "form-control" + (E.postcode ? " is-invalid" : ""), id: "jc-postcode", value: c.postcode || "", onchange: e => { c.postcode = e.target.value; delete E.postcode; } })), h("button", { type: "button", class: "btn btn-response", disabled: true }, h("span", { class: "button-label" }, "Find"))),
          h("small", { class: "form-helper" }, "Address lookup runs on the live platform."), E.postcode ? h("div", { class: "invalid-feedback" }, E.postcode) : null),
        inp("Street", "street", { required: true }), inp("Locality", "locality"), inp("City", "city"), inp("County", "county"),
        sel("Type", "addrType", ["House", "Flat", "Bungalow", "Other"], { required: true }), sel("Status", "status", ["Homeowner", "Tenant", "Landlord", "Other"], { required: true })),
      sec("Cover details", inp("Cover start date", "start", { type: "date", required: true, helper: `Cover ends on ${endDate(c.start) || "N/A"}.` }), inp("Target premium", "target", { prefix: "£", inputmode: "decimal" }),
        rb("Would you like to record business details?", "business", [["Yes", "Yes"], ["No", "No"]])),
      h("div", { class: "form-actions" }, buttonSet(btn("Next", { variant: "primary", onclick: next }))))];
}
function quoteScreen(list) {
  const c = jc(), n = list.length;
  const product = (S.proj && S.proj.description) || S.project;
  const ref = `${(c.surname || c.company || "CLI").slice(0, 3).toUpperCase()}/R/${(c.dob || "").replace(/-/g, "").slice(6, 8)}${(c.dob || "").slice(5, 7)}${(c.dob || "").slice(0, 4)}/0001`;
  const summary = list.map((p, i) => {
    const change = btn("Change", { variant: "ghost", size: "sm", icon: "fa-regular fa-pencil", onclick: () => jgo(i) });
    if (p.screen.Repeatable) { const k = (S.ja[p.screen.TargetReference] || []).length; return h("div", { class: "card" }, h("div", { class: "card-body" }, headingAttach(p.screen.ScreenTitle, [change], { size: "title-01", level: "h3" }), h("p", { class: "body-01 mb-0" }, k ? `${k} added` : "None added yet."))); }
    const qs = flatQs(p.screen.Items).concat(p.screen.Items.filter(x => x.Type === "bladearrayitem")).filter(q => q.Type !== "header" && jvisible(q, null) && (q.TargetReferenceId || q.PostcodeApiModelReferenceId));
    const rows = qs.map(q => { const r = q.Type === "postcodesearch" ? q.PostcodeApiModelReferenceId : q.TargetReferenceId; return [q.Type === "postcodesearch" ? q.PostcodeLabelText : q.LabelText, displayValue(q, S.ja[r])]; }).filter(r => r[1] !== "");
    return h("div", { class: "card" }, h("div", { class: "card-body" }, headingAttach(p.screen.ScreenTitle, [change], { size: "title-01", level: "h3" }), rows.length ? kvTable(rows) : h("p", { class: "body-01 mb-0 sb-muted" }, "Nothing answered yet.")));
  });
  const side = (t, msg) => h("div", { class: "card card-secondary" }, h("div", { class: "card-body" }, h("h3", { class: "title-01" }, t), h("p", { class: "body-01 mb-0" }, msg)));
  return [
    h("div", { class: "page-panel" }, headingAttach("Quote summary", [tag("Platform screen", { sm: true, icon: "fa-solid fa-lock" })], { level: "h1", size: "headline-03", eyebrow: "End of every journey" }),
      kvList([["Client", clientName()], ["Client reference", ref], ["Policy duration", "12 months"], ["Status", "Prospect"], ["Cover", `${fmtDate(c.start) || "N/A"} to ${endDate(c.start) || "N/A"}`]])),
    h("div", { class: "page-panel" }, h("div", { class: "card" }, h("div", { class: "card-body" },
      textBlock({ level: "h2", size: "title-02", title: "Premium and product", body: [h("p", { class: "headline-02 mb-0" }, "£—"), product, h("p", { class: "body-01 sb-muted" }, "Premiums come from rating on the live platform; Screen Builder doesn't rate.")] }),
      buttonSet(btn("Convert to policy", { disabled: true }), btn("Amend risk", { onclick: () => jgo(n ? 0 : -1) }), btn("Select payment plan", { disabled: true }))))),
    h("div", { class: "page-panel" }, h("h2", { class: "title-02" }, `Risk captured in this journey (${plural(n, "step")})`),
      h("div", { class: "card" }, h("div", { class: "card-body" }, h("h3", { class: "title-01" }, "Client details"), kvTable([["Client", clientName()], ["Cover start", fmtDate(c.start)], ["Postcode", c.postcode]]))), ...summary),
    h("div", { class: "page-panel" }, h("div", { class: "row g-3" }, ...[["Excesses", "There are no excesses applied to this policy."], ["Endorsements", "There are no endorsements applied to this policy."], ["Add-ons", "There are no quoted add-ons for this quote."], ["Policy notes", "There are no notes for this policy."]].map(([t, m]) => h("div", { class: "col-md-6" }, side(t, m))))),
    h("div", { class: "page-panel" }, buttonSet(btn("After the quote: configure", { variant: "primary", icon: "fa-regular fa-arrow-right", onclick: () => jgo(n + 1) }), btn("Back", { variant: "ghost", onclick: () => jgo(n - 1) })))];
}

/* ---------- after the quote ---------- */
function propPicker(onPick, filter, label) {
  return selectInput(label || "Add a question from the domain", S.D.objects.filter(o => !o.deleted && (!filter || filter(o))).map(o => ({ group: o.title, options: liveProps(o).map(p => [`${o.file}|${p.name}`, p.label]) })),
    { placeholder: "Choose a question…", value: "", onchange: v => { if (!v) return; const [f, nm] = v.split("|"); onPick(f, nm); } });
}
function postScreen(kind, n) {
  const P = ensurePost(S.D), title = POST.find(x => x[0] === kind)[1];
  const intro = { risk: "Shown alongside the quote: cover dates plus any risk questions you want brokers to confirm or change before converting.",
    record: "The client record page: panels of answers, and grids for repeating objects.", amend: "Screens a broker can use to change non-rating details after the policy is live.",
    checklist: "Questions the broker must complete before the quote can be converted to a policy." }[kind];
  const delRow = (label, fn) => iconBtn("fa-regular fa-trash-can", label, fn, { danger: true, extra: "btn-sm" });
  let body = [];
  if (kind === "risk") {
    const R = P.risk;
    body = [h("div", { class: "page-panel" }, h("h2", { class: "title-02" }, "Platform items"), switchInput("Include the standard cover date items", { checked: R.platform, onchange: v => postMut(() => { R.platform = v; }) }),
        R.platform ? h("ul", { class: "list" }, PT().risk.Questions.map(q => h("li", { class: "list-item" }, q.LabelText === "CoverDateDetails" ? "Cover date details (platform component)" : q.LabelText, " ", h("code", { class: "sb-code" }, q.TargetReferenceId)))) : null),
      h("div", { class: "page-panel" }, h("h2", { class: "title-02" }, `Product questions (${R.items.length})`),
        R.items.length ? table(["Question", "Reference", ["", "col-fit"]], R.items.map((it, i) => h("tr", null, h("td", null, propLabel(it.file, it.name)), h("td", null, h("code", { class: "sb-code" }, journeyItemFor(it.file, it.name)?.TargetReferenceId || "")), h("td", { class: "col-fit cell-data-right" }, delRow(`Remove ${it.name}`, () => postMut(() => R.items.splice(i, 1)))))), { label: "Risk summary questions" }) : null,
        propPicker((f, nm) => postMut(() => { if (!R.items.some(x => x.file === f && x.name === nm)) R.items.push({ file: f, name: nm }); })))];
  } else if (kind === "record") {
    const R = P.record, tp = PT().record.Panels, objs = S.D.objects.filter(o => !o.deleted && o.instance === "M");
    body = [h("div", { class: "page-panel" }, h("h2", { class: "title-02" }, "Platform panels"),
        switchInput(`Client details (${tp[0].Items.length} items)`, { checked: R.client, onchange: v => postMut(() => { R.client = v; }) }),
        switchInput(`Policy details (${tp[1].Items.length} items)`, { checked: R.policy, onchange: v => postMut(() => { R.policy = v; }) })),
      h("div", { class: "page-panel" }, h("h2", { class: "title-02" }, `Product panels (${R.panels.length})`),
        ...R.panels.map((pn, i) => h("div", { class: "card" }, h("div", { class: "card-body" },
          headingAttach(pn.name, [delRow(`Remove panel ${pn.name}`, () => postMut(() => R.panels.splice(i, 1)))], { size: "title-01", level: "h3" }),
          h("div", { class: "row g-3" }, h("div", { class: "col-md-6" }, textInput("Panel name", { value: pn.name, onchange: v => postMut(() => { pn.name = v.trim() || pn.name; }) })),
            h("div", { class: "col-md-6" }, selectInput("Panel type", [["panel", "Panel of answers"], ["grid", "Grid of a repeating object"]], { value: pn.kind, onchange: v => postMut(() => { pn.kind = v; if (v === "grid" && !pn.object) pn.object = (objs[0] || {}).file || ""; }) }))),
          pn.kind === "grid" ? selectInput("Repeating object", objs.map(o => [o.file, `${o.title} (${objRef(o.file)})`]), { value: pn.object, onchange: v => postMut(() => { pn.object = v; pn.items = pn.items.filter(it => it.file === v); }) }) : null,
          pn.items.length ? table(["Label", "Question", ["£", "col-fit"], ["", "col-fit"]], pn.items.map((it, j) => h("tr", null,
            h("td", null, h("div", { class: "response text-input" }, h("input", { class: "form-control", value: it.label, "aria-label": "Label", onchange: e => postMut(() => { it.label = e.target.value; }) }))),
            h("td", null, propLabel(it.file, it.name)),
            h("td", { class: "col-fit" }, h("div", { class: "form-check" }, h("input", { class: "form-check-input", type: "checkbox", checked: !!it.money, "aria-label": `Show ${it.label} as money`, onchange: e => postMut(() => { it.money = e.target.checked; }) }))),
            h("td", { class: "col-fit cell-data-right" }, delRow(`Remove ${it.label}`, () => postMut(() => pn.items.splice(j, 1)))))), { label: `Items in ${pn.name}` }) : null,
          propPicker((f, nm) => postMut(() => { const o = objByFile(f), p = o.props.find(x => x.name === nm); pn.items.push({ file: f, name: nm, label: p.label.replace(/\?$/, ""), money: p.type === "money" }); }), pn.kind === "grid" ? (o => o.file === pn.object) : null)))),
        buttonSet(btn("Add panel", { icon: "fa-regular fa-plus", onclick: () => postMut(() => R.panels.push({ id: pid(), name: "Risk details", kind: "panel", object: "", items: [] })) }),
          btn("Add grid", { icon: "fa-regular fa-plus", onclick: () => postMut(() => { const o = objs.find(x => x.risk) || objs[0]; R.panels.push({ id: pid(), name: o ? o.title : "Items", kind: "grid", object: o ? o.file : "", items: o ? (liveProps(o).some(p => p.grid) ? liveProps(o).filter(p => p.grid) : liveProps(o)).slice(0, 4).map(p => ({ file: o.file, name: p.name, label: p.label.replace(/\?$/, ""), money: p.type === "money" })) : [] }); }) })))];
  } else if (kind === "amend") {
    const A = P.amend;
    body = [h("div", { class: "page-panel" }, h("h2", { class: "title-02" }, "Platform screens"), ...PT().amend.Screens.map((s, i) => switchInput(`${s.ScreenTitle} (${plural(flatQs(s.Items).filter(x => x.Type === "question").length, "question")})`, { checked: A.platform[i] !== false, onchange: v => postMut(() => { A.platform[i] = v; }) }))),
      h("div", { class: "page-panel" }, h("h2", { class: "title-02" }, `Product screens (${A.screens.length})`),
        ...A.screens.map((sc, i) => { const o = objByFile(sc.object); return h("div", { class: "card" }, h("div", { class: "card-body" },
          headingAttach(sc.title, [delRow(`Remove ${sc.title}`, () => postMut(() => A.screens.splice(i, 1)))], { size: "title-01", level: "h3", eyebrow: o ? o.title : sc.object }),
          textInput("Screen title", { value: sc.title, onchange: v => postMut(() => { sc.title = v.trim() || sc.title; }) }),
          o ? h("div", { class: "input" }, h("div", { class: "input-label" }, h("span", { class: "form-label" }, "Questions on this screen")), h("div", { class: "response check-input sb-cols" }, liveProps(o).map(p => checkbox(p.label, { checked: sc.props.includes(p.name), onchange: v => postMut(() => { if (v) sc.props.push(p.name); else sc.props = sc.props.filter(x => x !== p.name); }) }))))
            : alertBox("error", "Object missing"))); }),
        selectInput("Add a screen for an object", S.D.objects.filter(o => !o.deleted).map(o => [o.file, o.title]), { placeholder: "Choose an object…", value: "", onchange: f => { if (!f) return; const o = objByFile(f); postMut(() => A.screens.push({ id: pid(), title: `Amend ${o.title.toLowerCase()}`, object: f, props: [] })); } }),
        h("small", { class: "form-helper" }, "Pick only non-rating questions: changes here don't re-rate the policy."))];
  } else {
    const C = P.checklist;
    body = [h("div", { class: "page-panel" }, h("h2", { class: "title-02" }, `Checklist questions (${C.items.length})`),
      C.items.length ? table(["Question", "Type", "Reference", ["Required", "col-fit"], ["", "col-fit"]], C.items.map((it, i) => h("tr", null,
        h("td", null, h("div", { class: "response text-input" }, h("input", { class: "form-control", value: it.label, "aria-label": "Question", onchange: e => postMut(() => { it.label = e.target.value; }) }))),
        h("td", null, selectInput(null, [["text", "Text"], ["tick", "Tick box"], ["yesno", "Yes/No"]], { value: it.type, ariaLabel: "Type", onchange: v => postMut(() => { it.type = v; }) })),
        h("td", null, h("div", { class: "response text-input" }, h("input", { class: "form-control", value: it.key, "aria-label": "Reference", onchange: e => postMut(() => { it.key = e.target.value.trim() || it.key; }) }))),
        h("td", { class: "col-fit" }, h("div", { class: "form-check" }, h("input", { class: "form-check-input", type: "checkbox", checked: it.required, "aria-label": `${it.label} is required`, onchange: e => postMut(() => { it.required = e.target.checked; }) }))),
        h("td", { class: "col-fit cell-data-right" }, delRow(`Remove ${it.label}`, () => postMut(() => C.items.splice(i, 1)))))), { label: "Checklist questions" }) : null,
      buttonSet(btn("Add checklist question", { icon: "fa-regular fa-plus", onclick: () => postMut(() => C.items.push({ id: pid(), label: "Documents checked", type: "tick", key: "documentsChecked" + (C.items.length + 1), required: true })) })))];
  }
  return [h("div", { class: "page-panel" }, headingAttach(title, [tag("Configured per product", { sm: true })], { level: "h1", size: "headline-03", eyebrow: "After the quote", body: [intro] })), ...body,
    h("div", { class: "page-panel" }, buttonSet(S.jstep < n + POST.length ? btn("Next", { variant: "primary", onclick: () => jgo(S.jstep + 1) }) : null, btn("Back", { variant: "ghost", onclick: () => jgo(S.jstep - 1) })))];
}

/* ---------- right: mapping, JSON, conversion notes ---------- */
function journeyInspector(n) {
  const p = S.jb.perScreen[S.jstep];
  if (S.jstep > n) {
    const k = POST[S.jstep - n - 1], key = POST_KEY[k[0]], txt = JSON.stringify(S.jb.product[key], null, 2);
    return [h("h2", { class: "title-02" }, "JSON"), h("p", { class: "body-01" }, `${key}, as it appears in the downloaded journey file.`), buttonSet(btn("Copy", { size: "sm", icon: "fa-regular fa-copy", onclick: e => copyText(txt, e.currentTarget) })), h("pre", { class: "sb-pre", tabindex: "0", "aria-label": `${key} JSON` }, txt)];
  }
  if (!p) return [h("h2", { class: "title-02" }, "About this screen"), textBlock({ body: [S.jstep === -1 ? "Client details is an Open GI platform screen. It starts every journey and can't be changed by customers, so it isn't in the generated journey JSON." : "Quote summary is an Open GI platform screen. It ends every journey and shows the rated quotes, so it isn't in the generated journey JSON.", "Customers build the steps between these two."] })];
  const notes = S.jb.notes.filter(x => p.names.includes(x.screen));
  const rows = S.jb.mapping.filter(m => p.names.includes(m.screen));
  const describe = it => !it ? "Not converted" : it.Type === "question" ? `${it.QuestionType}${it.RenderListType ? " (" + it.RenderListType + ")" : ""}` : it.Type;
  const nv = notes.filter(x => x.sev !== "note").length;
  let body;
  if (S.jtab === "json") { const txt = JSON.stringify(p.screen, null, 2); body = [h("p", { class: "body-01" }, `${p.screen.ScreenTitle}, as it appears in the downloaded journey file.`), buttonSet(btn("Copy", { size: "sm", icon: "fa-regular fa-copy", onclick: e => copyText(txt, e.currentTarget) })), h("pre", { class: "sb-pre", tabindex: "0", "aria-label": "Screen JSON" }, txt)]; }
  else if (S.jtab === "notes") body = notes.length ? [h("p", { class: "body-01" }, `${plural(nv, "item")} to rebuild or fix, ${plural(notes.length - nv, "note")}.`), h("ul", { class: "list list-unstyled sb-checks" }, notes.map(x => h("li", { class: "sb-check" }, tag(x.sev === "note" ? "Note" : x.sev === "warning" ? "Rebuild" : "Error", { sm: true, status: sevStatus[x.sev] }), h("div", null, h("p", { class: "body-01 mb-0" }, (x.screen !== p.name ? `${x.screen.replace(/\.tst$/i, "")}: ` : "") + x.msg), x.ctl ? h("code", { class: "sb-code" }, x.ctl) : null))))] : [alertBox("success", "Converted cleanly")];
  else body = [h("p", { class: "body-01" }, "How each designer control became a journey item."), table(["Control", "Became"], rows.map(m => h("tr", null,
    h("td", null, h("code", { class: "sb-code" }, m.ctl), m.note ? h("span", { class: "data-secondary" }, m.note) : null),
    h("td", null, describe(m.item), m.item && m.item.LabelText ? h("span", { class: "data-secondary" }, m.item.LabelText) : null,
      m.item && (m.item.TargetReferenceId || m.item.PostcodeApiModelReferenceId) ? h("span", { class: "data-secondary" }, h("code", { class: "sb-code" }, m.item.TargetReferenceId || m.item.PostcodeApiModelReferenceId)) : null))), { label: "Mapping" })];
  return [tabs([["map", "Mapping"], ["notes", "Review"], ["json", "JSON"]], S.jtab, k => { S.jtab = k; render(); }, { label: "Conversion", prefix: "jtab" }), h("div", { class: "sb-insp-body", role: "tabpanel" }, body)];
}
function downloadJourney() { rebuildJourney(); offer(`${S.project}_journey.json`, new Blob([JSON.stringify(S.jb.product)], { type: "application/json" })); }
