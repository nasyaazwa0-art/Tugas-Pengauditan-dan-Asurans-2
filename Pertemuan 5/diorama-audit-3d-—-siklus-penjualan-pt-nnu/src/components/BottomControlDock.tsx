import {
  ChevronDown,
  ChevronUp,
  RotateCw,
  Layers,
  CheckCircle2,
  RotateCcw,
  Box,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  FilterGroup,
} from '../data/auditData';

interface BottomControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activePreset: CameraPresetId;
  onSelectPreset: (preset: CameraPresetId) => void;
  cameraMode: 'iso' | 'persp';
  onChangeCameraMode: (mode: 'iso' | 'persp') => void;
  activeFilter: FilterGroup;
  onChangeFilter: (filter: FilterGroup) => void;
  explodeFactor: number;
  onChangeExplode: (val: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  allAjpsApplied: boolean;
  onApplyAllAjps: () => void;
  onResetAjps: () => void;
}

export function BottomControlDock({
  collapsed,
  onToggleCollapse,
  activePreset,
  onSelectPreset,
  cameraMode,
  onChangeCameraMode,
  activeFilter,
  onChangeFilter,
  explodeFactor,
  onChangeExplode,
  autoRotate,
  onToggleAutoRotate,
  allAjpsApplied,
  onApplyAllAjps,
  onResetAjps,
}: BottomControlDockProps) {
  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
      style={{ maxWidth: 'min(980px, 95vw)' }}
    >
      {/* Collapse / Expand Toggle Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 flex items-center gap-1.5 px-3 py-1 bg-[#ffffff]/94 border border-slate-900/12 rounded-md text-[11px] font-medium text-slate-700 hover:text-slate-900 shadow-sm cursor-pointer transition-colors"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Tampilkan Kontrol (H)' : 'Sembunyikan Kontrol (H)'}</span>
      </button>

      {/* Main Dock Panel */}
      <div
        className={`pointer-events-auto w-full bg-[#ffffff]/95 border border-slate-900/12 rounded-xl shadow-md px-3.5 py-2.5 transition-transform duration-200 ${
          collapsed ? 'translate-y-[130%] opacity-0 pointer-events-none hidden' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Camera Presets */}
          <div className="flex items-center gap-1 overflow-x-auto">
            {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetKey) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => onSelectPreset(presetKey)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activePreset === presetKey
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {CAMERA_PRESETS[presetKey].label}
              </button>
            ))}
          </div>

          {/* Audit State Quick Switch: Unaudited vs Audited */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md">
            <button
              type="button"
              onClick={onResetAjps}
              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                !allAjpsApplied
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Sebelum Audit</span>
            </button>
            <button
              type="button"
              onClick={onApplyAllAjps}
              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                allAjpsApplied
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>Terapkan 5 AJP (Audited)</span>
            </button>
          </div>
        </div>

        {/* Second Row: Filter, Projection, Auto-Rotate, Exploded Slider */}
        <div className="mt-2 pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          {/* Category Filter */}
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'all', label: 'Semua (13 Item)' },
                { id: 'anomaly', label: '5 Anomali (A–E)' },
                { id: 'transaction', label: '5 Kelas Transaksi' },
                { id: 'control_client', label: 'ITGC & 5 Klien' },
              ] as { id: FilterGroup; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onChangeFilter(f.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeFilter === f.id
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Exploded Layer Slider + Camera Mode + Auto-Rotate */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 whitespace-nowrap">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span>Lapisan</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(explodeFactor * 100)}
                onChange={(e) => onChangeExplode(Number(e.target.value) / 100)}
                className="w-20 accent-teal-700 cursor-pointer"
              />
              <span className="font-mono-num w-8 text-right text-slate-600">
                {Math.round(explodeFactor * 100)}%
              </span>
            </label>

            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => onChangeCameraMode('iso')}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap cursor-pointer ${
                  cameraMode === 'iso' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Box className="w-3 h-3" />
                <span>Isometrik</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeCameraMode('persp')}
                className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap cursor-pointer ${
                  cameraMode === 'persp' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Perspektif
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleAutoRotate}
              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap cursor-pointer transition-colors ${
                autoRotate
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <RotateCw className="w-3 h-3" />
              <span>Putar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
