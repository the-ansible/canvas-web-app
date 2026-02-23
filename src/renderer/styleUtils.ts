/**
 * styleUtils — converts the schema's StyleOverrides to React CSSProperties.
 */
import type { CSSProperties } from 'react';
import type { StyleOverrides, Spacing, Size } from '../types';

/** Convert a Size value to a CSS string. Numbers become px values. */
export function toPixels(size: Size | undefined): string | undefined {
  if (size === undefined) return undefined;
  if (typeof size === 'number') return `${size}px`;
  return size;
}

/** Convert a Spacing object to a CSS shorthand string. */
export function spacingToCss(spacing: Spacing | undefined): string | undefined {
  if (!spacing) return undefined;

  if (spacing.all !== undefined) return toPixels(spacing.all);

  const top = toPixels(spacing.vertical ?? spacing.top) ?? '0';
  const right = toPixels(spacing.horizontal ?? spacing.right) ?? '0';
  const bottom = toPixels(spacing.vertical ?? spacing.bottom) ?? '0';
  const left = toPixels(spacing.horizontal ?? spacing.left) ?? '0';

  if (top === bottom && right === left) {
    if (top === right) return top;
    return `${top} ${right}`;
  }
  return `${top} ${right} ${bottom} ${left}`;
}

/**
 * Convert StyleOverrides (schema) → React CSSProperties.
 * Unknown keys are passed through as-is (the schema allows [key: string]: any).
 */
export function styleOverridesToCss(style: StyleOverrides | undefined): CSSProperties {
  if (!style) return {};

  const {
    width,
    height,
    minWidth,
    minHeight,
    maxWidth,
    maxHeight,
    margin,
    padding,
    backgroundColor,
    color,
    border,
    borderRadius,
    fontSize,
    fontWeight,
    textAlign,
    display,
    gap,
    opacity,
    boxShadow,
    // Collect rest for passthrough
    ...rest
  } = style;

  const css: CSSProperties = {};

  if (width !== undefined) css.width = toPixels(width);
  if (height !== undefined) css.height = toPixels(height);
  if (minWidth !== undefined) css.minWidth = toPixels(minWidth);
  if (minHeight !== undefined) css.minHeight = toPixels(minHeight);
  if (maxWidth !== undefined) css.maxWidth = toPixels(maxWidth);
  if (maxHeight !== undefined) css.maxHeight = toPixels(maxHeight);
  if (margin !== undefined) css.margin = spacingToCss(margin);
  if (padding !== undefined) css.padding = spacingToCss(padding);
  if (backgroundColor !== undefined) css.backgroundColor = backgroundColor;
  if (color !== undefined) css.color = color;
  if (border !== undefined) css.border = border;
  if (borderRadius !== undefined) css.borderRadius = toPixels(borderRadius);
  if (fontSize !== undefined) css.fontSize = toPixels(fontSize);
  if (fontWeight !== undefined) css.fontWeight = fontWeight as CSSProperties['fontWeight'];
  if (textAlign !== undefined) css.textAlign = textAlign;
  if (display !== undefined) css.display = display;
  if (gap !== undefined) css.gap = toPixels(gap);
  if (opacity !== undefined) css.opacity = opacity;
  if (boxShadow !== undefined) css.boxShadow = boxShadow;

  // Pass through unknown keys (camelCase CSS properties).
  Object.assign(css, rest);

  return css;
}
