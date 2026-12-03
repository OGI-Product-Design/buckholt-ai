/* Screen Builder: application chrome, view switching and boot. */

const VIEW_TITLE = { home: "Home", domain: "Design", lists: "Lists", journey: "Journey" };

function headingAttach(title, attachments, o = {}) {
  const H = o.level || "h2";
  return h("div", { class: "text-block" + (o.extra ? " " + o.extra : "") },
    h("div", { class: "heading" }, h("div", { class: "heading-content" }, o.eyebrow ? h("span", { class: "eyebrow" }, o.eyebrow) : null, h(H, { class: o.size || "headline-02", id: o.id }, title)), ...(attachments || [])),
    ...(o.body || []).map(p => typeof p === "string" ? h("p", null, p) : p));
}
/* A Buckholt Form used as a group of fields: text-block heading, form-body. */
function formGroup(title, fields, o = {}) {
  return h("form", { class: "form", onsubmit: e => e.preventDefault(), "aria-label": title || o.label },
    title ? h("div", { class: "text-block" }, h("h3", { class: o.size || "title-03" }, title), o.intro ? h("p", { class: "body-01" }, o.intro) : null) : null,
    h("div", { class: "form-body" }, ...fields.flat().filter(Boolean)));
}

/* ---------- navigation: Buckholt Page navigation, stacked ---------- */
/* As in the Mobius navigation prototype: `ul.nav.flex-column > li.nav-item >
   a.nav-link`, the icon directly inside the link, the current view marked
   with Page navigation's own `.active` and aria-current. Light, in the
   sidebar, above the view's own panel. */
const RAIL = [["home", "Home", "fa-regular fa-house"], ["domain", "Design", "fa-regular fa-pen-ruler"], ["lists", "Lists", "fa-regular fa-list"], ["journey", "Journey", "fa-regular fa-route"]];

/* Collapsing the sidebar, as the Mobius navigation does it (Mark Feltwell and
   Laurence, 7 to 29 October 2026), so a laptop screen leaves the page room:
   - one icon-only ghost Button (Table columns: the kit seems to lack the Sidebar icon,
     which Font Awesome added in 6.5), at the right of the
     sidebar's head: "Collapse sidebar" / "Open sidebar", aria-expanded, a
     Tooltip. It is both the collapse and the open button;
   - collapsed, the sidebar is a 64px strip: each view is an icon-only Page
     navigation link. Pressing one opens the sidebar at that view (as the
     Mobius strip's categories do), with focus on its current item: the
     current object in Design, the current list table in Lists. There is no
     separate icon for the view's own panel: it opened the same thing (as
     Mobius found with its Shield, 29 October 2026);
   - where there is not room, it collapses by itself: on Home and in the
     Journey, which have no panel of their own, below 1440px. Once it has been
     opened or collapsed by hand, that choice stays, from view to view and
     visit to visit;
   - it does not slide when it changes width. */
const SIDE_KEY = "screenBuilder.sidebar";
function sidePref() { try { return localStorage.getItem(SIDE_KEY); } catch (e) { return null; } }
function sideCollapsed() {
  const p = sidePref(); if (p === "open" || p === "collapsed") return p === "collapsed";
  return (!S.D || S.view === "home" || S.view === "journey") && window.innerWidth < 1440;
}
function setSideCollapsed(c, focus) {
  try { localStorage.setItem(SIDE_KEY, c ? "collapsed" : "open"); } catch (e) { /* kept for this visit only */ }
  render();
  const f = focus ? document.querySelector(focus) : null;
  (f || $("#sb-side-toggle")).focus();
}
/* An icon-only control in the strip: its name, and a Tooltip to the right. */
function stripTip(el, name) { el.setAttribute("aria-label", name); tip(el, name); el.setAttribute("data-bs-placement", "right"); return el; }
const SIDE_FOCUS = { domain: ".sb-outline-btn.is-current, .sb-outline-btn", lists: ".sb-outline-btn.is-current, .sb-outline-btn" };

