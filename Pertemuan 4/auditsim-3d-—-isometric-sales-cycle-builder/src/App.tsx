import React, { useCallback, useEffect, useState } from 'react';
import {
  AUDIT_SCENARIOS,
  AuditScenario,
  BUILDER_CATALOG,
  BuilderModuleType,
  CameraPreset,
  CYCLE_LANES,
  DEFAULT_HILLSBURG_BLUEPRINT,
  DirectionMode,
  INTERNAL_CONTROLS,
  OBJECTIVES_DATA,
  PlacedModule,
  STAGE_DETAILS,
  StageId,
} from './data/auditArchitectureData';
import { audioSynth } from './three/audioSynth';
import { SimEventLog } from './three/IsometricAuditEngine';
import { IsometricViewport } from './components/IsometricViewport';
import { BottomControlDock, DockTab } from './components/BottomControlDock';

function buildInitialControlsState(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  INTERNAL_CONTROLS.forEach((c) => {
    map[c.id] = c.defaultEnabled;
  });
  return map;
}

export default function App() {
  const [modules, setModules] = useState<PlacedModule[]>(DEFAULT_HILLSBURG_BLUEPRINT);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>('core-orders');

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DockTab>('flow');

  const [directionMode, setDirectionMode] = useState<DirectionMode>('overview');
  const [explodedFactor, setExplodedFactor] = useState(0);
  const [simPlaying, setSimPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [simPacketType, setSimPacketType] = useState<
    'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit'
  >('valid');

  const [builderActive, setBuilderActive] = useState(false);
  const [activeBuildTool, setActiveBuildTool] = useState<BuilderModuleType | null>('control_pylon');

  const [controlsState, setControlsState] = useState<Record<string, boolean>>(buildInitialControlsState);
  const [activeStageId, setActiveStageId] = useState<StageId>('orders');
  const [activeObjectiveId, setActiveObjectiveId] = useState<string>('all');
  const [activeScenarioId, setActiveScenarioId] = useState<string>('sc-valid');
  const [activeCycleLaneId, setActiveCycleLaneId] = useState<number>(1);
  const [muted, setMuted] = useState(false);

  const [simLogs, setSimLogs] = useState<SimEventLog[]>([]);
  const [latestToast, setLatestToast] = useState<SimEventLog | null>(null);

  const [cameraPresetReq, setCameraPresetReq] = useState<{ preset: CameraPreset; seq: number } | null>(null);
  const [focusStageReq, setFocusStageReq] = useState<{ stageId: StageId | null; seq: number } | null>(null);
  const [pulseReq, setPulseReq] = useState<{
    type: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit';
    seq: number;
  } | null>(null);
  const [rotateReqSeq, setRotateReqSeq] = useState(0);

  const selectedModule = modules.find((m) => m.id === selectedModuleId) ?? null;

  // Global keyboard shortcuts: H to toggle HUD, Delete to remove custom module
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedModule && !selectedModule.isCore) {
        setModules((prev) => prev.filter((m) => m.id !== selectedModule.id));
        setSelectedModuleId(null);
        audioSynth.playRemove();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedModule]);

  const handleSelectModule = useCallback((mod: PlacedModule | null) => {
    if (!mod) {
      setSelectedModuleId(null);
      return;
    }
    setSelectedModuleId(mod.id);
    setActiveStageId(mod.stageId);
    setActiveTab('scenarios');
    setDrawerOpen(true);
    setDockCollapsed(false);
  }, []);

  const handlePlaceModule = useCallback(
    (gridX: number, gridZ: number, rotationY: number) => {
      if (!activeBuildTool) return;
      const catalogItem = BUILDER_CATALOG.find((b) => b.type === activeBuildTool);
      if (!catalogItem) return;

      const newMod: PlacedModule = {
        id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type: activeBuildTool,
        stageId: catalogItem.stageId,
        gridX,
        gridZ,
        rotationY,
        label: catalogItem.name,
        controlId: activeBuildTool === 'control_pylon' ? 'C8' : activeBuildTool === 'credit_gate' ? 'C1' : undefined,
        isCore: false,
      };
      setModules((prev) => [...prev, newMod]);
      setSelectedModuleId(newMod.id);
    },
    [activeBuildTool]
  );

  const handleDeleteSelectedModule = useCallback(() => {
    if (!selectedModule || selectedModule.isCore) return;
    setModules((prev) => prev.filter((m) => m.id !== selectedModule.id));
    setSelectedModuleId(null);
    audioSynth.playRemove();
  }, [selectedModule]);

  const handleRotateSelectedModule = useCallback(() => {
    if (!selectedModule) return;
    setModules((prev) =>
      prev.map((m) =>
        m.id === selectedModule.id ? { ...m, rotationY: (m.rotationY + Math.PI / 2) % (Math.PI * 2) } : m
      )
    );
    audioSynth.playRotate();
  }, [selectedModule]);

  const handleLoadPreset = useCallback((preset: 'hillsburg' | 'hardened' | 'minimal') => {
    audioSynth.playPlace();
    if (preset === 'hillsburg') {
      setModules(DEFAULT_HILLSBURG_BLUEPRINT);
      setControlsState(buildInitialControlsState());
    } else if (preset === 'minimal') {
      setModules(DEFAULT_HILLSBURG_BLUEPRINT.filter((m) => m.isCore));
    } else if (preset === 'hardened') {
      const hardened: PlacedModule[] = [
        ...DEFAULT_HILLSBURG_BLUEPRINT,
        {
          id: 'hardened-ada-orders',
          type: 'scanner_arch',
          stageId: 'orders',
          gridX: -6,
          gridZ: -2,
          rotationY: 0,
          label: 'Order Entry Validation Arch',
          controlId: 'C2',
        },
        {
          id: 'hardened-ctrl-c1',
          type: 'control_pylon',
          stageId: 'credit',
          gridX: -2,
          gridZ: 2,
          rotationY: 0,
          label: 'C1 Credit Limit Monitor',
          controlId: 'C1',
        },
        {
          id: 'hardened-ctrl-dup',
          type: 'control_pylon',
          stageId: 'billing',
          gridX: 6,
          gridZ: 2,
          rotationY: 0,
          label: 'Duplicate Invoice Lock (DEF-DUP)',
          controlId: 'DEF-DUP',
        },
      ];
      setModules(hardened);
      const allOn: Record<string, boolean> = {};
      INTERNAL_CONTROLS.forEach((c) => {
        allOn[c.id] = true;
      });
      setControlsState(allOn);
    }
    setCameraPresetReq((prev) => ({ preset: 'isometric', seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const handleToggleControl = useCallback((id: string) => {
    setControlsState((prev) => {
      const nextVal = !prev[id];
      if (nextVal) audioSynth.playPass();
      else audioSynth.playAlert();
      return { ...prev, [id]: nextVal };
    });
  }, []);

  const handleSelectStage = useCallback((stageId: StageId) => {
    setActiveStageId(stageId);
    setFocusStageReq((prev) => ({ stageId, seq: (prev?.seq ?? 0) + 1 }));
    const matchMod = modules.find((m) => m.stageId === stageId && m.isCore && m.type !== 'conduit_bridge');
    if (matchMod) setSelectedModuleId(matchMod.id);
    audioSynth.playSelect();
  }, [modules]);

  const handleSelectObjective = useCallback(
    (objId: string) => {
      setActiveObjectiveId(objId);
      audioSynth.playSelect();
      if (objId !== 'all') {
        const obj = OBJECTIVES_DATA.find((o) => o.id === objId);
        if (obj) {
          setDirectionMode(obj.direction);
          if (obj.stages.length > 0) {
            setActiveStageId(obj.stages[0]);
            setFocusStageReq((prev) => ({ stageId: obj.stages[0], seq: (prev?.seq ?? 0) + 1 }));
          }
        }
      } else {
        setDirectionMode('overview');
        setFocusStageReq((prev) => ({ stageId: null, seq: (prev?.seq ?? 0) + 1 }));
      }
    },
    []
  );

  const handleSelectScenario = useCallback((sc: AuditScenario) => {
    setActiveScenarioId(sc.id);
    setActiveStageId(sc.stageId);
    setDirectionMode(sc.direction);
    setSimPacketType(sc.simPacketType);
    setSimPlaying(true);
    setFocusStageReq((prev) => ({ stageId: sc.stageId, seq: (prev?.seq ?? 0) + 1 }));
    setPulseReq((prev) => ({ type: sc.simPacketType, seq: (prev?.seq ?? 0) + 1 }));
    audioSynth.playSelect();
  }, []);

  const handleSimLog = useCallback((log: SimEventLog) => {
    setSimLogs((prev) => [log, ...prev].slice(0, 30));
    setLatestToast(log);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioSynth.muted = next;
      return next;
    });
  }, []);

  const activeLane = CYCLE_LANES.find((l) => l.id === activeCycleLaneId) || CYCLE_LANES[0];
  const stageInfo = STAGE_DETAILS[activeStageId];
  const dupFixOn = Boolean(controlsState['DEF-DUP']);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b111a] select-none">
      {/* 100vw x 100vh Full-Bleed Interactive 3D Isometric Canvas */}
      <IsometricViewport
        modules={modules}
        selectedModuleId={selectedModuleId}
        directionMode={directionMode}
        controlsState={controlsState}
        explodedFactor={explodedFactor}
        builderActive={builderActive}
        activeBuildTool={activeBuildTool}
        simPlaying={simPlaying}
        simSpeed={simSpeed}
        simPacketType={simPacketType}
        cameraPresetReq={cameraPresetReq}
        focusStageReq={focusStageReq}
        pulseReq={pulseReq}
        rotateReqSeq={rotateReqSeq}
        onSelectModule={handleSelectModule}
        onPlaceModule={handlePlaceModule}
        onSimLog={handleSimLog}
      />

      {/* Top-Left Minimal Spec Title Badge (Zero Clutter, No Backdrop-Filter, No Pulsing Dots) */}
      <div className="pointer-events-none fixed top-4 left-4 z-20 max-w-[min(480px,90vw)]">
        <div className="pointer-events-auto rounded-lg border border-slate-700/80 bg-[#0f172a]/[0.92] px-3.5 py-2.5 shadow-xl">
          <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-sky-400">
            <span>Hillsburg Hardware Co.</span>
            <span aria-hidden="true">·</span>
            <span>{activeLane.name}</span>
          </div>
          <h1 className="text-sm sm:text-base font-semibold text-white leading-snug mt-0.5">
            Isometric 3D Sales Cycle &amp; Audit Builder
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-300">
            <span>Stage: {stageInfo.title}</span>
            <span aria-hidden="true">·</span>
            <span className={dupFixOn ? 'text-emerald-400' : 'text-rose-400'}>
              {dupFixOn ? 'Duplicate Check Active' : 'Deficiency: Duplicate Check OFF'}
            </span>
          </div>
        </div>

        {/* Live Telemetry Alert Toast (only appears once simulation logs exist) */}
        {latestToast && !dockCollapsed && (
          <div
            className={`mt-2 rounded border px-3 py-1.5 text-[11px] font-mono-tabular shadow-lg ${
              latestToast.status === 'passed'
                ? 'border-emerald-800/80 bg-[#071f17]/[0.94] text-emerald-200'
                : latestToast.status === 'blocked'
                ? 'border-sky-800/80 bg-[#0a1b2e]/[0.94] text-sky-200'
                : 'border-rose-800/80 bg-[#260c14]/[0.94] text-rose-200'
            }`}
          >
            {latestToast.message}
          </div>
        )}
      </div>

      {/* Unified Collapsible Bottom Control Dock & Expandable Workbench */}
      <BottomControlDock
        dockCollapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        drawerOpen={drawerOpen}
        onToggleDrawer={setDrawerOpen}
        directionMode={directionMode}
        onChangeDirection={setDirectionMode}
        explodedFactor={explodedFactor}
        onChangeExploded={setExplodedFactor}
        simPlaying={simPlaying}
        onToggleSimPlay={() => setSimPlaying((p) => !p)}
        simSpeed={simSpeed}
        onChangeSimSpeed={setSimSpeed}
        simPacketType={simPacketType}
        onChangePacketType={setSimPacketType}
        onPulsePacket={(t) => setPulseReq((prev) => ({ type: t, seq: (prev?.seq ?? 0) + 1 }))}
        onCameraPreset={(preset) => setCameraPresetReq((prev) => ({ preset, seq: (prev?.seq ?? 0) + 1 }))}
        muted={muted}
        onToggleMute={handleToggleMute}
        builderActive={builderActive}
        onToggleBuilder={setBuilderActive}
        activeBuildTool={activeBuildTool}
        onSelectBuildTool={setActiveBuildTool}
        onRotateGhost={() => setRotateReqSeq((s) => s + 1)}
        selectedModule={selectedModule}
        onDeleteSelectedModule={handleDeleteSelectedModule}
        onRotateSelectedModule={handleRotateSelectedModule}
        onLoadPreset={handleLoadPreset}
        controlsState={controlsState}
        onToggleControl={handleToggleControl}
        activeStageId={activeStageId}
        onSelectStage={handleSelectStage}
        activeObjectiveId={activeObjectiveId}
        onSelectObjective={handleSelectObjective}
        activeScenarioId={activeScenarioId}
        onSelectScenario={handleSelectScenario}
        activeCycleLaneId={activeCycleLaneId}
        onSelectCycleLane={setActiveCycleLaneId}
        simLogs={simLogs}
      />
    </div>
  );
}
