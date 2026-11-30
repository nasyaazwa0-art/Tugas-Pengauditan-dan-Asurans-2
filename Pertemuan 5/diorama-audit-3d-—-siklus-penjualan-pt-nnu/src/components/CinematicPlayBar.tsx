import { useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  RotateCcw,
  CheckCircle2,
  ZoomIn,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CINEMATIC_TOUR_STAGES } from '../data/cinematicTourData';

interface CinematicPlayBarProps {
  stageIndex: number;
  isPlaying: boolean;
  speed: 1 | 1.5;
  stageStartedAtMs: number;
  pausedElapsedMs: number;
  stageDurationOverrideMs: number | null;
  appliedAjps: number[];
  narrationEnabled: boolean;
  isSpeaking: boolean;
  muted: boolean;
  onToggleNarration: () => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onRestart: () => void;
  onPrevStage: () => void;
  onNextStage: () => void;
  onJumpStage: (index: number) => void;
  onToggleSpeed: () => void;
}

export function CinematicPlayBar({
  stageIndex,
  isPlaying,
  speed,
  stageStartedAtMs,
  pausedElapsedMs,
  stageDurationOverrideMs,
  appliedAjps,
  narrationEnabled,
  isSpeaking,
  muted,
  onToggleNarration,
  onTogglePlay,
  onStop,
  onRestart,
  onPrevStage,
  onNextStage,
  onJumpStage,
  onToggleSpeed,
}: CinematicPlayBarProps) {
  const stage = CINEMATIC_TOUR_STAGES[stageIndex] ?? CINEMATIC_TOUR_STAGES[0];
  const total = CINEMATIC_TOUR_STAGES.length;
  const ajpDone =
    stage.applyAjpOnMidpoint !== undefined && appliedAjps.includes(stage.applyAjpOnMidpoint);
  const effectiveDurationMs = Math.max(stage.durationMs, stageDurationOverrideMs ?? 0);

  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // Pure DOM/GPU scaleX animation — ZERO React re-renders during playback!
  useEffect(() => {
    const bar = progressBarRef.current;
    if (!bar) return;

    const updateBar = (stageFrac: number) => {
      const totalFrac = Math.min(1, Math.max(0, (stageIndex + stageFrac) / total));
      bar.style.transform = `scaleX(${totalFrac.toFixed(4)})`;
    };

    if (!isPlaying) {
      updateBar(Math.min(1, pausedElapsedMs / Math.max(1, effectiveDurationMs)));
      return;
    }

    let rafId = 0;
    const step = () => {
      const elapsed = pausedElapsedMs + (performance.now() - stageStartedAtMs) * speed;
      updateBar(Math.min(1, elapsed / Math.max(1, effectiveDurationMs)));
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafId);
  }, [stageIndex, total, isPlaying, speed, stageStartedAtMs, pausedElapsedMs, effectiveDurationMs]);

  const voiceActive = narrationEnabled && !muted;

  return (
    <aside
      aria-label="Pemutar Simulasi Proses Siklus Penjualan"
      className="fixed top-20 left-4 z-20 w-[390px] max-w-[calc(100vw-2rem)] bg-[#ffffff]/96 border border-slate-900/14 rounded-xl shadow-lg overflow-hidden flex flex-col"
    >
      {/* GPU-composited smooth stage progress strip */}
      <div className="h-1.5 w-full bg-slate-100 overflow-hidden">
        <div
          ref={progressBarRef}
          style={{ transformOrigin: 'left center', transform: 'scaleX(0)' }}
          className="h-full w-full bg-teal-700 will-change-transform"
        />
      </div>

      {/* Header */}
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-teal-700 text-white font-mono-num text-[11px] font-bold">
            {stage.stageNum}
          </span>
          <div>
            <div className="text-[11px] font-medium text-teal-700 flex items-center gap-1.5">
              <ZoomIn className="w-3 h-3" />
              <span>{stage.phase}</span>
            </div>
            <div className="font-mono-num text-[10px] text-slate-500">
              {stage.docBadge} · Tahap {stage.stageNum}/{total}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleNarration}
            title={voiceActive ? 'Matikan suara narasi penjelasan' : 'Aktifkan suara narasi penjelasan'}
            className={`flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium cursor-pointer transition-colors ${
              voiceActive
                ? 'bg-teal-50 border-teal-300 text-teal-800 hover:bg-teal-100'
                : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
            }`}
          >
            {voiceActive ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            <span>{voiceActive ? 'Narasi' : 'Bisu'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSpeed}
            className="px-2 py-1 rounded border border-slate-200 text-[11px] font-mono-num font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            title="Ubah kecepatan pemutaran"
          >
            {speed}x
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
        <div className="space-y-1">
          <h3 className="font-display text-sm font-bold text-slate-900 leading-snug">
            {stage.title}
          </h3>
          {voiceActive && isSpeaking && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-teal-700">
              <Volume2 className="w-3 h-3 shrink-0" />
              <span>Suara narasi menjelaskan proses tahap ini...</span>
            </div>
          )}
        </div>

        <p className="text-slate-600">{stage.detail}</p>

        {stage.ajpActionLabel && (
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-[11px] font-medium transition-colors ${
              ajpDone
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <CheckCircle2
              className={`w-3.5 h-3.5 shrink-0 ${ajpDone ? 'text-emerald-700' : 'text-amber-600'}`}
            />
            <span>{stage.ajpActionLabel}</span>
          </div>
        )}

        {/* Stage Jump Buttons */}
        <div className="flex items-center gap-1 pt-1">
          {CINEMATIC_TOUR_STAGES.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onJumpStage(idx)}
              title={`Tahap ${st.stageNum}: ${st.title}`}
              className={`flex-1 h-5 rounded text-[10px] font-mono-num font-semibold transition-colors cursor-pointer ${
                idx === stageIndex
                  ? 'bg-slate-900 text-white'
                  : idx < stageIndex
                    ? 'bg-teal-100 text-teal-900 hover:bg-teal-200'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.stageNum}
            </button>
          ))}
        </div>

        {/* Transport Controls */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrevStage}
              disabled={stageIndex === 0}
              aria-label="Tahap sebelumnya"
              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white hover:bg-teal-800 text-xs font-medium cursor-pointer transition-colors"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Jeda' : 'Lanjut'}</span>
            </button>

            <button
              type="button"
              onClick={onNextStage}
              disabled={stageIndex === total - 1}
              aria-label="Tahap berikutnya"
              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRestart}
              title="Ulangi dari Tahap 1"
              className="flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ulangi</span>
            </button>
            <button
              type="button"
              onClick={onStop}
              title="Hentikan & Kembali ke Eksplorasi"
              className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-[11px] font-medium cursor-pointer"
            >
              <Square className="w-3 h-3" />
              <span>Stop</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

