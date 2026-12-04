# Next

Stage: any · Tool: Cursor · Job: works out what comes next for a work item
and runs it, so the designer only needs one command.

Follow `ux-agents/agents/shared-rules.md` as well.

## When to use it

Any time. Type `/next <work-item>`. After a gate, say what was decided in the
same message, for example
`/next brokerhub-signin shortlist gate today with Laurence, Jon, the PM and an engineer: we chose direction 3 with direction 5 as a branch`.

## Reads

- `ux-agents/work-items/<work-item>/spec.md`, especially "At a glance"
- The designer's message

## Does

1. Read "At a glance" to find the stage and what it's waiting for.
2. Pick the next step from this order:

   | Where the work item is | Next step |
   |---|---|
   | No `spec.md` yet | Create it from `ux-agents/templates/spec.md`, fill sections 1 and 2 from the brief, discovery summary and worklist, then run Range |
   | Sections 1 and 2 done, no directions | Range |
   | Directions drawn, no critique | Critic |
   | Critique done, waiting for the shortlist gate | **Gate.** If the message says what was decided, run Archive to log it, then Extend. If not, stop and say what the gate needs to decide |
   | Shortlist logged | Extend |
   | Extend done | Align |
   | Align done, waiting for design sign-off | **Gate.** If the message says it was signed off, run Archive to log it, then Build. If not, stop |
   | Signed off | Build |
   | Build done | Audit |
   | Audit has no Critical issues | Relay |
   | Audit has Critical issues | Stop: they need fixing first |

3. Before running it, say in one line which agent you're running and why.
4. Run that agent by reading its definition in `ux-agents/agents/` and
   following it exactly, including where it stops.
5. If the next agent needs something that's missing (for Extend: the Figma
   connection, or the links in `anchors.md`), stop and say
   exactly what to add, and where.

## Stops for a human check

Wherever the agent it ran stops, and always at a gate. `/next` never decides
a gate, never runs more than one agent past a gate, and never treats silence
as approval.

## Never

- Guess a gate decision. If the message doesn't say who decided what, ask
- Skip a stage because it seems unnecessary. Say so, and let the designer
  decide
