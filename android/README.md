# Jarvis on Android (StudEx build)

Mobile companion built from [AbuZar-Ansarii/Jarvis](https://github.com/AbuZar-Ansarii/Jarvis) (MIT). APK releases live on the profile repo:

**Latest:** [jarvis-v1.1.0](https://github.com/TumeloRamaphosa/TumeloRamaphosa/releases/tag/jarvis-v1.1.0)

Use with **Tailscale** + Studex mesh ([Portable-agents phone OS](https://github.com/TumeloRamaphosa/Portable-agents/blob/main/docs/PHONE_OS_TAILSCALE.md)) and/or **Studex Factory** talk UI on a home server (`factory/README.md`).

## Install from Mac (USB debugging)

On the phone: **Developer options** → **USB debugging** on. Connect USB.

```bash
brew install android-platform-tools
cd path/to/new-one/android
./install-jarvis.sh
```

Or manually:

```bash
curl -fLO https://github.com/TumeloRamaphosa/TumeloRamaphosa/releases/download/jarvis-v1.1.0/jarvis-release.apk
curl -fLO https://github.com/TumeloRamaphosa/TumeloRamaphosa/releases/download/jarvis-v1.1.0/jarvis-release.apk.sha256
shasum -a 256 -c jarvis-release.apk.sha256   # macOS; on Linux use sha256sum
adb devices
adb install -r jarvis-release.apk
```

## Install without a Mac

Download `jarvis-release.apk` in the phone browser from the release page and allow install from unknown sources for that source.

## After install

- Same Tailscale account as Mac Mini / hub.
- Factory API: reach `http://<factory-host>:3100` on the tailnet only — never expose publicly.
- Do not commit API keys; configure inside the app or env on the server.

## Related

| Piece | Where |
|-------|--------|
| APK CI | `TumeloRamaphosa/TumeloRamaphosa` → `.github/workflows/build-jarvis-apk.yml` |
| Termux agents | Portable-agents `docs/TERMUX_HERMES_HERDR.md` |
| Ollama + VS Code on phone | [Claude-Ollama-VScode](https://github.com/AbuZar-Ansarii/Claude-Ollama-VScode) → Portable-agents `docs/CLAUDE_OLLAMA_VSCODE_PHONE.md` |
| Factory agents | `factory/README.md` |