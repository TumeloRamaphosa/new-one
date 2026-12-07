# Dark Factory night sync plan: corrected draft (Sat 7 Nov 2026)
Status: DRAFT. Nothing gets paused, toggled or scheduled until Agent Chief Lord says yes.

## Correction to the 5 Nov proposal
The 5 Nov draft treated "pause iCloud" as simple. It isn't. iCloud Drive has no supported pause-and-resume switch that we can assume exists. Turning off Desktop & Documents every night, or signing out of iCloud, is **not** a safe routine: it can move files, remove local copies or change which files are available offline. We are dropping that idea. We will not toggle settings, force-kill `bird` or `fileproviderd`, or build our own automation.

## Google Drive (by hand, only after his yes)
1. At about 22:00 SAST, he uses the Drive menu-bar icon: Settings (gear), then **Pause syncing**.
2. Check: the Drive icon shows Paused, and the Google Drive process's CPU use goes down (`ps` read only).
3. At about 03:00 SAST, he resumes from the same menu.
4. Check: the icon shows "Up to date" or "Syncing", and a test file appears on the Drive website.
Only after this has worked by hand for a few nights should we discuss automating it, and that would need its own yes.

## iCloud
- Plan Dark Factory jobs for times after iCloud has finished syncing: look at the iCloud status in Finder's sidebar (read only).
- Read-only investigation of what macOS actually supports: `brctl status` and the iCloud panel in System Settings. Change nothing.
- Biggest lever: keep large model or build trees out of iCloud-synced folders. That is a separate decision for him.
