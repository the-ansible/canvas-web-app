/**
 * Tests for useCanvasList hook.
 *
 * Verifies fetching, polling, error handling, and manual refresh.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCanvasList, CanvasSummary } from '../useCanvasList';

// ============================================================================
// Helpers
// ============================================================================

const CANVASES: CanvasSummary[] = [
  { id: 'c1', title: 'Canvas One', created_at: '2026-02-18T10:00:00Z', updated_at: '2026-02-18T10:30:00Z' },
  { id: 'c2', title: 'Canvas Two', created_at: '2026-02-18T09:00:00Z', updated_at: '2026-02-18T09:15:00Z' },
];

function mockFetchSuccess(data: CanvasSummary[] = CANVASES) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(data),
  });
}

function mockFetchFailure(status = 500) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: false,
    status,
    json: () => Promise.resolve({ error: 'Server error' }),
  });
}

// ============================================================================
// Setup
// ============================================================================

beforeEach(() => {
  vi.useFakeTimers();
  mockFetchSuccess();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// ============================================================================
// Tests
// ============================================================================

describe('useCanvasList', () => {
  it('fetches canvas list on mount', async () => {
    const { result } = renderHook(() => useCanvasList());

    expect(result.current.loading).toBe(true);

    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.canvases).toEqual(CANVASES);
    expect(result.current.error).toBeNull();
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/canvases');
  });

  it('sets error state when fetch fails', async () => {
    mockFetchFailure();

    const { result } = renderHook(() => useCanvasList());

    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toContain('500');
    expect(result.current.canvases).toEqual([]);
  });

  it('polls at the specified interval', async () => {
    renderHook(() => useCanvasList(2000));

    // Initial fetch(es) — may be >1 due to StrictMode double-effect
    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });

    const afterInit = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.length;
    expect(afterInit).toBeGreaterThanOrEqual(1);

    // Advance by poll interval — should trigger additional fetch(es)
    await act(async () => {
      vi.advanceTimersByTime(2000);
      await vi.runOnlyPendingTimersAsync();
    });

    const afterFirstPoll = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.length;
    expect(afterFirstPoll).toBeGreaterThan(afterInit);

    // Advance again
    await act(async () => {
      vi.advanceTimersByTime(2000);
      await vi.runOnlyPendingTimersAsync();
    });

    expect((globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(afterFirstPoll);
  });

  it('updates canvases when poll returns new data', async () => {
    const { result } = renderHook(() => useCanvasList(1000));

    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });

    expect(result.current.canvases).toHaveLength(2);

    // New canvas appears
    const newCanvases = [...CANVASES, {
      id: 'c3',
      title: 'Canvas Three',
      created_at: '2026-02-18T11:00:00Z',
      updated_at: '2026-02-18T11:00:00Z',
    }];
    mockFetchSuccess(newCanvases);

    await act(async () => {
      vi.advanceTimersByTime(1000);
      await vi.runOnlyPendingTimersAsync();
    });

    expect(result.current.canvases).toHaveLength(3);
  });

  it('supports manual refresh', async () => {
    const { result } = renderHook(() => useCanvasList());

    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });

    const callsBefore = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.length;

    await act(async () => {
      result.current.refresh();
      await vi.runOnlyPendingTimersAsync();
    });

    expect((globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it('clears error on successful fetch after failure', async () => {
    mockFetchFailure();
    const { result } = renderHook(() => useCanvasList(1000));

    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });

    expect(result.current.error).toBeTruthy();

    // Recover
    mockFetchSuccess();
    await act(async () => {
      vi.advanceTimersByTime(1000);
      await vi.runOnlyPendingTimersAsync();
    });

    expect(result.current.error).toBeNull();
    expect(result.current.canvases).toEqual(CANVASES);
  });

  it('stops polling on unmount', async () => {
    const { unmount } = renderHook(() => useCanvasList(1000));

    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });

    const callsBeforeUnmount = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.length;
    unmount();

    await act(async () => {
      vi.advanceTimersByTime(5000);
      await vi.runOnlyPendingTimersAsync();
    });

    // Should not have fetched again after unmount
    expect((globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.length).toBe(callsBeforeUnmount);
  });

  it('handles network error gracefully', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useCanvasList());

    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('Network error');
  });
});
