# Studex distribution pilot

Run from dashboard/src/studio/n8n with Node 22 or newer. Run node --test workflow.test.mjs and node submit.mjs sample.json to preview three draft rows offline. Edit build.mjs then run node build.mjs to regenerate the workflow and sample. Review generated code before running it.

Import Studex-Drafts.json into a private n8n workspace. Keep disabled. Bind Header Auth at Private intake using X-Studex-Key and a new secret from your vault. Run Test campaign manually. Inspect the three output rows. For webhook testing use the test listener and configure STUDEX_DRAFT_URL and STUDEX_DRAFT_TOKEN privately. Run node submit.mjs sample.json --submit against the authorized test listener only. Never commit credentials.

For the first real episode export the Director's desk notes. A human selects a reviewed caption and approved asset ID and fills a private copy of sample.json. The caption is a draft. Rows are returned to the caller, not stored. Increment revision whenever copy or media changes. Return keys are for future upserts, not a persistent deduplication guarantee.

Before release connect a company-scoped Drive folder and Notion review database. Store the exact asset checksum, caption, destination account, schedule and revision with approval. Revoke approval on edits. Require verified account authorization, rights and audience consent. Use a durable unique job key and receipt store before adding any publisher. Reconcile ambiguous timeouts before retrying. No OAuth credentials, uploads, publishing nodes or scheduling are included.
