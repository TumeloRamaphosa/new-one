# Portable Studex workstation — SparkyOS (draft)

## Scope
Use SparkyOS onUSB Arch 2026.12 as a portable x86_64 workstation, without replacing the internal operating system. Keep the Media Vault unchanged. This branch is a draft, not an installed image.

## Boot checklist
1. Back up all files on the intended external USB/SSD. Flashing overwrites that device.
2. Download the December Arch **UEFI IMG** from the upstream release: https://sparkyos.sparkylinux.org/sparkyos-2026-12-arch/ and verify the publisher's checksum/signature where available. Extract the IMG and write it to the selected external disk using an image writer. Do not write to the internal SSD.
3. Boot the external drive via the machine's one-time UEFI boot menu. If firmware refuses the image, stop and check vendor guidance; don't disable security features blindly.
4. Change the default account password and disable automatic login before connecting to any network. Check persistent storage and available space. Reboot and verify persistence.
5. Do not mount or modify the internal disk unless explicitly requested.

## Read-only host preflight
Run on the existing Linux host before writing a drive:
```sh
lsblk -o NAME,PATH,SIZE,MODEL,TRAN,RM,FSTYPE,MOUNTPOINTS
findmnt /
uname -m
test -d /sys/firmware/efi && echo UEFI || echo Legacy-BIOS
free -h
```
Confirm the exact external device using model, size and connection type. Do not trust device letters alone.

## Workstation layers (install only after boot and approval)
- Base: Git, Python virtual environments, Node, development tools, Tailscale.
- Model runtime: Ollama local or authenticated existing cloud provider; optional authenticated LiteLLM gateway. Keep inference interfaces private.
- Agent runtime: Hermes/OpenClaw; preserve identities and avoid running two signers for the same agent. Paperclip for task coordination; Buzz as a messaging channel where supported.
- Games & content: Godot, Blender, FFmpeg; GPU drivers and hardware acceleration depend on the host.
- IDE: approved coding clients, including Antigravity if compatible; use existing Git branches.
- Storage: source and large models on fast external SSD; secrets in an encrypted local store, never in this public repository.
- Security: use named accounts, device-specific VPN credentials, least-privilege access and no public inference ports. Do not replicate machine credentials across USB images.

## Acceptance checks
- External drive boots, persists a test file across reboot, and leaves internal OS intact.
- Device passes authorized private network connectivity checks.
- One model answers locally or via approved authenticated endpoint.
- One agent completes a harmless test task; disconnected or exhausted providers fail cleanly.
- Godot/Blender launch and verify GPU support before production workloads.

Recommended media: USB 3 external SSD, 256 GB or larger for the workstation; 512 GB–1 TB if keeping multiple models and project assets. Upstream minimum for booting is 16 GB. Intel/AMD x86_64 hosts are the target; Apple Silicon cannot boot this x86_64 image natively.

No credentials, machine inventory, live deployment, or disk-wiping commands are stored here.
