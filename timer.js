"use strict";

const modes = {
  focus: { label: "專注", minutes: 25 },
  short: { label: "短休息", minutes: 5 },
  long: { label: "長休息", minutes: 15 },
};
const focusPerCycle = 4;
const timerCard = document.querySelector(".timer-card");
const modeButtons = document.querySelectorAll(".modes button");
const dial = document.querySelector(".dial");
const bearTrack = document.querySelector(".bear-track");
const timeDisplay = document.querySelector("#time");
const modeLabel = document.querySelector("#mode-label");
const toggle = document.querySelector("#toggle");
const reset = document.querySelector("#reset");
const status = document.querySelector("#status");
const cycleCount = document.querySelector("#cycle-count");
const totalCount = document.querySelector("#total-count");
const cycleMarks = document.querySelectorAll(".cycle-marks span");
const durationForm = document.querySelector("#duration-form");
const durationFeedback = document.querySelector("#duration-feedback");

let mode = "focus";
let completedFocus = 0;
let completedInCycle = 0;
let totalMs = durationMs();
let remainingMs = totalMs;
let started = false;
let deadline = null;
let intervalId = null;

function durationMs() {
  return modes[mode].minutes * 60_000;
}

function renderTimer() {
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  const time = `${minutes}:${seconds}`;
  if (timeDisplay.textContent !== time) {
    timeDisplay.textContent = time;
  }
  dial.style.setProperty("--remaining", `${remainingMs / totalMs * 100}%`);
}

function renderProgress() {
  cycleCount.textContent = completedInCycle;
  totalCount.textContent = completedFocus;
  cycleMarks.forEach((mark, index) => {
    mark.classList.toggle("complete", index < completedInCycle);
  });
}

function stopTimer() {
  clearInterval(intervalId);
  intervalId = null;
  deadline = null;
  delete dial.dataset.water;
  delete bearTrack.dataset.state;
}

function prepareMode(nextMode, message = `準備${modes[nextMode].label}`) {
  stopTimer();
  if (completedInCycle === focusPerCycle && nextMode !== "long") {
    completedInCycle = 0;
  }
  mode = nextMode;
  totalMs = durationMs();
  remainingMs = totalMs;
  started = false;
  timerCard.dataset.mode = mode;
  modeLabel.textContent = `${modes[mode].label}時間`;
  modeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  });
  toggle.textContent = "開始";
  status.textContent = message;
  renderTimer();
  renderProgress();
}

function completeMode() {
  const finishedMode = mode;
  let nextMode = "focus";

  if (finishedMode === "focus") {
    completedFocus += 1;
    completedInCycle += 1;
    nextMode = completedInCycle === focusPerCycle ? "long" : "short";
  }

  prepareMode(nextMode, `${modes[finishedMode].label}結束，準備${modes[nextMode].label}。`);
  dial.dataset.water = "complete";
}

function syncTimer() {
  if (deadline === null) {
    return;
  }

  remainingMs = Math.max(0, deadline - Date.now());
  if (remainingMs === 0) {
    completeMode();
    return;
  }

  renderTimer();
}

toggle.addEventListener("click", () => {
  if (deadline !== null) {
    syncTimer();
    if (deadline !== null) {
      stopTimer();
      dial.dataset.water = "paused";
      bearTrack.dataset.state = "paused";
      toggle.textContent = "繼續";
      status.textContent = "已暫停";
    }
    return;
  }

  started = true;
  deadline = Date.now() + remainingMs;
  intervalId = setInterval(syncTimer, 125);
  dial.dataset.water = "running";
  bearTrack.dataset.state = "running";
  toggle.textContent = "暫停";
  status.textContent = `${modes[mode].label}中`;
});

reset.addEventListener("click", () => prepareMode(mode));
modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.mode !== mode) {
      prepareMode(button.dataset.mode);
    }
  });
});
document.addEventListener("visibilitychange", syncTimer);

for (const [name, settings] of Object.entries(modes)) {
  durationForm.elements.namedItem(name).defaultValue = settings.minutes;
}

durationForm.addEventListener("input", () => {
  durationFeedback.textContent = "";
});

durationForm.addEventListener("reset", () => {
  durationFeedback.textContent = "已取消變更。";
});

durationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  for (const [name, settings] of Object.entries(modes)) {
    const input = durationForm.elements.namedItem(name);
    settings.minutes = input.valueAsNumber;
    input.defaultValue = settings.minutes;
  }
  if (!started) {
    totalMs = durationMs();
    remainingMs = totalMs;
    renderTimer();
  }
  durationFeedback.textContent = started
    ? "已儲存，重設或切換階段後套用。"
    : "已套用自訂時間。";
});

prepareMode(mode);
