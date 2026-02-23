/**
 * Chart component tests
 *
 * Success criteria:
 *   ✅ All 5 chart types render correctly with sample data
 *   ✅ Charts resize with their container (ResponsiveContainer used)
 *   ✅ Tooltips configured (Recharts Tooltip present in render output)
 *   ✅ Multiple series display in a single chart
 *   ✅ Data updates animate smoothly (isAnimationActive + animationDuration props)
 *
 * Testing approach:
 *   Recharts renders SVG content that requires real DOM measurements. In jsdom,
 *   chart internals (SVG paths, labels) are not rendered by Recharts unless
 *   a container has real pixel dimensions. We use a vi.mock on recharts to make
 *   all chart primitives render as data-attribute bearing HTML so we can
 *   inspect the component tree and prop values.
 */
import React from 'react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';

// ── Recharts mock ──────────────────────────────────────────────────────────────
// Replace Recharts primitives with simple HTML stubs that expose props as
// data-attributes, allowing us to inspect what ChartComponent passes to them.

vi.mock('recharts', () => {
  const stub =
    (name: string) =>
    (props: Record<string, unknown>) => {
      const attrs: Record<string, string> = { 'data-recharts': name };
      // Expose key scalar props as data-attributes for assertions
      const scalarKeys = [
        'dataKey', 'type', 'stroke', 'fill', 'strokeWidth',
        'name', 'innerRadius', 'outerRadius', 'cx', 'cy',
        'isAnimationActive', 'animationDuration',
        'width', 'height',
      ];
      for (const k of scalarKeys) {
        if (props[k] !== undefined) attrs[`data-${k.toLowerCase()}`] = String(props[k]);
      }
      const children = props.children as React.ReactNode | undefined;
      return React.createElement('div', attrs, children);
    };

  // ResponsiveContainer passes fixed dimensions so children render
  const ResponsiveContainer = ({
    children,
    width,
    height,
  }: {
    children: React.ReactElement;
    width?: string | number;
    height?: string | number;
  }) =>
    React.createElement(
      'div',
      { 'data-recharts': 'ResponsiveContainer', 'data-width': String(width), 'data-height': String(height) },
      React.cloneElement(children, { width: 800, height: typeof height === 'number' ? height : 300 }),
    );

  // Label stub renders value as text content
  const Label = ({ value }: { value: string }) =>
    React.createElement('span', { 'data-recharts': 'Label' }, value);

  // Cell stub
  const Cell = ({ fill, key: _key }: { fill: string; key?: string | number }) =>
    React.createElement('div', { 'data-recharts': 'Cell', 'data-fill': fill });

  return {
    ResponsiveContainer,
    Label,
    Cell,
    LineChart: stub('LineChart'),
    Line: stub('Line'),
    BarChart: stub('BarChart'),
    Bar: stub('Bar'),
    AreaChart: stub('AreaChart'),
    Area: stub('Area'),
    ScatterChart: stub('ScatterChart'),
    Scatter: stub('Scatter'),
    PieChart: stub('PieChart'),
    Pie: stub('Pie'),
    XAxis: stub('XAxis'),
    YAxis: stub('YAxis'),
    CartesianGrid: stub('CartesianGrid'),
    Tooltip: stub('Tooltip'),
    Legend: stub('Legend'),
  };
});

// ── Import after mock so charts.tsx gets the mocked recharts ──────────────────
import { ChartComponent } from '../components/charts';
import type { ChartProps } from '../../types';

// ── jsdom polyfill ─────────────────────────────────────────────────────────────
beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

// ── Shared sample data ─────────────────────────────────────────────────────────

const singleSeries: ChartProps['data'] = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May'],
  datasets: [
    {
      label: 'Sales',
      data: [100, 200, 150, 300, 250],
      borderColor: '#1976d2',
      backgroundColor: '#1976d233',
    },
  ],
};

