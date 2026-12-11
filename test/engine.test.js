import assert from "node:assert/strict";
import test from "node:test";

import {
  PRESETS,
  STEPS,
  TRACKS,
  createEmptyGrid,
  decodePattern,
  encodePattern,
  encodeWav,
  generateRandomPattern,
  getStepFrequency,
  midiToFreq,
} from "../src/engine.js";

test("midiToFreq and getStepFrequency compute accurate pitches", () => {
  assert.equal(midiToFreq(69), 440);
  assert.equal(midiToFreq(57), 220);
  assert.ok(getStepFrequency("bass", 0, "minorPentatonic") < getStepFrequency("arp", 0, "minorPentatonic"));
});

test("PRESETS and createEmptyGrid match 8x16 layout", () => {
  const empty = createEmptyGrid();
  assert.equal(empty.length, TRACKS.length);
  assert.equal(empty[0].length, STEPS);

  for (const [key, preset] of Object.entries(PRESETS)) {
    assert.ok(preset.bpm >= 60 && preset.bpm <= 180, `${key} bpm`);
    assert.equal(preset.grid.length, TRACKS.length, `${key} rows`);
    for (const row of preset.grid) {
      assert.equal(row.length, STEPS, `${key} row steps`);
      assert.ok(row.every((v) => v === 0 || v === 1));
    }
  }
});

test("generateRandomPattern creates a valid 8x16 binary pattern", () => {
  let seed = 42;
  const deterministicRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const generated = generateRandomPattern("dorian", deterministicRng);
  assert.equal(generated.scale, "dorian");
  assert.equal(generated.grid.length, TRACKS.length);
  assert.equal(generated.grid[0].length, STEPS);
  assert.ok(generated.grid.flat().some((cell) => cell === 1));
});

test("encodePattern and decodePattern round-trip state losslessly", () => {
  const source = {
    bpm: 128,
    swing: 14,
    waveform: "square",
    scale: "phrygian",
    cutoff: 2950,
    grid: PRESETS.cyberpunk.grid,
  };

  const encoded = encodePattern(source);
  assert.ok(/^[A-Za-z0-9_-]+$/.test(encoded));

  const decoded = decodePattern(`#p=${encoded}`);
  assert.equal(decoded.bpm, 128);
  assert.equal(decoded.swing, 14);
  assert.equal(decoded.waveform, "square");
  assert.equal(decoded.scale, "phrygian");
  assert.equal(decoded.cutoff, 2950);
  assert.deepEqual(decoded.grid, PRESETS.cyberpunk.grid);
});

test("encodeWav produces valid RIFF/WAVE 16-bit mono PCM header and samples", () => {
  const samples = new Float32Array([0, 0.5, -0.5, 1.0, -1.0]);
  const wav = encodeWav(samples, 44100);

  assert.equal(wav.byteLength, 44 + samples.length * 2);

  const ascii = (start, len) => String.fromCharCode(...wav.slice(start, start + len));
  assert.equal(ascii(0, 4), "RIFF");
  assert.equal(ascii(8, 4), "WAVE");
  assert.equal(ascii(12, 4), "fmt ");
  assert.equal(ascii(36, 4), "data");

  const view = new DataView(wav.buffer);
  assert.equal(view.getUint32(24, true), 44100);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(view.getUint32(40, true), samples.length * 2);
});
