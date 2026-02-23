/**
 * ConnectionStatus — visual indicator for WebSocket connection state.
 *
 * Displays a small pill in the top-right corner showing the connection status
 * with a colored dot. Fades out when connected; stays visible when disconnected
 * or reconnecting.
 */
import type { CSSProperties } from 'react';
import type { ConnectionStatus as Status } from '../hooks/useCanvasWebSocket';
import { colors, fontSize, fontFamily, radius, spacing, connectionColors } from '../theme';

const STATUS_CONFIG: Record<Status, { label: string; color: string; pulse: boolean }> = {
  connecting: { label: 'Connecting…', ...connectionColors.connecting },
  connected: { label: 'Connected', ...connectionColors.connected },
  disconnected: { label: 'Disconnected', ...connectionColors.disconnected },
  reconnecting: { label: 'Reconnecting…', ...connectionColors.reconnecting },
};

interface ConnectionStatusProps {
  status: Status;
}

export function ConnectionStatus({ status }: ConnectionStatusProps) {
  const config = STATUS_CONFIG[status];
  const isGood = status === 'connected';

  const containerStyle: CSSProperties = {
    position: 'fixed',
    top: spacing[3],
    right: spacing[3],
    display: 'flex',
    alignItems: 'center',
    gap: spacing[2],
    padding: `${spacing[1]} ${spacing[3]}`,
    borderRadius: radius.full,
    background: isGood ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.95)',
    border: `1px solid ${isGood ? colors.border.light : config.color}`,
    fontSize: fontSize.sm,
    fontFamily,
    color: colors.text.secondary,
    boxShadow: isGood ? 'none' : '0 1px 4px rgba(0,0,0,0.1)',
    opacity: isGood ? 0.6 : 1,
    transition: 'opacity 0.3s, box-shadow 0.3s, border-color 0.3s',
    zIndex: 9999,
    pointerEvents: 'none',
  };

  const dotStyle: CSSProperties = {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: config.color,
    animation: config.pulse ? 'canvas-ws-pulse 1.5s ease-in-out infinite' : 'none',
    flexShrink: 0,
  };

  return (
    <div data-testid="connection-status" data-status={status} style={containerStyle}>
      <span data-testid="connection-status-dot" style={dotStyle} />
      <span>{config.label}</span>
    </div>
  );
}
