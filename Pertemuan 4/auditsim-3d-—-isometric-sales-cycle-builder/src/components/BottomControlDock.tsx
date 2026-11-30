import React, { useMemo, useState } from 'react';
import {
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  Pause,
  Play,
  RotateCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  AUDIT_SCENARIOS,
  AuditScenario,
  BUILDER_CATALOG,
  BuilderModuleType,
  CameraPreset,
  CYCLE_LANES,
  DirectionMode,
  INTERNAL_CONTROLS,
  OBJECTIVES_DATA,
  PlacedModule,
  STAGE_DETAILS,
  StageId,
} from '../data/auditArchitectureData';
import { SimEventLog } from '../three/IsometricAuditEngine';

export type DockTab = 'flow' | 'builder' | 'controls' | 'objectives' | 'scenarios';

interface BottomControlDockProps {
  dockCollapsed: boolean;
  onToggleCollapse: () => void;
  activeTab: DockTab;
  onSelectTab: (tab: DockTab) => void;
  drawerOpen: boolean;
  onToggleDrawer: (open: boolean) => void;

  // 3D & Flow State
  directionMode: DirectionMode;
  onChangeDirection: (mode: DirectionMode) => void;
  explodedFactor: number;
  onChangeExploded: (val: number) => void;
  simPlaying: boolean;
  onToggleSimPlay: () => void;
  simSpeed: number;
  onChangeSimSpeed: (s: number) => void;
  simPacketType: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit';
  onChangePacketType: (t: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit') => void;
  onPulsePacket: (t: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit') => void;
  onCameraPreset: (p: CameraPreset) => void;
  muted: boolean;
  onToggleMute: () => void;

  // Builder State
  builderActive: boolean;
  onToggleBuilder: (active: boolean) => void;
  activeBuildTool: BuilderModuleType | null;
  onSelectBuildTool: (tool: BuilderModuleType | null) => void;
  onRotateGhost: () => void;
  selectedModule: PlacedModule | null;
  onDeleteSelectedModule: () => void;
  onRotateSelectedModule: () => void;
  onLoadPreset: (preset: 'hillsburg' | 'hardened' | 'minimal') => void;

  // Controls & Stage & Audit Data
  controlsState: Record<string, boolean>;
  onToggleControl: (id: string) => void;
  activeStageId: StageId;
  onSelectStage: (stageId: StageId) => void;
  activeObjectiveId: string;
  onSelectObjective: (objId: string) => void;
  activeScenarioId: string;
  onSelectScenario: (sc: AuditScenario) => void;
  activeCycleLaneId: number;
  onSelectCycleLane: (laneId: number) => void;
  simLogs: SimEventLog[];
}

export const BottomControlDock: React.FC<BottomControlDockProps> = ({
  dockCollapsed,
  onToggleCollapse,
  activeTab,
  onSelectTab,
  drawerOpen,
  onToggleDrawer,
  directionMode,
  onChangeDirection,
  explodedFactor,
  onChangeExploded,
  simPlaying,
  onToggleSimPlay,
  simSpeed,
  onChangeSimSpeed,
  simPacketType,
  onChangePacketType,
  onPulsePacket,
  onCameraPreset,
  muted,
  onToggleMute,
  builderActive,
  onToggleBuilder,
  activeBuildTool,
  onSelectBuildTool,
  onRotateGhost,
  selectedModule,
  onDeleteSelectedModule,
  onRotateSelectedModule,
  onLoadPreset,
  controlsState,
  onToggleControl,
  activeStageId,
  onSelectStage,
  activeObjectiveId,
  onSelectObjective,
  activeScenarioId,
  onSelectScenario,
  activeCycleLaneId,
  onSelectCycleLane,
  simLogs,
}) => {
  const [matrixSearch, setMatrixSearch] = useState('');
  const [focusCol, setFocusCol] = useState<'all' | 'controls' | 'toc' | 'stot'>('all');

  const filteredObjectives = useMemo(() => {
    const q = matrixSearch.trim().toLowerCase();
    return OBJECTIVES_DATA.filter((item) => {
      if (activeObjectiveId !== 'all' && item.id !== activeObjectiveId) return false;
      if (!q) return true;
      const hay = [
        item.name,
        item.assertion,
        item.specific,
        item.directionLabel,
        item.deficiencies,
        ...item.controls,
        ...item.toc,
        ...item.stot,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [activeObjectiveId, matrixSearch]);

  const stageDetail = STAGE_DETAILS[activeStageId];
  const activeScenario = AUDIT_SCENARIOS.find((s) => s.id === activeScenarioId) || AUDIT_SCENARIOS[0];
  const activeLane = CYCLE_LANES.find((l) => l.id === activeCycleLaneId) || CYCLE_LANES[0];

  const handleTabClick = (tab: DockTab) => {
    if (tab === activeTab && drawerOpen) {
      onToggleDrawer(false);
    } else {
      onSelectTab(tab);
      if (tab === 'builder') {
        onToggleBuilder(true);
      } else {
        onToggleBuilder(false);
      }
      if (tab === 'controls' || tab === 'objectives' || tab === 'scenarios') {
        onToggleDrawer(true);
      }
    }
  };

  const enabledControlsCount = INTERNAL_CONTROLS.filter((c) => controlsState[c.id]).length;

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center transition-transform duration-300 ease-out"
      style={{
        width: 'min(1020px, 95vw)',
        transform: dockCollapsed ? 'translate(-50%, calc(100% - 34px))' : 'translate(-50%, 0)',
      }}
    >
      {/* Collapse / Expand Tab */}
      <div className="flex items-center gap-2 mb-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex items-center gap-1.5 px-3 py-1 rounded-md border border-slate-700 bg-[#0f172a] text-xs font-medium text-slate-200 hover:bg-slate-800 hover:border-slate-500 transition-colors cursor-pointer"
          title="Shortcut: H"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Show Controls (H)' : 'Hide Controls (H)'}</span>
        </button>

        {!dockCollapsed && (
          <button
            type="button"
            onClick={() => onToggleDrawer(!drawerOpen)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-md border border-slate-700 bg-[#0f172a] text-xs font-medium text-sky-300 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {drawerOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{drawerOpen ? 'Minimize Panel' : 'Expand Audit Workbench'}</span>
          </button>
        )}
      </div>

      {/* Expandable Bottom Workbench Drawer (for deep tables, stage inspector, controls, scenarios) */}
      {!dockCollapsed && drawerOpen && (
        <div className="w-full mb-2 rounded-lg border border-slate-700/90 bg-[#0f172a]/[0.96] shadow-2xl overflow-hidden">
          <div className="max-h-[44vh] overflow-y-auto p-4 text-slate-200">
            {/* TAB: FLOW & METHODOLOGY */}
            {activeTab === 'flow' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5 space-y-2">
                  <div className="text-xs font-mono-tabular uppercase tracking-wider text-sky-400">
                    4-Step Audit Design Methodology (Fig. 14-2)
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="p-2 rounded bg-slate-900/90 border border-slate-800">
                      <span className="font-semibold text-white">01. Understand Internal Control:</span> Flowchart walkthroughs &amp; questionnaires for Sales.
                    </div>
                    <div className="p-2 rounded bg-slate-900/90 border border-slate-800">
                      <span className="font-semibold text-white">02. Assess Planned Control Risk:</span> Evaluate SOD, credit/ship/price authorizations &amp; verification.
                    </div>
                    <div className="p-2 rounded bg-slate-900/90 border border-slate-800">
                      <span className="font-semibold text-white">03. Extent of Tests of Controls:</span> Driven by planned control reliance &amp; ICFR scope.
                    </div>
                    <div className="p-2 rounded bg-slate-900/90 border border-slate-800">
                      <span className="font-semibold text-white">04. Design TOC &amp; STOT Program:</span> Execute Performance Format tests simultaneously.
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono-tabular uppercase tracking-wider text-emerald-400">
                      Live ADA Process Mining &amp; Packet Telemetry
                    </span>
                    <span className="text-[11px] font-mono-tabular text-slate-400">
                      Active Lane: {activeLane.name}
                    </span>
                  </div>
                  <div className="h-44 overflow-y-auto rounded border border-slate-800 bg-[#090e17] p-2 space-y-1.5 font-mono-tabular text-[11px]">
                    {simLogs.length === 0 ? (
                      <div className="text-slate-500 p-2">Waiting for simulated sales packets to cross control checkpoints...</div>
                    ) : (
                      simLogs.map((log) => (
                        <div
                          key={log.id + log.timestamp}
                          className={`flex items-start justify-between gap-2 px-2 py-1 rounded border ${
                            log.status === 'passed'
                              ? 'border-emerald-900/70 bg-emerald-950/30 text-emerald-200'
                              : log.status === 'blocked'
                              ? 'border-sky-900/70 bg-sky-950/30 text-sky-200'
                              : 'border-rose-900/80 bg-rose-950/40 text-rose-200'
                          }`}
                        >
                          <div className="flex-1">
                            <span className="font-semibold">[{log.packetType}]</span> {log.message}
                          </div>
                          <span className="text-[10px] opacity-70 shrink-0">{log.timestamp}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: 3D BUILDER PALETTE */}
            {activeTab === 'builder' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono-tabular uppercase tracking-wider text-sky-400">
                      Isometric 3D Grid Builder · Click Grid Tile to Place · R to Rotate
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Select any 3D audit module below and click an empty tile in the 3D isometric scene to expand or customize the sales architecture.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadPreset('hillsburg')}
                      className="px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                    >
                      Hillsburg Blueprint
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadPreset('hardened')}
                      className="px-2.5 py-1.5 rounded border border-emerald-800 bg-emerald-950/40 text-xs text-emerald-200 hover:bg-emerald-900/50 cursor-pointer"
                    >
                      Hardened + ADA
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadPreset('minimal')}
                      className="px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      Core 4 Only
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {BUILDER_CATALOG.map((item) => {
                    const active = activeBuildTool === item.type;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => {
                          onToggleBuilder(true);
                          onSelectBuildTool(active ? null : item.type);
                        }}
                        className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-sky-400 bg-sky-950/50 text-white'
                            : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: item.accentHex }}
                          />
                          <span className="text-xs font-semibold truncate">{item.shortName}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">{item.description}</div>
                      </button>
                    );
                  })}
                </div>

                {selectedModule && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded border border-sky-800/70 bg-sky-950/25">
                    <div className="text-xs">
                      <span className="text-sky-300 font-semibold">Selected 3D Module:</span>{' '}
                      <span className="text-white">{selectedModule.label}</span>{' '}
                      <span className="font-mono-tabular text-slate-400">
                        (Grid {selectedModule.gridX}, {selectedModule.gridZ})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onRotateSelectedModule}
                        className="flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 bg-slate-900 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        Rotate 90°
                      </button>
                      {!selectedModule.isCore && (
                        <button
                          type="button"
                          onClick={onDeleteSelectedModule}
                          className="flex items-center gap-1 px-2.5 py-1 rounded border border-rose-800 bg-rose-950/50 text-xs text-rose-200 hover:bg-rose-900/60 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove Module
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: CONTROLS C1-C11 & 5 CYCLE LANES */}
            {activeTab === 'controls' && (
              <div className="space-y-4">
                {/* 5 Cycle Lanes Selector */}
                <div>
                  <div className="text-xs font-mono-tabular uppercase tracking-wider text-sky-400 mb-2">
                    Table 14-1 · Five Classes of Transactions in the Sales &amp; Collection Cycle
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {CYCLE_LANES.map((lane) => {
                      const isSel = lane.id === activeCycleLaneId;
                      return (
                        <button
                          key={lane.id}
                          type="button"
                          onClick={() => onSelectCycleLane(lane.id)}
                          className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                            isSel
                              ? 'border-sky-400 bg-sky-950/40 text-white'
                              : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="text-xs font-semibold">{lane.name}</div>
                          <div className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">{lane.accounts}</div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 p-2 rounded border border-slate-800 bg-slate-900/70 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                    <span>{activeLane.description}</span>
                    <span className="font-mono-tabular text-[11px] text-sky-300">
                      {activeLane.flowSummary.join(' → ')}
                    </span>
                  </div>
                </div>

                {/* C1-C11 Live Control Toggles */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono-tabular uppercase tracking-wider text-emerald-400">
                      Live Internal Controls (C1–C11 + Duplicate Check) · Toggle to Test Real-Time 3D Blocking
                    </span>
                    <span className="text-xs font-mono-tabular text-slate-400">
                      {enabledControlsCount} / {INTERNAL_CONTROLS.length} Active
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {INTERNAL_CONTROLS.map((ctrl) => {
                      const isOn = Boolean(controlsState[ctrl.id]);
                      return (
                        <button
                          key={ctrl.id}
                          type="button"
                          onClick={() => onToggleControl(ctrl.id)}
                          className={`p-2 rounded border text-left transition-colors cursor-pointer flex items-start gap-2 ${
                            ctrl.isDeficiencyFix && !isOn
                              ? 'border-rose-800/80 bg-rose-950/25 text-rose-100 hover:bg-rose-950/40'
                              : isOn
                              ? 'border-emerald-800/70 bg-emerald-950/20 text-slate-100 hover:bg-emerald-950/35'
                              : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          <div className="mt-0.5 shrink-0">
                            {isOn ? (
                              <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <ShieldAlert className="w-4 h-4 text-rose-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono-tabular text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-sky-300">
                                {ctrl.code}
                              </span>
                              <span className="text-xs font-semibold truncate">{ctrl.title}</span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1 leading-snug">{ctrl.description}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: 7 OBJECTIVES MATRIX (TABLE 14-2) */}
            {activeTab === 'objectives' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectObjective('all')}
                      className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        activeObjectiveId === 'all'
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      All 7 Objectives
                    </button>
                    {OBJECTIVES_DATA.map((obj) => (
                      <button
                        key={obj.id}
                        type="button"
                        onClick={() => onSelectObjective(obj.id)}
                        className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                          activeObjectiveId === obj.id
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                        }`}
                      >
                        {obj.num}. {obj.name}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={matrixSearch}
                        onChange={(e) => setMatrixSearch(e.target.value)}
                        placeholder="Filter C1, Proc 13b, BOL..."
                        className="pl-8 pr-3 py-1 rounded border border-slate-700 bg-slate-900 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <select
                      value={focusCol}
                      onChange={(e) => setFocusCol(e.target.value as typeof focusCol)}
                      className="px-2 py-1 rounded border border-slate-700 bg-slate-900 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
                    >
                      <option value="all">All Columns</option>
                      <option value="controls">Controls &amp; Deficiencies</option>
                      <option value="toc">Tests of Controls (TOC)</option>
                      <option value="stot">Substantive Tests (STOT)</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto rounded border border-slate-800">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-900 text-slate-300 font-mono-tabular uppercase text-[10px]">
                      <tr>
                        <th className="p-2.5 border-b border-slate-800 w-48">Objective &amp; Direction</th>
                        <th className="p-2.5 border-b border-slate-800">Key Controls &amp; Deficiencies</th>
                        <th className="p-2.5 border-b border-slate-800">Tests of Controls (TOC)</th>
                        <th className="p-2.5 border-b border-slate-800">Substantive Tests (STOT)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredObjectives.map((row) => (
                        <tr
                          key={row.id}
                          onClick={() => onSelectObjective(row.id)}
                          className={`cursor-pointer transition-colors ${
                            activeObjectiveId === row.id ? 'bg-sky-950/30' : 'hover:bg-slate-900/60'
                          }`}
                        >
                          <td className="p-2.5 align-top">
                            <div className="font-semibold text-white">
                              {row.num}. {row.name}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{row.specific}</div>
                            <div className="text-[10px] font-mono-tabular text-sky-300 mt-1">
                              {row.directionLabel}
                            </div>
                          </td>
                          <td className={`p-2.5 align-top ${focusCol !== 'all' && focusCol !== 'controls' ? 'opacity-35' : ''}`}>
                            <ul className="list-disc pl-4 space-y-1 text-slate-300">
                              {row.controls.map((c, i) => (
                                <li key={i}>{c}</li>
                              ))}
                              <li className="text-rose-300">{row.deficiencies}</li>
                            </ul>
                          </td>
                          <td className={`p-2.5 align-top ${focusCol !== 'all' && focusCol !== 'toc' ? 'opacity-35' : ''}`}>
                            <ul className="list-disc pl-4 space-y-1 text-slate-300">
                              {row.toc.map((t, i) => (
                                <li key={i}>{t}</li>
                              ))}
                            </ul>
                          </td>
                          <td className={`p-2.5 align-top ${focusCol !== 'all' && focusCol !== 'stot' ? 'opacity-35' : ''}`}>
                            <ul className="list-disc pl-4 space-y-1 text-slate-300">
                              {row.stot.map((s, i) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: STAGE INSPECTOR & MISSTATEMENT SCENARIOS */}
            {activeTab === 'scenarios' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left: 4 Business Functions Stage Inspector */}
                <div className="lg:col-span-6 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono-tabular uppercase tracking-wider text-sky-400">
                      Stage Inspector (Click 3D Building or Button)
                    </span>
                    <div className="flex gap-1">
                      {(['orders', 'credit', 'shipping', 'billing'] as StageId[]).map((sid) => (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => onSelectStage(sid)}
                          className={`px-2 py-1 rounded text-[11px] font-medium capitalize cursor-pointer ${
                            activeStageId === sid
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                          }`}
                        >
                          {sid}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded border border-slate-800 bg-slate-900/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-white">
                        {stageDetail.code} · {stageDetail.title}
                      </h3>
                      <span className="text-[11px] font-mono-tabular text-sky-300">{stageDetail.tag}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{stageDetail.summary}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                      <div className="p-2 rounded bg-[#0b111a] border border-slate-800">
                        <div className="font-mono-tabular text-[10px] uppercase text-slate-400 mb-1">
                          Documents &amp; Controls
                        </div>
                        <ul className="space-y-1 text-[11px] text-slate-300">
                          {stageDetail.docs.map((d, i) => (
                            <li key={i}>
                              <strong className="text-white">{d.name}:</strong> {d.desc}
                            </li>
                          ))}
                          {stageDetail.controls.map((c, i) => (
                            <li key={'c' + i}>
                              <strong className="text-emerald-400">{c.id}:</strong> {c.text}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-2 rounded bg-[#0b111a] border border-slate-800">
                        <div className="font-mono-tabular text-[10px] uppercase text-slate-400 mb-1">
                          TOC &amp; STOT Procedures
                        </div>
                        <ul className="space-y-1 text-[11px] text-slate-300">
                          {stageDetail.tests.map((t, i) => (
                            <li key={i}>
                              <strong className="text-sky-300">{t.type}:</strong> {t.text}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Interactive Misstatement Scenario Diagnostic */}
                <div className="lg:col-span-6 space-y-2.5">
                  <div className="text-xs font-mono-tabular uppercase tracking-wider text-amber-400">
                    Misstatement Scenario Simulator (Triggers Live 3D Test)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {AUDIT_SCENARIOS.map((sc) => {
                      const active = sc.id === activeScenarioId;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => onSelectScenario(sc)}
                          className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-400 bg-amber-950/35 text-white'
                              : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="text-[10px] font-mono-tabular text-amber-300">{sc.label}</div>
                          <div className="text-xs font-semibold leading-snug mt-0.5">{sc.title}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-3 rounded border border-slate-800 bg-slate-900/90 text-xs space-y-1.5">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span>
                        <strong className="text-slate-400">Risk:</strong>{' '}
                        <span className="text-rose-300 font-semibold">{activeScenario.risk}</span>
                      </span>
                      <span>
                        <strong className="text-slate-400">Objective:</strong>{' '}
                        <span className="text-sky-300 font-semibold">{activeScenario.objectiveName}</span>
                      </span>
                    </div>
                    <div>
                      <strong className="text-slate-400">Relevant Control:</strong>{' '}
                      <span className="text-slate-200">{activeScenario.control}</span>
                    </div>
                    <div>
                      <strong className="text-slate-400">Audit Procedure:</strong>{' '}
                      <span className="text-slate-200">{activeScenario.procedure}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* UNIFIED COMPACT BOTTOM CONTROL DOCK */}
      <div className="w-full rounded-lg border border-slate-700/90 bg-[#0f172a]/[0.95] px-3 py-2 shadow-2xl flex flex-col gap-2">
        {/* Top Row: Primary Tabs + Camera & Audio */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'flow', label: 'Flow & Tests', icon: Zap },
                { id: 'builder', label: '3D Builder', icon: Box },
                { id: 'controls', label: 'Controls (C1–C11)', icon: Sliders },
                { id: 'objectives', label: '7 Objectives', icon: CheckCircle2 },
                { id: 'scenarios', label: 'Stage & Scenarios', icon: Eye },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const isAct = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabClick(t.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isAct
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {/* Exploded Layer Slider */}
            <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded bg-slate-900 border border-slate-800">
              <Layers className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-[11px] text-slate-300 whitespace-nowrap">Explode</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(explodedFactor * 100)}
                onChange={(e) => onChangeExploded(Number(e.target.value) / 100)}
                className="w-16 accent-sky-500 cursor-pointer"
                aria-label="Exploded architectural layers"
              />
            </div>

            {/* Camera View Presets */}
            <div className="flex items-center rounded bg-slate-900 border border-slate-800 p-0.5">
              {(
                [
                  { id: 'isometric', label: 'ISO' },
                  { id: 'top', label: 'TOP' },
                  { id: 'front', label: 'SIDE' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onCameraPreset(cam.id)}
                  className="px-2 py-1 rounded text-[11px] font-mono-tabular text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  {cam.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              className="p-1.5 rounded border border-slate-800 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Bottom Contextual Strip: Instant Live Simulation & Direction Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/90">
          {/* Direction of Audit Tests */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-slate-400 mr-1">
              Test Direction:
            </span>
            {(
              [
                { id: 'overview', label: 'System Flow', activeClass: 'bg-slate-200 text-slate-950' },
                { id: 'vouch', label: '← Vouching (Occurrence)', activeClass: 'bg-blue-600 text-white' },
                { id: 'trace', label: '→ Tracing (Completeness)', activeClass: 'bg-teal-600 text-white' },
                { id: 'match', label: '3-Way Match (Accuracy)', activeClass: 'bg-purple-600 text-white' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onChangeDirection(d.id)}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  directionMode === d.id
                    ? d.activeClass
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-600'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* Live Packet Controls / Builder Rotate */}
          <div className="flex flex-wrap items-center gap-1.5">
            {builderActive ? (
              <>
                <span className="text-[11px] text-sky-300 font-medium">
                  {activeBuildTool
                    ? `Placing: ${BUILDER_CATALOG.find((b) => b.type === activeBuildTool)?.shortName}`
                    : 'Pick a module in 3D Builder'}
                </span>
                <button
                  type="button"
                  onClick={onRotateGhost}
                  className="flex items-center gap-1 px-2 py-1 rounded border border-slate-700 bg-slate-900 text-[11px] text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" /> Rotate (R)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleBuilder(false);
                    onSelectBuildTool(null);
                  }}
                  className="px-2 py-1 rounded bg-sky-600 text-[11px] font-medium text-white hover:bg-sky-500 cursor-pointer"
                >
                  Done Building
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onToggleSimPlay}
                  className="flex items-center gap-1 px-2 py-1 rounded border border-slate-700 bg-slate-900 text-[11px] text-slate-100 hover:bg-slate-800 cursor-pointer"
                >
                  {simPlaying ? <Pause className="w-3 h-3 text-amber-400" /> : <Play className="w-3 h-3 text-emerald-400" />}
                  <span>{simPlaying ? 'Pause' : 'Play'}</span>
                </button>

                <select
                  value={simPacketType}
                  onChange={(e) => onChangePacketType(e.target.value as typeof simPacketType)}
                  className="px-2 py-1 rounded border border-slate-700 bg-slate-900 text-[11px] text-slate-200 focus:outline-none"
                  aria-label="Simulated transaction type"
                >
                  <option value="valid">Valid Sale Packet</option>
                  <option value="duplicate">Duplicate Invoice (Deficiency)</option>
                  <option value="unbilled">Unbilled Shipment (C4/C5)</option>
                  <option value="cutoff">Year-End Cutoff Error</option>
                  <option value="overlimit">Over-Limit Order (C1 Gate)</option>
                </select>

                <button
                  type="button"
                  onClick={() => onPulsePacket(simPacketType)}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[11px] font-medium text-white cursor-pointer"
                >
                  Send Packet
                </button>

                <button
                  type="button"
                  onClick={() => onChangeSimSpeed(simSpeed === 1 ? 2 : simSpeed === 2 ? 0.5 : 1)}
                  className="px-2 py-1 rounded border border-slate-800 bg-slate-900 font-mono-tabular text-[11px] text-slate-300 hover:text-white cursor-pointer"
                >
                  {simSpeed}x
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
