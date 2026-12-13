const DEFAULT_THRESHOLD_MIN = 25;
const THRESHOLD_OPTIONS_MIN = [2, 10, 25, 30];

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function thresholdPicker(selectedMinutes) {
  const buttons = THRESHOLD_OPTIONS_MIN.map(
    (min) =>
      `<button data-min="${min}" class="${min === selectedMinutes ? "selected" : ""}">${min}m</button>`
  ).join("");
  return `
    <div class="threshold-label">Break every</div>
    <div class="threshold-options" id="thresholdOptions">${buttons}</div>
  `;
}

function attachThresholdHandlers() {
  const wrap = document.getElementById("thresholdOptions");
  if (!wrap) return;
  wrap.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      chrome.storage.local.set({ thresholdMinutes: Number(btn.dataset.min) });
    });
  });
}

function render() {
  chrome.storage.local.get(
    ["state", "activeSeconds", "breakEnd", "snoozeUntil", "thresholdMinutes"],
    (data) => {
      const el = document.getElementById("content");
      const state = data.state || "idle";
      const thresholdMinutes = data.thresholdMinutes || DEFAULT_THRESHOLD_MIN;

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
          ${thresholdPicker(thresholdMinutes)}
        `;
        attachThresholdHandlers();
      } else {
        const active = data.activeSeconds || 0;
        const thresholdSec = thresholdMinutes * 60;
        const pct = Math.min(100, Math.round((active / thresholdSec) * 100));
        el.innerHTML = `
          <div class="clock">${formatTime(active)}</div>
          <div class="label">active time toward next break</div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          ${thresholdPicker(thresholdMinutes)}
        `;
        attachThresholdHandlers();
      }
    }
  );
}

render();
setInterval(render, 1000);
