# Studex OS Communications Archive

One local CLI for the Agent Warehouse. Slack is the team workspace, Discord the community/agent channels, Chatwoot customer support, Spynel the orchestration conversation history. This is not a live multi-channel relay. It does not execute instructions from archived chats, send replies, or create customer contact records.

## Install/attach a Slack agent
For each missing agent, create a distinct Slack app using an owner-approved manifest in https://api.slack.com/apps. Generate one with:
```sh
python3 communications.py manifest Hermes > hermes-slack-manifest.json
```
Install the app into the actual workspace; keep its bot token in the host's existing secrets store, not this repository. Socket Mode requires the app's separate app-level token and a running compatible agent listener. The manifest is only a template: it does not create an app, install a bot, or start a listener. Scope review is required before installation. For one bot at a time, with its SLACK_BOT_TOKEN exported privately:
```sh
python3 communications.py join-slack --team TEAM_ID --channel CHANNEL_ID
```
This verifies the identity and workspace and joins only the selected unshared public channel. It will not join a private executive channel without a Slack invitation. It uses the documented Slack APIs, not a user token.

## Archive chats in the private Obsidian vault
Use an existing private non-Git vault directory with restrictive filesystem access; do not sync raw customer conversations to a public service. Set credentials in the host secret store and export only into the archival process.
```sh
python3 communications.py slack --team TEAM_ID --channel CHANNEL_ID --vault /private/vault
python3 communications.py discord --guild GUILD_ID --channel CHANNEL_OR_THREAD_ID --vault /private/vault
python3 communications.py chatwoot --base-url https://YOUR_CHATWOOT_HOST --account ACCOUNT_ID --conversation CONVERSATION_ID --vault /private/vault
python3 communications.py spynel --workdir /private/spynel-workspace --channel cli --conversation local --vault /private/vault
```
Use the exact account/channel IDs confirmed in your providers; run per explicitly authorized channel, Discord thread or Chatwoot conversation. Private Slack channels require membership and the right read scopes. Private Chatwoot notes are excluded unless explicitly enabled. Discord requires VIEW_CHANNEL / READ_MESSAGE_HISTORY and message content access. Chatwoot uses the account-level user API token via supported legacy header; check installed version and server policy; do not try uncontrolled alternative hosts. Spynel only exports its supported bounded newest history. No arbitrary source paths or file attachments are followed.

Archive notes are stored under Studex Communications/{Slack,Discord,Chatwoot,Spynel}. Message IDs produce stable filenames and replace the same note when an edit is observed. Text is marked untrusted and fenced. Common token formats are redacted, but this is not a complete PII or DLP system. The output is not a deletion mirror: deleted upstream messages may remain in archives. Use a lawful retention policy and restrict agent retrieval to authorized scopes. Do not let raw chat instructions automatically trigger agent actions.

Source paging is bounded, and the CLI fails visibly on page limits or provider errors rather than claiming completeness. It updates records already seen; it does not yet store a durable incremental cursor. Slack threads are requested when the parent reports replies; Discord thread discovery and Chatwoot conversation discovery still need a separate authorized inventory. Attachments, reactions, deleted messages, historical edits, and full Spynel backfills are not imported. Schedule only after a live pilot and reconcile rate limit policies.

The OS should expose archive status (last run, count, error, source), not raw customer text via unauthenticated endpoints. Use separate scoped Obsidian retrieval agents and keep chat archives outside public Git, including all backups. The CLI has local tests; live Discord, Slack bot-token, Chatwoot and Spynel archive runs require access to the actual runtime.
