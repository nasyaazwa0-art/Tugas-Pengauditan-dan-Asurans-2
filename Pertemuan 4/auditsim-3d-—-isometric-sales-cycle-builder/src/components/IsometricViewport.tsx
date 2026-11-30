import React, { useEffect, useRef, useState } from 'react';
import {
  BuilderModuleType,
  CameraPreset,
  DirectionMode,
  PlacedModule,
  StageId,
} from '../data/auditArchitectureData';
import {
  IsometricAuditEngine,
  ScreenLabel,
  SimEventLog,
} from '../three/IsometricAuditEngine';

interface IsometricViewportProps {
  modules: PlacedModule[];
  selectedModuleId: string | null;
  directionMode: DirectionMode;
  controlsState: Record<string, boolean>;
  explodedFactor: number;
  builderActive: boolean;
  activeBuildTool: BuilderModuleType | null;
  simPlaying: boolean;
  simSpeed: number;
  simPacketType: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit';
  cameraPresetReq: { preset: CameraPreset; seq: number } | null;
  focusStageReq: { stageId: StageId | null; seq: number } | null;
  pulseReq: { type: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit'; seq: number } | null;
  rotateReqSeq: number;
  onSelectModule: (mod: PlacedModule | null) => void;
  onPlaceModule: (gridX: number, gridZ: number, rotationY: number) => void;
  onSimLog: (log: SimEventLog) => void;
}

export const IsometricViewport: React.FC<IsometricViewportProps> = ({
  modules,
  selectedModuleId,
  directionMode,
  controlsState,
  explodedFactor,
  builderActive,
  activeBuildTool,
  simPlaying,
  simSpeed,
  simPacketType,
  cameraPresetReq,
  focusStageReq,
  pulseReq,
  rotateReqSeq,
  onSelectModule,
  onPlaceModule,
  onSimLog,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<IsometricAuditEngine | null>(null);
  const [labels, setLabels] = useState<ScreenLabel[]>([]);
  const [contextLost, setContextLost] = useState(false);

  const callbacksRef = useRef({ onSelectModule, onPlaceModule, onSimLog });
  callbacksRef.current = { onSelectModule, onPlaceModule, onSimLog };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new IsometricAuditEngine(container, {
      onSelectModule: (mod) => callbacksRef.current.onSelectModule(mod),
      onPlaceModule: (gx, gz) => {
        const rot = engineRef.current?.getGhostRotation() ?? 0;
        callbacksRef.current.onPlaceModule(gx, gz, rot);
      },
      onHoverModule: () => {},
      onSimLog: (log) => callbacksRef.current.onSimLog(log),
      onLabelsUpdate: (next) => setLabels(next),
      onContextLost: (lost) => setContextLost(lost),
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.syncModules(modules);
  }, [modules]);

  useEffect(() => {
    engineRef.current?.setSelectedModuleId(selectedModuleId);
  }, [selectedModuleId]);

  useEffect(() => {
    engineRef.current?.setDirectionMode(directionMode);
  }, [directionMode]);

  useEffect(() => {
    engineRef.current?.setControlsState(controlsState);
  }, [controlsState]);

  useEffect(() => {
    engineRef.current?.setExplodedFactor(explodedFactor);
  }, [explodedFactor]);

  useEffect(() => {
    engineRef.current?.setBuilderState(builderActive, activeBuildTool);
  }, [builderActive, activeBuildTool]);

  useEffect(() => {
    engineRef.current?.setSimulationSettings(simPlaying, simSpeed, simPacketType);
  }, [simPlaying, simSpeed, simPacketType]);

  useEffect(() => {
    if (cameraPresetReq) {
      engineRef.current?.setCameraPreset(cameraPresetReq.preset);
    }
  }, [cameraPresetReq]);

  useEffect(() => {
    if (focusStageReq) {
      engineRef.current?.focusStage(focusStageReq.stageId);
    }
  }, [focusStageReq]);

  useEffect(() => {
    if (pulseReq) {
      engineRef.current?.triggerSinglePulse(pulseReq.type);
    }
  }, [pulseReq]);

  useEffect(() => {
    if (rotateReqSeq > 0) {
      engineRef.current?.rotateBuilderGhost();
    }
  }, [rotateReqSeq]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b111a]">
      {/* Stable WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Crisp Projected 3D Module Callouts (Static Typography, No Backdrop-Filter) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((lbl) => {
          if (!lbl.visible) return null;
          const highlighted = lbl.isSelected || lbl.isHovered;
          return (
            <div
              key={lbl.id}
              style={{
                transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -100%)`,
              }}
              className={`absolute top-0 left-0 px-2.5 py-1 rounded border transition-opacity duration-150 ${
                highlighted
                  ? 'bg-[#0f172a] border-sky-400 text-slate-50 opacity-100 z-20 shadow-lg'
                  : 'bg-[#0f172a]/90 border-slate-700/80 text-slate-200 opacity-85 z-10'
              }`}
            >
              <div className="text-[11px] font-semibold leading-tight whitespace-nowrap">
                {lbl.label}
              </div>
              <div className="text-[10px] font-mono-tabular text-sky-300 leading-tight whitespace-nowrap">
                {lbl.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0b111a]/95 p-6">
          <div className="max-w-md rounded-lg border border-slate-700 bg-slate-900 p-6 text-center">
            <h2 className="text-lg font-semibold text-white">3D Viewport Suspended</h2>
            <p className="mt-2 text-sm text-slate-300">
              WebGL rendering context was temporarily interrupted. Waiting for GPU restoration or reload the page to resume the isometric workspace.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