function renderRail() {
  const errs = S.D ? projectErrors().length : 0, c = sideCollapsed();
  $("#sidebar").classList.toggle("is-collapsed", c);
  const name = c ? "Open sidebar" : "Collapse sidebar";
  const toggle = btn("", { variant: "ghost", icon: "fa-regular fa-table-columns", ariaLabel: name, id: "sb-side-toggle", extra: "sb-side-toggle", onclick: () => setSideCollapsed(!c) });
  toggle.setAttribute("aria-expanded", String(!c)); toggle.setAttribute("aria-controls", "sidebar"); toggle.setAttribute("data-bs-placement", "right");
  $("#sb-rail").replaceChildren(...[
    h("div", { class: "sb-side-brand" }, c ? null : h("a", { class: "sb-lockup", href: "./", "aria-label": "Open GI Screen Builder, home" }, h("img", { class: "sb-logo", src: "assets/open-gi-logo.svg", alt: "", width: 120, height: 36 })), toggle),
    h("nav", { "aria-label": "Views" }, h("ul", { class: "nav flex-column sb-nav" }, RAIL.map(([k, t, ic]) => {
      const off = k !== "home" && !S.D, on = S.view === k || (k === "home" && !S.D);
      const flag = k === "domain" && errs;
      const a = h("a", { class: "nav-link" + (on ? " active" : "") + (off ? " disabled" : ""), href: "#" + k, "aria-current": on ? "page" : null, "aria-disabled": off ? "true" : null, tabindex: off ? "-1" : null, "data-fk": "rail-" + k,
        onclick: e => { e.preventDefault(); if (off) return; enterView(k); if (c) setSideCollapsed(false, SIDE_FOCUS[k] || `[data-fk="rail-${k}"]`); } },
        h("i", { class: ic }), c ? null : t, !c && flag ? tag(String(errs), { sm: true, status: "error", title: plural(errs, "error") }) : null);
      if (c) stripTip(a, flag ? `${t}, ${plural(errs, "error")}` : t);
      return h("li", { class: "nav-item" }, a);
    })))].filter(Boolean));
}

/* ---------- top bar ---------- */
function renderHeader() {
  renderRail();
  const hd = $("#sb-header");
  const crumbs = [["Screen Builder", !S.D || S.view !== "home" ? () => enterView("home") : null]];
  if (S.D) { crumbs.push([S.D.project.name, S.view !== "domain" && S.view !== "home" ? () => enterView("domain") : null]); if (S.view !== "home") crumbs.push([VIEW_TITLE[S.view], null]); }
  const bc = h("nav", { "aria-label": "breadcrumb", class: "sb-crumbs" }, h("ol", { class: "breadcrumb" }, crumbs.map(([t, fn], i) => i === crumbs.length - 1
    ? h("li", { class: "breadcrumb-item active", "aria-current": "page" }, t)
    : h("li", { class: "breadcrumb-item" }, h("a", { class: "breadcrumb-link", href: "#", onclick: e => { e.preventDefault(); if (fn) fn(); } }, t)))));
  if (!S.D) { hd.replaceChildren(bc); return; }   /* the page holds the actions, and its one primary */
  const ch = S.gen.changes, P = S.D.project;
  const ver = !P.baseVersion ? (ch.any ? "First build: v1" : "Not built yet") : ch.any ? `v${P.baseVersion} → v${S.gen.version}` : `v${S.gen.version}`;
  const meta = tagSet(tag(ver, { sm: true, status: ch.any ? "info" : null, title: "Version the next build creates" }), isLocked() ? tag(`Version ${S.D.lock.base + 1}: existing locked`, { sm: true, status: "warning", icon: "fa-solid fa-lock" }) : null,
    S.unsaved ? tag("Not downloaded", { sm: true, status: "warning", title: "Changes are kept in this browser until you download the project or save the domain" }) : null);
  const errs = projectErrors().length;
  const actions = h("div", { class: "sb-header-actions" },
    menuButton("Project", [
      { header: "Open" },
      { label: "New project…", icon: "fa-regular fa-plus", onclick: newProjectDialog },
      { label: "Open project…", icon: "fa-regular fa-folder-open", onclick: openProjectChooser },
      { label: "Clone a project…", icon: "fa-regular fa-copy", onclick: cloneChooser },
      { divider: true }, { header: "Add" },
      { label: "Add object (screen)…", icon: "fa-regular fa-plus", onclick: addObjectDialog },
      { label: "Scan a document for questions…", icon: "fa-solid fa-sparkles", onclick: scanDialog },
      { label: "Import from Excel…", icon: "fa-regular fa-file-import", onclick: () => $("#sb-xlsx").click() },
      { divider: true }, { header: "Save" },
      { label: "Save domain (.json)", icon: "fa-regular fa-floppy-disk", onclick: saveDomainFile },
      { label: "Download project files", icon: "fa-regular fa-arrow-down-to-bracket", onclick: downloadDomainProject },
      { label: "Download journey JSON", icon: "fa-regular fa-arrow-down-to-bracket", onclick: downloadJourney },
      { label: "Export to Excel", icon: "fa-regular fa-file-export", onclick: () => offer(`${S.D.project.name}_domain.xlsx`, DomainXl.exportWorkbook(S.D, S.lists, S.gen)) },
      { label: "Version settings…", icon: "fa-regular fa-gear", onclick: askVersionMode, disabled: !S.D.project.baseVersion },
      { divider: true },
      { label: "Close project", icon: "fa-regular fa-xmark", onclick: closeProject, danger: true },
    ], { end: true }),
    btn("Build", { variant: "primary", icon: "fa-regular fa-rocket", onclick: openBuild, id: "sb-build", describedby: errs ? "sb-build-errs" : null }),
    errs ? h("span", { id: "sb-build-errs", class: "visually-hidden" }, `${plural(errs, "error")} to fix before building`) : null);
  hd.replaceChildren(h("div", { class: "sb-header-main" }, bc, meta), actions);
}

