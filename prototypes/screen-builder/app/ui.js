/* Screen Builder: Buckholt component builders.

   Every builder returns the DOM that the component's Code & specs page
   documents (components/<name>/examples.html). Application additions (ids,
   aria-*, event handlers) are added on top, never instead of the documented
   structure. Nothing here is Buckholt guidance: see ../PROTOTYPE.md.
*/
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* h(tag, props, ...children): small DOM builder. */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v;
    else if (k === "dataset") Object.assign(el.dataset, v);
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "value" || k === "checked" || k === "selected" || k === "indeterminate") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
  return el;
}
/* Ids are deterministic within a render (reset each time) so focus can be put
   back by id; anything built outside a render (dialogs) gets its own prefix. */
let _uid = 0, _uidPrefix = "d0", _uidGen = 0;
const uid = p => `${_uidPrefix}-${p || "sb"}-${++_uid}`;
const icon = cls => h("i", { class: cls, "aria-hidden": "true" });

/* ---------- Button (components/button) ---------- */
function btn(label, o = {}) {
  const cls = ["btn", o.variant ? "btn-" + o.variant : "btn-secondary", o.danger && "btn-danger", o.size && "btn-" + o.size, o.extra].filter(Boolean).join(" ");
  const b = h("button", { type: "button", class: cls, disabled: o.disabled, onclick: o.onclick, id: o.id, "aria-label": o.ariaLabel, "aria-describedby": o.describedby },
    o.icon ? h("div", { class: "btn-icon" }, icon(o.icon)) : null,
    label ? h("span", { class: "button-label" }, label) : null);
  if (!label) tip(b, o.ariaLabel);
  return b;
}
/* Icon-only button: accessible name plus the documented Tooltip treatment. */
const iconBtn = (iconCls, label, onclick, o = {}) => btn(null, Object.assign({ variant: "ghost", icon: iconCls, ariaLabel: label, onclick }, o));
const buttonSet = (...b) => h("div", { class: "button-set" }, ...b);

/* ---------- Tooltip (components/tooltip): Bootstrap tooltip, delegated ---------- */
function tip(el, text) { if (text) { el.setAttribute("data-bs-toggle", "tooltip"); el.setAttribute("data-bs-title", text); } return el; }

