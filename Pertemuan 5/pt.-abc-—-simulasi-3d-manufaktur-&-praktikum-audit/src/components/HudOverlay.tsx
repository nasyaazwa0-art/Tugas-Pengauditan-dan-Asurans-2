import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Factory,
  Home,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AUDIT_CASES, PRODUCTION_STEPS } from '../data/factoryData';
import { AppMode, CameraPresetId, CostingMethod } from '../types/factory';

interface HudOverlayProps {
  mode: AppMode;
  costingMethod: CostingMethod;
  activeStep: number;
  isPlaying: boolean;
  simSpeed: number;
  cameraPreset: CameraPresetId;
  dockCollapsed: boolean;
  isMuted: boolean;
  resolvedAuditCount: number;
  onChangeMode: (mode: AppMode) => void;
  onChangeCosting: (method: CostingMethod) => void;
  onSelectCamera: (preset: CameraPresetId) => void;
  onTogglePlay: () => void;
  onStepNext: () => void;
  onResetSim: () => void;
  onToggleSpeed: () => void;
  onToggleDock: () => void;
  onToggleMute: () => void;
  onOpenLedger: () => void;
  onBackToTitle: () => void;
}

const CAMERA_BUTTONS: { id: CameraPresetId; label: string }[] = [
  { id: 'overview', label: 'Isometrik' },
  { id: 'raw-warehouse', label: 'Gudang BB' },
  { id: 'dept-cutting', label: 'Dept. 1' },
  { id: 'wip-warehouse', label: 'Gudang WIP' },
  { id: 'dept-assembly', label: 'Dept. 2' },
  { id: 'dept-upholstery', label: 'Dept. 3 & QC' },
  { id: 'finished-warehouse', label: 'Gudang BJ' },
];

export default function HudOverlay({
  mode,
  costingMethod,
  activeStep,
  isPlaying,
  simSpeed,
  cameraPreset,
  dockCollapsed,
  isMuted,
  resolvedAuditCount,
  onChangeMode,
  onChangeCosting,
  onSelectCamera,
  onTogglePlay,
  onStepNext,
  onResetSim,
  onToggleSpeed,
  onToggleDock,
  onToggleMute,
  onOpenLedger,
  onBackToTitle,
}: HudOverlayProps) {
  const currentStep = PRODUCTION_STEPS[activeStep] || PRODUCTION_STEPS[0];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Minimal Top Perimeter Header (no mid-left/mid-right clutter) */}
      <header className="flex items-start justify-between gap-4 px-5 pt-4">
        {/* Top-Left Brand + Current Stage Readout */}
        <div className="pointer-events-auto bg-[#0f1620]/92 border border-slate-700/70 rounded-xl px-4 py-2.5 flex items-center gap-3.5">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-display font-bold text-white whitespace-nowrap">PT. ABC</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                {mode === 'simulation' ? 'Alur Produksi Sofa' : 'Praktikum Audit 3D'}
              </span>
            </div>
            <p className="text-xs font-mono text-amber-400 mt-0.5 whitespace-nowrap">
              {mode === 'simulation'
                ? `${currentStep.code} — ${currentStep.title}`
                : `Temuan Audit Terselesaikan: ${resolvedAuditCount}/${AUDIT_CASES.length}`}
            </p>
          </div>
        </div>

        {/* Top-Right Compact Utility Cluster */}
        <div className="pointer-events-auto bg-[#0f1620]/92 border border-slate-700/70 rounded-xl p-1.5 flex items-center gap-1.5">
          <div className="hidden md:flex items-center bg-[#090d13] rounded-lg p-0.5 border border-slate-800">
            <button
              type="button"
              onClick={() => onChangeCosting('job-order')}
              className={`px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                costingMethod === 'job-order'
                  ? 'bg-slate-700 text-white font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Job Order
            </button>
            <button
              type="button"
              onClick={() => onChangeCosting('process')}
              className={`px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                costingMethod === 'process'
                  ? 'bg-slate-700 text-white font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Process Costing
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenLedger}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Jurnal &amp; KKP</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Aktifkan Suara' : 'Matikan Suara'}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onBackToTitle}
            title="Kembali ke Layar Utama"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#0f1620]/95 border border-b-0 border-slate-700/70 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Tampilkan Kontrol (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Sembunyikan Kontrol (H)</span>
            </>
          )}
        </button>

        <div
          className={`w-full pointer-events-auto bg-[#0f1620]/95 border border-slate-700/75 rounded-xl px-3.5 py-2.5 transition-all duration-200 ${
            dockCollapsed ? 'translate-y-[120%] opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="flex flex-col gap-2.5">
            {/* Row 1: Mode Switch + Simulation Transport Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#090d13] p-0.5 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => onChangeMode('simulation')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'simulation'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Factory className="w-3.5 h-3.5" />
                  <span>Alur Produksi</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode('audit')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'audit'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Praktikum Audit ({resolvedAuditCount}/{AUDIT_CASES.length})</span>
                </button>
              </div>

              {mode === 'simulation' ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Jeda' : 'Putar Otomatis'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStepNext}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <StepForward className="w-3.5 h-3.5" />
                    <span>Otorisasi Tahap Berikutnya</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSpeed}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {simSpeed}x
                  </button>
                  <button
                    type="button"
                    onClick={onResetSim}
                    title="Ulangi Batch"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <p className="text-xs text-emerald-300 font-medium whitespace-nowrap">
                  Klik penanda merah di area 3D pabrik untuk mengaudit titik kontrol.
                </p>
              )}
            </div>

            {/* Row 2: Camera Presets + Zone Focus */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-800/90">
              <span className="text-[11px] font-mono text-slate-400 pr-1 whitespace-nowrap shrink-0">
                Kamera:
              </span>
              {CAMERA_BUTTONS.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => onSelectCamera(btn.id)}
                  className={`px-2.5 py-1 rounded-md text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cameraPreset === btn.id
                      ? 'bg-slate-200 text-slate-950 font-semibold'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
