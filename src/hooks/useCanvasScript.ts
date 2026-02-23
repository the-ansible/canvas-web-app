/**
 * useCanvasScript — executes embedded JavaScript from canvas descriptors.
 *
 * When a canvas descriptor includes a `script` field, this hook executes it
 * in a controlled environment with access to a `canvas` API object. The script
 * can register event handlers, update components, and manage local state.
 *
 * The script is stored as data in the database (not source code) and gets
 * shipped to the client as part of the canvas descriptor JSON.
 */
import { useRef, useEffect, useCallback } from 'react';
import type { CanvasDescriptor, ComponentNode, ActionEvent } from '../types';
import type { DispatchedEvent } from '../renderer/CanvasContext';
import { apiUrl } from '../config';

// ============================================================================
// Types
// ============================================================================

/** Callback registered by a script for a specific component event. */
type ScriptEventHandler = (event: {
  componentId: string;
  eventType: string;
  value?: unknown;
  metadata?: Record<string, unknown>;
}) => void;

/** Callback registered for server-side (pending) events. */
type ServerEventHandler = (event: {
  id: string;
  componentId: string;
  eventType: string;
  value?: unknown;
  metadata?: Record<string, unknown>;
}) => void;

/** Key for event handler registry: "componentId:eventType" or "*:eventType" */
type HandlerKey = string;

/** The canvas API exposed to scripts. */
export interface CanvasScriptAPI {
  /** Register a handler for a local UI component event. Use '*' as componentId for all events. */
  onEvent: (componentId: string, eventType: string, handler: ScriptEventHandler) => void;
  /**
   * Register a handler for server-side events (events posted via the REST API).
   * A background poll loop fetches pending events every 2s and dispatches them
   * to matching handlers. Events are auto-acknowledged after handler execution.
   * Use '*' as componentId to receive all server events.
   * Use '*' as eventType to receive all event types for a componentId.
   */
  onServerEvent: (componentId: string, eventType: string, handler: ServerEventHandler) => void;
  /** Update a component's props, style, children, or events by ID. */
  updateComponent: (componentId: string, updates: Partial<Pick<ComponentNode, 'props' | 'style' | 'children' | 'events' | 'visible'>>) => void;
  /** Get local script state by key. */
  getState: (key: string) => unknown;
  /** Set local script state by key. */
  setState: (key: string, value: unknown) => void;
  /** Find a component node by ID in the current descriptor tree. */
  findComponent: (componentId: string) => ComponentNode | null;
  /** Get the full current descriptor. */
  getDescriptor: () => CanvasDescriptor;
  /** Batch multiple component updates without triggering re-render until done. */
  batchUpdate: (fn: () => void) => void;
  /** Dispatch an event to the server (POST action). Sends the event via WebSocket. */
  dispatchEvent: (componentId: string, eventType: ActionEvent['type'], value?: unknown, metadata?: Record<string, unknown>) => void;
  /** The canvas ID for this canvas. */
  canvasId: string | null;
}

// ============================================================================
// Helpers
// ============================================================================

/** Deep-clone a value (structuredClone with fallback). */
function deepClone<T>(value: T): T {
  return structuredClone(value);
}

/** Recursively find a component node by ID in the tree. */
function findNodeById(node: ComponentNode, id: string): ComponentNode | null {
  if (node.id === id) return node;
  if (node.children) {
    for (const child of node.children) {
      const found = findNodeById(child, id);
      if (found) return found;
    }
  }
  return null;
}

/** Recursively update a component node in-place by ID. Returns true if found. */
function updateNodeById(
  node: ComponentNode,
  id: string,
  updates: Partial<Pick<ComponentNode, 'props' | 'style' | 'children' | 'events' | 'visible'>>,
): boolean {
  if (node.id === id) {
    if (updates.props !== undefined) {
      (node as any).props = { ...((node as any).props ?? {}), ...updates.props };
    }
    if (updates.style !== undefined) {
      node.style = { ...(node.style ?? {}), ...updates.style } as any;
    }
    if (updates.children !== undefined) {
      node.children = updates.children;
    }
    if (updates.events !== undefined) {
      node.events = updates.events;
    }
    if (updates.visible !== undefined) {
      node.visible = updates.visible;
    }
    return true;
  }
  if (node.children) {
    for (const child of node.children) {
      if (updateNodeById(child, id, updates)) return true;
    }
  }
  return false;
}

