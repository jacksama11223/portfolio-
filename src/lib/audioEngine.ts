import * as Tone from 'tone';

class StudioAudioEngine {
  private ambientSynth: Tone.PolySynth | null = null;
  private fxSynth: Tone.Synth | null = null;
  private filter: Tone.Filter | null = null;
  private ambientLoop: Tone.Loop | null = null;
  private initialized = false;
  private enabled = false;

  private async ensureInitialized() {
    if (this.initialized) return;
    await Tone.start();
    this.filter = new Tone.Filter({
      frequency: 520,
      type: 'lowpass',
      rolloff: -12,
    }).toDestination();

    const reverb = new Tone.Reverb({ decay: 4.2, wet: 0.45 }).connect(
      this.filter
    );

    this.ambientSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: {
        attack: 1.8,
        decay: 1.2,
        sustain: 0.45,
        release: 3.2,
      },
      volume: -24,
    }).connect(reverb);

    this.fxSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: {
        attack: 0.008,
        decay: 0.14,
        sustain: 0.0,
        release: 0.18,
      },
      volume: -22,
    }).toDestination();

    const chords = [
      ['D3', 'A3', 'E4'],
      ['B2', 'F#3', 'D4'],
      ['G2', 'D3', 'A3'],
      ['A2', 'E3', 'B3'],
    ];
    let step = 0;

    this.ambientLoop = new Tone.Loop((time) => {
      if (this.enabled && this.ambientSynth) {
        const chord = chords[step % chords.length];
        this.ambientSynth.triggerAttackRelease(chord, '2n', time);
        step += 1;
      }
    }, '4m');

    Tone.getTransport().bpm.value = 68;
    this.initialized = true;
  }

  async toggle(on: boolean) {
    this.enabled = on;
    try {
      if (on) {
        await this.ensureInitialized();
        this.ambientLoop?.start(0);
        Tone.getTransport().start();
        this.playClick();
      } else {
        this.ambientLoop?.stop();
        Tone.getTransport().pause();
        this.ambientSynth?.releaseAll();
      }
    } catch {
      // Ignore autoplay restrictions before first user gesture
    }
  }

  playHover() {
    if (!this.enabled || !this.fxSynth) return;
    try {
      this.fxSynth.triggerAttackRelease('A5', '32n');
    } catch {
      // ignore timing overlap
    }
  }

  playClick() {
    if (!this.enabled || !this.fxSynth) return;
    try {
      this.fxSynth.triggerAttackRelease('E5', '16n');
    } catch {
      // ignore timing overlap
    }
  }

  playSnap() {
    if (!this.enabled || !this.fxSynth) return;
    try {
      this.fxSynth.triggerAttackRelease('D5', '32n');
    } catch {
      // ignore
    }
  }
  async setEnabled(on: boolean) {
    return this.toggle(on);
  }

  isEnabled() {
    return this.enabled;
  }
}

export const audioEngine = new StudioAudioEngine();
