const DEFAULT_THRESHOLD_MIN = 25;
const THRESHOLD_OPTIONS_MIN = [2, 10, 25, 30];
const MIN_CUSTOM_MINUTES = 1;
const MAX_CUSTOM_MINUTES = 180;

let lastThresholdMinutes = null;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function setThreshold(minutes) {
  chrome.storage.local.set({ thresholdMinutes: minutes });
}

function renderPicker(selectedMinutes) {
  if (selectedMinutes === lastThresholdMinutes) return;
  lastThresholdMinutes = selectedMinutes;

  const wrap = document.getElementById("pickerArea");
  const presetButtons = THRESHOLD_OPTIONS_MIN.map(
    (min) =>
      `<button data-min="${min}" class="${min === selectedMinutes ? "selected" : ""}">${min}m</button>`
  ).join("");

  wrap.innerHTML = `
    <div class="threshold-label">Break every</div>
    <div class="threshold-options" id="thresholdOptions">${presetButtons}</div>
    <div class="custom-row">
      <input type="number" id="customMinutes" min="${MIN_CUSTOM_MINUTES}" max="${MAX_CUSTOM_MINUTES}" placeholder="Custom minutes" />
      <button id="customSetBtn">Set</button>
    </div>
    <p class="error-text" id="customError" style="display:none"></p>
  `;

  wrap.querySelectorAll("#thresholdOptions button").forEach((btn) => {
    btn.addEventListener("click", () => setThreshold(Number(btn.dataset.min)));
  });

  const customInput = document.getElementById("customMinutes");
  const errorEl = document.getElementById("customError");

  document.getElementById("customSetBtn").addEventListener("click", () => {
    const value = Number(customInput.value);
    if (!customInput.value || !Number.isFinite(value) || value < MIN_CUSTOM_MINUTES || value > MAX_CUSTOM_MINUTES) {
      errorEl.textContent = `Enter a number between ${MIN_CUSTOM_MINUTES} and ${MAX_CUSTOM_MINUTES}`;
      errorEl.style.display = "block";
      return;
    }
    errorEl.style.display = "none";
    setThreshold(Math.round(value));
  });
}

function renderStatus(data) {
  const el = document.getElementById("statusArea");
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
    `;
  } else {
    const active = data.activeSeconds || 0;
    const thresholdSec = thresholdMinutes * 60;
    const pct = Math.min(100, Math.round((active / thresholdSec) * 100));
    el.innerHTML = `
      <div class="clock">${formatTime(active)}</div>
      <div class="label">active time toward next break</div>
      <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
    `;
  }

  renderPicker(thresholdMinutes);
}

function render() {
  chrome.storage.local.get(
    ["state", "activeSeconds", "breakEnd", "snoozeUntil", "thresholdMinutes"],
    renderStatus
  );
}

render();
setInterval(render, 1000);
