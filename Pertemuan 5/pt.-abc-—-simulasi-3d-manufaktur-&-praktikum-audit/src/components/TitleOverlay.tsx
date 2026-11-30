import { useEffect } from 'react';
import { ArrowRight, ClipboardCheck, Factory } from 'lucide-react';
import { AppMode } from '../types/factory';

interface TitleOverlayProps {
  selectedMode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  onStart: (mode: AppMode) => void;
}

export default function TitleOverlay({ selectedMode, onSelectMode, onStart }: TitleOverlayProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart(selectedMode);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedMode, onStart]);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex items-center">
      {/* Measured left contrast scrim leaving the 3D isometric factory unobstructed on the right */}
      <div
        className="absolute inset-y-0 left-0 w-full md:w-[58%] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,15,21,0.94) 0%, rgba(11,15,21,0.82) 58%, rgba(11,15,21,0) 100%)',
        }}
      />

      <div className="relative z-10 w-full max-w-xl px-8 md:px-14 py-10 pointer-events-auto flex flex-col gap-7">
        {/* Bespoke inline SVG Isometric Sofa & Ledger Brand Lockup */}
        <div className="flex items-center gap-4">
          <svg
            width="52"
            height="52"
            viewBox="0 0 52 52"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="52" height="52" rx="10" fill="#172130" stroke="#334155" strokeWidth="1.5" />
            {/* Isometric Sofa silhouette */}
            <path d="M12 27L26 20L40 27L26 34L12 27Z" fill="#0D9488" />
            <path d="M12 27V33L26 40V34L12 27Z" fill="#0F766E" />
            <path d="M40 27V33L26 40V34L40 27Z" fill="#115E59" />
            <path d="M14 21L26 15L38 21L38 26L26 20L14 26V21Z" fill="#F59E0B" />
            {/* Teak legs */}
            <path d="M15 35V39M26 40V44M37 35V39" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <div>
            <p className="text-xs font-mono tracking-wider text-amber-400">
              MANUFAKTUR MEBEL &amp; PRAKTIKUM AUDITING
            </p>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              PT. ABC
            </h1>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-xl md:text-2xl font-semibold text-slate-100 leading-snug text-balance">
            Simulasi 3D Isometrik Produksi Sofa, Tiga Gudang &amp; Pengendalian Internal
          </h2>
          <p className="text-sm md:text-base text-slate-300 leading-relaxed max-w-lg">
            Telusuri pergerakan fisik bahan baku kayu solid &amp; kain pelapis melintasi
            Departemen Pemotongan, Perakitan Rangka, Pelapisan Kain &amp; QC, serta uji
            pengendalian internal berbasis akuntansi perpetual.
          </p>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onSelectMode('simulation')}
            className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
              selectedMode === 'simulation'
                ? 'bg-[#172334] border-amber-500/80 text-white'
                : 'bg-[#121923]/90 border-slate-700/70 text-slate-300 hover:border-slate-500'
            }`}
          >
            <div className="flex items-center gap-2.5 mb-1.5">
              <Factory className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-semibold text-sm whitespace-nowrap">Alur Produksi &amp; Jurnal</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Simulasi alur sekuensial 6 zona, otorisasi MRF/DO, dan jurnal biaya perpetual.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('audit')}
            className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
              selectedMode === 'audit'
                ? 'bg-[#172334] border-emerald-500/80 text-white'
                : 'bg-[#121923]/90 border-slate-700/70 text-slate-300 hover:border-slate-500'
            }`}
          >
            <div className="flex items-center gap-2.5 mb-1.5">
              <ClipboardCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-sm whitespace-nowrap">Praktikum Audit 3D</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Inspeksi fisik rak SKU, Bin Card, pemisahan tugas (SoD), &amp; uji cut-off.
            </p>
          </button>
        </div>

        <div className="flex flex-col gap-3 pt-1">
          <button
            type="button"
            onClick={() => onStart(selectedMode)}
            className="w-fit inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Mulai Simulasi</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs font-mono text-slate-400">
            Drag Orbit · Scroll Zoom · Klik Zona/Rak Inspeksi · H Sembunyikan Kontrol
          </p>
        </div>
      </div>
    </div>
  );
}
