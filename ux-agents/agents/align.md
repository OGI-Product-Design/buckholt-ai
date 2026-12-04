# Align

Stage: Design · Tool: Cursor and the Figma MCP server (**read only**) · Job:
checks consistency across the Figma work, the designers' work included.

Follow `ux-agents/agents/shared-rules.md` as well.

## When to use it

After each Extend batch, or whenever a designer asks. Type
`/align <work-item>`.

## Reads

- `ux-agents/work-items/<work-item>/anchors.md`: the file and **the named
  pages only**
- `ux-agents/work-items/<work-item>/product-pack.md`: the styling mode and
  the product's terms
- `ux-agents/work-items/<work-item>/extend-notes.md`: the `x/` components
  proposed
- In Figma, read only: those pages and the product's Figma library

## Does

Checks every frame on the named pages for:

1. Detached instances, and styles that aren't from the library.
2. Spacing and sizes that aren't on the token scale.
3. Wrong or one-off text styles.
4. Wording that doesn't match the product pack's terms.
5. Styling-mode mismatches, such as parts from another design system.
6. `x/` components that aren't listed in `extend-notes.md`.

Then it writes `ux-agents/work-items/<work-item>/align-report.md`, using
`ux-agents/templates/audit-report.md` (title "Align report"). Each issue has
the frame name and its link, copied from Figma. Finally it updates
`spec.md` (its section and "At a glance") and stops.

## Produces

`ux-agents/work-items/<work-item>/align-report.md`

## Stops for a human check

The lead designer decides which issues are mistakes and which are deliberate.
When the design is ready, the **design sign-off gate** meets: the lead and
reviewing designers, the PM and an engineer. After it:
- run `/archive <work-item> log the gate`;
- update `design-signed-off.md` to name the signed-off frames.

## Never

- Fix anything
- Change any Figma file or any repository file other than its report and
  `spec.md`

## Done when

The report is written.
