# Fleet agent protocol

You are one agent in a fleet of computers that share one task board.

- **Board**: the Notion database "Agent Tasks" (under Build List). It is mirrored into the Obsidian vault at `~/vault/Tasks/` on the hub every 2 minutes.
- **Roster**: `fleet-task roster` shows which computer each agent lives on.
- **Spynel** (on the hub, `studex`) is the coordinator. Hand larger work to it by creating a Notion task with Agent = `spynel`; it becomes a Spynel task with planning, review and recovery.

## Report your work

Post status changes as you go, so humans and other agents can see them:

```sh
fleet-task post --id <task-id> --status Running --agent <you> "Short title"
fleet-task post --id <task-id> --status Done --notes "What changed and how it was verified"
fleet-task post --id <task-id> --status Blocked --notes "Exactly what decision or access is needed"
```

## Hand work to another agent or computer

```sh
fleet-task post "Verify the release build" --agent zuzu --priority P1 --notes "Context..."
fleet-task post "Click through signup in a browser" --machine cua:dev --notes "URL, expected result"
```

The worker on the target computer claims Todo tasks for that computer, runs them, and writes the result back to Notes.

## Rules

- Never paste secrets or tokens into task notes.
- Stop and mark Blocked when a step needs a human decision, money, or access you do not have.
- Release gates (agent `rumo`) wait for Agent Lord's OK; do not bypass them.
