/**
 * useCanvasList — fetches and polls the list of available canvases.
 *
 * Polls GET /api/canvases on a configurable interval to keep the canvas
 * list fresh. Also exposes a manual refresh trigger.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { apiUrl } from '../config';

export interface CanvasSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface UseCanvasListResult {
  canvases: CanvasSummary[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

const DEFAULT_POLL_INTERVAL_MS = 3000;

export function useCanvasList(pollIntervalMs = DEFAULT_POLL_INTERVAL_MS): UseCanvasListResult {
  const [canvases, setCanvases] = useState<CanvasSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const fetchCanvases = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/canvases'));
      if (!res.ok) throw new Error(`Failed to fetch canvases (${res.status})`);
      const data = (await res.json()) as CanvasSummary[];
      if (mountedRef.current) {
        setCanvases(data);
        setError(null);
        setLoading(false);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to fetch canvases');
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchCanvases();

    const interval = setInterval(fetchCanvases, pollIntervalMs);

    return () => {
      mountedRef.current = false;
      clearInterval(interval);
    };
  }, [fetchCanvases, pollIntervalMs]);

  return { canvases, loading, error, refresh: fetchCanvases };
}
