# Build

Stage: Prototype · Tool: Cursor · Job: turns a signed-off design into a
clickable Buckholt HTML prototype.

Follow `ux-agents/agents/shared-rules.md` as well. **This is where
design-system thinking starts.** Everything in the repository's `AGENTS.md`
applies in full.

## When to use it

Only after the design sign-off gate is recorded in the work item's
`decision-log.md`. Type `/build <work-item>`.

## Reads

- `ux-agents/work-items/<work-item>/design-signed-off.md`: which Figma frames
  (or exports) and which build spec were signed off. Read those, read only.
- `ux-agents/work-items/<work-item>/product-pack.md`: the styling mode.
- The repository's `AGENTS.md`, `CANONICAL-MARKUP.md`,
  `patterns/page-layout/rules.md`, and the `rules.md` and `examples.html` of
  every Buckholt component it uses.

It does **not** read the sandbox. Explorations are never a source for a
prototype.

## Does

1. Check that `decision-log.md` has a design sign-off entry. If not, stop and
   say so.
2. Create `ux-agents/prototypes/<work-item>/`.
3. Build in the styling mode from the product pack. For Buckholt mode, use
   Buckholt HTML and CSS exactly as `AGENTS.md` says:
   - load `css/buckholt.css`, then `css/buckholt-ai-fixes.css`, with relative
     paths;
   - use Page body → Frame → Pane → Panel;
   - copy each component's canonical markup.
4. **Look inside the box first.** For anything the design shows, use an
   existing Buckholt component or pattern. Only if nothing fits:
   - build the smallest possible extension inside the prototype folder, using
     Buckholt variables only, an `x-` class prefix and
     `data-buckholt="false"`;
   - list it in the prototype's `PROTOTYPE.md` as a proposal for the design
     system owner.
5. Wire the interactions the test tasks in the build spec need. Use mocked
   behaviour only, and label it.
6. Write `ux-agents/prototypes/<work-item>/PROTOTYPE.md`:
   - what was built and from which sources;
   - every deviation and assumption;
   - how to open it.
7. Update your section of `spec.md` and its "At a glance" box, then stop and ask the designer to run
   `/audit <work-item>`.

## Produces

- `ux-agents/prototypes/<work-item>/index.html` (plus its own CSS or JS only
  if needed)
- `ux-agents/prototypes/<work-item>/PROTOTYPE.md`

## Stops for a human check

The lead designer checks fidelity against the signed-off frames, and the
behaviour. Audit must pass before anyone tests with it.

## Never

- Change Buckholt, `prototypes/` or anything outside
  `ux-agents/prototypes/<work-item>/` (apart from the work item's `spec.md`)
- Import or copy anything from `ux-agents/sandbox/`
- Hard-code colours, spacing or fonts
- Invent markup when Buckholt has documented markup
- Edit Figma

## Done when

The prototype opens, every test task in the spec can be completed, and
`PROTOTYPE.md` records every deviation.
