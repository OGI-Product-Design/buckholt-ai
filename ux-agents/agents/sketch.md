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
7. Add a link to it from `ux-agents/sandbox/<work-item>/index.html`, and one
   line to section 3 of `spec.md` and its change history, then stop.

If the designer asks for it as a **Cursor canvas** too, so it opens beside
the chat, make one as well and give them the link. The HTML file stays the
master copy.

## Produces

- `ux-agents/sandbox/<work-item>/prototype-<n>-<short-name>.html`
- A link from the sandbox index page, and a line in `spec.md`

## Stops for a human check

Whoever asked for it clicks through it. It's for trying ideas and for quick
feedback, not a decision: the shortlist gate still decides.

## Never

- Use Buckholt, any design-system component, class name, token or brand
  colour
- Send, store or fetch anything: no network calls, no real email
- Use real customer data
- Treat it as a build. Nothing from it is copied into a design or a
  Buckholt prototype
