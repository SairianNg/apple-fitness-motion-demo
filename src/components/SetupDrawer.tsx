import React from 'react';
import { Drawer } from 'vaul';
import { Camera, MousePointer, Smartphone, Volume2, VolumeX, Bell, X } from 'lucide-react';
import { MotionSettings, SensorSource } from '../types/fitness';

interface SetupDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: MotionSettings;
  onSourceChange: (source: SensorSource) => void;
  onUpdateSettings: React.Dispatch<React.SetStateAction<MotionSettings>>;
  onToggleBrowserNotifications: (enabled: boolean) => void;
  onResetRings: () => void;
}

export const SetupDrawer: React.FC<SetupDrawerProps> = ({
  open,
  onOpenChange,
  settings,
  onSourceChange,
  onUpdateSettings,
  onToggleBrowserNotifications,
  onResetRings,
}) => {
  const sources: Array<{ id: SensorSource; label: string; desc: string; icon: React.ReactNode }> = [
    {
      id: 'pointer',
      label: 'Pointer & Keyboard',
      desc: 'Tracks mouse, trackpad, and keyboard movement',
      icon: <MousePointer size={16} strokeWidth={2} />,
    },
    {
      id: 'webcam',
      label: 'Camera Motion',
      desc: 'Detects movement in front of your camera locally',
      icon: <Camera size={16} strokeWidth={2} />,
    },
    {
      id: 'accelerometer',
      label: 'Phone Motion',
      desc: 'Uses your phone motion sensor when you walk or shake',
      icon: <Smartphone size={16} strokeWidth={2} />,
    },
  ];

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="vaul-overlay" />
        <Drawer.Content className="vaul-content">
          <div
            style={{
              width: '36px',
              height: '4px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255,255,255,0.28)',
              margin: '10px auto 6px',
            }}
          />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 20px 14px',
              borderBottom: '1px solid var(--border-hairline)',
            }}
          >
            <Drawer.Title style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
              Motion Demo Setup
            </Drawer.Title>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="btn-tactile btn-surface icon-btn-hig"
              aria-label="Close setup"
              style={{ backgroundColor: '#2C2C2E' }}
            >
              <X size={18} />
            </button>
          </div>

          <div
            style={{
              padding: '18px 20px 28px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#AEAEB2', marginBottom: '10px' }}>
                Motion Sensor Source
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {sources.map((src) => {
                  const active = settings.source === src.id;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => onSourceChange(src.id)}
                      className="btn-tactile btn-surface"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        borderRadius: '14px',
                        textAlign: 'left',
                        backgroundColor: active ? 'rgba(0, 213, 255, 0.14)' : '#242426',
                        border: active
                          ? '1px solid rgba(0, 213, 255, 0.55)'
                          : '1px solid var(--border-hairline)',
                        color: '#FFFFFF',
                      }}
                    >
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '10px',
                          backgroundColor: active ? 'rgba(0, 213, 255, 0.2)' : '#2C2C2E',
                          color: active ? '#38F2FF' : '#AEAEB2',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {src.icon}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 600 }}>{src.label}</div>
                        <div style={{ fontSize: '12px', color: '#8E8E93', marginTop: '2px' }}>
                          {src.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    marginBottom: '8px',
                  }}
                >
                  <span style={{ color: '#AEAEB2', fontWeight: 600 }}>Motion Sensitivity</span>
                  <span className="tabular-nums" style={{ color: '#FFFFFF', fontWeight: 600 }}>
                    {settings.sensitivity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={95}
                  step={5}
                  value={settings.sensitivity}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({ ...prev, sensitivity: Number(e.target.value) }))
                  }
                  className="fitness-slider"
                />
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    marginBottom: '8px',
                  }}
                >
                  <span style={{ color: '#AEAEB2', fontWeight: 600 }}>Stillness Alert Delay</span>
                  <span className="tabular-nums" style={{ color: 'var(--ring-move-text)', fontWeight: 600 }}>
                    {settings.stillnessThresholdSec.toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={10}
                  step={0.5}
                  value={settings.stillnessThresholdSec}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      stillnessThresholdSec: Number(e.target.value),
                    }))
                  }
                  className="fitness-slider"
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
                }
                className="btn-tactile btn-surface"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '14px',
                  backgroundColor: '#242426',
                  border: '1px solid var(--border-hairline)',
                  color: '#FFFFFF',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px' }}>
                  {settings.soundEnabled ? <Volume2 size={16} color="#92E82A" /> : <VolumeX size={16} color="#8E8E93" />}
                  Alert Audio Chime
                </span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: settings.soundEnabled ? '#92E82A' : '#8E8E93' }}>
                  {settings.soundEnabled ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleBrowserNotifications(!settings.browserNotificationsEnabled)}
                className="btn-tactile btn-surface"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '14px',
                  backgroundColor: '#242426',
                  border: '1px solid var(--border-hairline)',
                  color: '#FFFFFF',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px' }}>
                  <Bell size={16} color={settings.browserNotificationsEnabled ? '#00D5FF' : '#8E8E93'} />
                  Browser OS Notifications
                </span>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: settings.browserNotificationsEnabled ? '#00D5FF' : '#8E8E93',
                  }}
                >
                  {settings.browserNotificationsEnabled ? 'On' : 'Off'}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onResetRings();
                onOpenChange(false);
              }}
              className="btn-tactile btn-surface"
              style={{
                padding: '12px 16px',
                borderRadius: '14px',
                backgroundColor: 'rgba(250, 17, 79, 0.14)',
                border: '1px solid rgba(250, 17, 79, 0.35)',
                color: '#FF4D79',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              Reset Activity Rings to 0
            </button>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
};
