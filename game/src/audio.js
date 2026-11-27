// Gobble Dash — all sound is synthesised live with WebAudio, no audio files.
// A small plucky bass line keeps the run moving, and one-shot blips mark the
// jump, the pickups, the hits and the two endings. Nothing here loads over
// the network, and M toggles it all off.
import { AUDIO } from './config.js';

const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99 };

// A jaunty autumn loop: root notes walk C - F - G - C while a high pluck
// answers on the off-beats. Two bars, looped by the scheduler.
const BASS_LINE = [NOTE.C4, NOTE.C4, NOTE.F4, NOTE.C4, NOTE.G4, NOTE.G4, NOTE.F4, NOTE.G4];
const PLUCK_LINE = [NOTE.E5, 0, NOTE.G5, 0, NOTE.D5, 0, NOTE.E5, NOTE.C5];

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicOn = false;
  }

  /** Browsers only let audio start after a user gesture; call from one. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = AUDIO.masterGain;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : AUDIO.masterGain;
    return this.muted;
  }

  tone({ frequency, when = 0, duration = 0.12, type = 'sine', volume = 0.25, slideTo = null }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  noise({ when = 0, duration = 0.15, volume = 0.2, lowpass = 1200 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(start);
  }

  jump() { this.tone({ frequency: 320, slideTo: 640, duration: 0.16, type: 'triangle', volume: 0.22 }); }
  doubleJump() { this.tone({ frequency: 480, slideTo: 880, duration: 0.14, type: 'triangle', volume: 0.2 }); }
  dash() { this.noise({ duration: 0.22, volume: 0.16, lowpass: 2400 }); }
  corn() {
    this.tone({ frequency: NOTE.E5, duration: 0.09, type: 'square', volume: 0.12 });
    this.tone({ frequency: NOTE.G5, when: 0.07, duration: 0.12, type: 'square', volume: 0.12 });
  }
  feather() {
    [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C5 * 2].forEach((f, i) => this.tone({ frequency: f, when: i * 0.06, duration: 0.14, type: 'sine', volume: 0.16 }));
  }
  hit() {
    this.noise({ duration: 0.25, volume: 0.3, lowpass: 700 });
    this.tone({ frequency: 140, slideTo: 55, duration: 0.3, type: 'sawtooth', volume: 0.22 });
  }
  hide() { this.tone({ frequency: 520, slideTo: 260, duration: 0.2, type: 'sine', volume: 0.14 }); }
  gobble() {
    // Three quick throat blips, the turkey's war cry.
    [0, 0.09, 0.18].forEach((when, i) => this.tone({ frequency: 300 - i * 40, slideTo: 180, when, duration: 0.09, type: 'square', volume: 0.12 }));
  }
  caught() {
    [NOTE.G4, NOTE.F4, NOTE.E4, NOTE.D4].forEach((f, i) => this.tone({ frequency: f, when: i * 0.22, duration: 0.24, type: 'sawtooth', volume: 0.16 }));
  }
  escaped() {
    [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5, NOTE.E5, NOTE.G5].forEach((f, i) => this.tone({ frequency: f, when: i * 0.11, duration: 0.3, type: 'triangle', volume: 0.18 }));
  }

  startMusic() {
    if (!this.context || this.musicOn) return;
    this.musicOn = true;
    const stepSeconds = 60 / AUDIO.musicBpm / 2;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const bass = BASS_LINE[this.musicStep % BASS_LINE.length];
      const pluck = PLUCK_LINE[this.musicStep % PLUCK_LINE.length];
      this.tone({ frequency: bass, duration: stepSeconds * 0.9, type: 'triangle', volume: 0.16 });
      if (pluck) this.tone({ frequency: pluck, duration: stepSeconds * 0.8, type: 'sine', volume: 0.08 });
      this.musicStep += 1;
    }, stepSeconds * 1000);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
