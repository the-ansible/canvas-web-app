/**
 * CanvasContext — shared state and event dispatch for the renderer tree.
 *
 * All rendered components access canvas-level component state and dispatch
 * action events through this context, enabling reactive state bindings.
 */
import { createContext, useContext, useReducer, useCallback, useEffect, useRef, ReactNode } from 'react';
import type { ActionEvent, ComponentId } from '../types';

// ============================================================================
// Types
// ============================================================================

/** Per-component state stored as an arbitrary key/value map. */
export type ComponentState = Record<string, unknown>;

/** Canvas-wide state: maps componentId → its state. */
export type CanvasState = Record<ComponentId, ComponentState>;

/** An event dispatched by a component interaction. */
export interface DispatchedEvent {
  componentId: ComponentId;
  eventType: ActionEvent['type'];
  value?: unknown;
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Reducer
// ============================================================================

type StateAction =
  | { type: 'SET_COMPONENT_STATE'; componentId: ComponentId; patch: ComponentState }
  | { type: 'RESET_CANVAS'; state: CanvasState };

function canvasStateReducer(state: CanvasState, action: StateAction): CanvasState {
  switch (action.type) {
    case 'SET_COMPONENT_STATE':
      return {
        ...state,
        [action.componentId]: {
          ...(state[action.componentId] ?? {}),
          ...action.patch,
        },
      };
    case 'RESET_CANVAS':
      return action.state;
    default:
      return state;
  }
}

// ============================================================================
// Context
// ============================================================================

export interface CanvasContextValue {
  /** Full canvas state (all components). */
  canvasState: CanvasState;
  /** Get the state for a single component. */
  getComponentState: (id: ComponentId) => ComponentState;
  /** Merge-update a component's state. */
  setComponentState: (id: ComponentId, patch: ComponentState) => void;
  /** Dispatch an action event (fires event handlers + updates state). */
  dispatch: (event: DispatchedEvent) => void;
  /** Optional callback to notify an external system (e.g. API) of events. */
  onEvent?: (event: DispatchedEvent) => void;
}

const CanvasContext = createContext<CanvasContextValue | null>(null);

// ============================================================================
// Provider
// ============================================================================

interface CanvasProviderProps {
  children: ReactNode;
  initialState?: CanvasState;
  onEvent?: (event: DispatchedEvent) => void;
  /** Called whenever the canvas state changes (for external state tracking). */
  onStateChange?: (state: CanvasState) => void;
}

export function CanvasProvider({ children, initialState = {}, onEvent, onStateChange }: CanvasProviderProps) {
  const [canvasState, dispatchState] = useReducer(canvasStateReducer, initialState);

  // Notify external listener whenever canvas state changes
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  useEffect(() => {
    onStateChangeRef.current?.(canvasState);
  }, [canvasState]);

  const getComponentState = useCallback(
    (id: ComponentId): ComponentState => canvasState[id] ?? {},
    [canvasState],
  );

  const setComponentState = useCallback((id: ComponentId, patch: ComponentState) => {
    dispatchState({ type: 'SET_COMPONENT_STATE', componentId: id, patch });
  }, []);

  const dispatch = useCallback(
    (event: DispatchedEvent) => {
      // If the event carries a value, update component state reactively.
      if (event.value !== undefined) {
        dispatchState({
          type: 'SET_COMPONENT_STATE',
          componentId: event.componentId,
          patch: { value: event.value },
        });
      }
      // Notify external listener (e.g. WebSocket bridge to API server).
      onEvent?.(event);
    },
    [onEvent],
  );

  const value: CanvasContextValue = {
    canvasState,
    getComponentState,
    setComponentState,
    dispatch,
    onEvent,
  };

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
}

// ============================================================================
// Hook
// ============================================================================

/** Access the canvas context. Must be used inside a <CanvasProvider>. */
export function useCanvas(): CanvasContextValue {
  const ctx = useContext(CanvasContext);
  if (!ctx) throw new Error('useCanvas must be used within a CanvasProvider');
  return ctx;
}

/** Convenience hook: get + set state for a single component. */
export function useComponentState(id: ComponentId): [ComponentState, (patch: ComponentState) => void] {
  const { getComponentState, setComponentState } = useCanvas();
  return [getComponentState(id), (patch) => setComponentState(id, patch)];
}

export { CanvasContext };
