export type SensorSource = 'pointer' | 'webcam' | 'accelerometer';

export interface RingMetrics {
  moveKcal: number;
  moveGoal: number;
  exerciseMin: number;
  exerciseGoal: number;
  standHrs: number;
  standGoal: number;
  steps: number;
  distanceKm: number;
}

export interface MotionSettings {
  source: SensorSource;
  sensitivity: number;
  stillnessThresholdSec: number;
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  showWebcamPreview: boolean;
}

export interface AlertLogItem {
  id: string;
  title: string;
  subtitle: string;
  timestamp: number;
  type: 'stillness' | 'resumed';
}

export interface TimelineSample {
  t: number;
  energy: number;
  isIdle: boolean;
}
