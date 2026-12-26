# PC Remote Desktop

Windows tray companion for **PC Remote** — it replaces the console window of [pc-agent](https://github.com/Widana12/pc-agent) with a small app in the spirit of Wolow Companion.

It runs the PC agent for you, shows the pairing information, answers the phone's auto search, and puts the power controls on the desktop.

| Part | Repository | What it is |
| --- | --- | --- |
| **PC Remote Desktop** | this repo | Windows tray app for the PC: bundled agent, pairing code, power controls |
| PC Agent | [pc-agent](https://github.com/Widana12/pc-agent) | the Node HTTP agent that runs on the PC (bundled inside this app) |
| PC Remote | [pc-control-android-app](https://github.com/Widana12/pc-control-android-app) | Android app that controls the PC |

## Features

- **Runs the agent for you** — starts the bundled `pc-agent/server.mjs` with the built-in Node (no Node install needed) and restarts it automatically if it stops. From 1.7.0 the bundled agent includes the YouTube remote: the phone can see what is playing in Chrome and pause, seek, skip and pick tracks from the mix. From 1.7.1 the queue and Up next are read from YouTube's playlist panel so they match what next/previous play. From 1.7.2 playing a song from the phone reuses the existing YouTube tab in Chrome (navigates it in place) instead of opening a new tab on every play.
- **Random pairing code** — on first run the app creates `%APPDATA%\PC Remote\config.json` with port `8787` and a fresh random 8-character code. Nothing is bundled with the exe, so every PC gets its own code.
- **New code** — asks for confirmation, writes a new random code and restarts the agent. Your phone needs the new code to connect again.
- **Auto search** — the agent answers discovery probes on **UDP 8788**, so **Auto search for PC** in the phone app finds this PC (name, address, port, MAC) without typing anything.
- **Pairing window** — PC name, LAN address (copy), MAC address, last phone connection, pairing code (Show / Hide / Copy), power buttons and Open at login.
- **Power controls** — lock, sleep, restart and shut down from the window or the tray menu. Restart and shut down ask first; the PC waits 5 seconds so the phone can still cancel.
- **Tray icon** — closing the window keeps the app in the tray. The tray menu shows the status, copies the pairing code or address, has the power controls, Open at login, and Quit.
- **Open at login** — starts PC Remote hidden in the tray when you sign in to Windows, with no taskbar button. Click the tray icon to open the window on the taskbar.

The phone side is the Android app in [pc-control-android-app](https://github.com/Widana12/pc-control-android-app).

## How it works

1. On launch the app makes sure `%APPDATA%\PC Remote\config.json` exists (creating it with a random pairing code if needed).
2. It spawns the bundled agent as a child process: Electron itself runs `resources\agent\server.mjs` with `ELECTRON_RUN_AS_NODE=1` and `PC_AGENT_CONFIG` pointing at that config file. The agent listens on TCP `8787` (HTTP API) and UDP `8788` (auto search), bound to all interfaces.
3. The tray and the window poll `GET /api/status` every 2 seconds to show whether the agent is running, the agent version and the last phone that connected.
4. Power buttons go through the local agent API (restart/shutdown wait 5 s before acting); **New code** writes a new random token to the config and restarts the agent.

The portable exe bundles a copy of pc-agent (`server.mjs`, `input-helper.ps1`, `music-play.ps1`, `yt-helper.ps1`, and `app/` with the published APK — no `config.json`).

## Firewall

Allow TCP `8787` (phone → agent) and UDP `8788` (auto search) on **Private** networks in Windows Firewall; Windows may prompt the first time the agent starts. LAN only — never forward these ports or expose them to the internet.

## Config

`%APPDATA%\PC Remote\config.json`:

```json
{ "port": 8787, "token": "a1b2c3d4" }
```

- `token` is the pairing code the phone must send. It is generated randomly on first run; use **New code** in the window (or delete the file and restart) to replace it.
- `port` defaults to `8787`; edit it if the port is taken.
- `PC_AGENT_CONFIG` overrides the config path (useful for tests on a spare port).

## Run from source

Requires Node 24 and Windows.

```powershell
npm install
npx electron .
```

When run unpackaged the app uses `../pc-agent` as the agent folder and `../pc-agent/config.json` as the config unless `PC_AGENT_CONFIG` is set.

## Build

The portable exe bundles the agent, so check out [pc-agent](https://github.com/Widana12/pc-agent) **next to this repo** first:

```
your-workspace/
  pc-agent/            <- sibling checkout, agent files are bundled from here
  pc-remote-desktop/   <- this repo
```

```powershell
npm install
node scripts\build-dist.cjs
```

Output: `PC-Remote-Desktop-<version>.exe` in `output/` (in the original monorepo it is copied to the workspace `output/` folder next to the other builds). The working files are built in a temp folder first.

Quit the running PC Remote tray app before rebuilding — Windows locks the exe in `output/` while it runs, so copying over it fails with `EBUSY`.

## Files

| File | What it is |
| --- | --- |
| `main.js` | Electron main process: tray, window, config and pairing code, agent child process, power actions, IPC |
| `preload.js` | `window.pcRemote` bridge for the renderer |
| `renderer/` | Window UI (`index.html`, `style.css`, `app.js`) |
| `build/icon.png`, `build/tray.png` | App and tray icons, generated by `scripts/make-icon.ps1` |
| `scripts/build-dist.cjs` | Builds the portable exe with electron-builder and copies it to `output/` |
| `scripts/make-icon.ps1` | Redraws the icon PNGs with System.Drawing |

## Releases

The portable exe is attached to this repository's GitHub Releases page.
