import { SynthAudioEngine } from "./audio.js";
import {
  PRESETS,
  STEPS,
  TRACKS,
  createEmptyGrid,
  decodePattern,
  encodePattern,
  generateRandomPattern,
} from "./engine.js";

const audio = new SynthAudioEngine();

const state = {
  isPlaying: false,
  currentStep: 0,
  nextNoteTime: 0,
  timerId: null,
  bpm: PRESETS.cyberpunk.bpm,
  swing: PRESETS.cyberpunk.swing,
  waveform: PRESETS.cyberpunk.waveform,
  scale: PRESETS.cyberpunk.scale,
  cutoff: PRESETS.cyberpunk.cutoff,
  grid: PRESETS.cyberpunk.grid.map((row) => [...row]),
  muted: TRACKS.map(() => false),
};

const el = (id) => document.getElementById(id);

function loadFromHash() {
  if (window.location.hash.startsWith("#p=")) {
    try {
      const decoded = decodePattern(window.location.hash);
      Object.assign(state, decoded);
      showToast("Loaded shared pattern from URL");
    } catch {
      // Ignore malformed hash
    }
  }
}

function showToast(message) {
  const toast = el("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

function syncControlsFromState() {
  el("bpmSlider").value = String(state.bpm);
  el("bpmValue").textContent = String(state.bpm);
  el("swingSlider").value = String(state.swing);
  el("swingValue").textContent = `${state.swing}%`;
  el("cutoffSlider").value = String(state.cutoff);
  el("cutoffValue").textContent = `${state.cutoff} Hz`;
  el("waveformSelect").value = state.waveform;
  el("scaleSelect").value = state.scale;
}

function renderGrid() {
  const gridContainer = el("sequencerGrid");
  gridContainer.innerHTML = "";

  // Step number header row
  const headerRow = document.createElement("div");
  headerRow.className = "track-row header-row";
  const spacer = document.createElement("div");
  spacer.className = "track-meta";
  spacer.textContent = "TRACK";
  headerRow.appendChild(spacer);

  for (let s = 0; s < STEPS; s += 1) {
    const num = document.createElement("div");
    num.className = `step-num ${s % 4 === 0 ? "beat-start" : ""}`;
    num.textContent = String(s + 1);
    num.dataset.stepCol = String(s);
    headerRow.appendChild(num);
  }
  gridContainer.appendChild(headerRow);

  let isPainting = false;
  let paintValue = 1;

  window.addEventListener("pointerup", () => {
    isPainting = false;
  });

  TRACKS.forEach((track, tIdx) => {
    const row = document.createElement("div");
    row.className = "track-row";

    const meta = document.createElement("div");
    meta.className = "track-meta";

    const dot = document.createElement("span");
    dot.className = "track-dot";
    dot.style.background = track.color;

    const name = document.createElement("span");
    name.className = "track-name";
    name.textContent = track.label;

    const muteBtn = document.createElement("button");
    muteBtn.type = "button";
    muteBtn.className = `mute-btn ${state.muted[tIdx] ? "muted" : ""}`;
    muteBtn.textContent = "M";
    muteBtn.title = `Mute ${track.label}`;
    muteBtn.addEventListener("click", () => {
      state.muted[tIdx] = !state.muted[tIdx];
      muteBtn.classList.toggle("muted", state.muted[tIdx]);
    });

    meta.appendChild(dot);
    meta.appendChild(name);
    meta.appendChild(muteBtn);
    row.appendChild(meta);

    for (let s = 0; s < STEPS; s += 1) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = `step-cell ${s % 4 === 0 ? "beat-start" : ""} ${state.grid[tIdx][s] ? "active" : ""}`;
      cell.style.setProperty("--track-color", track.color);
      cell.dataset.track = String(tIdx);
      cell.dataset.step = String(s);
      cell.setAttribute("aria-label", `${track.label} step ${s + 1}`);

      cell.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        isPainting = true;
        paintValue = state.grid[tIdx][s] ? 0 : 1;
        state.grid[tIdx][s] = paintValue;
        cell.classList.toggle("active", paintValue === 1);
      });

      cell.addEventListener("pointerenter", () => {
        if (!isPainting) return;
        state.grid[tIdx][s] = paintValue;
        cell.classList.toggle("active", paintValue === 1);
      });

      row.appendChild(cell);
    }

    gridContainer.appendChild(row);
  });
}

function highlightPlayhead(step) {
  document.querySelectorAll(".playhead").forEach((node) => node.classList.remove("playhead"));
  if (step < 0) return;
  document
    .querySelectorAll(`[data-step="${step}"], [data-step-col="${step}"]`)
    .forEach((node) => node.classList.add("playhead"));
}

function scheduleStep(step, time) {
  for (let t = 0; t < TRACKS.length; t += 1) {
    if (!state.muted[t] && state.grid[t][step]) {
      audio.triggerTrack(t, step, time, state);
    }
  }
  const delayMs = Math.max(0, (time - audio.ctx.currentTime) * 1000);
  setTimeout(() => {
    if (state.isPlaying) {
      highlightPlayhead(step);
    }
  }, delayMs);
}

function scheduler() {
  if (!state.isPlaying || !audio.ctx) return;
  const lookaheadSec = 0.1;
  const stepSec = 60 / state.bpm / 4;

  while (state.nextNoteTime < audio.ctx.currentTime + lookaheadSec) {
    const swingOffset = state.currentStep % 2 === 1 ? (state.swing / 100) * stepSec * 0.5 : 0;
    scheduleStep(state.currentStep, state.nextNoteTime + swingOffset);
    state.nextNoteTime += stepSec;
    state.currentStep = (state.currentStep + 1) % STEPS;
  }
}

