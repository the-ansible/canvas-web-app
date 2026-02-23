/**
 * Tests for ConnectionStatus component.
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConnectionStatus } from '../ConnectionStatus';
import type { ConnectionStatus as Status } from '../../hooks/useCanvasWebSocket';

describe('ConnectionStatus', () => {
  const statuses: Status[] = ['connecting', 'connected', 'disconnected', 'reconnecting'];

  it.each(statuses)('renders with status "%s"', (status) => {
    render(<ConnectionStatus status={status} />);
    const el = screen.getByTestId('connection-status');
    expect(el).toBeTruthy();
    expect(el.getAttribute('data-status')).toBe(status);
  });

  it('shows "Connected" label when connected', () => {
    render(<ConnectionStatus status="connected" />);
    expect(screen.getByText('Connected')).toBeTruthy();
  });

  it('shows "Disconnected" label when disconnected', () => {
    render(<ConnectionStatus status="disconnected" />);
    expect(screen.getByText('Disconnected')).toBeTruthy();
  });

  it('shows "Reconnecting…" label when reconnecting', () => {
    render(<ConnectionStatus status="reconnecting" />);
    expect(screen.getByText('Reconnecting…')).toBeTruthy();
  });

  it('shows "Connecting…" label when connecting', () => {
    render(<ConnectionStatus status="connecting" />);
    expect(screen.getByText('Connecting…')).toBeTruthy();
  });

  it('renders the status dot', () => {
    render(<ConnectionStatus status="connected" />);
    expect(screen.getByTestId('connection-status-dot')).toBeTruthy();
  });

  it('has reduced opacity when connected', () => {
    render(<ConnectionStatus status="connected" />);
    const el = screen.getByTestId('connection-status');
    expect(el.style.opacity).toBe('0.6');
  });

  it('has full opacity when disconnected', () => {
    render(<ConnectionStatus status="disconnected" />);
    const el = screen.getByTestId('connection-status');
    expect(el.style.opacity).toBe('1');
  });

  it('has full opacity when reconnecting', () => {
    render(<ConnectionStatus status="reconnecting" />);
    const el = screen.getByTestId('connection-status');
    expect(el.style.opacity).toBe('1');
  });
});
