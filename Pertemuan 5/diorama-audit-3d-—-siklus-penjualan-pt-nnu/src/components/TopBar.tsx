import {
  Camera,
  FileSpreadsheet,
  ShieldCheck,
  Compass,
  Volume2,
  VolumeX,
  Target,
  BookOpen,
  Play,
  Pause,
} from 'lucide-react';
import { formatRupiahCompact } from '../data/auditData';

export type AppViewMode = 'explore' | 'walkthrough' | 'tour' | 'challenge' | 'financials' | 'conclusions';

interface TopBarProps {
  activeView: AppViewMode;
  onChangeView: (view: AppViewMode) => void;
  isTourPlaying: boolean;
  onTogglePlayTour: () => void;
  appliedAjpsCount: number;
  labaBersih: number;
  totalAset: number;
  muted: boolean;
  onToggleMute: () => void;
  onCaptureScreenshot: () => void;
}

export function TopBar({
  activeView,
  onChangeView,
  isTourPlaying,
  onTogglePlayTour,
  appliedAjpsCount,
  labaBersih,
  totalAset,
  muted,
  onToggleMute,
  onCaptureScreenshot,
}: TopBarProps) {
  const inTour = activeView === 'tour';

  return (
    <header className="fixed top-3 left-4 right-4 z-20 pointer-events-none flex items-center justify-between gap-3">
      {/* Zone 1: Brand Title & Compact Live Audit Figures */}
      <div className="pointer-events-auto flex items-center gap-4 bg-[#ffffff]/94 border border-slate-900/10 rounded-lg px-4 py-2 shadow-sm">
        <div className="flex flex-col">
          <span className="font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
            KAP Nasya &amp; Rekan
          </span>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            PT Nusantara Niaga Utama · Siklus Penjualan 2023
          </span>
        </div>
        <div className="hidden xl:flex items-center gap-3 pl-3 border-l border-slate-200 text-xs">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 whitespace-nowrap">Total Aset</span>
            <span className="font-mono-num font-semibold text-slate-900 whitespace-nowrap">
              {formatRupiahCompact(totalAset)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 whitespace-nowrap">Laba Bersih</span>
            <span className="font-mono-num font-semibold text-teal-700 whitespace-nowrap">
              {formatRupiahCompact(labaBersih)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 whitespace-nowrap">Status AJP</span>
            <span className="font-mono-num font-semibold text-slate-800 whitespace-nowrap">
              {appliedAjpsCount}/5 {appliedAjpsCount === 5 ? 'Audited' : appliedAjpsCount === 0 ? 'Unaudited' : 'Parsial'}
            </span>
          </div>
        </div>
      </div>

      {/* Zone 2: Navigation / Mode Switcher */}
      <nav
        aria-label="Navigasi utama diorama"
        className="pointer-events-auto flex items-center gap-1 bg-[#ffffff]/94 border border-slate-900/10 rounded-lg p-1 shadow-sm"
      >
        <button
          type="button"
          onClick={() => onChangeView('explore')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeView === 'explore'
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Diorama 3D</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeView('walkthrough')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeView === 'walkthrough'
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Walkthrough</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeView('challenge')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeView === 'challenge'
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>Uji Auditor</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeView('financials')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeView === 'financials'
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Laporan &amp; 5 AJP</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeView('conclusions')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeView === 'conclusions'
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>ITGC &amp; Kesimpulan</span>
        </button>
      </nav>

      {/* Zone 3: Prominent Play Tour CTA, Audio & Screenshot Actions */}
      <div className="pointer-events-auto flex items-center gap-1.5 bg-[#ffffff]/94 border border-slate-900/10 rounded-lg p-1 shadow-sm">
        <button
          type="button"
          onClick={onTogglePlayTour}
          title="Putar simulasi proses siklus penjualan & AJP dengan zoom detail"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            inTour && isTourPlaying
              ? 'bg-amber-600 text-white hover:bg-amber-700'
              : 'bg-teal-700 text-white hover:bg-teal-800'
          }`}
        >
          {inTour && isTourPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>Jeda Tour</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Putar Proses</span>
            </>
          )}
        </button>

        <div className="w-px h-5 bg-slate-200" />

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
          className="p-1.5 text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-teal-700" />}
        </button>
        <button
          type="button"
          onClick={onCaptureScreenshot}
          title="Unduh Tangkapan Layar Diorama PNG"
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Simpan PNG</span>
        </button>
      </div>
    </header>
  );
}