/* ---------- render ---------- */
function enterView(v) {
  if (S.view === v) return;
  S.view = v; if (v === "journey") { rebuildJourney(); S.jblade = null; }
  render({ top: true });
  const f = $(`[data-fk="rail-${v}"]`); if (f) f.focus();
}
/* A change event fires as focus leaves a field. Rendering then would rebuild
   the DOM before the browser moves focus on, so focus would drop to the page.
   Defer, let focus land, then rebuild and put it back by id. */
function render(o = {}) {
  const ev = window.event;
  if (ev && ev.type === "change" && !o.now) { clearTimeout(render.t); render.t = setTimeout(() => render(Object.assign({}, o, { now: true })), 0); return; }
  _uid = 0; _uidPrefix = "v";
  $$(".tooltip").forEach(t => t.remove());
  const main = $("#main"), side = $("#sb-panel");
  const ae = document.activeElement, fk = ae && ae.dataset ? ae.dataset.fk : null, aid = ae && ae.id && ae.closest && ae.closest("#main, #sidebar, #sb-header") ? ae.id : null;
  const st = { main: main.scrollTop, side: side.scrollTop };
  /* Areas that scroll on their own (the sticky inspector and stepper, a wide
     table) are rebuilt by every render: keep where each was scrolled to, so an
     edit doesn't jump the inspector back to its top. Only while the same thing
     is selected: picking another question starts its inspector at the top. */
  const OWN = ".sb-inspector, .sb-stepper-col, .table-content", at = JSON.stringify([S.view, S.dsel, S.dtab, S.dview, S.lcur, S.jstep, S.jtab]), same = at === render.at;
  const own = [...main.querySelectorAll(OWN)].map(e => [e.scrollTop, e.scrollLeft]);
  renderHeader();
  const home = !S.D || S.view === "home";
  /* Home and the Journey have no panel of their own; collapsed, nor does any view. */
  $("#sb-panel").hidden = home || S.view === "journey" || sideCollapsed(); side.classList.toggle("is-home", home);
  /* With no panel, the sidebar holds only the menu, so it takes the menu's width. */
  $("#sidebar").classList.toggle("is-nav-only", side.hidden && !sideCollapsed());
  if (home) renderHome();
  else if (S.view === "lists") renderLists();
  else if (S.view === "journey") renderJourney();
  else renderDomain();
  if (o.top) { main.scrollTop = 0; side.scrollTop = 0; } else { main.scrollTop = st.main; side.scrollTop = st.side; }
  if (!o.top && same) main.querySelectorAll(OWN).forEach((e, i) => { if (own[i]) { e.scrollTop = own[i][0]; e.scrollLeft = own[i][1]; } });
  render.at = JSON.stringify([S.view, S.dsel, S.dtab, S.dview, S.lcur, S.jstep, S.jtab]);
  const back = fk ? document.querySelector(`[data-fk="${CSS.escape(fk)}"]`) : aid ? document.getElementById(aid) : null;
  if (back && back !== document.activeElement) back.focus({ preventScroll: true });
  _uidPrefix = "d" + (++_uidGen);
  document.title = S.D && S.view !== "home" ? `${VIEW_TITLE[S.view]} · ${S.D.project.name} · Screen Builder` : "Screen Builder";
}
/* The shared sidebar shell: a heading, a body and an optional footer. */
function sidebar(title, body, foot) {
  $("#sb-panel").setAttribute("aria-label", title);
  $("#sb-panel").replaceChildren(h("div", { class: "sb-side-head" }, h("h2", { class: "title-01" }, title)), h("div", { class: "sb-side-body" }, body), foot ? h("div", { class: "sb-side-foot" }, foot) : null);
}
function mainFrame(...kids) {
  $("#main").replaceChildren(h("div", { class: "page-body", id: "sb-view", "aria-label": S.D ? VIEW_TITLE[S.view] : "Home" }, h("div", { class: "page-frame" }, h("div", { class: "container-fluid" }, ...kids))));
}
function confirmDiscard(action, then) {
  if (!S.D || !S.unsaved) { then(); return; }
  const m = modal({ title: `${S.D.project.name} has changes you haven't downloaded`,
    body: [textBlock({ body: [`Download the project or save the domain first, or the changes are lost when you ${action}.`] })],
    footer: [btn("Cancel", { variant: "ghost", onclick: () => m.close() }), btn("Save domain", { onclick: () => { m.close(); saveDomainFile(); } }), btn(action === "close" ? "Close without saving" : "Discard and continue", { variant: "primary", danger: true, onclick: () => { m.close(); then(); } })] });
}

