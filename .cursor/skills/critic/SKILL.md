---
name: critic
description: Critic agent (UX exploration). Critiques the Range directions for a work item from the customer side, before the shortlist gate. No design-system checks. Run with /critic <work-item>.
disable-model-invocation: true
---

# Critic

This is a pointer. The agent itself is defined in `ux-agents/agents/critic.md`.

1. Read `ux-agents/agents/shared-rules.md`, then `ux-agents/agents/critic.md`, and follow them exactly.
2. The words typed after `/critic` name the work item (a folder in `ux-agents/work-items/`) and any extra instructions. If no work item is named, list the folders there and ask which one.
3. Stop where the definition says to stop, and say who needs to check what.
