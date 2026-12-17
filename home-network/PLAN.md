# Studex home network: one hub for the TVs, speakers, Apple, PS5 and computers

DRAFT v1, 17 Dec 2026. Personal home setup, kept apart from Auto-Meat and Studex business work.

**Nothing here has been installed, run or changed on any device or account.**
Each step in section 6 waits for a typed yes for that step.

Marks used below: **(checked)** = seen in a repo or file; **(unverified)** = from general
knowledge, check on the device before relying on it.

---

## 1. The shape

```
                         Tailscale (you, away from home)
                                     |
   +------------------ HOME MACHINE (TrueNAS, always on) ------------------+
   |  Home Assistant   <- the one hub: every device shows up here           |
   |  Jellyfin         <- movies and series, streams to every TV            |
   |  Navidrome        <- music                                             |
   |  Music Assistant  <- sends music to speakers (Bluetooth via the bridge)|
   +-----------+---------------------+--------------------+----------------+
               | home Wi-Fi / LAN    |                    |
   +-----------+-----+   +-----------+-------+   +--------+---------------+
   | Samsung TV      |   | Apple TV + Apple  |   | PS5                    |
   | JVC TV          |   | Home (HomeKit)    |   | computers (Mac, MSI,   |
   +-----------------+   +-------------------+   | Windows PC, Pixel)     |
                                                 +------------------------+
   SPEAKER BRIDGE (Raspberry Pi or a spare computer)
      Bluetooth -> Bose speaker, other speaker
      AirPlay receiver (shairport-sync) so iPhone/Mac/Apple TV can play to them

   SD DRIVE (in one computer): /media/studex-sd/Movies
      StudEx Media Vault downloads here  ->  Jellyfin reads it  ->  TVs play it
```

## 2. The hub

| | Free and open source (recommended) | Paid options |
|---|---|---|
| Home hub | **Home Assistant** (huge community, runs locally, no cloud needed) | Homey Pro, Hubitat, SmartThings Station |
| Movies to TVs | **Jellyfin** | Plex Pass, Emby Premiere |
| Music | **Navidrome** + **Music Assistant** | Plex Pass, Roon |
| Away from home | **Tailscale** free tier (already on your machines) | Tailscale paid plans |

Where Home Assistant runs: on the TrueNAS home machine as an app, or as Home Assistant OS on a
Raspberry Pi or mini PC. The OS version gets add-ons (Music Assistant, file editor) with one
click; the TrueNAS app version runs those as separate apps. Either works.

## 3. How each device joins

| Device | How it joins Home Assistant | Movies from Jellyfin |
|---|---|---|
| **Samsung TV** (Tizen) | Built-in *Samsung Smart TV* integration: on/off, volume, apps, over the home network. *SmartThings* integration as well if the TV is in your SmartThings app. | Jellyfin app for Tizen; recent Samsung app store listing **(unverified)**. Fallback: the TV's own media player over DLNA. |
| **JVC TV** | Depends on its system: Android/Google TV -> *Android TV Remote* integration; Roku TV -> *Roku*; VIDAA -> limited. **Needs the model or home screen.** | Android/Google TV and Roku have Jellyfin apps **(unverified for your model)**. |
| **Apple Home** | *HomeKit Bridge* puts Home Assistant's devices into the Apple Home app and Siri. *HomeKit Device* brings Apple-only accessories into Home Assistant. | n/a |
| **Apple TV** | *Apple TV* integration: play/pause, apps, what's playing. Also works as your Apple Home hub. | Swiftfin or Infuse (free tier) app. |
| **PS5** | *PlayStation Network* integration shows what's playing and online status **(unverified)**. Wake/standby needs an unofficial add-on; skip unless you want it. | No Jellyfin app on PS5. Plex app is the usual route **(unverified)**. |
| **Bose Bluetooth speaker** | Bluetooth only reaches a few metres and isn't on the network, so it pairs to the **speaker bridge**. If it's a Wi-Fi Bose (SoundTouch), Home Assistant talks to it directly instead. | n/a |
| **Other Bluetooth speaker** | Same bridge. Music Assistant can play to each speaker, or group them. | n/a |
| **Computers** | Already on Tailscale. Home Assistant *Companion* app (Mac, Windows) or *HASS.Agent* (Windows) shows battery, sleep, can lock or notify. | Jellyfin in any browser, or Jellyfin Media Player. |
| **Pixel / Samsung phone** | Home Assistant Companion app: control from the phone, presence (home/away). | Jellyfin Android app. |

