/**
 * Rich content component implementations: progress, badge, image, link, divider, spacer, alert, callout, embed
 */
import { useState, type CSSProperties } from 'react';
import type { ProgressProps, BadgeProps, ImageProps, LinkProps, DividerProps, SpacerProps, AlertProps, CalloutProps, EmbedProps } from '../../types';
import { colors, fontSize, fontWeight as fw, lineHeight as lh, radius, spacing, transition, statusVariants, calloutVariants, badgeVariants, progressColors, progressHeights } from '../../theme';

// ============================================================================
// Progress
// ============================================================================

interface ProgressComponentProps {
  props: ProgressProps;
  style?: CSSProperties;
}

export function ProgressComponent({ props, style }: ProgressComponentProps) {
  const { value, min = 0, max = 100, variant = 'default', showLabel, labelFormat, size = 'medium', indeterminate } = props;

  const pct = indeterminate ? 100 : Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const color = progressColors[variant] ?? progressColors.default;
  const height = progressHeights[size];

  const label = labelFormat
    ? labelFormat.replace('{{value}}', String(Math.round(pct)))
    : `${Math.round(pct)}%`;

  return (
    <div style={style}>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: spacing[1], fontSize: fontSize.sm, color: colors.text.secondary }}>
          <span />
          <span>{label}</span>
        </div>
      )}
      <div style={{ background: colors.bg.tertiary, borderRadius: '999px', height, overflow: 'hidden' }}>
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            background: color,
            borderRadius: '999px',
            transition: indeterminate ? undefined : 'width 0.3s ease',
            animation: indeterminate ? 'indeterminate 1.5s infinite' : undefined,
          }}
        />
      </div>
    </div>
  );
}

// ============================================================================
// Badge
// ============================================================================

const BADGE_SIZES: Record<string, CSSProperties> = {
  small: { fontSize: fontSize.xs, padding: `2px ${spacing[2]}` },
  medium: { fontSize: fontSize.sm, padding: `3px ${spacing[2]}` },
  large: { fontSize: fontSize.base, padding: `${spacing[1]} ${spacing[3]}` },
};

const BADGE_RADII: Record<string, string> = {
  rounded: radius.sm,
  square: '0',
  pill: radius.full,
};

interface BadgeComponentProps {
  props: BadgeProps;
  style?: CSSProperties;
}

export function BadgeComponent({ props, style }: BadgeComponentProps) {
  const { label, variant = 'default', size = 'medium', dot, outline, shape = 'rounded' } = props;
  const badgeColor = badgeVariants[variant] ?? badgeVariants.default;

  const baseStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: dot ? spacing[2] : undefined,
    borderRadius: BADGE_RADII[shape],
    fontWeight: fw.semibold,
    letterSpacing: '0.02em',
    backgroundColor: outline ? 'transparent' : badgeColor.bg,
    color: outline ? badgeColor.bg : badgeColor.color,
    border: outline ? `1px solid ${badgeColor.bg}` : undefined,
    ...BADGE_SIZES[size],
    ...style,
  };

  return (
    <span style={baseStyle}>
      {dot && (
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: badgeColor.bg, display: 'inline-block' }} />
      )}
      {label}
    </span>
  );
}

// ============================================================================
// Image
// ============================================================================

interface ImageComponentProps {
  props: ImageProps;
  style?: CSSProperties;
}

export function ImageComponent({ props, style }: ImageComponentProps) {
  const { src, alt, width, height, objectFit = 'cover', loading = 'lazy' } = props;

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      style={{
        display: 'block',
        width: width !== undefined ? (typeof width === 'number' ? `${width}px` : width) : '100%',
        height: height !== undefined ? (typeof height === 'number' ? `${height}px` : height) : 'auto',
        objectFit,
        ...style,
      }}
    />
  );
}

// ============================================================================
// Link
// ============================================================================

interface LinkComponentProps {
  props: LinkProps;
  style?: CSSProperties;
}

export function LinkComponent({ props, style }: LinkComponentProps) {
  const { text, href, external, underline = 'hover' } = props;

  const textDecoration = underline === 'always' ? 'underline' : 'none';

  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      style={{
        color: colors.primary,
        textDecoration,
        fontSize: fontSize.base,
        lineHeight: lh.normal,
        ...style,
      }}
    >
      {text}
    </a>
  );
}

// ============================================================================
// Divider
// ============================================================================

interface DividerComponentProps {
  props?: DividerProps;
  style?: CSSProperties;
}

