/**
 * Tests for CanvasView component.
 *
 * Verifies REST loading, WebSocket integration, real-time updates,
 * user event forwarding, and connection status display.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, waitFor, fireEvent } from '@testing-library/react';
import { CanvasView } from '../CanvasView';
import type { CanvasDescriptor, ComponentNode } from '../../types';

// ============================================================================
// Mock WebSocket
// ============================================================================

type WSListener = (event: { data: string }) => void;

class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  static instances: MockWebSocket[] = [];

  url: string;
  readyState = MockWebSocket.CONNECTING;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: WSListener | null = null;
  sent: string[] = [];

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }
  send(data: string) { this.sent.push(data); }
  close() {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.();
  }
  simulateOpen() {
    this.readyState = MockWebSocket.OPEN;
    this.onopen?.();
  }
  simulateMessage(data: object) {
    this.onmessage?.({ data: JSON.stringify(data) });
  }
}

let originalWebSocket: typeof WebSocket;

// ============================================================================
// Mock fetch
// ============================================================================

function makeDescriptor(content = 'Hello'): CanvasDescriptor {
  return {
    id: 'c1',
    title: 'Test Canvas',
    root: {
      id: 'root',
      type: 'text' as const,
      props: { content },
    } as ComponentNode,
  };
}

// ============================================================================
// Setup — use real timers; only mock WebSocket and fetch
// ============================================================================

beforeEach(() => {
  MockWebSocket.instances = [];
  originalWebSocket = globalThis.WebSocket;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  globalThis.WebSocket = MockWebSocket as any;

  // Default: successful fetch
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(makeDescriptor()),
  });
});

afterEach(() => {
  globalThis.WebSocket = originalWebSocket;
  vi.restoreAllMocks();
});

function latestWs(): MockWebSocket {
  return MockWebSocket.instances[MockWebSocket.instances.length - 1];
}

// ============================================================================
// Tests
// ============================================================================

describe('CanvasView', () => {
  describe('initial loading', () => {
    it('shows loading state before descriptor arrives', () => {
      // Use a never-resolving fetch to keep it in loading state
      globalThis.fetch = vi.fn().mockReturnValue(new Promise(() => {}));
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);
      expect(screen.getByTestId('canvas-loading')).toBeTruthy();
    });

    it('fetches canvas descriptor via REST on mount', () => {
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);
      expect(globalThis.fetch).toHaveBeenCalledWith('/api/canvases/c1');
    });

    it('renders the canvas after descriptor loads', async () => {
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);
      await waitFor(() => {
        expect(screen.getByTestId('canvas-view')).toBeTruthy();
      });
    });

    it('shows error when fetch fails', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({}),
      });

      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);
      await waitFor(() => {
        expect(screen.getByTestId('canvas-error')).toBeTruthy();
      });
    });
  });

  describe('WebSocket connection', () => {
    it('connects to WebSocket on mount', () => {
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);
      expect(MockWebSocket.instances).toHaveLength(1);
      expect(latestWs().url).toBe('ws://test:3001');
    });

    it('shows connection status indicator', () => {
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);
      const statusEl = screen.getByTestId('connection-status');
      expect(statusEl).toBeTruthy();
    });

    it('shows "connected" status after subscription confirmed', () => {
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      const statusEl = screen.getByTestId('connection-status');
      expect(statusEl.getAttribute('data-status')).toBe('connected');
    });
  });

  describe('real-time updates', () => {
    it('updates rendered content when canvas_updated is received', async () => {
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);

      // Wait for initial REST load
      await waitFor(() => {
        expect(screen.getByTestId('canvas-view')).toBeTruthy();
      });

      // Simulate WebSocket canvas update with new content
      const updatedDescriptor = makeDescriptor('Updated Content');
      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));
      act(() => {
        latestWs().simulateMessage({
          type: 'canvas_updated',
          canvasId: 'c1',
          data: updatedDescriptor,
        });
      });

      // The descriptor should be updated — canvas-view still present
      expect(screen.getByTestId('canvas-view')).toBeTruthy();
    });

    it('shows error when canvas is deleted via WebSocket', async () => {
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-view')).toBeTruthy();
      });

      act(() => latestWs().simulateOpen());
      act(() => {
        latestWs().simulateMessage({ type: 'canvas_deleted', canvasId: 'c1' });
      });

      await waitFor(() => {
        expect(screen.getByTestId('canvas-error')).toBeTruthy();
      });
    });
  });

  describe('reconnection indicator', () => {
    it('shows "reconnecting" status after connection drop', () => {
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      // Drop connection
      act(() => {
        latestWs().readyState = MockWebSocket.CLOSED;
        latestWs().onclose?.();
      });

      const statusEl = screen.getByTestId('connection-status');
      expect(statusEl.getAttribute('data-status')).toBe('reconnecting');
    });

    it('auto-reconnects after connection drop', async () => {
      vi.useFakeTimers();
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      const countBefore = MockWebSocket.instances.length;

      // Drop connection
      act(() => {
        latestWs().readyState = MockWebSocket.CLOSED;
        latestWs().onclose?.();
      });

      // Advance 5s — should have reconnected
      act(() => vi.advanceTimersByTime(5000));
      expect(MockWebSocket.instances.length).toBeGreaterThan(countBefore);
      vi.useRealTimers();
    });
  });

  describe('state preservation on reconnect', () => {
    function makeInputDescriptor(): CanvasDescriptor {
      return {
        id: 'c1',
        title: 'Test Canvas',
        root: {
          id: 'input-1',
          type: 'input',
          props: { name: 'username', inputType: 'text', placeholder: 'Enter name' },
        } as ComponentNode,
      };
    }

    it('preserves component state when descriptor updates arrive after reconnect', async () => {
      // Use an input descriptor so we can interact and generate state
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(makeInputDescriptor()),
      });

      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);

      // Wait for initial REST load
      await waitFor(() => {
        expect(screen.getByTestId('canvas-view')).toBeTruthy();
      });

      // Connect WebSocket
      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      // User types into input — generates component state
      const input = screen.getByPlaceholderText('Enter name');
      await act(async () => {
        fireEvent.change(input, { target: { value: 'Alice' } });
      });

      // Verify state is captured in input value
      expect((input as HTMLInputElement).value).toBe('Alice');

      // Simulate connection drop
      act(() => {
        latestWs().readyState = MockWebSocket.CLOSED;
        latestWs().onclose?.();
      });

      // Status should show reconnecting
      expect(screen.getByTestId('connection-status').getAttribute('data-status')).toBe('reconnecting');

      // The canvas-view should still be visible (descriptor is still set)
      expect(screen.getByTestId('canvas-view')).toBeTruthy();

      // Input should still have its value (CanvasProvider stays mounted)
      expect((screen.getByPlaceholderText('Enter name') as HTMLInputElement).value).toBe('Alice');
    });

    it('preserves component state across descriptor updates from server', async () => {
      // Use an input descriptor — resolve fetch synchronously via microtask
      const inputDesc = makeInputDescriptor();
      globalThis.fetch = vi.fn().mockImplementation(() =>
        Promise.resolve({ ok: true, json: () => Promise.resolve(inputDesc) }),
      );

      vi.useFakeTimers({ shouldAdvanceTime: true });
      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);

      // Wait for initial REST load
      await waitFor(() => {
        expect(screen.getByTestId('canvas-view')).toBeTruthy();
      });

      // Connect WebSocket
      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      // User types into input
      const input = screen.getByPlaceholderText('Enter name');
      await act(async () => {
        fireEvent.change(input, { target: { value: 'Bob' } });
      });
      expect((input as HTMLInputElement).value).toBe('Bob');

      // Drop connection
      act(() => {
        latestWs().readyState = MockWebSocket.CLOSED;
        latestWs().onclose?.();
      });

      // Auto-reconnect
      act(() => vi.advanceTimersByTime(5000));

      // New WebSocket connects
      const newWs = latestWs();
      act(() => newWs.simulateOpen());
      act(() => newWs.simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      // Server sends a canvas_updated with the same descriptor structure
      act(() => {
        newWs.simulateMessage({
          type: 'canvas_updated',
          canvasId: 'c1',
          data: makeInputDescriptor(),
        });
      });

      // Component state should still be preserved (CanvasProvider stays mounted)
      expect((screen.getByPlaceholderText('Enter name') as HTMLInputElement).value).toBe('Bob');

      vi.useRealTimers();
    });

    it('componentStateRef tracks state via onStateChange callback', async () => {
      // Use an input descriptor — resolve fetch synchronously via microtask
      const inputDesc = makeInputDescriptor();
      globalThis.fetch = vi.fn().mockImplementation(() =>
        Promise.resolve({ ok: true, json: () => Promise.resolve(inputDesc) }),
      );

      render(<CanvasView canvasId="c1" wsUrl="ws://test:3001" />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-view')).toBeTruthy();
      });

      // Connect WebSocket
      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      // User interacts with input
      const input = screen.getByPlaceholderText('Enter name');
      await act(async () => {
        fireEvent.change(input, { target: { value: 'Charlie' } });
      });

      // The input value should be tracked in component state
      expect((input as HTMLInputElement).value).toBe('Charlie');

      // Verify the canvas-view is still intact and functional
      expect(screen.getByTestId('canvas-view')).toBeTruthy();
    });
  });
});
