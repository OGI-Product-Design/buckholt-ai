# UX agents: a beginner's guide

This folder holds the UX team's AI agents, and the work they produce, for the
agentic design workflow on the [Agentic UX site](../agentic/). It's built to be
used in **Cursor**. One agent, Brief, runs in **Microsoft 365 Copilot**.

Nothing here changes Buckholt or the existing prototypes. The restructure of
the whole repository comes later. Until then, everything lives in this one
folder, plus a few tiny pointer files in `.cursor/skills/` (explained below).

## Laurence's to-do list before the demo

Tick these off in order. The demo is Friday 11 December 2026, with a dry run
on Thursday 10 December.

- [ ] Run your first agent: in Cursor's Agent chat, pick the repository
      `buckholt-ai` and the branch `cursor/ux-agents-folder-d565`, then type
      `/critic brokerhub-signin`. Read what it writes back.
- [ ] Open `sandbox/brokerhub-signin/index.html` and look at the six
      directions. Decide which you'd shortlist.
- [ ] Fill in `work-items/brokerhub-signin/anchors.md` with your Figma
      anchor-screen links.
- [ ] Connect Figma to Cursor (see "One-time set-up" below), then try
      `/extend brokerhub-signin`.
- [ ] When you're happy, merge pull request #196 ("Squash & Merge").
- [ ] Dry run on Thursday: follow "Running the full demo" below.

**You only need to remember one command: `/next brokerhub-signin`.** It reads
the spec, works out what comes next, runs it, and stops whenever people need
to decide something.

To see where the sample work item is up to at any time, open
`work-items/brokerhub-signin/spec.md`. It's the one living document for the
work item: context, design asks, directions, critique and every later stage,
with an "At a glance" box at the top.

---

## What an "agent" is here

An agent is **a set of plain-English instructions** that Cursor's AI follows.
Each one says, in order:

- **reads:** which files it looks at;
- **does:** the steps it takes;
- **produces:** the files it writes;
- **stops for a human check:** who looks at the result, and what they decide.

You start an agent by typing a short command, such as `/range brokerhub-signin`,
into Cursor's Agent chat. The AI reads the instructions, does the work, writes
files and then **stops**, telling you what it made and who needs to check it.
It never moves past a gate on its own.

## What's in this folder

```text
ux-agents/
├── README.md              this guide
├── agents/                the agent definitions (the instructions)
│   ├── shared-rules.md    rules every agent follows
│   ├── next.md                            /next: runs whichever agent comes next
│   ├── range.md  critic.md  sketch.md     exploration (greybox, no design system)
│   ├── extend.md  align.md                design in Figma, from your anchor screens
│   ├── build.md  audit.md  relay.md       prototype and handoff (Buckholt)
│   ├── archive.md                         the bridge from Copilot, and gate logging
│   └── copilot/brief.md                   the Brief agent's text for Microsoft 365 Copilot
├── templates/             shapes for the spec, critique, decision log, audit report, handoff
├── work-items/
│   └── brokerhub-signin/  the sample work item (synthetic, fictional product)
│       ├── spec.md        ← start here: the living spec, with "At a glance" at the top
│       ├── feature-card.md  product-pack.md  ux-brief.md
│       ├── discovery-summary.md  worklist.md
│       ├── anchors.md     ← you fill this in: your anchor frames in Figma
│       ├── design-signed-off.md
│       ├── decision-log.md
│       └── inbox/         drop files from Copilot or SharePoint here
├── sandbox/               exploration output: greybox only
│   ├── greybox.css        the only styling exploration may use
│   └── brokerhub-signin/  Range's six directions, the index page, Critic's critique
├── prototypes/            Build's output: Buckholt HTML prototypes
└── audit/                 the checker Audit runs (Playwright and axe)
```

### The two halves

