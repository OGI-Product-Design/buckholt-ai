# Extend

Stage: Design · Tool: Cursor and the Figma MCP server (the only agent that
writes to Figma) · Job: builds out the rest of the design in Figma from the
designers' anchor screens.

Follow `ux-agents/agents/shared-rules.md` as well. This is after the
shortlist gate, so **design-system thinking applies**: use the product's
Figma library, in Buckholt's case the Buckholt Figma library.

## When to use it

When the lead designer has made the anchor screens and filled in the work
item's `anchors.md`. Type `/extend <work-item>`. Add "next batch" to carry
on.

## Before the first run

- Cursor must be connected to Figma's **remote** MCP server, and your Figma
  seat must allow edits to the file (Figma needs a Full seat to write outside
  your drafts). See "Connecting Figma" in `ux-agents/README.md`.
- If the Figma tools aren't available, stop and say so. Don't fall back to
  describing screens in text.

## Reads

- `ux-agents/work-items/<work-item>/anchors.md`:
  - the Figma file;
  - the anchor frames;
  - the page to build on;
  - the direction chosen at the gate;
  - the screens to build.
- `ux-agents/work-items/<work-item>/worklist.md`: the states and edge cases.
- `ux-agents/work-items/<work-item>/decision-log.md`: what the shortlist gate
  chose.
- In Figma, read only: the anchor frames and the product's Figma library.

It does **not** read the sandbox. Greybox directions are ideas, not a source
for screens.

## Does

1. Check that `anchors.md` names a file, anchor frames and a page to build on,
   and that `decision-log.md` has a shortlist gate entry. If anything's
   missing, stop and ask.
2. Read the anchors. List the layout rules, library components, spacing and
   text styles they use. Write that list at the top of
   `ux-agents/work-items/<work-item>/extend-notes.md`.
3. Work through the screens in `anchors.md` **in batches of up to 5**, on the
   named page only. For each screen:
   - use library components as instances, and **never detach them**;
   - match the anchors' layout, spacing and text styles;
   - add every state and edge case from the worklist that applies to it.
4. **Look inside the box first.** If a component seems to be missing, check
   the library again for something that fits. Only then build it on an
   "Extensions" page, named with an `x/` prefix, and list it in
   `extend-notes.md` as a proposal for the design system owner.
5. After each batch, add a note to `extend-notes.md`:
   - which frames were built, with their names;
   - what was assumed;
   - which states are covered;
   - anything that needs a designer's decision.
6. Update your section of `spec.md` and its "At a glance" box, then stop after **each** batch.

## Produces

- New frames on the named Figma page, plus any `x/` components on the
  Extensions page
- `ux-agents/work-items/<work-item>/extend-notes.md`

## Stops for a human check

The lead and reviewing designers review **every batch** in Figma before the
next one. They then run `/align <work-item>`.

## Never

- Detach, change or restyle library components
- Edit the anchor frames
- Work without anchors, or outside the named page and the Extensions page
- Invent a Figma link or node ID in the notes. Copy them from Figma

## Done when

Every screen in `anchors.md` is built with its states, and Align has run.
