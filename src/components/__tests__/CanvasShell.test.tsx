/**
 * Tests for CanvasShell component.
 *
 * Verifies canvas list display, tab management, multi-canvas switching,
 * state preservation across tab switches, canvas deletion handling,
 * and real-time list updates.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, waitFor, within, fireEvent } from '@testing-library/react';
import { CanvasShell } from '../CanvasShell';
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
// Test data
// ============================================================================

const CANVAS_LIST = [
  { id: 'c1', title: 'Dashboard', created_at: '2026-02-18T10:00:00Z', updated_at: '2026-02-18T10:30:00Z' },
  { id: 'c2', title: 'User Form', created_at: '2026-02-18T09:00:00Z', updated_at: '2026-02-18T09:15:00Z' },
  { id: 'c3', title: 'Data Table', created_at: '2026-02-18T08:00:00Z', updated_at: '2026-02-18T08:45:00Z' },
];

function makeDescriptor(id: string, title: string, content = 'Hello'): CanvasDescriptor {
  return {
    id,
    title,
    root: {
      id: 'root',
      type: 'text' as const,
      props: { content },
    } as ComponentNode,
  };
}

function makeInputDescriptor(id: string, title: string): CanvasDescriptor {
  return {
    id,
    title,
    root: {
      id: `input-${id}`,
      type: 'input' as const,
      props: { name: 'field', inputType: 'text', placeholder: `Enter ${title}` },
    } as ComponentNode,
  };
}

// ============================================================================
// Setup
// ============================================================================

beforeEach(() => {
  MockWebSocket.instances = [];
  originalWebSocket = globalThis.WebSocket;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  globalThis.WebSocket = MockWebSocket as any;

  // Default: canvas list fetch returns CANVAS_LIST, individual canvas fetches return descriptors
  globalThis.fetch = vi.fn().mockImplementation((url: string) => {
    if (url === '/api/canvases') {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(CANVAS_LIST),
      });
    }
    // Individual canvas fetch
    const match = url.match(/\/api\/canvases\/(.+)/);
    if (match) {
      const canvasId = match[1];
      const canvas = CANVAS_LIST.find((c) => c.id === canvasId);
      if (canvas) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(makeDescriptor(canvas.id, canvas.title)),
        });
      }
    }
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
  });
});

afterEach(() => {
  globalThis.WebSocket = originalWebSocket;
  vi.restoreAllMocks();
});

// ============================================================================
// Tests
// ============================================================================

describe('CanvasShell', () => {
  describe('canvas list', () => {
    it('renders the shell with sidebar and canvas list', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-shell')).toBeTruthy();
        expect(screen.getByTestId('canvas-sidebar')).toBeTruthy();
        expect(screen.getByTestId('canvas-list')).toBeTruthy();
      });
    });

    it('displays available canvases from the API', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
        expect(screen.getByTestId('canvas-item-c2')).toBeTruthy();
        expect(screen.getByTestId('canvas-item-c3')).toBeTruthy();
      });

      expect(screen.getByText('Dashboard')).toBeTruthy();
      expect(screen.getByText('User Form')).toBeTruthy();
      expect(screen.getByText('Data Table')).toBeTruthy();
    });

    it('shows loading state initially', () => {
      // Use a never-resolving fetch
      globalThis.fetch = vi.fn().mockReturnValue(new Promise(() => {}));
      render(<CanvasShell />);
      expect(screen.getByTestId('canvas-list-loading')).toBeTruthy();
    });

    it('shows error when fetch fails', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      });

      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-list-error')).toBeTruthy();
      });
    });

    it('shows empty state when no canvases exist', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([]),
      });

      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByText('No canvases available')).toBeTruthy();
      });
    });

    it('shows empty main area when no canvas is open', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('empty-state')).toBeTruthy();
      });
    });
  });

  describe('opening canvases', () => {
    it('opens a canvas when clicked in the sidebar', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => {
        fireEvent.click(screen.getByTestId('canvas-item-c1'));
      });

      // Tab bar should appear with the canvas
      await waitFor(() => {
        expect(screen.getByTestId('tab-bar')).toBeTruthy();
        expect(screen.getByTestId('tab-c1')).toBeTruthy();
      });

      // Canvas panel should be visible
      expect(screen.getByTestId('canvas-panel-c1')).toBeTruthy();
    });

    it('opens multiple canvases simultaneously', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c2')); });

      await waitFor(() => {
        expect(screen.getByTestId('tab-c1')).toBeTruthy();
        expect(screen.getByTestId('tab-c2')).toBeTruthy();
      });

      // Both panels should exist
      expect(screen.getByTestId('canvas-panel-c1')).toBeTruthy();
      expect(screen.getByTestId('canvas-panel-c2')).toBeTruthy();
    });

    it('does not duplicate tabs when clicking an already-open canvas', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      const tabBar = screen.getByTestId('tab-bar');
      // Only one tab for c1
      expect(within(tabBar).getAllByTestId(/^tab-c1$/)).toHaveLength(1);
    });
  });

  describe('switching between canvases', () => {
    it('switches active canvas when clicking a tab', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      // Open two canvases
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c2')); });

      await waitFor(() => {
        expect(screen.getByTestId('tab-c2')).toBeTruthy();
      });

      // c2 should be active (last opened)
      expect(screen.getByTestId('tab-c2').getAttribute('data-active')).toBe('true');
      expect(screen.getByTestId('canvas-panel-c2').style.display).toBe('block');
      expect(screen.getByTestId('canvas-panel-c1').style.display).toBe('none');

      // Click c1 tab
      const tab1 = screen.getByTestId('tab-c1');
      act(() => {
        fireEvent.click(within(tab1).getByTitle('Dashboard'));
      });

      // c1 should now be active
      expect(screen.getByTestId('tab-c1').getAttribute('data-active')).toBe('true');
      expect(screen.getByTestId('canvas-panel-c1').style.display).toBe('block');
      expect(screen.getByTestId('canvas-panel-c2').style.display).toBe('none');
    });

    it('preserves state when switching between canvases', async () => {
      // Use input descriptors so we can verify state preservation
      globalThis.fetch = vi.fn().mockImplementation((url: string) => {
        if (url === '/api/canvases') {
          return Promise.resolve({ ok: true, json: () => Promise.resolve(CANVAS_LIST) });
        }
        const match = url.match(/\/api\/canvases\/(.+)/);
        if (match) {
          const id = match[1];
          const canvas = CANVAS_LIST.find((c) => c.id === id);
          if (canvas) {
            return Promise.resolve({
              ok: true,
              json: () => Promise.resolve(makeInputDescriptor(canvas.id, canvas.title)),
            });
          }
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      });

      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      // Open c1 and c2
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      await waitFor(() => {
        expect(screen.getByTestId('canvas-panel-c1')).toBeTruthy();
      });

      // Wait for canvas to load
      await waitFor(() => {
        expect(screen.getByPlaceholderText('Enter Dashboard')).toBeTruthy();
      });

      // Type into c1's input
      const input1 = screen.getByPlaceholderText('Enter Dashboard');
      await act(async () => {
        fireEvent.change(input1, { target: { value: 'Hello from c1' } });
      });
      expect((input1 as HTMLInputElement).value).toBe('Hello from c1');

      // Open c2
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c2')); });

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Enter User Form')).toBeTruthy();
      });

      // Type into c2's input
      const input2 = screen.getByPlaceholderText('Enter User Form');
      await act(async () => {
        fireEvent.change(input2, { target: { value: 'Hello from c2' } });
      });

      // Switch back to c1
      const tab1 = screen.getByTestId('tab-c1');
      act(() => {
        fireEvent.click(within(tab1).getByTitle('Dashboard'));
      });

      // c1's input should still have its value (preserved via hidden mount)
      expect((screen.getByPlaceholderText('Enter Dashboard') as HTMLInputElement).value).toBe('Hello from c1');

      // Switch back to c2
      const tab2 = screen.getByTestId('tab-c2');
      act(() => {
        fireEvent.click(within(tab2).getByTitle('User Form'));
      });

      expect((screen.getByPlaceholderText('Enter User Form') as HTMLInputElement).value).toBe('Hello from c2');
    });

    it('highlights the active canvas in the sidebar', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      expect(screen.getByTestId('canvas-item-c1').getAttribute('data-active')).toBe('true');
    });
  });

  describe('closing canvases', () => {
    it('closes a canvas via tab close button', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      await waitFor(() => {
        expect(screen.getByTestId('tab-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('tab-close-c1')); });

      expect(screen.queryByTestId('tab-c1')).toBeNull();
      expect(screen.queryByTestId('canvas-panel-c1')).toBeNull();
    });

    it('switches to the last remaining tab after closing the active tab', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      // Open c1, c2, c3
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c2')); });
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c3')); });

      await waitFor(() => {
        expect(screen.getByTestId('tab-c3')).toBeTruthy();
      });

      // c3 is active (last opened)
      expect(screen.getByTestId('tab-c3').getAttribute('data-active')).toBe('true');

      // Close c3 — should switch to c2
      act(() => { fireEvent.click(screen.getByTestId('tab-close-c3')); });

      expect(screen.queryByTestId('tab-c3')).toBeNull();
      expect(screen.getByTestId('tab-c2').getAttribute('data-active')).toBe('true');
    });

    it('shows empty state after closing the last tab', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      await waitFor(() => {
        expect(screen.getByTestId('tab-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('tab-close-c1')); });

      expect(screen.getByTestId('empty-state')).toBeTruthy();
    });

    it('closes a canvas via action bar close button', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      await waitFor(() => {
        expect(screen.getByTestId('action-close')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('action-close')); });

      expect(screen.queryByTestId('tab-c1')).toBeNull();
    });
  });

  describe('canvas deletion via WebSocket', () => {
    it('removes canvas from open tabs when deleted via WebSocket', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      // Open canvas
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      await waitFor(() => {
        expect(screen.getByTestId('tab-c1')).toBeTruthy();
      });

      // Wait for WebSocket to be created and connect
      await waitFor(() => {
        expect(MockWebSocket.instances.length).toBeGreaterThan(0);
      });

      const ws = MockWebSocket.instances[MockWebSocket.instances.length - 1];
      act(() => ws.simulateOpen());
      act(() => ws.simulateMessage({ type: 'subscribed', canvasId: 'c1' }));

      // Simulate canvas deletion
      act(() => {
        ws.simulateMessage({ type: 'canvas_deleted', canvasId: 'c1' });
      });

      // Tab should be removed
      await waitFor(() => {
        expect(screen.queryByTestId('tab-c1')).toBeNull();
      });
    });
  });

  describe('canvas list updates in real-time', () => {
    it('updates the canvas list when new canvases appear', async () => {
      vi.useFakeTimers();

      render(<CanvasShell />);

      // Initial list loads
      await act(async () => {
        await vi.runOnlyPendingTimersAsync();
      });

      expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      expect(screen.getByTestId('canvas-item-c2')).toBeTruthy();
      expect(screen.getByTestId('canvas-item-c3')).toBeTruthy();

      // Simulate a new canvas being created (next poll returns updated list)
      const updatedList = [
        ...CANVAS_LIST,
        { id: 'c4', title: 'New Canvas', created_at: '2026-02-18T12:00:00Z', updated_at: '2026-02-18T12:00:00Z' },
      ];

      globalThis.fetch = vi.fn().mockImplementation((url: string) => {
        if (url === '/api/canvases') {
          return Promise.resolve({ ok: true, json: () => Promise.resolve(updatedList) });
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      });

      // Advance to next poll
      await act(async () => {
        vi.advanceTimersByTime(3000);
        await vi.runOnlyPendingTimersAsync();
      });

      expect(screen.getByTestId('canvas-item-c4')).toBeTruthy();
      expect(screen.getByText('New Canvas')).toBeTruthy();

      vi.useRealTimers();
    });

    it('removes destroyed canvases from the list on next poll', async () => {
      vi.useFakeTimers();

      render(<CanvasShell />);

      await act(async () => {
        await vi.runOnlyPendingTimersAsync();
      });

      expect(screen.getByTestId('canvas-item-c3')).toBeTruthy();

      // c3 is removed from the API
      const updatedList = CANVAS_LIST.filter((c) => c.id !== 'c3');
      globalThis.fetch = vi.fn().mockImplementation((url: string) => {
        if (url === '/api/canvases') {
          return Promise.resolve({ ok: true, json: () => Promise.resolve(updatedList) });
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      });

      await act(async () => {
        vi.advanceTimersByTime(3000);
        await vi.runOnlyPendingTimersAsync();
      });

      expect(screen.queryByTestId('canvas-item-c3')).toBeNull();

      vi.useRealTimers();
    });

    it('refreshes canvas list when refresh button is clicked', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      const fetchCallCount = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.length;

      act(() => {
        fireEvent.click(screen.getByTestId('refresh-button'));
      });

      await waitFor(() => {
        expect((globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(fetchCallCount);
      });
    });
  });

  describe('canvas metadata', () => {
    it('shows updated timestamp for each canvas', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      // Each canvas item should have a metadata line with "Updated"
      const item1 = screen.getByTestId('canvas-item-c1');
      expect(item1.textContent).toContain('Updated');
    });
  });

  describe('action bar', () => {
    it('shows action bar when a canvas is active', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      // No action bar before opening a canvas
      expect(screen.queryByTestId('canvas-action-bar')).toBeNull();

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      expect(screen.getByTestId('canvas-action-bar')).toBeTruthy();
      expect(screen.getByTestId('action-refresh')).toBeTruthy();
      expect(screen.getByTestId('action-close')).toBeTruthy();
      expect(screen.getByTestId('action-fullscreen')).toBeTruthy();
    });

    it('hides action bar when no canvas is active', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });
      expect(screen.getByTestId('canvas-action-bar')).toBeTruthy();

      act(() => { fireEvent.click(screen.getByTestId('tab-close-c1')); });
      expect(screen.queryByTestId('canvas-action-bar')).toBeNull();
    });
  });

  describe('fullscreen mode', () => {
    it('hides sidebar and tab bar when fullscreen is toggled', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      // Open a canvas
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      await waitFor(() => {
        expect(screen.getByTestId('tab-bar')).toBeTruthy();
      });

      // Sidebar and tab bar should be visible
      expect(screen.getByTestId('canvas-sidebar').style.display).not.toBe('none');
      expect(screen.getByTestId('tab-bar')).toBeTruthy();

      // Toggle fullscreen
      act(() => { fireEvent.click(screen.getByTestId('action-fullscreen')); });

      // Sidebar should be hidden and tab bar should be gone
      expect(screen.getByTestId('canvas-sidebar').style.display).toBe('none');
      expect(screen.queryByTestId('tab-bar')).toBeNull();

      // Canvas panel should still be visible
      expect(screen.getByTestId('canvas-panel-c1').style.display).toBe('block');
    });

    it('restores sidebar and tab bar when exiting fullscreen', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      await waitFor(() => {
        expect(screen.getByTestId('action-fullscreen')).toBeTruthy();
      });

      // Enter fullscreen
      act(() => { fireEvent.click(screen.getByTestId('action-fullscreen')); });
      expect(screen.getByTestId('canvas-sidebar').style.display).toBe('none');

      // Exit fullscreen
      act(() => { fireEvent.click(screen.getByTestId('action-fullscreen')); });
      expect(screen.getByTestId('canvas-sidebar').style.display).not.toBe('none');
      expect(screen.getByTestId('tab-bar')).toBeTruthy();
    });

    it('exits fullscreen when the last canvas is closed', async () => {
      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      await waitFor(() => {
        expect(screen.getByTestId('action-fullscreen')).toBeTruthy();
      });

      // Enter fullscreen
      act(() => { fireEvent.click(screen.getByTestId('action-fullscreen')); });
      expect(screen.getByTestId('canvas-sidebar').style.display).toBe('none');

      // Close the canvas
      act(() => { fireEvent.click(screen.getByTestId('action-close')); });

      // Should exit fullscreen — sidebar visible again
      expect(screen.getByTestId('canvas-sidebar').style.display).not.toBe('none');
    });

    it('preserves canvas state in fullscreen mode', async () => {
      // Use input descriptors
      globalThis.fetch = vi.fn().mockImplementation((url: string) => {
        if (url === '/api/canvases') {
          return Promise.resolve({ ok: true, json: () => Promise.resolve(CANVAS_LIST) });
        }
        const match = url.match(/\/api\/canvases\/(.+)/);
        if (match) {
          const id = match[1];
          const canvas = CANVAS_LIST.find((c) => c.id === id);
          if (canvas) {
            return Promise.resolve({
              ok: true,
              json: () => Promise.resolve(makeInputDescriptor(canvas.id, canvas.title)),
            });
          }
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      });

      render(<CanvasShell />);

      await waitFor(() => {
        expect(screen.getByTestId('canvas-item-c1')).toBeTruthy();
      });

      // Open canvas and type into input
      act(() => { fireEvent.click(screen.getByTestId('canvas-item-c1')); });

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Enter Dashboard')).toBeTruthy();
      });

      const input = screen.getByPlaceholderText('Enter Dashboard');
      await act(async () => {
        fireEvent.change(input, { target: { value: 'test value' } });
      });

      // Toggle fullscreen
      act(() => { fireEvent.click(screen.getByTestId('action-fullscreen')); });

      // Input value should be preserved
      expect((screen.getByPlaceholderText('Enter Dashboard') as HTMLInputElement).value).toBe('test value');
    });
  });
});
