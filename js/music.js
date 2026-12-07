/**
 * Gentle zero-dependency Web Audio music box synthesizer.
 * Plays a warm celesta/music-box winter melody loop on user toggle.
 */

const MELODY_NOTES = [
  // Gentle music-box phrasing (MIDI note, duration in beats)
  [76, 1], [76, 1], [76, 2],
  [76, 1], [76, 1], [76, 2],
  [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, 0.5],
  [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5],
  [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
  [76, 1], [76, 1], [76, 2],
  [76, 1], [76, 1], [76, 2],
  [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, 0.5],
  [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5],
  [79, 1], [79, 1], [77, 1], [74, 1], [72, 4],
];

const BASS_COMPANION = [
  [48, 4], [55, 4], [48, 4], [53, 4],
  [48, 4], [55, 4], [55, 4], [48, 4],
  [48, 4], [55, 4], [48, 4], [53, 4],
  [48, 4], [55, 4], [48, 4],
];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class WinterMusicBox {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.playing = false;
    this.timerId = null;
    this.noteIndex = 0;
    this.beatMs = 430;
  }

  ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.22;
      this.masterGain.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  playTone(freq, durationSec, volume = 0.32, isBass = false) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = isBass ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(isBass ? 0.04 : 0.14, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.35, durationSec * 1.15));

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    const stopAt = now + Math.max(0.4, durationSec * 1.25);
    osc.stop(stopAt);
    overtone.stop(stopAt);
  }

  scheduleNext() {
    if (!this.playing) return;
    const [midi, beats] = MELODY_NOTES[this.noteIndex % MELODY_NOTES.length];
    const durationMs = beats * this.beatMs;
    this.playTone(midiToFreq(midi), durationMs / 1000, 0.28, false);

    if (this.noteIndex % 4 === 0) {
      const bassIdx = Math.floor(this.noteIndex / 4) % BASS_COMPANION.length;
      const [bassMidi, bassBeats] = BASS_COMPANION[bassIdx];
      this.playTone(midiToFreq(bassMidi), (bassBeats * this.beatMs) / 1000, 0.14, true);
    }

    this.noteIndex += 1;
    this.timerId = window.setTimeout(() => this.scheduleNext(), durationMs);
  }

  async play() {
    if (this.playing) return true;
    if (!this.ensureContext()) return false;
    try {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.playing = true;
      this.scheduleNext();
      return true;
    } catch {
      this.playing = false;
      return false;
    }
  }

  pause() {
    this.playing = false;
    if (this.timerId) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  async toggle() {
    if (this.playing) {
      this.pause();
      return false;
    }
    return this.play();
  }

  isPlaying() {
    return this.playing;
  }
}
