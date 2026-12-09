// ============================================================================
// Zerda: Nocturne of Chaos — Gothic Baroque Chiptune Music Tracks
// Pure Web Audio sequencer data for all 11 MUSIC_TRACKS in src/constants.js.
// ============================================================================

import { MUSIC_TRACKS } from '../constants.js';

const NOTE_SEMITONES = {
  C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11,
};

const FREQ_CACHE = new Map();

/**
 * Convert a note string like 'C#5', 'Bb3', 'E4' to frequency in Hz.
 */
export function noteToFreq(note) {
  if (!note || note === '.' || note === '-') return 0;
  const cached = FREQ_CACHE.get(note);
  if (cached !== undefined) return cached;

  const match = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(note.trim());
  if (!match) return 0;

  const letter = match[1].toUpperCase();
  const accidental = match[2];
  const octave = parseInt(match[3], 10);

  let semi = NOTE_SEMITONES[letter];
  if (accidental === '#') semi += 1;
  else if (accidental === 'b') semi -= 1;

  const midi = (octave + 1) * 12 + semi;
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  FREQ_CACHE.set(note, freq);
  return freq;
}

/**
 * Parse whitespace-separated 16th-note step tokens into an array.
 * '.' -> null (rest)
 * '-' -> '-' (sustain / tie previous note)
 * 'E5' or 'D3+A3+F4' -> note or chord string
 */
function pat(str) {
  if (!str) return [];
  return str
    .trim()
    .split(/\s+/)
    .map((tok) => (tok === '.' ? null : tok));
}

/**
 * Join multiple bar strings into a single step array.
 */
function bars(...barStrings) {
  const out = [];
  for (const s of barStrings) {
    const parsed = Array.isArray(s) ? s : pat(s);
    for (let i = 0; i < parsed.length; i++) out.push(parsed[i]);
  }
  return out;
}

/**
 * Repeat a bar/pattern string n times.
 */
function rep(str, n) {
  const base = Array.isArray(str) ? str : pat(str);
  const out = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < base.length; j++) out.push(base[j]);
  }
  return out;
}

/**
 * Build a 16-step baroque arpeggio bar from a 4-note chord array.
 */
function arpBar(notes, pattern = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2, 3, 2, 1]) {
  return pattern.map((idx) => (idx < 0 ? null : notes[idx % notes.length]));
}

/**
 * Build a driving 16th-note octave bass bar from root & octave note names.
 */
function octaveBass(root, oct, fifth = null) {
  if (fifth) {
    return [
      root, root, oct, root, root, fifth, oct, root,
      root, root, oct, root, fifth, root, oct, fifth,
    ];
  }
  return [
    root, oct, root, oct, root, oct, root, oct,
    root, oct, root, oct, root, oct, root, oct,
  ];
}

/**
 * Build a galloping metal/Castlevania bass bar.
 */
function gallopBass(root, oct) {
  return [
    root, null, root, root, oct, null, root, root,
    root, null, root, root, oct, root, oct, root,
  ];
}

/**
 * Normalize all channel step arrays to the exact track length.
 */
function buildTrack({ id, title, bpm, loop = true, loopStart = 0, swing = 0, channels }) {
  let maxLen = 0;
  for (const ch of channels) {
    if (ch.steps.length > maxLen) maxLen = ch.steps.length;
  }
  const normalizedChannels = channels.map((ch) => {
    const steps = ch.steps.slice(0, maxLen);
    while (steps.length < maxLen) steps.push(null);
    return { ...ch, steps };
  });
  return Object.freeze({
    id,
    title,
    bpm,
    stepsPerBeat: 4,
    loop,
    loopStart,
    swing,
    length: maxLen,
    channels: normalizedChannels,
  });
}

