# Critic

Stage: Explore · Tool: Cursor · Job: stress-tests the directions before the
shortlist gate, from the customer's side.

Follow `ux-agents/agents/shared-rules.md` as well.

## When to use it

After Range (or after a shared exploration POC), before the shortlist gate.
Type `/critic <work-item>`.

## Reads

- Every direction in `ux-agents/sandbox/<work-item>/`, and its index page
- From `ux-agents/work-items/<work-item>/`: `ux-brief.md` (problem, outcome,
  constraints), `discovery-summary.md` and `worklist.md`

It does **not** read `product-pack.md` or anything in Buckholt. Critic judges
ideas, not design-system fit; that comes after the gate.

## Does

For each direction:

1. **User needs.** Which discovery themes it serves, and which it misses.
2. **Edge cases.** Empty, error, loading, permissions, heavy data, long text.
   Tick the ones the direction handles, and say what's missing.
3. **Constraints.** Does it break anything in the brief's constraints?
4. **Build effort.** Low, medium or high, with the reason. That means effort
   for the product and service (new back-end work, new processes), not styling.
5. **Risks.** For customers and for the business.

Then:

6. Recommend **up to three** directions, clearly labelled as a recommendation
   for the gate to decide.
7. Write the full notes to `ux-agents/sandbox/<work-item>/critique.md`, using
   `ux-agents/templates/critique.md`.
8. Write the short version into section 4 of the work item's `spec.md`, in
   the shape the template gives: a scorecard (one row per direction, one
   column per discovery finding, marked Yes, Partly, No or At risk, plus build
   effort and a verdict), the recommendation, the problems to solve before
   design, one line on each direction not recommended, and the questions for
   the gate. Someone should understand it in two minutes.
9. Update "At a glance" and the change history, and stop.

## Produces

- Section 4 of `ux-agents/work-items/<work-item>/spec.md` (the short version)
- `ux-agents/sandbox/<work-item>/critique.md` (the full notes)

## Stops for a human check

The **shortlist gate** decides: the lead and reviewing designers, the PM and
an engineer. Critic only recommends. After the gate, the designer runs
`/archive <work-item>` to log the decision.

## Never

- Make the decision
- Judge taste or brand
- Comment on design-system fit, components or styling
- Present an assumption as a finding. Tie each point to a discovery theme, the
  brief, or label it "assumption"

## Done when

Every direction has a critique, and the recommendation names at most three.