/* ---------- Form inputs (text-input, select, text-area, checkbox, radio, switch, response-button, input-group) ---------- */
function inputLabel(id, label, o) {
  return h("div", { class: "input-label" },
    h("label", { for: id, class: "form-label" }, label, o.required ? [" ", h("small", null, "(required)")] : null, o.optional ? [" ", h("small", null, "(optional)")] : null),
    o.assist ? h("small", { class: "form-helper" }, o.assist) : null);
}
function helperAndError(o) {
  return [o.helper ? h("small", { class: "form-helper" }, o.helper) : null, o.error ? h("div", { class: "invalid-feedback" }, o.error) : null];
}
function textInput(label, o = {}) {
  const id = o.id || uid("ti");
  const inp = h("input", { type: o.type || "text", class: "form-control" + (o.error ? " is-invalid" : ""), id, value: o.value ?? "", placeholder: o.placeholder, maxlength: o.maxLength, min: o.min, inputmode: o.inputmode, readonly: o.readonly, disabled: o.disabled, autocomplete: o.autocomplete || "off", "aria-describedby": o.describedby, spellcheck: o.mono ? "false" : null });
  if (o.onchange) inp.addEventListener("change", e => o.onchange(e.target.value, e));
  if (o.oninput) inp.addEventListener("input", e => o.oninput(e.target.value, e));
  if (o.onenter) inp.addEventListener("keydown", e => { if (e.key === "Enter") o.onenter(e); });
  const resp = o.prefix || o.suffix
    ? h("div", { class: "input-group" }, o.prefix ? h("span", { class: "input-group-text" }, o.prefix) : null, h("div", { class: "response text-input" }, inp), o.suffix ? h("span", { class: "input-group-text" }, o.suffix) : null)
    : h("div", { class: "response text-input" }, inp);
  const el = h("div", { class: "input" + (o.disabled ? " disabled" : "") }, inputLabel(id, label, o), resp, ...helperAndError(o));
  el.control = inp; return el;
}
function textArea(label, o = {}) {
  const id = o.id || uid("ta");
  const ta = h("textarea", { class: "form-control" + (o.error ? " is-invalid" : ""), id, rows: o.rows || 3, maxlength: o.maxLength, disabled: o.disabled, readonly: o.readonly, spellcheck: o.spellcheck });
  ta.value = o.value ?? "";
  if (o.onchange) ta.addEventListener("change", e => o.onchange(e.target.value, e));
  const el = h("div", { class: "input" }, inputLabel(id, label, o), h("div", { class: "response textarea-input" }, ta), ...helperAndError(o));
  el.control = ta; return el;
}
/* options: [[value, text]] or [{value, text, group}] */
function selectInput(label, options, o = {}) {
  const id = o.id || uid("sel");
  const opt = ([v, t]) => h("option", { value: v, selected: String(v) === String(o.value ?? "") }, t);
  const kids = [];
  if (o.placeholder != null) kids.push(h("option", { value: "", disabled: o.placeholderDisabled !== false, selected: !o.value }, o.placeholder));
  options.forEach(x => {
    if (x && x.group) kids.push(h("optgroup", { label: x.group }, x.options.map(opt)));
    else kids.push(opt(x));
  });
  const sel = h("select", { class: "form-select" + (o.readonly ? " readonly" : "") + (o.error ? " is-invalid" : ""), id, disabled: o.disabled || o.readonly, "aria-describedby": o.describedby }, kids);
  if (o.onchange) sel.addEventListener("change", e => o.onchange(e.target.value, e));
  const el = label === null ? h("div", { class: "response select-input" }, sel)
    : h("div", { class: "input" + (o.disabled ? " disabled" : "") }, o.hiddenLabel ? h("div", { class: "input-label visually-hidden" }, h("label", { for: id, class: "form-label" }, label)) : inputLabel(id, label, o), h("div", { class: "response select-input" }, sel), ...helperAndError(o));
  if (label === null && o.ariaLabel) sel.setAttribute("aria-label", o.ariaLabel);
  el.control = sel; return el;
}
function checkbox(label, o = {}) {
  const id = o.id || uid("cb");
  const inp = h("input", { class: "form-check-input", type: "checkbox", value: "", id, checked: !!o.checked, disabled: o.disabled, "aria-describedby": o.describedby });
  if (o.onchange) inp.addEventListener("change", e => o.onchange(e.target.checked, e));
  const el = h("div", { class: "form-check" }, inp, h("label", { class: "form-check-label", for: id }, label));
  el.control = inp; return el;
}
/* A labelled group holding one checkbox: the documented checkbox group input. */
function checkboxField(groupLabel, label, o = {}) {
  const c = checkbox(label, o);
  const el = h("div", { class: "input" + (o.disabled ? " disabled" : "") }, h("div", { class: "input-label" }, h("label", { for: c.control.id, class: "form-label" }, groupLabel)), h("div", { class: "response check-input" }, c), ...helperAndError(o));
  el.control = c.control; return el;
}
function switchInput(label, o = {}) {
  const id = o.id || uid("sw");
  const inp = h("input", { class: "form-check-input", type: "checkbox", role: "switch", id, checked: !!o.checked, disabled: o.disabled });
  if (o.onchange) inp.addEventListener("change", e => o.onchange(e.target.checked, e));
  const el = h("div", { class: "form-check form-switch" + (o.small ? " form-switch-sm" : "") }, inp, h("div", { class: "input-label" }, h("label", { class: "form-check-label", for: id }, label), o.helper ? h("small", { class: "form-helper" }, o.helper) : null));
  el.control = inp; return el;
}
function radioGroup(label, options, o = {}) {
  const name = o.name || uid("rg"), gid = uid("rgl");
  const el = h("div", { class: "input", role: "radiogroup", "aria-labelledby": gid },
    h("div", { class: "input-label" }, h("label", { id: gid, class: "form-label" }, label, o.required ? [" ", h("small", null, "(required)")] : null)),
    h("div", { class: "response check-input" }, options.map(([v, t, hint]) => {
      const id = uid("r");
      const inp = h("input", { class: "form-check-input", type: "radio", name, id, value: v, checked: String(o.value) === String(v), disabled: o.disabled });
      if (o.onchange) inp.addEventListener("change", () => o.onchange(v));
      return h("div", { class: "form-check" }, inp, h("label", { class: "form-check-label", for: id }, t, hint ? h("small", { class: "form-helper d-block" }, hint) : null));
    })), ...helperAndError(o));
  return el;
}
function responseButtons(label, options, o = {}) {
  const name = o.name || uid("rb"), gid = uid("rbl");
  return h("div", { class: "input", role: "radiogroup", "aria-labelledby": gid },
    h("div", { class: "input-label" }, h("label", { id: gid, class: "form-label" }, label, o.required ? [" ", h("small", null, "(required)")] : null), o.assist ? h("small", { class: "form-helper" }, o.assist) : null),
    h("div", { class: "response response-btn-input" }, options.flatMap(([v, t]) => {
      const id = uid("rbo");
      const inp = h("input", { type: "radio", class: "btn-check", name, id, checked: String(o.value) === String(v), disabled: o.disabled });
      if (o.onchange) inp.addEventListener("change", () => o.onchange(v));
      return [inp, h("label", { class: "btn btn-response", for: id }, t)];
    })), ...helperAndError(o));
}