### Speaker bridge (Bluetooth -> network)

A Raspberry Pi 4/5 (or any spare Linux computer near the speakers):

1. Pair the Bose and the other speaker with `bluetoothctl`.
2. **shairport-sync** (free): the Pi shows up as an AirPlay speaker, so any Apple device plays
   to the Bluetooth speakers through it.
3. **Squeezelite** or a Snapcast client (free): Music Assistant can send Navidrome music to it,
   and Home Assistant can start music from automations ("play jazz at 7 pm").

Two speakers on one Pi playing the same song can drift slightly out of sync over Bluetooth.
One Pi per speaker fixes that if it bothers you.

## 4. Movies to the SD drive, played on the TVs

**Only content you have the rights to:** your own files, public-domain and freely licensed
films (Internet Archive), and downloads you bought with download rights. Films bought inside
Apple TV, PlayStation or Samsung's store are locked to those apps and stay there.

The downloader already exists: **StudEx Media Vault** in this repo (`app.py`), which pulls
public-domain films from the Internet Archive **(checked: README.md, app.py)**.

This branch adds one setting so it saves straight to the SD card:

```bash
# card mounted at /media/studex-sd, with a Movies folder made on the card
VAULT_LIBRARY=/media/studex-sd/Movies PORT=3000 python3 app.py
```

- If the card isn't plugged in, the vault refuses to start instead of filling the main disk
  **(checked in a test: missing card -> stops; card present -> library lists the film)**.
- Keep `Movies` as a folder *on the card*, not the mount point itself, so that check works.
- The vault saves each film as `Movies/<year> <title>/<file>`, which Jellyfin already reads.

Then:

1. **Format the card** exFAT (works on Mac, Windows, Linux) or ext4 (Linux only, more robust).
2. **Jellyfin library** -> Movies -> add `/media/studex-sd/Movies`.
   If the card sits in a different computer from Jellyfin, share the folder over SMB from that
   computer (or move the card to the home machine; simpler).
3. **Watch on the TVs** through each TV's Jellyfin app (table above).
4. **Away from home** over Tailscale; Jellyfin is never opened to the public internet.

SD card speed: a U3 / V30 card handles 4K playback; cheaper cards stutter on large files.

## 5. Safety lines

- Nothing listens on the public internet. Home Assistant, Jellyfin and the vault stay on the
  home network and Tailscale. (Funnel was found on on the MacBook on 16 Dec; keep it off for
  these.)
- Home Assistant gets its own login; turn on two-step sign-in in its profile.
- TV, PS5 and Apple accounts are signed in on the devices themselves, never pasted into chat.

## 6. Set it up on your devices once you say yes

Each line is one yes. Nothing below has been done.

1. Home Assistant on the home machine (TrueNAS app) or a Pi.
2. Add the Samsung TV, Apple TV and Apple Home (HomeKit Bridge).
3. Add the JVC TV (after we know its system).
4. PS5 status integration (optional).
5. Speaker bridge: Pi + Bluetooth pairing + shairport-sync + Music Assistant.
6. SD card: format, mount at `/media/studex-sd`, make `Movies`.
7. Media Vault with `VAULT_LIBRARY` pointing at the card, as a service.
8. Jellyfin library on the card, Jellyfin app on each TV.

## 7. Open questions (one at a time)

1. Which computer will the SD drive (card) be in?
2. JVC TV model, or what its home screen looks like (Google TV, Roku, VIDAA, other)?
3. Is the Bose a Bluetooth-only model, or a Wi-Fi one (SoundTouch / Bose Music app)?
4. Is there a spare Raspberry Pi or computer near the speakers for the bridge?
