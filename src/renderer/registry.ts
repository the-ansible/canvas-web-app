/**
 * Component Registry
 *
 * Maps component type strings to their rendering functions.
 * This is the single source of truth for what types are supported.
 *
 * To add a new component type:
 *   1. Create its React component implementation
 *   2. Import it here
 *   3. Add an entry to REGISTRY
 */
import type { ComponentType } from '../types';

/**
 * Each registry entry is a tag indicating which render path to use.
 * The ComponentRenderer handles the actual prop injection and rendering.
 *
 * Possible tags:
 *   - 'known'    → has a registered implementation
 *   - 'unknown'  → no implementation found (renders fallback)
 */
export type RegistryEntry = { tag: 'known' } | { tag: 'unknown' };

/** Set of all registered component types. */
export const REGISTERED_TYPES = new Set<ComponentType>([
  // Layout
  'container',
  'row',
  'column',
  'grid',
  'stack',
  'tabs',
  'accordion',
  // Text
  'text',
  'heading',
  'markdown',
  'code',
  // Data Display
  'table',
  'list',
  'key-value',
  'tree',
  'card',
  'tag',
  'stat',
  // Charts
  'chart',
  // Form Fields
  'input',
  'textarea',
  'select',
  'multiselect',
  'checkbox',
  'radio',
  'slider',
  'toggle',
  'file',
  'button',
  'button-group',
  'confirm-dialog',
  'toast',
  'inline-edit',
  'action-menu',
  'form',
  // Rich Content
  'progress',
  'badge',
  'image',
  'link',
  'divider',
  'spacer',
  'alert',
  'callout',
  'embed',
  // Meta-Components
  'conditional',
  'loading',
  'error-boundary',
]);

/**
 * Check if a type string is registered.
 * Accepts any string for forward-compatibility with unknown types.
 */
export function isRegistered(type: string): type is ComponentType {
  return REGISTERED_TYPES.has(type as ComponentType);
}
