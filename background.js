const DEFAULT_THRESHOLD_MIN = 25;
const DEFAULT_BREAK_MIN = 10;
const SNOOZE_DURATION_SEC = 5 * 60;
const TICK_PERIOD_MIN = 0.5;
const TICK_PERIOD_SEC = TICK_PERIOD_MIN * 60;

function defaultState() {
  return {
    state: "idle",
    activeSeconds: 0,
    breakEnd: 0,
    snoozeUntil: 0,
    thresholdMinutes: DEFAULT_THRESHOLD_MIN,
    breakMinutes: DEFAULT_BREAK_MIN,
  };
}

async function getState() {
  const stored = await chrome.storage.local.get(Object.keys(defaultState()));
  return { ...defaultState(), ...stored };
}

async function setState(patch) {
  await chrome.storage.local.set(patch);
}

async function broadcast(message) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    chrome.tabs.sendMessage(tab.id, message).catch(() => {});
  }
}

async function startBreak() {
  const latest = await getState();
  const breakDurationSec = (latest.breakMinutes || DEFAULT_BREAK_MIN) * 60;
  const breakEnd = Date.now() + breakDurationSec * 1000;
  await setState({ state: "break", activeSeconds: 0, breakEnd, snoozeUntil: 0 });
  chrome.alarms.create("breakEnd", { when: breakEnd });
  await broadcast({ type: "showOverlay", breakEnd });
}

async function endBreak() {
  await setState({ state: "idle", activeSeconds: 0, breakEnd: 0, snoozeUntil: 0 });
  chrome.alarms.clear("breakEnd");
  await broadcast({ type: "breakOver" });
}

async function snoozeBreak() {
  const snoozeUntil = Date.now() + SNOOZE_DURATION_SEC * 1000;
  await setState({ state: "snoozed", breakEnd: 0, snoozeUntil });
  chrome.alarms.clear("breakEnd");
  chrome.alarms.create("resumeBreak", { when: snoozeUntil });
  await broadcast({ type: "hideOverlay" });
}

async function injectIntoExistingTabs() {
  const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
  for (const tab of tabs) {
    chrome.scripting
      .executeScript({ target: { tabId: tab.id }, files: ["content.js"] })
      .catch(() => {});
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(Object.keys(defaultState()));
  await chrome.storage.local.set({ ...defaultState(), ...existing });
  chrome.alarms.create("tick", { periodInMinutes: TICK_PERIOD_MIN });
  await injectIntoExistingTabs();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "breakEnd") {
    await endBreak();
    return;
  }
  if (alarm.name === "resumeBreak") {
    await startBreak();
    return;
  }
  if (alarm.name === "tick") {
    const current = await getState();
    if (current.state !== "idle") return;

    chrome.idle.queryState(TICK_PERIOD_SEC, async (idleState) => {
      if (idleState !== "active") return;
      const latest = await getState();
      if (latest.state !== "idle") return;
      const activeSeconds = latest.activeSeconds + TICK_PERIOD_SEC;
      const thresholdSec = (latest.thresholdMinutes || DEFAULT_THRESHOLD_MIN) * 60;
      if (activeSeconds >= thresholdSec) {
        await startBreak();
      } else {
        await setState({ activeSeconds });
      }
    });
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "snooze") {
    snoozeBreak();
  }
});