// ============================================================================
// 1. TITLE — "Nocturne of Chaos" (D Minor, 108 BPM, 8 bars = 128 steps)
// Moody gothic pipe-organ & baroque harpsichord nocturne
// ============================================================================
const TITLE_TRACK = buildTrack({
  id: MUSIC_TRACKS.TITLE,
  title: 'Nocturne of Chaos',
  bpm: 108,
  loop: true,
  channels: [
    {
      name: 'bellLead',
      type: 'lead',
      wave: 'bell',
      gain: 0.24,
      attack: 0.008,
      decay: 0.25,
      sustain: 0.35,
      release: 0.35,
      echo: 0.35,
      vibrato: { rate: 5.2, depth: 4 },
      steps: bars(
        'A5 - - - F5 - E5 - D5 - - - - - . .',
        'Bb5 - - - A5 - G5 - F5 - - - E5 - D5 -',
        'G5 - - - Bb5 - A5 - G5 - F5 - E5 - D5 -',
        'C#5 - - - E5 - G5 - A5 - - - - - . .',
        'D6 - - - C6 - Bb5 - A5 - - - F5 - D5 -',
        'C6 - - - Bb5 - A5 - G5 - - - E5 - C5 -',
        'Bb5 - - - A5 - G5 - F5 - G5 - A5 - Bb5 -',
        'A5 - - - G5 - F5 - E5 - C#5 - A4 - . .'
      ),
    },
    {
      name: 'harpsichord',
      type: 'arp',
      wave: 'harpsichord',
      gain: 0.19,
      attack: 0.003,
      decay: 0.14,
      sustain: 0.12,
      release: 0.09,
      echo: 0.25,
      steps: bars(
        arpBar(['D4', 'F4', 'A4', 'D5']),
        arpBar(['Bb3', 'D4', 'F4', 'Bb4']),
        arpBar(['G3', 'Bb3', 'D4', 'G4']),
        arpBar(['A3', 'C#4', 'E4', 'A4']),
        arpBar(['D4', 'F4', 'A4', 'D5']),
        arpBar(['C4', 'E4', 'G4', 'C5']),
        arpBar(['Bb3', 'D4', 'F4', 'Bb4']),
        arpBar(['A3', 'C#4', 'E4', 'G4'])
      ),
    },
    {
      name: 'organ',
      type: 'organ',
      wave: 'organ',
      gain: 0.20,
      attack: 0.03,
      decay: 0.15,
      sustain: 0.78,
      release: 0.22,
      echo: 0.22,
      steps: bars(
        'D3+F3+A3 - - - - - - - D3+F3+A3 - - - - - - -',
        'Bb2+D3+F3 - - - - - - - Bb2+D3+F3 - - - - - - -',
        'G2+Bb2+D3 - - - - - - - G2+Bb2+D3 - - - - - - -',
        'A2+C#3+E3 - - - - - - - A2+C#3+G3 - - - - - - -',
        'D3+F3+A3 - - - - - - - D3+F3+A3 - - - - - - -',
        'C3+E3+G3 - - - - - - - C3+E3+G3 - - - - - - -',
        'Bb2+D3+F3 - - - - - - - G2+Bb2+D3 - - - - - - -',
        'A2+C#3+E3 - - - - - - - A2+C#3+E3 - - - . . . .'
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'triangle',
      gain: 0.34,
      attack: 0.01,
      decay: 0.1,
      sustain: 0.85,
      release: 0.12,
      steps: bars(
        'D2 - - - . . D2 - A2 - - - . . F2 -',
        'Bb1 - - - . . Bb1 - F2 - - - . . D2 -',
        'G1 - - - . . G1 - D2 - - - . . Bb1 -',
        'A1 - - - . . A1 - E2 - - - C#2 - A1 -',
        'D2 - - - . . D2 - A2 - - - F2 - D2 -',
        'C2 - - - . . C2 - G2 - - - E2 - C2 -',
        'Bb1 - - - . . Bb1 - G1 - - - Bb1 - G1 -',
        'A1 - - - . . E2 - A1 - - - . . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.24,
      steps: bars(
        'K . . . H . . . . . . . H . . .',
        'K . . . H . . . S . . . H . . .',
        'K . . . H . . . . . K . H . . .',
        'K . . . H . . . S . . . T M L .',
        'K+C . . . H . . . S . . . H . . .',
        'K . . . H . K . S . . . H . . .',
        'K . . . H . . . S . . K H . . .',
        'K . . . H . . . S . . . . . . .'
      ),
    },
  ],
});

// ============================================================================
// 2. COURTYARD — "Moonlit Vampire Hunter" (E Minor, 148 BPM, 16 bars = 256 steps)
// Iconic driving heroic Castlevania Stage 1 anthem!
// ============================================================================
const COURTYARD_DRUM_A = 'K+H . H . S+H . H K K+H . H . S+H . H .';
const COURTYARD_DRUM_B = 'K+H . H . S+H . H . K+H K H . S+H . O .';
const COURTYARD_DRUM_FILL = 'K+H . H . S+H . S . T T M M L L S S';

const COURTYARD_TRACK = buildTrack({
  id: MUSIC_TRACKS.COURTYARD,
  title: 'Moonlit Vampire Hunter',
  bpm: 148,
  loop: true,
  channels: [
    {
      name: 'lead',
      type: 'lead',
      wave: 'pulse25',
      gain: 0.26,
      attack: 0.005,
      decay: 0.08,
      sustain: 0.72,
      release: 0.08,
      echo: 0.14,
      vibrato: { rate: 6.0, depth: 5 },
      steps: bars(
        // Section A (Heroic Em motif)
        'E5 - B4 E5 G5 - F#5 E5 B5 - - - A5 G5 F#5 G5',
        'E5 - B4 E5 G5 - F#5 E5 D#5 - - - B4 - . .',
        'C5 - G4 C5 E5 - D5 C5 D5 - A4 D5 F#5 - E5 D5',
        'B4 - D#5 F#5 B5 - A5 G5 F#5 - - - D#5 - . .',
        // Section A' (Soaring climb)
        'E5 - B4 E5 G5 - A5 B5 C6 - - - B5 A5 G5 F#5',
        'G5 - F#5 E5 B5 - A5 G5 F#5 - - - D#5 - B4 -',
        'C5 - E5 G5 B5 - A5 G5 A5 - G5 F#5 E5 - D#5 E5',
        'E5 - - - - - . . B4 D#5 F#5 A5 B5 - . .',
        // Section B (Dramatic baroque bridge)
        'G5 - - - F#5 E5 D5 C5 B4 - - - G5 - F#5 -',
        'A5 - - - G5 F#5 E5 D5 C5 - - - E5 - G5 -',
        'F#5 - - - E5 D#5 C5 B4 B4 - D#5 F#5 B5 - A5 G5',
        'E5 - G5 B5 E6 - D6 C6 B5 - - - . . . .',
        // Section B' (Climax & turnaround)
        'C6 - B5 A5 G5 - F#5 E5 A5 - G5 F#5 E5 - D5 C5',
        'B5 - A5 G5 F#5 - E5 D#5 B4 - D#5 F#5 A5 - G5 F#5',
        'G5 - F#5 E5 F#5 - E5 D#5 E5 - G5 B5 D#6 - B5 A5',
        'B5 - - - A5 G5 F#5 D#5 E5 - - - . . . .'
      ),
    },
    {
      name: 'harpsichord',
      type: 'arp',
      wave: 'harpsichord',
      gain: 0.17,
      attack: 0.002,
      decay: 0.11,
      sustain: 0.08,
      release: 0.06,
      echo: 0.18,
      steps: bars(
        arpBar(['E4', 'G4', 'B4', 'E5']),
        arpBar(['E4', 'G4', 'B4', 'D#5']),
        arpBar(['C4', 'E4', 'G4', 'C5'], [0, 1, 2, 3, 2, 1, 0, 1, 0, 1, 2, 3, 2, 1, 0, 1]),
        arpBar(['B3', 'D#4', 'F#4', 'B4']),
        arpBar(['E4', 'G4', 'B4', 'E5']),
        arpBar(['G4', 'B4', 'D5', 'B4']),
        arpBar(['C4', 'E4', 'G4', 'A4']),
        arpBar(['E4', 'G4', 'B4', 'D#5']),
        arpBar(['G4', 'B4', 'D5', 'G5']),
        arpBar(['A4', 'C5', 'E5', 'A5']),
        arpBar(['B3', 'D#4', 'F#4', 'B4']),
        arpBar(['E4', 'G4', 'B4', 'E5']),
        arpBar(['C4', 'E4', 'A4', 'C5']),
        arpBar(['B3', 'D#4', 'F#4', 'A4']),
        arpBar(['E4', 'G4', 'B4', 'E5']),
        arpBar(['B3', 'D#4', 'F#4', 'B4'])
      ),
    },
    {
      name: 'organ',
      type: 'organ',
      wave: 'organ',
      gain: 0.14,
      attack: 0.015,
      decay: 0.12,
      sustain: 0.72,
      release: 0.1,
      steps: bars(
        'E3+G3+B3 - - - - - - - . . . . E3+G3+B3 - - -',
        'E3+G3+B3 - - - - - - - B2+D#3+F#3 - - - - - - -',
        'C3+E3+G3 - - - - - - - D3+F#3+A3 - - - - - - -',
        'B2+D#3+F#3 - - - - - - - B2+D#3+F#3 - - - . . . .',
        'E3+G3+B3 - - - - - - - C3+E3+G3 - - - - - - -',
        'G3+B3+D4 - - - - - - - B2+D#3+F#3 - - - - - - -',
        'C3+E3+G3 - - - - - - - A2+C3+E3 - - - B2+D#3+F#3 - - -',
        'E3+G3+B3 - - - - - - - B2+D#3+F#3 - - - . . . .',
        'G3+B3+D4 - - - - - - - G3+B3+D4 - - - - - - -',
        'A2+C3+E3 - - - - - - - C3+E3+G3 - - - - - - -',
        'B2+D#3+F#3 - - - - - - - B2+D#3+F#3 - - - - - - -',
        'E3+G3+B3 - - - - - - - E3+G3+B3 - - - . . . .',
        'C3+E3+G3 - - - - - - - A2+C3+E3 - - - - - - -',
        'B2+D#3+F#3 - - - - - - - B2+D#3+A3 - - - - - - -',
        'E3+G3+B3 - - - B2+D#3+F#3 - - - E3+G3+B3 - - - - - - -',
        'B2+D#3+F#3 - - - - - - - E3+G3+B3 - - - . . . .'
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'sawtooth',
      gain: 0.25,
      filterFreq: 720,
      attack: 0.004,
      decay: 0.08,
      sustain: 0.55,
      release: 0.05,
      steps: bars(
        octaveBass('E2', 'E3', 'B2'),
        octaveBass('E2', 'E3', 'B2'),
        'C2 C3 C2 C3 C2 C3 G2 C3 D2 D3 D2 D3 D2 D3 A2 D3',
        octaveBass('B1', 'B2', 'F#2'),
        octaveBass('E2', 'E3', 'B2'),
        'G2 G3 G2 G3 G2 G3 D3 G3 B1 B2 B1 B2 B1 B2 F#2 B2',
        'C2 C3 C2 C3 A1 A2 A1 A2 B1 B2 B1 B2 B1 B2 D#2 F#2',
        'E2 E3 E2 E3 E2 G2 B2 E3 B1 . B1 . B2 . F#2 .',
        octaveBass('G2', 'G3', 'D3'),
        octaveBass('A1', 'A2', 'E2'),
        octaveBass('B1', 'B2', 'F#2'),
        octaveBass('E2', 'E3', 'B2'),
        'C2 C3 C2 C3 C2 C3 G2 C3 A1 A2 A1 A2 A1 A2 E2 A2',
        octaveBass('B1', 'B2', 'F#2'),
        'E2 E3 B1 B2 E2 E3 G2 B2 E2 E3 G2 B2 F#2 B2 D#2 F#2',
        'B1 B2 B1 B2 F#2 B2 D#2 F#2 E2 - . . E2 . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.34,
      steps: bars(
        'K+C . H . S+H . H K K+H . H . S+H . H .',
        COURTYARD_DRUM_B,
        COURTYARD_DRUM_A,
        COURTYARD_DRUM_B,
        COURTYARD_DRUM_A,
        COURTYARD_DRUM_B,
        COURTYARD_DRUM_A,
        COURTYARD_DRUM_FILL,
        'K+C . H . S+H . H K K+H . H . S+H . O .',
        COURTYARD_DRUM_A,
        COURTYARD_DRUM_B,
        COURTYARD_DRUM_A,
        'K+C . H . S+H . H K K+H . H . S+H . H .',
        COURTYARD_DRUM_B,
        COURTYARD_DRUM_A,
        COURTYARD_DRUM_FILL
      ),
    },
  ],
});

// ============================================================================
// 3. CATHEDRAL — "Sanctum of Stained Glass" (C Minor, 134 BPM, 16 bars = 256 steps)
// Baroque pipe organ & soaring tragic melody
// ============================================================================
const CATH_DRUM_1 = 'K+H . . H S+H . H . K+H . H . S+H . H .';
const CATH_DRUM_2 = 'K+H . . H S+H . H K K+H . H . S+H . O .';

const CATHEDRAL_TRACK = buildTrack({
  id: MUSIC_TRACKS.CATHEDRAL,
  title: 'Sanctum of Stained Glass',
  bpm: 134,
  loop: true,
  channels: [
    {
      name: 'lead',
      type: 'lead',
      wave: 'pulse50',
      gain: 0.24,
      attack: 0.008,
      decay: 0.1,
      sustain: 0.78,
      release: 0.1,
      echo: 0.25,
      vibrato: { rate: 5.5, depth: 6 },
      steps: bars(
        // Part A: Soaring C minor baroque theme
        'G5 - - - Eb5 - F5 G5 C6 - - - B5 - G5 -',
        'Ab5 - - - G5 - F5 Eb5 D5 - - - - - . .',
        'F5 - - - D5 - Eb5 F5 Ab5 - - - G5 - F5 -',
        'G5 - - - F5 - Eb5 D5 C5 - - - B4 - G4 -',
        'G5 - - - C6 - Bb5 Ab5 G5 - - - Eb5 - C5 -',
        'Ab5 - - - Bb5 - C6 Bb5 G5 - - - - - . .',
        'F5 - G5 Ab5 G5 - F5 Eb5 D5 - Eb5 F5 G5 - B4 -',
        'C5 - - - - - . . G5 F5 Eb5 D5 C5 - . .',
        // Part B: Dramatic pipe-organ fugue climb
        'Eb5 - G5 Bb5 Eb6 - D6 C6 Bb5 - - - G5 - Eb5 -',
        'F5 - Ab5 C6 F6 - Eb6 D6 C6 - - - Ab5 - F5 -',
        'D5 - F5 Ab5 B5 - C6 D6 G5 - B5 D6 G6 - F6 D6',
        'Eb6 - D6 C6 B5 - C6 D6 C6 - - - . . . .',
        'Ab5 - G5 F5 Eb5 - F5 G5 F5 - Eb5 D5 C5 - D5 Eb5',
        'D5 - C5 B4 G4 - B4 D5 G5 - F5 Eb5 D5 - C5 B4',
        'C5 - Eb5 G5 C6 - B5 C6 D6 - C6 B5 G5 - F5 D5',
        'C5 - - - - - . . . . . . . . . .'
      ),
    },
    {
      name: 'organ',
      type: 'organ',
      wave: 'organ',
      gain: 0.23,
      attack: 0.02,
      decay: 0.12,
      sustain: 0.82,
      release: 0.18,
      echo: 0.28,
      steps: bars(
        'C3+Eb3+G3 - - - - - - - C3+Eb3+G3 - - - - - - -',
        'Ab2+C3+Eb3 - - - - - - - G2+B2+D3 - - - - - - -',
        'F2+Ab2+C3 - - - - - - - F2+Ab2+C3 - - - - - - -',
        'G2+B2+D3 - - - - - - - C3+Eb3+G3 - - - G2+B2+D3 - - -',
        'C3+Eb3+G3 - - - - - - - Eb3+G3+Bb3 - - - - - - -',
        'Ab2+C3+Eb3 - - - - - - - G2+B2+D3 - - - - - - -',
        'F2+Ab2+C3 - - - - - - - G2+B2+D3 - - - - - - -',
        'C3+Eb3+G3 - - - - - - - C3+Eb3+G3 - - - . . . .',
        'Eb3+G3+Bb3 - - - - - - - Eb3+G3+Bb3 - - - - - - -',
        'F3+Ab3+C4 - - - - - - - F3+Ab3+C4 - - - - - - -',
        'D3+F3+Ab3 - - - - - - - G2+B2+D3 - - - - - - -',
        'C3+Eb3+G3 - - - G2+B2+D3 - - - C3+Eb3+G3 - - - . . . .',
        'Ab2+C3+Eb3 - - - - - - - F2+Ab2+C3 - - - - - - -',
        'G2+B2+D3 - - - - - - - G2+B2+F3 - - - - - - -',
        'C3+Eb3+G3 - - - - - - - G2+B2+D3 - - - - - - -',
        'C3+Eb3+G3 - - - - - - - C3+Eb3+G3 - - - . . . .'
      ),
    },
    {
      name: 'harpsichord',
      type: 'arp',
      wave: 'harpsichord',
      gain: 0.16,
      attack: 0.002,
      decay: 0.12,
      sustain: 0.08,
      release: 0.07,
      echo: 0.22,
      steps: bars(
        arpBar(['C4', 'Eb4', 'G4', 'C5']),
        arpBar(['Ab3', 'C4', 'Eb4', 'G4']),
        arpBar(['F3', 'Ab3', 'C4', 'F4']),
        arpBar(['G3', 'B3', 'D4', 'G4']),
        arpBar(['C4', 'Eb4', 'G4', 'Bb4']),
        arpBar(['Ab3', 'C4', 'Eb4', 'Ab4']),
        arpBar(['F3', 'Ab3', 'C4', 'G4']),
        arpBar(['C4', 'Eb4', 'G4', 'C5']),
        arpBar(['Eb4', 'G4', 'Bb4', 'Eb5']),
        arpBar(['F4', 'Ab4', 'C5', 'F5']),
        arpBar(['D4', 'F4', 'Ab4', 'B4']),
        arpBar(['C4', 'Eb4', 'G4', 'C5']),
        arpBar(['Ab3', 'C4', 'Eb4', 'Ab4']),
        arpBar(['G3', 'B3', 'D4', 'F4']),
        arpBar(['C4', 'Eb4', 'G4', 'B4']),
        arpBar(['C4', 'Eb4', 'G4', 'C5'])
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'triangle',
      gain: 0.34,
      attack: 0.006,
      decay: 0.09,
      sustain: 0.78,
      release: 0.08,
      steps: bars(
        octaveBass('C2', 'C3', 'G2'),
        'Ab1 Ab2 Ab1 Ab2 Ab1 Ab2 Eb2 Ab2 G1 G2 G1 G2 G1 G2 D2 G2',
        octaveBass('F1', 'F2', 'C2'),
        'G1 G2 G1 G2 D2 G2 F2 D2 C2 C3 C2 C3 G1 G2 B1 D2',
        'C2 C3 C2 C3 G2 C3 Bb2 G2 Eb2 Eb3 Eb2 Eb3 Bb2 Eb3 G2 Bb2',
        'Ab1 Ab2 Ab1 Ab2 Eb2 Ab2 C2 Eb2 G1 G2 G1 G2 D2 G2 B1 D2',
        'F1 F2 F1 F2 C2 F2 Ab2 F2 G1 G2 G1 G2 B1 D2 F2 D2',
        'C2 C3 C2 C3 G2 C3 G2 Eb2 C2 - . . G1 - . .',
        octaveBass('Eb2', 'Eb3', 'Bb2'),
        octaveBass('F2', 'F3', 'C3'),
        'D2 D3 D2 D3 Ab2 D3 F2 Ab2 G1 G2 G1 G2 D2 G2 B1 D2',
        'C2 C3 C2 C3 G1 G2 B1 D2 C2 C3 G2 Eb2 C2 . . .',
        'Ab1 Ab2 Ab1 Ab2 Eb2 Ab2 C2 Eb2 F1 F2 F1 F2 C2 F2 Ab2 F2',
        octaveBass('G1', 'G2', 'D2'),
        'C2 C3 C2 C3 G2 C3 Eb2 G2 G1 G2 G1 G2 B1 D2 F2 D2',
        'C2 - . . G2 - . . C2 - - - . . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.30,
      steps: bars(
        'K+C . . H S+H . H . K+H . H . S+H . H .',
        CATH_DRUM_2,
        CATH_DRUM_1,
        CATH_DRUM_2,
        CATH_DRUM_1,
        CATH_DRUM_2,
        CATH_DRUM_1,
        'K+H . . H S+H . S . T T M M L L S .',
        'K+C . . H S+H . H . K+H . H . S+H . O .',
        CATH_DRUM_1,
        CATH_DRUM_2,
        CATH_DRUM_1,
        'K+C . . H S+H . H K K+H . H . S+H . H .',
        CATH_DRUM_2,
        CATH_DRUM_1,
        'K+H . S . T T M M L L S S K+C . . .'
      ),
    },
  ],
});

// ============================================================================
// 4. CATACOMBS — "Sunken Aqueduct" (F# Minor, 120 BPM, 12 bars = 192 steps)
// Mysterious echoing subterranean bass & aquatic synth arpeggios
// ============================================================================
const CATACOMB_DRUM = 'K . H . . . H . S . H K . H O .';

const CATACOMBS_TRACK = buildTrack({
  id: MUSIC_TRACKS.CATACOMBS,
  title: 'Sunken Aqueduct',
  bpm: 120,
  loop: true,
  channels: [
    {
      name: 'aquaLead',
      type: 'lead',
      wave: 'pulse50',
      gain: 0.22,
      filterFreq: 2100,
      attack: 0.018,
      decay: 0.14,
      sustain: 0.65,
      release: 0.18,
      echo: 0.38,
      vibrato: { rate: 4.8, depth: 7 },
      steps: bars(
        'C#5 - - - F#5 - E5 - D5 - - - C#5 - B4 -',
        'A4 - - - B4 - C#5 - G#4 - - - - - . .',
        'A4 - - - C#5 - F#5 - E5 - - - D5 - C#5 -',
        'B4 - - - A4 - G#4 - F#4 - - - - - . .',
        'F#5 - - - G#5 - A5 - B5 - - - A5 - G#5 -',
        'F#5 - - - E5 - D5 - C#5 - - - - - . .',
        'D5 - - - E5 - F#5 - G#5 - - - F#5 - E5 -',
        'E#5 - - - G#5 - B5 - C#6 - - - - - . .',
        'A5 - - - G#5 - F#5 - E5 - - - D5 - C#5 -',
        'B4 - - - C#5 - D5 - E5 - - - F#5 - G#5 -',
        'A5 - - - F#5 - D5 - C#5 - - - B4 - G#4 -',
        'F#4 - - - - - . . . . . . . . . .'
      ),
    },
    {
      name: 'waterArp',
      type: 'arp',
      wave: 'bell',
      gain: 0.17,
      attack: 0.004,
      decay: 0.18,
      sustain: 0.10,
      release: 0.14,
      echo: 0.42,
      steps: bars(
        arpBar(['F#4', 'A4', 'C#5', 'G#5'], [0, 1, 2, 3, 2, 1, 0, -1, 0, 1, 2, 3, 2, 1, 2, -1]),
        arpBar(['D4', 'F#4', 'A4', 'C#5'], [0, 1, 2, 3, 2, 1, 0, -1, 0, 1, 2, 3, 2, 1, 2, -1]),
        arpBar(['B3', 'D4', 'F#4', 'A4'], [0, 1, 2, 3, 2, 1, 0, -1, 0, 1, 2, 3, 2, 1, 2, -1]),
        arpBar(['C#4', 'E#4', 'G#4', 'C#5'], [0, 1, 2, 3, 2, 1, 0, -1, 0, 1, 2, 3, 2, 1, 2, -1]),
        arpBar(['F#4', 'A4', 'C#5', 'E5'], [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3]),
        arpBar(['D4', 'F#4', 'A4', 'D5'], [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3]),
        arpBar(['B3', 'D4', 'F#4', 'B4'], [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3]),
        arpBar(['C#4', 'E#4', 'G#4', 'B4'], [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3]),
        arpBar(['D4', 'F#4', 'A4', 'C#5']),
        arpBar(['B3', 'D4', 'F#4', 'A4']),
        arpBar(['C#4', 'E#4', 'G#4', 'C#5']),
        arpBar(['F#4', 'A4', 'C#5', 'F#5'], [0, 1, 2, 3, 2, 1, 0, -1, -1, -1, -1, -1, -1, -1, -1, -1])
      ),
    },
    {
      name: 'subBass',
      type: 'bass',
      wave: 'triangle',
      gain: 0.36,
      attack: 0.008,
      decay: 0.12,
      sustain: 0.85,
      release: 0.12,
      steps: bars(
        'F#1 - . F#1 C#2 - . F#2 F#1 - . A1 C#2 - . E2',
        'D2 - . D2 A2 - . F#2 C#2 - . C#2 G#2 - . E#2',
        'B1 - . B1 F#2 - . D2 A1 - . A1 E2 - . C#2',
        'G#1 - . G#1 C#2 - . E#2 F#1 - . F#1 C#2 - . F#2',
        'F#1 - . F#1 C#2 - F#2 E2 D2 - . D2 A2 - F#2 D2',
        'B1 - . B1 F#2 - D2 B1 C#2 - . C#2 G#2 - E#2 C#2',
        'D2 - . D2 A2 - F#2 D2 B1 - . B1 F#2 - D2 B1',
        'C#2 - . C#2 G#2 - E#2 C#2 C#2 - G#2 B2 C#3 - G#2 E#2',
        'D2 - . D2 A2 - . F#2 E2 - . E2 B2 - . G#2',
        'B1 - . B1 F#2 - . D2 C#2 - . C#2 G#2 - . E#2',
        'D2 - . B1 C#2 - . G#1 F#1 - . C#2 F#2 - . C#2',
        'F#1 - - - . . C#2 - F#1 - - - . . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.26,
      steps: bars(
        'K . H . . . H . . . H . S . H .',
        CATACOMB_DRUM,
        'K . H . . . H . . . H K S . H .',
        CATACOMB_DRUM,
        'K+C . H . S . H . K . H K S . O .',
        CATACOMB_DRUM,
        'K . H . S . H K . . H K S . H .',
        'K . H . S . H . T . M . L . S .',
        'K+C . H . . . H . S . H K . H O .',
        CATACOMB_DRUM,
        'K . H . S . H . K . H . S . O .',
        'K . H . . . H . S . . . . . . .'
      ),
    },
  ],
});

// ============================================================================
// 5. CLOCKTOWER — "Gears of Endless Midnight" (A Minor, 164 BPM, 16 bars = 256 steps)
// Fast urgent ticking syncopated gothic rock!
// ============================================================================
const CLOCK_DRUM_A = 'K+H H H H S+H H H K K+H H H H S+H H O H';
const CLOCK_DRUM_B = 'K+H H K H S+H H H H K+H K H H S+H H O H';

const CLOCKTOWER_TRACK = buildTrack({
  id: MUSIC_TRACKS.CLOCKTOWER,
  title: 'Gears of Endless Midnight',
  bpm: 164,
  loop: true,
  channels: [
    {
      name: 'lead',
      type: 'lead',
      wave: 'pulse12',
      gain: 0.24,
      attack: 0.003,
      decay: 0.07,
      sustain: 0.65,
      release: 0.06,
      echo: 0.12,
      steps: bars(
        // Urgent ticking syncopation in A harmonic minor
        'A5 . E5 A5 C6 . B5 A5 G#5 . E5 G#5 B5 . A5 G#5',
        'A5 . E5 A5 C6 . D6 E6 F6 - - - E6 - . .',
        'D6 . C6 B5 A5 . G#5 A5 B5 . A5 G#5 F5 . E5 D5',
        'E5 . G#5 B5 E6 . D6 C6 B5 - - - G#5 - . .',
        'A5 . E5 C6 B5 . E5 A5 G5 . D5 B5 A5 . D5 G5',
        'F5 . C5 A5 G5 . B4 G5 E5 - G#5 B5 E6 - . .',
        'F6 . E6 D6 C6 . B5 A5 B5 . A5 G#5 E5 . G#5 B5',
        'A5 - - - E5 - . . A4 B4 C5 D5 E5 F5 G#5 B5',
        // B Section: Jagged gear-grinding neoclassical runs
        'C6 - B5 A5 G5 - F5 E5 F5 - E5 D5 C5 - B4 A4',
        'B4 - D5 F5 A5 - G#5 F5 E5 - G#5 B5 D6 - C6 B5',
        'C6 - E6 G6 F6 - E6 D6 E6 - D6 C6 B5 - A5 G#5',
        'A5 - C6 E6 A6 - G6 F6 E6 - - - . . . .',
        'D6 - C6 B5 A5 - G5 F5 E5 - D5 C5 B4 - A4 G#4',
        'A4 - C5 E5 A5 - G#5 A5 B5 - D6 C6 B5 - A5 G#5',
        'F5 - A5 C6 G5 - B5 D6 E6 - D6 C6 B5 - G#5 E5',
        'A5 - - - E5 - G#5 - A5 - - - . . . .'
      ),
    },
    {
      name: 'clockArp',
      type: 'arp',
      wave: 'harpsichord',
      gain: 0.16,
      attack: 0.002,
      decay: 0.08,
      sustain: 0.05,
      release: 0.04,
      steps: bars(
        arpBar(['A4', 'C5', 'E5', 'A5']),
        arpBar(['A4', 'C5', 'E5', 'F5']),
        arpBar(['D4', 'F4', 'A4', 'D5']),
        arpBar(['E4', 'G#4', 'B4', 'E5']),
        arpBar(['A4', 'C5', 'E5', 'G5']),
        arpBar(['F4', 'A4', 'C5', 'E5']),
        arpBar(['D4', 'F4', 'G#4', 'B4']),
        arpBar(['A4', 'C5', 'E5', 'A5']),
        arpBar(['C4', 'E4', 'G4', 'C5']),
        arpBar(['D4', 'F4', 'A4', 'B4']),
        arpBar(['E4', 'G#4', 'B4', 'E5']),
        arpBar(['A4', 'C5', 'E5', 'A5']),
        arpBar(['D4', 'F4', 'A4', 'D5']),
        arpBar(['A3', 'C4', 'E4', 'G#4']),
        arpBar(['F4', 'G4', 'B4', 'E5']),
        arpBar(['A4', 'C5', 'E5', 'A5'])
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'sawtooth',
      gain: 0.25,
      filterFreq: 780,
      attack: 0.003,
      decay: 0.07,
      sustain: 0.50,
      release: 0.04,
      steps: bars(
        octaveBass('A1', 'A2', 'E2'),
        'A1 A2 A1 A2 A1 A2 E2 A2 F1 F2 F1 F2 E1 E2 G#1 B1',
        octaveBass('D2', 'D3', 'A2'),
        octaveBass('E2', 'E3', 'B2'),
        'A1 A2 A1 A2 G1 G2 G1 G2 F1 F2 F1 F2 E1 E2 D1 D2',
        'F1 F2 F1 F2 G1 G2 G1 G2 E1 E2 G#1 B1 E2 G#2 B2 E2',
        'D2 D3 D2 D3 B1 B2 B1 B2 E1 E2 G#1 B1 E2 B1 G#1 E1',
        'A1 A2 A1 A2 E2 A2 G#2 E2 A1 . E1 . A1 . . .',
        octaveBass('C2', 'C3', 'G2'),
        'D2 D3 D2 D3 B1 B2 D2 F2 E2 E3 E2 E3 G#2 B2 E2 G#2',
        'C2 C3 C2 C3 D2 D3 D2 D3 E2 E3 E2 E3 B2 G#2 E2 B1',
        octaveBass('A1', 'A2', 'E2'),
        octaveBass('D2', 'D3', 'A2'),
        'A1 A2 A1 A2 C2 E2 A2 G#2 B1 B2 B1 B2 E2 G#2 B2 E2',
        'F1 F2 F1 F2 G1 G2 G1 G2 E1 E2 G#1 B1 E2 B1 G#1 E1',
        'A1 A2 E2 A2 E1 G#1 B1 E2 A1 - . . . . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.34,
      steps: bars(
        'K+C H H H S+H H H K K+H H H H S+H H O H',
        CLOCK_DRUM_B,
        CLOCK_DRUM_A,
        CLOCK_DRUM_B,
        CLOCK_DRUM_A,
        CLOCK_DRUM_B,
        CLOCK_DRUM_A,
        'K+H H S H T T M M L L S S K+H S T M',
        'K+C H H H S+H H H K K+H H H H S+H H O H',
        CLOCK_DRUM_B,
        CLOCK_DRUM_A,
        CLOCK_DRUM_B,
        'K+C H K H S+H H H K K+H K H H S+H H O H',
        CLOCK_DRUM_A,
        CLOCK_DRUM_B,
        'K+H S K S T T M M L L S S K+C . . .'
      ),
    },
  ],
});

// ============================================================================
// 6. THRONE — "Crimson Eclipse March" (D Minor, 128 BPM, 16 bars = 256 steps)
// Grand ominous royal march leading to Lord Vladmir
// ============================================================================
const THRONE_DRUM_MARCH = 'K . . . S . S S K . K . S . . S';

const THRONE_TRACK = buildTrack({
  id: MUSIC_TRACKS.THRONE,
  title: 'Crimson Eclipse March',
  bpm: 128,
  loop: true,
  channels: [
    {
      name: 'brassLead',
      type: 'lead',
      wave: 'sawtooth',
      gain: 0.22,
      filterFreq: 2400,
      attack: 0.014,
      decay: 0.12,
      sustain: 0.78,
      release: 0.12,
      echo: 0.24,
      vibrato: { rate: 5.0, depth: 5 },
      steps: bars(
        'D5 - - - . . D5 E5 F5 - - - E5 - D5 -',
        'C#5 - - - . . A4 C#5 E5 - - - D5 - C#5 -',
        'D5 - - - F5 - A5 - Bb5 - - - A5 - G5 -',
        'A5 - - - - - . . A4 C#5 E5 G5 A5 - . .',
        'D6 - - - . . C6 Bb5 A5 - - - G5 - F5 -',
        'G5 - - - . . F5 E5 F5 - - - E5 - D5 -',
        'E5 - - - G5 - Bb5 - A5 - G5 - F5 - E5 -',
        'D5 - - - - - . . . . . . . . . .',
        // Royal ominous middle section
        'F5 - - - A5 - C6 - Bb5 - - - G5 - D5 -',
        'E5 - - - G5 - Bb5 - A5 - - - E5 - C#5 -',
        'D5 - F5 A5 D6 - C6 Bb5 A5 - G5 F5 E5 - D5 C#5',
        'D5 - - - F5 - A5 - D6 - - - . . . .',
        'Bb5 - - - A5 - G5 - F5 - - - E5 - D5 -',
        'G5 - - - F5 - E5 - A5 - - - G5 - F5 -',
        'E5 - D5 C#5 A4 - C#5 E5 G5 - F5 E5 C#5 - E5 G5',
        'D5 - - - A4 - F4 - D4 - - - . . . .'
      ),
    },
    {
      name: 'organ',
      type: 'organ',
      wave: 'organ',
      gain: 0.24,
      attack: 0.025,
      decay: 0.12,
      sustain: 0.85,
      release: 0.2,
      echo: 0.25,
      steps: bars(
        'D3+F3+A3 - - - - - - - D3+F3+A3 - - - - - - -',
        'A2+C#3+E3 - - - - - - - A2+C#3+G3 - - - - - - -',
        'D3+F3+A3 - - - - - - - Bb2+D3+F3 - - - G2+Bb2+D3 - - -',
        'A2+C#3+E3 - - - - - - - A2+C#3+E3 - - - . . . .',
        'D3+F3+A3 - - - - - - - C3+F3+A3 - - - - - - -',
        'G2+Bb2+D3 - - - - - - - Bb2+D3+F3 - - - - - - -',
        'G2+Bb2+E3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'D3+F3+A3 - - - - - - - D3+F3+A3 - - - . . . .',
        'F3+A3+C4 - - - - - - - G2+Bb2+D3 - - - - - - -',
        'G2+Bb2+E3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'D3+F3+A3 - - - Bb2+D3+F3 - - - G2+Bb2+D3 - - - A2+C#3+E3 - - -',
        'D3+F3+A3 - - - - - - - D3+F3+A3 - - - . . . .',
        'Bb2+D3+F3 - - - - - - - D3+F3+A3 - - - - - - -',
        'G2+Bb2+D3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'A2+C#3+E3 - - - - - - - A2+C#3+G3 - - - - - - -',
        'D3+F3+A3 - - - - - - - D3+F3+A3 - - - . . . .'
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'sawtooth',
      gain: 0.26,
      filterFreq: 560,
      attack: 0.008,
      decay: 0.1,
      sustain: 0.8,
      release: 0.1,
      steps: bars(
        'D2 - . D2 A1 - . A1 D2 - . D2 F2 - E2 -',
        'A1 - . A1 E2 - . E2 A1 - . A1 C#2 - E2 -',
        'D2 - . D2 F2 - A2 - Bb1 - . Bb1 G1 - Bb1 -',
        'A1 - . A1 E2 - C#2 - A1 - . . A1 - . .',
        'D2 - . D2 A2 - F2 - C2 - . C2 F2 - C2 -',
        'G1 - . G1 D2 - Bb1 - Bb1 - . Bb1 F2 - D2 -',
        'G1 - . G1 E2 - Bb1 - A1 - . A1 E2 - C#2 -',
        'D2 - . D2 A1 - F1 - D1 - - - . . . .',
        'F1 - . F1 C2 - A1 - G1 - . G1 D2 - Bb1 -',
        'E1 - . E1 Bb1 - G1 - A1 - . A1 E2 - C#2 -',
        'D2 - . D2 Bb1 - . Bb1 G1 - . G1 A1 - . A1',
        'D2 - . D2 A1 - F1 - D2 - . . . . . .',
        'Bb1 - . Bb1 F2 - D2 - D2 - . D2 A2 - F2 -',
        'G1 - . G1 D2 - Bb1 - A1 - . A1 E2 - C#2 -',
        'A1 - . A1 C#2 - E2 - G2 - . E2 C#2 - A1 -',
        'D2 - . . A1 - . . D1 - - - . . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.34,
      steps: bars(
        'K+C . . . S . S S K . K . S . . S',
        THRONE_DRUM_MARCH,
        THRONE_DRUM_MARCH,
        'K . . . S . S S T T M M L L S .',
        'K+C . . . S . S S K . K . S . O .',
        THRONE_DRUM_MARCH,
        THRONE_DRUM_MARCH,
        'K . K . S . S S K . S . L L K+C .',
        'K+C . . . S . S S K . K . S . . S',
        THRONE_DRUM_MARCH,
        THRONE_DRUM_MARCH,
        'K . K . S . S S T M L S K+C . . .',
        THRONE_DRUM_MARCH,
        THRONE_DRUM_MARCH,
        'K . S . K . S S T T M M L L S S',
        'K+C . . . S . . . K+C . . . . . . .'
      ),
    },
  ],
});

// ============================================================================
// 7. BOSS — "Fangs of the Abyss" (G Minor, 174 BPM, 12 bars = 192 steps)
// Relentless high-BPM Castlevania boss shredder!
// ============================================================================
const BOSS_DRUM_A = 'K+H K H K S+H K H K K+H K H K S+H K O K';
const BOSS_DRUM_B = 'K+C K H K S+H K H K K+H K H K S+H S T M';

const BOSS_TRACK = buildTrack({
  id: MUSIC_TRACKS.BOSS,
  title: 'Fangs of the Abyss',
  bpm: 174,
  loop: true,
  channels: [
    {
      name: 'shredLead',
      type: 'lead',
      wave: 'pulse12',
      gain: 0.25,
      attack: 0.002,
      decay: 0.06,
      sustain: 0.68,
      release: 0.05,
      echo: 0.1,
      steps: bars(
        'G5 A5 Bb5 G5 D6 C6 Bb5 A5 G5 A5 Bb5 D6 C6 Bb5 A5 F#5',
        'G5 A5 Bb5 G5 F#5 G5 A5 F#5 G5 - - - D5 - . .',
        'Eb5 F5 G5 Eb5 Bb5 A5 G5 F5 Eb5 F5 G5 Bb5 A5 G5 F5 D5',
        'F#5 A5 C6 Eb6 D6 C6 Bb5 A5 D6 - - - F#5 - . .',
        'G5 - Bb5 D6 G6 - F6 Eb6 D6 - C6 Bb5 A5 - G5 F#5',
        'G5 - F5 Eb5 D5 - C5 Bb4 C5 - D5 Eb5 F#5 - A5 C6',
        'Bb5 A5 G5 F5 Eb5 D5 C5 Bb4 A4 C5 Eb5 G5 F#5 A5 C6 Eb6',
        'D6 - - - C6 Bb5 A5 F#5 G5 - - - . . . .',
        // Tritone chaos solo
        'G5 C#6 D6 G5 F#5 C6 B5 F#5 F5 Bb5 A5 F5 E5 A5 G#5 E5',
        'Eb5 G5 Bb5 Eb6 D6 Bb5 G5 Eb5 D5 F#5 A5 D6 C6 A5 F#5 D5',
        'G5 Bb5 D6 G6 F6 D6 Bb5 G5 C6 Eb6 G6 F6 Eb6 D6 C6 Bb5',
        'A5 C6 Eb6 F#6 G6 - D6 - G5 - - - . . . .'
      ),
    },
    {
      name: 'harmony',
      type: 'arp',
      wave: 'sawtooth',
      gain: 0.15,
      filterFreq: 1900,
      attack: 0.002,
      decay: 0.08,
      sustain: 0.15,
      release: 0.04,
      steps: bars(
        arpBar(['G4', 'Bb4', 'D5', 'G5']),
        arpBar(['G4', 'Bb4', 'D5', 'F#5']),
        arpBar(['Eb4', 'G4', 'Bb4', 'Eb5']),
        arpBar(['D4', 'F#4', 'A4', 'C5']),
        arpBar(['G4', 'Bb4', 'D5', 'G5']),
        arpBar(['Eb4', 'G4', 'C5', 'F#5']),
        arpBar(['C4', 'Eb4', 'G4', 'C5']),
        arpBar(['D4', 'F#4', 'A4', 'D5']),
        arpBar(['G4', 'C#5', 'D5', 'F#5']),
        arpBar(['Eb4', 'G4', 'Bb4', 'D5']),
        arpBar(['G4', 'Bb4', 'D5', 'C5']),
        arpBar(['D4', 'F#4', 'A4', 'D5'])
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'sawtooth',
      gain: 0.28,
      filterFreq: 840,
      attack: 0.002,
      decay: 0.06,
      sustain: 0.55,
      release: 0.04,
      steps: bars(
        gallopBass('G1', 'G2'),
        'G1 . G1 G1 F#1 . F#1 F#1 G1 . G1 G1 D2 . D2 D2',
        gallopBass('Eb2', 'Eb3'),
        gallopBass('D2', 'D3'),
        gallopBass('G1', 'G2'),
        'Eb2 . Eb2 Eb2 C2 . C2 C2 D2 . D2 D2 F#2 . D2 D2',
        gallopBass('C2', 'C3'),
        'D2 . D2 D2 F#2 . A2 D2 G1 . G1 G1 D2 . G2 D2',
        'G1 G2 C#2 G2 F#1 F#2 C2 F#2 F1 F2 Bb1 F2 E1 E2 A1 E2',
        'Eb1 Eb2 Eb1 Eb2 G1 Bb1 Eb2 G1 D1 D2 D1 D2 F#1 A1 D2 F#1',
        'G1 G2 G1 G2 Bb1 D2 G2 D2 C2 C3 C2 C3 Eb2 G2 C3 G2',
        'D2 D3 F#2 A2 G1 . D2 . G1 - . . . . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.38,
      steps: bars(
        'K+C K H K S+H K H K K+H K H K S+H K O K',
        BOSS_DRUM_A,
        BOSS_DRUM_A,
        BOSS_DRUM_B,
        BOSS_DRUM_A,
        BOSS_DRUM_A,
        BOSS_DRUM_A,
        'K+H K S K T T M M L L S S K+C S K+C .',
        'K+C K H K S+H K H K K+H K H K S+H K O K',
        BOSS_DRUM_A,
        BOSS_DRUM_A,
        'K+C K S K T T M M L L S S K+C . S .'
      ),
    },
  ],
});

// ============================================================================
// 8. FINAL BOSS — "Lord of the Blood Moon" (D Minor, 180 BPM, 16 bars = 256 steps)
// Epic 2-part final showdown! 2-bar ominous organ intro, then loops bars 3-16.
// ============================================================================
const FBOSS_DRUM_A = 'K+H K H K S+H K H K K+H K H K S+H K O K';
const FBOSS_DRUM_C = 'K+C K H K S+H K H K K+H K H K S+H K O K';

const FINAL_BOSS_TRACK = buildTrack({
  id: MUSIC_TRACKS.FINAL_BOSS,
  title: 'Lord of the Blood Moon',
  bpm: 180,
  loop: true,
  loopStart: 32, // Loops cleanly after the 2-bar dramatic organ intro
  channels: [
    {
      name: 'lead',
      type: 'lead',
      wave: 'pulse25',
      gain: 0.27,
      attack: 0.002,
      decay: 0.07,
      sustain: 0.75,
      release: 0.06,
      echo: 0.16,
      vibrato: { rate: 6.2, depth: 6 },
      steps: bars(
        // Intro (2 bars — ominous towering Dracula cadence)
        'D5 - - - - - - - G#5 - - - - - - -',
        'A5 - - - G5 F5 E5 D5 C#5 - - - A4 - . .',
        // PART 1: Relentless Gothic Assault (bars 3-10)
        'D5 F5 A5 D6 C#6 D6 E6 D6 Bb5 A5 G5 F5 E5 G5 Bb5 A5',
        'D5 F5 A5 D6 F6 E6 D6 C#6 A5 - - - E5 - . .',
        'G5 Bb5 D6 G6 F6 E6 D6 C6 Bb5 A5 G5 F5 E5 D5 C#5 E5',
        'A5 G5 F5 E5 D5 C#5 B4 A4 A5 - - - C#6 - . .',
        'D6 - - - C6 Bb5 A5 G5 A5 - - - F5 - D5 -',
        'Bb5 - - - A5 G5 F5 E5 F5 - - - D5 - A4 -',
        'G5 - A5 Bb5 C6 - Bb5 A5 G5 - F5 E5 C#5 - E5 G5',
        'A5 - G5 F5 E5 - D5 C#5 D5 - - - . . . .',
        // PART 2: Soaring Heroic Tragic Climax (bars 11-16)
        'F6 - - - E6 - D6 - C6 - - - Bb5 - A5 -',
        'G5 - - - A5 - Bb5 - C6 - - - A5 - F5 -',
        'Bb5 - - - C6 - D6 - E6 - - - D6 - C#6 -',
        'D6 - - - F6 - E6 - C#6 - - - A5 - G5 -',
        'F6 E6 D6 C#6 D6 A5 F5 D5 G6 F6 E6 D6 E6 C#6 A5 E5',
        'A5 C#6 E6 G6 A6 - G6 F6 E6 - C#6 - A5 - . .'
      ),
    },
    {
      name: 'organ',
      type: 'organ',
      wave: 'organ',
      gain: 0.22,
      attack: 0.015,
      decay: 0.1,
      sustain: 0.82,
      release: 0.15,
      echo: 0.22,
      steps: bars(
        // Intro thunderous organ chords
        'D3+F3+A3+D4 - - - - - - - G#3+B3+D4+F4 - - - - - - -',
        'A3+C#4+E4+A4 - - - - - - - A2+C#3+E3+G3 - - - . . . .',
        // Part 1
        'D3+F3+A3 - - - - - - - Bb2+D3+F3 - - - - - - -',
        'D3+F3+A3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'G2+Bb2+D3 - - - - - - - G2+Bb2+E3 - - - - - - -',
        'A2+C#3+E3 - - - - - - - A2+C#3+G3 - - - - - - -',
        'D3+F3+A3 - - - - - - - C3+F3+A3 - - - - - - -',
        'Bb2+D3+F3 - - - - - - - D3+F3+A3 - - - - - - -',
        'G2+Bb2+D3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'A2+C#3+G3 - - - - - - - D3+F3+A3 - - - . . . .',
        // Part 2
        'Bb2+D3+F3 - - - - - - - C3+E3+G3 - - - - - - -',
        'G2+Bb2+D3 - - - - - - - F2+A2+C3 - - - - - - -',
        'Bb2+D3+F3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'D3+F3+A3 - - - - - - - A2+C#3+G3 - - - - - - -',
        'D3+F3+A3 - - - - - - - G2+Bb2+E3 - - - - - - -',
        'A2+C#3+E3 - - - - - - - A2+C#3+G3 - - - . . . .'
      ),
    },
    {
      name: 'shredArp',
      type: 'arp',
      wave: 'harpsichord',
      gain: 0.16,
      attack: 0.002,
      decay: 0.07,
      sustain: 0.05,
      release: 0.04,
      steps: bars(
        rep('.', 16),
        rep('.', 16),
        arpBar(['D4', 'F4', 'A4', 'D5']),
        arpBar(['D4', 'F4', 'A4', 'C#5']),
        arpBar(['G4', 'Bb4', 'D5', 'G5']),
        arpBar(['A4', 'C#5', 'E5', 'G5']),
        arpBar(['D4', 'F4', 'A4', 'D5']),
        arpBar(['Bb3', 'D4', 'F4', 'Bb4']),
        arpBar(['G3', 'Bb3', 'D4', 'E4']),
        arpBar(['A3', 'C#4', 'E4', 'A4']),
        arpBar(['Bb4', 'D5', 'F5', 'Bb5']),
        arpBar(['G4', 'Bb4', 'C5', 'F5']),
        arpBar(['Bb4', 'D5', 'E5', 'A5']),
        arpBar(['D5', 'F5', 'A5', 'C#5']),
        arpBar(['D4', 'F4', 'A4', 'G4']),
        arpBar(['A4', 'C#5', 'E5', 'G5'])
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'sawtooth',
      gain: 0.29,
      filterFreq: 860,
      attack: 0.002,
      decay: 0.06,
      sustain: 0.58,
      release: 0.04,
      steps: bars(
        'D1 - - - - - - - G#1 - - - - - - -',
        'A1 - - - - - - - A1 . A1 . A1 . A1 .',
        gallopBass('D2', 'D3'),
        'D2 . D2 D2 F2 . D2 D2 A1 . A1 A1 E2 . C#2 A1',
        gallopBass('G1', 'G2'),
        gallopBass('A1', 'A2'),
        'D2 . D2 D2 A2 . F2 D2 C2 . C2 C2 F2 . C2 A1',
        'Bb1 . Bb1 Bb1 F2 . D2 Bb1 D2 . D2 D2 A2 . F2 D2',
        'G1 . G1 G1 D2 . Bb1 G1 A1 . A1 A1 E2 . C#2 A1',
        'A1 A2 G2 F2 E2 D2 C#2 A1 D2 . D2 D2 A1 . D2 .',
        'Bb1 . Bb1 Bb1 F2 . D2 Bb1 C2 . C2 C2 G2 . E2 C2',
        'G1 . G1 G1 D2 . Bb1 G1 F1 . F1 F1 C2 . A1 F1',
        'Bb1 . Bb1 Bb1 F2 . D2 Bb1 A1 . A1 A1 E2 . C#2 A1',
        'D2 . D2 D2 A2 . F2 D2 A1 . A1 A1 E2 . G2 E2',
        'D2 D3 D2 D3 F2 A2 D3 A2 G1 G2 G1 G2 Bb1 E2 G2 E2',
        'A1 A2 A1 A2 C#2 E2 G2 E2 A1 . A1 . A1 . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.38,
      steps: bars(
        'K+C . . . . . . . K+C . . . . . . .',
        'K+C . . . . . . . S . S . T M L S',
        FBOSS_DRUM_C,
        FBOSS_DRUM_A,
        FBOSS_DRUM_A,
        'K+H K H K S+H K H K T T M M L L S S',
        FBOSS_DRUM_C,
        FBOSS_DRUM_A,
        FBOSS_DRUM_A,
        'K+H K S K T T M M L L S S K+C . S .',
        FBOSS_DRUM_C,
        FBOSS_DRUM_A,
        FBOSS_DRUM_C,
        FBOSS_DRUM_A,
        FBOSS_DRUM_C,
        'K+C K S K T T M M L L S S K+C S K+C .'
      ),
    },
  ],
});

// ============================================================================
// 9. STAGE CLEAR — "Orb of Triumph" (D Major, 148 BPM, 3 bars = 48 steps, one-shot)
// ============================================================================
const STAGE_CLEAR_TRACK = buildTrack({
  id: MUSIC_TRACKS.STAGE_CLEAR,
  title: 'Orb of Triumph',
  bpm: 148,
  loop: false,
  channels: [
    {
      name: 'lead',
      type: 'lead',
      wave: 'pulse25',
      gain: 0.28,
      attack: 0.004,
      decay: 0.1,
      sustain: 0.78,
      release: 0.22,
      echo: 0.26,
      vibrato: { rate: 5.5, depth: 4 },
      steps: bars(
        'D5 F#5 A5 D6 - C#6 B5 A5 B5 - G5 B5 D6 - C#6 B5',
        'A5 - F#5 A5 D6 - E6 F#6 G6 - F#6 E6 F#6 - E6 C#6',
        'D6 - - - - - - - - - - - . . . .'
      ),
    },
    {
      name: 'bell',
      type: 'arp',
      wave: 'bell',
      gain: 0.20,
      attack: 0.003,
      decay: 0.22,
      sustain: 0.2,
      release: 0.35,
      echo: 0.32,
      steps: bars(
        'D4+F#4+A4 - - - . . . . G4+B4+D5 - - - . . . .',
        'D4+F#4+A4 - - - . . . . A4+C#5+E5 - - - . . . .',
        'D5 F#5 A5 D6 F#6 - - - - - - - . . . .'
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'triangle',
      gain: 0.34,
      attack: 0.005,
      decay: 0.08,
      sustain: 0.85,
      release: 0.2,
      steps: bars(
        'D2 - . D2 A2 - F#2 - G2 - . G2 D3 - B2 -',
        'F#2 - . F#2 D2 - . D2 G2 - E2 - A2 - A1 -',
        'D2 - - - - - - - - - - - . . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.32,
      steps: bars(
        'K+C . H . S . H K K . H . S . H .',
        'K . H . S . H K T T M M L L S S',
        'K+C . . . . . . . . . . . . . . .'
      ),
    },
  ],
});

// ============================================================================
// 10. VICTORY — "Dawn Over Castle Nocturne" (D Major, 118 BPM, 12 bars = 192 steps)
// Uplifting heroic epilogue melody
// ============================================================================
const VICTORY_TRACK = buildTrack({
  id: MUSIC_TRACKS.VICTORY,
  title: 'Dawn Over Castle Nocturne',
  bpm: 118,
  loop: true,
  channels: [
    {
      name: 'lead',
      type: 'lead',
      wave: 'pulse50',
      gain: 0.25,
      attack: 0.01,
      decay: 0.12,
      sustain: 0.78,
      release: 0.16,
      echo: 0.25,
      vibrato: { rate: 5.2, depth: 5 },
      steps: bars(
        'F#5 - - - G5 - A5 - D6 - - - C#6 - B5 -',
        'A5 - - - F#5 - D5 - E5 - - - - - . .',
        'B5 - - - C#6 - D6 - A5 - - - F#5 - D5 -',
        'G5 - - - F#5 - E5 - E5 - - - - - . .',
        'F#5 - - - G5 - A5 - D6 - - - E6 - F#6 -',
        'E6 - - - D6 - C#6 - B5 - - - A5 - G5 -',
        'F#5 - - - A5 - D6 - C#6 - - - E6 - C#6 -',
        'D6 - - - - - . . . . . . . . . .',
        'G5 - - - B5 - D6 - F#5 - - - A5 - D6 -',
        'E5 - - - G5 - B5 - A5 - - - G5 - F#5 -',
        'G5 - A5 B5 A5 - G5 F#5 E5 - F#5 G5 A5 - C#6 -',
        'D6 - - - - - . . . . . . . . . .'
      ),
    },
    {
      name: 'harpsichord',
      type: 'arp',
      wave: 'bell',
      gain: 0.16,
      attack: 0.004,
      decay: 0.18,
      sustain: 0.12,
      release: 0.14,
      echo: 0.28,
      steps: bars(
        arpBar(['D4', 'F#4', 'A4', 'D5']),
        arpBar(['A3', 'C#4', 'E4', 'A4']),
        arpBar(['B3', 'D4', 'F#4', 'B4']),
        arpBar(['E4', 'G4', 'B4', 'A4']),
        arpBar(['D4', 'F#4', 'A4', 'D5']),
        arpBar(['A3', 'C#4', 'E4', 'G4']),
        arpBar(['G3', 'B3', 'D4', 'A4']),
        arpBar(['D4', 'F#4', 'A4', 'D5']),
        arpBar(['G4', 'B4', 'D5', 'F#5']),
        arpBar(['E4', 'G4', 'B4', 'E5']),
        arpBar(['G4', 'B4', 'A4', 'C#5']),
        arpBar(['D4', 'F#4', 'A4', 'D5'])
      ),
    },
    {
      name: 'organ',
      type: 'organ',
      wave: 'organ',
      gain: 0.18,
      attack: 0.03,
      decay: 0.15,
      sustain: 0.78,
      release: 0.2,
      echo: 0.2,
      steps: bars(
        'D3+F#3+A3 - - - - - - - D3+F#3+A3 - - - - - - -',
        'A2+C#3+E3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'B2+D3+F#3 - - - - - - - F#2+A2+C#3 - - - - - - -',
        'G2+B2+D3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'D3+F#3+A3 - - - - - - - D3+F#3+A3 - - - - - - -',
        'A2+C#3+E3 - - - - - - - B2+D3+G3 - - - - - - -',
        'D3+F#3+A3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'D3+F#3+A3 - - - - - - - D3+F#3+A3 - - - . . . .',
        'G2+B2+D3 - - - - - - - D3+F#3+A3 - - - - - - -',
        'E3+G3+B3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'G2+B2+D3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'D3+F#3+A3 - - - - - - - D3+F#3+A3 - - - . . . .'
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'triangle',
      gain: 0.34,
      attack: 0.008,
      decay: 0.1,
      sustain: 0.85,
      release: 0.12,
      steps: bars(
        'D2 - - - . . A2 - D2 - - - . . F#2 -',
        'A1 - - - . . E2 - A1 - - - . . C#2 -',
        'B1 - - - . . F#2 - F#1 - - - . . C#2 -',
        'G1 - - - . . D2 - A1 - - - . . E2 -',
        'D2 - - - . . A2 - D2 - - - F#2 - A2 -',
        'A1 - - - . . E2 - G1 - - - B1 - D2 -',
        'D2 - - - . . F#2 - A1 - - - E2 - C#2 -',
        'D2 - - - . . A2 - D2 - - - . . . .',
        'G1 - - - . . D2 - F#1 - - - . . D2 -',
        'E1 - - - . . B1 - A1 - - - . . E2 -',
        'G1 - - - . . D2 - A1 - - - C#2 - E2 -',
        'D2 - - - . . A1 - D2 - - - . . . .'
      ),
    },
    {
      name: 'drums',
      type: 'drums',
      gain: 0.25,
      steps: bars(
        'K+C . H . S . H . K . H K S . H .',
        'K . H . S . H . K . H . S . O .',
        'K . H . S . H . K . H K S . H .',
        'K . H . S . H . T . M . L . S .',
        'K+C . H . S . H . K . H K S . H .',
        'K . H . S . H . K . H . S . O .',
        'K . H . S . H . K . H K S . H .',
        'K+C . H . S . H . . . . . . . . .',
        'K+C . H . S . H . K . H K S . H .',
        'K . H . S . H . K . H . S . O .',
        'K . H . S . H . T . M . L . S .',
        'K+C . . . . . . . . . . . . . . .'
      ),
    },
  ],
});

// ============================================================================
// 11. GAME OVER — "Requiem for the Fallen" (D Minor, 88 BPM, 4 bars = 64 steps, one-shot)
// Somber descending gothic cadence
// ============================================================================
const GAME_OVER_TRACK = buildTrack({
  id: MUSIC_TRACKS.GAME_OVER,
  title: 'Requiem for the Fallen',
  bpm: 88,
  loop: false,
  channels: [
    {
      name: 'bellLead',
      type: 'lead',
      wave: 'bell',
      gain: 0.25,
      attack: 0.01,
      decay: 0.35,
      sustain: 0.45,
      release: 0.5,
      echo: 0.4,
      steps: bars(
        'A5 - - - F5 - - - E5 - - - D5 - - -',
        'G5 - - - F5 - - - E5 - - - C#5 - - -',
        'D5 - - - Bb4 - - - A4 - - - G4 - - -',
        'A4 - - - C#5 - - - D5 - - - - - . .'
      ),
    },
    {
      name: 'organ',
      type: 'organ',
      wave: 'organ',
      gain: 0.24,
      attack: 0.04,
      decay: 0.2,
      sustain: 0.85,
      release: 0.55,
      echo: 0.35,
      steps: bars(
        'D3+F3+A3 - - - - - - - C3+E3+A3 - - - - - - -',
        'Bb2+D3+G3 - - - - - - - A2+C#3+E3 - - - - - - -',
        'Bb2+D3+F3 - - - - - - - G2+Bb2+D3 - - - - - - -',
        'A2+C#3+E3 - - - - - - - D3+F3+A3 - - - - - . .'
      ),
    },
    {
      name: 'bass',
      type: 'bass',
      wave: 'triangle',
      gain: 0.34,
      attack: 0.02,
      decay: 0.15,
      sustain: 0.85,
      release: 0.45,
      steps: bars(
        'D2 - - - - - - - C2 - - - - - - -',
        'Bb1 - - - - - - - A1 - - - - - - -',
        'Bb1 - - - - - - - G1 - - - - - - -',
        'A1 - - - - - - - D1 - - - - - . .'
      ),
    },
  ],
});

// ============================================================================
// Exported Registry
// ============================================================================
export const MUSIC_TRACKS_DATA = Object.freeze({
  [MUSIC_TRACKS.TITLE]: TITLE_TRACK,
  [MUSIC_TRACKS.COURTYARD]: COURTYARD_TRACK,
  [MUSIC_TRACKS.CATHEDRAL]: CATHEDRAL_TRACK,
  [MUSIC_TRACKS.CATACOMBS]: CATACOMBS_TRACK,
  [MUSIC_TRACKS.CLOCKTOWER]: CLOCKTOWER_TRACK,
  [MUSIC_TRACKS.THRONE]: THRONE_TRACK,
  [MUSIC_TRACKS.BOSS]: BOSS_TRACK,
  [MUSIC_TRACKS.FINAL_BOSS]: FINAL_BOSS_TRACK,
  [MUSIC_TRACKS.STAGE_CLEAR]: STAGE_CLEAR_TRACK,
  [MUSIC_TRACKS.VICTORY]: VICTORY_TRACK,
  [MUSIC_TRACKS.GAME_OVER]: GAME_OVER_TRACK,
});

export function getMusicTrack(trackName) {
  return MUSIC_TRACKS_DATA[trackName] || null;
}
