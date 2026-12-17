import { DEFAULT_THEME, isThemeId } from './themes';
import type { ThemeId } from './types';

/**
 * Feedback sounds shared by every feature. Each theme (themes.ts) brings one success and one
 * error sound, so people working next to each other can tell their own beeps apart. All sounds
 * are synthesised with the Web Audio API — no audio files.
 */

export type SoundKind = 'success' | 'error';

type Voice = {
  wave: OscillatorType;
  /** Start frequency in Hz. */
  from: number;
  /** End frequency in Hz (exponential glide); omitted = steady pitch. */
  to?: number;
  /** Offset from the sound's start, in seconds. */
  at: number;
  /** Length in seconds. */
  dur: number;
  /** Peak gain, default 0.25. */
  gain?: number;
  /** Attack in seconds, default 0.01. */
  attack?: number;
  /** 'decay' fades out over the whole length (plucked/struck); 'hold' sustains, then releases. */
  shape?: 'decay' | 'hold';
  vibrato?: { rate: number; depth: number };
  lowpass?: number;
};

const THEME_VOICES: Record<ThemeId, Record<SoundKind, Voice[]>> = {
  music: {
    // A5 → E6 chime
    success: [
      { wave: 'sine', from: 880, at: 0, dur: 0.09, gain: 0.3 },
      { wave: 'sine', from: 1318.5, at: 0.09, dur: 0.18, gain: 0.3 },
    ],
    // low falling buzz ("eeeergh")
    error: [{ wave: 'sawtooth', from: 220, to: 90, at: 0, dur: 0.45, gain: 0.35, attack: 0.02, shape: 'hold' }],
  },
  bike: {
    // two bell strikes: fundamental + inharmonic partial
    success: [0, 0.12].flatMap((at) => [
      { wave: 'sine' as const, from: 2100, at, dur: 0.28, gain: 0.22, attack: 0.002 },
      { wave: 'sine' as const, from: 5796, at, dur: 0.12, gain: 0.07, attack: 0.002 },
    ]),
    // brake squeal with a fast wobble
    error: [
      {
        wave: 'sawtooth',
        from: 1900,
        to: 1450,
        at: 0,
        dur: 0.55,
        gain: 0.13,
        attack: 0.03,
        shape: 'hold',
        vibrato: { rate: 24, depth: 70 },
        lowpass: 3000,
      },
    ],
  },
  cow: {
    // cowbell: two detuned square tones, struck
    success: [
      { wave: 'square', from: 562, at: 0, dur: 0.35, gain: 0.12, attack: 0.002, lowpass: 2500 },
      { wave: 'square', from: 845, at: 0, dur: 0.35, gain: 0.12, attack: 0.002, lowpass: 2500 },
    ],
    // moo
    error: [
      {
        wave: 'sawtooth',
        from: 150,
        to: 105,
        at: 0,
        dur: 0.8,
        gain: 0.4,
        attack: 0.1,
        shape: 'hold',
        vibrato: { rate: 5, depth: 4 },
        lowpass: 650,
      },
    ],
  },
  alien: {
    // coin pickup: B5 → E6
    success: [
      { wave: 'square', from: 988, at: 0, dur: 0.07, gain: 0.12, attack: 0.003, shape: 'hold' },
      { wave: 'square', from: 1319, at: 0.07, dur: 0.25, gain: 0.12, attack: 0.003 },
    ],
    // three falling steps, last one wobbling
    error: [
      { wave: 'square', from: 392, at: 0, dur: 0.15, gain: 0.12, shape: 'hold' },
      { wave: 'square', from: 370, at: 0.17, dur: 0.15, gain: 0.12, shape: 'hold' },
      {
        wave: 'square',
        from: 349,
        to: 330,
        at: 0.34,
        dur: 0.4,
        gain: 0.12,
        shape: 'hold',
        vibrato: { rate: 9, depth: 8 },
      },
    ],
  },
  clown: {
    // honk-honk: two detuned saws through a lowpass
    success: [0, 0.15].flatMap((at) => [
      { wave: 'sawtooth' as const, from: 330, at, dur: 0.11, gain: 0.16, attack: 0.005, shape: 'hold' as const, lowpass: 1800 },
      { wave: 'sawtooth' as const, from: 415, at, dur: 0.11, gain: 0.16, attack: 0.005, shape: 'hold' as const, lowpass: 1800 },
    ]),
    // sad trombone: wah, wah, wah, waaah
    error: [
      { wave: 'sawtooth', from: 311, at: 0, dur: 0.24, gain: 0.25, attack: 0.03, shape: 'hold', lowpass: 1200 },
      { wave: 'sawtooth', from: 294, at: 0.26, dur: 0.24, gain: 0.25, attack: 0.03, shape: 'hold', lowpass: 1200 },
      { wave: 'sawtooth', from: 277, at: 0.52, dur: 0.24, gain: 0.25, attack: 0.03, shape: 'hold', lowpass: 1200 },
      {
        wave: 'sawtooth',
        from: 262,
        at: 0.78,
        dur: 0.6,
        gain: 0.25,
        attack: 0.03,
        shape: 'hold',
        vibrato: { rate: 6, depth: 6 },
        lowpass: 1200,
      },
    ],
  },
  frog: {
    // ribbit: two raspy bursts dipping in pitch
    success: [0, 0.11].map((at) => ({
      wave: 'square' as const,
      from: 420,
      to: 260,
      at,
      dur: 0.08,
      gain: 0.18,
      attack: 0.004,
      shape: 'hold' as const,
      vibrato: { rate: 60, depth: 60 },
      lowpass: 1400,
    })),
    // long, low croak
    error: [
      {
        wave: 'square',
        from: 130,
        to: 95,
        at: 0,
        dur: 0.7,
        gain: 0.22,
        attack: 0.03,
        shape: 'hold',
        vibrato: { rate: 32, depth: 25 },
        lowpass: 700,
      },
    ],
  },
  rocket: {
    // whoosh up
    success: [
      { wave: 'sine', from: 400, to: 2200, at: 0, dur: 0.22, gain: 0.25, attack: 0.02 },
      { wave: 'triangle', from: 800, to: 4400, at: 0, dur: 0.22, gain: 0.08, attack: 0.02 },
    ],
    // falls out of the sky
    error: [
      { wave: 'sawtooth', from: 1400, to: 70, at: 0, dur: 0.7, gain: 0.2, attack: 0.01, shape: 'hold', lowpass: 2500 },
    ],
  },
  robot: {
    // beep-boop
    success: [
      { wave: 'square', from: 1046, at: 0, dur: 0.08, gain: 0.12, attack: 0.003, shape: 'hold' },
      { wave: 'square', from: 1568, at: 0.1, dur: 0.1, gain: 0.12, attack: 0.003, shape: 'hold' },
    ],
    // bzzzt, short circuit
    error: [
      {
        wave: 'square',
        from: 90,
        at: 0,
        dur: 0.55,
        gain: 0.2,
        attack: 0.005,
        shape: 'hold',
        vibrato: { rate: 45, depth: 40 },
        lowpass: 1800,
      },
    ],
  },
  fanfare: {
    // ta-ta-taa: C5, E5, G5 → C6
    success: [
      { wave: 'sawtooth', from: 523, at: 0, dur: 0.06, gain: 0.15, attack: 0.005, shape: 'hold', lowpass: 2400 },
      { wave: 'sawtooth', from: 659, at: 0.07, dur: 0.06, gain: 0.15, attack: 0.005, shape: 'hold', lowpass: 2400 },
      { wave: 'sawtooth', from: 784, at: 0.14, dur: 0.06, gain: 0.15, attack: 0.005, shape: 'hold', lowpass: 2400 },
      { wave: 'sawtooth', from: 1047, at: 0.21, dur: 0.16, gain: 0.15, attack: 0.005, lowpass: 2400 },
    ],
    // out-of-tune low chord that beats
    error: [
      { wave: 'sawtooth', from: 110, at: 0, dur: 0.65, gain: 0.12, attack: 0.02, shape: 'hold', lowpass: 900 },
      { wave: 'sawtooth', from: 116.5, at: 0, dur: 0.65, gain: 0.12, attack: 0.02, shape: 'hold', lowpass: 900 },
      { wave: 'sawtooth', from: 155.6, at: 0, dur: 0.65, gain: 0.1, attack: 0.02, shape: 'hold', lowpass: 900 },
    ],
  },
  drop: {
    // plip: a water drop
    success: [{ wave: 'sine', from: 700, to: 1700, at: 0, dur: 0.12, gain: 0.35, attack: 0.003 }],
    // blub-blub: two low bubbles sinking
    error: [0, 0.22].map((at) => ({
      wave: 'sine' as const,
      from: 320,
      to: 120,
      at,
      dur: 0.2,
      gain: 0.4,
      attack: 0.01,
      vibrato: { rate: 18, depth: 20 },
    })),
  },
};

