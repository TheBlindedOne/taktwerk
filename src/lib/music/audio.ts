import type { ChartNote } from "@/lib/music/model";
import { pitchOf, type GuitarLane } from "@/lib/music/model";

export type Mix = {
  master: number;
  instrument: number;
  metronome: number;
  cues: number;
};

function curve(value: number): number {
  return Math.max(0, Math.min(1, value)) ** 2;
}

export class Mixer {
  readonly ctx: AudioContext;
  private readonly master: GainNode;
  private readonly kit: GainNode;
  private readonly metro: GainNode;
  private readonly cueBus: GainNode;
  private readonly noise: AudioBuffer;

  constructor() {
    this.ctx = new AudioContext({ latencyHint: "interactive" });
    this.master = this.ctx.createGain();
    this.kit = this.ctx.createGain();
    this.metro = this.ctx.createGain();
    this.cueBus = this.ctx.createGain();
    this.kit.connect(this.master);
    this.metro.connect(this.master);
    this.cueBus.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
  }

  resume() {
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  close() {
    void this.ctx.close();
  }

  setMix(mix: Mix) {
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(curve(mix.master), now, 0.02);
    this.kit.gain.setTargetAtTime(curve(mix.instrument), now, 0.02);
    this.metro.gain.setTargetAtTime(curve(mix.metronome) * 0.7, now, 0.02);
    this.cueBus.gain.setTargetAtTime(curve(mix.cues) * 0.55, now, 0.02);
  }

  hit(note: ChartNote, velocity = 0.85, when = this.ctx.currentTime) {
    this.voice(note, velocity, when, this.kit);
  }

  cue(note: ChartNote, when: number) {
    this.voice(note, 0.55, when, this.cueBus);
  }

  click(when: number, accent: boolean) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.value = accent ? 1900 : 1250;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.22 : 0.1, when + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    osc.connect(gain);
    gain.connect(this.metro);
    osc.start(when);
    osc.stop(when + 0.06);
  }

  private voice(note: ChartNote, velocity: number, when: number, bus: GainNode) {
    const level = Math.max(0.15, Math.min(1, velocity));
    if (note.fret !== undefined) {
      this.pluck(pitchOf(note.lane as GuitarLane, note.fret), level, when, bus);
      return;
    }
    if (note.lane === "kick") this.kick(level, when, bus);
    else if (note.lane === "snare") this.snare(level, when, bus);
    else if (note.lane === "hat") this.hat(level, !!note.open, when, bus);
    else if (note.lane === "tom1") this.tom(level, 196, when, bus);
    else if (note.lane === "tom2") this.tom(level, 150, when, bus);
    else if (note.lane === "floor") this.tom(level, 110, when, bus);
    else if (note.lane === "crash") this.cymbal(level, 0.85, when, bus);
    else if (note.lane === "ride") this.cymbal(level, 0.45, when, bus);
  }

  private env(bus: GainNode, when: number, attack: number, peak: number, release: number) {
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + release);
    gain.connect(bus);
    return gain;
  }

  private kick(level: number, when: number, bus: GainNode) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(168, when);
    osc.frequency.exponentialRampToValueAtTime(46, when + 0.09);
    const gain = this.env(bus, when, 0.004, 0.9 * level, 0.28);
    osc.connect(gain);
    osc.start(when);
    osc.stop(when + 0.3);
  }

  private snare(level: number, when: number, bus: GainNode) {
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(196, when);
    osc.frequency.exponentialRampToValueAtTime(140, when + 0.08);
    const tone = this.env(bus, when, 0.003, 0.35 * level, 0.16);
    osc.connect(tone);
    osc.start(when);
    osc.stop(when + 0.18);
    this.noiseBurst(bus, when, 1800, 0.45 * level, 0.16);
  }

  private hat(level: number, open: boolean, when: number, bus: GainNode) {
    this.noiseBurst(bus, when, 7000, (open ? 0.28 : 0.22) * level, open ? 0.28 : 0.045);
  }

  private tom(level: number, freq: number, when: number, bus: GainNode) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, when);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, when + 0.12);
    const gain = this.env(bus, when, 0.004, 0.55 * level, 0.28);
    osc.connect(gain);
    osc.start(when);
    osc.stop(when + 0.3);
  }

  private cymbal(level: number, decay: number, when: number, bus: GainNode) {
    this.noiseBurst(bus, when, 5200, 0.32 * level, decay);
    const osc = this.ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = 480;
    const gain = this.env(bus, when, 0.005, 0.05 * level, decay);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2400;
    osc.connect(filter);
    filter.connect(gain);
    osc.start(when);
    osc.stop(when + decay);
  }

  private noiseBurst(bus: GainNode, when: number, freq: number, peak: number, decay: number) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = freq;
    const gain = this.env(bus, when, 0.002, peak, decay);
    src.connect(filter);
    filter.connect(gain);
    src.start(when);
    src.stop(when + decay + 0.02);
  }

  private pluck(midi: number, level: number, when: number, bus: GainNode) {
    const freq = 440 * 2 ** ((midi - 69) / 12);
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    const shaper = this.ctx.createWaveShaper();
    const curveData = new Float32Array(64);
    for (let index = 0; index < curveData.length; index += 1) {
      const x = (index / 63) * 2 - 1;
      curveData[index] = Math.tanh(x * 2.2);
    }
    shaper.curve = curveData;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900 + level * 1600, when);
    filter.frequency.exponentialRampToValueAtTime(420, when + 0.12);
    const gain = this.env(bus, when, 0.004, 0.28 * level, 0.22);
    osc.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    osc.start(when);
    osc.stop(when + 0.24);
  }
}
