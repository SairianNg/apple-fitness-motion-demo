import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertLogItem,
  MotionSettings,
  RingMetrics,
  SensorSource,
  TimelineSample,
} from '../types/fitness';
import { FitnessNotification } from '../components/FitnessNotification';
import { playResumeChime, playStillnessChime } from '../utils/audio';

const INITIAL_METRICS: RingMetrics = {
  moveKcal: 142,
  moveGoal: 400,
  exerciseMin: 11,
  exerciseGoal: 30,
  standHrs: 5,
  standGoal: 12,
  steps: 2480,
  distanceKm: 1.84,
};

const INITIAL_SETTINGS: MotionSettings = {
  source: 'pointer',
  sensitivity: 55,
  stillnessThresholdSec: 3.5,
  soundEnabled: false,
  browserNotificationsEnabled: false,
  showWebcamPreview: true,
};

const STILLNESS_REPEAT_INTERVAL_MS = 1150;

const STILLNESS_MESSAGES = [
  {
    title: 'Keep moving!',
    subtitle: 'No motion detected — your Move ring is waiting.',
  },
  {
    title: 'Keep moving!',
    subtitle: 'Stillness alert: shake your phone or wave to close your rings.',
  },
  {
    title: 'Time to stand up and move!',
    subtitle: 'You have been still. A quick burst will get you back on track.',
  },
  {
    title: 'Keep moving!',
    subtitle: 'Your Exercise ring needs a little momentum right now.',
  },
  {
    title: "Don't stop now — keep moving!",
    subtitle: 'Motion dropped below threshold. Keep the streak alive.',
  },
];

function createInitialTimeline(): TimelineSample[] {
  const now = Date.now();
  return Array.from({ length: 60 }, (_, idx) => ({
    t: now - (59 - idx) * 1000,
    energy: idx > 52 ? 18 + (idx % 4) * 8 : 6 + (idx % 5) * 4,
    isIdle: false,
  }));
}

