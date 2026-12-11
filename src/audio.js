import { STEPS, TRACKS, encodeWav, getStepFrequency } from "./engine.js";

function createNoiseBuffer(ctx, duration = 0.5) {
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function triggerKick(ctx, dest, time, level = 0.9) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(145, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);

  gain.gain.setValueAtTime(level, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + 0.3);
}

function triggerSnare(ctx, dest, noiseBuffer, time, level = 0.55) {
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1800, time);
  filter.Q.setValueAtTime(0.9, time);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(level, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.17);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(dest);
  noise.start(time);
  noise.stop(time + 0.19);

  const body = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  body.type = "triangle";
  body.frequency.setValueAtTime(190, time);
  body.frequency.exponentialRampToValueAtTime(95, time + 0.08);
  bodyGain.gain.setValueAtTime(level * 0.65, time);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
  body.connect(bodyGain);
  bodyGain.connect(dest);
  body.start(time);
  body.stop(time + 0.11);
}

function triggerHiHat(ctx, dest, noiseBuffer, time, level = 0.28) {
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(6800, time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(level, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.065);

  noise.connect(hp);
  hp.connect(gain);
  gain.connect(dest);
  noise.start(time);
  noise.stop(time + 0.075);
}

function triggerClap(ctx, dest, noiseBuffer, time, level = 0.45) {
  const offsets = [0, 0.012, 0.024];
  offsets.forEach((offset, idx) => {
    const t = time + offset;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1400, t);
    bp.Q.setValueAtTime(1.4, t);

    const gain = ctx.createGain();
    const dur = idx === offsets.length - 1 ? 0.16 : 0.03;
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    noise.start(t);
    noise.stop(t + dur + 0.01);
  });
}

function triggerSynth(ctx, dest, time, freq, waveform, duration, level, unison = false) {
  const detunes = unison ? [-7, 7] : [0];
  detunes.forEach((detune) => {
    const osc = ctx.createOscillator();
    osc.type = waveform;
    osc.frequency.setValueAtTime(freq, time);
    osc.detune.setValueAtTime(detune, time);

    const gain = ctx.createGain();
    const attack = unison ? 0.04 : 0.008;
    const peak = level / detunes.length;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  });
}

function buildMasterGraph(ctx, cutoff = 2800) {
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoff, 0);
  filter.Q.setValueAtTime(1.2, 0);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.85, 0);

  const delay = ctx.createDelay(0.6);
  delay.delayTime.setValueAtTime(0.24, 0);
  const feedback = ctx.createGain();
  feedback.gain.setValueAtTime(0.24, 0);
  const wetGain = ctx.createGain();
  wetGain.gain.setValueAtTime(0.22, 0);

  filter.connect(masterGain);
  filter.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wetGain);
  wetGain.connect(masterGain);

  return { input: filter, filter, masterGain };
}

export class SynthAudioEngine {
  constructor() {
    this.ctx = null;
    this.analyser = null;
    this.filter = null;
    this.input = null;
    this.noiseBuffer = null;
  }

  ensureContext(cutoff = 2800) {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;

      const graph = buildMasterGraph(this.ctx, cutoff);
      this.input = graph.input;
      this.filter = graph.filter;
      graph.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.noiseBuffer = createNoiseBuffer(this.ctx, 0.5);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setCutoff(cutoff) {
    if (this.filter && this.ctx) {
      this.filter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.02);
    }
  }

  triggerTrack(trackIdx, step, time, state) {
    const ctx = this.ensureContext(state.cutoff);
    const track = TRACKS[trackIdx];
    if (!track) return;

    const stepSec = 60 / state.bpm / 4;
    triggerTrackOnGraph(ctx, this.input, this.noiseBuffer, track, step, time, stepSec, state);
  }

  async renderLoopToWav(state, loops = 2) {
    const sampleRate = 44100;
    const stepSec = 60 / state.bpm / 4;
    const totalSteps = STEPS * loops;
    const totalDuration = totalSteps * stepSec + 0.6;
    const offline = new OfflineAudioContext(1, Math.ceil(totalDuration * sampleRate), sampleRate);

    const graph = buildMasterGraph(offline, state.cutoff);
    graph.masterGain.connect(offline.destination);
    const noiseBuffer = createNoiseBuffer(offline, 0.5);

    for (let s = 0; s < totalSteps; s += 1) {
      const step = s % STEPS;
      const swingOffset = step % 2 === 1 ? (state.swing / 100) * stepSec * 0.5 : 0;
      const time = 0.02 + s * stepSec + swingOffset;

      for (let t = 0; t < TRACKS.length; t += 1) {
        if (state.muted[t]) continue;
        if (state.grid[t][step]) {
          triggerTrackOnGraph(offline, graph.input, noiseBuffer, TRACKS[t], step, time, stepSec, state);
        }
      }
    }

    const rendered = await offline.startRendering();
    const channelData = rendered.getChannelData(0);
    const wavBytes = encodeWav(channelData, sampleRate);
    return new Blob([wavBytes], { type: "audio/wav" });
  }
}

function triggerTrackOnGraph(ctx, dest, noiseBuffer, track, step, time, stepSec, state) {
  if (track.id === "kick") {
    triggerKick(ctx, dest, time, 0.9);
  } else if (track.id === "snare") {
    triggerSnare(ctx, dest, noiseBuffer, time, 0.55);
  } else if (track.id === "hihat") {
    triggerHiHat(ctx, dest, noiseBuffer, time, 0.25);
  } else if (track.id === "clap") {
    triggerClap(ctx, dest, noiseBuffer, time, 0.42);
  } else {
    const freq = getStepFrequency(track.id, step, state.scale);
    const durMap = {
      bass: stepSec * 1.4,
      lead: stepSec * 1.6,
      arp: stepSec * 0.85,
      pad: stepSec * 4.2,
    };
    const gainMap = {
      bass: 0.36,
      lead: 0.24,
      arp: 0.18,
      pad: 0.22,
    };
    triggerSynth(
      ctx,
      dest,
      time,
      freq,
      track.id === "bass" ? "sawtooth" : state.waveform,
      durMap[track.id] || stepSec,
      gainMap[track.id] || 0.22,
      track.id === "pad" || track.id === "lead"
    );
  }
}
