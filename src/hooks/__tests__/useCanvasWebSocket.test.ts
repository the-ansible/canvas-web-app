/**
 * Tests for useCanvasWebSocket hook.
 *
 * Uses a mock WebSocket class to simulate server messages, connection drops,
 * and reconnection behavior without a real server.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCanvasWebSocket } from '../useCanvasWebSocket';
import type { ConnectionStatus } from '../useCanvasWebSocket';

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
  readyState: number = MockWebSocket.CONNECTING;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: WSListener | null = null;

  sent: string[] = [];

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.();
  }

  // Test helpers
  simulateOpen() {
    this.readyState = MockWebSocket.OPEN;
    this.onopen?.();
  }

  simulateMessage(data: object) {
    this.onmessage?.({ data: JSON.stringify(data) });
  }

  simulateClose() {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.();
  }

  simulateError() {
    this.onerror?.();
  }
}

// ============================================================================
// Setup
// ============================================================================

let originalWebSocket: typeof WebSocket;

beforeEach(() => {
  vi.useFakeTimers();
  MockWebSocket.instances = [];
  originalWebSocket = globalThis.WebSocket;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  globalThis.WebSocket = MockWebSocket as any;
});

afterEach(() => {
  vi.useRealTimers();
  globalThis.WebSocket = originalWebSocket;
});

function latestWs(): MockWebSocket {
  return MockWebSocket.instances[MockWebSocket.instances.length - 1];
}

// ============================================================================
// Tests
// ============================================================================

describe('useCanvasWebSocket', () => {
  describe('connection lifecycle', () => {
    it('connects on mount and subscribes to the canvas', () => {
      renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      expect(MockWebSocket.instances).toHaveLength(1);
      expect(latestWs().url).toBe('ws://test:3001');

      // Simulate open → should send subscribe
      act(() => latestWs().simulateOpen());
      expect(latestWs().sent).toHaveLength(1);
      expect(JSON.parse(latestWs().sent[0])).toEqual({
        type: 'subscribe',
        canvasId: 'c1',
      });
    });

    it('starts with "connecting" status', () => {
      const { result } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );
      expect(result.current.status).toBe('connecting');
    });

    it('transitions to "connected" when subscribed confirmation is received', () => {
      const { result } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));
      expect(result.current.status).toBe('connected');
    });

    it('disconnects cleanly on unmount', () => {
      const { unmount } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      act(() => latestWs().simulateOpen());
      unmount();
      expect(latestWs().readyState).toBe(MockWebSocket.CLOSED);
    });

    it('transitions to "disconnected" on intentional disconnect()', () => {
      const { result } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));
      act(() => result.current.disconnect());
      expect(result.current.status).toBe('disconnected');
    });
  });

  describe('auto-reconnect', () => {
    it('reconnects after unexpected close with exponential backoff', () => {
      const { result } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));
      expect(result.current.status).toBe('connected');

      // Simulate unexpected close
      act(() => latestWs().simulateClose());
      expect(result.current.status).toBe('reconnecting');

      // Should not reconnect immediately
      expect(MockWebSocket.instances).toHaveLength(1);

      // After initial delay (500ms), should reconnect
      act(() => vi.advanceTimersByTime(500));
      expect(MockWebSocket.instances).toHaveLength(2);

      // Simulate second failure
      act(() => latestWs().simulateClose());

      // Next delay should be 750ms (500 * 1.5)
      act(() => vi.advanceTimersByTime(500));
      expect(MockWebSocket.instances).toHaveLength(2); // not yet
      act(() => vi.advanceTimersByTime(250));
      expect(MockWebSocket.instances).toHaveLength(3);
    });

    it('caps reconnect delay at 5 seconds', () => {
      renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      // Force many failures to escalate backoff past max
      for (let i = 0; i < 20; i++) {
        act(() => latestWs().simulateOpen());
        act(() => latestWs().simulateClose());
        act(() => vi.advanceTimersByTime(5000));
      }

      // After many failures, verify reconnect still happens within 5s
      const count = MockWebSocket.instances.length;
      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateClose());
      act(() => vi.advanceTimersByTime(5000));
      expect(MockWebSocket.instances.length).toBeGreaterThan(count);
    });

    it('resets backoff delay after successful connection', () => {
      renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      // First connection fails a few times
      act(() => latestWs().simulateClose());
      act(() => vi.advanceTimersByTime(500)); // reconnect at 500ms
      act(() => latestWs().simulateClose());
      act(() => vi.advanceTimersByTime(750)); // reconnect at 750ms

      // Successful connection resets backoff
      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      // Next failure should use initial delay (500ms)
      act(() => latestWs().simulateClose());
      const countBefore = MockWebSocket.instances.length;
      act(() => vi.advanceTimersByTime(500));
      expect(MockWebSocket.instances.length).toBe(countBefore + 1);
    });

    it('does not reconnect after intentional disconnect', () => {
      const { result } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      act(() => latestWs().simulateOpen());
      const countBefore = MockWebSocket.instances.length;
      act(() => result.current.disconnect());
      act(() => vi.advanceTimersByTime(10000));
      expect(MockWebSocket.instances.length).toBe(countBefore);
    });

    it('does not reconnect after unmount', () => {
      const { unmount } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      act(() => latestWs().simulateOpen());
      const countBefore = MockWebSocket.instances.length;
      unmount();
      act(() => vi.advanceTimersByTime(10000));
      expect(MockWebSocket.instances.length).toBe(countBefore);
    });
  });

  describe('receiving messages', () => {
    it('calls onCanvasUpdate when canvas_updated is received', () => {
      const onCanvasUpdate = vi.fn();
      renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001', onCanvasUpdate }),
      );

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      const descriptor = { id: 'c1', root: { id: 'r', type: 'text', props: { content: 'hi' } } };
      act(() => latestWs().simulateMessage({ type: 'canvas_updated', canvasId: 'c1', data: descriptor }));

      expect(onCanvasUpdate).toHaveBeenCalledWith(descriptor);
    });

    it('calls onCanvasDeleted when canvas_deleted is received', () => {
      const onCanvasDeleted = vi.fn();
      renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001', onCanvasDeleted }),
      );

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'canvas_deleted', canvasId: 'c1' }));
      expect(onCanvasDeleted).toHaveBeenCalledWith('c1');
    });

    it('calls onError when error message is received', () => {
      const onError = vi.fn();
      renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001', onError }),
      );

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'error', message: 'bad request' }));
      expect(onError).toHaveBeenCalledWith('bad request');
    });

    it('ignores malformed JSON messages', () => {
      const onCanvasUpdate = vi.fn();
      renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001', onCanvasUpdate }),
      );

      act(() => latestWs().simulateOpen());
      // Send raw non-JSON — should not throw
      act(() => {
        latestWs().onmessage?.({ data: 'not-json' });
      });
      expect(onCanvasUpdate).not.toHaveBeenCalled();
    });
  });

  describe('sending actions', () => {
    it('sends action messages with correct format', () => {
      const { result } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      act(() => latestWs().simulateOpen());
      act(() => latestWs().simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      act(() => {
        result.current.sendAction({
          componentId: 'btn-1',
          eventType: 'click',
          value: 'clicked',
          metadata: { source: 'test' },
        });
      });

      // sent[0] is subscribe, sent[1] is action
      const actionMsg = JSON.parse(latestWs().sent[1]);
      expect(actionMsg).toEqual({
        type: 'action',
        canvasId: 'c1',
        componentId: 'btn-1',
        eventType: 'click',
        value: 'clicked',
        metadata: { source: 'test' },
      });
    });

    it('omits value and metadata when not provided', () => {
      const { result } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      act(() => latestWs().simulateOpen());
      act(() => {
        result.current.sendAction({
          componentId: 'btn-1',
          eventType: 'click',
        });
      });

      const actionMsg = JSON.parse(latestWs().sent[1]);
      expect(actionMsg).toEqual({
        type: 'action',
        canvasId: 'c1',
        componentId: 'btn-1',
        eventType: 'click',
      });
      expect(actionMsg).not.toHaveProperty('value');
      expect(actionMsg).not.toHaveProperty('metadata');
    });

    it('does not send when WebSocket is not open', () => {
      const { result } = renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://test:3001' }),
      );

      // Don't simulate open — ws is still CONNECTING
      act(() => {
        result.current.sendAction({
          componentId: 'btn-1',
          eventType: 'click',
        });
      });

      expect(latestWs().sent).toHaveLength(0);
    });
  });

  describe('canvasId changes', () => {
    it('reconnects with new canvasId when it changes', () => {
      const { rerender } = renderHook(
        ({ canvasId }) => useCanvasWebSocket({ canvasId, url: 'ws://test:3001' }),
        { initialProps: { canvasId: 'c1' } },
      );

      act(() => latestWs().simulateOpen());
      const firstWs = latestWs();

      rerender({ canvasId: 'c2' });

      // Old connection should be closed
      expect(firstWs.readyState).toBe(MockWebSocket.CLOSED);
      // New connection should be created
      expect(MockWebSocket.instances.length).toBeGreaterThan(1);

      // New connection subscribes to c2
      act(() => latestWs().simulateOpen());
      const subscribeMsg = JSON.parse(latestWs().sent[0]);
      expect(subscribeMsg.canvasId).toBe('c2');
    });
  });

  describe('URL derivation', () => {
    it('uses provided url when given', () => {
      renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1', url: 'ws://custom:9999' }),
      );
      expect(latestWs().url).toBe('ws://custom:9999');
    });

    it('derives URL from window.location when no url provided', () => {
      // jsdom includes port in window.location.host
      renderHook(() =>
        useCanvasWebSocket({ canvasId: 'c1' }),
      );
      const wsUrl = latestWs().url;
      expect(wsUrl).toMatch(/^ws:\/\/localhost(:\d+)?\/ws$/);
    });
  });
});
