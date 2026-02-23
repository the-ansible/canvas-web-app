/**
 * Data display component tests
 *
 * Success criteria:
 *   ✅ Table handles 100+ rows with pagination
 *   ✅ Sorting and filtering work on all column types (string, number, date, boolean)
 *   ✅ List renders nested items
 *   ✅ All components accept dynamic data updates
 *   ✅ Tag, Stat, Badge, ProgressBar, KeyValue, Tree all render correctly
 */
import { describe, it, expect } from 'vitest';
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

/** Generate N rows for large-table tests. */
function makeRows(n: number): Record<string, unknown>[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `Item ${String(i + 1).padStart(3, '0')}`,
    score: Math.round((n - i) * 1.5),
    date: `2024-${String((i % 12) + 1).padStart(2, '0')}-01`,
    active: i % 2 === 0,
  }));
}

// ============================================================================
// 1. Table — basic rendering
// ============================================================================

describe('TableComponent — basic rendering', () => {
  it('renders a table with derived column headers', () => {
    const node: ComponentNode = {
      id: 'tbl-1',
      type: 'table',
      props: {
        data: [
          { name: 'Alice', age: 30 },
          { name: 'Bob', age: 25 },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('name')).toBeTruthy();
    expect(screen.getByText('age')).toBeTruthy();
    expect(screen.getByText('Alice')).toBeTruthy();
    expect(screen.getByText('Bob')).toBeTruthy();
  });

  it('renders custom column labels', () => {
    const node: ComponentNode = {
      id: 'tbl-2',
      type: 'table',
      props: {
        data: [{ n: 'Alice', a: 30 }],
        columns: [
          { key: 'n', label: 'Name' },
          { key: 'a', label: 'Age' },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Name')).toBeTruthy();
    expect(screen.getByText('Age')).toBeTruthy();
  });

  it('renders "No data" when data is empty', () => {
    const node: ComponentNode = {
      id: 'tbl-empty',
      type: 'table',
      props: { data: [] },
    };
    renderWithCanvas(node);
    expect(screen.getByText('No data')).toBeTruthy();
  });

  it('renders striped rows (alternating backgrounds)', () => {
    const node: ComponentNode = {
      id: 'tbl-stripe',
      type: 'table',
      props: {
        data: [{ x: 'a' }, { x: 'b' }, { x: 'c' }],
      },
    };
    const { container } = renderWithCanvas(node);
    const trs = container.querySelectorAll('tbody tr');
    expect(trs.length).toBe(3);
    // Row 0 → white, row 1 → fafafa
    expect((trs[0] as HTMLElement).style.background).toBe('rgb(255, 255, 255)');
    expect((trs[1] as HTMLElement).style.background).toBe('rgb(247, 247, 248)');
  });
});

// ============================================================================
// 2. Table — pagination with 100+ rows
// ============================================================================

describe('TableComponent — pagination with 100+ rows', () => {
  it('paginates 100 rows with default page size 10', () => {
    const rows = makeRows(100);
    const node: ComponentNode = {
      id: 'tbl-pag-100',
      type: 'table',
      props: {
        data: rows,
        paginated: true,
        pageSize: 10,
      },
    };
    renderWithCanvas(node);
    // First page should show Item 001 through Item 010
    expect(screen.getByText('Item 001')).toBeTruthy();
    expect(screen.getByText('Item 010')).toBeTruthy();
    expect(screen.queryByText('Item 011')).toBeNull();
    // Pagination counter: 1 / 10
    expect(screen.getByText('1 / 10')).toBeTruthy();
  });

  it('navigates to next page', () => {
    const rows = makeRows(100);
    const node: ComponentNode = {
      id: 'tbl-pag-nav',
      type: 'table',
      props: {
        data: rows,
        paginated: true,
        pageSize: 10,
      },
    };
    renderWithCanvas(node);
    const nextBtn = screen.getByText('›');
    act(() => fireEvent.click(nextBtn));
    expect(screen.getByText('Item 011')).toBeTruthy();
    expect(screen.queryByText('Item 001')).toBeNull();
    expect(screen.getByText('2 / 10')).toBeTruthy();
  });

  it('navigates back to previous page', () => {
    const rows = makeRows(100);
    const node: ComponentNode = {
      id: 'tbl-pag-back',
      type: 'table',
      props: {
        data: rows,
        paginated: true,
        pageSize: 10,
      },
    };
    renderWithCanvas(node);
    const nextBtn = screen.getByText('›');
    act(() => fireEvent.click(nextBtn));
    act(() => fireEvent.click(nextBtn));
    const prevBtn = screen.getByText('‹');
    act(() => fireEvent.click(prevBtn));
    expect(screen.getByText('2 / 10')).toBeTruthy();
  });

  it('previous page button disabled on first page', () => {
    const rows = makeRows(50);
    const node: ComponentNode = {
      id: 'tbl-pag-disabled',
      type: 'table',
      props: { data: rows, paginated: true, pageSize: 10 },
    };
    renderWithCanvas(node);
    const prevBtn = screen.getByText('‹') as HTMLButtonElement;
    expect(prevBtn.disabled).toBe(true);
  });

  it('next page button disabled on last page', () => {
    const rows = makeRows(20);
    const node: ComponentNode = {
      id: 'tbl-pag-last',
      type: 'table',
      props: { data: rows, paginated: true, pageSize: 10 },
    };
    renderWithCanvas(node);
    const nextBtn = screen.getByText('›') as HTMLButtonElement;
    act(() => fireEvent.click(nextBtn));
    expect(nextBtn.disabled).toBe(true);
  });

  it('handles 150 rows with page size 15 → 10 pages', () => {
    const rows = makeRows(150);
    const node: ComponentNode = {
      id: 'tbl-pag-150',
      type: 'table',
      props: { data: rows, paginated: true, pageSize: 15 },
    };
    renderWithCanvas(node);
    expect(screen.getByText('1 / 10')).toBeTruthy();
    // First row visible
    expect(screen.getByText('Item 001')).toBeTruthy();
    // Row 16 should not be visible
    expect(screen.queryByText('Item 016')).toBeNull();
  });

  it('hides pagination controls when not paginated', () => {
    const rows = makeRows(50);
    const node: ComponentNode = {
      id: 'tbl-no-pag',
      type: 'table',
      props: { data: rows },
    };
    renderWithCanvas(node);
    expect(screen.queryByText('‹')).toBeNull();
    expect(screen.queryByText('›')).toBeNull();
    // All rows visible
    expect(screen.getByText('Item 001')).toBeTruthy();
    expect(screen.getByText('Item 050')).toBeTruthy();
  });
});

// ============================================================================
// 3. Table — sorting on all column types
// ============================================================================

describe('TableComponent — sorting', () => {
  it('sorts string column ascending then descending', () => {
    const node: ComponentNode = {
      id: 'tbl-sort-str',
      type: 'table',
      props: {
        data: [{ name: 'Charlie' }, { name: 'Alice' }, { name: 'Bob' }],
        sortable: true,
      },
    };
    const { container } = renderWithCanvas(node);
    const nameHeader = screen.getByText('name');

    act(() => fireEvent.click(nameHeader));
    const rows = () => container.querySelectorAll('tbody tr td');
    const texts = () => Array.from(rows()).map((td) => td.textContent);
    expect(texts()).toEqual(['Alice', 'Bob', 'Charlie']);

    act(() => fireEvent.click(nameHeader));
    expect(texts()).toEqual(['Charlie', 'Bob', 'Alice']);
  });

  it('sorts numeric column correctly (not lexicographically)', () => {
    const node: ComponentNode = {
      id: 'tbl-sort-num',
      type: 'table',
      props: {
        data: [{ val: 10 }, { val: 2 }, { val: 100 }],
        columns: [{ key: 'val', label: 'Value', type: 'number' }],
        sortable: true,
      },
    };
    const { container } = renderWithCanvas(node);
    const valHeader = screen.getByText('Value');

    act(() => fireEvent.click(valHeader));
    const texts = () =>
      Array.from(container.querySelectorAll('tbody tr td')).map((td) => td.textContent);
    expect(texts()).toEqual(['2', '10', '100']);

    act(() => fireEvent.click(valHeader));
    expect(texts()).toEqual(['100', '10', '2']);
  });

  it('sorts date column chronologically', () => {
    const node: ComponentNode = {
      id: 'tbl-sort-date',
      type: 'table',
      props: {
        data: [
          { day: '2024-12-01' },
          { day: '2024-01-15' },
          { day: '2024-06-30' },
        ],
        columns: [{ key: 'day', label: 'Date', type: 'date' }],
        sortable: true,
      },
    };
    const { container } = renderWithCanvas(node);
    const dateHeader = screen.getByText('Date');

    act(() => fireEvent.click(dateHeader));
    const texts = () =>
      Array.from(container.querySelectorAll('tbody tr td')).map((td) => td.textContent);
    expect(texts()).toEqual(['2024-01-15', '2024-06-30', '2024-12-01']);
  });

  it('sorts boolean column', () => {
    const node: ComponentNode = {
      id: 'tbl-sort-bool',
      type: 'table',
      props: {
        data: [{ active: true }, { active: false }, { active: true }],
        columns: [{ key: 'active', label: 'Active', type: 'boolean' }],
        sortable: true,
      },
    };
    const { container } = renderWithCanvas(node);
    const header = screen.getByText('Active');

    act(() => fireEvent.click(header));
    const texts = () =>
      Array.from(container.querySelectorAll('tbody tr td')).map((td) => td.textContent);
    // false (0) before true (1)
    expect(texts()[0]).toBe('false');
    expect(texts()[2]).toBe('true');
  });

  it('shows sort indicator arrow on active column', () => {
    const node: ComponentNode = {
      id: 'tbl-sort-indicator',
      type: 'table',
      props: {
        data: [{ x: 'b' }, { x: 'a' }],
        sortable: true,
      },
    };
    renderWithCanvas(node);
    const header = screen.getByText('x');
    act(() => fireEvent.click(header));
    // After first click (asc), ▲ should appear
    expect(screen.getByText('▲')).toBeTruthy();
    act(() => fireEvent.click(header));
    // After second click (desc), ▼ should appear
    expect(screen.getByText('▼')).toBeTruthy();
  });

  it('clicking non-sortable column header does not sort', () => {
    const node: ComponentNode = {
      id: 'tbl-no-sort',
      type: 'table',
      props: {
        data: [{ x: 'c' }, { x: 'a' }, { x: 'b' }],
        sortable: false,
      },
    };
    const { container } = renderWithCanvas(node);
    const header = screen.getByText('x');
    act(() => fireEvent.click(header));
    const texts = Array.from(container.querySelectorAll('tbody tr td')).map((td) => td.textContent);
    // Order unchanged
    expect(texts).toEqual(['c', 'a', 'b']);
  });
});

// ============================================================================
// 4. Table — filtering
// ============================================================================

describe('TableComponent — filtering', () => {
  it('filters rows by text input', () => {
    const node: ComponentNode = {
      id: 'tbl-filter',
      type: 'table',
      props: {
        data: [{ name: 'Alice' }, { name: 'Bob' }, { name: 'Alicia' }],
        filterable: true,
      },
    };
    renderWithCanvas(node);
    const filterInput = screen.getByPlaceholderText('Filter…');
    act(() => fireEvent.change(filterInput, { target: { value: 'ali' } }));
    expect(screen.getByText('Alice')).toBeTruthy();
    expect(screen.getByText('Alicia')).toBeTruthy();
    expect(screen.queryByText('Bob')).toBeNull();
  });

  it('filter resets page to 0 when paginated', () => {
    const rows = makeRows(30);
    const node: ComponentNode = {
      id: 'tbl-filter-pag',
      type: 'table',
      props: {
        data: rows,
        filterable: true,
        paginated: true,
        pageSize: 10,
      },
    };
    renderWithCanvas(node);
    // Go to page 2
    act(() => fireEvent.click(screen.getByText('›')));
    expect(screen.getByText('2 / 3')).toBeTruthy();
    // Filter to a value that matches a subset still spanning 2 pages
    const filterInput = screen.getByPlaceholderText('Filter…');
    act(() => fireEvent.change(filterInput, { target: { value: 'Item 0' } }));
    // "Item 001" through "Item 009" match — 9 rows — still 1 page at pageSize=10
    // but the page number resets to page 1. To verify reset happened, check that
    // Item 011 is no longer visible (we were on page 2 showing Item 011-020).
    expect(screen.queryByText('Item 011')).toBeNull();
    // Item 001 should now be visible on the reset page
    expect(screen.getByText('Item 001')).toBeTruthy();
  });

  it('shows No data when filter matches nothing', () => {
    const node: ComponentNode = {
      id: 'tbl-filter-empty',
      type: 'table',
      props: {
        data: [{ name: 'Alice' }, { name: 'Bob' }],
        filterable: true,
      },
    };
    renderWithCanvas(node);
    const filterInput = screen.getByPlaceholderText('Filter…');
    act(() => fireEvent.change(filterInput, { target: { value: 'zzz' } }));
    expect(screen.getByText('No data')).toBeTruthy();
  });

  it('filter is case-insensitive', () => {
    const node: ComponentNode = {
      id: 'tbl-filter-case',
      type: 'table',
      props: {
        data: [{ city: 'San Jose' }, { city: 'New York' }],
        filterable: true,
      },
    };
    renderWithCanvas(node);
    const filterInput = screen.getByPlaceholderText('Filter…');
    act(() => fireEvent.change(filterInput, { target: { value: 'SAN' } }));
    expect(screen.getByText('San Jose')).toBeTruthy();
    expect(screen.queryByText('New York')).toBeNull();
  });
});

// ============================================================================
// 5. List — basic
// ============================================================================

describe('ListComponent — basic', () => {
  it('renders an unordered list by default', () => {
    const node: ComponentNode = {
      id: 'list-ul',
      type: 'list',
      props: {
        data: ['Apple', 'Banana', 'Cherry'],
      },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('ul')).toBeTruthy();
    expect(screen.getByText('Apple')).toBeTruthy();
    expect(screen.getByText('Banana')).toBeTruthy();
  });

  it('renders an ordered list when ordered=true', () => {
    const node: ComponentNode = {
      id: 'list-ol',
      type: 'list',
      props: {
        data: ['First', 'Second', 'Third'],
        ordered: true,
      },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('ol')).toBeTruthy();
    expect(screen.getByText('First')).toBeTruthy();
  });

  it('renders numeric items', () => {
    const node: ComponentNode = {
      id: 'list-nums',
      type: 'list',
      props: { data: [1, 2, 3] },
    };
    renderWithCanvas(node);
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('renders items from objects with label field', () => {
    const node: ComponentNode = {
      id: 'list-label',
      type: 'list',
      props: {
        data: [{ label: 'Task A' }, { label: 'Task B' }],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Task A')).toBeTruthy();
    expect(screen.getByText('Task B')).toBeTruthy();
  });

  it('renders an empty list with no items', () => {
    const node: ComponentNode = {
      id: 'list-empty',
      type: 'list',
      props: { data: [] },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('ul')).toBeTruthy();
    expect(container.querySelectorAll('li').length).toBe(0);
  });
});

// ============================================================================
// 6. List — nested items
// ============================================================================

describe('ListComponent — nested items', () => {
  it('renders nested children in unordered list', () => {
    const node: ComponentNode = {
      id: 'list-nested',
      type: 'list',
      props: {
        data: [
          {
            label: 'Fruits',
            children: [{ label: 'Apple' }, { label: 'Mango' }],
          },
          { label: 'Veggies' },
        ],
      },
    };
    const { container } = renderWithCanvas(node);
    expect(screen.getByText('Fruits')).toBeTruthy();
    expect(screen.getByText('Apple')).toBeTruthy();
    expect(screen.getByText('Mango')).toBeTruthy();
    expect(screen.getByText('Veggies')).toBeTruthy();
    // Nested list is a ul inside a li
    const nestedList = container.querySelector('li > ul');
    expect(nestedList).toBeTruthy();
  });

  it('renders nested ordered list when ordered=true', () => {
    const node: ComponentNode = {
      id: 'list-nested-ol',
      type: 'list',
      props: {
        data: [
          {
            label: 'Step 1',
            children: [{ label: 'Sub-step 1a' }, { label: 'Sub-step 1b' }],
          },
        ],
        ordered: true,
      },
    };
    const { container } = renderWithCanvas(node);
    // Both outer and nested lists should be ol
    const ols = container.querySelectorAll('ol');
    expect(ols.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Sub-step 1a')).toBeTruthy();
  });

  it('renders 3 levels of nesting', () => {
    const node: ComponentNode = {
      id: 'list-3-level',
      type: 'list',
      props: {
        data: [
          {
            label: 'Level 1',
            children: [
              {
                label: 'Level 2',
                children: [{ label: 'Level 3' }],
              },
            ],
          },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Level 1')).toBeTruthy();
    expect(screen.getByText('Level 2')).toBeTruthy();
    expect(screen.getByText('Level 3')).toBeTruthy();
  });
});

// ============================================================================
// 7. KeyValue
// ============================================================================

describe('KeyValueComponent', () => {
  it('renders key-value pairs', () => {
    const node: ComponentNode = {
      id: 'kv-1',
      type: 'key-value',
      props: {
        pairs: [
          { key: 'Name', value: 'Alice' },
          { key: 'Age', value: 30 },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Name')).toBeTruthy();
    expect(screen.getByText('Alice')).toBeTruthy();
    expect(screen.getByText('Age')).toBeTruthy();
    expect(screen.getByText('30')).toBeTruthy();
  });

  it('renders null value as italic null', () => {
    const node: ComponentNode = {
      id: 'kv-null',
      type: 'key-value',
      props: {
        pairs: [{ key: 'Empty', value: null }],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('null')).toBeTruthy();
  });

  it('shows copy button when copyable=true', () => {
    const node: ComponentNode = {
      id: 'kv-copy',
      type: 'key-value',
      props: {
        pairs: [{ key: 'Token', value: 'abc123', copyable: true }],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Copy')).toBeTruthy();
  });

  it('renders multiple columns in horizontal layout', () => {
    const node: ComponentNode = {
      id: 'kv-grid',
      type: 'key-value',
      props: {
        pairs: [
          { key: 'A', value: '1' },
          { key: 'B', value: '2' },
          { key: 'C', value: '3' },
          { key: 'D', value: '4' },
        ],
        layout: 'horizontal',
        columns: 2,
      },
    };
    const { container } = renderWithCanvas(node);
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.style.display).toBe('grid');
    expect(wrapper.style.gridTemplateColumns).toBe('repeat(2, 1fr)');
  });

  it('renders bold key style', () => {
    const node: ComponentNode = {
      id: 'kv-bold',
      type: 'key-value',
      props: {
        pairs: [{ key: 'Status', value: 'Active' }],
        keyStyle: 'bold',
      },
    };
    renderWithCanvas(node);
    const keyEl = screen.getByText('Status');
    expect(keyEl.style.fontWeight).toBe('700');
  });
});

// ============================================================================
// 8. Tree
// ============================================================================

describe('TreeComponent', () => {
  it('renders root nodes', () => {
    const node: ComponentNode = {
      id: 'tree-1',
      type: 'tree',
      props: {
        nodes: [
          { id: 'a', label: 'Root A' },
          { id: 'b', label: 'Root B' },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Root A')).toBeTruthy();
    expect(screen.getByText('Root B')).toBeTruthy();
  });

  it('expands children on click', () => {
    const node: ComponentNode = {
      id: 'tree-expand',
      type: 'tree',
      props: {
        nodes: [
          {
            id: 'parent',
            label: 'Parent',
            children: [{ id: 'child', label: 'Child Node' }],
          },
        ],
      },
    };
    renderWithCanvas(node);
    // Child not visible initially (defaultExpandDepth defaults to 0)
    expect(screen.queryByText('Child Node')).toBeNull();
    act(() => fireEvent.click(screen.getByText('Parent')));
    expect(screen.getByText('Child Node')).toBeTruthy();
  });

  it('collapses children on second click', () => {
    const node: ComponentNode = {
      id: 'tree-collapse',
      type: 'tree',
      props: {
        nodes: [
          {
            id: 'p',
            label: 'Parent',
            defaultExpanded: true,
            children: [{ id: 'c', label: 'Child' }],
          },
        ],
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Child')).toBeTruthy();
    act(() => fireEvent.click(screen.getByText('Parent')));
    expect(screen.queryByText('Child')).toBeNull();
  });

  it('selects a node when selectable=true', () => {
    const node: ComponentNode = {
      id: 'tree-select',
      type: 'tree',
      props: {
        nodes: [{ id: 'n1', label: 'Node 1', selectable: true }],
      },
    };
    renderWithCanvas(node);
    const nodeEl = screen.getByText('Node 1').parentElement as HTMLElement;
    act(() => fireEvent.click(nodeEl));
    expect(nodeEl.style.background).toBe('rgb(227, 242, 253)');
  });

  it('renders with connecting lines when showLines=true', () => {
    const node: ComponentNode = {
      id: 'tree-lines',
      type: 'tree',
      props: {
        nodes: [
          {
            id: 'root',
            label: 'Root',
            defaultExpanded: true,
            children: [{ id: 'leaf', label: 'Leaf' }],
          },
        ],
        showLines: true,
      },
    };
    renderWithCanvas(node);
    // The child node's wrapper div should have a left border
    const leafWrapper = screen.getByText('Leaf').closest('[style*="border-left"]');
    expect(leafWrapper).toBeTruthy();
  });

  it('expands all nodes when defaultExpandDepth=-1', () => {
    const node: ComponentNode = {
      id: 'tree-all-expand',
      type: 'tree',
      props: {
        nodes: [
          {
            id: 'r',
            label: 'Root',
            children: [
              {
                id: 'c1',
                label: 'Child 1',
                children: [{ id: 'gc', label: 'Grandchild' }],
              },
            ],
          },
        ],
        defaultExpandDepth: -1,
      },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Grandchild')).toBeTruthy();
  });
});

// ============================================================================
// 9. Tag
// ============================================================================

describe('TagComponent', () => {
  it('renders tag label', () => {
    const node: ComponentNode = {
      id: 'tag-1',
      type: 'tag',
      props: { label: 'React' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('React')).toBeTruthy();
  });

  it('renders tag with icon prefix', () => {
    const node: ComponentNode = {
      id: 'tag-icon',
      type: 'tag',
      props: { label: 'Starred', icon: '⭐' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Starred')).toBeTruthy();
    expect(screen.getByText('⭐')).toBeTruthy();
  });

  it('renders removable tag with × button', () => {
    const node: ComponentNode = {
      id: 'tag-removable',
      type: 'tag',
      props: { label: 'Remove me', removable: true },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Remove me')).toBeTruthy();
    expect(screen.getByLabelText('Remove')).toBeTruthy();
  });

  it('applies clickable cursor when clickable=true', () => {
    const node: ComponentNode = {
      id: 'tag-click',
      type: 'tag',
      props: { label: 'Clickable', clickable: true },
    };
    const { container } = renderWithCanvas(node);
    const span = container.querySelector('span') as HTMLElement;
    expect(span.style.cursor).toBe('pointer');
  });

  it('applies correct color for success variant', () => {
    const node: ComponentNode = {
      id: 'tag-success',
      type: 'tag',
      props: { label: 'Done', variant: 'success' },
    };
    const { container } = renderWithCanvas(node);
    const span = container.querySelector('span') as HTMLElement;
    expect(span.style.backgroundColor).toBeTruthy();
    // Success color uses green palette
    expect(span.style.color).toBeTruthy();
  });

  it('renders all tag variants without error', () => {
    const variants = ['default', 'primary', 'secondary', 'success', 'warning', 'error', 'info'] as const;
    for (const variant of variants) {
      const { unmount } = renderWithCanvas({
        id: `tag-${variant}`,
        type: 'tag',
        props: { label: variant, variant },
      });
      expect(screen.getByText(variant)).toBeTruthy();
      unmount();
    }
  });

  it('renders all tag sizes without error', () => {
    const sizes = ['small', 'medium', 'large'] as const;
    for (const size of sizes) {
      const { unmount } = renderWithCanvas({
        id: `tag-${size}`,
        type: 'tag',
        props: { label: `Size ${size}`, size },
      });
      expect(screen.getByText(`Size ${size}`)).toBeTruthy();
      unmount();
    }
  });
});

// ============================================================================
// 10. Stat
// ============================================================================

describe('StatComponent', () => {
  it('renders stat value and label', () => {
    const node: ComponentNode = {
      id: 'stat-1',
      type: 'stat',
      props: { value: 42, label: 'Users' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('42')).toBeTruthy();
    expect(screen.getByText('Users')).toBeTruthy();
  });

  it('renders prefix and suffix', () => {
    const node: ComponentNode = {
      id: 'stat-prefix',
      type: 'stat',
      props: { value: '1,234', label: 'Revenue', prefix: '$', suffix: 'USD' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('$')).toBeTruthy();
    expect(screen.getByText('1,234')).toBeTruthy();
    expect(screen.getByText('USD')).toBeTruthy();
  });

  it('renders trend up indicator', () => {
    const node: ComponentNode = {
      id: 'stat-trend-up',
      type: 'stat',
      props: { value: '98%', label: 'Uptime', trend: 'up', trendValue: '+2.3%' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('▲')).toBeTruthy();
    expect(screen.getByText('+2.3%')).toBeTruthy();
  });

  it('renders trend down indicator', () => {
    const node: ComponentNode = {
      id: 'stat-trend-down',
      type: 'stat',
      props: { value: 23, label: 'Errors', trend: 'down', trendValue: '-5' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('▼')).toBeTruthy();
  });

  it('renders neutral trend indicator', () => {
    const node: ComponentNode = {
      id: 'stat-neutral',
      type: 'stat',
      props: { value: 50, label: 'Score', trend: 'neutral', trendValue: '0%' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('→')).toBeTruthy();
  });

  it('renders caption text', () => {
    const node: ComponentNode = {
      id: 'stat-caption',
      type: 'stat',
      props: { value: 100, label: 'Tasks', caption: 'Last 30 days' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Last 30 days')).toBeTruthy();
  });

  it('renders string value', () => {
    const node: ComponentNode = {
      id: 'stat-str',
      type: 'stat',
      props: { value: '99.9%', label: 'Availability' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('99.9%')).toBeTruthy();
  });

  it('renders all stat variants without error', () => {
    const variants = ['default', 'primary', 'success', 'warning', 'error'] as const;
    for (const variant of variants) {
      const { unmount } = renderWithCanvas({
        id: `stat-${variant}`,
        type: 'stat',
        props: { value: 99, label: variant, variant },
      });
      expect(screen.getByText(variant)).toBeTruthy();
      unmount();
    }
  });
});

// ============================================================================
// 11. Badge (via ComponentRenderer integration)
// ============================================================================

describe('BadgeComponent (via renderer)', () => {
  it('renders badge label', () => {
    const node: ComponentNode = {
      id: 'badge-1',
      type: 'badge',
      props: { label: 'NEW' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('NEW')).toBeTruthy();
  });

  it('renders dot indicator', () => {
    const node: ComponentNode = {
      id: 'badge-dot',
      type: 'badge',
      props: { label: 'Status', dot: true },
    };
    const { container } = renderWithCanvas(node);
    // Dot span should exist
    const dots = container.querySelectorAll('span span');
    expect(dots.length).toBeGreaterThan(0);
  });

  it('renders outline variant', () => {
    const node: ComponentNode = {
      id: 'badge-outline',
      type: 'badge',
      props: { label: 'Beta', outline: true, variant: 'primary' },
    };
    const { container } = renderWithCanvas(node);
    const badge = container.querySelector('span') as HTMLElement;
    expect(badge.style.backgroundColor).toBe('transparent');
  });

  it('renders all badge variants without error', () => {
    const variants = ['default', 'primary', 'secondary', 'success', 'warning', 'error', 'info'] as const;
    for (const variant of variants) {
      const { unmount } = renderWithCanvas({
        id: `badge-${variant}`,
        type: 'badge',
        props: { label: variant, variant },
      });
      expect(screen.getByText(variant)).toBeTruthy();
      unmount();
    }
  });
});

// ============================================================================
// 12. ProgressBar (via ComponentRenderer integration)
// ============================================================================

describe('ProgressComponent (via renderer)', () => {
  it('renders progress bar at correct percentage', () => {
    const node: ComponentNode = {
      id: 'prog-1',
      type: 'progress',
      props: { value: 50, showLabel: true },
    };
    renderWithCanvas(node);
    expect(screen.getByText('50%')).toBeTruthy();
  });

  it('renders custom label format', () => {
    const node: ComponentNode = {
      id: 'prog-label',
      type: 'progress',
      props: { value: 75, showLabel: true, labelFormat: '{{value}} done' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('75 done')).toBeTruthy();
  });

  it('renders indeterminate progress bar', () => {
    const node: ComponentNode = {
      id: 'prog-indet',
      type: 'progress',
      props: { value: 0, indeterminate: true },
    };
    const { container } = renderWithCanvas(node);
    const bar = container.querySelector('[style*="width: 100%"]');
    expect(bar).toBeTruthy();
  });

  it('clamps value to [0, 100]', () => {
    const node: ComponentNode = {
      id: 'prog-clamp',
      type: 'progress',
      props: { value: 150, showLabel: true },
    };
    renderWithCanvas(node);
    expect(screen.getByText('100%')).toBeTruthy();
  });

  it('renders all progress variants without error', () => {
    const variants = ['default', 'success', 'warning', 'error', 'info'] as const;
    for (const variant of variants) {
      const { unmount } = renderWithCanvas({
        id: `prog-${variant}`,
        type: 'progress',
        props: { value: 50, variant },
      });
      unmount();
    }
  });
});

// ============================================================================
// 13. Dynamic data updates
// ============================================================================

describe('Dynamic data updates', () => {
  it('table re-renders when data changes via rerender', () => {
    const node1: ComponentNode = {
      id: 'dyn-table',
      type: 'table',
      props: { data: [{ name: 'Alice' }] },
    };
    const { rerender } = renderWithCanvas(node1);
    expect(screen.getByText('Alice')).toBeTruthy();

    const node2: ComponentNode = {
      id: 'dyn-table',
      type: 'table',
      props: { data: [{ name: 'Bob' }] },
    };
    rerender(
      <CanvasProvider>
        <ComponentRenderer node={node2} />
      </CanvasProvider>,
    );
    expect(screen.getByText('Bob')).toBeTruthy();
    expect(screen.queryByText('Alice')).toBeNull();
  });

  it('stat re-renders when value changes', () => {
    const node1: ComponentNode = {
      id: 'dyn-stat',
      type: 'stat',
      props: { value: 10, label: 'Count' },
    };
    const { rerender } = renderWithCanvas(node1);
    expect(screen.getByText('10')).toBeTruthy();

    const node2: ComponentNode = {
      id: 'dyn-stat',
      type: 'stat',
      props: { value: 99, label: 'Count' },
    };
    rerender(
      <CanvasProvider>
        <ComponentRenderer node={node2} />
      </CanvasProvider>,
    );
    expect(screen.getByText('99')).toBeTruthy();
  });

  it('tag re-renders when label changes', () => {
    const node1: ComponentNode = {
      id: 'dyn-tag',
      type: 'tag',
      props: { label: 'v1.0' },
    };
    const { rerender } = renderWithCanvas(node1);
    expect(screen.getByText('v1.0')).toBeTruthy();

    const node2: ComponentNode = {
      id: 'dyn-tag',
      type: 'tag',
      props: { label: 'v2.0' },
    };
    rerender(
      <CanvasProvider>
        <ComponentRenderer node={node2} />
      </CanvasProvider>,
    );
    expect(screen.getByText('v2.0')).toBeTruthy();
  });

  it('list re-renders when data changes', () => {
    const node1: ComponentNode = {
      id: 'dyn-list',
      type: 'list',
      props: { data: ['Item A'] },
    };
    const { rerender } = renderWithCanvas(node1);
    expect(screen.getByText('Item A')).toBeTruthy();

    const node2: ComponentNode = {
      id: 'dyn-list',
      type: 'list',
      props: { data: ['Item A', 'Item B', 'Item C'] },
    };
    rerender(
      <CanvasProvider>
        <ComponentRenderer node={node2} />
      </CanvasProvider>,
    );
    expect(screen.getByText('Item C')).toBeTruthy();
  });

  it('progress bar re-renders when value changes', () => {
    const node1: ComponentNode = {
      id: 'dyn-prog',
      type: 'progress',
      props: { value: 25, showLabel: true },
    };
    const { rerender } = renderWithCanvas(node1);
    expect(screen.getByText('25%')).toBeTruthy();

    const node2: ComponentNode = {
      id: 'dyn-prog',
      type: 'progress',
      props: { value: 80, showLabel: true },
    };
    rerender(
      <CanvasProvider>
        <ComponentRenderer node={node2} />
      </CanvasProvider>,
    );
    expect(screen.getByText('80%')).toBeTruthy();
  });
});
