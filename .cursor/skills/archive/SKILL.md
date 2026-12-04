---
name: archive
description: Archive agent, bridge slice. Brings Copilot work from a work item inbox into ux-agents/, or logs a gate decision. Run with /archive <work-item> and say which.
disable-model-invocation: true
---

# Archive

This is a pointer. The agent itself is defined in `ux-agents/agents/archive.md`.

1. Read `ux-agents/agents/shared-rules.md`, then `ux-agents/agents/archive.md`, and follow them exactly.
2. The words typed after `/archive` name the work item (a folder in `ux-agents/work-items/`) and any extra instructions. If no work item is named, list the folders there and ask which one.
3. Stop where the definition says to stop, and say who needs to check what.