/* ---------- Tag (components/tag) ---------- */
function tag(label, o = {}) {
  const cls = ["tag", o.sm && "tag-sm", o.status && "tag-status tag-status-" + o.status, o.expressive && "expressive-light" + (o.expressive === true ? "" : " expressive-" + o.expressive)].filter(Boolean).join(" ");
  return h("span", { class: cls, title: o.title }, o.icon ? h("span", { class: "icon" }, h("i", { class: o.icon })) : null, h("span", { class: "tag-label" }, label));
}
const tagSet = (...t) => h("div", { class: "tag-set" }, ...t);

/* ---------- Alert (components/alert) ---------- */
const STATUS_ICON = { info: "fa-solid fa-circle-info", success: "fa-solid fa-circle-info", warning: "fa-solid fa-triangle-exclamation", error: "fa-solid fa-circle-exclamation" };
function alertBox(kind, message, note, actions) {
  return h("div", { class: "alert" + (kind ? " alert-" + kind : ""), role: kind === "error" ? "alert" : "status" },
    h("div", { class: "alert-content" },
      kind ? h("span", { class: "alert-icon" }, icon(STATUS_ICON[kind])) : null,
      h("div", { class: "alert-body" },
        h("div", { class: "alert-message" }, h("h6", null, message)),
        note ? h("div", { class: "alert-note" }, note) : null,
        actions && actions.length ? h("div", { class: "alert-contextbar" }, actions.length === 1 ? actions[0] : h("div", { class: "button-set" }, ...actions)) : null)));
}

/* ---------- Text block (components/text-block) ---------- */
function textBlock(o) {
  const H = o.level || "h2";
  return h("div", { class: "text-block" }, o.eyebrow ? h("span", { class: "eyebrow" }, o.eyebrow) : null, o.title ? h(H, { class: o.size || "headline-03", id: o.id }, o.title) : null, ...(o.body || []).map(p => typeof p === "string" ? h("p", null, p) : p));
}

/* ---------- Key-value pair (components/key-value-pair) ---------- */
const kv = (k, v) => h("div", { class: "key-value" }, h("span", { class: "key" }, k), h("span", { class: "value" }, v));
const kvTable = rows => h("div", { class: "key-value-table" }, rows.filter(Boolean).map(([k, v]) => kv(k, v)));
const kvList = rows => h("div", { class: "key-value-list" }, rows.filter(Boolean).map(([k, v]) => kv(k, v)));