/* ---------- boot ---------- */
function boot() {
  S.lastSession = loadSaved();
  new bootstrap.Tooltip(document.body, { selector: '[data-bs-toggle="tooltip"]', trigger: "hover focus" });
  $("#sb-folder").addEventListener("change", e => { if (e.target.files.length) readFolder(e.target.files); e.target.value = ""; });
  $("#sb-files").addEventListener("change", e => { if (e.target.files.length) openDomainFiles(e.target.files); e.target.value = ""; });
  $("#sb-xlsx").addEventListener("change", e => { if (e.target.files[0]) importExcel(e.target.files[0]); e.target.value = ""; });
  /* Left to itself, the sidebar follows the window's width. */
  /* A control in a table that scrolls sideways comes fully into view when
     focused, ring and all (its scroll-margin, in the CSS). The browser leaves
     one that is 1px inside the edge where it is. */
  document.addEventListener("focusin", e => { const t = e.target; if (t.closest && t.closest(".table-content")) t.scrollIntoView({ block: "nearest", inline: "nearest" }); });
  window.addEventListener("resize", () => { if (!sidePref() && sideCollapsed() !== $("#sidebar").classList.contains("is-collapsed")) render(); });
  window.addEventListener("beforeunload", e => { if (S.D && S.unsaved) { e.preventDefault(); e.returnValue = ""; } });
  const q = new URLSearchParams(location.search);
  if (q.get("sample") === "hfisland") { S.lastSession = null; const sc = new Map(Object.entries(SEED.samples).map(([n, t]) => [n, { name: n, root: TST.parse(t) }])); const D = Domain.importProject(SEED.project, sc); D.project.source = { kind: "sample" }; activate(D, null, null, q.get("ask") !== "1"); if (q.get("view")) enterView(q.get("view")); return; }
  render();
}
document.addEventListener("DOMContentLoaded", boot);
