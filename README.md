# Screen break reminder

A Chrome extension that tracks how long you've been actively using the browser and locks every tab for a break once you've gone too long without one.

![Popup and break overlay](screenshot.png)

## How it works

- Uses Chrome's idle API to track active browser use. Time spent idle doesn't count.
- Once active use reaches the chosen interval, every open tab gets a full-screen overlay that blocks interaction with the page underneath.
- The overlay stays up for 10 minutes, then clears on its own.
- A "Snooze 5m" button puts the break off for 5 minutes before it comes back.
- The interval is set from the popup: 2, 10, 25, or 30 minutes (25 by default).

## Installation

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.

## Limitations

The lock only applies inside the browser. It can't block the address bar, keyboard shortcuts like Ctrl+T, or anything outside Chrome — that would need a separate OS-level app, not an extension.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension configuration |
| `background.js` | Idle tracking and break scheduling |
| `content.js` | Full-screen lock overlay |
| `popup.html` / `popup.js` | Toolbar popup showing status |
