import React from 'react';
import { MiniActivityRings } from './ActivityRings';

interface FitnessNotificationProps {
  title: string;
  subtitle: string;
  variant?: 'stillness' | 'resumed';
  onDismiss?: () => void;
}

export const FitnessNotification: React.FC<FitnessNotificationProps> = ({
  title,
  subtitle,
  variant = 'stillness',
  onDismiss,
}) => {
  return (
    <div
      onClick={onDismiss}
      role="status"
      className="fitness-toast-glass"
      style={{
        width: '100%',
        maxWidth: '360px',
        border:
          variant === 'stillness'
            ? '1px solid rgba(255, 77, 121, 0.48)'
            : '1px solid rgba(146, 232, 42, 0.48)',
        borderRadius: '20px',
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        cursor: onDismiss ? 'pointer' : 'default',
        color: '#FFFFFF',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MiniActivityRings size={20} />
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              color: '#AEAEB2',
            }}
          >
            FITNESS
          </span>
        </div>
        <span style={{ fontSize: '11px', color: '#8E8E93' }}>now</span>
      </div>

      <div style={{ paddingLeft: '28px' }}>
        <div
          style={{
            fontSize: '14px',
            fontWeight: 600,
            lineHeight: 1.25,
            color: variant === 'stillness' ? '#FFFFFF' : '#92E82A',
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: '13px',
            lineHeight: 1.35,
            color: '#AEAEB2',
            marginTop: '2px',
          }}
        >
          {subtitle}
        </div>
      </div>
    </div>
  );
};