function togglePlay() {
  if (state.isPlaying) {
    state.isPlaying = false;
    clearInterval(state.timerId);
    state.timerId = null;
    highlightPlayhead(-1);
    el("playBtn").textContent = "▶ Play";
    el("playBtn").classList.remove("playing");
    return;
  }

  const ctx = audio.ensureContext(state.cutoff);
  state.isPlaying = true;
  state.currentStep = 0;
  state.nextNoteTime = ctx.currentTime + 0.04;
  state.timerId = setInterval(scheduler, 25);
  el("playBtn").textContent = "■ Stop";
  el("playBtn").classList.add("playing");
}

function startVisualizer() {
  const canvas = el("visualizer");
  const ctx2d = canvas.getContext("2d");

  function draw() {
    const width = canvas.width;
    const height = canvas.height;
    ctx2d.fillStyle = "#070b16";
    ctx2d.fillRect(0, 0, width, height);

    // Subtle grid lines
    ctx2d.strokeStyle = "rgba(56, 189, 248, 0.08)";
    ctx2d.lineWidth = 1;
    for (let y = 24; y < height; y += 24) {
      ctx2d.beginPath();
      ctx2d.moveTo(0, y);
      ctx2d.lineTo(width, y);
      ctx2d.stroke();
    }

    if (audio.analyser) {
      const freqBins = new Uint8Array(audio.analyser.frequencyBinCount);
      audio.analyser.getByteFrequencyData(freqBins);

      const barCount = 48;
      const barW = width / barCount;
      for (let i = 0; i < barCount; i += 1) {
        const val = freqBins[i] / 255;
        const barH = val * (height * 0.72);
        const grad = ctx2d.createLinearGradient(0, height, 0, height - barH);
        grad.addColorStop(0, "rgba(45, 212, 191, 0.25)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0.85)");
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(i * barW + 2, height - barH, barW - 4, barH);
      }

      const waveData = new Uint8Array(audio.analyser.fftSize);
      audio.analyser.getByteTimeDomainData(waveData);
      ctx2d.beginPath();
      ctx2d.lineWidth = 2;
      ctx2d.strokeStyle = "#5eead4";
      const slice = width / waveData.length;
      for (let i = 0; i < waveData.length; i += 1) {
        const y = (waveData[i] / 128) * (height / 2);
        if (i === 0) ctx2d.moveTo(0, y);
        else ctx2d.lineTo(i * slice, y);
      }
      ctx2d.stroke();
    } else {
      ctx2d.beginPath();
      ctx2d.strokeStyle = "rgba(94, 234, 212, 0.4)";
      ctx2d.lineWidth = 2;
      ctx2d.moveTo(0, height / 2);
      ctx2d.lineTo(width, height / 2);
      ctx2d.stroke();
    }

    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
}

function wireEvents() {
  el("playBtn").addEventListener("click", togglePlay);

  el("presetSelect").addEventListener("change", (e) => {
    const preset = PRESETS[e.target.value];
    if (!preset) return;
    state.bpm = preset.bpm;
    state.swing = preset.swing;
    state.waveform = preset.waveform;
    state.scale = preset.scale;
    state.cutoff = preset.cutoff;
    state.grid = preset.grid.map((r) => [...r]);
    audio.setCutoff(state.cutoff);
    syncControlsFromState();
    renderGrid();
  });

  el("randomBtn").addEventListener("click", () => {
    const gen = generateRandomPattern(state.scale);
    state.bpm = gen.bpm;
    state.swing = gen.swing;
    state.waveform = gen.waveform;
    state.cutoff = gen.cutoff;
    state.grid = gen.grid;
    audio.setCutoff(state.cutoff);
    syncControlsFromState();
    renderGrid();
  });

  el("clearBtn").addEventListener("click", () => {
    state.grid = createEmptyGrid();
    renderGrid();
  });

  el("shareBtn").addEventListener("click", async () => {
    const hash = `#p=${encodePattern(state)}`;
    window.history.replaceState(null, "", hash);
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Shareable pattern URL copied to clipboard!");
    } catch {
      showToast("Pattern URL updated in address bar!");
    }
  });

  el("wavBtn").addEventListener("click", async () => {
    const btn = el("wavBtn");
    btn.disabled = true;
    btn.textContent = "Rendering...";
    try {
      const blob = await audio.renderLoopToWav(state, 2);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `synthgrid-${state.bpm}bpm.wav`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Exported 2-bar WAV loop!");
    } finally {
      btn.disabled = false;
      btn.textContent = "Export WAV";
    }
  });

  el("bpmSlider").addEventListener("input", (e) => {
    state.bpm = Number(e.target.value);
    el("bpmValue").textContent = String(state.bpm);
  });

  el("swingSlider").addEventListener("input", (e) => {
    state.swing = Number(e.target.value);
    el("swingValue").textContent = `${state.swing}%`;
  });

  el("cutoffSlider").addEventListener("input", (e) => {
    state.cutoff = Number(e.target.value);
    el("cutoffValue").textContent = `${state.cutoff} Hz`;
    audio.setCutoff(state.cutoff);
  });

  el("waveformSelect").addEventListener("change", (e) => {
    state.waveform = e.target.value;
  });

  el("scaleSelect").addEventListener("change", (e) => {
    state.scale = e.target.value;
  });

  window.addEventListener("keydown", (e) => {
    if (["INPUT", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "r" || e.key === "R") {
      el("randomBtn").click();
    } else if (e.key === "c" || e.key === "C") {
      el("clearBtn").click();
    }
  });
}

loadFromHash();
syncControlsFromState();
renderGrid();
wireEvents();
startVisualizer();