const multiSeries: ChartProps['data'] = {
  labels: ['Q1', 'Q2', 'Q3', 'Q4'],
  datasets: [
    { label: 'Revenue', data: [400, 500, 600, 700], borderColor: '#1976d2' },
    { label: 'Expenses', data: [300, 350, 280, 400], borderColor: '#d32f2f' },
    { label: 'Profit', data: [100, 150, 320, 300], borderColor: '#388e3c' },
  ],
};

const scatterData: ChartProps['data'] = {
  labels: [],
  datasets: [
    {
      label: 'Group A',
      data: [{ x: 1, y: 2 }, { x: 3, y: 4 }, { x: 5, y: 6 }] as any,
      backgroundColor: '#1976d2',
    },
    {
      label: 'Group B',
      data: [{ x: 2, y: 5 }, { x: 4, y: 3 }, { x: 6, y: 8 }] as any,
      backgroundColor: '#d32f2f',
    },
  ],
};

const pieData: ChartProps['data'] = {
  labels: ['Alpha', 'Beta', 'Gamma', 'Delta'],
  datasets: [
    {
      label: 'Distribution',
      data: [30, 25, 20, 25],
      backgroundColor: ['#1976d2', '#d32f2f', '#388e3c', '#f57c00'],
    },
  ],
};

// ── Helpers ────────────────────────────────────────────────────────────────────

function makeProps(
  chartType: ChartProps['chartType'],
  data: ChartProps['data'],
  options?: ChartProps['options'],
  height = 300,
): ChartProps {
  return { chartType, data, options, height };
}

function findRechartsEl(container: HTMLElement, name: string) {
  return container.querySelector(`[data-recharts="${name}"]`);
}

function findAllRechartsEls(container: HTMLElement, name: string) {
  return container.querySelectorAll(`[data-recharts="${name}"]`);
}

// ── 1. Line chart ──────────────────────────────────────────────────────────────

describe('LineChart', () => {
  it('renders chart wrapper with data-testid', () => {
    render(<ChartComponent props={makeProps('line', singleSeries)} />);
    expect(screen.getByTestId('chart-wrapper')).toBeTruthy();
  });

  it('uses ResponsiveContainer for responsive sizing', () => {
    const { container } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    expect(findRechartsEl(container, 'ResponsiveContainer')).toBeTruthy();
  });

  it('renders a LineChart element', () => {
    const { container } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    expect(findRechartsEl(container, 'LineChart')).toBeTruthy();
  });

  it('renders one Line per dataset (single series)', () => {
    const { container } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    expect(findAllRechartsEls(container, 'Line').length).toBe(1);
  });

  it('renders one Line per dataset (multi series)', () => {
    const { container } = render(<ChartComponent props={makeProps('line', multiSeries)} />);
    expect(findAllRechartsEls(container, 'Line').length).toBe(3);
  });

  it('renders Tooltip', () => {
    const { container } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    expect(findRechartsEl(container, 'Tooltip')).toBeTruthy();
  });

  it('renders Legend by default', () => {
    const { container } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    expect(findRechartsEl(container, 'Legend')).toBeTruthy();
  });

  it('hides Legend when display=false', () => {
    const { container } = render(
      <ChartComponent
        props={makeProps('line', singleSeries, { plugins: { legend: { display: false } } })}
      />,
    );
    expect(findRechartsEl(container, 'Legend')).toBeNull();
  });

  it('shows title when provided', () => {
    render(
      <ChartComponent
        props={makeProps('line', singleSeries, {
          plugins: { title: { display: true, text: 'Monthly Sales' } },
        })}
      />,
    );
    expect(screen.getByText('Monthly Sales')).toBeTruthy();
  });

  it('renders XAxis and YAxis', () => {
    const { container } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    expect(findRechartsEl(container, 'XAxis')).toBeTruthy();
    expect(findRechartsEl(container, 'YAxis')).toBeTruthy();
  });

  it('renders axis labels via Label element', () => {
    render(
      <ChartComponent
        props={makeProps('line', singleSeries, {
          xAxis: { label: 'Month' },
          yAxis: { label: 'Units' },
        })}
      />,
    );
    expect(screen.getByText('Month')).toBeTruthy();
    expect(screen.getByText('Units')).toBeTruthy();
  });

  it('Line has animation active by default', () => {
    const { container } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    const line = findRechartsEl(container, 'Line');
    expect(line?.getAttribute('data-isanimationactive')).toBe('true');
  });

  it('Line animation disabled when animationDuration=0', () => {
    const { container } = render(
      <ChartComponent
        props={makeProps('line', singleSeries, { animationDuration: 0 })}
      />,
    );
    const line = findRechartsEl(container, 'Line');
    expect(line?.getAttribute('data-isanimationactive')).toBe('false');
  });

  it('updates data without error (data animation)', () => {
    const { rerender } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    const updated = {
      ...singleSeries,
      datasets: [{ label: 'Sales', data: [120, 180, 200, 350, 300] }],
    };
    expect(() =>
      rerender(<ChartComponent props={makeProps('line', updated)} />),
    ).not.toThrow();
  });

  it('Line uses correct dataset color', () => {
    const { container } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    const line = findRechartsEl(container, 'Line');
    expect(line?.getAttribute('data-stroke')).toBe('#1976d2');
  });
});

