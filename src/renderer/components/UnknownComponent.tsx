/**
 * Fallback rendered when a component type is not registered in the registry.
 */
import type { CSSProperties } from 'react';
import { colors, fontSize, radius, spacing } from '../../theme';

interface UnknownComponentProps {
  componentType: string;
  componentId: string;
  style?: CSSProperties;
}

export function UnknownComponent({ componentType, componentId, style }: UnknownComponentProps) {
  return (
    <div
      data-testid={`unknown-component-${componentId}`}
      style={{
        border: `2px dashed ${colors.warning}`,
        borderRadius: radius.md,
        padding: `${spacing[3]} ${spacing[4]}`,
        background: colors.warningLight,
        color: colors.warningDark,
        fontSize: fontSize.sm,
        fontFamily: 'monospace',
        ...style,
      }}
    >
      <strong>Unknown component type:</strong> <code>{componentType}</code>
      <div style={{ fontSize: fontSize.xs, color: colors.text.disabled, marginTop: spacing[1] }}>
        Component ID: {componentId}. Register this type in the component registry to render it.
      </div>
    </div>
  );
}