export function useMotionDetector() {
  const [metrics, setMetrics] = useState<RingMetrics>(INITIAL_METRICS);
  const [settings, setSettings] = useState<MotionSettings>(INITIAL_SETTINGS);
  const [motionEnergy, setMotionEnergy] = useState<number>(0);
  const [stillnessSec, setStillnessSec] = useState<number>(0);
  const [isIdle, setIsIdle] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isHoldingMove, setIsHoldingMove] = useState<boolean>(false);
  const [sensorStatus, setSensorStatus] = useState<string>('Pointer & keyboard active');
  const [sensorError, setSensorError] = useState<string | null>(null);
  const [accelPermissionNeeded, setAccelPermissionNeeded] = useState<boolean>(false);
  // False while the webcam stream is starting; flips true once the first mirrored frame hits the preview canvas.
  const [isWebcamReady, setIsWebcamReady] = useState<boolean>(false);
  const [alertFeed, setAlertFeed] = useState<AlertLogItem[]>([]);
  const [alertsSentCount, setAlertsSentCount] = useState<number>(0);
  const [timeline, setTimeline] = useState<TimelineSample[]>(createInitialTimeline);

  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);
  const webcamPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const isHoldingRef = useRef(isHoldingMove);
  isHoldingRef.current = isHoldingMove;

  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  const rawImpulseRef = useRef<number>(0);
  const energyRef = useRef<number>(0);
  const lastMotionTimeRef = useRef<number>(Date.now());
  const wasIdleRef = useRef<boolean>(false);
  const lastToastTimeRef = useRef<number>(0);
  const escalationRef = useRef<number>(0);
  const lastTimelineSampleRef = useRef<number>(Date.now());
  const activeStandBucketRef = useRef<number>(0);

  const addMotionImpulse = useCallback((amount: number) => {
    rawImpulseRef.current = Math.min(100, rawImpulseRef.current + amount);
  }, []);

  const triggerStillnessToast = useCallback((currentStillness: number) => {
    const level = escalationRef.current;
    const msg = STILLNESS_MESSAGES[level % STILLNESS_MESSAGES.length];
    const detail =
      level === 0
        ? `No motion detected for ${currentStillness.toFixed(1)}s.`
        : `${msg.subtitle} (${currentStillness.toFixed(0)}s still)`;

    escalationRef.current += 1;
    setAlertsSentCount((c) => c + 1);

    const logItem: AlertLogItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: msg.title,
      subtitle: detail,
      timestamp: Date.now(),
      type: 'stillness',
    };
    setAlertFeed((prev) => [logItem, ...prev].slice(0, 12));

    toast.custom(
      (id) => (
        <FitnessNotification
          title={msg.title}
          subtitle={detail}
          variant="stillness"
          onDismiss={() => toast.dismiss(id)}
        />
      ),
      { duration: 6500 }
    );

    if (settingsRef.current.soundEnabled) {
      playStillnessChime(level);
    }

    if (
      settingsRef.current.browserNotificationsEnabled &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(msg.title, { body: detail });
      } catch {
        // Ignore browser notification errors
      }
    }
  }, []);

  useEffect(() => {
    let lastTick = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const dt = Math.min(0.5, (now - lastTick) / 1000);
      lastTick = now;

      if (document.hidden || isPausedRef.current) {
        lastMotionTimeRef.current = now;
        return;
      }

      if (isHoldingRef.current) {
        rawImpulseRef.current = Math.max(rawImpulseRef.current, 78);
      }

      const targetEnergy = rawImpulseRef.current;
      rawImpulseRef.current = Math.max(0, rawImpulseRef.current - dt * 115);

      const nextEnergy =
        targetEnergy > energyRef.current
          ? energyRef.current + (targetEnergy - energyRef.current) * 0.45
          : Math.max(0, energyRef.current - dt * 42);

      energyRef.current = nextEnergy;
      setMotionEnergy(Math.round(nextEnergy));

      const motionThreshold = Math.max(6, 36 - settingsRef.current.sensitivity * 0.3);
      const isMoving = nextEnergy >= motionThreshold;

      if (isMoving) {
        lastMotionTimeRef.current = now;
        setStillnessSec(0);

        if (wasIdleRef.current) {
          wasIdleRef.current = false;
          setIsIdle(false);
          escalationRef.current = 0;

          toast.dismiss();
          toast.custom(
            (id) => (
              <FitnessNotification
                title="Back in motion!"
                subtitle="Motion detected — rings are advancing."
                variant="resumed"
                onDismiss={() => toast.dismiss(id)}
              />
            ),
            { duration: 2400 }
          );

          setAlertFeed((prev) =>
            [
              {
                id: `${now}-resumed`,
                title: 'Back in motion!',
                subtitle: 'Motion detected — stillness timer cleared.',
                timestamp: now,
                type: 'resumed' as const,
              },
              ...prev,
            ].slice(0, 12)
          );

          if (settingsRef.current.soundEnabled) {
            playResumeChime();
          }
        }

        // 4x real-time pace: ~10 kcal/min real -> 40 kcal/min (0.67/s), 4x exercise minutes (4/60 min/s), ~110 steps/min real -> ~7.3/s
        const TIME_SCALE = 4;
        const intensity = Math.min(1.5, nextEnergy / 55);
        activeStandBucketRef.current += dt * intensity;

        setMetrics((prev) => {
          const addedKcal = dt * (0.165 * TIME_SCALE) * intensity;
          const addedMin = dt * (TIME_SCALE / 60) * intensity;
          const addedSteps = dt * (1.8 * TIME_SCALE) * intensity;
          const standBump = activeStandBucketRef.current >= 45 ? 1 : 0;
          if (standBump > 0) {
            activeStandBucketRef.current = 0;
          }
          const nextSteps = prev.steps + addedSteps;
          return {
            ...prev,
            moveKcal: prev.moveKcal + addedKcal,
            exerciseMin: prev.exerciseMin + addedMin,
            standHrs: Math.min(24, prev.standHrs + standBump),
            steps: nextSteps,
            distanceKm: Number((nextSteps * 0.00074).toFixed(2)),
          };
        });
      } else {
        const elapsedStill = (now - lastMotionTimeRef.current) / 1000;
        setStillnessSec(elapsedStill);

        if (elapsedStill >= settingsRef.current.stillnessThresholdSec) {
          if (!wasIdleRef.current) {
            wasIdleRef.current = true;
            setIsIdle(true);
            lastToastTimeRef.current = now;
            triggerStillnessToast(elapsedStill);
          } else if (now - lastToastTimeRef.current >= STILLNESS_REPEAT_INTERVAL_MS) {
            // 1.15s cadence lets the "Keep moving!" stack build quickly during live demos
            lastToastTimeRef.current = now;
            triggerStillnessToast(elapsedStill);
          }
        }
      }

      if (now - lastTimelineSampleRef.current >= 1000) {
        lastTimelineSampleRef.current = now;
        setTimeline((prev) => [
          ...prev.slice(1),
          {
            t: now,
            energy: Math.round(nextEnergy),
            isIdle: wasIdleRef.current,
          },
        ]);
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [triggerStillnessToast]);

  // Pointer / Trackpad / Keyboard sensor
  useEffect(() => {
    if (settings.source !== 'pointer') return;
    setSensorError(null);
    setSensorStatus('Pointer & keyboard active');

    let lastX: number | null = null;
    let lastY: number | null = null;

    const handlePointerMove = (e: PointerEvent) => {
      if (lastX !== null && lastY !== null) {
        const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
        if (dist > 2) {
          addMotionImpulse(Math.min(48, dist * 0.65));
        }
      }
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const handleWheel = (e: WheelEvent) => {
      const mag = Math.abs(e.deltaY) + Math.abs(e.deltaX);
      if (mag > 2) {
        addMotionImpulse(Math.min(42, mag * 0.25));
      }
    };

    const handleKeyActivity = (e: KeyboardEvent) => {
      if (e.code === 'KeyI' || e.code === 'KeyR') return;
      addMotionImpulse(26);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('keydown', handleKeyActivity, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyActivity);
    };
  }, [settings.source, addMotionImpulse]);

  // Webcam Optical Flow (64x48 grayscale frame differencing)
  useEffect(() => {
    if (settings.source !== 'webcam') return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let firstFrameDrawn = false;
    setIsWebcamReady(false);

    const offscreen = document.createElement('canvas');
    offscreen.width = 64;
    offscreen.height = 48;
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    let prevGray: Uint8Array | null = null;

    const startWebcam = async () => {
      setSensorError(null);
      setSensorStatus('Requesting camera...');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setSensorError('Camera API is not available in this browser.');
        setSensorStatus('Camera unavailable');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = webcamVideoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        setSensorStatus('Webcam optical flow live');

        let lastSample = 0;
        const processFrame = (ts: number) => {
          if (cancelled) return;
          if (ts - lastSample >= 80 && offCtx && video && video.readyState >= 2) {
            lastSample = ts;
            offCtx.drawImage(video, 0, 0, 64, 48);
            const frame = offCtx.getImageData(0, 0, 64, 48);
            const data = frame.data;
            const gray = new Uint8Array(64 * 48);

            let diffSum = 0;
            for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
              const g = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
              gray[p] = g;
              if (prevGray) {
                const d = Math.abs(g - prevGray[p]);
                if (d > 16) {
                  diffSum += d;
                }
              }
            }
            prevGray = gray;

            if (diffSum > 0) {
              const avgDiff = diffSum / (64 * 48);
              const impulse = Math.min(85, avgDiff * 3.8);
              if (impulse > 4) {
                addMotionImpulse(impulse);
              }
            }

            const previewCanvas = webcamPreviewCanvasRef.current;
            if (previewCanvas && settingsRef.current.showWebcamPreview) {
              const pCtx = previewCanvas.getContext('2d');
              if (pCtx) {
                pCtx.save();
                pCtx.scale(-1, 1);
                pCtx.drawImage(
                  video,
                  -previewCanvas.width,
                  0,
                  previewCanvas.width,
                  previewCanvas.height
                );
                pCtx.restore();
                if (!firstFrameDrawn) {
                  firstFrameDrawn = true;
                  setIsWebcamReady(true);
                }
              }
            }
          }
          rafId = requestAnimationFrame(processFrame);
        };

        rafId = requestAnimationFrame(processFrame);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Camera permission denied or unavailable.';
        setIsWebcamReady(false);
        setSensorError(message);
        setSensorStatus('Camera blocked');
      }
    };

    startWebcam();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [settings.source, addMotionImpulse]);

  // Device Accelerometer (DeviceMotionEvent)
  useEffect(() => {
    if (settings.source !== 'accelerometer') return;
    setSensorError(null);

    const DeviceMotionTyped = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof window.DeviceMotionEvent === 'undefined') {
      setSensorError('DeviceMotionEvent is not supported on this device.');
      setSensorStatus('Accelerometer unavailable');
      return;
    }

    if (typeof DeviceMotionTyped?.requestPermission === 'function') {
      setAccelPermissionNeeded(true);
      setSensorStatus('Tap to enable iOS motion sensor');
    } else {
      setAccelPermissionNeeded(false);
      setSensorStatus('Accelerometer listening');
    }

    let gx = 0;
    let gy = 0;
    let gz = 0;

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;

      const alpha = 0.8;
      gx = alpha * gx + (1 - alpha) * x;
      gy = alpha * gy + (1 - alpha) * y;
      gz = alpha * gz + (1 - alpha) * z;

      const lx = x - gx;
      const ly = y - gy;
      const lz = z - gz;
      const magnitude = Math.hypot(lx, ly, lz);

      if (magnitude > 0.65) {
        addMotionImpulse(Math.min(85, magnitude * 14));
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => {
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [settings.source, addMotionImpulse]);

  const requestAccelerometerPermission = useCallback(async () => {
    const DeviceMotionTyped = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DeviceMotionTyped?.requestPermission === 'function') {
      try {
        const res = await DeviceMotionTyped.requestPermission();
        if (res === 'granted') {
          setAccelPermissionNeeded(false);
          setSensorError(null);
          setSensorStatus('Accelerometer listening');
        } else {
          setSensorError('Motion permission denied in Safari.');
        }
      } catch {
        setSensorError('Could not request motion permission.');
      }
    }
  }, []);

  const setSource = useCallback((source: SensorSource) => {
    setSensorError(null);
    if (source === 'webcam') {
      setIsWebcamReady(false);
    }
    setSettings((prev) => ({ ...prev, source }));
  }, []);

  const togglePaused = useCallback(() => {
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        toast.dismiss();
        rawImpulseRef.current = 0;
        energyRef.current = 0;
        setMotionEnergy(0);
        setIsHoldingMove(false);
        wasIdleRef.current = false;
        setIsIdle(false);
        setStillnessSec(0);
      } else {
        lastMotionTimeRef.current = Date.now();
      }
      return next;
    });
  }, []);

  const simulateBurst = useCallback(() => {
    if (isPausedRef.current) {
      setIsPaused(false);
      lastMotionTimeRef.current = Date.now();
    }
    addMotionImpulse(85);
    setMetrics((prev) => {
      const nextSteps = prev.steps + 24;
      return {
        ...prev,
        moveKcal: prev.moveKcal + 3,
        exerciseMin: prev.exerciseMin + 0.3,
        steps: nextSteps,
        distanceKm: Number((nextSteps * 0.00074).toFixed(2)),
      };
    });
  }, [addMotionImpulse]);

  const forceIdle = useCallback(() => {
    if (isPausedRef.current) {
      setIsPaused(false);
    }
    rawImpulseRef.current = 0;
    energyRef.current = 0;
    setMotionEnergy(0);
    setIsHoldingMove(false);
    const threshold = settingsRef.current.stillnessThresholdSec;
    lastMotionTimeRef.current = Date.now() - (threshold + 0.5) * 1000;
    wasIdleRef.current = true;
    setIsIdle(true);
    setStillnessSec(threshold + 0.5);
    lastToastTimeRef.current = Date.now();
    triggerStillnessToast(threshold + 0.5);
  }, [triggerStillnessToast]);

  const resetRings = useCallback(() => {
    toast.dismiss();
    rawImpulseRef.current = 0;
    energyRef.current = 0;
    setMotionEnergy(0);
    lastMotionTimeRef.current = Date.now();
    wasIdleRef.current = false;
    setIsIdle(false);
    setStillnessSec(0);
    escalationRef.current = 0;
    setAlertsSentCount(0);
    setAlertFeed([]);
    setMetrics({
      ...INITIAL_METRICS,
      moveKcal: 0,
      exerciseMin: 0,
      standHrs: 0,
      steps: 0,
      distanceKm: 0,
    });
  }, []);

  const toggleBrowserNotifications = useCallback(async (enabled: boolean) => {
    if (enabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore
      }
    }
    setSettings((prev) => ({ ...prev, browserNotificationsEnabled: enabled }));
  }, []);

  return {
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
  };
}