// ============================================================================
// Hook
// ============================================================================

interface UseCanvasScriptOptions {
  descriptor: CanvasDescriptor | null;
  setDescriptor: (desc: CanvasDescriptor) => void;
  canvasId?: string;
  /** Optional callback to send actions to the server (from useCanvasWebSocket). */
  sendAction?: (event: DispatchedEvent) => void;
}

interface UseCanvasScriptResult {
  /** Check if a script handler exists for a given event. If so, run it and return true. */
  handleEvent: (event: {
    componentId: string;
    eventType: string;
    value?: unknown;
    metadata?: Record<string, unknown>;
  }) => boolean;
}

export function useCanvasScript({ descriptor, setDescriptor, canvasId, sendAction }: UseCanvasScriptOptions): UseCanvasScriptResult {
  // Script-local state (persists across re-renders but not across script re-execution)
  const scriptStateRef = useRef<Record<string, unknown>>({});
  // Local UI event handler registry
  const handlersRef = useRef<Map<HandlerKey, ScriptEventHandler[]>>(new Map());
  // Server event handler registry
  const serverHandlersRef = useRef<Map<HandlerKey, ServerEventHandler[]>>(new Map());
  // Current descriptor ref (so script API always reads fresh state)
  const descriptorRef = useRef<CanvasDescriptor | null>(descriptor);
  // Batch mode flag
  const batchingRef = useRef(false);
  // Pending descriptor for batch mode
  const pendingDescriptorRef = useRef<CanvasDescriptor | null>(null);
  // Track which script we've executed (avoid re-running on every render)
  const executedScriptRef = useRef<string | null>(null);
  // Stable reference to setDescriptor
  const setDescriptorRef = useRef(setDescriptor);
  setDescriptorRef.current = setDescriptor;
  // Stable reference to sendAction
  const sendActionRef = useRef(sendAction);
  sendActionRef.current = sendAction;

  // Keep descriptor ref in sync
  useEffect(() => {
    descriptorRef.current = descriptor;
  }, [descriptor]);

  // Store canvasId in a ref so buildAPI doesn't depend on it
  const canvasIdRef = useRef(canvasId);
  canvasIdRef.current = canvasId;

  // Build the canvas API
  const buildAPI = useCallback((): CanvasScriptAPI => {
    const api: CanvasScriptAPI = {
      canvasId: canvasIdRef.current ?? null,

      onEvent(componentId: string, eventType: string, handler: ScriptEventHandler) {
        const key: HandlerKey = `${componentId}:${eventType}`;
        const existing = handlersRef.current.get(key) ?? [];
        existing.push(handler);
        handlersRef.current.set(key, existing);
      },

      onServerEvent(componentId: string, eventType: string, handler: ServerEventHandler) {
        const key: HandlerKey = `${componentId}:${eventType}`;
        const existing = serverHandlersRef.current.get(key) ?? [];
        existing.push(handler);
        serverHandlersRef.current.set(key, existing);
      },

      updateComponent(componentId: string, updates) {
        const current = batchingRef.current
          ? (pendingDescriptorRef.current ?? descriptorRef.current)
          : descriptorRef.current;
        if (!current) return;

        const cloned = batchingRef.current && pendingDescriptorRef.current
          ? pendingDescriptorRef.current
          : deepClone(current);

        updateNodeById(cloned.root, componentId, updates);

        if (batchingRef.current) {
          pendingDescriptorRef.current = cloned;
        } else {
          descriptorRef.current = cloned;
          setDescriptorRef.current(cloned);
        }
      },

      getState(key: string) {
        return scriptStateRef.current[key];
      },

      setState(key: string, value: unknown) {
        scriptStateRef.current[key] = value;
      },

      findComponent(componentId: string) {
        if (!descriptorRef.current) return null;
        return findNodeById(descriptorRef.current.root, componentId);
      },

      getDescriptor() {
        return descriptorRef.current!;
      },

      batchUpdate(fn: () => void) {
        batchingRef.current = true;
        pendingDescriptorRef.current = null;
        try {
          fn();
        } finally {
          batchingRef.current = false;
          if (pendingDescriptorRef.current) {
            descriptorRef.current = pendingDescriptorRef.current;
            setDescriptorRef.current(pendingDescriptorRef.current);
            pendingDescriptorRef.current = null;
          }
        }
      },

      dispatchEvent(componentId: string, eventType: ActionEvent['type'], value?: unknown, metadata?: Record<string, unknown>) {
        console.log('[CanvasScript] dispatchEvent called:', componentId, eventType, 'sendAction available:', !!sendActionRef.current);
        if (sendActionRef.current) {
          sendActionRef.current({ componentId, eventType, value, metadata });
        } else {
          console.warn('[CanvasScript] dispatchEvent: sendAction not available, event dropped');
        }
      },
    };
    return api;
  }, []);

  // ── Server event bus: background poll loop ──
  // Polls pending events every 2s and dispatches to registered onServerEvent handlers.
  useEffect(() => {
    // Only run when we have server event handlers registered and a canvasId
    const intervalId = setInterval(() => {
      if (serverHandlersRef.current.size === 0) return;
      const cid = canvasIdRef.current;
      if (!cid) return;

      fetch(apiUrl(`/api/canvases/${cid}/events/pending`))
        .then((r) => r.json())
        .then((data: { events?: Array<{ id: string; payload?: Record<string, unknown> }> }) => {
          const events = data.events ?? [];
          if (events.length === 0) return;

          const toAck: string[] = [];

          for (const ev of events) {
            const payload = ev.payload ?? {};
            const componentId = (payload.componentId as string) ?? '';
            const eventType = (payload.eventType as string) ?? '';
            const value = payload.value;
            const metadata = payload.metadata as Record<string, unknown> | undefined;

            // Collect matching handlers: specific, wildcard componentId, wildcard eventType, double wildcard
            const keys = [
              `${componentId}:${eventType}`,
              `*:${eventType}`,
              `${componentId}:*`,
              `*:*`,
            ];
            const matched: ServerEventHandler[] = [];
            for (const key of keys) {
              const handlers = serverHandlersRef.current.get(key);
              if (handlers) matched.push(...handlers);
            }

            if (matched.length > 0) {
              const eventObj = { id: ev.id, componentId, eventType, value, metadata };
              for (const handler of matched) {
                try {
                  handler(eventObj);
                } catch (err) {
                  console.error('[CanvasScript] Error in server event handler:', err);
                }
              }
              toAck.push(ev.id);
            }
          }

          // Batch acknowledge all dispatched events
          if (toAck.length > 0) {
            fetch(apiUrl(`/api/canvases/${cid}/events/acknowledge`), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ eventIds: toAck }),
            }).catch(() => {});
          }
        })
        .catch(() => {});
    }, 2000);

    return () => clearInterval(intervalId);
  }, []);

  // Execute script when descriptor changes and has a script field
  useEffect(() => {
    if (!descriptor?.script) {
      executedScriptRef.current = null;
      return;
    }

    // Don't re-execute if the script hasn't changed
    if (descriptor.script === executedScriptRef.current) return;

    executedScriptRef.current = descriptor.script;
    // Clear handlers from previous script execution
    handlersRef.current.clear();
    serverHandlersRef.current.clear();
    scriptStateRef.current = {};

    const api = buildAPI();

    try {
      // Execute the script with the canvas API available
      const scriptFn = new Function('canvas', descriptor.script);
      scriptFn(api);
    } catch (err) {
      console.error('[CanvasScript] Error executing script:', err);
    }
  }, [descriptor?.script, buildAPI]);

  // Event interceptor: check for script handlers and run them
  const handleEvent = useCallback(
    (event: {
      componentId: string;
      eventType: string;
      value?: unknown;
      metadata?: Record<string, unknown>;
    }): boolean => {
      const specificKey: HandlerKey = `${event.componentId}:${event.eventType}`;
      const wildcardKey: HandlerKey = `*:${event.eventType}`;

      const specificHandlers = handlersRef.current.get(specificKey) ?? [];
      const wildcardHandlers = handlersRef.current.get(wildcardKey) ?? [];
      const allHandlers = [...specificHandlers, ...wildcardHandlers];

      if (allHandlers.length === 0) return false;

      for (const handler of allHandlers) {
        try {
          handler(event);
        } catch (err) {
          console.error('[CanvasScript] Error in event handler:', err);
        }
      }
      return true;
    },
    [],
  );

  return { handleEvent };
}
