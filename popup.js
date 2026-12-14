const DEFAULT_THRESHOLD_MIN = 25;
const DEFAULT_BREAK_MIN = 10;
const THRESHOLD_OPTIONS_MIN = [1, 2, 5, 10, 25, 30];
const BREAK_OPTIONS_MIN = [2, 5, 10, 15, 30];
const MIN_CUSTOM_MINUTES = 1;
const MAX_CUSTOM_MINUTES = 180;

let lastThresholdMinutes = null;
let lastBreakMinutes = null;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function buildPicker({ containerId, label, options, selected, storageKey, customIdPrefix }) {
  const wrap = document.getElementById(containerId);
  const presetButtons = options
    .map(
      (min) =>
        `<button data-min="${min}" class="${min === selected ? "selected" : ""}">${min}m</button>`
    )
    .join("");

  wrap.innerHTML = `
    <div class="threshold-label">${label}</div>
    <div class="threshold-options">${presetButtons}</div>
    <div class="custom-row">
      <input type="number" id="${customIdPrefix}Input" min="${MIN_CUSTOM_MINUTES}" max="${MAX_CUSTOM_MINUTES}" placeholder="Custom minutes" />
      <button id="${customIdPrefix}SetBtn">Set</button>
    </div>
    <p class="error-text" id="${customIdPrefix}Error" style="display:none"></p>
  `;

  wrap.querySelectorAll(".threshold-options button").forEach((btn) => {
    btn.addEventListener("click", () => {
      chrome.storage.local.set({ [storageKey]: Number(btn.dataset.min) });
    });
  });

  const customInput = document.getElementById(`${customIdPrefix}Input`);
  const errorEl = document.getElementById(`${customIdPrefix}Error`);

  document.getElementById(`${customIdPrefix}SetBtn`).addEventListener("click", () => {
    const value = Number(customInput.value);
    if (!customInput.value || !Number.isFinite(value) || value < MIN_CUSTOM_MINUTES || value > MAX_CUSTOM_MINUTES) {
      errorEl.textContent = `Enter a number between ${MIN_CUSTOM_MINUTES} and ${MAX_CUSTOM_MINUTES}`;
      errorEl.style.display = "block";
      return;
    }
    errorEl.style.display = "none";
    chrome.storage.local.set({ [storageKey]: Math.round(value) });
  });
}

function renderPickers(thresholdMinutes, breakMinutes) {
  if (thresholdMinutes !== lastThresholdMinutes) {
    lastThresholdMinutes = thresholdMinutes;
    buildPicker({
      containerId: "thresholdArea",
      label: "Break every",
      options: THRESHOLD_OPTIONS_MIN,
      selected: thresholdMinutes,
      storageKey: "thresholdMinutes",
      customIdPrefix: "threshold",
    });
  }
  if (breakMinutes !== lastBreakMinutes) {
    lastBreakMinutes = breakMinutes;
    buildPicker({
      containerId: "breakArea",
      label: "Break length",
      options: BREAK_OPTIONS_MIN,
      selected: breakMinutes,
      storageKey: "breakMinutes",
      customIdPrefix: "break",
    });
  }
}

function renderStatus(data) {
  const el = document.getElementById("statusArea");
  const state = data.state || "idle";
  const thresholdMinutes = data.thresholdMinutes || DEFAULT_THRESHOLD_MIN;
  const breakMinutes = data.breakMinutes || DEFAULT_BREAK_MIN;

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

  renderPickers(thresholdMinutes, breakMinutes);
}

function render() {
  chrome.storage.local.get(
    ["state", "activeSeconds", "breakEnd", "snoozeUntil", "thresholdMinutes", "breakMinutes"],
    renderStatus
  );
}

render();
setInterval(render, 1000);
