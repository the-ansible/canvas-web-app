/**
 * Meta-component implementations: conditional, loading, error-boundary
 */
import { Component, type ReactNode, type CSSProperties } from 'react';
import type { ConditionalProps, LoadingProps, ErrorBoundaryProps } from '../../types';
import { colors, fontSize, fontWeight as fw, radius, spacing } from '../../theme';

// ============================================================================
// Conditional
// ============================================================================

interface ConditionalComponentProps {
  props: ConditionalProps;
  canvasState?: Record<string, unknown>;
  renderChildren: (nodes: import('../../types').ComponentNode[]) => ReactNode;
}

/**
 * Evaluates the condition against the canvas state.
 * Boolean values are used directly; strings are evaluated as simple expressions
 * (component state key lookups only — no arbitrary JS eval).
 */
function evaluateCondition(condition: string | boolean, canvasState: Record<string, unknown>): boolean {
  if (typeof condition === 'boolean') return condition;
  // Simple key lookup: "componentId.value" or just "componentId"
  const parts = condition.split('.');
  let val: unknown = canvasState;
  for (const part of parts) {
    if (val !== null && typeof val === 'object') {
      val = (val as Record<string, unknown>)[part];
    } else {
      return false;
    }
  }
  return Boolean(val);
}

export function ConditionalComponent({ props, canvasState = {}, renderChildren }: ConditionalComponentProps) {
  const { condition, children, fallback } = props;
  const show = evaluateCondition(condition, canvasState);

  if (show) return <>{renderChildren(children)}</>;
  if (fallback && fallback.length > 0) return <>{renderChildren(fallback)}</>;
  return null;
}

// ============================================================================
// Loading
// ============================================================================

interface LoadingComponentProps {
  props: LoadingProps;
  style?: CSSProperties;
  renderChildren: (nodes: import('../../types').ComponentNode[]) => ReactNode;
}

export function LoadingComponent({ props, style, renderChildren }: LoadingComponentProps) {
  const { loading, children = [], variant = 'spinner', message, overlay } = props;

  const spinner = (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing[3],
      padding: spacing[8],
      ...(!overlay ? style : {}),
    }}>
      {variant === 'spinner' && (
        <div style={{
          width: '32px', height: '32px',
          border: `3px solid ${colors.border.light}`,
          borderTop: `3px solid ${colors.primary}`,
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
      )}
      {variant === 'dots' && (
        <div style={{ display: 'flex', gap: spacing[2] }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{
              width: '10px', height: '10px',
              borderRadius: '50%',
              backgroundColor: colors.primary,
              animation: `bounce 1.2s ${i * 0.2}s infinite ease-in-out`,
            }} />
          ))}
        </div>
      )}
      {variant === 'bar' && (
        <div style={{ width: '200px', height: '4px', background: colors.bg.tertiary, borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: '40%', background: colors.primary, animation: 'slide 1s infinite ease-in-out', borderRadius: '2px' }} />
        </div>
      )}
      {variant === 'skeleton' && (
        <div style={{ width: '100%' }}>
          {[100, 80, 90].map((w, i) => (
            <div key={i} style={{
              height: '16px', width: `${w}%`, background: colors.bg.tertiary,
              borderRadius: radius.sm, marginBottom: spacing[2],
              animation: 'pulse 1.5s infinite ease-in-out',
            }} />
          ))}
        </div>
      )}
      {message && <span style={{ fontSize: fontSize.base, color: colors.text.secondary }}>{message}</span>}
    </div>
  );

  if (!loading) {
    return <>{renderChildren(children)}</>;
  }

  if (overlay && children.length > 0) {
    return (
      <div style={{ position: 'relative', ...style }}>
        <div style={{ opacity: 0.4, pointerEvents: 'none' }}>{renderChildren(children)}</div>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {spinner}
        </div>
      </div>
    );
  }

  return spinner;
}

// ============================================================================
// Error Boundary (React class component required)
// ============================================================================

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryClassProps {
  fallbackNode: ReactNode;
  showRetry: boolean;
  children: ReactNode;
}

class ErrorBoundaryClass extends Component<ErrorBoundaryClassProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryClassProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallbackNode) return this.props.fallbackNode;
      return (
        <div style={{ padding: spacing[4], border: `1px solid ${colors.error}`, borderRadius: radius.sm, background: colors.errorLight }}>
          <p style={{ color: colors.error, fontWeight: fw.semibold, margin: `0 0 ${spacing[2]}` }}>Something went wrong</p>
          {this.state.error && <pre style={{ fontSize: fontSize.sm, color: colors.errorDark, margin: 0 }}>{this.state.error.message}</pre>}
          {this.props.showRetry && (
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              style={{ marginTop: spacing[2], padding: `${spacing[2]} ${spacing[4]}`, background: colors.error, color: colors.text.inverse, border: 'none', borderRadius: radius.sm, cursor: 'pointer', fontWeight: fw.medium }}
            >
              Retry
            </button>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

interface ErrorBoundaryComponentProps {
  props: ErrorBoundaryProps;
  style?: CSSProperties;
  renderChildren: (nodes: import('../../types').ComponentNode[]) => ReactNode;
}

export function ErrorBoundaryComponent({ props, style, renderChildren }: ErrorBoundaryComponentProps) {
  const { children, fallback, showRetry = true } = props;

  const fallbackNode =
    fallback && fallback.length > 0 ? <>{renderChildren(fallback)}</> : null;

  return (
    <div style={style}>
      <ErrorBoundaryClass fallbackNode={fallbackNode!} showRetry={showRetry}>
        {renderChildren(children)}
      </ErrorBoundaryClass>
    </div>
  );
}
