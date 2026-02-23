/**
 * useCanvasWebSocket — WebSocket client for real-time canvas updates.
 *
 * Connects to the Canvas API Server, subscribes to a canvas, receives
 * descriptor updates, and sends user interaction events. Handles
 * connection loss with auto-reconnect (exponential backoff, max 5s).
 */
import { useEffect, useRef, useCallback, useState } from 'react';
import type { CanvasDescriptor } from '../types';
import type { DispatchedEvent, CanvasState } from '../renderer/CanvasContext';
import { wsUrl as configWsUrl, apiUrl } from '../config';

// ============================================================================
// Types
// ============================================================================

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'reconnecting';

/** Server → Client message types */
type ServerMessage =
  | { type: 'subscribed'; canvasId: string }
  | { type: 'canvas_updated'; canvasId: string; data: CanvasDescriptor }
  | { type: 'canvas_deleted'; canvasId: string }
  | { type: 'action_ack'; canvasId: string; eventId: string }
  | { type: 'error'; message: string };

export interface UseCanvasWebSocketOptions {
  /** Canvas ID to subscribe to */
  canvasId: string;
  /** WebSocket URL (defaults to ws://localhost:3001 or derives from window.location) */
  url?: string;
  /** Called when the canvas descriptor is updated by the server */
  onCanvasUpdate?: (descriptor: CanvasDescriptor) => void;
  /** Called when the canvas is deleted */
  onCanvasDeleted?: (canvasId: string) => void;
  /** Called when component state snapshot is received (for state restore on reconnect) */
  onStateRestore?: (state: CanvasState) => void;
  /** Called on server errors */
  onError?: (message: string) => void;
}

export interface UseCanvasWebSocketResult {
  /** Current connection status */
  status: ConnectionStatus;
  /** Send a user interaction event to the server */
  sendAction: (event: DispatchedEvent) => void;
  /** Manually disconnect */
  disconnect: () => void;
}

// ============================================================================
// Constants
// ============================================================================

const INITIAL_RETRY_DELAY_MS = 500;
const MAX_RETRY_DELAY_MS = 5000;
const BACKOFF_MULTIPLIER = 1.5;

// ============================================================================
// Hook
// ============================================================================

export function useCanvasWebSocket(options: UseCanvasWebSocketOptions): UseCanvasWebSocketResult {
  const { canvasId, url, onCanvasUpdate, onCanvasDeleted, onStateRestore, onError } = options;

  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const wsRef = useRef<WebSocket | null>(null);
  const retryDelayRef = useRef(INITIAL_RETRY_DELAY_MS);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intentionalCloseRef = useRef(false);
  const mountedRef = useRef(true);

  // Store latest callbacks in refs to avoid reconnect cycles
  const callbacksRef = useRef({ onCanvasUpdate, onCanvasDeleted, onStateRestore, onError });
  callbacksRef.current = { onCanvasUpdate, onCanvasDeleted, onStateRestore, onError };

  const getWsUrl = useCallback(() => {
    if (url) return url;
    return configWsUrl();
  }, [url]);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    const wsUrl = getWsUrl();
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    setStatus('connecting');

    ws.onopen = () => {
      if (!mountedRef.current) { ws.close(); return; }
      retryDelayRef.current = INITIAL_RETRY_DELAY_MS;
      // Subscribe to the canvas
      ws.send(JSON.stringify({ type: 'subscribe', canvasId }));
    };

    ws.onmessage = (event) => {
      if (!mountedRef.current) return;
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data as string) as ServerMessage;
      } catch {
        return;
      }

      switch (msg.type) {
        case 'subscribed':
          setStatus('connected');
          break;
        case 'canvas_updated':
          callbacksRef.current.onCanvasUpdate?.(msg.data);
          break;
        case 'canvas_deleted':
          callbacksRef.current.onCanvasDeleted?.(msg.canvasId);
          break;
        case 'action_ack':
          // Acknowledgement received — no action needed currently
          break;
        case 'error':
          callbacksRef.current.onError?.(msg.message);
          break;
      }
    };

    ws.onclose = () => {
      if (!mountedRef.current) return;
      wsRef.current = null;
      if (intentionalCloseRef.current) {
        setStatus('disconnected');
        return;
      }
      // Auto-reconnect with exponential backoff
      setStatus('reconnecting');
      const delay = retryDelayRef.current;
      retryDelayRef.current = Math.min(delay * BACKOFF_MULTIPLIER, MAX_RETRY_DELAY_MS);
      retryTimerRef.current = setTimeout(connect, delay);
    };

    ws.onerror = () => {
      // onclose will fire after onerror — reconnect logic handled there
    };
  }, [canvasId, getWsUrl]);

  // Connect on mount and when canvasId changes
  useEffect(() => {
    mountedRef.current = true;
    intentionalCloseRef.current = false;
    connect();

    return () => {
      mountedRef.current = false;
      intentionalCloseRef.current = true;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  const sendAction = useCallback(
    (event: DispatchedEvent) => {
      const payload = {
        componentId: event.componentId,
        eventType: event.eventType,
        ...(event.value !== undefined ? { value: event.value } : {}),
        ...(event.metadata ? { metadata: event.metadata } : {}),
      };

      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'action', canvasId, ...payload }));
      } else {
        // REST fallback when WebSocket is not connected
        fetch(apiUrl(`/api/canvases/${canvasId}/actions`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch(() => {
          // Silently ignore REST errors — best-effort delivery
        });
      }
    },
    [canvasId],
  );

  const disconnect = useCallback(() => {
    intentionalCloseRef.current = true;
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setStatus('disconnected');
  }, []);

  return { status, sendAction, disconnect };
}
