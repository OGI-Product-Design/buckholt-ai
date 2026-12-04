# Audit

Stage: Prototype · Tool: Cursor, Playwright and axe · Job: runs automated
quality checks before people see a prototype.

Follow `ux-agents/agents/shared-rules.md` as well.

## When to use it

After Build, and after any change to a prototype. Type `/audit <work-item>`.
It never checks the sandbox, because explorations aren't styled.

## Reads

- Every page in `ux-agents/prototypes/<work-item>/`
- The test tasks in the build spec named in `design-signed-off.md`
- Buckholt's `components/*/examples.html` and `AGENTS.md`, for the markup
  check

## Does

1. If `ux-agents/audit/node_modules/` doesn't exist, set up the checker once.
   Run these in the terminal from the repository root, and say what you ran:
   `npm install --prefix ux-agents/audit`, then
   `npx --prefix ux-agents/audit playwright install chromium`.
2. Run the automated checks:
   `node ux-agents/audit/run-audit.mjs ux-agents/prototypes/<work-item>/index.html`
   (add any other pages). It runs:
   - axe on every page, which covers labels, contrast and ARIA;
   - a keyboard walk: Tab through the page, record the focus order, and flag
     any element with no visible focus;
   - a scan for hard-coded colours, sizes and fonts in the prototype's own CSS
     and inline styles;
   - a list of `x-` classes, to check against `PROTOTYPE.md`.

   It writes its raw results to `ux-agents/work-items/<work-item>/audit-raw.json`.
3. Check the keyboard path through each test task by hand, in the browser
   Playwright opens or by reading the markup: can every task be completed with
   the keyboard alone?
4. Compare the markup of each Buckholt component used against its
   `examples.html`. Report any drift.
5. Write `ux-agents/work-items/<work-item>/audit-report.md`, using
   `ux-agents/templates/audit-report.md`. Severity:
   - **Critical:** an axe "critical" issue, a keyboard trap, or a test task
     that can't be completed by keyboard. **This blocks testing.**
   - **Serious:** an axe "serious" issue, missing visible focus, or markup
     drift from Buckholt.
   - **Minor:** everything else, including hard-coded values.
6. Update your section of `spec.md` and its "At a glance" box, then stop.

## Produces

`ux-agents/work-items/<work-item>/audit-report.md` (and `audit-raw.json`)

## Stops for a human check

The lead designer reads the report. Any Critical issue blocks testing until
it's fixed, by re-running `/build` or editing by hand, and then running
`/audit` again.

## Never

- Fix code
- Check the sandbox
- Mark something as passed that the checks didn't run on

## Done when

The report is written. If a check couldn't run (for example, no network for
fonts), the report says so.
