# Screen Builder: line of business builder prototype

> **Not Buckholt.** Application work built *with* Buckholt. Nothing here is
> design-system guidance; see [`../README.md`](../README.md).

**Status: draft, not reviewed.** Shown without a "Prototype" label, at Laurence's request (2 December 2026); everything simulated still says so where it happens (Git, the commit, the Claude scan). Built 2 December 2026. Revised the same day after Laurence's feedback ("a bit boring", "doesn't feel like an application", "strange fonts"): see Revision 2.

Open `index.html`. `?sample=hfisland` opens the sample straight away, and
`&view=lists` or `&view=journey` picks a view.

## Revision 13: a narrower menu and one-line buttons (3 December 2026)

- **The sidebar fits what it holds** (Laurence: "not sure menu needs to be so wide when just showing these menu items"). On Home and the Journey the sidebar holds only the four menu links, so it is 224px (14rem) wide. On Design and Lists, where it also holds the objects or list tables, it stays 296px. Collapsed, it is still the 64px strip.
- **Button labels never wrap** (Laurence: "button text should never wrap"). Buckholt's Button sets `white-space: wrap`, so "Open folder" broke over two lines in the Recent projects table on a laptop. This application sets `.btn { white-space: nowrap; }` in `screen-builder.css`. **Deviation from Buckholt**, at Laurence's request; worth raising with Mark as a possible Button rule.
- **The Home banner's drawing sits at the right** (Laurence: "image to the right, don't you think?"). The text keeps its 40rem reading width; on a wide monitor the drawing used to sit beside it, leaving the right of the banner empty. It now sits at the banner's right edge at every width.
- **An edit in the inspector no longer jumps it to the top** (Laurence: "when making any change here it keeps jumping up"). Since Revision 11 the inspector and the Journey stepper scroll on their own, and every edit rebuilds them. `render()` now keeps each one's scroll position (and a wide table's sideways scroll) while the same question, object, list or step is selected; picking another one starts at the top.
- **A control at the edge of a sideways-scrolling table comes fully into view when focused.** The wider Journey column at 1400 to 1460px left the telephone table 19px too wide for its column, with its Remove button 1px inside the edge. The browser counts that as visible and doesn't scroll, so the focus ring was cut. On focus, a control inside a Table's scroll area is now scrolled into view with a 0.5rem margin.

## Revision 12: new illustrations (2 December 2026)

Laurence replaced the illustration set ("those were terrible") with nine hand-drawn PNGs, as an experiment, with more to come: `empty-shelf`, `form`, `laptop-hands`, `lost`, `process`, `puzzle`, `screen-builder`, `search` and `thinking`, in `assets/illustrations/`.

- **Files.** 1000px square and quantised to 256 colours with no visible change: 264KB for the set. `thinking` was 2000px. The 18 SVGs of Revision 6 and their `dark/` copies are removed.
- **Mapping.** Each place in the app names its spot, and `ILLUS` in `app/ui.js` says which drawing fills it, so a new drawing is a one-line change. On Home each drawing is used once, nine spots for nine drawings:

