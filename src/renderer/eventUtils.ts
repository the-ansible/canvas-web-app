/**
 * eventUtils — wires ActionEvent definitions from the schema to DOM event handlers.
 *
 * Each component receives a `dispatch` function from CanvasContext. This module
 * builds the concrete React event handler props from the component's `events` array.
 */
import type { ActionEvent, ComponentId } from '../types';
import type { DispatchedEvent } from './CanvasContext';

type Dispatcher = (event: DispatchedEvent) => void;

/** React event handler map keyed by React prop name (onClick, onChange, etc.) */
export type EventHandlerMap = Record<string, (e: React.SyntheticEvent) => void>;

/** Map schema event type → React prop name. */
const EVENT_TYPE_TO_PROP: Record<ActionEvent['type'], string> = {
  click: 'onClick',
  submit: 'onSubmit',
  change: 'onChange',
  input: 'onInput',
  focus: 'onFocus',
  blur: 'onBlur',
  custom: 'onClick', // default custom → onClick
};

/**
 * Build a React event handler map from a component's `events` array.
 *
 * Multiple handlers for the same event type are composed: all fire in order.
 *
 * @param componentId - ID of the component (sent with each dispatched event)
 * @param events - the `events` field from the ComponentNode
 * @param dispatch - canvas dispatch function
 */
export function buildEventHandlers(
  componentId: ComponentId,
  events: ActionEvent[] | undefined,
  dispatch: Dispatcher,
): EventHandlerMap {
  if (!events || events.length === 0) return {};

  // Group handlers by React prop name so we can compose multiple for the same type.
  const groups: Record<string, Array<(e: React.SyntheticEvent) => void>> = {};

  for (const rawEvent of events) {
    // Support both string shorthand ("click") and full ActionEvent objects ({ type, action }).
    const event: ActionEvent = typeof rawEvent === 'string'
      ? { type: rawEvent as ActionEvent['type'], action: { type: 'emit', eventName: rawEvent } }
      : rawEvent;
    const propName = EVENT_TYPE_TO_PROP[event.type] ?? 'onClick';

    const handler = (e: React.SyntheticEvent) => {
      // Prevent default only for submit events (keep forms from navigating).
      if (event.type === 'submit') e.preventDefault();

      // Extract value from the DOM event if available.
      let value: unknown;
      const target = e.target as HTMLInputElement | null;
      if (target) {
        if (target.type === 'checkbox') {
          value = target.checked;
        } else if (target.value !== undefined) {
          value = target.value;
        }
      }

      dispatch({
        componentId,
        eventType: event.type,
        value,
        metadata: {
          actionType: event.action.type,
          // Spread action-specific fields so the external handler can act on them.
          ...event.action,
        },
      });
    };

    if (!groups[propName]) groups[propName] = [];
    groups[propName].push(handler);
  }

  // Compose multiple handlers for the same prop into a single function.
  const result: EventHandlerMap = {};
  for (const [propName, handlers] of Object.entries(groups)) {
    result[propName] = (e: React.SyntheticEvent) => {
      for (const h of handlers) h(e);
    };
  }

  return result;
}

/**
 * Build a simple change handler for form-field components that automatically
 * updates component state (value) when the user interacts with the field.
 */
export function buildChangeHandler(
  componentId: ComponentId,
  dispatch: Dispatcher,
): (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void {
  return (e) => {
    const target = e.target as HTMLInputElement;
    const value = target.type === 'checkbox' ? target.checked : target.value;
    dispatch({ componentId, eventType: 'change', value });
  };
}
