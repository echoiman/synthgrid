export const STEPS = 16;

export const TRACKS = [
  { id: "kick", label: "Kick", type: "drum", color: "#fb7185", midi: 36 },
  { id: "snare", label: "Snare", type: "drum", color: "#f97316", midi: 38 },
  { id: "hihat", label: "Hi-Hat", type: "drum", color: "#facc15", midi: 42 },
  { id: "clap", label: "Clap", type: "drum", color: "#4ade80", midi: 39 },
  { id: "bass", label: "Bass", type: "synth", color: "#2dd4bf", midi: 36, octave: 2 },
  { id: "lead", label: "Lead", type: "synth", color: "#38bdf8", midi: 60, octave: 4 },
  { id: "arp", label: "Arp", type: "synth", color: "#818cf8", midi: 72, octave: 5 },
  { id: "pad", label: "Pad", type: "synth", color: "#e879f9", midi: 57, octave: 3 },
];

export const SCALES = {
  minorPentatonic: [0, 3, 5, 7, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
};

export const WAVEFORMS = ["sawtooth", "square", "triangle", "sine"];

/**
 * Convert a MIDI note number to frequency in Hz.
 * @param {number} midi
 * @returns {number}
 */
export function midiToFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

/**
 * Compute frequency for a synth track at a given step using a musical scale.
 * @param {string} trackId
 * @param {number} step
 * @param {string} scaleName
 * @returns {number}
 */
export function getStepFrequency(trackId, step, scaleName = "minorPentatonic") {
  const scale = SCALES[scaleName] || SCALES.minorPentatonic;
  const track = TRACKS.find((t) => t.id === trackId);
  const baseOctave = track?.octave ?? 4;
  const rootMidi = 12 * (baseOctave + 1); // C in target octave

  let degreeIdx = 0;
  if (trackId === "bass") {
    const bassPattern = [0, 0, 3, 0, 2, 0, 4, 1];
    degreeIdx = bassPattern[Math.floor(step / 2) % bassPattern.length];
  } else if (trackId === "lead") {
    const leadPattern = [0, 2, 4, 3, 1, 4, 2, 0];
    degreeIdx = leadPattern[step % leadPattern.length];
  } else if (trackId === "arp") {
    degreeIdx = step % scale.length;
  } else {
    degreeIdx = Math.floor(step / 4) % 2 === 0 ? 0 : 2;
  }

  const semitone = scale[degreeIdx % scale.length];
  return midiToFreq(rootMidi + semitone);
}

/**
 * Create an empty 8x16 pattern grid filled with 0s.
 * @returns {number[][]}
 */
export function createEmptyGrid() {
  return TRACKS.map(() => new Array(STEPS).fill(0));
}

export const PRESETS = {
  cyberpunk: {
    name: "Cyberpunk Drive",
    bpm: 124,
    swing: 8,
    waveform: "sawtooth",
    scale: "phrygian",
    cutoff: 3200,
    grid: [
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], // kick
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], // snare
      [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1], // hihat
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], // clap
      [1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0], // bass
      [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1], // lead
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], // arp
      [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], // pad
    ],
  },
  lofi: {
    name: "Lo-Fi Chill",
    bpm: 86,
    swing: 22,
    waveform: "triangle",
    scale: "dorian",
    cutoff: 1650,
    grid: [
      [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
      [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  chiptune: {
    name: "8-Bit Chiptune",
    bpm: 138,
    swing: 0,
    waveform: "square",
    scale: "major",
    cutoff: 5200,
    grid: [
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
      [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  techno: {
    name: "Dark Techno",
    bpm: 134,
    swing: 4,
    waveform: "sawtooth",
    scale: "minorPentatonic",
    cutoff: 2400,
    grid: [
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0],
      [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0],
      [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
};

/**
 * Generate a musically structured random 8x16 pattern.
 * @param {string} [scaleName]
 * @param {() => number} [rng]
 */
export function generateRandomPattern(scaleName = "minorPentatonic", rng = Math.random) {
  const grid = createEmptyGrid();
  const validScale = SCALES[scaleName] ? scaleName : "minorPentatonic";

  for (let s = 0; s < STEPS; s += 1) {
    // Kick: strong on quarters, occasional syncopation
    grid[0][s] = s % 4 === 0 ? 1 : rng() < 0.14 ? 1 : 0;
    // Snare: backbeat on 4 and 12, rare ghost hits
    grid[1][s] = s === 4 || s === 12 ? 1 : rng() < 0.08 ? 1 : 0;
    // Hi-Hat: steady eighths + offbeat chance
    grid[2][s] = s % 2 === 0 ? (rng() < 0.85 ? 1 : 0) : rng() < 0.3 ? 1 : 0;
    // Clap: layer on 12 or 4
    grid[3][s] = s === 12 || (s === 4 && rng() < 0.5) ? 1 : 0;
    // Bass: groove on downbeats and offbeats
    grid[4][s] = s % 4 === 0 || (s % 2 === 1 && rng() < 0.35) ? 1 : 0;
    // Lead: sparse melodic hits
    grid[5][s] = rng() < 0.28 ? 1 : 0;
    // Arp: rhythmic 16ths
    grid[6][s] = s % 2 === 0 && rng() < 0.55 ? 1 : 0;
    // Pad: bar start
    grid[7][s] = s === 0 || (s === 8 && rng() < 0.6) ? 1 : 0;
  }

  return {
    bpm: 95 + Math.floor(rng() * 45),
    swing: Math.floor(rng() * 18),
    waveform: WAVEFORMS[Math.floor(rng() * 3)],
    scale: validScale,
    cutoff: 1800 + Math.floor(rng() * 2600),
    grid,
  };
}

/**
 * Encode pattern state into a compact URL-safe base64 string.
 * @param {{ bpm: number, swing: number, waveform: string, scale: string, cutoff?: number, grid: number[][] }} state
 * @returns {string}
 */
export function encodePattern(state) {
  const rowMasks = state.grid.map((row) => {
    let mask = 0;
    for (let i = 0; i < STEPS; i += 1) {
      if (row[i]) mask |= 1 << i;
    }
    return mask;
  });

  const compact = {
    b: Math.round(state.bpm),
    s: Math.round(state.swing),
    w: state.waveform,
    c: state.scale,
    f: Math.round(state.cutoff ?? 2800),
    g: rowMasks,
  };

  const json = JSON.stringify(compact);
  const b64 = btoa(json).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return b64;
}

/**
 * Decode a compact URL-safe base64 string back into pattern state.
 * @param {string} encoded
 */
export function decodePattern(encoded) {
  const clean = encoded.replace(/^#?p=/, "").trim();
  const padded = clean.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((clean.length + 3) % 4);
  const json = atob(padded);
  const compact = JSON.parse(json);

  if (!Array.isArray(compact.g) || compact.g.length !== TRACKS.length) {
    throw new Error("Invalid pattern grid");
  }

  const grid = compact.g.map((mask) => {
    const row = new Array(STEPS).fill(0);
    for (let i = 0; i < STEPS; i += 1) {
      row[i] = (mask & (1 << i)) !== 0 ? 1 : 0;
    }
    return row;
  });

  return {
    bpm: Math.min(180, Math.max(60, Number(compact.b) || 120)),
    swing: Math.min(40, Math.max(0, Number(compact.s) || 0)),
    waveform: WAVEFORMS.includes(compact.w) ? compact.w : "sawtooth",
    scale: SCALES[compact.c] ? compact.c : "minorPentatonic",
    cutoff: Math.min(8000, Math.max(300, Number(compact.f) || 2800)),
    grid,
  };
}

/**
 * Encode Float32Array mono audio samples [-1, 1] as a 16-bit PCM RIFF/WAVE Uint8Array.
 * @param {Float32Array} samples
 * @param {number} [sampleRate]
 * @returns {Uint8Array}
 */
export function encodeWav(samples, sampleRate = 44100) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  function writeAscii(offset, text) {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  }

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM fmt chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    view.setInt16(offset, int16, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}