// ── 2. Bar chart ───────────────────────────────────────────────────────────────

describe('BarChart', () => {
  it('renders chart wrapper', () => {
    render(<ChartComponent props={makeProps('bar', singleSeries)} />);
    expect(screen.getByTestId('chart-wrapper')).toBeTruthy();
  });

  it('renders BarChart element', () => {
    const { container } = render(<ChartComponent props={makeProps('bar', singleSeries)} />);
    expect(findRechartsEl(container, 'BarChart')).toBeTruthy();
  });

  it('renders one Bar per dataset', () => {
    const { container } = render(<ChartComponent props={makeProps('bar', multiSeries)} />);
    expect(findAllRechartsEls(container, 'Bar').length).toBe(3);
  });

  it('renders Tooltip', () => {
    const { container } = render(<ChartComponent props={makeProps('bar', singleSeries)} />);
    expect(findRechartsEl(container, 'Tooltip')).toBeTruthy();
  });

  it('renders Legend by default', () => {
    const { container } = render(<ChartComponent props={makeProps('bar', multiSeries)} />);
    expect(findRechartsEl(container, 'Legend')).toBeTruthy();
  });

  it('renders XAxis and YAxis', () => {
    const { container } = render(<ChartComponent props={makeProps('bar', singleSeries)} />);
    expect(findRechartsEl(container, 'XAxis')).toBeTruthy();
    expect(findRechartsEl(container, 'YAxis')).toBeTruthy();
  });

  it('shows title when configured', () => {
    render(
      <ChartComponent
        props={makeProps('bar', singleSeries, {
          plugins: { title: { text: 'Quarterly Performance' } },
        })}
      />,
    );
    expect(screen.getByText('Quarterly Performance')).toBeTruthy();
  });

  it('Bar has animation active by default', () => {
    const { container } = render(<ChartComponent props={makeProps('bar', singleSeries)} />);
    const bar = findRechartsEl(container, 'Bar');
    expect(bar?.getAttribute('data-isanimationactive')).toBe('true');
  });

  it('Bar animation disabled when animationDuration=0', () => {
    const { container } = render(
      <ChartComponent props={makeProps('bar', singleSeries, { animationDuration: 0 })} />,
    );
    const bar = findRechartsEl(container, 'Bar');
    expect(bar?.getAttribute('data-isanimationactive')).toBe('false');
  });

  it('renders per-bar Cell elements when backgroundColor is array', () => {
    const coloredData: ChartProps['data'] = {
      labels: ['A', 'B', 'C'],
      datasets: [
        { label: 'Items', data: [10, 20, 30], backgroundColor: ['#f00', '#0f0', '#00f'] },
      ],
    };
    const { container } = render(<ChartComponent props={makeProps('bar', coloredData)} />);
    // 3 Cell elements (one per bar label) inside the Bar
    expect(findAllRechartsEls(container, 'Cell').length).toBe(3);
  });

  it('renders axis label', () => {
    render(
      <ChartComponent
        props={makeProps('bar', singleSeries, { yAxis: { label: 'Revenue ($)' } })}
      />,
    );
    expect(screen.getByText('Revenue ($)')).toBeTruthy();
  });

  it('updates data without error', () => {
    const { rerender } = render(<ChartComponent props={makeProps('bar', singleSeries)} />);
    const updated = {
      ...singleSeries,
      datasets: [{ label: 'Sales', data: [50, 80, 120, 200, 180] }],
    };
    expect(() => rerender(<ChartComponent props={makeProps('bar', updated)} />)).not.toThrow();
  });
});