/* ---------- Table (components/table) ---------- */
function table(heads, rows, o = {}) {
  return h("div", { class: "table-container" }, h("div", { class: "table-content" },
    h("table", { class: "table" + (o.simple ? " no-italics simple_table" : " no-italics"), "aria-label": o.label },
      h("thead", null, h("tr", null, heads.map(x => { const [t, c] = Array.isArray(x) ? x : [x, ""]; return h("th", { scope: "col", class: c || null }, h("div", { class: "table-header-label" }, t)); }))),
      h("tbody", null, h("tr", { class: "table-gap" }, h("td", { colspan: "100%" })), rows))));
}

/* ---------- Progress (components/progress-bar) ---------- */
function progress(label, pct, note) {
  const id = uid("pg");
  return h("div", { class: "progress-container" },
    h("div", { class: "progress-header" }, h("label", { for: id, class: "progress-label" }, label), note ? h("span", { class: "progress-note" }, note) : null),
    h("div", { id, class: "progress", role: "progressbar", "aria-label": label, "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100 }, h("div", { class: "progress-bar", style: `width: ${pct}%` })));
}

/* ---------- Versa-tile (components/versa-tile) ---------- */
function versatile(label, text, o = {}) {
  return h("div", { class: "versatile" + (o.extra ? " " + o.extra : "") },
    h("div", { class: "versatile-content" },
      h("div", { class: "versatile-body" }, o.icon ? h("div", { class: "icon-block" }, h("i", { class: o.icon })) : null,
        h("div", { class: "versatile-meta" }, h("div", { class: "versatile-label" }, label), text ? h("p", { class: "versatile-text" }, text) : null)),
      o.actions ? h("div", { class: "versatile-actions" }, h("div", { class: "button-set" }, ...o.actions)) : null));
}

/* ---------- Menu button (components/menu-button + menu) ---------- */
/* items: [{label, icon, onclick, danger, disabled}] | {divider:true} | {header:"…"} */
function menuButton(label, items, o = {}) {
  const toggle = h("button", { type: "button", class: `btn btn-${o.variant || "secondary"} menu-toggle` + (o.size ? " btn-" + o.size : ""), "data-bs-toggle": "dropdown", "aria-expanded": "false", "aria-label": label ? null : o.ariaLabel },
    o.icon ? h("div", { class: "btn-icon" }, icon(o.icon)) : null,
    label ? h("span", { class: "button-label" }, label) : null,
    label ? h("div", { class: "btn-icon" }, icon("fa-solid fa-caret-down")) : null);
  if (!label) tip(toggle, o.ariaLabel);
  const body = h("ul", { class: "menu-body", role: "menu" }, items.filter(Boolean).map(it => {
    if (it.divider) return h("li", null, h("hr", { class: "menu-divider" }));
    if (it.header) return h("li", null, h("h6", { class: "menu-section-header" }, it.header));
    return h("li", null, h("button", { class: "menu-item" + (it.danger ? " menu-item-danger" : ""), type: "button", role: "menuitem", disabled: it.disabled, onclick: it.onclick }, it.icon ? h("i", { class: it.icon }) : null, it.label));
  }));
  return h("div", { class: "menu" }, toggle, h("div", { class: "menu-panel dropdown-menu" + (o.end ? " dropdown-menu-end" : "") }, body));
}

/* ---------- Tabs (components/tabs), driven by the app rather than Bootstrap pills ---------- */
/* A count beside a label: Mark's count badge as the Mobius navigation built it
   (prototypes/Mobius-navigation, `.mob-count-inline`; Laurence, 9 and 27
   October 2026), on Buckholt's runtime `.badge`, grey, in secondary text,
   the number trimmed to its cap height so it sits optically centred. A Tag
   (used before, 2 December 2026) sat low beside the label: it is a label,
   not a count. The number is hidden from assistive technology and what it
   counts is read out instead. */
function countBadge(n, noun = ["item", "items"]) {
  return [h("span", { class: "badge sb-count support-01", "aria-hidden": "true" }, n > 999 ? "999+" : String(n)),
    h("span", { class: "visually-hidden" }, `, ${n} ${noun[n === 1 ? 0 : 1]}`)];
}
function tabs(items, current, onpick, o = {}) {
  const ul = h("ul", { class: "nav nav-underline", role: "tablist", "aria-label": o.label }, items.map(([k, t, badge]) => h("li", { class: "nav-item", role: "presentation" },
    h("button", { class: "nav-link" + (k === current ? " active" : ""), id: `${o.prefix || "tab"}-${k}-tab`, type: "button", role: "tab", "aria-selected": String(k === current), "aria-controls": o.controls || null, tabindex: k === current ? null : "-1", onclick: () => onpick(k) }, t, badge != null ? countBadge(badge, o.countNoun) : null))));
  ul.addEventListener("keydown", e => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    const bs = $$("button.nav-link", ul), i = bs.indexOf(document.activeElement); if (i < 0) return;
    const n = e.key === "Home" ? 0 : e.key === "End" ? bs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length;
    e.preventDefault(); bs[n].focus(); bs[n].click();
  });
  return h("div", { class: "tabs" }, h("div", { class: "tab-items" }, h("div", { class: "tab-items-scroll" }, ul)));
}

/* ---------- Modal (components/modal) ---------- */
/* modal({title, body:[nodes], footer:[buttons], size:'lg'|'xl', static, onclose}) → {el, setBody, setFooter, setTitle, close} */
function modal(o) {
  const titleId = uid("mt");
  const title = h("h3", { class: "headline-02", id: titleId }, o.title);
  const close = h("button", { type: "button", class: "btn-close", "data-bs-dismiss": "modal", "aria-label": "Close" });
  const body = h("div", { class: "modal-body" });
  const footer = h("div", { class: "modal-footer" });
  const dialog = h("div", { class: "modal-dialog modal-dialog-scrollable modal-dialog-centered" + (o.size ? " modal-" + o.size : "") },
    h("div", { class: "modal-content" },
      h("div", { class: "modal-header" }, h("div", { class: "text-block" }, h("div", { class: "heading" }, h("div", { class: "heading-content" }, title), close))),
      body, footer));
  const el = h("div", { class: "modal fade", tabindex: "-1", "aria-labelledby": titleId, "aria-modal": "true", role: "dialog" }, dialog);
  const api = {
    el,
    setTitle(t) { title.textContent = t; },
    setSize(sz) { dialog.className = "modal-dialog modal-dialog-scrollable modal-dialog-centered" + (sz ? " modal-" + sz : ""); },
    setBody(...nodes) { body.replaceChildren(...nodes.flat().filter(Boolean)); },
    setFooter(...nodes) { const n = nodes.flat().filter(Boolean); footer.replaceChildren(...(n.length ? [h("div", { class: "button-set" }, ...n)] : [])); footer.hidden = !n.length; },
    lock(on) { close.disabled = on; inst._config.keyboard = !on; inst._config.backdrop = on ? "static" : true; },
    close() { inst.hide(); },
  };
  api.setBody(...(o.body || [])); api.setFooter(...(o.footer || []));
  document.body.append(el);
  const inst = new bootstrap.Modal(el, { backdrop: o.static ? "static" : true, keyboard: !o.static });
  el.addEventListener("hidden.bs.modal", () => { inst.dispose(); el.remove(); if (o.onclose) o.onclose(); });
  /* Focus goes to the first field to type in. A dialog that asks for a choice
     (radios, checkboxes) keeps Bootstrap's focus on the dialog itself, so no
     option looks picked before the person has read them. */
  el.addEventListener("shown.bs.modal", () => { const f = el.querySelector("[data-autofocus]") || el.querySelector(".modal-body input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=file]):not([disabled]), .modal-body select:not([disabled]), .modal-body textarea:not([disabled])"); if (f) f.focus(); });
  inst.show();
  return api;
}

/* ---------- Toast (components/toast) ---------- */
function toast(message, o = {}) {
  const kind = o.kind || "info";
  const t = h("div", { class: `toast toast-${kind}`, role: kind === "error" ? "alert" : "status", "aria-live": kind === "error" ? "assertive" : "polite", "aria-atomic": "true" },
    h("div", { class: "toast-content" },
      h("span", { class: "toast-icon" }, icon(STATUS_ICON[kind])),
      h("div", { class: "toast-body" }, h("div", { class: "toast-message" }, h("h6", null, message)),
        o.note ? h("div", { class: "toast-note" }, o.note) : null,
        o.action ? h("div", { class: "toast-contextbar" }, btn(o.action[0], { size: "sm", onclick: () => { inst.hide(); o.action[1](); } })) : null)),
    h("button", { type: "button", class: "btn-close", "data-bs-dismiss": "toast", "aria-label": "Close" }));
  $("#sb-toasts").append(t);
  const inst = new bootstrap.Toast(t, { delay: o.action ? 8000 : 4500 });
  t.addEventListener("hidden.bs.toast", () => t.remove());
  inst.show();
}

/* ---------- Illustrations (assets/illustrations) ----------
   Laurence's experimental set (2 December 2026): hand-drawn PNGs,
   1000px square. Each place in the app names its spot; ILLUS says which
   drawing fills it until more are drawn. On Home each drawing is used once.
   Decorative: the text beside each says what matters, so alt="" and hidden. */
const ILLUS = {
  "home-home-banner": "screen-builder",
  "home-new-project": "thinking", "home-open-from-computer": "documents", "home-open-from-git": "search", "home-clone-project": "puzzle",
  "home-stage-1-design": "process", "home-stage-2-validate": "empty-shelf", "home-stage-3-build": "lost", "home-stage-4-launch": "form",
  "screen-builder-no-screens-yet": "empty-shelf", "screen-builder-no-list-tables": "empty-shelf",
  "screen-builder-build-succeeded": "form", "screen-builder-committed-to-git": "process", "screen-builder-start-new-version": "thinking",
  "screen-builder-scan-document": "search", "screen-builder-make-window-wider": "laptop-hands",
  "screen-builder-page-not-found": "lost", "screen-builder-something-went-wrong": "lost",
  "screen-builder-list-items-elsewhere": "search", "screen-builder-no-items": "empty-shelf", "screen-builder-empty-section": "empty-shelf",
};
/* An empty state (Laurence, 2 December 2026: "be nice if empty states had
   images"): the drawing, a Text block, and the next step if there is one.
   Buckholt has no empty-state component, so this is local composition of
   Text block and Button set. Full size fills an empty page; `md` sits in a
   page under its heading; `sm` is inside a card or section. */
function emptyState(o) {
  return h("div", { class: "sb-empty" + (o.sm ? " sb-empty-sm" : o.md ? " sb-empty-md" : "") },
    illus(o.art, o.sm ? 128 : o.md ? 176 : 240, { eager: !o.sm }),
    textBlock({ level: o.level || "h2", size: o.size || (o.sm ? "title-02" : o.md ? "headline-01" : "headline-03"), title: o.title, body: [].concat(o.body || []) }),
    o.actions && o.actions.length ? buttonSet(...o.actions) : null);
}
const illus = (name, size, o = {}) => h("img", { class: "sb-illus" + (o.extra ? " " + o.extra : ""), src: `assets/illustrations/${ILLUS[name] || name}.png`, alt: "", "aria-hidden": "true", width: size, height: size, loading: o.eager ? null : "lazy", decoding: "async" });

/* ---------- Files ---------- */
function offer(name, data) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: "application/zip" });
  const a = h("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(`Downloaded ${name}`, { kind: "success" });
}
async function copyText(text, button) {
  const lab = button.querySelector(".button-label");
  try { await navigator.clipboard.writeText(text); lab.textContent = "Copied"; }
  catch (e) { lab.textContent = "Select the text and press Ctrl+C"; }
  setTimeout(() => { lab.textContent = "Copy"; }, 2500);
}
