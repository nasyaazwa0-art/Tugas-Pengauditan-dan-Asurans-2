import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { narrationEngine } from './audio/narrationEngine';
import { soundEngine } from './audio/soundEngine';
import { AuditChallengePanel, EXPECTED_ASSERTION } from './components/AuditChallengePanel';
import { AuditWalkthroughOverlay } from './components/AuditWalkthroughOverlay';
import { BottomControlDock } from './components/BottomControlDock';
import { CinematicPlayBar } from './components/CinematicPlayBar';
import { FinancialReportModal } from './components/FinancialReportModal';
import { ItemInspectorDrawer } from './components/ItemInspectorDrawer';
import { AppViewMode, TopBar } from './components/TopBar';
import {
  CameraPresetId,
  DIORAMA_ITEMS,
  FilterGroup,
  computeFinancialImpact,
} from './data/auditData';
import { CINEMATIC_TOUR_STAGES } from './data/cinematicTourData';
import { WALKTHROUGH_STEPS } from './data/walkthroughData';
import { DioramaEngine } from './three/DioramaEngine';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DioramaEngine | null>(null);

  const [activeView, setActiveView] = useState<AppViewMode>('walkthrough');
  const [walkthroughStep, setWalkthroughStep] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [appliedAjps, setAppliedAjps] = useState<number[]>([]);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [cameraMode, setCameraMode] = useState<'iso' | 'persp'>('iso');
  const [activeFilter, setActiveFilter] = useState<FilterGroup>('all');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Cinematic Play Tour State (10 Stages Auto-Zoom Process — ZERO per-frame React churn)
  const [tourPlaying, setTourPlaying] = useState(false);
  const [tourStageIndex, setTourStageIndex] = useState(0);
  const [stageStartedAtMs, setStageStartedAtMs] = useState(0);
  const [pausedElapsedMs, setPausedElapsedMs] = useState(0);
  const [stageDurationOverrideMs, setStageDurationOverrideMs] = useState<number | null>(null);
  const [tourSpeed, setTourSpeed] = useState<1 | 1.5>(1);
  const [narrationEnabled, setNarrationEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const stageAjpTriggeredRef = useRef(false);
  const spokenStageIdRef = useRef<string | null>(null);

  // Challenge Mode State (Uji Auditor 5 Misi)
  const [verifiedAnomalies, setVerifiedAnomalies] = useState<string[]>([]);
  const [challengeFeedback, setChallengeFeedback] = useState<{
    text: string;
    type: 'error' | 'success';
  } | null>(null);

  const selectedItem = useMemo(
    () => DIORAMA_ITEMS.find((i) => i.id === selectedItemId) ?? null,
    [selectedItemId],
  );

  const financialImpact = useMemo(
    () => computeFinancialImpact(appliedAjps),
    [appliedAjps],
  );

  // Subscribe to narration speaking status + clean up on unmount
  useEffect(() => {
    narrationEngine.setOnSpeakingChange(setIsSpeaking);
    return () => {
      narrationEngine.stop();
    };
  }, []);

  // Mount Three.js engine once outside React state churn
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new DioramaEngine(container, {
      onSelectItem: (itemId) => {
        setSelectedItemId(itemId);
        if (itemId) {
          const item = DIORAMA_ITEMS.find((x) => x.id === itemId);
          soundEngine.playSelectItem(item?.category === 'anomaly');
        }
      },
      onHoverItem: (itemId) => {
        setHoveredItemId(itemId);
      },
      onContextLostChange: (lost) => {
        setContextLost(lost);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync reactive props to Three.js engine imperatively
  useEffect(() => {
    engineRef.current?.setAppliedAjps(appliedAjps);
  }, [appliedAjps]);

  useEffect(() => {
    engineRef.current?.setExplodeFactor(explodeFactor);
  }, [explodeFactor]);

  useEffect(() => {
    engineRef.current?.setActiveFilter(activeFilter);
  }, [activeFilter]);

  useEffect(() => {
    engineRef.current?.setCameraMode(cameraMode);
  }, [cameraMode]);

  useEffect(() => {
    engineRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  const applyTourStage = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(CINEMATIC_TOUR_STAGES.length - 1, index));
    const stage = CINEMATIC_TOUR_STAGES[clamped];
    narrationEngine.stop();
    spokenStageIdRef.current = null;
    stageAjpTriggeredRef.current = false;
    setTourStageIndex(clamped);
    setPausedElapsedMs(0);
    setStageDurationOverrideMs(null);
    setStageStartedAtMs(performance.now());
    setExplodeFactor(stage.explode ?? 0);

    engineRef.current?.setCinematicDrift(true);

    if (stage.focusItemId) {
      setSelectedItemId(stage.focusItemId);
      engineRef.current?.focusItem(stage.focusItemId, {
        zoom: stage.zoom,
        azimuthDeg: stage.azimuthDeg,
        distanceScale: 1.18,
      });
    } else if (stage.presetId) {
      setSelectedItemId(null);
      setActivePreset(stage.presetId);
      engineRef.current?.setCameraPreset(stage.presetId, stage.zoom);
    }

    if (clamped === CINEMATIC_TOUR_STAGES.length - 1) {
      soundEngine.playVictoryFanfare();
    } else {
      soundEngine.playClick();
    }
  }, []);

  const startTourFromBeginning = useCallback(() => {
    narrationEngine.stop();
    spokenStageIdRef.current = null;
    setAppliedAjps([]);
    setActiveFilter('all');
    setActiveView('tour');
    setTourPlaying(true);
    applyTourStage(0);
  }, [applyTourStage]);

  const handleStopTour = useCallback(() => {
    narrationEngine.stop();
    spokenStageIdRef.current = null;
    soundEngine.playClick();
    setTourPlaying(false);
    setPausedElapsedMs(0);
    setStageDurationOverrideMs(null);
    engineRef.current?.setCinematicDrift(false);
    setExplodeFactor(0);
    setSelectedItemId(null);
    setActiveView('explore');
    setActivePreset('overview');
    engineRef.current?.setCameraPreset('overview');
  }, []);

  const handleTogglePlayButton = useCallback(() => {
    if (activeView === 'tour') {
      const currentStage = CINEMATIC_TOUR_STAGES[tourStageIndex];
      const effectiveDur = Math.max(currentStage?.durationMs ?? 0, stageDurationOverrideMs ?? 0);
      const isAtEnd =
        tourStageIndex === CINEMATIC_TOUR_STAGES.length - 1 &&
        !tourPlaying &&
        pausedElapsedMs >= effectiveDur;
      if (isAtEnd) {
        startTourFromBeginning();
      } else {
        soundEngine.playClick();
        if (tourPlaying) {
          const elapsed = pausedElapsedMs + (performance.now() - stageStartedAtMs) * tourSpeed;
          setPausedElapsedMs(Math.min(elapsed, effectiveDur));
          setTourPlaying(false);
          narrationEngine.pause();
          engineRef.current?.setCinematicDrift(false);
        } else {
          setStageStartedAtMs(performance.now());
          setTourPlaying(true);
          engineRef.current?.setCinematicDrift(true);
        }
      }
    } else {
      startTourFromBeginning();
    }
  }, [
    activeView,
    tourStageIndex,
    tourPlaying,
    pausedElapsedMs,
    stageDurationOverrideMs,
    stageStartedAtMs,
    tourSpeed,
    startTourFromBeginning,
  ]);

  // Keep latest speed & pausedElapsed readable without restarting active stage audio
  const tourSpeedRef = useRef(tourSpeed);
  tourSpeedRef.current = tourSpeed;
  const pausedElapsedRef = useRef(pausedElapsedMs);
  pausedElapsedRef.current = pausedElapsedMs;

  // Event-driven stage timer + Voice Narration Sync (strictly advances ONLY after voice finishes!)
  useEffect(() => {
    if (activeView !== 'tour' || !tourPlaying) {
      return;
    }
    const stage = CINEMATIC_TOUR_STAGES[tourStageIndex];
    if (!stage) return;

    const currentSpeed = tourSpeedRef.current;
    const elapsedAlready = pausedElapsedRef.current;

    // Prefetch next 2 stages' WAV audio in background for zero-gap transitions
    const next1 = CINEMATIC_TOUR_STAGES[tourStageIndex + 1];
    const next2 = CINEMATIC_TOUR_STAGES[tourStageIndex + 2];
    if (narrationEnabled && !muted) {
      if (next1) narrationEngine.prefetch(next1.narrationText);
      if (next2) narrationEngine.prefetch(next2.narrationText);
    }

    let cancelled = false;
    let timerDone = false;
    let voiceDone = false;

    const tryAdvance = () => {
      if (cancelled || !timerDone || !voiceDone) return;
      if (tourStageIndex < CINEMATIC_TOUR_STAGES.length - 1) {
        applyTourStage(tourStageIndex + 1);
      } else {
        setPausedElapsedMs(stage.durationMs);
        setTourPlaying(false);
        engineRef.current?.setCinematicDrift(false);
      }
    };

    // 1. Midpoint AJP Trigger (smoothly applies AJP #1..#5 mid-stage)
    let midpointTimer = 0;
    const midpointMs = stage.durationMs * 0.45;
    if (stage.applyAjpOnMidpoint !== undefined && !stageAjpTriggeredRef.current) {
      const ajpNum = stage.applyAjpOnMidpoint;
      const delayMid = Math.max(250, (midpointMs - elapsedAlready) / currentSpeed);
      midpointTimer = window.setTimeout(() => {
        if (cancelled || stageAjpTriggeredRef.current) return;
        stageAjpTriggeredRef.current = true;
        setAppliedAjps((curr) => (curr.includes(ajpNum) ? curr : [...curr, ajpNum]));
        soundEngine.playAjpToggle(true);
      }, delayMid);
    }

    // 2. Natural Indonesian Voice Narration — stage NEVER advances until voice completes
    const voiceActive = narrationEnabled && !muted;
    let safetyVoiceTimer = 0;
    const onVoiceComplete = () => {
      voiceDone = true;
      tryAdvance();
    };

    if (voiceActive) {
      const resumed =
        spokenStageIdRef.current === stage.id &&
        narrationEngine.isPaused() &&
        narrationEngine.resume(currentSpeed, onVoiceComplete);
      if (!resumed) {
        spokenStageIdRef.current = stage.id;
        void narrationEngine.speak(stage.narrationText, currentSpeed, {
          onDurationKnown: (effectiveMs) => {
            if (!cancelled) {
              setStageDurationOverrideMs(effectiveMs * currentSpeed);
            }
          },
          onComplete: onVoiceComplete,
        });
      }
      // Generous 60s safety ceiling only in case of hard network/browser lockup
      safetyVoiceTimer = window.setTimeout(() => {
        voiceDone = true;
        tryAdvance();
      }, 60000);
    } else {
      voiceDone = true;
    }

    // 3. Minimum visual zoom duration timer (if narration is off, drives advancement)
    const remainingMs = Math.max(200, (stage.durationMs - elapsedAlready) / currentSpeed);
    const stageTimer = window.setTimeout(() => {
      timerDone = true;
      tryAdvance();
    }, remainingMs);

    return () => {
      cancelled = true;
      window.clearTimeout(midpointTimer);
      window.clearTimeout(stageTimer);
      window.clearTimeout(safetyVoiceTimer);
    };
  }, [activeView, tourPlaying, tourStageIndex, narrationEnabled, muted, applyTourStage]);

  const handleWalkthroughStepChange = useCallback((nextIndex: number) => {
    const clamped = Math.max(0, Math.min(WALKTHROUGH_STEPS.length - 1, nextIndex));
    soundEngine.playClick();
    setWalkthroughStep(clamped);
    const step = WALKTHROUGH_STEPS[clamped];
    if (step.focusItemId) {
      setSelectedItemId(step.focusItemId);
      engineRef.current?.focusItem(step.focusItemId);
    } else if (step.presetId) {
      setSelectedItemId(null);
      setActivePreset(step.presetId);
      engineRef.current?.setCameraPreset(step.presetId);
    }
  }, []);

  // Global keyboard shortcuts (H = hide/show dock, Esc = close drawers/modals, Arrows = walkthrough/tour steps, Space = play/pause tour)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (activeView === 'tour') {
          handleStopTour();
        } else if (
          activeView === 'financials' ||
          activeView === 'conclusions' ||
          activeView === 'walkthrough'
        ) {
          setActiveView('explore');
        } else {
          setSelectedItemId(null);
        }
      } else if (activeView === 'walkthrough') {
        if (e.key === 'ArrowRight') {
          handleWalkthroughStepChange(walkthroughStep + 1);
        } else if (e.key === 'ArrowLeft') {
          handleWalkthroughStepChange(walkthroughStep - 1);
        }
      } else if (activeView === 'tour') {
        if (e.code === 'Space') {
          e.preventDefault();
          handleTogglePlayButton();
        } else if (e.key === 'ArrowRight' && tourStageIndex < CINEMATIC_TOUR_STAGES.length - 1) {
          applyTourStage(tourStageIndex + 1);
        } else if (e.key === 'ArrowLeft' && tourStageIndex > 0) {
          applyTourStage(tourStageIndex - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeView,
    walkthroughStep,
    tourStageIndex,
    handleWalkthroughStepChange,
    handleStopTour,
    handleTogglePlayButton,
    applyTourStage,
  ]);

  const handleSelectItem = useCallback((itemId: string | null) => {
    setSelectedItemId(itemId);
    if (itemId) {
      engineRef.current?.focusItem(itemId);
      const item = DIORAMA_ITEMS.find((x) => x.id === itemId);
      soundEngine.playSelectItem(item?.category === 'anomaly');
    }
  }, []);

  const handleSelectPreset = useCallback((preset: CameraPresetId) => {
    soundEngine.playClick();
    setActivePreset(preset);
    setSelectedItemId(null);
    engineRef.current?.setCameraPreset(preset);
  }, []);

  const handleToggleAjp = useCallback((ajpNumber: number) => {
    setAppliedAjps((prev) => {
      const exists = prev.includes(ajpNumber);
      const next = exists ? prev.filter((n) => n !== ajpNumber) : [...prev, ajpNumber];
      soundEngine.playAjpToggle(!exists);
      return next;
    });
  }, []);

  const handleApplyAllAjps = useCallback(() => {
    setAppliedAjps([1, 2, 3, 4, 5]);
    soundEngine.playAjpToggle(true);
  }, []);

  const handleResetAjps = useCallback(() => {
    setAppliedAjps([]);
    soundEngine.playAjpToggle(false);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      narrationEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleNarration = useCallback(() => {
    soundEngine.playClick();
    if (activeView === 'tour' && tourPlaying) {
      const currentStage = CINEMATIC_TOUR_STAGES[tourStageIndex];
      const elapsed = pausedElapsedMs + (performance.now() - stageStartedAtMs) * tourSpeed;
      setPausedElapsedMs(Math.min(elapsed, currentStage?.durationMs ?? elapsed));
      setStageStartedAtMs(performance.now());
    }
    setNarrationEnabled((prev) => {
      const next = !prev;
      narrationEngine.setEnabled(next);
      return next;
    });
  }, [activeView, tourPlaying, tourStageIndex, pausedElapsedMs, stageStartedAtMs, tourSpeed]);

  const handleCaptureScreenshot = useCallback(() => {
    if (!engineRef.current) return;
    soundEngine.playClick();
    const url = engineRef.current.exportScreenshot();
    const link = document.createElement('a');
    link.download = 'Diorama_Audit_3D_PT_NNU.png';
    link.href = url;
    link.click();
  }, []);

  const handleSubmitAssertion = useCallback(
    (anomalyId: string, chosenCode: string) => {
      const expected = EXPECTED_ASSERTION[anomalyId];
      const item = DIORAMA_ITEMS.find((i) => i.id === anomalyId);
      if (!item?.anomaly) return;

      if (chosenCode === expected) {
        const ajpNum = item.anomaly.ajpNumber;
        setAppliedAjps((prev) => (prev.includes(ajpNum) ? prev : [...prev, ajpNum]));
        setVerifiedAnomalies((prev) => {
          const next = prev.includes(anomalyId) ? prev : [...prev, anomalyId];
          if (next.length === 5) {
            soundEngine.playVictoryFanfare();
          } else {
            soundEngine.playAjpToggle(true);
          }
          return next;
        });
        setChallengeFeedback({
          text: `Tepat! ${item.anomaly.docNumber} melanggar ${item.anomaly.assertionShort}. AJP #${ajpNum} diaktifkan.`,
          type: 'success',
        });
      } else {
        soundEngine.playErrorBuzz();
        setChallengeFeedback({
          text: `Belum tepat untuk ${item.anomaly.docNumber}. Periksa kembali bukti dokumen & uraian temuan.`,
          type: 'error',
        });
      }
    },
    [],
  );

  const handleChangeView = useCallback(
    (view: AppViewMode) => {
      soundEngine.playClick();
      if (activeView === 'tour' && view !== 'tour') {
        narrationEngine.stop();
        setTourPlaying(false);
        setPausedElapsedMs(0);
        engineRef.current?.setCinematicDrift(false);
        setExplodeFactor(0);
      }
      setActiveView(view);
      if (view === 'challenge') {
        setActiveFilter('anomaly');
        setChallengeFeedback(null);
      } else if (view === 'walkthrough') {
        setActiveFilter('all');
        handleWalkthroughStepChange(walkthroughStep);
      } else if (view === 'tour') {
        startTourFromBeginning();
      }
    },
    [activeView, walkthroughStep, handleWalkthroughStepChange, startTourFromBeginning],
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#e8edf2]">
      {/* Isolated Full-Bleed Three.js Mount Container */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full"
        aria-label="Kanvas Diorama 3D Isometrik PT Nusantara Niaga Utama"
      />

      {/* Zero-Re-Render Projected 3D Pin Overlay */}
      <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden">
        {DIORAMA_ITEMS.map((item) => {
          const isSelected = item.id === selectedItemId;
          const isHovered = item.id === hoveredItemId;
          const isAjpDone =
            item.anomaly !== undefined && appliedAjps.includes(item.anomaly.ajpNumber);

          return (
            <button
              key={item.id}
              type="button"
              ref={(el) => engineRef.current?.registerLabelElement(item.id, el)}
              onClick={() => handleSelectItem(item.id)}
              style={{ opacity: 0, willChange: 'transform, opacity' }}
              className={`absolute top-0 left-0 px-2 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap shadow-xs transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 z-30'
                  : isHovered
                    ? 'bg-white text-slate-900 border-slate-900 z-20'
                    : isAjpDone
                      ? 'bg-emerald-50/95 text-emerald-900 border-emerald-500/50'
                      : 'bg-white/92 text-slate-800 border-slate-900/15 hover:border-slate-900/40'
              }`}
            >
              <span className="font-mono-num">{item.shortTag}</span>
              {isAjpDone && <span className="ml-1 text-emerald-700 font-bold">✓</span>}
            </button>
          );
        })}
      </div>

      {/* Top Navigation & Live KPI Strip */}
      <TopBar
        activeView={activeView}
        onChangeView={handleChangeView}
        isTourPlaying={tourPlaying}
        onTogglePlayTour={handleTogglePlayButton}
        appliedAjpsCount={appliedAjps.length}
        labaBersih={financialImpact.labaBersihAfter}
        totalAset={financialImpact.totalAsetAfter}
        muted={muted}
        onToggleMute={handleToggleMute}
        onCaptureScreenshot={handleCaptureScreenshot}
      />

      {/* Right-Edge Object Inspector (only when item clicked in Explore/Walkthrough/Tour/Challenge) */}
      {activeView !== 'financials' && activeView !== 'conclusions' && (
        <ItemInspectorDrawer
          item={selectedItem}
          appliedAjps={appliedAjps}
          onToggleAjp={handleToggleAjp}
          onSelectItem={(id) => handleSelectItem(id)}
          onClose={() => setSelectedItemId(null)}
        />
      )}

      {/* Left-Edge Cinematic Auto-Zoom Process Tour Bar */}
      {activeView === 'tour' && (
        <CinematicPlayBar
          stageIndex={tourStageIndex}
          isPlaying={tourPlaying}
          speed={tourSpeed}
          stageStartedAtMs={stageStartedAtMs}
          pausedElapsedMs={pausedElapsedMs}
          stageDurationOverrideMs={stageDurationOverrideMs}
          appliedAjps={appliedAjps}
          narrationEnabled={narrationEnabled}
          isSpeaking={isSpeaking}
          muted={muted}
          onToggleNarration={handleToggleNarration}
          onTogglePlay={handleTogglePlayButton}
          onStop={handleStopTour}
          onRestart={startTourFromBeginning}
          onPrevStage={() => applyTourStage(tourStageIndex - 1)}
          onNextStage={() => applyTourStage(tourStageIndex + 1)}
          onJumpStage={(idx) => {
            applyTourStage(idx);
          }}
          onToggleSpeed={() => {
            soundEngine.playClick();
            const nextSpeed: 1 | 1.5 = tourSpeed === 1 ? 1.5 : 1;
            narrationEngine.setSpeed(nextSpeed);
            if (tourPlaying) {
              const currentStage = CINEMATIC_TOUR_STAGES[tourStageIndex];
              const effectiveDur = Math.max(
                currentStage?.durationMs ?? 0,
                stageDurationOverrideMs ?? 0,
              );
              const elapsed = pausedElapsedMs + (performance.now() - stageStartedAtMs) * tourSpeed;
              setPausedElapsedMs(Math.min(elapsed, effectiveDur));
              setStageStartedAtMs(performance.now());
            }
            setTourSpeed(nextSpeed);
          }}
        />
      )}

      {/* Left-Edge Audit Walkthrough Guide Overlay */}
      {activeView === 'walkthrough' && (
        <AuditWalkthroughOverlay
          currentStepIndex={walkthroughStep}
          appliedAjps={appliedAjps}
          onStepChange={handleWalkthroughStepChange}
          onToggleAjp={handleToggleAjp}
          onApplyAllAjps={handleApplyAllAjps}
          onStartPlayTour={startTourFromBeginning}
          onClose={() => {
            setActiveView('explore');
            setSelectedItemId(null);
            engineRef.current?.setCameraPreset('overview');
            setActivePreset('overview');
          }}
        />
      )}

      {/* Left-Edge Challenge Panel when in Audit Challenge Mode */}
      {activeView === 'challenge' && (
        <AuditChallengePanel
          selectedItemId={selectedItemId}
          verifiedAnomalies={verifiedAnomalies}
          feedbackMsg={challengeFeedback}
          onFocusItem={(id) => handleSelectItem(id)}
          onSubmitAssertion={handleSubmitAssertion}
          onExitChallenge={() => {
            setActiveView('explore');
            setActiveFilter('all');
          }}
        />
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <BottomControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((v) => !v)}
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
        cameraMode={cameraMode}
        onChangeCameraMode={(m) => {
          soundEngine.playClick();
          setCameraMode(m);
        }}
        activeFilter={activeFilter}
        onChangeFilter={(f) => {
          soundEngine.playClick();
          setActiveFilter(f);
        }}
        explodeFactor={explodeFactor}
        onChangeExplode={setExplodeFactor}
        autoRotate={autoRotate}
        onToggleAutoRotate={() => {
          soundEngine.playClick();
          setAutoRotate((v) => !v);
        }}
        allAjpsApplied={appliedAjps.length === 5}
        onApplyAllAjps={handleApplyAllAjps}
        onResetAjps={handleResetAjps}
      />

      {/* Financial Statements, 5 AJPs, Control Risk & Conclusions Modal */}
      {(activeView === 'financials' || activeView === 'conclusions') && (
        <FinancialReportModal
          mode={activeView}
          appliedAjps={appliedAjps}
          onToggleAjp={handleToggleAjp}
          onApplyAll={handleApplyAllAjps}
          onResetAll={handleResetAjps}
          onFocusItem={(id) => {
            setActiveView('explore');
            handleSelectItem(id);
          }}
          onClose={() => setActiveView('explore')}
        />
      )}

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-100/95 p-6">
          <div className="max-w-md bg-white border border-slate-200 rounded-xl p-6 text-center shadow-lg">
            <h2 className="font-display text-base font-bold text-slate-900">
              Konteks WebGL Terhenti Sementara
            </h2>
            <p className="text-xs text-slate-600 mt-2">
              Peramban Anda sedang memulihkan akselerasi grafis 3D untuk Diorama Audit PT NNU.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
