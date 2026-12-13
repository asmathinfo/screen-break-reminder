const ACTIVE_THRESHOLD_SEC = 25 * 60;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function render() {
  chrome.storage.local.get(["state", "activeSeconds", "breakEnd", "snoozeUntil"], (data) => {
    const el = document.getElementById("content");
    const state = data.state || "idle";

    if (state === "break") {
      const remaining = Math.max(0, Math.round((data.breakEnd - Date.now()) / 1000));
      el.innerHTML = `
        <div class="clock">${formatTime(remaining)}</div>
        <div class="label">on break — browser is locked</div>
        <button id="snoozeBtn">Snooze 5m</button>
      `;
      document.getElementById("snoozeBtn").addEventListener("click", () => {
        chrome.runtime.sendMessage({ type: "snooze" });
      });
    } else if (state === "snoozed") {
      const remaining = Math.max(0, Math.round((data.snoozeUntil - Date.now()) / 1000));
      el.innerHTML = `
        <div class="clock">${formatTime(remaining)}</div>
        <div class="label">snoozed — break resumes soon</div>
      `;
    } else {
      const active = data.activeSeconds || 0;
      const pct = Math.min(100, Math.round((active / ACTIVE_THRESHOLD_SEC) * 100));
      el.innerHTML = `
        <div class="clock">${formatTime(active)}</div>
        <div class="label">active time toward next break</div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      `;
    }
  });
}

render();
setInterval(render, 1000);
