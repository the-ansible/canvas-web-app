/**
 * Renderer public API
 *
 * Usage:
 *   import { CanvasProvider, CanvasRenderer } from '@/renderer';
 *
 *   <CanvasProvider onEvent={handleEvent}>
 *     <CanvasRenderer root={descriptor.root} />
 *   </CanvasProvider>
 */
export { CanvasProvider, useCanvas, useComponentState } from './CanvasContext';
export type { CanvasContextValue, CanvasState, ComponentState, DispatchedEvent } from './CanvasContext';
export { ComponentRenderer, CanvasRenderer } from './ComponentRenderer';
export { isRegistered, REGISTERED_TYPES } from './registry';
export { styleOverridesToCss } from './styleUtils';
export { buildEventHandlers } from './eventUtils';
