<p align="center">
  <img src="assets/banner.svg" alt="SynthGrid Banner" width="100%" />
</p>

<p align="center">
  <a href="https://echoiman.github.io/synthgrid/"><img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2dd4bf?style=flat-square" alt="Live Demo" /></a>
  <a href="https://github.com/echoiman/synthgrid/actions/workflows/ci.yml"><img src="https://github.com/echoiman/synthgrid/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/Dependencies-0-success.svg" alt="Zero Dependencies" />
</p>

# SynthGrid

**SynthGrid** is a zero-dependency, browser-based **Web Audio 16-step beat & chiptune studio**. Every drum hit and synth voice is synthesized procedurally in real time using the Web Audio API — no external audio samples, no build step, and no runtime libraries.

**[Launch Live Studio → https://echoiman.github.io/synthgrid/](https://echoiman.github.io/synthgrid/)**

## Highlights

- **Procedural Drum & Synth Voices** — Kick, Snare, Hi-Hat, Clap, Bass, Lead, Arp, and Pad synthesized from scratch via Web Audio oscillators, noise buffers, filters, and delay feedback
- **8×16 Interactive Sequencer** — click & drag step painting, per-track Mute (`M`), swing groove (`0–40%`), and 4 built-in presets (*Cyberpunk Drive*, *Lo-Fi Chill*, *8-Bit Chiptune*, *Dark Techno*)
- **Live Canvas Visualizer** — 60 FPS frequency spectrum bars + real-time oscilloscope waveform
- **Musical Scale Engine** — switch between *Minor Pentatonic*, *Dorian*, *Phrygian*, and *Major* scales + waveform selector (`sawtooth`, `square`, `triangle`, `sine`)
- **Shareable URLs** — compact base64url `#p=...` hash encoding lets you share your beat as a single link
- **Real `.wav` Export** — offline renders your loop via `OfflineAudioContext` into a downloadable 16-bit PCM `.wav` file

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Stop sequencer |
| `R` | Generate a structured random beat |
| `C` | Clear the 8×16 grid |

## Run Locally

Because SynthGrid uses native ES Modules (`<script type="module">`), serve the directory over any static HTTP server:

```bash
git clone https://github.com/echoiman/synthgrid.git
cd synthgrid
npx serve .
# or with Python:
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Run Tests

The music scale, preset, URL encoder/decoder, and RIFF/WAVE PCM encoder logic is unit-tested using Node's built-in test runner:

```bash
npm test
```

## Contributing

Contributions and new presets are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT © [echoiman](LICENSE)
