# PixelMe

A pixel-art avatar that sits on the Windows desktop and shows what your AI assistants are doing: thinking, working, waiting for permission, or done. It follows Claude Code, Codex, Claude and ChatGPT, and can send the same status to an iPhone.

<p>
  <img src="docs/images/avatar-solo.gif" alt="Solo avatar waving" height="220">
  <img src="docs/images/avatar-couple.gif" alt="Couple avatars typing on laptops" height="220">
</p>

PixelMe speaks **Malay and English (UK)**, and one switch changes both the laptop and the phone.

## Features

- **Live status on the desktop.** The avatar changes animation as the AI thinks, works, needs approval, asks a question, finishes or fails.
- **Task list.** Several sessions at once, each with its own state.
- **Active sessions.** The `>_` icon lists every open session. Click one to bring its window to the front.
- **Allow or deny on the laptop.** When the whole command fits, **Allow** and **Deny** buttons appear in the bubble and in the session list. Longer commands are answered in the session itself.
- **Sounds and notices.** One sound when the AI finishes, another when it needs you or fails. If you close PixelMe while an AI is still working, it still tells you. Both have a switch in **Notification settings**.
- **Two modes.** Solo or couple. Double-click the avatar to switch.
- **Appears by itself** when a supported AI app opens.
- **Two languages.** Malay or English (UK), with a BM / EN switch on the laptop and on the phone.
- **iPhone companion (optional).** Notifications, a web app and a [Scriptable](https://scriptable.app) widget. You can approve, reject or reply from the phone.
- **Readable answers on the phone.** A finished answer opens in a full reading view, with a button to reply. Tables, headings, lists and code are laid out for a small screen. Mermaid diagrams and image files linked in an answer are shown as pictures. Web links open in a browser on top of PixelMe, with the real site name shown next to each link.
- **Never answers for you.** PixelMe only passes on a reply that you pressed or typed yourself, for that one request.

| Desktop task list | iPhone approval |
|---|---|
| <img src="docs/images/desktop-task-list.png" alt="Task list above the avatar" height="420"> | <img src="docs/images/iphone-approval.png" alt="Approval card in the iPhone web app" height="420"> |

<img src="docs/images/desktop-sessions.png" alt="Left: a permission bubble with Allow and Deny buttons. Right: the list of active sessions, opened with the &gt;_ icon" width="720">

<img src="docs/images/iphone-widgets.png" alt="iPhone widgets in each state" width="720">

## Language

PixelMe starts in Malay. To change it, do either of these:

- **On the laptop:** right-click the avatar and click the **BM / EN** switch next to **Bahasa** (language).
- **On the iPhone:** tap the **BM / EN** switch at the top of the web app, next to **Widget**.

The other side follows straight away. If the laptop or the phone is offline, it catches up when it reconnects, and the latest choice wins. The widget changes the next time iOS refreshes it.

<img src="docs/images/language-switch.png" alt="The laptop menu and the phone app in Malay and in English" width="720">

Your own prompts and the AI's answers are never translated. The browser extension's popup and the error messages inside the Scriptable script are still in Malay only.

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

Reopen PixelMe, right-click the avatar, choose **Sambung telefon** (**Connect phone** in English) and scan the QR code. `node deploy.mjs buang` deletes the relay.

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

Code comments, identifiers and command arguments are in Malay. File names, folder names and npm scripts are in English. Interface text is written in Malay in the code, and its English version is in `app/src/language.ts`. The type check fails if a translation is missing.

The files `content.js`, `background.js` and `popup.js` in `extension/` are generated by `npm run build`. Edit `app/src/extension/` instead.

## Known limits

- Codex shows its own prompt only after PixelMe lets go of the request, so its buttons appear only while the Codex window is not in front.
- If Windows notifications are turned off, the avatar itself appears for a moment instead.
- Built and tested on one Windows 11 laptop and one iPhone 14.
- Chats in the Claude and ChatGPT desktop apps are tracked only while their window is visible.
- Claude Code running in WSL, over SSH or in the cloud is not tracked.
- iOS decides when widgets refresh, so they can lag. Notifications do not depend on that.

## License

The code is released under the [MIT License](LICENSE).

**The avatar artwork is not covered by the MIT License.** The characters are personal likenesses, and all rights to them are reserved. This includes the sprite sheets in `app/assets/`, the app and extension icons, and the images in `docs/images/`. You may use them to run PixelMe for yourself. Replace them with your own before you publish or share your own version.
