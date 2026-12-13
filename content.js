const OVERLAY_ID = "__screen_break_overlay__";
let countdownTimer = null;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function showOverlay(breakEnd) {
  if (document.getElementById(OVERLAY_ID)) return;

  const overlay = document.createElement("div");
  overlay.id = OVERLAY_ID;
  overlay.style.cssText = `
    position: fixed; inset: 0; z-index: 2147483647;
    background: rgba(20, 20, 20, 0.94); display: flex;
    align-items: center; justify-content: center;
    font-family: sans-serif; color: #fff;
  `;

  const card = document.createElement("div");
  card.style.cssText = `
    background: #262626; border-radius: 12px; padding: 32px 28px;
    width: 300px; text-align: center;
  `;

  const title = document.createElement("p");
  title.textContent = "Time for a break";
  title.style.cssText = "font-size: 18px; font-weight: 500; margin: 0 0 8px;";

  const body = document.createElement("p");
  body.textContent = "You've been active for 25 minutes. Step away for 10.";
  body.style.cssText = "font-size: 13px; color: #ccc; margin: 0 0 20px;";

  const clock = document.createElement("div");
  clock.style.cssText = "font-size: 28px; font-weight: 500; margin-bottom: 20px;";

  const snoozeBtn = document.createElement("button");
  snoozeBtn.textContent = "Snooze 5m";
  snoozeBtn.style.cssText = `
    padding: 10px 20px; font-size: 13px; border-radius: 8px;
    border: 1px solid #555; background: transparent; color: #fff; cursor: pointer;
  `;
  snoozeBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "snooze" });
    hideOverlay();
  });

  card.append(title, body, clock, snoozeBtn);
  overlay.appendChild(card);

  overlay.addEventListener("click", (e) => e.stopPropagation());
  overlay.addEventListener("keydown", (e) => e.stopPropagation());

  document.documentElement.style.overflow = "hidden";
  (document.body || document.documentElement).appendChild(overlay);

  const tick = () => {
    const remaining = Math.max(0, Math.round((breakEnd - Date.now()) / 1000));
    clock.textContent = formatTime(remaining);
    if (remaining <= 0) hideOverlay();
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

function hideOverlay() {
  const overlay = document.getElementById(OVERLAY_ID);
  if (overlay) overlay.remove();
  document.documentElement.style.overflow = "";
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "showOverlay") showOverlay(message.breakEnd);
  if (message?.type === "hideOverlay") hideOverlay();
});

chrome.storage.local.get(["state", "breakEnd"], ({ state, breakEnd }) => {
  if (state === "break" && breakEnd) showOverlay(breakEnd);
});