export function DividerComponent({ props, style }: DividerComponentProps) {
  const { orientation = 'horizontal', thickness = 1, color = colors.border.light } = props ?? {};

  if (orientation === 'vertical') {
    return (
      <div style={{
        width: typeof thickness === 'number' ? `${thickness}px` : thickness,
        backgroundColor: color,
        alignSelf: 'stretch',
        ...style,
      }} />
    );
  }

  return (
    <hr style={{
      border: 'none',
      borderTop: `${typeof thickness === 'number' ? thickness : 1}px solid ${color}`,
      margin: `${spacing[2]} 0`,
      ...style,
    }} />
  );
}

// ============================================================================
// Spacer
// ============================================================================

interface SpacerComponentProps {
  props?: SpacerProps;
  style?: CSSProperties;
}

export function SpacerComponent({ props, style }: SpacerComponentProps) {
  const { size = '16px' } = props ?? {};
  const sizeValue = typeof size === 'number' ? `${size}px` : size;

  return <div style={{ width: sizeValue, height: sizeValue, flexShrink: 0, ...style }} />;
}

// ============================================================================
// Alert
// ============================================================================

interface AlertComponentProps {
  props: AlertProps;
  style?: CSSProperties;
}

export function AlertComponent({ props, style }: AlertComponentProps) {
  const { content, title, variant, dismissible } = props;
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const theme = statusVariants[variant as keyof typeof statusVariants] ?? statusVariants.info;

  return (
    <div
      role="alert"
      data-testid="alert"
      data-variant={variant}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: spacing[3],
        padding: `${spacing[3]} ${spacing[4]}`,
        borderLeft: `4px solid ${theme.border}`,
        backgroundColor: theme.bg,
        color: theme.text,
        borderRadius: radius.sm,
        fontSize: fontSize.base,
        lineHeight: lh.normal,
        ...style,
      }}
    >
      <span style={{ fontSize: fontSize.md, lineHeight: lh.normal, flexShrink: 0 }}>{theme.icon}</span>
      <div style={{ flex: 1 }}>
        {title && <div style={{ fontWeight: fw.semibold, marginBottom: spacing[1] }}>{title}</div>}
        <div>{content}</div>
      </div>
      {dismissible && (
        <button
          onClick={() => setDismissed(true)}
          aria-label="Dismiss alert"
          style={{
            background: 'none',
            border: 'none',
            color: theme.text,
            cursor: 'pointer',
            fontSize: fontSize.lg,
            lineHeight: 1,
            padding: `0 ${spacing[1]}`,
            flexShrink: 0,
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}

// ============================================================================
// Callout
// ============================================================================

interface CalloutComponentProps {
  props: CalloutProps;
  style?: CSSProperties;
}

export function CalloutComponent({ props, style }: CalloutComponentProps) {
  const { content, title, variant = 'note', icon } = props;
  const theme = calloutVariants[variant as keyof typeof calloutVariants] ?? calloutVariants.note;
  const displayIcon = icon ?? theme.icon;

  return (
    <div
      data-testid="callout"
      data-variant={variant}
      style={{
        display: 'flex',
        gap: spacing[3],
        padding: spacing[4],
        backgroundColor: theme.bg,
        border: `1px solid ${theme.border}`,
        borderRadius: radius.lg,
        fontSize: fontSize.base,
        lineHeight: lh.relaxed,
        ...style,
      }}
    >
      <span style={{ fontSize: fontSize.xl, lineHeight: 1.4, flexShrink: 0 }}>{displayIcon}</span>
      <div style={{ flex: 1 }}>
        {title && <div style={{ fontWeight: fw.semibold, marginBottom: spacing[1] }}>{title}</div>}
        <div>{content}</div>
      </div>
    </div>
  );
}

// ============================================================================
// Embed
// ============================================================================

interface EmbedComponentProps {
  props: EmbedProps;
  style?: CSSProperties;
}

export function EmbedComponent({ props, style }: EmbedComponentProps) {
  const { src, title, width, height = 400, sandbox = 'allow-scripts allow-same-origin', allow } = props;

  return (
    <iframe
      src={src}
      title={title ?? 'Embedded content'}
      data-testid="embed"
      sandbox={sandbox}
      allow={allow}
      style={{
        display: 'block',
        width: width !== undefined ? (typeof width === 'number' ? `${width}px` : width) : '100%',
        height: typeof height === 'number' ? `${height}px` : height,
        border: `1px solid ${colors.border.light}`,
        borderRadius: radius.sm,
        ...style,
      }}
    />
  );
}
