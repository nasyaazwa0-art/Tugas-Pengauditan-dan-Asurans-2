import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import AccountingModal from './components/AccountingModal';
import HudOverlay from './components/HudOverlay';
import InspectorDrawer from './components/InspectorDrawer';
import TitleOverlay from './components/TitleOverlay';
import { AUDIT_CASES, INITIAL_SKUS, PRODUCTION_STEPS } from './data/factoryData';
import FactoryScene from './three/FactoryScene';
import { AppMode, CameraPresetId, CostingMethod, JournalEntry, ZoneId } from './types/factory';

function buildJournalForStep(stepIdx: number): JournalEntry {
  const step = PRODUCTION_STEPS[stepIdx];
  return {
    id: `j-${step.code}-${Date.now()}-${stepIdx}`,
    stepId: step.id,
    refDoc: step.documentCode,
    description: `${step.title} (${step.authorizedBy})`,
    debitAccount: step.journalDebit,
    creditAccount: step.journalCredit,
    amount: step.amount,
    timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  };
}

export default function App() {
  const [isTitleScreen, setIsTitleScreen] = useState(true);
  const [titleSelectedMode, setTitleSelectedMode] = useState<AppMode>('simulation');
  const [mode, setMode] = useState<AppMode>('simulation');
  const [costingMethod, setCostingMethod] = useState<CostingMethod>('job-order');

  // Simulation playback state
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [journals, setJournals] = useState<JournalEntry[]>(() => [buildJournalForStep(0)]);

  // Camera & UI overlay state
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Inspection & Audit state
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId | null>(null);
  const [selectedAuditCaseId, setSelectedAuditCaseId] = useState<string | null>(null);
  const [resolvedAuditIds, setResolvedAuditIds] = useState<string[]>([]);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [ledgerTab, setLedgerTab] = useState<'ledger' | 'kkp'>('ledger');

  // Keyboard shortcuts: H toggles bottom dock, Escape closes drawers/modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTitleScreen) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (ledgerOpen) {
          setLedgerOpen(false);
        } else if (selectedAuditCaseId || selectedZoneId) {
          setSelectedAuditCaseId(null);
          setSelectedZoneId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTitleScreen, ledgerOpen, selectedAuditCaseId, selectedZoneId]);

  const advanceStep = useCallback((playSound = true) => {
    setActiveStep((prev) => {
      const next = (prev + 1) % PRODUCTION_STEPS.length;
      if (next === 0) {
        setJournals([buildJournalForStep(0)]);
      } else {
        setJournals((curr) => {
          if (curr.some((j) => j.stepId === next)) return curr;
          return [...curr, buildJournalForStep(next)];
        });
      }
      if (playSound) soundEngine.playStamp();
      return next;
    });
  }, []);

  const handleStart = useCallback((chosenMode: AppMode) => {
    soundEngine.playSelect();
    setMode(chosenMode);
    setIsTitleScreen(false);
    setCameraPreset('overview');
    setSelectedZoneId(null);
    setSelectedAuditCaseId(null);
    if (chosenMode === 'simulation') {
      setIsPlaying(true);
      setActiveStep(0);
      setJournals([buildJournalForStep(0)]);
    } else {
      setIsPlaying(false);
    }
  }, []);

  const handleChangeMode = useCallback((nextMode: AppMode) => {
    soundEngine.playSelect();
    setMode(nextMode);
    setSelectedZoneId(null);
    setSelectedAuditCaseId(null);
    if (nextMode === 'audit') {
      setIsPlaying(false);
      setCameraPreset('overview');
    }
  }, []);

  const handleSelectZone = useCallback((zoneId: ZoneId) => {
    soundEngine.playSelect();
    setSelectedAuditCaseId(null);
    setSelectedZoneId(zoneId);
    setCameraPreset(zoneId);
  }, []);

  const handleSelectAuditCase = useCallback((auditCaseId: string) => {
    soundEngine.playSelect();
    const found = AUDIT_CASES.find((c) => c.id === auditCaseId);
    setMode('audit');
    setSelectedZoneId(null);
    setSelectedAuditCaseId(auditCaseId);
    if (found) {
      setCameraPreset(found.zoneId);
    }
  }, []);

  const handleResolveAuditCase = useCallback((auditCaseId: string, isCorrect: boolean) => {
    if (isCorrect) {
      soundEngine.playSuccess();
      setResolvedAuditIds((prev) => {
        if (prev.includes(auditCaseId)) return prev;
        const next = [...prev, auditCaseId];
        if (next.length === AUDIT_CASES.length) {
          setTimeout(() => {
            setLedgerTab('kkp');
            setLedgerOpen(true);
          }, 900);
        }
        return next;
      });
    } else {
      soundEngine.playError();
    }
  }, []);

  const handleSelectCamera = useCallback((preset: CameraPresetId) => {
    soundEngine.playSelect();
    setCameraPreset(preset);
    if (preset === 'overview') {
      setSelectedZoneId(null);
      setSelectedAuditCaseId(null);
    } else {
      setSelectedAuditCaseId(null);
      setSelectedZoneId(preset);
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleResetSim = useCallback(() => {
    soundEngine.playStamp();
    setActiveStep(0);
    setJournals([buildJournalForStep(0)]);
    setIsPlaying(true);
    setCameraPreset('overview');
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e1319]">
      {/* Isolated Full-Bleed Three.js Isometric Factory Scene */}
      <FactoryScene
        isTitleScreen={isTitleScreen}
        mode={mode}
        activeStep={activeStep}
        isPlaying={isPlaying}
        simSpeed={simSpeed}
        cameraPreset={cameraPreset}
        resolvedAuditIds={resolvedAuditIds}
        onSelectZone={handleSelectZone}
        onSelectAuditCase={handleSelectAuditCase}
        onStepAutoAdvance={() => advanceStep(false)}
      />

      {isTitleScreen ? (
        <TitleOverlay
          selectedMode={titleSelectedMode}
          onSelectMode={(m) => {
            soundEngine.playSelect();
            setTitleSelectedMode(m);
          }}
          onStart={handleStart}
        />
      ) : (
        <>
          <HudOverlay
            mode={mode}
            costingMethod={costingMethod}
            activeStep={activeStep}
            isPlaying={isPlaying}
            simSpeed={simSpeed}
            cameraPreset={cameraPreset}
            dockCollapsed={dockCollapsed}
            isMuted={isMuted}
            resolvedAuditCount={resolvedAuditIds.length}
            onChangeMode={handleChangeMode}
            onChangeCosting={(m) => {
              soundEngine.playSelect();
              setCostingMethod(m);
            }}
            onSelectCamera={handleSelectCamera}
            onTogglePlay={() => {
              soundEngine.playSelect();
              setIsPlaying((p) => !p);
            }}
            onStepNext={() => {
              setIsPlaying(false);
              advanceStep(true);
            }}
            onResetSim={handleResetSim}
            onToggleSpeed={() => {
              soundEngine.playSelect();
              setSimSpeed((s) => (s === 1 ? 2 : 1));
            }}
            onToggleDock={() => setDockCollapsed((c) => !c)}
            onToggleMute={handleToggleMute}
            onOpenLedger={() => {
              soundEngine.playSelect();
              setLedgerTab(mode === 'audit' ? 'kkp' : 'ledger');
              setLedgerOpen(true);
            }}
            onBackToTitle={() => {
              soundEngine.playSelect();
              setIsTitleScreen(true);
              setSelectedZoneId(null);
              setSelectedAuditCaseId(null);
              setCameraPreset('overview');
            }}
          />

          <InspectorDrawer
            mode={mode}
            selectedZoneId={selectedZoneId}
            selectedAuditCaseId={selectedAuditCaseId}
            skus={INITIAL_SKUS}
            resolvedAuditIds={resolvedAuditIds}
            onClose={() => {
              setSelectedZoneId(null);
              setSelectedAuditCaseId(null);
            }}
            onSelectAuditCase={handleSelectAuditCase}
            onResolveAuditCase={handleResolveAuditCase}
          />

          <AccountingModal
            isOpen={ledgerOpen}
            initialTab={ledgerTab}
            costingMethod={costingMethod}
            activeStep={activeStep}
            journals={journals}
            resolvedAuditIds={resolvedAuditIds}
            onClose={() => setLedgerOpen(false)}
            onSelectAuditCase={handleSelectAuditCase}
            onRestartAudit={() => {
              soundEngine.playSelect();
              setResolvedAuditIds([]);
              setLedgerOpen(false);
              setMode('audit');
            }}
          />
        </>
      )}
    </main>
  );
}
