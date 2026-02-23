/**
 * CanvasShell — top-level navigation shell for managing multiple canvases.
 *
 * Shows a tab bar of open canvases, a sidebar listing all available canvases,
 * and renders the active canvas. Canvases stay mounted when switching tabs
 * (hidden via CSS) to preserve component state.
 */
import { useState, useCallback, useEffect } from 'react';
import { useCanvasList, CanvasSummary } from '../hooks/useCanvasList';
import { CanvasView } from './CanvasView';
import { colors, fontFamily, fontSize, fontWeight, spacing, radius } from '../theme';

interface OpenCanvas {
  id: string;
  title: string;
}

export function CanvasShell() {
  const { canvases, loading, error, refresh } = useCanvasList();
  const [openCanvases, setOpenCanvases] = useState<OpenCanvas[]>([]);
  const [activeCanvasId, setActiveCanvasId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
  }, []);

  // Auto-open canvas from URL query param (?canvasId=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlCanvasId = params.get('canvasId');
    if (!urlCanvasId || canvases.length === 0) return;

    const match = canvases.find((c) => c.id === urlCanvasId);
    const title = match ? match.title : urlCanvasId.substring(0, 8) + '…';

    setOpenCanvases((prev) => {
      if (prev.some((c) => c.id === urlCanvasId)) return prev;
      return [...prev, { id: urlCanvasId, title }];
    });
    setActiveCanvasId(urlCanvasId);
  }, [canvases]);

  const openCanvas = useCallback((canvas: CanvasSummary) => {
    setOpenCanvases((prev) => {
      if (prev.some((c) => c.id === canvas.id)) return prev;
      return [...prev, { id: canvas.id, title: canvas.title }];
    });
    setActiveCanvasId(canvas.id);
  }, []);

  const closeCanvas = useCallback((canvasId: string) => {
    setOpenCanvases((prev) => {
      const next = prev.filter((c) => c.id !== canvasId);
      // If we closed the active canvas, switch to the last remaining or null
      setActiveCanvasId((currentActive) => {
        if (currentActive !== canvasId) return currentActive;
        if (next.length === 0) setIsFullscreen(false);
        return next.length > 0 ? next[next.length - 1].id : null;
      });
      return next;
    });
  }, []);

  const handleCanvasDeleted = useCallback((deletedCanvasId: string) => {
    closeCanvas(deletedCanvasId);
    refresh();
  }, [closeCanvas, refresh]);

  const formatTime = (timestamp: string) => {
    try {
      const d = new Date(timestamp);
      return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return timestamp;
    }
  };

  return (
    <div data-testid="canvas-shell" style={styles.shell}>
      {/* Sidebar: available canvases */}
      <aside data-testid="canvas-sidebar" style={{ ...styles.sidebar, ...(isFullscreen ? { display: 'none' } : {}) }}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarTitle}>Canvases</h2>
          <button
            data-testid="refresh-button"
            onClick={refresh}
            style={styles.refreshButton}
            title="Refresh canvas list"
          >
            ↻
          </button>
        </div>

        {loading && canvases.length === 0 && (
          <p data-testid="canvas-list-loading" style={styles.statusText}>Loading…</p>
        )}
        {error && (
          <p data-testid="canvas-list-error" style={styles.errorText}>{error}</p>
        )}

        <ul data-testid="canvas-list" style={styles.canvasList}>
          {canvases.map((canvas) => {
            const isOpen = openCanvases.some((c) => c.id === canvas.id);
            const isActive = activeCanvasId === canvas.id;
            return (
              <li
                key={canvas.id}
                data-testid={`canvas-item-${canvas.id}`}
                data-active={isActive ? 'true' : undefined}
                style={{
                  ...styles.canvasItem,
                  ...(isActive ? styles.canvasItemActive : {}),
                  ...(isOpen && !isActive ? styles.canvasItemOpen : {}),
                }}
                onClick={() => openCanvas(canvas)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openCanvas(canvas); }}
              >
                <div style={styles.canvasItemTitle}>{canvas.title}</div>
                <div style={styles.canvasItemMeta}>
                  Updated {formatTime(canvas.updated_at)}
                </div>
              </li>
            );
          })}
          {!loading && canvases.length === 0 && (
            <li style={styles.emptyMessage}>No canvases available</li>
          )}
        </ul>
      </aside>

      {/* Main content area */}
      <main style={styles.main}>
        {/* Tab bar */}
        {openCanvases.length > 0 && !isFullscreen && (
          <div data-testid="tab-bar" style={styles.tabBar}>
            {openCanvases.map((canvas) => {
              const isActive = activeCanvasId === canvas.id;
              return (
                <div
                  key={canvas.id}
                  data-testid={`tab-${canvas.id}`}
                  data-active={isActive ? 'true' : undefined}
                  style={{
                    ...styles.tab,
                    ...(isActive ? styles.tabActive : {}),
                  }}
                >
                  <button
                    style={styles.tabButton}
                    onClick={() => setActiveCanvasId(canvas.id)}
                    title={canvas.title}
                  >
                    {canvas.title}
                  </button>
                  <button
                    data-testid={`tab-close-${canvas.id}`}
                    style={styles.tabClose}
                    onClick={(e) => {
                      e.stopPropagation();
                      closeCanvas(canvas.id);
                    }}
                    title="Close canvas"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Canvas action bar */}
        {activeCanvasId && (
          <div data-testid="canvas-action-bar" style={styles.actionBar}>
            <button
              data-testid="action-refresh"
              style={styles.actionButton}
              onClick={refresh}
              title="Refresh"
            >
              ↻ Refresh
            </button>
            <button
              data-testid="action-fullscreen"
              style={styles.actionButton}
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? '⊡ Exit Fullscreen' : '⊞ Fullscreen'}
            </button>
            <button
              data-testid="action-close"
              style={styles.actionButton}
              onClick={() => activeCanvasId && closeCanvas(activeCanvasId)}
              title="Close canvas"
            >
              ✕ Close
            </button>
          </div>
        )}

        {/* Canvas views — all stay mounted, only active is visible */}
        <div style={styles.canvasContainer}>
          {openCanvases.map((canvas) => (
            <div
              key={canvas.id}
              data-testid={`canvas-panel-${canvas.id}`}
              style={{
                display: canvas.id === activeCanvasId ? 'block' : 'none',
                height: '100%',
              }}
            >
              <CanvasView
                canvasId={canvas.id}
                onCanvasDeleted={() => handleCanvasDeleted(canvas.id)}
              />
            </div>
          ))}

          {openCanvases.length === 0 && (
            <div data-testid="empty-state" style={styles.emptyState}>
              <p style={styles.emptyStateText}>
                Select a canvas from the sidebar to get started.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles: Record<string, React.CSSProperties> = {
  shell: {
    display: 'flex',
    height: '100vh',
    fontFamily,
    color: colors.text.primary,
    background: colors.bg.primary,
  },
  sidebar: {
    width: '260px',
    minWidth: '260px',
    borderRight: `1px solid ${colors.border.light}`,
    background: colors.bg.secondary,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  sidebarHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: `${spacing[3]} ${spacing[4]}`,
    borderBottom: `1px solid ${colors.border.light}`,
  },
  sidebarTitle: {
    margin: 0,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
    color: colors.text.tertiary,
  },
  refreshButton: {
    background: 'none',
    border: `1px solid ${colors.border.default}`,
    borderRadius: radius.sm,
    padding: `${spacing[1]} ${spacing[2]}`,
    cursor: 'pointer',
    fontSize: fontSize.md,
    color: colors.text.tertiary,
    lineHeight: 1,
  },
  statusText: {
    padding: spacing[4],
    color: colors.text.disabled,
    fontSize: fontSize.sm,
    margin: 0,
  },
  errorText: {
    padding: spacing[4],
    color: colors.error,
    fontSize: fontSize.sm,
    margin: 0,
  },
  canvasList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    flex: 1,
    overflowY: 'auto' as const,
  },
  canvasItem: {
    padding: `${spacing[3]} ${spacing[4]}`,
    cursor: 'pointer',
    borderBottom: `1px solid ${colors.bg.tertiary}`,
  },
  canvasItemActive: {
    background: colors.bg.active,
    borderLeft: `3px solid ${colors.primary}`,
    padding: `${spacing[3]} ${spacing[4]} ${spacing[3]} ${spacing[3]}`,
  },
  canvasItemOpen: {
    background: colors.bg.hover,
  },
  canvasItemTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    lineHeight: 1.4,
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  canvasItemMeta: {
    fontSize: fontSize.xs,
    color: colors.text.disabled,
    marginTop: spacing[1],
    lineHeight: 1.3,
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  tabBar: {
    display: 'flex',
    background: colors.bg.secondary,
    borderBottom: `1px solid ${colors.border.light}`,
    overflowX: 'auto' as const,
    minHeight: '36px',
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    borderRight: `1px solid ${colors.border.light}`,
    background: colors.bg.tertiary,
    maxWidth: '200px',
  },
  tabActive: {
    background: colors.bg.primary,
    borderBottom: `2px solid ${colors.primary}`,
  },
  tabButton: {
    background: 'none',
    border: 'none',
    padding: `${spacing[2]} ${spacing[3]}`,
    cursor: 'pointer',
    fontSize: fontSize.sm,
    color: colors.text.primary,
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '160px',
    lineHeight: 1.4,
  },
  tabClose: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: fontSize.base,
    padding: `${spacing[1]} ${spacing[2]}`,
    color: colors.text.disabled,
    lineHeight: 1,
    borderRadius: radius.sm,
  },
  actionBar: {
    display: 'flex',
    gap: spacing[2],
    padding: `${spacing[1]} ${spacing[3]}`,
    borderBottom: `1px solid ${colors.border.light}`,
    background: colors.bg.secondary,
    alignItems: 'center',
  },
  actionButton: {
    background: 'none',
    border: `1px solid ${colors.border.default}`,
    borderRadius: radius.sm,
    padding: `${spacing[1]} ${spacing[3]}`,
    cursor: 'pointer',
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    lineHeight: 1.4,
  },
  canvasContainer: {
    flex: 1,
    overflow: 'auto',
    position: 'relative' as const,
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    minHeight: '200px',
    gap: spacing[3],
  },
  emptyStateText: {
    color: colors.text.disabled,
    fontSize: fontSize.md,
    lineHeight: 1.5,
    margin: 0,
  },
  emptyMessage: {
    padding: spacing[4],
    color: colors.text.disabled,
    fontSize: fontSize.sm,
    textAlign: 'center' as const,
  },
};
