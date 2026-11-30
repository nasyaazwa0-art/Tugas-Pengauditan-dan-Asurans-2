class AuditAudioSynth {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playTone(freq: number, duration = 0.08, type: OscillatorType = 'sine', gainVal = 0.045) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playSelect() {
    this.playTone(540, 0.06, 'triangle', 0.035);
  }

  public playPlace() {
    this.playTone(320, 0.05, 'sine', 0.05);
    setTimeout(() => this.playTone(640, 0.08, 'triangle', 0.04), 35);
  }

  public playRotate() {
    this.playTone(460, 0.05, 'sine', 0.035);
  }

  public playRemove() {
    this.playTone(280, 0.09, 'sawtooth', 0.03);
  }

  public playPass() {
    this.playTone(523.25, 0.08, 'sine', 0.035);
    setTimeout(() => this.playTone(659.25, 0.1, 'sine', 0.035), 70);
  }

  public playAlert() {
    this.playTone(220, 0.14, 'sawtooth', 0.045);
    setTimeout(() => this.playTone(185, 0.18, 'sawtooth', 0.04), 110);
  }
}

export const audioSynth = new AuditAudioSynth();