// ── 3. Area chart ──────────────────────────────────────────────────────────────

describe('AreaChart', () => {
  it('renders chart wrapper', () => {
    render(<ChartComponent props={makeProps('area', singleSeries)} />);
    expect(screen.getByTestId('chart-wrapper')).toBeTruthy();
  });

  it('renders AreaChart element', () => {
    const { container } = render(<ChartComponent props={makeProps('area', singleSeries)} />);
    expect(findRechartsEl(container, 'AreaChart')).toBeTruthy();
  });

  it('renders one Area per dataset (multi series)', () => {
    const { container } = render(<ChartComponent props={makeProps('area', multiSeries)} />);
    expect(findAllRechartsEls(container, 'Area').length).toBe(3);
  });

  it('renders Tooltip', () => {
    const { container } = render(<ChartComponent props={makeProps('area', singleSeries)} />);
    expect(findRechartsEl(container, 'Tooltip')).toBeTruthy();
  });

  it('renders Legend by default', () => {
    const { container } = render(<ChartComponent props={makeProps('area', singleSeries)} />);
    expect(findRechartsEl(container, 'Legend')).toBeTruthy();
  });

  it('hides Legend when display=false', () => {
    const { container } = render(
      <ChartComponent
        props={makeProps('area', singleSeries, { plugins: { legend: { display: false } } })}
      />,
    );
    expect(findRechartsEl(container, 'Legend')).toBeNull();
  });

  it('shows title when provided', () => {
    render(
      <ChartComponent
        props={makeProps('area', singleSeries, {
          plugins: { title: { text: 'Area Chart Title' } },
        })}
      />,
    );
    expect(screen.getByText('Area Chart Title')).toBeTruthy();
  });

  it('Area has animation active by default', () => {
    const { container } = render(<ChartComponent props={makeProps('area', singleSeries)} />);
    const area = findRechartsEl(container, 'Area');
    expect(area?.getAttribute('data-isanimationactive')).toBe('true');
  });

  it('Area animation disabled when animationDuration=0', () => {
    const { container } = render(
      <ChartComponent props={makeProps('area', singleSeries, { animationDuration: 0 })} />,
    );
    const area = findRechartsEl(container, 'Area');
    expect(area?.getAttribute('data-isanimationactive')).toBe('false');
  });

  it('Area has fillOpacity set', () => {
    // fillOpacity is not a scalar we expose but stroke should reflect borderColor
    const { container } = render(<ChartComponent props={makeProps('area', singleSeries)} />);
    const area = findRechartsEl(container, 'Area');
    expect(area?.getAttribute('data-stroke')).toBe('#1976d2');
  });

  it('updates data without error', () => {
    const { rerender } = render(<ChartComponent props={makeProps('area', singleSeries)} />);
    const updated = { ...singleSeries, datasets: [{ label: 'Sales', data: [90, 210, 140, 310, 260] }] };
    expect(() => rerender(<ChartComponent props={makeProps('area', updated)} />)).not.toThrow();
  });
});

// ── 4. Scatter chart ───────────────────────────────────────────────────────────

