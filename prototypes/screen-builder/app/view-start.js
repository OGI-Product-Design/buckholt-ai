/* Screen Builder: start page (no project open). */
function renderStart() {
  const tile = (label, text, iconCls, action, o = {}) => h("div", { class: "col-md-6 col-xl-4 d-flex" },
    versatile(label, text, { icon: iconCls, extra: "sb-tile", actions: [btn(o.button || "Open", { variant: o.primary ? "primary" : "secondary", onclick: action, ariaLabel: null, id: o.id })] }));
  const s = S.lastSession;
  mainFrame(
    h("div", { class: "row" }, h("div", { class: "col-xl-9" }, h("div", { class: "page-pane" },
      h("div", { class: "page-panel" },
        textBlock({ level: "h1", size: "display-03", eyebrow: "Line of business builder", title: "Build a line of business",
          body: ["Design the objects, questions and rules of a line of business, see the journey Mobius would show, and build the project files and database script for the release pipeline.",
            h("p", { class: "body-01 sb-muted" }, "Project files are read in your browser; nothing is uploaded. Git, the build pipeline and Claude are simulated in this prototype.")] }),
        s ? alertBox("info", `Resume ${s.D.project.name}`, `Your last session is saved in this browser${s.unsaved ? ", with changes that weren't downloaded" : ""}.`, [btn(`Resume ${s.D.project.name}`, { size: "sm", onclick: resumeLast })]) : null),
      h("div", { class: "page-panel" },
        h("h2", { class: "headline-01" }, "Start something new"),
        h("div", { class: "row g-4" },
          tile("New project", "Name the line of business and its product type, then add screens yourself or from a document.", "fa-regular fa-plus", newProjectDialog, { button: "Create", primary: true, id: "sb-start-new" }),
          tile("Clone a project", "Copy an existing project's screens, questions, rules and journey into a new line of business.", "fa-regular fa-copy", cloneChooser, { button: "Clone" }))),
      h("div", { class: "page-panel" },
        h("h2", { class: "headline-01" }, "Open a project"),
        h("div", { class: "row g-4" },
          tile("From this computer", "Pick the folder that holds the .tpj with its .tsd, .trv and .tst files.", "fa-regular fa-folder-open", () => $("#sb-folder").click()),
          tile("From Git", "Clone a branch from Azure DevOps and open the project in it. Mock-up.", "fa-regular fa-code-branch", gitOpenForm),
          tile("A saved domain", "Open a domain you saved from Screen Builder (.json), or loose project files.", "fa-regular fa-file-import", () => $("#sb-files").click()),
          tile("The HFISLAND sample", "Hamilton Fraser Landlords, version 8: 14 objects and 23 screens.", "fa-regular fa-box-open", loadSample, { id: "sb-start-sample" })))))));
}
