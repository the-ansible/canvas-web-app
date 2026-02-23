import { useState, useEffect, useCallback, useRef } from 'react';
import type { CanvasDescriptor } from '../types';
import type { DispatchedEvent, CanvasState } from '../renderer/CanvasContext';
import { CanvasProvider, CanvasRenderer } from '../renderer';
import { useCanvasWebSocket } from '../hooks/useCanvasWebSocket';
import { useCanvasScript } from '../hooks/useCanvasScript';
import { ConnectionStatus } from './ConnectionStatus';
import { colors, spacing } from '../theme';
import { apiUrl, wsUrl as defaultWsUrl } from '../config';

interface CanvasViewProps {
  canvasId: string;
  wsUrl?: string;
  onCanvasDeleted?: () => void;
}

export function CanvasView({ canvasId, wsUrl, onCanvasDeleted: onCanvasDeletedProp }: CanvasViewProps) {
  const [descriptor, setDescriptor] = useState<CanvasDescriptor | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const componentStateRef = useRef<CanvasState>({});

  useEffect(() => {
    setDescriptor(null);
    setLoadError(null);
    fetch(apiUrl(`/api/canvases/${canvasId}`))
      .then((res) => {
        if (!res.ok) throw new Error(`Canvas not found (${res.status})`);
        return res.json();
      })
      .then((data: Record<string, unknown>) => {
        const apiDescriptor = (data.descriptor ?? data) as Record<string, unknown>;
        const components = apiDescriptor.components as unknown[] | undefined;
        if (components && !apiDescriptor.root) {
          (apiDescriptor as Record<string, unknown>).root = {
            id: '__root__',
            type: 'container',
            children: components,
          };
        }
        const desc = { ...data, ...apiDescriptor } as unknown as CanvasDescriptor;
        setDescriptor(desc);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load canvas');
      });
  }, [canvasId]);

  const handleCanvasUpdate = useCallback((updated: CanvasDescriptor) => {
    // Ignore action event broadcasts — they don't contain a full descriptor.
    // A real canvas update will have either `components`, `root`, or a nested `descriptor`.
    const raw = updated as Record<string, unknown>;
    if (!raw.components && !raw.root && !raw.descriptor && !raw.title) return;

    const apiDescriptor = (raw.descriptor ?? raw) as Record<string, unknown>;
    const components = apiDescriptor.components as unknown[] | undefined;
    if (components && !apiDescriptor.root) {
      apiDescriptor.root = { id: '__root__', type: 'container', children: components };
    }
    const desc = { ...updated, ...apiDescriptor } as unknown as CanvasDescriptor;
    if (!desc.root) return; // Safety: don't set a descriptor without a root
    setDescriptor(desc);
  }, []);

  const handleCanvasDeleted = useCallback(() => {
    setDescriptor(null);
    setLoadError('This canvas has been deleted.');
    onCanvasDeletedProp?.();
  }, [onCanvasDeletedProp]);

  const { status, sendAction } = useCanvasWebSocket({
    canvasId,
    url: wsUrl || defaultWsUrl(),
    onCanvasUpdate: handleCanvasUpdate,
    onCanvasDeleted: handleCanvasDeleted,
  });

  // Client-side script support: execute embedded JavaScript from descriptor
  const { handleEvent: handleScriptEvent } = useCanvasScript({
    descriptor,
    setDescriptor,
    canvasId,
    sendAction,
  });

  // Forward user events — let script handlers intercept first
  const handleEvent = useCallback(
    (event: DispatchedEvent) => {
      const handled = handleScriptEvent(event);
      if (!handled) {
        sendAction(event);
      }
    },
    [sendAction, handleScriptEvent],
  );

  const handleStateChange = useCallback((state: CanvasState) => {
    componentStateRef.current = state;
  }, []);

  if (loadError) {
    return (
      <div data-testid="canvas-error" style={{ padding: spacing[8], textAlign: 'center', color: colors.error }}>
        <ConnectionStatus status={status} />
        <p>{loadError}</p>
      </div>
    );
  }

  if (!descriptor) {
    return (
      <div data-testid="canvas-loading" style={{ padding: spacing[8], textAlign: 'center', color: colors.text.disabled }}>
        <ConnectionStatus status={status} />
        <p>Loading canvas…</p>
      </div>
    );
  }

  return (
    <div data-testid="canvas-view">
      <ConnectionStatus status={status} />
      <CanvasProvider onEvent={handleEvent} initialState={componentStateRef.current} onStateChange={handleStateChange}>
        <CanvasRenderer root={descriptor.root} />
      </CanvasProvider>
    </div>
  );
}
