import {
  ChevronLeft,
  ChevronRight,
  Compass,
  CheckCircle2,
  X,
  BookOpen,
  Sparkles,
  Play,
} from 'lucide-react';
import { WALKTHROUGH_STEPS } from '../data/walkthroughData';

interface AuditWalkthroughOverlayProps {
  currentStepIndex: number;
  appliedAjps: number[];
  onStepChange: (index: number) => void;
  onToggleAjp: (ajpNumber: number) => void;
  onApplyAllAjps: () => void;
  onStartPlayTour: () => void;
  onClose: () => void;
}

export function AuditWalkthroughOverlay({
  currentStepIndex,
  appliedAjps,
  onStepChange,
  onToggleAjp,
  onApplyAllAjps,
  onStartPlayTour,
  onClose,
}: AuditWalkthroughOverlayProps) {
  const step = WALKTHROUGH_STEPS[currentStepIndex] ?? WALKTHROUGH_STEPS[0];
  const total = WALKTHROUGH_STEPS.length;
  const isFirst = currentStepIndex === 0;
  const isLast = currentStepIndex === total - 1;
  const ajpActive = step.recommendedAjp ? appliedAjps.includes(step.recommendedAjp) : false;

  return (
    <aside
      aria-label="Panduan Audit Walkthrough"
      className="fixed top-20 left-4 z-20 w-[372px] max-w-[calc(100vw-2rem)] bg-[#ffffff]/96 border border-slate-900/12 rounded-xl shadow-lg overflow-hidden flex flex-col"
    >
      {/* Top Progress Strip */}
      <div className="h-1 w-full bg-slate-100">
        <div
          className="h-full bg-teal-700 transition-all duration-200"
          style={{ width: `${((currentStepIndex + 1) / total) * 100}%` }}
        />
      </div>

      {/* Header */}
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-teal-700">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Audit Walkthrough · Langkah {step.stepNumber}/{total}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">{step.phaseLabel}</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panduan walkthrough"
          className="p-1 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
        <h3 className="font-display text-sm font-bold text-slate-900 leading-snug">
          {step.title}
        </h3>

        <p className="text-slate-600">{step.description}</p>

        {/* Highlight Fact Box */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono-num text-[11px] font-medium text-slate-800">
          {step.highlightFact}
        </div>

        {/* Navigation Tip */}
        <div className="flex items-start gap-2 text-[11px] text-slate-600 bg-teal-50/70 border border-teal-200/70 rounded-lg px-3 py-2">
          <Compass className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
          <span>{step.navigationTip}</span>
        </div>

        {/* Quick Launch Automated Zoomed Process Tour */}
        <button
          type="button"
          onClick={onStartPlayTour}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-teal-700 text-white hover:bg-teal-800 font-semibold text-xs transition-colors cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Putar Simulasi Proses Lengkap (Auto-Zoom 10 Tahap)</span>
        </button>

        {/* Optional Interactive AJP Action for this step */}
        {step.recommendedAjp && (
          <button
            type="button"
            onClick={() => onToggleAjp(step.recommendedAjp!)}
            className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-medium text-xs transition-colors cursor-pointer ${
              ajpActive
                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {ajpActive
                ? `AJP #${step.recommendedAjp} Aktif di Diorama (Klik untuk Reset)`
                : `Simulasikan AJP #${step.recommendedAjp} di Diorama`}
            </span>
          </button>
        )}

        {isLast && appliedAjps.length < 5 && (
          <button
            type="button"
            onClick={onApplyAllAjps}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-teal-700 text-white hover:bg-teal-800 font-medium text-xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Terapkan Seluruh 5 AJP (Status Audited)</span>
          </button>
        )}

        {/* Stepper Dots (interactive jump buttons) */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-200">
          <div className="flex items-center gap-1">
            {WALKTHROUGH_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onStepChange(idx)}
                title={`Langkah ${s.stepNumber}: ${s.title}`}
                className={`h-6 min-w-6 px-1.5 rounded text-[11px] font-mono-num font-semibold transition-colors cursor-pointer ${
                  idx === currentStepIndex
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {s.stepNumber}
              </button>
            ))}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => onStepChange(currentStepIndex - 1)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              isFirst
                ? 'border-slate-200 text-slate-300 cursor-not-allowed'
                : 'border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer'
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Sebelumnya</span>
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 px-4 py-1.5 rounded-lg bg-teal-700 text-white hover:bg-teal-800 text-xs font-medium cursor-pointer transition-colors"
            >
              <span>Selesai &amp; Jelajahi</span>
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onStepChange(currentStepIndex + 1)}
              className="flex items-center gap-1 px-4 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-xs font-medium cursor-pointer transition-colors"
            >
              <span>Lanjut</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