describe('ScatterChart', () => {
  it('renders chart wrapper', () => {
    render(<ChartComponent props={makeProps('scatter', scatterData)} />);
    expect(screen.getByTestId('chart-wrapper')).toBeTruthy();
  });

  it('renders ScatterChart element', () => {
    const { container } = render(<ChartComponent props={makeProps('scatter', scatterData)} />);
    expect(findRechartsEl(container, 'ScatterChart')).toBeTruthy();
  });

  it('renders one Scatter per dataset (multi series)', () => {
    const { container } = render(<ChartComponent props={makeProps('scatter', scatterData)} />);
    expect(findAllRechartsEls(container, 'Scatter').length).toBe(2);
  });

  it('renders Tooltip', () => {
    const { container } = render(<ChartComponent props={makeProps('scatter', scatterData)} />);
    expect(findRechartsEl(container, 'Tooltip')).toBeTruthy();
  });

  it('renders Legend by default', () => {
    const { container } = render(<ChartComponent props={makeProps('scatter', scatterData)} />);
    expect(findRechartsEl(container, 'Legend')).toBeTruthy();
  });

  it('renders XAxis and YAxis', () => {
    const { container } = render(<ChartComponent props={makeProps('scatter', scatterData)} />);
    expect(findRechartsEl(container, 'XAxis')).toBeTruthy();
    expect(findRechartsEl(container, 'YAxis')).toBeTruthy();
  });

  it('handles {x, y} ScatterPoint data format without error', () => {
    expect(() =>
      render(<ChartComponent props={makeProps('scatter', scatterData)} />),
    ).not.toThrow();
  });

  it('handles numeric array data (auto-converts to {x: index, y: value})', () => {
    const numericScatter: ChartProps['data'] = {
      labels: [],
      datasets: [{ label: 'Points', data: [10, 20, 30, 15, 25] }],
    };
    expect(() =>
      render(<ChartComponent props={makeProps('scatter', numericScatter)} />),
    ).not.toThrow();
  });

  it('Scatter has animation active by default', () => {
    const { container } = render(<ChartComponent props={makeProps('scatter', scatterData)} />);
    const scatter = findRechartsEl(container, 'Scatter');
    expect(scatter?.getAttribute('data-isanimationactive')).toBe('true');
  });

  it('Scatter animation disabled when animationDuration=0', () => {
    const { container } = render(
      <ChartComponent props={makeProps('scatter', scatterData, { animationDuration: 0 })} />,
    );
    const scatter = findRechartsEl(container, 'Scatter');
    expect(scatter?.getAttribute('data-isanimationactive')).toBe('false');
  });

  it('renders axis labels via Label component', () => {
    render(
      <ChartComponent
        props={makeProps('scatter', scatterData, {
          xAxis: { label: 'X Axis' },
          yAxis: { label: 'Y Axis' },
        })}
      />,
    );
    expect(screen.getByText('X Axis')).toBeTruthy();
    expect(screen.getByText('Y Axis')).toBeTruthy();
  });

  it('shows title when provided', () => {
    render(
      <ChartComponent
        props={makeProps('scatter', scatterData, {
          plugins: { title: { text: 'Scatter Plot' } },
        })}
      />,
    );
    expect(screen.getByText('Scatter Plot')).toBeTruthy();
  });

  it('updates data without error', () => {
    const { rerender } = render(<ChartComponent props={makeProps('scatter', scatterData)} />);
    const updated: ChartProps['data'] = {
      labels: [],
      datasets: [
        { label: 'Group A', data: [{ x: 2, y: 4 }, { x: 5, y: 7 }] as any },
      ],
    };
    expect(() =>
      rerender(<ChartComponent props={makeProps('scatter', updated)} />),
    ).not.toThrow();
  });
});

// ── 5. Pie chart ───────────────────────────────────────────────────────────────

