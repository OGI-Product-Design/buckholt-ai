/* Screen Builder: home. Start or reopen work, see recent projects, and how a
   line of business gets from here to Mobius. */

function renderHome() {
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const recent = recentList();
  const s = S.lastSession, open = S.D;

  /* Quick actions: Clickable cards (a <button>, since they act rather than
     navigate) with an expressive Icon block. */
  const action = (title, text, ic, tone, fn, id) => h("div", { class: "col-sm-6 col-xxl-3 d-flex" },
    h("button", { type: "button", class: "card card-clickable sb-action", id, onclick: fn },
      h("div", { class: "card-body" },
        illus(ic, 112),
        h("div", { class: "text-block" }, h("h3", { class: "title-02" }, title), h("p", { class: "body-01" }, text)))));

  /* How it works: the four stages, with the files each one writes. */
  /* "From idea to Mobius": a timeline across the page. The four stage
     illustrations sit on one hand-drawn dotted path (the same dotted line the
     illustrations use), from the first stop to the last, with no trail
     beyond either; each stage's text sits below its stop. Full width, as the
     Start cards are (Laurence, 2 December 2026). */
  const stage = (n, title, text, ic, tone, files) => h("li", { class: "sb-tl-stop" },
    h("div", { class: "sb-tl-art" }, illus(ic, 152)),
    h("div", { class: "text-block" }, h("span", { class: "eyebrow" }, `Step ${n}`), h("h3", { class: "title-02" }, title), h("p", { class: "body-01" }, text)),
    tagSet(...files.map(f => tag(f, { sm: true }))));
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
  const path = svgEl("svg", { class: "sb-tl-path", viewBox: "0 0 1000 160", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" });
  path.append(svgEl("path", { d: "M0 80 C 80 30, 250 30, 333 80 S 583 130, 667 80 S 920 30, 1000 80", fill: "none", stroke: "currentColor", "stroke-width": "2.5", "stroke-linecap": "round", "stroke-dasharray": "2 11", "vector-effect": "non-scaling-stroke" }));

  const resumeRow = r => {
    const isOpen = open && open.project.name === r.name, isLast = s && s.D.project.name === r.name, isSample = r.kind === "sample";
    const go = isOpen ? () => enterView("domain") : isLast ? resumeLast : isSample ? loadSample : openProjectChooser;
    return h("tr", null,
      h("td", null, h("div", { class: "sb-proj-cell" }, h("div", { class: "icon-block icon-block-sm expressive-light expressive-quaternary" }, h("i", { class: "fa-regular fa-box-open", "aria-hidden": "true" })),
        h("div", null, h("span", { class: "label-02 d-block" }, r.name), h("span", { class: "data-secondary" }, r.description)))),
      h("td", null, `v${r.version}`, r.version !== r.base ? h("span", { class: "data-secondary" }, r.base ? `from v${r.base}` : "not built yet") : null),
      h("td", null, `${r.objects}`, h("span", { class: "data-secondary" }, plural(r.questions, "question"))),
      h("td", null, isOpen ? tag("Open now", { sm: true, status: "info" }) : r.errors ? tag(plural(r.errors, "error"), { sm: true, status: "error" }) : tag("Ready to build", { sm: true, status: "success" })),
      h("td", null, new Date(r.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })),
      h("td", { class: "col-fit cell-data-right" }, btn(isOpen ? "Continue" : isLast || isSample ? "Open" : "Open folder", { size: "sm", variant: "secondary", onclick: go, ariaLabel: null })));
  };
  const rows = recent.length ? recent : [{ name: "HFISLAND", description: "Hamilton Fraser Landlords (sample)", version: 8, base: 8, objects: 14, questions: 146, errors: 0, kind: "sample", at: new Date().toISOString() }];

  mainFrame(
    h("div", { class: "page-pane" },
      h("div", { class: "page-panel" },
        h("div", { class: "card sb-hero" }, h("div", { class: "card-body" },
          h("div", { class: "sb-hero-text" },
            textBlock({ level: "h1", size: "headline-03", eyebrow: "Screen Builder", title: `${greet}. What are you building today?`,
              body: ["Design a line of business as objects and questions, try the journey Mobius will show, then build the files and database script for the release pipeline."] }),
            buttonSet(
              open ? btn(`Continue ${open.project.name}`, { variant: "primary", icon: "fa-regular fa-arrow-right", onclick: () => enterView("domain") })
                : s ? btn(`Resume ${s.D.project.name}`, { variant: "primary", icon: "fa-regular fa-clock-rotate-left", onclick: resumeLast })
                  : btn("New project", { variant: "primary", icon: "fa-regular fa-plus", onclick: newProjectDialog }),
              btn("Open the HFISLAND sample", { icon: "fa-regular fa-box-open", onclick: loadSample, id: "sb-start-sample" }))),
          h("div", { class: "sb-hero-art" }, illus("home-home-banner", 448, { eager: true })))),
        s && !open && s.unsaved ? alertBox("warning", `${s.D.project.name} has changes you haven't downloaded`, "They're kept in this browser. Resume to download the project or save the domain.", [btn(`Resume ${s.D.project.name}`, { size: "sm", onclick: resumeLast })]) : null),

      h("div", { class: "page-panel" },
        h("h2", { class: "headline-01" }, "Start"),
        h("div", { class: "row g-4" },
          action("New project", "Name a new line of business and its product type.", "home-new-project", "", newProjectDialog, "sb-start-new"),
          action("Open from this computer", "A folder with the .tpj, .tsd, .trv and .tst files.", "home-open-from-computer", "", () => $("#sb-folder").click()),
          action("Open from Git", "Clone a branch from Azure DevOps. Mock-up.", "home-open-from-git", "", gitOpenForm),
          action("Clone a project", "Start from another line of business's screens and rules.", "home-clone-project", "", cloneChooser))),

      h("div", { class: "page-panel" },
        headingAttach("Recent projects", [btn("Open a saved domain", { variant: "ghost", size: "sm", icon: "fa-regular fa-file-import", onclick: () => $("#sb-files").click() })], { size: "headline-01" }),
        table(["Project", "Version", "Objects", "Status", "Last opened", ["", "col-fit"]], rows.map(resumeRow), { label: "Recent projects" }),
        h("small", { class: "form-helper" }, "Projects are kept in this browser only. Nothing is uploaded.")),

      h("div", { class: "page-panel" },
        h("h2", { class: "headline-01" }, "From idea to Mobius"),
        h("div", { class: "sb-timeline" }, path, h("ol", { class: "list-unstyled sb-tl-stops" },
          stage(1, "Design the domain", "Objects, sections and questions. Rules show questions when an answer needs them.", "home-stage-1-design", "", [".tst", ".tpj"]),
          stage(2, "Add list tables", "Drop-down answers and where they're available.", "home-stage-2-validate", "", ["LIST_ SQL"]),
          stage(3, "Try the journey", "Answer it as a broker would, between Client details and the quote.", "home-stage-3-build", "", ["Journey JSON"]),
          stage(4, "Build and commit", "Version, database script, and a commit for the release pipeline.", "home-stage-4-launch", "", [".tsd", "_Build.sql"]))))));
}
