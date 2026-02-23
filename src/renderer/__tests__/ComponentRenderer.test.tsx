/**
 * ComponentRenderer tests
 *
 * Success criteria:
 *   ✅ Renderer correctly handles 5+ levels of nesting
 *   ✅ Unknown component types show a clear fallback
 *   ✅ Event handlers fire and propagate
 *   ✅ State bindings update reactively
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ComponentRenderer, CanvasRenderer } from '../ComponentRenderer';
import { CanvasProvider } from '../CanvasContext';
import type { ComponentNode } from '../../types';

// ============================================================================
// Test helpers
// ============================================================================

function renderWithCanvas(
  node: ComponentNode,
  onEvent?: (event: any) => void,
) {
  return render(
    <CanvasProvider onEvent={onEvent}>
      <ComponentRenderer node={node} />
    </CanvasProvider>,
  );
}

// Utility: build a stack of `depth` nested containers.
function nestedContainers(depth: number, leaf: ComponentNode): ComponentNode {
  let current: ComponentNode = leaf;
  for (let i = depth - 1; i >= 0; i--) {
    current = {
      id: `container-${i}`,
      type: 'container',
      children: [current],
    };
  }
  return current;
}

// ============================================================================
// 1. Known component types
// ============================================================================

describe('ComponentRenderer — known types', () => {
  it('renders a text component', () => {
    const node: ComponentNode = {
      id: 'text-1',
      type: 'text',
      props: { content: 'Hello, World!' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Hello, World!')).toBeTruthy();
  });

  it('renders a heading component with correct level', () => {
    const node: ComponentNode = {
      id: 'heading-1',
      type: 'heading',
      props: { content: 'My Title', level: 2 },
    };
    renderWithCanvas(node);
    const el = screen.getByText('My Title');
    expect(el.tagName).toBe('H2');
  });

  it('renders a button component', () => {
    const node: ComponentNode = {
      id: 'btn-1',
      type: 'button',
      props: { label: 'Click Me' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Click Me')).toBeTruthy();
  });

  it('renders a badge component', () => {
    const node: ComponentNode = {
      id: 'badge-1',
      type: 'badge',
      props: { label: 'Active', variant: 'success' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Active')).toBeTruthy();
  });

  it('renders a divider', () => {
    const node: ComponentNode = { id: 'div-1', type: 'divider' };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('hr')).toBeTruthy();
  });

  it('renders a spacer', () => {
    const node: ComponentNode = { id: 'spc-1', type: 'spacer', props: { size: '32px' } };
    const { container } = renderWithCanvas(node);
    expect(container.firstChild).toBeTruthy();
  });
});

// ============================================================================
// 2. Unknown component fallback
// ============================================================================

describe('ComponentRenderer — unknown type fallback', () => {
  it('renders the UnknownComponent fallback for an unregistered type', () => {
    const node: ComponentNode = {
      id: 'mystery-1',
      type: 'some-future-widget' as any,
      props: {},
    };
    renderWithCanvas(node);
    expect(screen.getByTestId('unknown-component-mystery-1')).toBeTruthy();
    expect(screen.getByText(/Unknown component type/i)).toBeTruthy();
    expect(screen.getByText('some-future-widget')).toBeTruthy();
  });

  it('shows the component ID in the fallback message', () => {
    const node: ComponentNode = {
      id: 'exotic-id-99',
      type: 'custom-widget' as any,
    };
    renderWithCanvas(node);
    expect(screen.getByText(/exotic-id-99/)).toBeTruthy();
  });

  it('renders fallback for each unknown child in a container', () => {
    const node: ComponentNode = {
      id: 'parent',
      type: 'stack',
      children: [
        { id: 'u1', type: 'widget-a' as any },
        { id: 'u2', type: 'widget-b' as any },
      ],
    };
    renderWithCanvas(node);
    expect(screen.getByTestId('unknown-component-u1')).toBeTruthy();
    expect(screen.getByTestId('unknown-component-u2')).toBeTruthy();
  });
});

// ============================================================================
// 3. Deep nesting (5+ levels)
// ============================================================================

describe('ComponentRenderer — deep nesting', () => {
  it('correctly renders 5 levels of nesting', () => {
    const leaf: ComponentNode = {
      id: 'deep-leaf',
      type: 'text',
      props: { content: 'I am deeply nested' },
    };
    const root = nestedContainers(5, leaf);
    renderWithCanvas(root);
    expect(screen.getByText('I am deeply nested')).toBeTruthy();
  });

  it('correctly renders 7 levels of nesting', () => {
    const leaf: ComponentNode = {
      id: 'very-deep-leaf',
      type: 'heading',
      props: { content: 'Level 7', level: 3 },
    };
    const root = nestedContainers(7, leaf);
    renderWithCanvas(root);
    expect(screen.getByText('Level 7')).toBeTruthy();
  });

  it('renders 5-level nested stack → grid → container → card → text', () => {
    const node: ComponentNode = {
      id: 'level-1-stack',
      type: 'stack',
      children: [{
        id: 'level-2-grid',
        type: 'grid',
        props: { columns: 1 },
        children: [{
          id: 'level-3-container',
          type: 'container',
          children: [{
            id: 'level-4-card',
            type: 'card',
            props: { title: 'Nested Card' },
            children: [{
              id: 'level-5-text',
              type: 'text',
              props: { content: 'Nested inside card' },
            }],
          }],
        }],
      }],
    };
    renderWithCanvas(node);
    expect(screen.getByText('Nested Card')).toBeTruthy();
    expect(screen.getByText('Nested inside card')).toBeTruthy();
  });

  it('renders siblings at each nesting level without collision', () => {
    const root: ComponentNode = {
      id: 'root',
      type: 'stack',
      children: [
        {
          id: 'left',
          type: 'container',
          children: [
            { id: 'left-inner', type: 'text', props: { content: 'Left' } },
          ],
        },
        {
          id: 'right',
          type: 'container',
          children: [
            {
              id: 'right-inner',
              type: 'container',
              children: [
                { id: 'right-deep', type: 'text', props: { content: 'Right Deep' } },
              ],
            },
          ],
        },
      ],
    };
    renderWithCanvas(root);
    expect(screen.getByText('Left')).toBeTruthy();
    expect(screen.getByText('Right Deep')).toBeTruthy();
  });
});

// ============================================================================
// 4. Event handler wiring
// ============================================================================

describe('ComponentRenderer — event handlers', () => {
  it('fires onClick event for a button click', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'btn-evt',
      type: 'button',
      props: { label: 'Fire' },
      events: [{
        type: 'click',
        action: { type: 'callback', callbackId: 'my-callback' },
      }],
    };
    renderWithCanvas(node, onEvent);
    fireEvent.click(screen.getByText('Fire'));
    expect(onEvent).toHaveBeenCalledOnce();
    expect(onEvent).toHaveBeenCalledWith(expect.objectContaining({
      componentId: 'btn-evt',
      eventType: 'click',
    }));
  });

  it('fires multiple events for the same component action', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'multi-btn',
      type: 'button',
      props: { label: 'Multi' },
      events: [
        { type: 'click', action: { type: 'callback', callbackId: 'cb-1' } },
        { type: 'click', action: { type: 'emit', eventName: 'my-event' } },
      ],
    };
    renderWithCanvas(node, onEvent);
    fireEvent.click(screen.getByText('Multi'));
    // Both click handlers compose into one; onEvent called twice (once per handler).
    expect(onEvent).toHaveBeenCalledTimes(2);
  });

  it('propagates event metadata from action definition', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'btn-meta',
      type: 'button',
      props: { label: 'Meta' },
      events: [{
        type: 'click',
        action: { type: 'callback', callbackId: 'action-123', payload: { key: 'val' } },
      }],
    };
    renderWithCanvas(node, onEvent);
    fireEvent.click(screen.getByText('Meta'));
    const [call] = onEvent.mock.calls;
    const dispatchedEvent = call[0];
    expect(dispatchedEvent.metadata).toMatchObject({
      actionType: 'callback',
      callbackId: 'action-123',
    });
  });

  it('fires onChange for an input and updates state', async () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'input-evt',
      type: 'input',
      props: { name: 'username', label: 'Username', defaultValue: '' },
    };
    renderWithCanvas(node, onEvent);
    const input = screen.getByRole('textbox');
    await act(async () => {
      fireEvent.change(input, { target: { value: 'jane' } });
    });
    expect(onEvent).toHaveBeenCalledWith(expect.objectContaining({
      componentId: 'input-evt',
      eventType: 'change',
      value: 'jane',
    }));
  });

  it('fires onFocus and onBlur events', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'input-focus',
      type: 'input',
      props: { name: 'field' },
      events: [
        { type: 'focus', action: { type: 'callback', callbackId: 'focus-cb' } },
        { type: 'blur', action: { type: 'callback', callbackId: 'blur-cb' } },
      ],
    };
    renderWithCanvas(node, onEvent);
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.blur(input);
    const eventTypes = onEvent.mock.calls.map((c: any[]) => c[0].eventType);
    expect(eventTypes).toContain('focus');
    expect(eventTypes).toContain('blur');
  });
});

// ============================================================================
// 5. State bindings (reactive updates)
// ============================================================================

describe('ComponentRenderer — state bindings', () => {
  it('reflects typed value in the input after change event', async () => {
    const node: ComponentNode = {
      id: 'state-input',
      type: 'input',
      props: { name: 'email', label: 'Email', defaultValue: '' },
    };
    renderWithCanvas(node);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: 'test@example.com' } });
    });
    expect(input.value).toBe('test@example.com');
  });

  it('reflects checkbox checked state after toggle', async () => {
    const node: ComponentNode = {
      id: 'state-cb',
      type: 'checkbox',
      props: { name: 'agree', label: 'Agree', defaultValue: false },
    };
    renderWithCanvas(node);
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    await act(async () => {
      fireEvent.click(checkbox);
    });
    expect(checkbox.checked).toBe(true);
  });

  it('updates state via canvasState and re-renders input value', async () => {
    // This component reads value from canvasState.
    // We test that dispatch({ value }) causes state update and re-render.
    const node: ComponentNode = {
      id: 'reactive-input',
      type: 'input',
      props: { name: 'reactive', label: 'Reactive', defaultValue: 'initial' },
    };

    let rendered = render(
      <CanvasProvider>
        <ComponentRenderer node={node} />
      </CanvasProvider>,
    );

    const input = rendered.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('initial');

    await act(async () => {
      fireEvent.change(input, { target: { value: 'updated' } });
    });

    expect(input.value).toBe('updated');
  });

  it('renders correct initial value from componentState when provided via CanvasProvider', () => {
    const node: ComponentNode = {
      id: 'prefilled-input',
      type: 'input',
      props: { name: 'pre', label: 'Pre', defaultValue: 'fallback' },
    };

    render(
      <CanvasProvider initialState={{ 'prefilled-input': { value: 'from-state' } }}>
        <ComponentRenderer node={node} />
      </CanvasProvider>,
    );

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('from-state');
  });

  it('renders tabs with reactive state (active tab switch)', async () => {
    const node: ComponentNode = {
      id: 'tabs-1',
      type: 'tabs',
      props: {
        tabs: [
          { id: 'tab-a', label: 'Tab A', children: [{ id: 'ta-content', type: 'text', props: { content: 'Content A' } }] },
          { id: 'tab-b', label: 'Tab B', children: [{ id: 'tb-content', type: 'text', props: { content: 'Content B' } }] },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Content A')).toBeTruthy();
    expect(screen.queryByText('Content B')).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByText('Tab B'));
    });

    expect(screen.getByText('Content B')).toBeTruthy();
    expect(screen.queryByText('Content A')).toBeNull();
  });
});

// ============================================================================
// 6. Visibility / condition guard
// ============================================================================

describe('ComponentRenderer — visibility guards', () => {
  it('does not render a node with visible=false', () => {
    const node: ComponentNode = {
      id: 'hidden',
      type: 'text',
      props: { content: 'You should not see me' },
      visible: false,
    };
    renderWithCanvas(node);
    expect(screen.queryByText('You should not see me')).toBeNull();
  });

  it('does not render a node with condition=false', () => {
    const node: ComponentNode = {
      id: 'cond-hidden',
      type: 'text',
      props: { content: 'Conditional hidden' },
      condition: false,
    };
    renderWithCanvas(node);
    expect(screen.queryByText('Conditional hidden')).toBeNull();
  });

  it('renders a node with condition=true', () => {
    const node: ComponentNode = {
      id: 'cond-shown',
      type: 'text',
      props: { content: 'Conditional shown' },
      condition: true,
    };
    renderWithCanvas(node);
    expect(screen.getByText('Conditional shown')).toBeTruthy();
  });
});

// ============================================================================
// 7. Style application
// ============================================================================

describe('ComponentRenderer — style application', () => {
  it('applies backgroundColor from StyleOverrides', () => {
    const node: ComponentNode = {
      id: 'styled',
      type: 'container',
      style: { backgroundColor: 'red' },
      children: [{ id: 'child', type: 'text', props: { content: 'styled' } }],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.backgroundColor).toBe('red');
  });

  it('converts numeric width to px string', () => {
    const node: ComponentNode = {
      id: 'wide',
      type: 'container',
      style: { width: 400 },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.width).toBe('400px');
  });
});

// ============================================================================
// 8. CanvasRenderer (root entry point)
// ============================================================================

describe('CanvasRenderer', () => {
  it('renders a root node via CanvasRenderer', () => {
    const root: ComponentNode = {
      id: 'root',
      type: 'heading',
      props: { content: 'Canvas Root', level: 1 },
    };
    render(
      <CanvasProvider>
        <CanvasRenderer root={root} />
      </CanvasProvider>,
    );
    expect(screen.getByText('Canvas Root')).toBeTruthy();
  });
});
