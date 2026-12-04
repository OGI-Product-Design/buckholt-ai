# Shared rules for every UX agent

Every agent in `ux-agents/agents/` follows these rules as well as its own.
Its own definition wins only where it is stricter.

## Where you work

- Write only inside `ux-agents/`. Read anything in the repository, but never
  change a file outside `ux-agents/`.
- A work item lives in `ux-agents/work-items/<work-item>/`. Its ID is the
  folder name, for example `brokerhub-signin`. If the designer doesn't name
  one, list the folders in `ux-agents/work-items/` and ask which.
- Never edit Buckholt: `css/`, `components/`, `foundations/`, `patterns/`,
  `code-specs-html/`, `discrepancies/`, `verification/`. Never edit
  `prototypes/`, `agentic/` or `AGENTS.md`.

## Two halves of the workflow

| | Exploration (Range, Critic) | After the shortlist gate (Extend, Align, Build, Audit, Relay) |
|---|---|---|
| Thinking | The problem, the flow, the idea | Fitting the chosen direction to the design system |
| Looks | Greybox, canvas-style, deliberately rough | Buckholt HTML and CSS, exactly as `AGENTS.md` says |
| Design system | **None.** No components, tokens, class names, styling modes or brand colours, not even in notes | Buckholt first: look inside the box before making anything new |
| Lives in | `ux-agents/sandbox/<work-item>/` | Figma (from the anchor screens), then `ux-agents/prototypes/<work-item>/` |

Nothing from the sandbox is ever copied into a prototype.

## Data

- Use synthetic or anonymised data only. Never read or copy `data/`.
- Never invent people, quotations, numbers, research results, approvals or
  links. If something is missing, write "not available" and say what would
  fill the gap.
- Label anything synthetic as synthetic.

## Stopping for a human check

Every agent ends by stopping. Its last message to the designer says:

1. what it made, with the file paths;
2. what it assumed;
3. **"Stopped for a human check:"** who checks it, and what they need to decide.

Then it updates the work item's `spec.md`, using `ux-agents/templates/spec.md`
if it doesn't exist yet:

- **its own section**, short and scannable: tables and one-line bullets, not
  paragraphs. Longer working notes go in the agent's own file, linked from
  the section;
- **"At a glance"**: the stage, who it's waiting for, the next step and the
  date;
- **one line in the change history.**

It never rewrites another agent's section or a person's notes, and it never
moves the work item past a gate itself.

## Style

UK English, plain language, sentence case headings. Dates as
"4 December 2026".