| Spot | Drawing |
| --- | --- |
| Home banner (larger, 28rem, filling the card's height) | screen-builder |
| New project · Open from this computer · Open from Git · Clone a project | thinking · documents (added later the same day) · search · puzzle |
| Steps 1 to 4: Design the domain · Add list tables · Try the journey · Build and commit | process · empty-shelf · lost (the signposts) · form (sent off) |
| No screens yet, No list tables | empty-shelf |
| Build succeeded · Committed to Git · Start a new version · Scan a document | form · process · thinking · search |
| Make your window wider · page not found and something went wrong (not used yet) | laptop-hands · lost |
| List items not in Screen Builder · list with no items · section with no questions | search · empty-shelf · empty-shelf |

- **"From idea to Mobius" takes the full width, as the Start cards do.** Buckholt List's 864px reading width held it to three quarters of the page; the timeline is not a List, so the class is gone. The dotted path now runs from the first step's centre to the last, with no trail before or after.

- **No cropping.** The old SVGs had wide empty margins, so the dialog, Start card and banner pulled their drawings into the padding with negative margins. The new drawings carry only 4 to 15% white space, so those margins clipped them: the thinking figure's head in the new-version dialog (Laurence), the drawing in Build succeeded, and the banner. The negative margins are gone. The browser suite now checks that no visible illustration is clipped by a container, on Home and in both dialogs.

- **Empty states have drawings** (Laurence: "be nice if empty states had images"). One local composition, `emptyState()` in `app/ui.js`, made of a drawing, a Text block and the next step as a Button set; Buckholt has no empty-state component. It comes in three sizes: one that fills the page (no screens, no list tables), a medium one inside a page, and a small one inside a card. Applied to:
  - **A list whose items aren't in Screen Builder** (search): one message with a Primary "Add items here". It replaces an info Alert above two empty cards (Checks, SQL script), which had nothing to say until items exist.
  - **A list table with no items** (empty-shelf).
  - **A section with no questions** (empty-shelf).
  - Not applied to the Journey's "Nothing added yet" and "Nothing answered yet": those preview Mobius's own screens, so they keep Mobius's wording.

- **The count in a tab** (Checks) sat low beside its label (Laurence). It was a small Tag, which is a label, not a count. It is now Mark's count badge as the Mobius navigation built it: Buckholt's runtime `.badge`, grey with secondary text, the number trimmed to its cap height (`text-box`), centred on the label's line. The CSS is copied as `.sb-count`, not borrowed from the other prototype. Screen readers hear "Checks, 2 to fix or review", not the bare number.

- **Alerts go at the top** (Laurence: "Alerts should always be at the top remember"). A page-level Alert now comes before the page heading, not after it: Home's "changes you haven't downloaded" (above the banner, in its own Panel, and without its own Resume button, which repeated the banner's Primary), Design's "New version 9" lock, a live list table's lock on Lists, and the Journey's "Answer the highlighted questions". Alerts inside a dialog or the inspector were already first in their area.
- **Scan a document: the drop zone is centred**, using the same empty-state composition, so the drawing, text and Choose file read as one target.
- **A choice dialog doesn't focus an option on opening.** Dialogs focused their first control, so "Is this a new version?" opened with a focus ring round "Yes" while "No" was selected. Focus now goes only to a field to type in; a dialog of radios or checkboxes keeps Bootstrap's focus on the dialog itself.
- **`form` redrawn** (Laurence, later the same day): the envelope is now filled green. Same file name, so the same spots (step 4 and Build succeeded) pick it up.
- **Build succeeded uses the standard dialog width.** The build form needs the wide dialog; its result doesn't, and the drawing looked small in it. The dialog narrows once the build finishes.

The Cloudflare deployment's `.assetsignore` excludes `**/*.png` as well as SVGs; this prototype is served from GitHub Pages, where they load.

## Revision 11: work laptops (2 December 2026)

> **Follow-up, same day.** The toggle's icon did not show (Laurence). Mobius used `fa-sidebar`, a Font Awesome Pro icon added in 6.5, and Open GI's kit most likely predates it: the kit could not be loaded from the build environment to confirm. The toggle now uses `fa-table-columns` (in Font Awesome since 6.0), a panel beside content. Arrows were avoided because Mobius's user study read them as "back". The Mobius navigation may have the same missing icon.
>
> **Also the same day.** Sticky columns (the inspector, the Journey's Stepper) stop 32px under the top bar instead of against it. Where one is taller than the window it scrolls on its own, so its foot can be reached. Below 1400px the Journey's inspector sits under the step and does not stick.

Laurence: "it does not work well on smaller screens… something that works on my work laptop without a huge monitor", and to reuse the Mobius navigation's work. Measured at 1280 × 720, 1366 × 768 and 1536 × 864 before the change: at 1366 the Design view's question list had about 530px, about 140px of chrome sat above every heading, the object outline had about 250px of height, and the Journey showed its steps twice (the sidebar checklist and the Stepper).

- **Collapsible sidebar, as in the Mobius navigation** (`prototypes/Mobius-navigation/PROTOTYPE.md`, "How the columns open and collapse"; Mark Feltwell and Laurence, 7 to 29 October 2026):
  - One icon-only ghost Button at the right of the sidebar's head: "Collapse sidebar" or "Open sidebar", with `aria-expanded`, `aria-controls` and a Tooltip.
  - Collapsed, the sidebar is a 64px strip. Each view is an icon-only Page navigation link, named, with a Tooltip to the right. **Pressing one opens the sidebar at that view**, as the Mobius strip's categories do (Laurence, 2 December 2026), with focus on the current object in Design or the current list table in Lists. A separate icon for the view's own list was dropped: it opened the same thing (as Mobius found with its Shield icon, 29 October 2026).
  - Left to itself, the sidebar collapses on Home and in the Journey below 1440px, because those views have no panel of their own. Opened or collapsed by hand, the choice stays from view to view and visit to visit, in this browser's storage. The sidebar does not slide.
  - At 1366px a collapsed sidebar gives the page 1294px instead of 1062px.
- **Journey: one list of steps.** The step checklist left the sidebar:
  - **Choose steps** (a ghost Button above the Stepper, so it is in view on a 768px screen) opens a Modal with a Buckholt Checkbox group, and each tick applies at once, as before.
  - **Go to step** (a ghost Menu button beside it) jumps to any step, including Quote summary and the after-the-quote screens, as the sidebar list did.
  - The Stepper stays Buckholt's and is not clickable.
- **Short screens (900px tall or less):**
  - The top bar is 56px instead of 72px.
  - The Frame's top and bottom padding is 32px instead of Buckholt's 64px, a deviation kept to short screens.
  - The sidebar's panel scrolls as one, its footer after the list, so the objects get the height.
  - The home hero is tighter.
- Not changed: the "make your window wider" message stays below 1024px, and the grid uses this repository's local breakpoints (see `discrepancies/build-provenance.md`). The 1440px figure is a viewport width, not a Bootstrap breakpoint.

## Revision 10

Build in the top bar stays Primary on every page: it is an application-shell action, so it sits outside the one-Primary-per-page count (agreed 2 December 2026). The page content still has at most one Primary.

## Revision 9

| Feedback | Change |
| --- | --- |
| Read the Stepper from the Buckholt master Figma | Read node 9554:4641. The runtime `.stepper` CSS matches the Figma states exactly; the earlier build looked wrong because steps not reached had no state (Resting, so blue) where the design uses **Disabled** (grey circle, grey label, grey connector). The journey now uses the Stepper beside each step: Success for done steps, Active for the current one, Disabled for the rest, and After the quote's screens as a sub-stepper. It replaces Revision 7's Progress and List. The screenshot shared with the link shows Active as a solid dot in a tint; the master component shows a pencil, so the pencil is used (Gap 6) |

## Revision 8

| Feedback | Change |
| --- | --- |
| The journey alert's buttons stack; sweep to make sure nothing breaks Buckholt | A structural check now renders every view and the main dialogs and tests each component's DOM against its Code & specs structure (now part of `test/screen-builder.js`). It found and these were fixed: two loose Buttons in an Alert context bar (now a Button set, so they sit in a row); a plus icon as well as the caret on the "Add question" Menu button (Menu button documents label and caret only); Tag sets holding identifiers, text and Buttons (identifiers now on their own line, "Used by" a Button set); validation messages forced visible with inline styles (Buckholt shows `.invalid-feedback` itself when the field has `.is-invalid`); and a repeating-step error shown as field feedback with no field (now an error Alert) |

## Revision 7

| Feedback | Change |
| --- | --- |
| The stepper doesn't quite follow Buckholt; check the pattern | Checked: Buckholt's documentation lists Stepper as **Planned**, so the runtime `.stepper` CSS is pre-release (hence every label blue and a pencil on the current step). Replaced with documented components: Progress at the top of the step, and a List of the steps with List's status icons beside it. See Gap 6 |

## Revision 6

| Feedback | Change |
| --- | --- |
| The Buckholt illustration set ("fill your boots") | *Replaced in Revision 12.* The 18 product illustrations from the brief are in `assets/illustrations/` (light SVGs used; dark SVGs kept in `dark/` for a dark surface), exact Buckholt colours, all decorative (`alt=""`, hidden from assistive technology). Placed: Home banner, the four Start cards, the four stages, the empty Design and Lists views, Build succeeded, Committed to Git, Scan a document, Start a new version, and Make your window wider. Not yet used: page not found, something went wrong |
| Add illustrations to "From idea to Mobius"; be creative, a timeline across the page | The four stages are now a **timeline**: no boxes, the four stage illustrations standing on one hand-drawn dotted path that runs across the page (the illustrations' own dotted line, `--expressive-rich`), each on a disc of the page colour so the path breaks at it, with the step, title, text and files centred below. One row of four at every width the app allows |
| Use the Open GI logo, just for now | The white Open GI logo (`assets/open-gi-logo.svg`) heads the dark sidebar, on its own: the "Screen Builder" text beside it is gone; the breadcrumb and page titles still name the tool |
| Remove mentions of prototype | The "Prototype" Tag and the scan dialog's "In this prototype" are gone. This departs from the repository's rule to label prototypes as prototypes, at Laurence's request; simulated parts still say "mock-up" or "simulated" where they appear |
| One primary per page | Also in dialogs: Build succeeded had two (Download build, Commit to Git); Download is now Secondary. Every dialog state checked |

The Cloudflare deployment's `.assetsignore` excludes `**/*.svg`; this prototype is served from GitHub Pages, where the SVGs load. Serving it from Cloudflare would need those files allowed.

## Revision 5

| Feedback | Change |
| --- | --- |
| Still a line on the home page | No line remains in the build (every border in the sidebar measured transparent). The one reported matches the rule removed in Revision 4, drawn by a cached copy of the previous stylesheet. The page's own CSS and JS now carry `?v=` so each release loads fresh files |
| The journey should have a stepper | (Superseded by Revision 7: Stepper is Planned in Buckholt.) Buckholt's runtime **Stepper** sat beside each journey step: Client details, every step, Quote summary, and After the quote with its four screens as a sub-stepper. Done steps are `.success`, the current one `.active` with `aria-current="step"`. It replaces the Progress bar; the step's eyebrow keeps "Step 3 of 6". It sits on the light page, not in the dark sidebar, as its colours are set for light backgrounds. The sidebar list stays the way to move between steps and include or leave them out (Gap 6) |

### One primary action per page

OGI's design standard, and Buckholt's Button guidance ("Primary is normally limited to one per screen context"): the page content has at most one visible Primary Button outside dialogs (Home's Continue, Resume or New project; a journey step's Continue or Next; the quote's "After the quote"). Build in the top bar belongs to the application shell, not the page, so it stays Primary everywhere: agreed with the design lead on 2 December 2026 (Revision 10; it was previously demoted to Secondary when the page had its own Primary). The no-project top bar does not repeat the home page's actions. Inside a journey step, "Add to list" and "Convert to policy" are Secondary. Each dialog has its own one Primary. The browser suite checks every view.

## Revision 4

| Feedback | Change |
| --- | --- |
| The nav is terrible: try a dark mode, using what Mark has done | The sidebar takes **Mark's menu shape** from the Mobius navigation prototype (19 October 2026): one panel inset 8px from the window with a 24px radius, on the page background. It uses **Buckholt's own dark theme** (`data-bs-theme="dark"` on the sidebar), so Page navigation, Buttons, Tags, Switches and Checkboxes take their documented dark states and no colour is set by hand. The current object, list table or journey step uses the same state as the active navigation link (`--action-05`) |
| The bottom line throws me off | Both rules in the sidebar are gone: the one under the navigation and the one above the panel's footer. Spacing separates them instead |

## Revision 3

| Feedback | Change |
| --- | --- |
| The menu's icons sit in strange rounded boxes; it doesn't feel Buckholt, and we already have a navigation to use | The dark rail is gone. Navigation is Buckholt **Page navigation, stacked** (`ul.nav.flex-column > li.nav-item > a.nav-link`, the icon directly inside the link, Page navigation's own `.active` and `aria-current="page"`), as the Mobius navigation prototype uses, in a light sidebar above each view's own panel. Design shows its error count as a small error Tag at the end of its link |
| Focus states on inputs are still clipping | Every control in every view and dialog was focused and measured at 1024, 1280, 1440 and 1920px. Three Buckholt containers scroll with no inner room (Modal body, the Tabs scroller, the Table container), so rings at their edges were cut; each now has 4px of room (Gap 12). Two real overflows were fixed at source: the journey inspector's tabs no longer carry a count Tag, and in Lists the checks and SQL sit below the items table instead of beside it. The browser suite now fails on any clipped focus ring |
| "From idea to Mobius" wraps | A fixed row of four, since the app's minimum width is 1024px |

## Revision 2

| Feedback | Change |
| --- | --- |
| Doesn't feel like an application | Layout `layout-01`: a dark navigation rail (Home, Design, Lists, Journey) runs the full height, with a slim top bar holding a Buckholt Breadcrumb, the version and status Tags, Project and Build. Each view keeps its own context panel beside the rail |
| The homepage is agricultural | New Home: a hero with a greeting and the next action (Continue, Resume or New project), four Clickable cards with expressive Icon blocks, a Recent projects Table kept in this browser, and a "From idea to Mobius" strip showing the four stages and the files each writes |
| A bit boring | Each question has an Icon block for its type, tinted by type. Each object opens with a Key-value grid of questions, sections, repeating lists and database changes. Section cards and the inspector use the `--shadow-xs` token instead of a border |
| Strange fonts | Removed every monospace font. Control names, columns and list tables use Buckholt's type, set apart by weight and a light tint. The only exception is the read-only file previews (SQL, JSON, `.tst`), which are code |

### Minimum window width

Below 1024px wide, the app is replaced by a Card asking for a wider window ("Make your window wider"), with the catalogue's Expand icon in an Icon block. The workspace doesn't adapt well to narrow screens, so this is clearer than a broken layout. It's CSS only: the app stays in the page with its state, hidden so it can't be read out or focused, and comes straight back when the window is widened. 1024px is the narrowest width the three-column Design view was checked at.

### Destructive actions

Following Buckholt's Menu ("use `.menu-item-danger` only for significant or destructive actions") and the Common actions pattern (destructive actions use the documented danger treatment and make the consequence clear):

- **In a Menu:** Close project is the Project menu's only `menu-item-danger`, last, after a `menu-divider`. Buckholt documents this as a danger *hover*, so it is red on hover and focus, not at rest.
- **Every destructive action confirms first in a Modal.** The heading is a question naming the thing ("Remove “Security Code”?"), the body says what happens and whether it can be undone, and the footer has Cancel (Ghost) then the action as a Primary danger Button with the same label as the control that opened it. It carries the Bin icon when it deletes. Cancel puts focus back on that control.
- **Covered:** Close project (it names unsaved changes when there are any), Delete question, Remove field, Delete or Remove object, Delete section, Delete list table, and Discard and continue when opening another project over unsaved work.
- **Not confirmed:** removing a row the user has just added and can add straight back (a list item, a rule condition, a telephone number). These keep the Ghost danger icon button.

## Sources

| ID | Source | Date | Used for |
| --- | --- | --- | --- |
| SRC-01 | [`LOB Chat .docx`](LOB%20Chat%20.docx): transcript of Joe Gardner showing Laurence Abbott the legacy Screen Builder and his HTML rebuild (21 minutes) | 2 Dec 2026 | What the tool is for, who uses it, what it must produce |
| SRC-02 | [`screen-designer-v2.8.2.html`](screen-designer-v2.8.2.html): Joe's working HTML prototype, with the HFISLAND sample embedded | Received 2 Dec 2026 | Every behaviour, rule, check and file format |

## What we are building (from SRC-01)

Evidence, then interpretation.

- **Today**, a line of business (LOB) is built in the legacy Screen Builder
  desktop tool ("battleship grey"): labels and controls placed by hand on
  screens. It writes `.tst` screen files and a `.tpj` project (screen order,
  relationships), plus `.tsd` (schema history) and `.trv` (diagram). Those are
  imported into Mobius, where a new business flow is set up from the screens,
  with a summary and a checklist. (SRC-01, 0:03 to 3:17)
- **The users** are internal: Mariusz Skavinski and Camille. Version 6
  customers can build their own LOBs; Mobius customers can't, because they
  weren't given the RD app. (SRC-01, 11:10, 19:33)
- **Joe's HTML** rebuilds the flow in a browser: open a project (local or Git),
  choose whether this is a new version (which locks what is live), build the
  domain as objects and properties rather than positioned controls, add
  questions and sections, create list tables and their SQL, preview the
  journey Mobius would show between the platform's Client details and Quote
  summary screens, then build: product type, ratings domain, the database
  script, and a commit to Git for the release pipeline. (SRC-01, 3:23 to 8:59)
- **The route to production** is to keep producing the same `.tpj` and `.tst`
  files, so quoting, MGAs, cancellations and renewals keep working "straight
  out of the box". Whether to keep how Mobius understands a LOB is a technical
  decision Joe needs from John. (SRC-01, 7:30, 9:01, 16:45)
- **Two audiences**: a full domain builder for a brand-new LOB (jewellery,
  static caravans), and lighter flexing of open-market LOBs (order, wording,
  switching questions off), where Polaris and EDI constrain the domain.
  (SRC-01, 11:10 to 13:26)
- **Ideas raised, not in Joe's HTML**: user scripting and call-centre help
  text; AI help to word a question for a brand; upload a form to start the
  domain (Joe's HTML has this as "Scan a document"). (SRC-01, 10:49, 15:19, 14:01)

**Interpretation.** The job of this prototype is the UX lift Laurence
described at 18:22: the same tool and the same outputs, rebuilt on Buckholt,
so the experience can be judged and iterated without losing the route to
production.

## How it is built

No build step, like every prototype here: plain scripts, opened from disk or
GitHub Pages. "Properly" means separated layers, not a single file:

```text
screen-builder/
├── index.html            layout and script order
├── screen-builder.css    workspace layout and the gaps below; tokens only
├── engine/               Joe's file-format logic, lifted verbatim
│   ├── formats.js          .tst parser/serialiser, ZIP, .tst → journey JSON, .tpj/.tsd model
│   ├── domain.js           domain import, version changes, .tpj/.tsd/.trv/.tst generation
│   ├── build.js            USER_ tables and procedures script
│   ├── workbook.js         Excel export and import
│   └── scan.js             reading Word/PDF/text and the quick question scan
├── data/seed.js          control templates, journey JSON skeleton, the HFISLAND sample
└── app/                  the Buckholt application
    ├── ui.js               Buckholt component builders (one per component used)
    ├── store.js            state, persistence, checks and rules (lifted logic, re-wired)
    ├── main.js             header, view switching, render, boot
    ├── view-home.js        home
    ├── view-domain.js      Design: objects, sections, questions, inspector
    ├── view-lists.js       Lists: list tables, items, SQL
    ├── view-journey.js     Journey: preview, platform screens, after the quote
    └── dialogs.js          new, open, Git, clone, version, build and commit, scan, Excel
```

**The engine is untouched.** It is cut from SRC-02 at its section markers.
`test/screen-builder-engine.js` loads the engine files and, separately, the
same sections straight out of SRC-02, and checks that both write identical
`.tpj`, `.tsd`, `.trv`, every `.tst`, the journey JSON and the build script,
for HFISLAND as it is and after a set of edits. If anyone changes the engine,
that test says so. This is what keeps Joe's route to production intact.

Joe's single 1.6 MB file stays in this folder as the reference.

## What was built

Everything in SRC-02 except the Classic designer (see Deviations).

| Area | Built |
| --- | --- |
| Start | Start page: new project, clone, open folder, open from Git (mock-up), open a saved domain, the HFISLAND sample, resume the last session |
| Open | Folder import report; choose between several `.tpj`; "Is this a new version?" lock (existing objects, sections, questions and lists frozen; add only) |
| Design | Object outline with depth, repeats, step, risk, new and changed tags and error counts; show removed. Sections as Cards: rename, reorder, delete when empty, add question by type, add section. Question rows: type, column, list, rule, flags; reorder. Generated screen tab with a drawing of the `.tst`, download and view |
| Inspector | Question: text, help, type (fixed once in the database), column, journey name and reference, list table (or new), required, max length, multi-line, default, hidden on load, show-when rules, section, parent list column. Remove (soft delete for live fields). Object: name for new objects, title, description, parent, repeats, appears as, step, required, risk, summary, remove or restore. Checks tab |
| Lists | Every referenced and defined list table, filter, new, rename (updates fields), delete, items (ID, text, default, ABI, deleted, reorder, remove), paste items, availability (`_LINK`), checks, SQL with database name, copy, download, download all |
| Journey | Steps from the `.tpj`, include or leave out. Client details and Quote summary platform screens. Each step played with Buckholt inputs: rules show and hide, required validation, repeating lists and repeating steps with add, edit, remove. Mapping, review notes and JSON per step. After the quote: risk summary, record summary, amend record, checklist, each with its JSON. Download journey JSON |
| Build | Release checks, stats, product type, type, list tables, ratings domain, preview script, stepped build, download, commit to Git (mock-up; token cleared, never stored) |
| Other | Clone a project, scan a document (quick scan; Claude scan only inside Claude), Excel export and import, save and open a domain `.json`, download project files, unsaved-changes guard, last session kept in this browser |

### Buckholt components used

Button, Menu button and Menu, Tabs, Modal, Toast, Alert, Tag, Card
(and Selectable card), Versa-tile, Text block, Heading attachment, Form,
Text input, Input group, Text area, Select, Checkbox, Radio, Switch,
Response button, Table, Key-value pair (list, table, grid), List,
Progress, Tooltip (every icon-only button). Layout: `layout-03`,
Page body, Frame, Pane, Panel, Bootstrap grid.

## Deviations from Joe's HTML

| Item | Built as | Why |
| --- | --- | --- |
| **Classic designer** (drag and position controls on `.tst` screens, rulers, snap, the old VB properties) | Left out. The Generated screen tab shows the laid-out `.tst` read-only, with download and view | Joe: "in your new browser-based version, you don't give a \*\*\*\* about the position and size … That's not for this" (SRC-01, 5:11 to 5:32). Its `.tst` round-trip logic is still in the engine |
| Battleship-grey legacy preview | A neutral drawing in Buckholt tokens | Shows layout, not legacy chrome |
| Checks footer | A Checks tab in the inspector, with error counts on objects and the Build button | Keeps checks next to what they are about |
| Rule chips | A line of text with an eye icon | Rules can be long and Buckholt Tags don't wrap |
| Yes/No pills in the journey | Buckholt Response buttons | Documented component for the same job |
| Storage key | `screenBuilder.v1` | So it doesn't collide with Joe's tool in the same browser |

## Buckholt gaps (built here, prototype-local)

| # | Gap | Built as | Kind |
| --- | --- | --- | --- |
| 1 | No application top bar | `sb-header` with a Buckholt Breadcrumb. The sidebar navigation is Buckholt Page navigation, not a gap | System gap |
| 2 | No tree or navigation list for an outline | `sb-outline`: a Buckholt unstyled List of buttons, depth by indent | System gap |
| 3 | No selectable list row | `sb-qrow`: question rows inside a Card, `aria-pressed` | System gap |
| 4 | No way to show a legacy screen layout | `sb-wf`: absolute-positioned drawing in tokens | Product-specific |
| 5 | No code or file preview | `sb-pre` | System gap |
| 6 | Stepper is designed in the Buckholt master Figma (Stepper, node 9554:4641, read 2 December 2026: Success, Active, Disabled, Error, sub-items, connectors) and built in the runtime CSS, but the documentation site still lists it as **Planned**, with no Code & specs | Built to the Figma master with the runtime classes (`ul.stepper > li.stepper-item.{success,active,disabled} > .stepper-icon` + label, nested `ul.sub-stepper`): done steps Success, the current step Active (`aria-current="step"`), steps not reached Disabled, and state in visually hidden text. The Active icon is the master's pencil. `.error` is not used: its icon is a broken `var()` data URI in the local build. Check the markup against Code & specs when it is published | Designed, not yet documented |
| 7 | Key-value grid and Table container collapse inside a scrollable Modal body (flex column, `overflow: hidden`) | `.modal-dialog-scrollable .modal-body > * { flex-shrink: 0 }` in `screen-builder.css`. Not checked against the live build; unclassified | Possible runtime issue |
| 8 | Icons not in the catalogue: `fa-code-branch` (Git), `fa-rocket` (Build), `fa-layer-group` (lockup), `fa-pen-ruler` (Design), `fa-route` (Journey) in the navigation, the question-type icons, `fa-folder-open` | Used as Font Awesome icons | Proposal for review |
| 9 | Clickable card that acts rather than navigates | Buckholt's `card card-clickable` on a `<button>` instead of an `<a>` | Application addition |
| 10 | Hero background | A gradient of three expressive pale tokens | Product-specific |
| 11 | No minimum-width message | `sb-too-small`: a Card with Text block and Icon block, shown by media query | Product-specific |
| 12 | Focus rings cut off by Buckholt's scrolling containers (Modal body in a scrollable Modal, `.tab-items-scroll`, `.table-content`): none has inner room, so a ring at the edge is clipped | 4px of padding inside each, taken back by an equal negative margin; a spacer after the last tab; scroll padding so the browser doesn't scroll a focused field flush to an edge. Seen in the local build; not yet checked against the live build, so unclassified | Possible Buckholt issue: feed back |

## Open questions

| ID | Question | For |
| --- | --- | --- |
| Q-01 | Do we keep how Mobius understands a LOB (`.tpj`, `.tst`), or change the underneath? This prototype assumes we keep it | John (technical decision), Joe |
| Q-02 | Where does Screen Builder live: a Configuration Hub app, or standalone? Built standalone so the CH shell is untouched | Product |
| Q-03 | Is this for internal users only (Mariusz, Camille), or for customers too, and do open-market LOBs get the lighter "flex" mode Joe described? | Joe, product |
| Q-04 | Should portal journeys be built from the same domain (Slava's work)? | Laurence, Slava |
| Q-05 | Call-centre scripting and AI wording help: in scope for this tool? | Joe, Laurence |
| Q-06 | What does the real Git integration look like (Azure DevOps, tokens, branches)? Still a mock-up, as in Joe's HTML | Engineering |

## Assumptions

- ASM-01: Mariusz and Camille's step list (SRC-01, 20:07) matches Joe's HTML. Not seen; unavailable.
- ASM-02: Desktop only. Below 1024px the app asks for a wider window.

## Files needed to test with Joe's line of business

The HFISLAND sample is built in. To test with the jewellery LOB Joe mentioned,
add its project folder here:

```text
prototypes/screen-builder/lob/<PROJECT>/
├── <PROJECT>.tpj        the project: screen order and relationships (required)
├── <PROJECT>.tsd        schema history (recommended; without it every field counts as new)
├── <PROJECT>.trv        diagram layout (optional; one is generated if missing)
└── frm*.tst             every screen the .tpj lists
```

Then open it with **Open a project → From this computer** and pick that
folder. No code change is needed. Also useful from Joe: Mariusz's list of steps,
an example journey JSON that Mobius accepted, and a `_Build.sql` from a real
build, to compare against what the build writes.

**This repository is public.** Check with Joe that the LOB files can be
public before committing them. If not, keep them on your machine and open the
folder from there; nothing is uploaded. The same applies to the HFISLAND
sample and the transcript already in this folder.

## Tests

```sh
node test/screen-builder-engine.js     # engine parity with Joe's HTML, no browser
node test/screen-builder.js            # the UI end to end, against the mirror
```

The browser suite follows [`../../test/README.md`](../../test/README.md)
(mirror on port 8098). It covers the start page, new project, adding and
naming a question, focus after an edit, the version lock, reordering, soft
delete and versioning, the generated screen, Lists, the journey (validation,
rules, JSON, after the quote, leaving a step out), the build and the mock
commit, resuming a session, the minimum-width message at 1024, 1023, 768 and 375px, and at
1920, 1280 and 1024px: no horizontal scroll, named buttons, labels with controls,
unique ids.

**Mocked**: Git, the build pipeline and the commit; Claude scan (only inside
Claude); address lookup; premiums. Everything else, including every file
written, is real.
