# Sketch

Stage: Explore · Tool: Cursor · Job: turns one direction, or an idea in
plain words, into a fully clickable prototype with no design system, so
people can try it rather than read about it.

Follow `ux-agents/agents/shared-rules.md` as well. Anyone can ask for one:
designers, product managers, engineers.

## When to use it

Any time during exploration. Common moments:
- after Range, to make the strongest one or two directions feel real;
- after Critic, to try the fixes it suggested;
- when someone has an idea and wants to see it working.

Type `/sketch <work-item> <which direction, or the idea>`, for example
`/sketch brokerhub-signin direction 3, with Critic's fixes`, or
`/sketch brokerhub-signin a version where the firm gets a text message instead of an email`.

## Reads

- From `ux-agents/work-items/<work-item>/`: `ux-brief.md` (problem, outcome
  and constraints only), `discovery-summary.md`, `worklist.md` and `spec.md`
- The direction's page in `ux-agents/sandbox/<work-item>/`, if one is named

Like Range, it does **not** read `product-pack.md`, Buckholt or any prototype.

## Does

1. Write one **self-contained HTML file**,
   `ux-agents/sandbox/<work-item>/prototype-<n>-<short-name>.html`, with its
   styles and script inside it, so it opens with a double-click from
   anywhere, even from a zip.
2. Make it **fully clickable**: one screen at a time, real text fields,
   choices that branch, validation errors, and the browser's back button
   working.
3. Add a **"Try a scenario"** panel beside the screen with switches for the
   cases that matter (for example "the password is correct", "reset emails
   arrive"), so people can see each path without fake data.
4. Keep it **unbranded**: system font, black, white and greys, no logos, no
   brand colours, no design-system components. Clean enough to judge the
   flow, plain enough that nobody mistakes it for a design.
5. Put the banner **"Exploration prototype, not for build"** at the top.
   Label anything simulated, and mark wording that's still to research.
6. Keep it usable: labelled fields, a visible focus outline, and errors that
   say what to do.
7. Make the same prototype as a **Cursor canvas**, so it opens beside the
   chat and has a link people can open. The HTML file in the repository is
   the master copy; if the two ever differ, the HTML file wins.
8. Zip the HTML file to
   `ux-agents/sandbox/<work-item>/prototype-<n>-<short-name>.zip`, for anyone
   who wants to download it.
9. Add a link to the HTML file from `ux-agents/sandbox/<work-item>/index.html`.
   In section 3 of `spec.md`, add one line with the file, the zip and the
   canvas link, and add a line to the change history.
10. **Azure DevOps (ask first).** If `feature-card.md` links to an Azure
    DevOps epic, feature or story, show the designer exactly what you would
    add: a hyperlink to the canvas, and a one-line comment saying what the
    prototype shows and that it's an exploration, not a design. Add it only
    if they say yes, then read the work item back to check it's there, and
    note it in the spec's change history. If there's no ADO link, or the
    Azure DevOps tools aren't connected, say so and skip this step.
11. Stop.

## Produces

- `ux-agents/sandbox/<work-item>/prototype-<n>-<short-name>.html` (the master copy)
- The same file zipped, alongside it
- A Cursor canvas of the prototype, with its link
- A link from the sandbox index page, and a line in `spec.md`
- If the designer agrees, a link and comment on the Azure DevOps work item

## Stops for a human check

Whoever asked for it clicks through it. It's for trying ideas and for quick
feedback, not a decision: the shortlist gate still decides.

## Never

- Use Buckholt, any design-system component, class name, token or brand
  colour
- Send, store or fetch anything: no network calls, no real email
- Use real customer data
- Post to Azure DevOps without the designer saying yes
- Treat it as a build. Nothing from it is copied into a design or a
  Buckholt prototype
