import React, { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import {
  Activity,
  AlertTriangle,
  BellRing,
  Camera,
  Flame,
  Footprints,
  MousePointer,
  Play,
  RotateCcw,
  Settings,
  Smartphone,
  Zap,
} from 'lucide-react';
import { ActivityRings } from './components/ActivityRings';
import { SetupDrawer } from './components/SetupDrawer';
import { useMotionDetector } from './hooks/useMotionDetector';
import { SensorSource, TimelineSample } from './types/fitness';

function formatLiveDate(): string {
  const now = new Date();
  const weekday = now.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
  const month = now.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const day = now.getDate();
  return `${weekday}, ${month} ${day}`;
}

function formatRelativeSeconds(ts: number): string {
  const sec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (sec < 2) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  return `${Math.floor(sec / 60)}m ago`;
}

interface SparkBucket {
  energy: number;
  isIdle: boolean;
}

// Collapse the 60 one-second timeline samples into 12 five-second bars for the Step Count card.
function buildSparkBuckets(timeline: TimelineSample[]): SparkBucket[] {
  const BUCKET_COUNT = 12;
  const SAMPLES_PER_BUCKET = 5;
  return Array.from({ length: BUCKET_COUNT }, (_, bucketIdx) => {
    const slice = timeline.slice(
      bucketIdx * SAMPLES_PER_BUCKET,
      (bucketIdx + 1) * SAMPLES_PER_BUCKET
    );
    if (slice.length === 0) return { energy: 0, isIdle: false };
    const energy = slice.reduce((sum, sample) => sum + sample.energy, 0) / slice.length;
    const idleSamples = slice.filter((sample) => sample.isIdle).length;
    return { energy, isIdle: idleSamples * 2 > slice.length };
  });
}

function getBarColor(energy: number, isIdle: boolean): string {
  if (isIdle) return '#FA114F';
  if (energy >= 12) return '#92E82A';
  return '#3A3A3C';
}

export function App() {
  const {
    metrics,
    settings,
    setSettings,
    setSource,
    motionEnergy,
    stillnessSec,
    isIdle,
    isPaused,
    togglePaused,
    isHoldingMove,
    setIsHoldingMove,
    sensorStatus,
    sensorError,
    isWebcamReady,
    accelPermissionNeeded,
    requestAccelerometerPermission,
    alertFeed,
    alertsSentCount,
    timeline,
    webcamVideoRef,
    webcamPreviewCanvasRef,
    simulateBurst,
    forceIdle,
    resetRings,
    toggleBrowserNotifications,
  } = useMotionDetector();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'demo' | 'alerts'>('summary');
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 960px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Keyboard shortcuts: Space (hold to move), I (force idle), R (reset)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          setIsHoldingMove(true);
        }
      } else if (e.code === 'KeyI' && !e.repeat) {
        e.preventDefault();
        forceIdle();
      } else if (e.code === 'KeyR' && !e.repeat) {
        e.preventDefault();
        resetRings();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setIsHoldingMove(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [setIsHoldingMove, forceIdle, resetRings]);

  const moveProgress = metrics.moveKcal / metrics.moveGoal;
  const exerciseProgress = metrics.exerciseMin / metrics.exerciseGoal;
  const standProgress = metrics.standHrs / metrics.standGoal;

  const sensorOptions: Array<{ id: SensorSource; label: string; icon: React.ReactNode }> = [
    { id: 'pointer', label: 'Mouse', icon: <MousePointer size={13} /> },
    { id: 'webcam', label: 'Cam', icon: <Camera size={13} /> },
    { id: 'accelerometer', label: 'Accel', icon: <Smartphone size={13} /> },
  ];

  const scrollToSection = (sectionId: string, tab: 'summary' | 'demo' | 'alerts') => {
    setActiveTab(tab);
    const el = document.getElementById(sectionId);
    if (el) {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const activeSecondsLast60 = timeline.filter((s) => s.energy >= 12).length;
  const stepSparkBuckets = React.useMemo(() => buildSparkBuckets(timeline), [timeline]);

  return (
    <div className="app-shell">
      <Toaster
        position={isDesktop ? 'bottom-right' : 'top-center'}
        visibleToasts={5}
        expand={false}
        gap={10}
        toastOptions={{
          style: {
            background: 'transparent',
            border: 'none',
            boxShadow: 'none',
            padding: 0,
          },
        }}
      />

      {/* Hidden video element for webcam optical flow */}
      <video
        ref={webcamVideoRef}
        playsInline
        muted
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
      />

      <div className="app-container">
        {/* Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '16px',
            marginBottom: '18px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                color: '#8E8E93',
                marginBottom: '4px',
              }}
            >
              {formatLiveDate()}
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: '34px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                lineHeight: 1.12,
              }}
            >
              Summary
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={togglePaused}
              aria-pressed={isPaused}
              title={isPaused ? 'Resume live motion tracking' : 'Pause live motion tracking'}
              className="btn-tactile btn-surface status-pill-hig"
              style={{
                border: isPaused
                  ? '1px solid rgba(255, 214, 10, 0.45)'
                  : isIdle
                  ? '1px solid rgba(255, 107, 142, 0.5)'
                  : '1px solid var(--border-hairline)',
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: isPaused ? '#FFD60A' : isIdle ? '#FF6B8E' : '#92E82A',
                }}
              />
              <span>{isPaused ? 'Paused' : isIdle ? 'Idle' : 'Live'}</span>
              <span className="desktop-only" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                {isPaused ? 'Tracking paused' : sensorStatus}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="btn-tactile btn-surface icon-btn-hig"
              aria-label="Open Motion Demo Setup"
            >
              <Settings size={18} />
            </button>
          </div>
        </header>

        {/* Main Grid */}
        <main className="summary-grid">
          {/* Left Column: Hero Activity Rings + 60s Timeline */}
          <div className="col-left">
            <section id="section-summary" className="fitness-card" style={{ padding: '20px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '16px',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700, letterSpacing: '-0.01em' }}>
                  Activity Rings
                </h2>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: isPaused ? '#FFD60A' : isIdle ? 'var(--ring-move-text)' : '#92E82A',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  {isPaused ? (
                    <>
                      <Activity size={13} />
                      Paused
                    </>
                  ) : isIdle ? (
                    <>
                      <AlertTriangle size={13} />
                      Still {stillnessSec.toFixed(1)}s
                    </>
                  ) : (
                    <>
                      <Activity size={13} />
                      Energy {motionEnergy}%
                    </>
                  )}
                </span>
              </div>

              <div className="rings-card-body">
                <div className="rings-svg-wrap">
                  <ActivityRings
                    moveProgress={moveProgress}
                    exerciseProgress={exerciseProgress}
                    standProgress={standProgress}
                  />
                </div>

                <div className="rings-metrics-list">
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: '#AEAEB2' }}>Move</div>
                    <div
                      className="tabular-nums"
                      style={{ fontSize: '22px', fontWeight: 700, color: '#FA114F', lineHeight: 1.15 }}
                    >
                      {Math.round(metrics.moveKcal)}/{metrics.moveGoal}
                      <span style={{ fontSize: '12px', fontWeight: 600, marginLeft: '4px' }}>KCAL</span>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: '#AEAEB2' }}>Exercise</div>
                    <div
                      className="tabular-nums"
                      style={{ fontSize: '22px', fontWeight: 700, color: '#92E82A', lineHeight: 1.15 }}
                    >
                      {Math.round(metrics.exerciseMin)}/{metrics.exerciseGoal}
                      <span style={{ fontSize: '12px', fontWeight: 600, marginLeft: '4px' }}>MIN</span>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: '#AEAEB2' }}>Stand</div>
                    <div
                      className="tabular-nums"
                      style={{ fontSize: '22px', fontWeight: 700, color: '#00D5FF', lineHeight: 1.15 }}
                    >
                      {metrics.standHrs}/{metrics.standGoal}
                      <span style={{ fontSize: '12px', fontWeight: 600, marginLeft: '4px' }}>HRS</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 60-Second Motion Timeline */}
            <section className="fitness-card" style={{ padding: '18px 20px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '14px',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 600 }}>
                  Activity Timeline (Last 60s)
                </h2>
                <div
                  className="tabular-nums"
                  style={{ fontSize: '12px', color: '#AEAEB2', display: 'flex', gap: '12px' }}
                >
                  <span>
                    Active: <strong style={{ color: '#FFFFFF' }}>{activeSecondsLast60}s</strong>
                  </span>
                  <span>
                    Alerts: <strong style={{ color: 'var(--ring-move-text)' }}>{alertsSentCount}</strong>
                  </span>
                </div>
              </div>

              <div
                role="img"
                aria-label="60-second motion intensity timeline"
                style={{
                  height: '68px',
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: '3px',
                  paddingTop: '8px',
                  borderBottom: '1px solid var(--border-hairline)',
                  paddingBottom: '6px',
                }}
              >
                {timeline.map((sample, idx) => {
                  const scaleY = Math.max(0.08, Math.min(1, sample.energy / 100));
                  return (
                    <div
                      // Slot-index key keeps the 60 DOM nodes stable so each tick interpolates
                      // from the previous sample instead of snapping to a freshly mounted node.
                      key={idx}
                      className="timeline-bar"
                      style={{
                        transform: `scaleY(${scaleY})`,
                        backgroundColor: getBarColor(sample.energy, sample.isIdle),
                      }}
                    />
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Live Motion Detector, 2-up Steps/Distance, Alert Feed */}
          <div className="col-right">
            {/* Live Motion Detector Panel */}
            <section id="section-demo" className="fitness-card" style={{ padding: '18px 20px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginBottom: '14px',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 600 }}>Live Motion Sensor</h2>
                <div className="segmented-control" role="group" aria-label="Motion sensor source">
                  {sensorOptions.map((opt) => {
                    const active = settings.source === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSource(opt.id)}
                        className="btn-tactile segmented-item"
                      >
                        {opt.icon}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {settings.source === 'webcam' && settings.showWebcamPreview && !sensorError && (
                <div
                  style={{
                    position: 'relative',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    backgroundColor: '#000000',
                    border: '1px solid var(--border-hairline)',
                    marginBottom: '14px',
                    aspectRatio: '16 / 9',
                  }}
                >
                  <canvas
                    ref={webcamPreviewCanvasRef}
                    width={320}
                    height={180}
                    aria-label="Webcam preview"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      opacity: isWebcamReady ? 1 : 0,
                    }}
                  />
                  {!isWebcamReady && (
                    <div
                      role="status"
                      aria-live="polite"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        backgroundColor: '#000000',
                        color: '#AEAEB2',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    >
                      <span className="camera-loader" aria-hidden="true" />
                      <span>Initializing camera…</span>
                    </div>
                  )}
                  {isWebcamReady && (
                    <div
                      style={{
                        position: 'absolute',
                        left: '10px',
                        bottom: '10px',
                        padding: '4px 8px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(0,0,0,0.72)',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#92E82A',
                      }}
                    >
                      Optical Flow Active
                    </div>
                  )}
                </div>
              )}

              {accelPermissionNeeded && settings.source === 'accelerometer' && (
                <button
                  type="button"
                  onClick={requestAccelerometerPermission}
                  className="btn-tactile btn-accent-exercise"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: '#92E82A',
                    color: '#000000',
                    fontSize: '13px',
                    fontWeight: 700,
                    marginBottom: '12px',
                  }}
                >
                  Enable iPhone Motion Permission
                </button>
              )}

              {sensorError && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(250, 17, 79, 0.14)',
                    border: '1px solid rgba(250, 17, 79, 0.35)',
                    color: '#FF3B6B',
                    fontSize: '12px',
                    marginBottom: '12px',
                  }}
                >
                  {sensorError} — You can still use Hold to Move or switch to Pointer.
                </div>
              )}

              {/* Energy & Stillness Meters */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' }}>
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ color: '#AEAEB2' }}>Motion Energy</span>
                    <span className="tabular-nums" style={{ fontWeight: 600, color: '#FFFFFF' }}>
                      {motionEnergy}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: '8px',
                      borderRadius: '9999px',
                      backgroundColor: '#2C2C2E',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      className="energy-bar-fill"
                      style={{
                        width: '100%',
                        height: '100%',
                        transform: `scaleX(${Math.max(0.02, motionEnergy / 100)})`,
                        backgroundColor: isIdle ? '#FA114F' : '#92E82A',
                        borderRadius: '9999px',
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: '#AEAEB2' }}>Stillness Timer</span>
                  <span
                    className="tabular-nums"
                    style={{
                      fontWeight: 600,
                      color:
                        stillnessSec >= settings.stillnessThresholdSec
                          ? 'var(--ring-move-text)'
                          : stillnessSec > 1.2
                          ? '#FFD60A'
                          : '#92E82A',
                    }}
                  >
                    {stillnessSec.toFixed(1)}s / {settings.stillnessThresholdSec.toFixed(1)}s
                  </span>
                </div>
              </div>

              {/* Demo Trigger Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  onPointerDown={() => setIsHoldingMove(true)}
                  onPointerUp={() => setIsHoldingMove(false)}
                  onPointerLeave={() => setIsHoldingMove(false)}
                  onPointerCancel={() => setIsHoldingMove(false)}
                  className="btn-tactile btn-accent-exercise"
                  style={{
                    padding: '11px 12px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: isHoldingMove ? '#B4FF39' : '#92E82A',
                    color: '#000000',
                    fontSize: '13px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <Play size={14} fill="#000000" />
                  {isHoldingMove ? 'Moving...' : 'Hold to Move'}
                </button>

                <button
                  type="button"
                  onClick={forceIdle}
                  className="btn-tactile btn-surface"
                  style={{
                    padding: '11px 12px',
                    borderRadius: '12px',
                    border: '1px solid rgba(255, 107, 142, 0.45)',
                    backgroundColor: 'rgba(250, 17, 79, 0.16)',
                    color: '#FF6B8E',
                    fontSize: '13px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <BellRing size={14} />
                  Force Idle
                </button>

                <button
                  type="button"
                  onClick={simulateBurst}
                  className="btn-tactile btn-surface"
                  style={{
                    padding: '10px 12px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: '#2C2C2E',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <Zap size={14} color="#00D5FF" />
                  Simulate Burst
                </button>

                <button
                  type="button"
                  onClick={resetRings}
                  className="btn-tactile btn-surface"
                  style={{
                    padding: '10px 12px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: '#2C2C2E',
                    color: 'rgba(235, 235, 245, 0.85)',
                    fontSize: '13px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <RotateCcw size={14} />
                  Reset Rings
                </button>
              </div>

              <div
                className="desktop-only"
                style={{
                  marginTop: '12px',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--border-hairline)',
                  fontSize: '11px',
                  color: '#8E8E93',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>
                  <kbd className="kbd-cap">Space</kbd>Hold to move
                </span>
                <span>
                  <kbd className="kbd-cap">I</kbd>Force idle
                </span>
                <span>
                  <kbd className="kbd-cap">R</kbd>Reset
                </span>
              </div>
            </section>

            {/* 2-Up Step Count & Step Distance Cards */}
            <div className="two-up-grid">
              <section className="fitness-card" style={{ padding: '16px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '6px',
                  }}
                >
                  <span style={{ fontSize: '14px', fontWeight: 600 }}>Step Count</span>
                </div>
                <div style={{ fontSize: '12px', color: '#8E8E93', marginBottom: '4px' }}>Today</div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: '26px', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.1 }}
                >
                  {Math.round(metrics.steps).toLocaleString()}
                </div>
                <div
                  role="img"
                  aria-label="Motion energy over the last 60 seconds in 5-second buckets"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: '3px',
                    height: '24px',
                    marginTop: '12px',
                  }}
                >
                  {stepSparkBuckets.map((bucket, i) => (
                    <div
                      key={i}
                      className="spark-bar"
                      style={{
                        transform: `scaleY(${Math.max(0.08, Math.min(1, bucket.energy / 100))})`,
                        backgroundColor: getBarColor(bucket.energy, bucket.isIdle),
                      }}
                    />
                  ))}
                </div>
              </section>

              <section className="fitness-card" style={{ padding: '16px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '6px',
                  }}
                >
                  <span style={{ fontSize: '14px', fontWeight: 600 }}>Step Distance</span>
                </div>
                <div style={{ fontSize: '12px', color: '#8E8E93', marginBottom: '4px' }}>Today</div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: '26px', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.1 }}
                >
                  {metrics.distanceKm.toFixed(2)}
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#AEAEB2', marginLeft: '4px' }}>
                    KM
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginTop: '16px',
                    fontSize: '12px',
                    color: '#00D5FF',
                    fontWeight: 600,
                  }}
                >
                  <Footprints size={14} />
                  <span>Live pace</span>
                </div>
              </section>
            </div>

            {/* Notification Feed */}
            <section id="section-alerts" className="fitness-card" style={{ padding: '16px 20px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '10px',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>Notification Feed</h2>
                <span className="tabular-nums" style={{ fontSize: '12px', color: '#8E8E93' }}>
                  {alertsSentCount} sent
                </span>
              </div>

              {alertFeed.length === 0 ? (
                <div style={{ fontSize: '13px', color: '#8E8E93', padding: '6px 0' }}>
                  Stay still for {settings.stillnessThresholdSec.toFixed(1)}s or press Force Idle to
                  trigger stacked Keep Moving alerts.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {alertFeed.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        paddingTop: '8px',
                        borderTop: '1px solid var(--border-hairline)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <Flame
                          size={14}
                          color={item.type === 'stillness' ? '#FA114F' : '#92E82A'}
                          style={{ flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '13px',
                              fontWeight: 600,
                              color: item.type === 'stillness' ? '#FFFFFF' : '#92E82A',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.title}
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: '#8E8E93',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <span
                        className="tabular-nums"
                        style={{ fontSize: '11px', color: '#8E8E93', flexShrink: 0 }}
                      >
                        {formatRelativeSeconds(item.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </main>
      </div>

      {/* Mobile Floating Liquid Glass Tab Bar with scroll-edge fade */}
      <div className="mobile-tab-scrim" aria-hidden="true" />
      <nav className="mobile-tab-bar" aria-label="Primary">
        <button
          type="button"
          aria-current={activeTab === 'summary' ? 'page' : undefined}
          onClick={() => scrollToSection('section-summary', 'summary')}
          className="btn-tactile mobile-tab-item"
          style={{ color: activeTab === 'summary' ? '#92E82A' : 'var(--text-secondary)' }}
        >
          <Activity size={20} />
          <span>Summary</span>
        </button>

        <button
          type="button"
          aria-current={activeTab === 'demo' ? 'page' : undefined}
          onClick={() => scrollToSection('section-demo', 'demo')}
          className="btn-tactile mobile-tab-item"
          style={{ color: activeTab === 'demo' ? '#FFFFFF' : 'var(--text-secondary)' }}
        >
          <Zap size={20} />
          <span>Sensor</span>
        </button>

        <button
          type="button"
          aria-current={activeTab === 'alerts' ? 'page' : undefined}
          onClick={() => scrollToSection('section-alerts', 'alerts')}
          className="btn-tactile mobile-tab-item"
          style={{ color: activeTab === 'alerts' ? '#FF4D79' : 'var(--text-secondary)' }}
        >
          <BellRing size={20} />
          <span>Alerts</span>
        </button>
      </nav>

      <SetupDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        settings={settings}
        onSourceChange={setSource}
        onUpdateSettings={setSettings}
        onToggleBrowserNotifications={toggleBrowserNotifications}
        onResetRings={resetRings}
      />
    </div>
  );
}

export default App;