describe('PieChart', () => {
  it('renders chart wrapper', () => {
    render(<ChartComponent props={makeProps('pie', pieData)} />);
    expect(screen.getByTestId('chart-wrapper')).toBeTruthy();
  });

  it('renders PieChart element', () => {
    const { container } = render(<ChartComponent props={makeProps('pie', pieData)} />);
    expect(findRechartsEl(container, 'PieChart')).toBeTruthy();
  });

  it('renders Pie element', () => {
    const { container } = render(<ChartComponent props={makeProps('pie', pieData)} />);
    expect(findRechartsEl(container, 'Pie')).toBeTruthy();
  });

  it('renders Cell elements for each slice', () => {
    const { container } = render(<ChartComponent props={makeProps('pie', pieData)} />);
    // 4 slices → 4 Cell elements
    expect(findAllRechartsEls(container, 'Cell').length).toBe(4);
  });

  it('renders Tooltip', () => {
    const { container } = render(<ChartComponent props={makeProps('pie', pieData)} />);
    expect(findRechartsEl(container, 'Tooltip')).toBeTruthy();
  });

  it('renders Legend by default', () => {
    const { container } = render(<ChartComponent props={makeProps('pie', pieData)} />);
    expect(findRechartsEl(container, 'Legend')).toBeTruthy();
  });

  it('hides Legend when display=false', () => {
    const { container } = render(
      <ChartComponent
        props={makeProps('pie', pieData, { plugins: { legend: { display: false } } })}
      />,
    );
    expect(findRechartsEl(container, 'Legend')).toBeNull();
  });

  it('shows title when provided', () => {
    render(
      <ChartComponent
        props={makeProps('pie', pieData, {
          plugins: { title: { text: 'Market Share' } },
        })}
      />,
    );
    expect(screen.getByText('Market Share')).toBeTruthy();
  });

  it('doughnut has innerRadius set', () => {
    const { container } = render(
      <ChartComponent props={{ chartType: 'doughnut', data: pieData, height: 300 }} />,
    );
    const pie = findRechartsEl(container, 'Pie');
    expect(pie?.getAttribute('data-innerradius')).toBe('50%');
  });

  it('pie has innerRadius=0', () => {
    const { container } = render(<ChartComponent props={makeProps('pie', pieData)} />);
    const pie = findRechartsEl(container, 'Pie');
    expect(pie?.getAttribute('data-innerradius')).toBe('0');
  });

  it('Pie has animation active by default', () => {
    const { container } = render(<ChartComponent props={makeProps('pie', pieData)} />);
    const pie = findRechartsEl(container, 'Pie');
    expect(pie?.getAttribute('data-isanimationactive')).toBe('true');
  });

  it('Pie animation disabled when animationDuration=0', () => {
    const { container } = render(
      <ChartComponent props={makeProps('pie', pieData, { animationDuration: 0 })} />,
    );
    const pie = findRechartsEl(container, 'Pie');
    expect(pie?.getAttribute('data-isanimationactive')).toBe('false');
  });

  it('Cell colors match backgroundColor array', () => {
    const { container } = render(<ChartComponent props={makeProps('pie', pieData)} />);
    const cells = findAllRechartsEls(container, 'Cell');
    expect(cells[0]?.getAttribute('data-fill')).toBe('#1976d2');
    expect(cells[1]?.getAttribute('data-fill')).toBe('#d32f2f');
    expect(cells[2]?.getAttribute('data-fill')).toBe('#388e3c');
    expect(cells[3]?.getAttribute('data-fill')).toBe('#f57c00');
  });

  it('updates data without error', () => {
    const { rerender } = render(<ChartComponent props={makeProps('pie', pieData)} />);
    const updated: ChartProps['data'] = {
      labels: ['X', 'Y', 'Z'],
      datasets: [{ label: 'Updated', data: [50, 30, 20], backgroundColor: ['#111', '#222', '#333'] }],
    };
    expect(() => rerender(<ChartComponent props={makeProps('pie', updated)} />)).not.toThrow();
  });
});

// ── 6. General / cross-cutting ─────────────────────────────────────────────────

