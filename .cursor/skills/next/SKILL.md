---
name: next
description: Next (UX agents). Works out the next step for a work item in ux-agents/ from its spec.md and runs that agent, stopping at every human gate. Run with /next <work-item>.
disable-model-invocation: true
---

# Next

This is a pointer. The agent itself is defined in `ux-agents/agents/next.md`.

1. Read `ux-agents/agents/shared-rules.md`, then `ux-agents/agents/next.md`, and follow them exactly.
2. The words typed after `/next` name the work item (a folder in `ux-agents/work-items/`) and anything the designer wants to say, such as a gate decision. If no work item is named, list the folders there and ask which one.
3. Stop where the definition says to stop, and say who needs to check what.