function playVoice(audio: BaseAudioContext, start: number, voice: Voice) {
  const begin = start + voice.at;
  const end = begin + voice.dur;
  const peak = voice.gain ?? 0.25;
  const attack = voice.attack ?? 0.01;

  const oscillator = audio.createOscillator();
  oscillator.type = voice.wave;
  oscillator.frequency.setValueAtTime(voice.from, begin);
  if (voice.to) oscillator.frequency.exponentialRampToValueAtTime(voice.to, end);

  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, begin);
  gain.gain.exponentialRampToValueAtTime(peak, begin + attack);
  if (voice.shape === 'hold') gain.gain.setValueAtTime(peak, Math.max(begin + attack, end - 0.05));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  let output: AudioNode = oscillator;
  if (voice.lowpass) {
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = voice.lowpass;
    output = output.connect(filter);
  }
  output.connect(gain).connect(audio.destination);

  if (voice.vibrato) {
    const lfo = audio.createOscillator();
    const depth = audio.createGain();
    lfo.frequency.value = voice.vibrato.rate;
    depth.gain.value = voice.vibrato.depth;
    lfo.connect(depth).connect(oscillator.frequency);
    lfo.start(begin);
    lfo.stop(end);
  }

  oscillator.start(begin);
  oscillator.stop(end + 0.02);
}

export function playThemeSound(audio: BaseAudioContext, theme: ThemeId, kind: SoundKind) {
  const voices = THEME_VOICES[isThemeId(theme) ? theme : DEFAULT_THEME][kind];
  const start = audio.currentTime + 0.01;
  for (const voice of voices) playVoice(audio, start, voice);
}

/** Owns one AudioContext. Call `unlock()` from a user gesture so later sounds can play. */
export class SoundPlayer {
  theme: ThemeId = DEFAULT_THEME;
  private audio: AudioContext | null = null;

  private getAudio() {
    try {
      this.audio ??= new AudioContext();
    } catch {
      return null;
    }
    return this.audio;
  }

  unlock() {
    void this.getAudio()?.resume();
  }

  play(kind: SoundKind, theme: ThemeId = this.theme) {
    const audio = this.getAudio();
    if (!audio) return;
    void audio.resume();
    playThemeSound(audio, theme, kind);
  }
}
