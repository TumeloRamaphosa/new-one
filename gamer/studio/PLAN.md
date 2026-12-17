# Studex Arcade game studio: plan and per-machine setup

Status: plan only. Nothing below has been installed or changed on any machine.
Each numbered install step waits for the founder's own typed yes for that step.

First game: STUD-BOT: Escape from the Deep (Godot project, currently in
`~/studbot-escape` on one of the founder's machines; location to be confirmed).

## 1. What runs where

| Machine | Job in the studio | Why |
|---|---|---|
| Old PC | Main build and art machine: Godot editor, Blender, Krita, audio, Android export signing | Most GPU and disk; Blender and texture work need a real GPU |
| Phone (Android) | Play-test builds, quick edits, show the game to people | Real touch screen and real phone performance |
| VM (the private `arcade-agents` Google Cloud VM, to be confirmed) | Shared git server with large-file support, automatic builds for every push, nightly test builds | Always on; the old PC and phone can be off |

Everything talks over the existing Tailscale network only. No game service
gets a public port. (A Gitea on a public trycloudflare address was flagged
earlier; the studio git server must not repeat that.)

## 2. Tools: free and open source first, paid options beside them

| Job | Free / open source (default) | Paid or not open source (optional) |
|---|---|---|
| Game engine | **Godot 4** (MIT). Use the latest stable 4.x release, the same version on every machine | Unity (free Personal tier under a revenue cap, then paid seats); Unreal Engine (free to start, royalty after a revenue threshold). Check current terms before choosing |
| 3D models and animation | **Blender** (GPL) | Maya, 3ds Max, Cinema 4D |
| 2D art and textures | **Krita** (GPL), **LibreSprite** for pixel art, **Material Maker** for procedural materials | Aseprite (low one-off price, source-available), Photoshop, Substance 3D |
| Music | **LMMS** (GPL) | FL Studio, Ableton Live |
| Sound effects and editing | **Audacity**, **jsfxr** / **ChipTone** (browser) | Reaper (low-cost licence), FMOD or Wwise for advanced audio (free tiers for small studios) |
| Code editor | Godot's built-in editor, or **VSCodium** with the Godot Tools extension | VS Code (free, not fully open source), JetBrains Rider (paid, good for C#) |
| Version control | **Git + Git LFS**, hosted on **Forgejo** (self-hosted, open source) on the VM | GitHub private repos with LFS storage packs; Perforce Helix Core (free for very small teams) |
| Automatic builds | **Forgejo Actions** runner on the VM, Godot in headless mode | GitHub Actions minutes; Unity Build Automation |
| Play-test sharing | **itch.io** with its `butler` upload tool (free, private or public pages) | Steam (one-off fee per app on Steamworks); Google Play (one-off developer fee) |
| Devlogs and trailers | **OBS Studio**, **Kdenlive** | DaVinci Resolve Studio, Premiere |
| Task board | The existing Notion / Obsidian boards, or Forgejo issues | Linear, ClickUp |

Free tools cost nothing. The paid column is for later, when a need shows up.

## 3. Shared project layout

One git repo per game on the studio Forgejo, for example `studbot-escape`:

```
studbot-escape/
  project.godot
  assets/        # art, models, audio (tracked with Git LFS)
  scenes/
  scripts/
  export_presets.cfg   # export settings, no passwords inside
  .gitattributes       # LFS rules below
  .gitignore           # .godot/, builds/, *.keystore
```

`.gitattributes` for large files:

```
*.png filter=lfs diff=lfs merge=lfs -text
*.jpg filter=lfs diff=lfs merge=lfs -text
*.wav filter=lfs diff=lfs merge=lfs -text
*.ogg filter=lfs diff=lfs merge=lfs -text
*.mp3 filter=lfs diff=lfs merge=lfs -text
*.blend filter=lfs diff=lfs merge=lfs -text
*.glb filter=lfs diff=lfs merge=lfs -text
*.kra filter=lfs diff=lfs merge=lfs -text
```

Rules:
- The Android signing keystore stays on the old PC (and in the password
  manager as a backup). Never in git, chat, Drive or Notion.
- Godot editor and export templates must be the exact same version on the
  old PC and the VM, or exports fail.
- Game code is private by default. A public repo only when the founder says so.

## 4. Setup steps per machine (each step waits for a yes)

### Old PC: main build and art machine

1. Confirm which machine this is, its operating system, free disk space and
   that it is on Tailscale.
2. Install Git and Git LFS, then run `git lfs install`.
3. Install Godot 4 (latest stable, standard build; the .NET build only if we
   choose C#) and its matching export templates, from godotengine.org.
4. Install Blender, Krita, LibreSprite, Audacity and LMMS from their official
   sites (or the OS package manager / Flathub on Linux).
5. Install VSCodium (optional) with the Godot Tools extension.
6. For Android exports: install OpenJDK 17 and the Android SDK command-line
   tools, then point Godot's Editor Settings at them.
7. Create the Android debug keystore (Godot can generate it) and, later, a
   release keystore kept off git.
8. Clone `studbot-escape` from the studio Forgejo and open it in Godot.
9. Install OBS Studio for devlogs (optional).

### Phone: test builds and light editing

Assumption: the Samsung phone, because the Pixel is being kept as the
always-on agent server. Change this if the founder prefers.

1. Turn on Developer options and USB debugging (founder does this on the phone).
2. Install test builds from the old PC with `adb install` over USB, or by
   downloading the nightly APK from the VM over Tailscale.
3. Optional: install the official Godot Android editor for small fixes on the go.
4. Optional: in Termux, `pkg install git git-lfs` to pull the project.

### VM: git server and automatic builds

Assumption: the existing private `arcade-agents` Google Cloud VM. A small
separate VM is also fine; the founder chooses.

1. Confirm the VM, its disk space, and that it has no public ports open.
2. Install Forgejo (single binary or Docker) with Git LFS turned on, bound to
   the Tailscale address only.
3. Install a Forgejo Actions runner on the same VM.
4. Install Godot 4 headless (same version as the old PC) plus export templates.
5. Add a build workflow that, on each push, exports Linux, Windows, Web and
   Android debug builds into `builds/` and keeps the last few.
6. Serve the Web build on the tailnet for quick play tests from any device.
7. Optional, later: a nightly `butler push` to a private itch.io page.

## 5. Order of work

1. Confirm the old PC and the VM (one question to the founder).
2. VM: Forgejo + LFS on the tailnet.
3. Old PC: Git, Godot, art tools; move STUD-BOT into the new repo.
4. VM: headless Godot and the build workflow.
5. Phone: first test build installed.
6. First playable build shared on the tailnet.

## 6. Open questions

- Which machine is "the old PC", and is it Windows or Linux?
- Which VM: the `arcade-agents` VM or a new one?
- Which machine holds `~/studbot-escape` today?
- Which phone runs the test builds: Samsung or Pixel?
