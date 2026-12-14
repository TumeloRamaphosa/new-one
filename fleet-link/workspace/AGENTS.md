# Fleet agent protocol

You are one agent in a fleet of computers that share one task board.

- **Board**: the Notion database "Agent Tasks" (under Build List). It is mirrored into the Obsidian vault at `~/vault/Tasks/` on the hub (`section-9`) every 2 minutes.
- **Roster**: `fleet-task roster` shows which computer each agent lives on; `fleet/roster.json` also has roles and review pairs.
- **Spynel** (on `section-9`, workspace `~/agenthub/studio`) is the orchestrator. Hand larger work to it by creating a task with Agent = `spynel`; it becomes a Spynel task with planning, review and recovery.

## Agents

nibb (scout), quill (research), plix (writer), rumo (shipper) on section-9;
toro (coder), vexa (reviewer), zuzu (tester), bloop (designer) on project-2571;
spynel and hermes claim their own tasks.

When toro finishes a task it moves to Review and vexa gets a `review:<task-id>` task.
Vexa: test the change without fixing it, and end the reply with one line, `VERDICT: PASS - <evidence>` or `VERDICT: FAIL - <what to fix>`.
The worker applies it: PASS closes toro's task, FAIL sends it back to toro with the reason, and a second FAIL marks it Blocked for a human.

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

- Keys come only from the environment (`~/.config/agenthub/secrets.env`). Never paste secrets or tokens into task notes, prompts, or commits.
- Ask before anything that writes outside your working directory, costs money, deletes data, or pushes.
- If the same step fails twice, stop and mark the task Blocked with both errors.
- Stop and mark Blocked when a step needs a human decision, money, or access you do not have.
- Release gates (agent `rumo`) wait for Agent Lord's OK; do not bypass them.
