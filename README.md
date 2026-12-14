# Screen break reminder

A Chrome extension that tracks how long you've been actively using the browser and locks every tab for a break once you've gone too long without one.

![Popup and break overlay](screenshot.png)

## How it works

- Uses Chrome's idle API to track active browser use. Time spent idle doesn't count.
- Once active use reaches the chosen interval, every open tab gets a full-screen overlay that blocks interaction with the page underneath.
- The overlay shows a countdown, then switches to "Break's over — you can use the browser again" and clears itself a few seconds later.
- A "Snooze 5m" button puts the break off for 5 minutes before it comes back.
- Both the interval ("Break every": 1, 2, 5, 10, 25, 30 minutes or a custom value) and the break length ("Break length": 2, 5, 10, 15, 30 minutes or a custom value) are set from the popup. Defaults are 25 and 10 minutes.

## Installation

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.

## Limitations

- The lock only applies inside the browser. It can't block the address bar, keyboard shortcuts like Ctrl+T, or anything outside Chrome — that would need a separate OS-level app, not an extension.
- It covers every `http`/`https` tab, including ones that were already open when the extension loaded. Chrome itself doesn't allow content scripts on `chrome://` pages, the Chrome Web Store, or `file://` pages (unless you turn on "Allow access to file URLs" for this extension), so the lock won't appear there.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension configuration |
| `background.js` | Idle tracking and break scheduling |
| `content.js` | Full-screen lock overlay |
| `popup.html` / `popup.js` | Toolbar popup showing status |
