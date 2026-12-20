import React, { useEffect, useRef, useState } from 'react';

interface ActivityRingsProps {
  moveProgress: number;
  exerciseProgress: number;
  standProgress: number;
  className?: string;
}

interface RingSpec {
  id: string;
  radius: number;
  strokeWidth: number;
  colorStart: string;
  colorEnd: string;
  trackColor: string;
  progress: number;
}

function useSmoothProgress(target: number): number {
  const [current, setCurrent] = useState(target);
  const currentRef = useRef(target);
  const targetRef = useRef(target);
  const rafIdRef = useRef<number>(0);

  useEffect(() => {
    targetRef.current = target;
    if (rafIdRef.current !== 0) return;

    const tick = () => {
      const diff = targetRef.current - currentRef.current;
      if (Math.abs(diff) < 0.0008) {
        currentRef.current = targetRef.current;
        setCurrent(targetRef.current);
        rafIdRef.current = 0;
        return;
      }
      currentRef.current += diff * 0.16;
      setCurrent(currentRef.current);
      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [target]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== 0) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  return current;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export const ActivityRings: React.FC<ActivityRingsProps> = ({
  moveProgress,
  exerciseProgress,
  standProgress,
  className,
}) => {
  const smoothMove = useSmoothProgress(Math.max(0, moveProgress));
  const smoothExercise = useSmoothProgress(Math.max(0, exerciseProgress));
  const smoothStand = useSmoothProgress(Math.max(0, standProgress));

  const size = 264;
  const cx = size / 2;
  const cy = size / 2;

  const rings: RingSpec[] = [
    {
      id: 'move',
      radius: 112,
      strokeWidth: 24,
      colorStart: '#FA114F',
      colorEnd: '#FF3B6B',
      trackColor: 'rgba(250, 17, 79, 0.18)',
      progress: smoothMove,
    },
    {
      id: 'exercise',
      radius: 84,
      strokeWidth: 24,
      colorStart: '#92E82A',
      colorEnd: '#B4FF39',
      trackColor: 'rgba(146, 232, 42, 0.18)',
      progress: smoothExercise,
    },
    {
      id: 'stand',
      radius: 56,
      strokeWidth: 24,
      colorStart: '#00D5FF',
      colorEnd: '#38F2FF',
      trackColor: 'rgba(0, 213, 255, 0.18)',
      progress: smoothStand,
    },
  ];

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      style={{ width: '100%', height: '100%', display: 'block' }}
      role="img"
      aria-label="Apple Fitness Activity Rings"
    >
      <defs>
        <filter id="ring-tip-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.65" />
        </filter>
        {rings.map((ring) => (
          <linearGradient
            key={ring.id}
            id={`grad-${ring.id}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor={ring.colorStart} />
            <stop offset="100%" stopColor={ring.colorEnd} />
          </linearGradient>
        ))}
      </defs>

      {rings.map((ring) => {
        const circumference = 2 * Math.PI * ring.radius;
        const firstLap = Math.min(1, ring.progress);
        const secondLap = Math.max(0, Math.min(1, ring.progress - 1));
        const firstOffset = circumference * (1 - firstLap);
        const secondOffset = circumference * (1 - secondLap);

        const tipProgress = ring.progress > 1 ? secondLap : firstLap;
        const tipAngle = tipProgress * 360;
        const tipPos = polarToCartesian(cx, cy, ring.radius, tipAngle);

        return (
          <g key={ring.id}>
            <circle
              cx={cx}
              cy={cy}
              r={ring.radius}
              fill="none"
              stroke={ring.trackColor}
              strokeWidth={ring.strokeWidth}
            />

            {firstLap > 0.002 && (
              <circle
                cx={cx}
                cy={cy}
                r={ring.radius}
                fill="none"
                stroke={`url(#grad-${ring.id})`}
                strokeWidth={ring.strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={firstOffset}
                transform={`rotate(-90 ${cx} ${cy})`}
              />
            )}

            {secondLap > 0.002 && (
              <>
                <circle
                  cx={cx}
                  cy={cy}
                  r={ring.radius}
                  fill="none"
                  stroke={`url(#grad-${ring.id})`}
                  strokeWidth={ring.strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={secondOffset}
                  transform={`rotate(-90 ${cx} ${cy})`}
                  filter="url(#ring-tip-shadow)"
                />
                <circle
                  cx={tipPos.x}
                  cy={tipPos.y}
                  r={ring.strokeWidth / 2}
                  fill={ring.colorEnd}
                  filter="url(#ring-tip-shadow)"
                />
              </>
            )}

            <g transform={`translate(${cx}, ${cy - ring.radius})`} aria-hidden="true">
              <path
                d="M -3.5 -3 L 1.5 0 L -3.5 3"
                fill="none"
                stroke="rgba(0, 0, 0, 0.48)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        );
      })}
    </svg>
  );
};

export const MiniActivityRings: React.FC<{ size?: number }> = ({ size = 28 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <circle cx="16" cy="16" r="13" fill="none" stroke="rgba(250,17,79,0.22)" strokeWidth="3.2" />
      <circle
        cx="16"
        cy="16"
        r="13"
        fill="none"
        stroke="#FA114F"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray={2 * Math.PI * 13}
        strokeDashoffset={2 * Math.PI * 13 * 0.25}
        transform="rotate(-90 16 16)"
      />
      <circle cx="16" cy="16" r="9" fill="none" stroke="rgba(146,232,42,0.22)" strokeWidth="3.2" />
      <circle
        cx="16"
        cy="16"
        r="9"
        fill="none"
        stroke="#92E82A"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray={2 * Math.PI * 9}
        strokeDashoffset={2 * Math.PI * 9 * 0.3}
        transform="rotate(-90 16 16)"
      />
      <circle cx="16" cy="16" r="5" fill="none" stroke="rgba(0,213,255,0.22)" strokeWidth="3.2" />
      <circle
        cx="16"
        cy="16"
        r="5"
        fill="none"
        stroke="#00D5FF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray={2 * Math.PI * 5}
        strokeDashoffset={2 * Math.PI * 5 * 0.35}
        transform="rotate(-90 16 16)"
      />
    </svg>
  );
};
