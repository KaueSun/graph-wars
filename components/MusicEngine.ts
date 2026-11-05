import { scoreStep, type TrackId } from "@/lib/music";
const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Short look-ahead scheduling keeps rhythm independent of React rendering. */
export class MusicEngine {
  private bus: GainNode;
  private filter: BiquadFilterNode;
  private voices = new Set<OscillatorNode>();
  private timer: ReturnType<typeof setInterval> | undefined;
  private next = 0;
  private step = 0;
  private track: TrackId = "nexus";
  constructor(private audio: AudioContext) {
    this.bus = audio.createGain();
    this.bus.gain.value = 0;
    this.filter = audio.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = 3200;
    this.filter.connect(this.bus);
    this.bus.connect(audio.destination);
  }
  volume(value: number) {
    const at = this.audio.currentTime;
    this.bus.gain.cancelScheduledValues(at);
    this.bus.gain.setTargetAtTime(value * 0.32, at, 0.15);
  }
  start(track: TrackId, volume: number) {
    if (this.timer && this.track === track) {
      this.volume(volume);
      return;
    }
    this.stop();
    this.track = track;
    this.next = this.audio.currentTime + 0.06;
    this.step = 0;
    this.volume(volume);
    this.schedule();
    this.timer = setInterval(() => this.schedule(), 40);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = undefined;
    const at = this.audio.currentTime;
    this.bus.gain.cancelScheduledValues(at);
    this.bus.gain.setTargetAtTime(0, at, 0.025);
    for (const oscillator of this.voices) {
      try {
        oscillator.stop(at + 0.09);
      } catch {
        /* Already ended. */
      }
    }
  }
  private tone(
    midi: number,
    at: number,
    duration: number,
    volume: number,
    pad = false,
  ) {
    const gain = this.audio.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + (pad ? 0.3 : 0.012));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    gain.connect(this.filter);
    const partials = pad
      ? [1]
      : this.track === "colors"
        ? [1, 4, 10]
        : [1, 2, 3];
    let remaining = partials.length;
    partials.forEach((partial, index) => {
      const oscillator = this.audio.createOscillator(),
        partialGain = this.audio.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency(midi) * partial;
      partialGain.gain.value = index === 0 ? 0.7 : 0.13 / partial;
      oscillator.connect(partialGain);
      partialGain.connect(gain);
      this.voices.add(oscillator);
      oscillator.onended = () => {
        this.voices.delete(oscillator);
        oscillator.disconnect();
        partialGain.disconnect();
        if (--remaining === 0) gain.disconnect();
      };
      oscillator.start(at);
      oscillator.stop(at + duration + 0.02);
    });
  }
  private schedule() {
    if (this.next < this.audio.currentTime)
      this.next = this.audio.currentTime + 0.04;
    while (this.next < this.audio.currentTime + 0.16) {
      const { track, midi, chord, velocity } = scoreStep(this.track, this.step),
        beat = 60 / track.bpm;
      if (this.step % 2 === 0 || this.track === "orbit")
        this.tone(midi, this.next, beat * 1.6, 0.18 * velocity);
      if (this.step % 8 === 0)
        this.tone(
          track.root - 12 + chord[0],
          this.next,
          beat * 3.4,
          0.21,
          true,
        );
      if (this.step % 16 === 0)
        chord.forEach((note, i) =>
          this.tone(
            track.root + note,
            this.next + i * 0.045,
            beat * 6,
            0.07,
            true,
          ),
        );
      this.step++;
      this.next += beat / 2;
    }
  }
  dispose() {
    this.stop();
    this.filter.disconnect();
    this.bus.disconnect();
  }
}
