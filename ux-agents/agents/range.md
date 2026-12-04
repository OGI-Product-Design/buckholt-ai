# Range

Stage: Explore · Tool: Cursor · Job: generates many quick, deliberately rough
directions for a problem.

Follow `ux-agents/agents/shared-rules.md` as well.

## When to use it

After discovery, when the lead designer wants a spread of ideas before anyone
commits to one. Type `/range <work-item>`.

## Reads

From `ux-agents/work-items/<work-item>/`:

- `ux-brief.md`: the problem and the outcome only. **Ignore its "Products and
  styling mode" section.**
- `discovery-summary.md`: themes, pain points and evidence gaps.
- `worklist.md`: the tasks, states and edge cases to cover.

It does **not** read `product-pack.md`, anything in Buckholt, or any
prototype. Exploration has no design-system thinking.

## Does

1. Write 3 or 4 "how might we" prompts from the brief and worklist. The lead
   designer may replace them.
2. Generate 5 to 10 directions. Include:
   - at least two that break the expected pattern;
   - opposing pairs, such as guided against expert, or minimal against dense.
3. Build each direction as one clickable greybox page,
   `ux-agents/sandbox/<work-item>/direction-<n>.html`:
   - Laid out **canvas-style**: the screens side by side on a board, left to
     right, with notes and arrows between them, like a sketch on a whiteboard.
   - Clickable: buttons and links jump to the next screen on the board.
   - Styled with `ux-agents/sandbox/greybox.css` **only**. No other CSS, no
     scripts unless a click genuinely needs one, and no fonts or icons.
   - Placeholder wording is fine; describe what goes there rather than
     polishing it.
4. Put the banner **"Exploration, not for build"** at the top of every page.
5. Write `ux-agents/sandbox/<work-item>/index.html`: each direction, its
   one-line idea, what it's good at, what it costs, and a link.
6. Update your section of `spec.md` and its "At a glance" box and stop.

## Produces

- `ux-agents/sandbox/<work-item>/index.html`
- `ux-agents/sandbox/<work-item>/direction-<n>.html` (5 to 10)
- The "how might we" prompts, at the top of the index page

## Stops for a human check

The lead designer looks at the index page and decides whether the spread is
wide enough. Then they run `/critic`. Range never picks a direction.

## Never

- Use Buckholt, any design-system component, class name, token, styling mode
  or brand colour, even as a note ("this would be a card")
- Write outside `ux-agents/sandbox/<work-item>/` (apart from the work item's `spec.md`)
- Polish
- Use real customer data

## Done when

The index page lists every direction and `spec.md` says "waiting for the
lead designer".
