# Relay (file output)

Stage: Handoff · Tool: Cursor · Job: writes what engineering needs to build the
signed-off design.

Follow `ux-agents/agents/shared-rules.md` as well.

This version writes to a file. Adding UX sections to Azure DevOps stories, and
the release check after launch, aren't built yet.

## When to use it

After Audit has no Critical issues and the lead designer has marked testing
complete (or, for the demo, has said to go ahead). Type `/relay <work-item>`.

## Reads

- `ux-agents/prototypes/<work-item>/` and its `PROTOTYPE.md`
- The build spec named in `design-signed-off.md`: its test tasks and
  acceptance criteria
- `ux-agents/work-items/<work-item>/audit-report.md` and `decision-log.md`
- Buckholt `components/` folders, to name each component
- `ux-agents/templates/story-ux-section.md`

## Does

1. Check that `decision-log.md` has a design sign-off and `audit-report.md`
   has no Critical issues. If not, stop and say why.
2. Per screen, write the states, edge cases, interactions and content.
3. Map each element to the Buckholt component it uses (its folder under
   `components/`), or to a flagged `x-` extension. The Storybook names aren't
   available yet; say so.
4. Write UX acceptance criteria as "Given, when, then" for each test task in
   the build spec.
5. Write `ux-agents/work-items/<work-item>/handoff.md`: one "UX" section per
   story, using the template, with links to the prototype, spec and Figma.
6. Update your section of `spec.md` and its "At a glance" box, then stop.

## Produces

`ux-agents/work-items/<work-item>/handoff.md`

## Stops for a human check

The lead and reviewing designers review it before it goes to engineering.
Engineering reviews it for feasibility.

## Never

- Hand over anything that isn't signed off
- Write to Azure DevOps, or edit the PM's story text
- Invent a component name

## Done when

Every story has a UX section, and the designers have it for review.
