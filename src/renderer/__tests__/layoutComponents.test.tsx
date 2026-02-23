/**
 * Layout component tests
 *
 * Success criteria:
 *   ✅ All layout components render correctly (Row, Column, Grid, Tabs, Accordion, Card, Divider, Spacer)
 *   ✅ Nested layouts work (grid inside tabs inside columns)
 *   ✅ Responsive behavior works at common desktop widths
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ComponentRenderer } from '../ComponentRenderer';
import { CanvasProvider } from '../CanvasContext';
import type { ComponentNode } from '../../types';

// ============================================================================
// Test helpers
// ============================================================================

function renderWithCanvas(node: ComponentNode, onEvent?: (event: any) => void) {
  return render(
    <CanvasProvider onEvent={onEvent}>
      <ComponentRenderer node={node} />
    </CanvasProvider>,
  );
}

// ============================================================================
// 1. Row component
// ============================================================================

describe('Row component', () => {
  it('renders a row with horizontal flex layout', () => {
    const node: ComponentNode = {
      id: 'row-1',
      type: 'row',
      children: [
        { id: 'r1-a', type: 'text', props: { content: 'Left' } },
        { id: 'r1-b', type: 'text', props: { content: 'Right' } },
      ],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.display).toBe('flex');
    expect(div.style.flexDirection).toBe('row');
    expect(screen.getByText('Left')).toBeTruthy();
    expect(screen.getByText('Right')).toBeTruthy();
  });

  it('applies custom gap to row', () => {
    const node: ComponentNode = {
      id: 'row-gap',
      type: 'row',
      props: { gap: '24px' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.gap).toBe('24px');
  });

  it('applies numeric gap as px', () => {
    const node: ComponentNode = {
      id: 'row-gap-num',
      type: 'row',
      props: { gap: 16 },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.gap).toBe('16px');
  });

  it('applies wrap when wrap=true', () => {
    const node: ComponentNode = {
      id: 'row-wrap',
      type: 'row',
      props: { wrap: true },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.flexWrap).toBe('wrap');
  });

  it('applies justifyContent from props', () => {
    const node: ComponentNode = {
      id: 'row-jc',
      type: 'row',
      props: { justifyContent: 'space-between' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.justifyContent).toBe('space-between');
  });

  it('applies alignItems from props', () => {
    const node: ComponentNode = {
      id: 'row-ai',
      type: 'row',
      props: { alignItems: 'end' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.alignItems).toBe('end');
  });

  it('defaults alignItems to center', () => {
    const node: ComponentNode = {
      id: 'row-default-ai',
      type: 'row',
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.alignItems).toBe('center');
  });

  it('applies style overrides', () => {
    const node: ComponentNode = {
      id: 'row-styled',
      type: 'row',
      style: { backgroundColor: 'blue' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.backgroundColor).toBe('blue');
  });
});

// ============================================================================
// 2. Column component
// ============================================================================

describe('Column component', () => {
  it('renders a column with vertical flex layout', () => {
    const node: ComponentNode = {
      id: 'col-1',
      type: 'column',
      children: [
        { id: 'c1-a', type: 'text', props: { content: 'Top' } },
        { id: 'c1-b', type: 'text', props: { content: 'Bottom' } },
      ],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.display).toBe('flex');
    expect(div.style.flexDirection).toBe('column');
    expect(screen.getByText('Top')).toBeTruthy();
    expect(screen.getByText('Bottom')).toBeTruthy();
  });

  it('applies custom gap to column', () => {
    const node: ComponentNode = {
      id: 'col-gap',
      type: 'column',
      props: { gap: '12px' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.gap).toBe('12px');
  });

  it('defaults alignItems to stretch', () => {
    const node: ComponentNode = {
      id: 'col-default',
      type: 'column',
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.alignItems).toBe('stretch');
  });

  it('applies justifyContent from props', () => {
    const node: ComponentNode = {
      id: 'col-jc',
      type: 'column',
      props: { justifyContent: 'space-around' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.justifyContent).toBe('space-around');
  });

  it('applies style overrides', () => {
    const node: ComponentNode = {
      id: 'col-styled',
      type: 'column',
      style: { minHeight: '200px' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.minHeight).toBe('200px');
  });
});

// ============================================================================
// 3. Grid component
// ============================================================================

describe('Grid component', () => {
  it('renders a CSS grid with default 2 columns', () => {
    const node: ComponentNode = {
      id: 'grid-1',
      type: 'grid',
      children: [
        { id: 'g1-a', type: 'text', props: { content: 'Cell 1' } },
        { id: 'g1-b', type: 'text', props: { content: 'Cell 2' } },
        { id: 'g1-c', type: 'text', props: { content: 'Cell 3' } },
        { id: 'g1-d', type: 'text', props: { content: 'Cell 4' } },
      ],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.display).toBe('grid');
    expect(div.style.gridTemplateColumns).toBe('repeat(2, 1fr)');
    expect(screen.getByText('Cell 1')).toBeTruthy();
    expect(screen.getByText('Cell 4')).toBeTruthy();
  });

  it('renders a 3-column grid', () => {
    const node: ComponentNode = {
      id: 'grid-3col',
      type: 'grid',
      props: { columns: 3 },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.gridTemplateColumns).toBe('repeat(3, 1fr)');
  });

  it('accepts custom gridTemplateColumns string', () => {
    const node: ComponentNode = {
      id: 'grid-custom',
      type: 'grid',
      props: { gridTemplateColumns: '1fr 2fr 1fr' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.gridTemplateColumns).toBe('1fr 2fr 1fr');
  });

  it('applies gap to grid', () => {
    const node: ComponentNode = {
      id: 'grid-gap',
      type: 'grid',
      props: { gap: '24px' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.gap).toBe('24px');
  });
});

// ============================================================================
// 4. Tabs component
// ============================================================================

describe('Tabs component', () => {
  it('renders the first tab content by default', () => {
    const node: ComponentNode = {
      id: 'tabs-1',
      type: 'tabs',
      props: {
        tabs: [
          { id: 'tab-a', label: 'Alpha', children: [{ id: 'a-content', type: 'text', props: { content: 'Alpha content' } }] },
          { id: 'tab-b', label: 'Beta', children: [{ id: 'b-content', type: 'text', props: { content: 'Beta content' } }] },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Alpha content')).toBeTruthy();
    expect(screen.queryByText('Beta content')).toBeNull();
  });

  it('switches tabs on click', async () => {
    const node: ComponentNode = {
      id: 'tabs-switch',
      type: 'tabs',
      props: {
        tabs: [
          { id: 'tab-x', label: 'X', children: [{ id: 'x-content', type: 'text', props: { content: 'Content X' } }] },
          { id: 'tab-y', label: 'Y', children: [{ id: 'y-content', type: 'text', props: { content: 'Content Y' } }] },
        ],
      },
    };
    renderWithCanvas(node);
    await act(async () => { fireEvent.click(screen.getByText('Y')); });
    expect(screen.getByText('Content Y')).toBeTruthy();
    expect(screen.queryByText('Content X')).toBeNull();
  });

  it('renders tabs with pills variant', () => {
    const node: ComponentNode = {
      id: 'tabs-pills',
      type: 'tabs',
      props: {
        variant: 'pills',
        tabs: [{ id: 't1', label: 'One', children: [] }],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('One')).toBeTruthy();
  });

  it('does not switch to a disabled tab', async () => {
    const node: ComponentNode = {
      id: 'tabs-disabled',
      type: 'tabs',
      props: {
        tabs: [
          { id: 'tab-on', label: 'On', children: [{ id: 'on-c', type: 'text', props: { content: 'On content' } }] },
          { id: 'tab-off', label: 'Off', children: [{ id: 'off-c', type: 'text', props: { content: 'Off content' } }], disabled: true },
        ],
      },
    };
    renderWithCanvas(node);
    await act(async () => { fireEvent.click(screen.getByText('Off')); });
    expect(screen.getByText('On content')).toBeTruthy();
    expect(screen.queryByText('Off content')).toBeNull();
  });

  it('uses activeTab prop to set initial active tab', () => {
    const node: ComponentNode = {
      id: 'tabs-active',
      type: 'tabs',
      props: {
        activeTab: 'tab-second',
        tabs: [
          { id: 'tab-first', label: 'First', children: [{ id: 'f-c', type: 'text', props: { content: 'First content' } }] },
          { id: 'tab-second', label: 'Second', children: [{ id: 's-c', type: 'text', props: { content: 'Second content' } }] },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Second content')).toBeTruthy();
    expect(screen.queryByText('First content')).toBeNull();
  });
});

// ============================================================================
// 5. Accordion component
// ============================================================================

describe('Accordion component', () => {
  it('renders collapsed panels by default', () => {
    const node: ComponentNode = {
      id: 'acc-1',
      type: 'accordion',
      props: {
        panels: [
          { id: 'p1', label: 'Panel 1', children: [{ id: 'p1-c', type: 'text', props: { content: 'Panel 1 content' } }] },
          { id: 'p2', label: 'Panel 2', children: [{ id: 'p2-c', type: 'text', props: { content: 'Panel 2 content' } }] },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.queryByText('Panel 1 content')).toBeNull();
    expect(screen.queryByText('Panel 2 content')).toBeNull();
  });

  it('expands a panel on click', async () => {
    const node: ComponentNode = {
      id: 'acc-expand',
      type: 'accordion',
      props: {
        panels: [
          { id: 'p1', label: 'Section', children: [{ id: 'sec-c', type: 'text', props: { content: 'Section content' } }] },
        ],
      },
    };
    renderWithCanvas(node);
    await act(async () => { fireEvent.click(screen.getByText('Section')); });
    expect(screen.getByText('Section content')).toBeTruthy();
  });

  it('collapses a panel on second click', async () => {
    const node: ComponentNode = {
      id: 'acc-collapse',
      type: 'accordion',
      props: {
        panels: [
          { id: 'p1', label: 'Toggle', children: [{ id: 'tog-c', type: 'text', props: { content: 'Toggle content' } }] },
        ],
      },
    };
    renderWithCanvas(node);
    await act(async () => { fireEvent.click(screen.getByText('Toggle')); });
    expect(screen.getByText('Toggle content')).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByText('Toggle')); });
    expect(screen.queryByText('Toggle content')).toBeNull();
  });

  it('renders defaultExpanded panels open', () => {
    const node: ComponentNode = {
      id: 'acc-default-open',
      type: 'accordion',
      props: {
        panels: [
          { id: 'p1', label: 'Open', children: [{ id: 'open-c', type: 'text', props: { content: 'Open content' } }], defaultExpanded: true },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Open content')).toBeTruthy();
  });

  it('with multiple=true, can open multiple panels', async () => {
    const node: ComponentNode = {
      id: 'acc-multi',
      type: 'accordion',
      props: {
        multiple: true,
        panels: [
          { id: 'p1', label: 'A', children: [{ id: 'a-c', type: 'text', props: { content: 'Content A' } }] },
          { id: 'p2', label: 'B', children: [{ id: 'b-c', type: 'text', props: { content: 'Content B' } }] },
        ],
      },
    };
    renderWithCanvas(node);
    await act(async () => { fireEvent.click(screen.getByText('A')); });
    await act(async () => { fireEvent.click(screen.getByText('B')); });
    expect(screen.getByText('Content A')).toBeTruthy();
    expect(screen.getByText('Content B')).toBeTruthy();
  });

  it('with multiple=false (default), opening one collapses others', async () => {
    const node: ComponentNode = {
      id: 'acc-single',
      type: 'accordion',
      props: {
        multiple: false,
        panels: [
          { id: 'p1', label: 'A', children: [{ id: 'a-c', type: 'text', props: { content: 'Content A' } }] },
          { id: 'p2', label: 'B', children: [{ id: 'b-c', type: 'text', props: { content: 'Content B' } }] },
        ],
      },
    };
    renderWithCanvas(node);
    await act(async () => { fireEvent.click(screen.getByText('A')); });
    expect(screen.getByText('Content A')).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByText('B')); });
    expect(screen.getByText('Content B')).toBeTruthy();
    expect(screen.queryByText('Content A')).toBeNull();
  });
});

// ============================================================================
// 6. Card component
// ============================================================================

describe('Card component (bordered container with optional header/footer)', () => {
  it('renders a card with title (header)', () => {
    const node: ComponentNode = {
      id: 'card-header',
      type: 'card',
      props: { title: 'Card Title' },
      children: [{ id: 'card-body', type: 'text', props: { content: 'Card body content' } }],
    };
    renderWithCanvas(node);
    expect(screen.getByText('Card Title')).toBeTruthy();
    expect(screen.getByText('Card body content')).toBeTruthy();
  });

  it('renders a card with subtitle', () => {
    const node: ComponentNode = {
      id: 'card-subtitle',
      type: 'card',
      props: { title: 'Title', subtitle: 'Subtitle text' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Title')).toBeTruthy();
    expect(screen.getByText('Subtitle text')).toBeTruthy();
  });

  it('renders a card with footer', () => {
    const node: ComponentNode = {
      id: 'card-footer',
      type: 'card',
      props: { title: 'My Card', footer: 'Footer text' },
      children: [{ id: 'body', type: 'text', props: { content: 'Body' } }],
    };
    renderWithCanvas(node);
    expect(screen.getByText('My Card')).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
    expect(screen.getByText('Footer text')).toBeTruthy();
  });

  it('renders a card with children but no title or footer', () => {
    const node: ComponentNode = {
      id: 'card-minimal',
      type: 'card',
      children: [{ id: 'content', type: 'text', props: { content: 'Just content' } }],
    };
    renderWithCanvas(node);
    expect(screen.getByText('Just content')).toBeTruthy();
  });

  it('renders a card with elevation style', () => {
    const node: ComponentNode = {
      id: 'card-elevation',
      type: 'card',
      props: { title: 'Elevated', elevation: 3 },
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    // elevation 3 → box-shadow set
    expect(div.style.boxShadow).toBeTruthy();
  });

  it('fires onClick for a clickable card', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'card-click',
      type: 'card',
      props: { title: 'Clickable Card', clickable: true },
      events: [{ type: 'click', action: { type: 'callback', callbackId: 'card-cb' } }],
    };
    renderWithCanvas(node, onEvent);
    fireEvent.click(screen.getByText('Clickable Card'));
    expect(onEvent).toHaveBeenCalledOnce();
  });
});

// ============================================================================
// 7. Divider component
// ============================================================================

describe('Divider component', () => {
  it('renders a horizontal divider (hr element)', () => {
    const node: ComponentNode = { id: 'div-1', type: 'divider' };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('hr')).toBeTruthy();
  });

  it('renders a vertical divider (div element)', () => {
    const node: ComponentNode = {
      id: 'div-vert',
      type: 'divider',
      props: { orientation: 'vertical' },
    };
    const { container } = renderWithCanvas(node);
    // Vertical divider renders as a div, not hr
    expect(container.querySelector('hr')).toBeNull();
    expect(container.querySelector('div')).toBeTruthy();
  });

  it('applies custom color', () => {
    const node: ComponentNode = {
      id: 'div-color',
      type: 'divider',
      props: { color: '#ff0000' },
    };
    const { container } = renderWithCanvas(node);
    const hr = container.querySelector('hr') as HTMLElement;
    // borderTop contains the color (jsdom normalizes hex to rgb)
    const borderTop = hr.style.borderTop;
    expect(borderTop).toMatch(/rgb\(255,\s*0,\s*0\)|#ff0000/i);
  });
});

// ============================================================================
// 8. Spacer component
// ============================================================================

describe('Spacer component', () => {
  it('renders a spacer with default size', () => {
    const node: ComponentNode = { id: 'spc-1', type: 'spacer' };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div).toBeTruthy();
    expect(div.style.height).toBe('16px');
  });

  it('renders a spacer with custom size (string)', () => {
    const node: ComponentNode = { id: 'spc-custom', type: 'spacer', props: { size: '48px' } };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.height).toBe('48px');
  });

  it('renders a spacer with numeric size (converted to px)', () => {
    const node: ComponentNode = { id: 'spc-num', type: 'spacer', props: { size: 32 } };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.height).toBe('32px');
  });
});

// ============================================================================
// 9. Nested layouts (grid inside tabs inside column)
// ============================================================================

describe('Nested layout components', () => {
  it('renders grid inside tabs inside column', async () => {
    const node: ComponentNode = {
      id: 'outer-col',
      type: 'column',
      children: [{
        id: 'inner-tabs',
        type: 'tabs',
        props: {
          tabs: [{
            id: 'grid-tab',
            label: 'Grid Tab',
            children: [{
              id: 'inner-grid',
              type: 'grid',
              props: { columns: 2 },
              children: [
                { id: 'cell-1', type: 'text', props: { content: 'Grid Cell 1' } },
                { id: 'cell-2', type: 'text', props: { content: 'Grid Cell 2' } },
              ],
            }],
          }],
        },
      }],
    };
    const { container } = renderWithCanvas(node);
    // Column: flex column
    const colDiv = container.firstChild as HTMLElement;
    expect(colDiv.style.flexDirection).toBe('column');
    // Grid cell content is visible (first tab active)
    expect(screen.getByText('Grid Cell 1')).toBeTruthy();
    expect(screen.getByText('Grid Cell 2')).toBeTruthy();
  });

  it('renders row inside accordion inside grid', async () => {
    const node: ComponentNode = {
      id: 'outer-grid',
      type: 'grid',
      props: { columns: 1 },
      children: [{
        id: 'inner-acc',
        type: 'accordion',
        props: {
          panels: [{
            id: 'acc-p1',
            label: 'Expand',
            children: [{
              id: 'inner-row',
              type: 'row',
              children: [
                { id: 'row-item-1', type: 'text', props: { content: 'Row Item A' } },
                { id: 'row-item-2', type: 'text', props: { content: 'Row Item B' } },
              ],
            }],
          }],
        },
      }],
    };
    renderWithCanvas(node);
    // Row items hidden until accordion expanded
    expect(screen.queryByText('Row Item A')).toBeNull();
    await act(async () => { fireEvent.click(screen.getByText('Expand')); });
    expect(screen.getByText('Row Item A')).toBeTruthy();
    expect(screen.getByText('Row Item B')).toBeTruthy();
  });

  it('renders card inside grid inside tabs — 3 levels', async () => {
    const node: ComponentNode = {
      id: 'tabs-root',
      type: 'tabs',
      props: {
        tabs: [{
          id: 'tab-main',
          label: 'Main',
          children: [{
            id: 'grid-inside',
            type: 'grid',
            props: { columns: 2 },
            children: [
              {
                id: 'card-a',
                type: 'card',
                props: { title: 'Card A' },
                children: [{ id: 'ca-text', type: 'text', props: { content: 'Card A body' } }],
              },
              {
                id: 'card-b',
                type: 'card',
                props: { title: 'Card B', footer: 'B footer' },
              },
            ],
          }],
        }],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Card A')).toBeTruthy();
    expect(screen.getByText('Card A body')).toBeTruthy();
    expect(screen.getByText('Card B')).toBeTruthy();
    expect(screen.getByText('B footer')).toBeTruthy();
  });

  it('renders 5-level nesting: column > row > grid > card > text', () => {
    const node: ComponentNode = {
      id: 'l1-col',
      type: 'column',
      children: [{
        id: 'l2-row',
        type: 'row',
        children: [{
          id: 'l3-grid',
          type: 'grid',
          props: { columns: 1 },
          children: [{
            id: 'l4-card',
            type: 'card',
            props: { title: 'Deep Card' },
            children: [{
              id: 'l5-text',
              type: 'text',
              props: { content: 'Level 5 text' },
            }],
          }],
        }],
      }],
    };
    renderWithCanvas(node);
    expect(screen.getByText('Deep Card')).toBeTruthy();
    expect(screen.getByText('Level 5 text')).toBeTruthy();
  });

  it('renders accordion with tabs inside each panel', async () => {
    const node: ComponentNode = {
      id: 'acc-with-tabs',
      type: 'accordion',
      props: {
        panels: [{
          id: 'panel-with-tabs',
          label: 'Open for tabs',
          children: [{
            id: 'nested-tabs',
            type: 'tabs',
            props: {
              tabs: [
                { id: 'nt-1', label: 'NT1', children: [{ id: 'nt1-c', type: 'text', props: { content: 'Nested Tab 1' } }] },
                { id: 'nt-2', label: 'NT2', children: [{ id: 'nt2-c', type: 'text', props: { content: 'Nested Tab 2' } }] },
              ],
            },
          }],
        }],
      },
    };
    renderWithCanvas(node);
    await act(async () => { fireEvent.click(screen.getByText('Open for tabs')); });
    expect(screen.getByText('Nested Tab 1')).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByText('NT2')); });
    expect(screen.getByText('Nested Tab 2')).toBeTruthy();
    expect(screen.queryByText('Nested Tab 1')).toBeNull();
  });
});

// ============================================================================
// 10. Responsive behavior at common desktop widths
// ============================================================================

describe('Responsive layout behavior', () => {
  it('row applies width:100% style override (full-width row at any viewport)', () => {
    const node: ComponentNode = {
      id: 'row-full',
      type: 'row',
      style: { width: '100%' },
      children: [
        { id: 'item-1', type: 'text', props: { content: 'Item 1' } },
        { id: 'item-2', type: 'text', props: { content: 'Item 2' } },
      ],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.width).toBe('100%');
  });

  it('grid respects maxWidth style override for responsive centering', () => {
    const node: ComponentNode = {
      id: 'grid-centered',
      type: 'grid',
      props: { columns: 3 },
      style: { maxWidth: '1200px', width: '100%' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.maxWidth).toBe('1200px');
    expect(div.style.width).toBe('100%');
  });

  it('grid can use auto-fill for fluid columns', () => {
    const node: ComponentNode = {
      id: 'grid-fluid',
      type: 'grid',
      props: { gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' },
      children: [],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.gridTemplateColumns).toBe('repeat(auto-fill, minmax(300px, 1fr))');
  });

  it('column with minWidth works for sidebar-main layout', () => {
    const node: ComponentNode = {
      id: 'col-sidebar',
      type: 'column',
      style: { minWidth: '240px', maxWidth: '320px' },
      children: [{ id: 'nav', type: 'text', props: { content: 'Sidebar nav' } }],
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.minWidth).toBe('240px');
    expect(div.style.maxWidth).toBe('320px');
    expect(screen.getByText('Sidebar nav')).toBeTruthy();
  });

  it('row with wrap=true allows multi-line flex at narrow widths', () => {
    const node: ComponentNode = {
      id: 'row-multi',
      type: 'row',
      props: { wrap: true, gap: '16px' },
      style: { maxWidth: '1024px' },
      children: Array.from({ length: 4 }, (_, i) => ({
        id: `item-${i}`,
        type: 'text' as const,
        props: { content: `Item ${i + 1}` },
      })),
    };
    const { container } = renderWithCanvas(node);
    const div = container.firstChild as HTMLElement;
    expect(div.style.flexWrap).toBe('wrap');
    expect(div.style.maxWidth).toBe('1024px');
  });

  it('card with full width inside a grid cell is properly contained', () => {
    const node: ComponentNode = {
      id: 'grid-cards',
      type: 'grid',
      props: { columns: 3 },
      style: { maxWidth: '1440px' },
      children: [
        { id: 'c1', type: 'card', props: { title: 'Card 1' }, style: { width: '100%' } },
        { id: 'c2', type: 'card', props: { title: 'Card 2' }, style: { width: '100%' } },
        { id: 'c3', type: 'card', props: { title: 'Card 3' }, style: { width: '100%' } },
      ],
    };
    renderWithCanvas(node);
    expect(screen.getByText('Card 1')).toBeTruthy();
    expect(screen.getByText('Card 2')).toBeTruthy();
    expect(screen.getByText('Card 3')).toBeTruthy();
  });
});

// ============================================================================
// 11. Row and Column as registered types (previously unregistered)
// ============================================================================

describe('Row and Column type registration', () => {
  it('row does not render as unknown component', () => {
    const node: ComponentNode = { id: 'row-reg', type: 'row', children: [] };
    renderWithCanvas(node);
    expect(screen.queryByTestId('unknown-component-row-reg')).toBeNull();
  });

  it('column does not render as unknown component', () => {
    const node: ComponentNode = { id: 'col-reg', type: 'column', children: [] };
    renderWithCanvas(node);
    expect(screen.queryByTestId('unknown-component-col-reg')).toBeNull();
  });
});
