# Director’s desk

From dashboard run npm install and npm run build:hub. Follow dashboard/README.md for Flask and open /hub/#studio. For the standalone Node host use npm run build and npm start, then /#studio. Use localhost or HTTPS for voice. Test with node --test src/studio/director.test.js and npm test.

Select a company and review dictated text before requesting drafts. Local footage is for human preview. Markers and video stay out of bridge requests. The bridge receives company, brief, shot cards and earlier non-sample drafts. The configured model provider can be external. Browser dictation and speech may use external services. Do not enter confidential material without authorization. Export before leaving, editing or changing jobs. Logs are transient. Review generated Markdown as untrusted text before import.

## Founder workflow

1. Choose a single company, one historical source and a future outcome. Use the cinematography skill for camera direction. Run the queue, check actual response states and export notes.
2. Privately assign one episode ID to the Notion card, Obsidian note and approved Drive asset folder. Keep source rights, footage and sensitive notes private. Commit sanitized manifests and tests only. Graphify review is manual until connected.
3. For an approved pilot, add a read-only Drive asset picker, timestamped worker receipts, then renderer adapters. Use job ID, worker, input revision, output URI, checksum and test result for each receipt. Herdr should link to authenticated sessions only. Never evaluate generated commands.
4. Confirm the deployment provider before adding a staging adapter. Require preview URL, tests, rollback revision and explicit release approval. For this UI rollback restore the previous dashboard sources and matching build together.

No background worker, external synchronization, automatic rendering or deployment is enabled. Agent labels identify model-bridge personas, not remote shell sessions.