| | Exploration: Range, Critic | After the shortlist gate: Extend, Align, Build, Audit, Relay |
|---|---|---|
| About | The problem, the flow, the idea | Fitting the chosen direction to the design system |
| Looks | Greybox, canvas-style, rough on purpose | Buckholt HTML and CSS |
| Design system | **None at all** | Buckholt first ("look inside the box") |

---

## One-time set-up

1. **Install Cursor** from [cursor.com](https://cursor.com) and sign in with
   your OGI account.
2. **Get the repository.** In Cursor, press `Ctrl+Shift+P`, type
   **Git: Clone** and press Enter. Paste
   `https://github.com/OGI-Product-Design/buckholt-ai.git`. Choose a folder,
   then choose **Open** when it asks. The repository is private, so Cursor
   asks you to sign in to GitHub the first time.
3. **Switch to the agents branch** (only until it's merged). Click the branch
   name in the bottom-left corner of the window (it says `main`), and choose
   `origin/cursor/ux-agents-folder-d565`.
4. **Install Node.js** (the LTS version from [nodejs.org](https://nodejs.org))
   if you want to run Audit. The other agents don't need it.
5. **Check the agents are there.** Open the Agent chat (`Ctrl+L`, or the chat
   icon at the top right) and type `/`. You should see `next`, `range`,
   `sketch`, `critic`, `extend`, `align`, `build`, `audit`, `archive` and `relay` in
   the list.
6. **Connect Figma** (for Extend and Align only). See *Connecting Figma*
   below.

### Connecting Figma

Extend writes to Figma and Align reads from it, through Figma's MCP server.
Figma's own guide is the reference:
[Figma MCP server](https://developers.figma.com/docs/figma-mcp-server/).

- Use the **remote** server, `https://mcp.figma.com/mcp`. Figma's guide says
  it's the one that can write to the canvas, and that Cursor supports it.
- Writing outside your own drafts needs a Figma **Full seat**.
- Figma's guide also suggests installing its plugin for Cursor, which adds
  Figma's own skills for writing to the canvas.
- After connecting, ask the Agent chat "What Figma tools can you see?" to
  check it worked. If it can't see any, see *Troubleshooting* below.

This is set up per person in Cursor, not in the repository, so nobody is
asked to sign in to Figma just by opening the project.

### Using the Agent chat

- Make sure the mode under the chat box says **Agent** (not Ask or Plan).
  Agent mode is the one that can write files.
- When the agent changes files, Cursor shows them with **Keep** and **Undo**
  buttons (older versions say Accept and Reject). Look at the changes, then
  keep them.
- If it goes off track, press **Stop**, and tell it what's wrong in plain
  words. For example: "Don't use Buckholt in the sandbox. Read
  `ux-agents/agents/range.md` again."
- Start a **new chat** (the `+` at the top of the panel) for each agent, so
  each one starts fresh.
- **Saving your work to GitHub.** Open Source Control (`Ctrl+Shift+G`), type
  a short message such as "Range directions for BrokerHub", choose
  **Commit**, then **Sync**. Or ask the agent: "Commit these changes with the
  message 'Range directions for BrokerHub' and push."

### Opening what the agents make

The sandbox pages and prototypes are plain HTML files. In Cursor's file list,
right-click a file such as `ux-agents/sandbox/brokerhub-signin/index.html`,
choose **Reveal in File Explorer**, then double-click it to open it in your
browser.

---

## Running each agent

Every prompt below is exactly what to type. Swap `brokerhub-signin` for
another work item's folder name when you have one.

### Next: let it work out what comes next

**Type:** `/next brokerhub-signin`

- **Reads:** the "At a glance" box in `spec.md`.
- **Does:** says which agent comes next and why, then runs it.
- **After a gate**, say what was decided in the same message, for example:
  `/next brokerhub-signin shortlist gate today with Laurence, Jon, [PM] and [engineer]: we chose direction 3 with direction 5 as a branch`.
  It logs the decision and moves on. Without a decision it stops and tells
  you what the gate needs to decide.

You can still run any agent by name, as below.

### Range: rough directions (exploration)

**Type:** `/range brokerhub-signin`

- **Reads:** the work item's `ux-brief.md` (problem and outcome),
  `discovery-summary.md` and `worklist.md`. Not the product pack, and not
  Buckholt.
- **Does:** writes 3 or 4 "how might we" prompts, then builds 5 to 10
  directions as greybox pages. Each page has its screens laid side by side,
  like a whiteboard, and you can click through them.
- **Produces:** `ux-agents/sandbox/brokerhub-signin/index.html` and
  `direction-1.html`, `direction-2.html` and so on.
- **You check:** open `index.html`. Is the spread wide enough? Is anything
  obviously missing? You can ask for more, for example:
  `/range brokerhub-signin add a direction for brokers on a phone`.
- **Expect:** every page has an "Exploration, not for build" banner. No
  colours, no Buckholt, nothing polished. **That's correct.**

### Sketch: a fully clickable prototype (exploration)

**Type:** `/sketch brokerhub-signin direction 3, with Critic's fixes`, or
describe any idea in plain words, for example
`/sketch brokerhub-signin a version where the firm gets a text message`.
Anyone can ask for one, including product managers.

- **Does:** makes one prototype you can really use: type into fields, pick
  options, see errors, go back. A "Try a scenario" panel switches between
  cases, such as "the reset email doesn't arrive". No design system, no brand.
- **Produces:** one file, such as
  `ux-agents/sandbox/brokerhub-signin/prototype-3-helper.html`, which opens
  with a double-click; the same file as a zip; and a Cursor **canvas** of it,
  which opens beside the chat and has a link. All three are listed in the
  spec.
- **Azure DevOps:** if the feature card links to an ADO epic or feature, it
  offers to add the canvas link there, and only does it if you say yes.
- **You check:** click through it. It's for trying ideas, not for deciding:
  the shortlist gate still decides.

### Critic: stress-test the directions (exploration)

**Type:** `/critic brokerhub-signin`

- **Reads:** the directions, the brief, the discovery summary and the
  worklist.
- **Does:** for each direction, covers:
  - which user needs it serves and misses;
  - edge cases;
  - constraints;
  - build effort;
  - risks.

  It then recommends up to three directions. It doesn't comment on the
  design system.
- **Produces:** section 4 of `work-items/brokerhub-signin/spec.md` (a
  scorecard and the recommendation), and the full notes in
  `ux-agents/sandbox/brokerhub-signin/critique.md`
- **You check:** take the critique and the directions to the **shortlist
  gate**: the lead and reviewing designers, the PM and an engineer. The gate
  decides, not Critic.

### Archive: log the gate decision

**Type, straight after the gate** (or use `/next` with the decision, which does the same):
`/archive brokerhub-signin log the gate: shortlist gate today with Laurence (lead designer), Jon (reviewing designer), [name] (PM) and [name] (engineer). We chose direction 3 with direction 5 as a branch.`

- **Produces:** a new entry in `work-items/brokerhub-signin/decision-log.md`
  and an updated `spec.md`.
- **You check:** read the entry. Archive only writes what you told it. If it
  asks for something missing, answer it.

### Archive: bring in work from Copilot (the bridge)

1. In Microsoft 365 Copilot, run Brief (see *Brief in Copilot* below), and
   save its UX brief as a Word or Markdown file.
2. Put that file in `ux-agents/work-items/brokerhub-signin/inbox/`. You can
   drag it into the folder in Cursor's file list.
3. **Type:** `/archive brokerhub-signin bring in the inbox`

- **Produces:** an updated `ux-brief.md` (and `discovery-summary.md` or
  `worklist.md`, if you added them), each with a "where this came from"
  header.
- **You check:** read the result against the original.

### Your anchor screens (people, after the gate)

After the shortlist gate, you design the anchor screens in Figma for the
chosen direction, using the Buckholt Figma library. Then open
`work-items/brokerhub-signin/anchors.md` and fill in:
- the Figma file;
- the page Extend should build on;
- each anchor frame's name and link;
- the list of screens still to build, with the states for each.

Copy the links straight from Figma (right-click a frame, then **Copy link to
selection**).

### Extend: build the rest in Figma

**Type:** `/extend brokerhub-signin`, then `/extend brokerhub-signin next batch`
for each batch after.

- **Needs:** the Figma connection, and `anchors.md` filled in.
- **Reads:** your anchors, the Buckholt Figma library, the worklist and the
  gate decision.
- **Does:** builds up to five screens per batch on the page you named. It
  uses library components as instances (never detached) and adds the states
  from the worklist. It never touches your anchors.
- **Produces:** new frames in Figma, and `work-items/brokerhub-signin/extend-notes.md`,
  saying what was built and assumed in each batch.
- **You check:** you and the reviewing designer review **every batch** in
  Figma before typing "next batch". Ask for changes in plain words, for
  example: "In the batch you just built, the error state needs the summary at
  the top, like anchor A1."

### Align: check the Figma work

**Type:** `/align brokerhub-signin`

- **Does:** reads the named Figma pages, read only, and lists issues by
  severity:
  - detached instances;
  - styles that aren't from the library;
  - off-scale spacing;
  - one-off text styles;
  - wording against the product pack;
  - unlisted `x/` components.
- **Produces:** `work-items/brokerhub-signin/align-report.md`
- **You check:** decide which issues are mistakes and which are deliberate.
  When the design is ready, hold the **design sign-off gate**. Then:
  1. Run `/archive brokerhub-signin log the gate: design sign-off …`.
  2. Update `design-signed-off.md` to point at the signed-off frames.

### Build: the Buckholt prototype (after design sign-off)

**Type:** `/build brokerhub-signin`

- **Reads:** `design-signed-off.md` (your signed-off frames, or the fallback:
  the existing BrokerHub build spec and Figma exports), the product pack, and
  Buckholt's rules and components. **Never the sandbox.**
- **Produces:** `ux-agents/prototypes/brokerhub-signin/index.html` and
  `PROTOTYPE.md`
- **You check:** click through it against the signed-off frames in
  `prototypes/brokerhub-login/screens/`. Is it faithful, and does it behave
  correctly?
- **Expect:** this takes longer than the other agents. It may ask questions;
  answer them.

### Audit: automated checks

**Type:** `/audit brokerhub-signin`

- **Does:** the first time, it installs the checker in `ux-agents/audit/`, so
  it needs Node.js and an internet connection. Then it runs axe, a keyboard
  walk and a hard-coded value scan, and compares the markup with Buckholt.
- **Produces:** `work-items/brokerhub-signin/audit-report.md` and
  `audit-raw.json`
- **You check:** any **Critical** issue blocks testing. Fix it (re-run
  `/build`, or ask the agent to fix that issue), then run `/audit` again.
  Audit itself never fixes anything.

### Relay: the handoff to engineering (file only)

**Type:** `/relay brokerhub-signin`

- **Checks first:** design sign-off is in the decision log, and the audit
  report has no Critical issues.
- **Produces:** `work-items/brokerhub-signin/handoff.md`: per story, a UX
  section with Given/When/Then acceptance criteria, states and the Buckholt
  component each element uses.
- **You check:** the lead and reviewing designers review it before it goes to
  engineering. It doesn't write to Azure DevOps yet.

### Brief in Copilot

Brief is set up in Microsoft 365 Copilot's Agent Builder, not in Cursor.
Follow `ux-agents/agents/copilot/brief.md`: it has the steps and the exact
instructions to paste in. Until it's run, `ux-brief.md` is a stand-in written
by hand, and it's labelled as one.

---

## Running the full demo

This is the order for the Teams call. In this branch, Range and Critic have
already been run once, so you can see their output before you try them
yourself.

| # | Step | Where | What to type or do |
|---|---|---|---|
| 1 | Show the feature card | Cursor | Open `work-items/brokerhub-signin/feature-card.md` |
| 2 | Brief writes the UX brief | Copilot | Run the Brief agent with its starter prompt |
| 3 | Bridge | Cursor | Save the brief into `inbox/`, then `/archive brokerhub-signin bring in the inbox` |
| 4 | Show the discovery summary and worklist | Cursor | Open them, and say that they're synthetic stand-ins for Insight and Map |
| 5 | Range | Cursor | `/range brokerhub-signin` (or open the existing `sandbox/brokerhub-signin/index.html`) |
| 6 | Critic | Cursor | `/critic brokerhub-signin` (or open the existing `critique.md`) |
| 7 | **Shortlist gate** | People | Decide, then `/archive brokerhub-signin log the gate: …` |
| 8 | Anchor screens | Figma | Show your anchors. "This is where design-system thinking starts." |
| 9 | Extend | Cursor and Figma | `/extend brokerhub-signin`: one batch, run before the call, then one more live if there's time |
| 10 | Align | Cursor and Figma | `/align brokerhub-signin` |
| 11 | **Design sign-off gate** | People | Decide, then `/archive brokerhub-signin log the gate: …` |
| 12 | Build | Cursor | `/build brokerhub-signin` (run it before the call; it's slow) |
| 13 | Audit | Cursor | `/audit brokerhub-signin` |
| 14 | Relay | Cursor | `/relay brokerhub-signin` |

**What's real and what's stubbed:**
- **Stubbed:** the feature card, the product pack, the discovery summary and the worklist are synthetic.
- **Not run:** Observe. Usability sessions aren't part of the demo.
- **Fallback:** if Extend or Align isn't ready in time, Build uses the earlier signed-off BrokerHub frames named in `design-signed-off.md`. Say so on the call.

## Starting a new work item

1. Create a folder in `ux-agents/work-items/`, named in lowercase with
   hyphens, for example `mobius-quote-search`.
2. Ask the agent: "Create a new work item `mobius-quote-search`, with the same
   files as `brokerhub-signin`, empty and ready to fill in." Then fill in
   `feature-card.md` and `product-pack.md` yourself, or bring them in from
   Copilot through `inbox/`.
3. Use only synthetic or anonymised data. Never copy anything from `data/`.

## Troubleshooting

- **Typing `/` doesn't show `range` and the rest.** Check that you're on the
  `cursor/ux-agents-folder-d565` branch (bottom left). Then press
  `Ctrl+Shift+P` and choose **Developer: Reload Window**. You can also check
  under **Customize → Skills** in Cursor's sidebar.
- **The agent can't be started with `/`.** Type the long form instead:
  `Follow ux-agents/agents/range.md for the work item brokerhub-signin.`
- **Range used colours or Buckholt.** Press Stop, then say: "This is
  exploration. Use only `ux-agents/sandbox/greybox.css`, with no design
  system. Read `ux-agents/agents/range.md` again."
- **The agent wants to change a file outside `ux-agents/`.** Say no. The
  agents only write inside this folder.
- **Audit says "the checker is not set up yet".** Install Node.js, then run
  `/audit` again. It sets itself up.

## Files outside this folder, and why

| File | Why |
|---|---|
| `.cursor/skills/<agent>/SKILL.md` (ten files) | So you can type `/next`, `/range`, `/sketch` and the rest. Cursor only finds skills in `.cursor/skills/`. Each is a short pointer to the definition in `ux-agents/agents/`, set to run only when you type it |
| `AGENTS.md`, three lines | `AGENTS.md` tells every task to use Buckholt, and lists which folders aren't Buckholt. The change adds `ux-agents/` and `.cursor/` to that list, and makes one exception: the greybox sandbox must not use Buckholt |
