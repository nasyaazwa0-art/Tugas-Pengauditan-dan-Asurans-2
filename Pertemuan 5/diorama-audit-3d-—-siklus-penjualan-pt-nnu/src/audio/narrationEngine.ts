// Hybrid Natural Indonesian Narration Engine:
// Primary: Server-side Gemini 3.8 Flash Lite TTS (/api/tts) with WAV prefetch cache & exact onended sync
// Fallback: Web Speech API with Chrome keep-alive heartbeat if backend TTS is unavailable

export interface SpeakCallbacks {
  onDurationKnown?: (effectiveDurationMs: number) => void;
  onComplete: () => void;
}

class NarrationEngine {
  private enabled = true;
  private muted = false;
  private speaking = false;
  private activeToken = 0;

  // Primary HTMLAudio playback & WAV Blob URL cache
  private audioUrlCache = new Map<string, string>();
  private inflightFetch = new Map<string, Promise<string | null>>();
  private currentAudio: HTMLAudioElement | null = null;
  private activeAbortController: AbortController | null = null;
  private endDelayTimer = 0;
  private pausedInProgress = false;
  private activeOnComplete: (() => void) | null = null;

  // Fallback Web Speech state
  private speechKeepAliveTimer = 0;
  private cachedIndonesianVoice: SpeechSynthesisVoice | null = null;
  private onSpeakingChange?: (speaking: boolean) => void;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.pickBestFallbackVoice();
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        this.pickBestFallbackVoice();
      });
    }
  }

  public setOnSpeakingChange(cb: (speaking: boolean) => void) {
    this.onSpeakingChange = cb;
  }

  private setSpeaking(val: boolean) {
    if (this.speaking !== val) {
      this.speaking = val;
      this.onSpeakingChange?.(val);
    }
  }

  private pickBestFallbackVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;
    const natural = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith('id') &&
        /google|natural|online|gadis|ardi|damayanti/i.test(v.name),
    );
    const anyId = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
    this.cachedIndonesianVoice = natural || anyId || null;
    return this.cachedIndonesianVoice;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.currentAudio) {
      this.currentAudio.muted = muted;
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  public setSpeed(speed: 1 | 1.5) {
    if (this.currentAudio) {
      this.currentAudio.playbackRate = speed;
      this.currentAudio.preservesPitch = true;
    }
  }

  private async fetchAudioUrl(text: string, signal?: AbortSignal): Promise<string | null> {
    const key = text.trim();
    const cached = this.audioUrlCache.get(key);
    if (cached) return cached;

    const existingPromise = this.inflightFetch.get(key);
    if (existingPromise) {
      return existingPromise;
    }

    const job = (async (): Promise<string | null> => {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: key,
            style:
              'Warm, natural, articulate Indonesian female financial presenter explaining clearly at a relaxed conversational pace, never robotic.',
          }),
          signal,
        });
        if (!res.ok) return null;
        const blob = await res.blob();
        if (!blob || blob.size < 100) return null;
        const url = URL.createObjectURL(blob);
        this.audioUrlCache.set(key, url);
        return url;
      } catch {
        return null;
      } finally {
        this.inflightFetch.delete(key);
      }
    })();

    this.inflightFetch.set(key, job);
    return job;
  }

  public prefetch(text: string): void {
    if (!text.trim() || this.audioUrlCache.has(text.trim())) return;
    void this.fetchAudioUrl(text);
  }

  public async speak(text: string, speed: 1 | 1.5, callbacks: SpeakCallbacks): Promise<void> {
    this.stop();
    const token = this.activeToken;
    this.activeOnComplete = callbacks.onComplete;

    if (!this.enabled || this.muted) {
      this.setSpeaking(false);
      // Still allow caller's minimum visual zoom duration to handle advancement
      return;
    }

    const controller = new AbortController();
    this.activeAbortController = controller;
    this.setSpeaking(true);

    const url = await this.fetchAudioUrl(text, controller.signal);
    if (token !== this.activeToken) return;

    if (url) {
      this.playHtmlAudio(url, speed, token, callbacks);
      return;
    }

    // Fallback to Web Speech API only if server TTS is unavailable
    this.speakFallbackWebSpeech(text, speed, token, callbacks);
  }

  private playHtmlAudio(
    url: string,
    speed: 1 | 1.5,
    token: number,
    callbacks: SpeakCallbacks,
  ) {
    const audio = new Audio(url);
    audio.playbackRate = speed;
    audio.preservesPitch = true;
    audio.muted = this.muted;
    this.currentAudio = audio;
    this.pausedInProgress = false;
    this.activeOnComplete = callbacks.onComplete;

    let finished = false;
    const finishAfterBreathingPause = () => {
      if (finished || token !== this.activeToken) return;
      finished = true;
      this.setSpeaking(false);
      // Wait 650ms comfortable breathing gap after narration ends before moving to next stage
      this.endDelayTimer = window.setTimeout(() => {
        if (token === this.activeToken) {
          this.activeOnComplete?.();
        }
      }, 650);
    };

    audio.addEventListener('loadedmetadata', () => {
      if (token !== this.activeToken) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        const effectiveMs = (audio.duration * 1000) / speed + 650;
        callbacks.onDurationKnown?.(effectiveMs);
      }
    });

    audio.addEventListener('ended', finishAfterBreathingPause);
    audio.addEventListener('error', finishAfterBreathingPause);

    audio.play().catch(() => {
      if (token === this.activeToken) {
        finishAfterBreathingPause();
      }
    });
  }

  private speakFallbackWebSpeech(
    text: string,
    speed: 1 | 1.5,
    token: number,
    callbacks: SpeakCallbacks,
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.setSpeaking(false);
      callbacks.onComplete();
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    if (!this.cachedIndonesianVoice) {
      this.pickBestFallbackVoice();
    }
    if (this.cachedIndonesianVoice) {
      utterance.voice = this.cachedIndonesianVoice;
    }
    utterance.rate = speed === 1.5 ? 1.28 : 0.98;
    utterance.pitch = 1.0;
    utterance.volume = 0.95;

    let finished = false;
    const finish = () => {
      if (finished || token !== this.activeToken) return;
      finished = true;
      window.clearInterval(this.speechKeepAliveTimer);
      this.setSpeaking(false);
      this.endDelayTimer = window.setTimeout(() => {
        if (token === this.activeToken) {
          this.activeOnComplete?.();
        }
      }, 650);
    };

    // Chrome speechSynthesis workaround: periodically nudge pause/resume on long utterances
    this.speechKeepAliveTimer = window.setInterval(() => {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    }, 9500);

    utterance.onend = finish;
    utterance.onerror = finish;

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      finish();
    }
  }

  public isPaused(): boolean {
    return this.pausedInProgress && this.currentAudio !== null;
  }

  public pause(): boolean {
    if (this.currentAudio && !this.currentAudio.paused) {
      this.currentAudio.pause();
      this.pausedInProgress = true;
      this.setSpeaking(false);
      return true;
    }
    this.stop();
    return false;
  }

  public resume(speed: 1 | 1.5, onComplete?: () => void): boolean {
    if (this.currentAudio && this.pausedInProgress) {
      this.pausedInProgress = false;
      if (onComplete) {
        this.activeOnComplete = onComplete;
      }
      this.currentAudio.playbackRate = speed;
      this.currentAudio.preservesPitch = true;
      this.currentAudio.muted = this.muted;
      this.setSpeaking(true);
      this.currentAudio.play().catch(() => {
        this.setSpeaking(false);
        this.activeOnComplete?.();
      });
      return true;
    }
    return false;
  }

  public stop(): void {
    this.activeToken += 1;
    this.pausedInProgress = false;
    this.activeOnComplete = null;
    window.clearTimeout(this.endDelayTimer);
    window.clearInterval(this.speechKeepAliveTimer);

    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
      this.currentAudio = null;
    }
    this.setSpeaking(false);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const narrationEngine = new NarrationEngine();
