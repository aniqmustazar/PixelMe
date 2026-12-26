# PixelMe

A pixel-art avatar that sits on the Windows desktop and shows what your AI assistants are doing: thinking, working, waiting for permission, or done. It follows Claude Code, Codex, Claude and ChatGPT, and can send the same status to an iPhone.

<p>
  <img src="docs/images/avatar-solo.gif" alt="Solo avatar waving" height="220">
  <img src="docs/images/avatar-couple.gif" alt="Couple avatars typing on laptops" height="220">
</p>

> **This version is in Malay.** PixelMe was built for personal use, so the interface, notifications, code comments, identifiers and command arguments are in Malay. File names, folder names, npm scripts and this README are in English.

## Features

- **Live status on the desktop.** The avatar changes animation as the AI thinks, works, needs approval, asks a question, finishes or fails.
- **Task list.** Several sessions at once, each with its own state.
- **Two modes.** Solo or couple. Double-click the avatar to switch.
- **Appears by itself** when a supported AI app opens.
- **iPhone companion (optional).** Notifications, a web app and a [Scriptable](https://scriptable.app) widget. You can approve, reject or reply from the phone.
- **Never answers for you.** PixelMe only passes on a reply that you pressed or typed yourself, for that one request.

| Desktop task list | iPhone approval |
|---|---|
| <img src="docs/images/desktop-task-list.png" alt="Task list above the avatar" height="420"> | <img src="docs/images/iphone-approval.png" alt="Approval card in the iPhone web app" height="420"> |

<img src="docs/images/iphone-widgets.png" alt="iPhone widgets in each state" width="720">

## How it works

```
Claude Code / Codex hooks ──► helper (C#) ──┐
claude.ai / chatgpt.com ────► extension ────┼──► desktop app ──► avatar, bubble, task list
Claude / ChatGPT desktop ───► helper sensor ┘        │
                                                     └── end-to-end encrypted ──► worker ──► iPhone
```

- The desktop app listens on `127.0.0.1` only. Requests need a random token or the extension's own origin.
- Phone messages are encrypted on the laptop and decrypted on the phone. The Cloudflare Worker only relays them and cannot read them.
- There is no telemetry.

## Project structure

```
PixelMe/
├── app/                  Electron desktop app and iPhone web app (TypeScript)
│   ├── assets/           Sprite sheets
│   ├── build/            Installer icon and NSIS script
│   ├── data/             Sprite, UI and phone layout data
│   ├── scripts/          Build, development and icon scripts
│   ├── src/
│   │   ├── brain/        Session state, animation player, text
│   │   ├── extension/    Browser extension source
│   │   ├── main/         Electron main process
│   │   ├── phone/        Code shared by the web app and widget
│   │   ├── pwa/          iPhone web app
│   │   ├── renderer/     Avatar, bubble, panel and widget windows
│   │   └── scriptable/   iPhone widget script
│   └── tests/            Unit tests, and screen tests in tests/screen/
├── extension/            Chrome and Edge extension, ready to load
├── helper/               Windows helper for hooks and window detection (C#)
├── worker/               Cloudflare Worker that relays messages to the phone
└── docs/images/          Images for this README
```

## Requirements

- Windows 11
- Node.js 26 (the version used for development)
- .NET Framework 4, included in Windows, to compile the helper
- Git Bash, for the `.sh` scripts
- For the phone: an iPhone and a free Cloudflare account

## Getting started

```powershell
cd app
npm ci
npm run build:helper
npm start
```

In PowerShell, use `npm.cmd` if script execution is blocked.

**Build the installer.** The result is `out/installer/PixelMe-Setup.exe`. It is not code signed.

```powershell
npm run installer
```

**Connect Claude Code and Codex.** Install PixelMe first. The first command only shows what would change. The second writes it and keeps a backup (`--tulis` means "write").

```powershell
npm run hook:install
npm run hook:install -- --tulis
```

Codex skips new hooks until you approve them in `/hooks`.

**Load the browser extension.** Open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and select the `extension` folder.

**Connect an iPhone (optional).** Deploy the relay to your own Cloudflare account:

```powershell
cd worker
npm ci
node deploy.mjs masuk     # log in
node deploy.mjs pasang    # deploy
node deploy.mjs keluar    # log out
```

Reopen PixelMe, right-click the avatar, choose **Sambung telefon** (connect phone) and scan the QR code. `node deploy.mjs buang` deletes the relay.

## Development

Run these in `app/`:

| Command | Purpose |
|---|---|
| `npm start` | Build and run the development version |
| `npm test` | Unit tests. Run `npm run build:helper` first |
| `npm run test:phone` | End-to-end test: laptop, local worker and simulated iPhone |
| `npm run check:sprites` | Check sprite sheet size, pixel grid and frame count |
| `npm run sim -- <scenario>` | Send fake events. Run it without a scenario to list them |
| `npm run icons` | Regenerate the app and extension icons |
| `npm run hook:remove` | Show how to undo the hooks. Add `-- --tulis` to write |

In `worker/`, `node test.mjs` tests the relay locally. Build the app first. `test:phone` also needs `npm ci` in `worker/`.

The files `content.js`, `background.js` and `popup.js` in `extension/` are generated by `npm run build`. Edit `app/src/extension/` instead.

## Known limits

- Built and tested on one Windows 11 laptop and one iPhone 14.
- Chats in the Claude and ChatGPT desktop apps are tracked only while their window is visible.
- Claude Code running in WSL, over SSH or in the cloud is not tracked.
- iOS decides when widgets refresh, so they can lag. Notifications do not depend on that.

## License

The code is released under the [MIT License](LICENSE).

**The avatar artwork is not covered by the MIT License.** The characters are personal likenesses, and all rights to them are reserved. This includes the sprite sheets in `app/assets/`, the app and extension icons, and the images in `docs/images/`. You may use them to run PixelMe for yourself. Replace them with your own before you publish or share your own version.