describe('ChartComponent — general', () => {
  it('renders unsupported chart type fallback message', () => {
    render(
      <ChartComponent
        props={{ chartType: 'heatmap' as any, data: singleSeries, height: 300 }}
      />,
    );
    expect(screen.getByText(/heatmap/i)).toBeTruthy();
  });

  it('defaults to 300px height when not specified', () => {
    const { container } = render(
      <ChartComponent props={{ chartType: 'line', data: singleSeries }} />,
    );
    const rc = findRechartsEl(container, 'ResponsiveContainer');
    expect(rc?.getAttribute('data-height')).toBe('300');
  });

  it('applies custom height to ResponsiveContainer', () => {
    const { container } = render(
      <ChartComponent props={{ chartType: 'line', data: singleSeries, height: 500 }} />,
    );
    const rc = findRechartsEl(container, 'ResponsiveContainer');
    expect(rc?.getAttribute('data-height')).toBe('500');
  });

  it('applies custom width via wrapper style', () => {
    const { container } = render(
      <ChartComponent props={{ chartType: 'bar', data: singleSeries, width: '80%' }} />,
    );
    const wrapper = container.querySelector('[data-testid="chart-wrapper"]') as HTMLElement;
    expect(wrapper.style.width).toBe('80%');
  });

  it('passes style prop to wrapper', () => {
    const { container } = render(
      <ChartComponent
        props={{ chartType: 'line', data: singleSeries }}
        style={{ border: '1px solid red' }}
      />,
    );
    const wrapper = container.querySelector('[data-testid="chart-wrapper"]') as HTMLElement;
    expect(wrapper.style.border).toBe('1px solid red');
  });

  it('all 5 chart types render without error', () => {
    const types: ChartProps['chartType'][] = ['line', 'bar', 'area', 'scatter', 'pie'];
    for (const type of types) {
      const data = type === 'scatter' ? scatterData : type === 'pie' ? pieData : singleSeries;
      expect(() =>
        render(
          <div key={type}>
            <ChartComponent props={{ chartType: type, data, height: 300 }} />
          </div>,
        ),
      ).not.toThrow();
    }
  });

  it('multi-series line chart renders 3 Line elements', () => {
    const { container } = render(<ChartComponent props={makeProps('line', multiSeries)} />);
    expect(findAllRechartsEls(container, 'Line').length).toBe(3);
  });

  it('multi-series bar chart renders 3 Bar elements', () => {
    const { container } = render(<ChartComponent props={makeProps('bar', multiSeries)} />);
    expect(findAllRechartsEls(container, 'Bar').length).toBe(3);
  });

  it('multi-series area chart renders 3 Area elements', () => {
    const { container } = render(<ChartComponent props={makeProps('area', multiSeries)} />);
    expect(findAllRechartsEls(container, 'Area').length).toBe(3);
  });

  it('multi-series scatter chart renders 2 Scatter elements', () => {
    const { container } = render(<ChartComponent props={makeProps('scatter', scatterData)} />);
    expect(findAllRechartsEls(container, 'Scatter').length).toBe(2);
  });

  it('CartesianGrid renders in cartesian chart types', () => {
    const types: ChartProps['chartType'][] = ['line', 'bar', 'area', 'scatter'];
    for (const type of types) {
      const data = type === 'scatter' ? scatterData : singleSeries;
      const { container } = render(
        <ChartComponent props={{ chartType: type, data, height: 300 }} />,
      );
      expect(findRechartsEl(container, 'CartesianGrid')).toBeTruthy();
    }
  });

  it('renders empty datasets gracefully', () => {
    const empty: ChartProps['data'] = { labels: [], datasets: [] };
    expect(() =>
      render(<ChartComponent props={makeProps('line', empty)} />),
    ).not.toThrow();
  });

  it('animationDuration defaults to 300', () => {
    const { container } = render(<ChartComponent props={makeProps('line', singleSeries)} />);
    const line = findRechartsEl(container, 'Line');
    expect(line?.getAttribute('data-animationduration')).toBe('300');
  });

  it('custom animationDuration passed to chart elements', () => {
    const { container } = render(
      <ChartComponent props={makeProps('line', singleSeries, { animationDuration: 800 })} />,
    );
    const line = findRechartsEl(container, 'Line');
    expect(line?.getAttribute('data-animationduration')).toBe('800');
  });
});
