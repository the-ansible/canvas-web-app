/**
 * Chart components using Recharts.
 *
 * Supports: line, bar, area, scatter, pie (and doughnut alias).
 * Features: configurable axes, legends, tooltips, multiple series,
 *           color customization, responsive sizing, smooth animations.
 */
import type { CSSProperties } from 'react';
import {
  LineChart, Line,
  BarChart, Bar,
  AreaChart, Area,
  ScatterChart, Scatter,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
  Label,
} from 'recharts';
import type { ChartProps, ChartAxisConfig, ScatterPoint } from '../../types';
import { colors, fontSize, fontWeight as fw, spacing } from '../../theme';

// ── Color palette ──────────────────────────────────────────────────────────────

function colorAt(index: number, override?: string | string[]): string {
  if (typeof override === 'string') return override;
  if (Array.isArray(override) && override[index]) return override[index];
  return colors.chart[index % colors.chart.length];
}

// ── Tick formatter ─────────────────────────────────────────────────────────────

function makeTickFormatter(format?: ChartAxisConfig['tickFormat']) {
  switch (format) {
    case 'percent':
      return (v: number) => `${(v * 100).toFixed(0)}%`;
    case 'currency':
      return (v: number) => `$${v.toLocaleString()}`;
    case 'compact':
      return (v: number) => {
        if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
        if (Math.abs(v) >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
        return String(v);
      };
    default:
      return undefined; // Recharts default
  }
}

// ── Axis props builder ─────────────────────────────────────────────────────────

function xAxisProps(cfg?: ChartAxisConfig, dataKey = 'name') {
  if (cfg?.hide) return { hide: true as const, dataKey };
  const props: Record<string, unknown> = { dataKey };
  if (cfg?.tickCount) props.tickCount = cfg.tickCount;
  const fmt = makeTickFormatter(cfg?.tickFormat);
  if (fmt) props.tickFormatter = fmt;
  return props;
}

function yAxisProps(cfg?: ChartAxisConfig) {
  if (cfg?.hide) return { hide: true as const };
  const props: Record<string, unknown> = {};
  if (cfg?.min !== undefined) props.domain = [cfg.min, cfg.max ?? 'auto'];
  else if (cfg?.max !== undefined) props.domain = ['auto', cfg.max];
  if (cfg?.tickCount) props.tickCount = cfg.tickCount;
  const fmt = makeTickFormatter(cfg?.tickFormat);
  if (fmt) props.tickFormatter = fmt;
  return props;
}

// ── Data transformers ──────────────────────────────────────────────────────────

function isScatterPoints(data: number[] | ScatterPoint[]): data is ScatterPoint[] {
  return data.length > 0 && typeof data[0] === 'object' && data[0] !== null;
}

/**
 * Transform { labels, datasets } → [{ name, ds0, ds1, ... }] for cartesian charts.
 */
function toCartesianData(
  labels: string[],
  datasets: ChartProps['data']['datasets'],
): Array<Record<string, unknown>> {
  return labels.map((label, i) => {
    const entry: Record<string, unknown> = { name: label };
    datasets.forEach((ds, di) => {
      const key = ds.label || `series${di}`;
      const val = ds.data[i];
      entry[key] = typeof val === 'number' ? val : (val as ScatterPoint | undefined)?.y ?? null;
    });
    return entry;
  });
}

/**
 * Convert a dataset to scatter {x, y} pairs.
 * If data is already ScatterPoint[], use as-is.
 * If data is number[], produce {x: index, y: value}.
 */
function toScatterData(data: number[] | ScatterPoint[]): ScatterPoint[] {
  if (isScatterPoints(data)) return data as ScatterPoint[];
  return (data as number[]).map((y, x) => ({ x, y }));
}

// ── Chart implementations ──────────────────────────────────────────────────────

interface ChartBodyProps {
  props: ChartProps;
}

function LineChartBody({ props }: ChartBodyProps) {
  const { data, options } = props;
  const labels = data.labels ?? [];
  const datasets = data.datasets;
  const chartData = toCartesianData(labels, datasets);
  const animDur = options?.animationDuration ?? 300;

  return (
    <LineChart data={chartData}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis {...xAxisProps(options?.xAxis)}>
        {options?.xAxis?.label && (
          <Label value={options.xAxis.label} position="insideBottom" offset={-5} />
        )}
      </XAxis>
      <YAxis {...yAxisProps(options?.yAxis)}>
        {options?.yAxis?.label && (
          <Label value={options.yAxis.label} angle={-90} position="insideLeft" />
        )}
      </YAxis>
      <Tooltip />
      {options?.plugins?.legend?.display !== false && (
        <Legend verticalAlign={options?.plugins?.legend?.position === 'bottom' ? 'bottom' : 'top'} />
      )}
      {datasets.map((ds, i) => (
        <Line
          key={ds.label || i}
          type="monotone"
          dataKey={ds.label || `series${i}`}
          stroke={colorAt(i, ds.borderColor)}
          strokeWidth={ds.borderWidth ?? 2}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
          isAnimationActive={animDur > 0}
          animationDuration={animDur}
        />
      ))}
    </LineChart>
  );
}

function BarChartBody({ props }: ChartBodyProps) {
  const { data, options } = props;
  const labels = data.labels ?? [];
  const datasets = data.datasets;
  const chartData = toCartesianData(labels, datasets);
  const animDur = options?.animationDuration ?? 300;

  return (
    <BarChart data={chartData}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis {...xAxisProps(options?.xAxis)}>
        {options?.xAxis?.label && (
          <Label value={options.xAxis.label} position="insideBottom" offset={-5} />
        )}
      </XAxis>
      <YAxis {...yAxisProps(options?.yAxis)}>
        {options?.yAxis?.label && (
          <Label value={options.yAxis.label} angle={-90} position="insideLeft" />
        )}
      </YAxis>
      <Tooltip />
      {options?.plugins?.legend?.display !== false && (
        <Legend verticalAlign={options?.plugins?.legend?.position === 'bottom' ? 'bottom' : 'top'} />
      )}
      {datasets.map((ds, i) => (
        <Bar
          key={ds.label || i}
          dataKey={ds.label || `series${i}`}
          fill={colorAt(i, Array.isArray(ds.backgroundColor) ? ds.backgroundColor[0] : ds.backgroundColor)}
          isAnimationActive={animDur > 0}
          animationDuration={animDur}
        >
          {/* Per-bar colors when backgroundColor is an array */}
          {Array.isArray(ds.backgroundColor) &&
            (chartData).map((_, j) => (
              <Cell
                key={j}
                fill={colorAt(j, (ds.backgroundColor as string[])[j] ?? colors.chart[j % colors.chart.length])}
              />
            ))
          }
        </Bar>
      ))}
    </BarChart>
  );
}

function AreaChartBody({ props }: ChartBodyProps) {
  const { data, options } = props;
  const labels = data.labels ?? [];
  const datasets = data.datasets;
  const chartData = toCartesianData(labels, datasets);
  const animDur = options?.animationDuration ?? 300;

  return (
    <AreaChart data={chartData}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis {...xAxisProps(options?.xAxis)}>
        {options?.xAxis?.label && (
          <Label value={options.xAxis.label} position="insideBottom" offset={-5} />
        )}
      </XAxis>
      <YAxis {...yAxisProps(options?.yAxis)}>
        {options?.yAxis?.label && (
          <Label value={options.yAxis.label} angle={-90} position="insideLeft" />
        )}
      </YAxis>
      <Tooltip />
      {options?.plugins?.legend?.display !== false && (
        <Legend verticalAlign={options?.plugins?.legend?.position === 'bottom' ? 'bottom' : 'top'} />
      )}
      {datasets.map((ds, i) => {
        const stroke = colorAt(i, ds.borderColor);
        const fillColor = Array.isArray(ds.backgroundColor)
          ? ds.backgroundColor[0]
          : (ds.backgroundColor ?? stroke + '33');
        return (
          <Area
            key={ds.label || i}
            type="monotone"
            dataKey={ds.label || `series${i}`}
            stroke={stroke}
            fill={fillColor}
            fillOpacity={0.4}
            strokeWidth={ds.borderWidth ?? 2}
            isAnimationActive={animDur > 0}
            animationDuration={animDur}
          />
        );
      })}
    </AreaChart>
  );
}

function ScatterChartBody({ props }: ChartBodyProps) {
  const { data, options } = props;
  const datasets = data.datasets;
  const animDur = options?.animationDuration ?? 300;

  return (
    <ScatterChart>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis
        type="number"
        dataKey="x"
        name={options?.xAxis?.label ?? 'x'}
        {...(options?.xAxis?.hide ? { hide: true } : {})}
        domain={
          options?.xAxis?.min !== undefined || options?.xAxis?.max !== undefined
            ? [options.xAxis?.min ?? 'auto', options.xAxis?.max ?? 'auto']
            : undefined
        }
        tickFormatter={makeTickFormatter(options?.xAxis?.tickFormat)}
      >
        {options?.xAxis?.label && (
          <Label value={options.xAxis.label} position="insideBottom" offset={-5} />
        )}
      </XAxis>
      <YAxis
        type="number"
        dataKey="y"
        name={options?.yAxis?.label ?? 'y'}
        {...(options?.yAxis?.hide ? { hide: true } : {})}
        domain={
          options?.yAxis?.min !== undefined || options?.yAxis?.max !== undefined
            ? [options.yAxis?.min ?? 'auto', options.yAxis?.max ?? 'auto']
            : undefined
        }
        tickFormatter={makeTickFormatter(options?.yAxis?.tickFormat)}
      >
        {options?.yAxis?.label && (
          <Label value={options.yAxis.label} angle={-90} position="insideLeft" />
        )}
      </YAxis>
      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
      {options?.plugins?.legend?.display !== false && (
        <Legend verticalAlign={options?.plugins?.legend?.position === 'bottom' ? 'bottom' : 'top'} />
      )}
      {datasets.map((ds, i) => (
        <Scatter
          key={ds.label || i}
          name={ds.label || `series${i}`}
          data={toScatterData(ds.data)}
          fill={colorAt(i, Array.isArray(ds.backgroundColor) ? ds.backgroundColor[0] : ds.backgroundColor)}
          isAnimationActive={animDur > 0}
          animationDuration={animDur}
        />
      ))}
    </ScatterChart>
  );
}

function PieChartBody({ props }: ChartBodyProps) {
  const { data: chartData, options: chartOptions } = props;
  const labels = chartData.labels ?? [];
  const datasets = chartData.datasets;
  const animDur = chartOptions?.animationDuration ?? 300;
  const isDoughnut = props.chartType === 'doughnut';

  const pieData = labels.map((label, i) => ({
    name: label,
    value: (() => {
      const v = datasets[0]?.data[i];
      return typeof v === 'number' ? v : (v as ScatterPoint | undefined)?.y ?? 0;
    })(),
  }));

  return (
    <PieChart>
      <Pie
        data={pieData}
        cx="50%"
        cy="50%"
        innerRadius={isDoughnut ? '50%' : 0}
        outerRadius="80%"
        dataKey="value"
        label={({ name, percent }: { name: string; percent: number }) =>
          `${name} ${(percent * 100).toFixed(0)}%`
        }
        isAnimationActive={animDur > 0}
        animationDuration={animDur}
      >
        {pieData.map((_, i) => (
          <Cell
            key={i}
            fill={
              Array.isArray(datasets[0]?.backgroundColor)
                ? colorAt(i, datasets[0].backgroundColor[i])
                : colorAt(i, datasets[0]?.backgroundColor as string | undefined)
            }
          />
        ))}
      </Pie>
      <Tooltip />
      {chartOptions?.plugins?.legend?.display !== false && (
        <Legend verticalAlign={chartOptions?.plugins?.legend?.position === 'bottom' ? 'bottom' : 'top'} />
      )}
    </PieChart>
  );
}

// ── Main ChartComponent ────────────────────────────────────────────────────────

interface ChartComponentProps {
  props: ChartProps;
  style?: CSSProperties;
}

export function ChartComponent({ props, style }: ChartComponentProps) {
  const { chartType, options } = props;
  const title = options?.plugins?.title?.text;

  // Height: numeric pixels, defaults to 300
  const heightValue =
    props.height !== undefined
      ? typeof props.height === 'number'
        ? props.height
        : parseInt(String(props.height), 10) || 300
      : 300;

  const wrapperStyle: CSSProperties = {
    width: props.width ?? '100%',
    ...style,
  };

  function renderInner() {
    switch (chartType) {
      case 'line':
        return <LineChartBody props={props} />;
      case 'bar':
        return <BarChartBody props={props} />;
      case 'area':
        return <AreaChartBody props={props} />;
      case 'scatter':
        return <ScatterChartBody props={props} />;
      case 'pie':
      case 'doughnut':
        return <PieChartBody props={props} />;
      default:
        return (
          <div style={{ padding: spacing[6], color: colors.text.disabled, textAlign: 'center' }}>
            Unsupported chart type: <strong>{chartType}</strong>
          </div>
        );
    }
  }

  return (
    <div style={wrapperStyle} data-testid="chart-wrapper">
      {title && (
        <div
          style={{
            textAlign: 'center',
            fontWeight: fw.semibold,
            marginBottom: spacing[2],
            fontSize: fontSize.base,
          }}
        >
          {title}
        </div>
      )}
      <ResponsiveContainer width="100%" height={heightValue}>
        {renderInner()}
      </ResponsiveContainer>
    </div>
  );
}
