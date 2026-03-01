/**
 * Data display component implementations:
 * table, list, key-value, tree, card, tag, stat
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import type {
  DataDisplayProps,
  KeyValueProps,
  TreeProps,
  TreeNode,
  CardProps,
  TagProps,
  StatProps,
} from '../../types';
import { colors, fontSize, fontWeight as fw, radius, spacing, transition, elevation, tagVariants, statColors, trendColors, trendIcons } from '../../theme';

// ============================================================================
// Table
// ============================================================================

interface TableComponentProps {
  props: DataDisplayProps;
  style?: CSSProperties;
  onSelectionChange?: (selectedIds: string[]) => void;
}

type ColDef = {
  key: string;
  label: string;
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  type?: 'string' | 'number' | 'date' | 'boolean';
};

/** Compare two cell values according to column type for proper sort order. */
function compareValues(a: unknown, b: unknown, type: ColDef['type'] = 'string'): number {
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;

  if (type === 'number') {
    return Number(a) - Number(b);
  }
  if (type === 'date') {
    const da = new Date(String(a)).getTime();
    const db = new Date(String(b)).getTime();
    return (isNaN(da) ? 0 : da) - (isNaN(db) ? 0 : db);
  }
  if (type === 'boolean') {
    return (a ? 1 : 0) - (b ? 1 : 0);
  }
  return String(a).localeCompare(String(b));
}

export function TableComponent({ props, style, onSelectionChange }: TableComponentProps) {
  const { data, columns, sortable, paginated, pageSize = 10, filterable, selectable, rowIdKey = 'id' } = props;
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Derive columns from data keys if not specified.
  const cols: ColDef[] =
    columns ??
    (data.length > 0
      ? Object.keys(data[0] as Record<string, unknown>).map((k) => ({ key: k, label: k }))
      : []);

  let rows = data as Record<string, unknown>[];

  if (filterable && filter) {
    const q = filter.toLowerCase();
    rows = rows.filter((row) =>
      cols.some((col) => String(row[col.key] ?? '').toLowerCase().includes(q)),
    );
  }

  if (sortable && sortKey) {
    const sortCol = cols.find((c) => c.key === sortKey);
    rows = [...rows].sort((a, b) => {
      const cmp = compareValues(a[sortKey], b[sortKey], sortCol?.type);
      return sortAsc ? cmp : -cmp;
    });
  }

  const totalPages = paginated ? Math.ceil(rows.length / pageSize) : 1;
  const visibleRows = paginated ? rows.slice(page * pageSize, (page + 1) * pageSize) : rows;

  function handleSort(key: string) {
    if (!sortable) return;
    if (sortKey === key) setSortAsc((a) => !a);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  function toggleRow(rowId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      const arr = Array.from(next);
      onSelectionChange?.(arr);
      return next;
    });
  }

  function toggleAll() {
    setSelectedIds((prev) => {
      const allRowIds = rows.map((r) => String(r[rowIdKey] ?? ''));
      const allSelected = allRowIds.every((id) => prev.has(id));
      const next = allSelected ? new Set<string>() : new Set(allRowIds);
      onSelectionChange?.(Array.from(next));
      return next;
    });
  }

  return (
    <div style={style}>
      {filterable && (
        <input
          type="text"
          placeholder="Filter…"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(0);
          }}
          style={{
            marginBottom: spacing[2],
            padding: `${spacing[1]} ${spacing[3]}`,
            width: '100%',
            boxSizing: 'border-box',
            border: `1px solid ${colors.border.default}`,
            borderRadius: radius.sm,
            fontSize: fontSize.base,
          }}
        />
      )}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fontSize.base }}>
          <thead>
            <tr>
              {selectable && (
                <th
                  style={{
                    padding: `${spacing[3]} ${spacing[1]}`,
                    borderBottom: `2px solid ${colors.border.light}`,
                    width: '40px',
                    textAlign: 'center',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && rows.every((r) => selectedIds.has(String(r[rowIdKey] ?? '')))}
                    onChange={toggleAll}
                  />
                </th>
              )}
              {cols.map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  style={{
                    padding: `${spacing[3]} ${spacing[3]}`,
                    textAlign: col.align ?? 'left',
                    borderBottom: `2px solid ${colors.border.light}`,
                    cursor: sortable ? 'pointer' : 'default',
                    userSelect: 'none',
                    fontWeight: fw.semibold,
                    whiteSpace: 'nowrap',
                    width:
                      col.width !== undefined
                        ? typeof col.width === 'number'
                          ? `${col.width}px`
                          : col.width
                        : undefined,
                  }}
                >
                  {col.label}
                  {sortable && sortKey === col.key && (
                    <span style={{ marginLeft: '4px' }}>{sortAsc ? '▲' : '▼'}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, ri) => {
              const rowId = String(row[rowIdKey] ?? '');
              const isSelected = selectable && selectedIds.has(rowId);
              return (
                <tr
                  key={ri}
                  style={{
                    background: isSelected
                      ? colors.bg.tertiary
                      : ri % 2 === 0
                        ? colors.bg.primary
                        : colors.bg.secondary,
                  }}
                >
                  {selectable && (
                    <td
                      style={{
                        padding: `${spacing[3]} ${spacing[1]}`,
                        borderBottom: `1px solid ${colors.bg.tertiary}`,
                        textAlign: 'center',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRow(rowId)}
                      />
                    </td>
                  )}
                  {cols.map((col) => (
                    <td
                      key={col.key}
                      style={{
                        padding: `${spacing[3]} ${spacing[3]}`,
                        borderBottom: `1px solid ${colors.bg.tertiary}`,
                        textAlign: col.align ?? 'left',
                      }}
                    >
                      {String(row[col.key] ?? '')}
                    </td>
                  ))}
                </tr>
              );
            })}
            {visibleRows.length === 0 && (
              <tr>
                <td
                  colSpan={cols.length + (selectable ? 1 : 0)}
                  style={{ textAlign: 'center', padding: spacing[6], color: colors.text.disabled }}
                >
                  No data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {paginated && totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            gap: spacing[2],
            alignItems: 'center',
            justifyContent: 'flex-end',
            marginTop: spacing[3],
          }}
        >
          <button
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
            style={{
              padding: `${spacing[1]} ${spacing[3]}`,
              border: `1px solid ${colors.border.default}`,
              borderRadius: radius.sm,
              background: colors.bg.primary,
              cursor: page === 0 ? 'not-allowed' : 'pointer',
              opacity: page === 0 ? 0.5 : 1,
              fontSize: fontSize.base,
              color: colors.text.secondary,
            }}
          >
            ‹
          </button>
          <span style={{ fontSize: fontSize.sm, color: colors.text.secondary }}>
            {page + 1} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
            style={{
              padding: `${spacing[1]} ${spacing[3]}`,
              border: `1px solid ${colors.border.default}`,
              borderRadius: radius.sm,
              background: colors.bg.primary,
              cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer',
              opacity: page >= totalPages - 1 ? 0.5 : 1,
              fontSize: fontSize.base,
              color: colors.text.secondary,
            }}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// List
// ============================================================================

/** A list item — may be a primitive or an object with label + optional children. */
type ListItem =
  | { label: string; children?: ListItem[] }
  | string
  | number
  | boolean
  | null
  | Record<string, unknown>;

function getItemLabel(item: ListItem): string {
  if (item === null || item === undefined) return '—';
  if (typeof item === 'object' && 'label' in (item as Record<string, unknown>)) {
    return String((item as { label: string }).label);
  }
  if (typeof item === 'object') return JSON.stringify(item);
  return String(item);
}

function getItemChildren(item: ListItem): ListItem[] | undefined {
  if (item !== null && typeof item === 'object' && 'children' in (item as Record<string, unknown>)) {
    return (item as { children?: ListItem[] }).children;
  }
  return undefined;
}

interface ListItemViewProps {
  item: ListItem;
  ordered: boolean;
  depth: number;
}

function ListItemView({ item, ordered, depth }: ListItemViewProps) {
  const children = getItemChildren(item);
  const Tag = ordered ? 'ol' : 'ul';

  return (
    <li style={{ padding: `${spacing[1]} 0`, fontSize: fontSize.base, lineHeight: 1.5 }}>
      {getItemLabel(item)}
      {children && children.length > 0 && (
        <Tag
          style={{
            listStyle: ordered ? 'decimal' : 'disc',
            paddingLeft: spacing[5],
            margin: `${spacing[1]} 0 0 0`,
          }}
        >
          {children.map((child, i) => (
            <ListItemView key={i} item={child} ordered={ordered} depth={depth + 1} />
          ))}
        </Tag>
      )}
    </li>
  );
}

export function ListComponent({ props, style }: TableComponentProps) {
  const { data, ordered = false } = props;
  const Tag = ordered ? 'ol' : 'ul';

  return (
    <Tag
      style={{
        listStyle: ordered ? 'decimal' : 'disc',
        paddingLeft: spacing[5],
        margin: 0,
        ...style,
      }}
    >
      {(data as ListItem[]).map((item, i) => (
        <ListItemView key={i} item={item} ordered={ordered} depth={0} />
      ))}
    </Tag>
  );
}

// ============================================================================
// Key-Value
// ============================================================================

interface KeyValueComponentProps {
  props: KeyValueProps;
  style?: CSSProperties;
}

export function KeyValueComponent({ props, style }: KeyValueComponentProps) {
  const { pairs = [], layout = 'vertical', columns = 1, divider, keyStyle = 'default' } = props;

  const gridStyle: CSSProperties =
    layout === 'horizontal' && columns > 1
      ? { display: 'grid', gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: `${spacing[2]} ${spacing[6]}` }
      : { display: 'flex', flexDirection: 'column', gap: spacing[2] };

  const keyStyleMap: Record<string, CSSProperties> = {
    default: { color: colors.text.secondary, fontWeight: fw.normal },
    bold: { color: colors.text.primary, fontWeight: fw.bold },
    muted: { color: colors.text.tertiary, fontWeight: fw.normal },
  };

  return (
    <div style={{ ...gridStyle, ...style }}>
      {pairs.map((pair, i) => (
        <div
          key={i}
          style={{
            borderBottom:
              divider && i < pairs.length - 1 ? `1px solid ${colors.bg.tertiary}` : undefined,
            paddingBottom: divider ? spacing[2] : undefined,
          }}
        >
          <span style={{ fontSize: fontSize.sm, ...keyStyleMap[keyStyle] }}>{pair.key}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2] }}>
            <span style={{ fontSize: fontSize.base, fontWeight: fw.medium }}>
              {pair.value === null ? (
                <em style={{ color: colors.text.disabled }}>null</em>
              ) : (
                String(pair.value)
              )}
            </span>
            {pair.copyable && (
              <button
                onClick={() => navigator.clipboard?.writeText(String(pair.value))}
                style={{
                  background: 'none',
                  border: `1px solid ${colors.border.default}`,
                  borderRadius: radius.sm,
                  padding: `0 ${spacing[2]}`,
                  cursor: 'pointer',
                  fontSize: fontSize.xs,
                  color: colors.text.secondary,
                }}
              >
                Copy
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Tree
// ============================================================================

interface TreeComponentProps {
  props: TreeProps;
  style?: CSSProperties;
}

function TreeNodeView({
  node,
  depth,
  showLines,
  selectedIds,
  onSelect,
  defaultExpandDepth,
}: {
  node: TreeNode;
  depth: number;
  showLines?: boolean;
  selectedIds?: string[];
  onSelect?: (id: string) => void;
  defaultExpandDepth?: number;
}) {
  const shouldExpand =
    node.defaultExpanded ?? (defaultExpandDepth === -1 || depth < (defaultExpandDepth ?? 0));
  const [expanded, setExpanded] = useState(shouldExpand);
  const hasChildren = node.children && node.children.length > 0;
  const isSelected = selectedIds?.includes(node.id);

  return (
    <div
      style={{
        paddingLeft: depth > 0 ? spacing[5] : '0',
        borderLeft: showLines && depth > 0 ? `1px dashed ${colors.border.default}` : undefined,
      }}
    >
      <div
        onClick={() => {
          if (hasChildren) setExpanded((e) => !e);
          if (node.selectable) onSelect?.(node.id);
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: spacing[2],
          padding: `${spacing[1]} ${spacing[2]}`,
          cursor: hasChildren || node.selectable ? 'pointer' : 'default',
          borderRadius: radius.sm,
          background: isSelected ? colors.bg.active : 'transparent',
          fontWeight: isSelected ? fw.semibold : fw.normal,
          fontSize: fontSize.base,
          transition: `background-color ${transition.fast}`,
        }}
      >
        {hasChildren && (
          <span style={{ fontSize: fontSize.xs, color: colors.text.tertiary }}>{expanded ? '▼' : '▶'}</span>
        )}
        {!hasChildren && <span style={{ width: '12px' }} />}
        {node.icon && <span>{node.icon}</span>}
        <span>{node.label}</span>
      </div>
      {expanded &&
        hasChildren &&
        node.children!.map((child) => (
          <TreeNodeView
            key={child.id}
            node={child}
            depth={depth + 1}
            showLines={showLines}
            selectedIds={selectedIds}
            onSelect={onSelect}
            defaultExpandDepth={defaultExpandDepth}
          />
        ))}
    </div>
  );
}

export function TreeComponent({ props, style }: TreeComponentProps) {
  const {
    nodes,
    selectedIds: initialSelected = [],
    multiSelect,
    showLines,
    defaultExpandDepth,
  } = props;
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelected);

  function handleSelect(id: string) {
    setSelectedIds((prev) =>
      multiSelect
        ? prev.includes(id)
          ? prev.filter((s) => s !== id)
          : [...prev, id]
        : prev.includes(id)
          ? []
          : [id],
    );
  }

  return (
    <div style={{ fontFamily: 'inherit', ...style }}>
      {nodes.map((node) => (
        <TreeNodeView
          key={node.id}
          node={node}
          depth={0}
          showLines={showLines}
          selectedIds={selectedIds}
          onSelect={handleSelect}
          defaultExpandDepth={defaultExpandDepth}
        />
      ))}
    </div>
  );
}

// ============================================================================
// Card
// ============================================================================

interface CardComponentProps {
  props?: CardProps;
  style?: CSSProperties;
  children?: ReactNode;
  onClick?: () => void;
}

export function CardComponent({ props, style, children, onClick }: CardComponentProps) {
  const { title, subtitle, footer, image, elevation: elevationLevel = 1, clickable } = props ?? {};

  return (
    <div
      onClick={clickable ? onClick : undefined}
      style={{
        background: colors.bg.primary,
        borderRadius: radius.lg,
        boxShadow: elevation[elevationLevel ?? 1],
        overflow: 'hidden',
        cursor: clickable ? 'pointer' : 'default',
        display: 'flex',
        flexDirection: 'column',
        ...style,
      }}
    >
      {image && (
        <img
          src={image}
          alt={title ?? ''}
          style={{ width: '100%', height: '200px', objectFit: 'cover' }}
        />
      )}
      {(title || subtitle) && (
        <div
          style={{
            padding: spacing[4],
            borderBottom: children || footer ? `1px solid ${colors.bg.tertiary}` : undefined,
          }}
        >
          {title && (
            <div style={{ fontWeight: fw.semibold, fontSize: fontSize.md, marginBottom: subtitle ? spacing[1] : 0 }}>
              {title}
            </div>
          )}
          {subtitle && <div style={{ color: colors.text.secondary, fontSize: fontSize.base }}>{subtitle}</div>}
        </div>
      )}
      {children && <div style={{ padding: spacing[4], flex: 1 }}>{children}</div>}
      {footer && (
        <div
          style={{
            padding: `${spacing[3]} ${spacing[4]}`,
            borderTop: `1px solid ${colors.bg.tertiary}`,
            fontSize: fontSize.sm,
            color: colors.text.disabled,
            background: colors.bg.secondary,
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Tag
// ============================================================================

const TAG_SIZES: Record<string, CSSProperties> = {
  small: { fontSize: fontSize.xs, padding: `2px ${spacing[2]}`, gap: spacing[1] },
  medium: { fontSize: fontSize.sm, padding: `3px ${spacing[3]}`, gap: spacing[1] },
  large: { fontSize: fontSize.base, padding: `${spacing[1]} ${spacing[4]}`, gap: spacing[2] },
};

interface TagComponentProps {
  props: TagProps;
  style?: CSSProperties;
  onClick?: () => void;
}

export function TagComponent({ props, style, onClick }: TagComponentProps) {
  const { label, variant = 'default', removable, clickable, size = 'medium', icon } = props;
  const variantColors = tagVariants[variant] ?? tagVariants.default;
  const sizeStyle = TAG_SIZES[size] ?? TAG_SIZES.medium;

  return (
    <span
      onClick={clickable ? onClick : undefined}
      role={clickable ? 'button' : undefined}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        borderRadius: radius.full,
        border: `1px solid ${variantColors.border}`,
        backgroundColor: variantColors.bg,
        color: variantColors.color,
        fontWeight: fw.medium,
        cursor: clickable ? 'pointer' : 'default',
        lineHeight: 1,
        whiteSpace: 'nowrap',
        ...sizeStyle,
        ...style,
      }}
    >
      {icon && <span style={{ marginRight: spacing[1] }}>{icon}</span>}
      {label}
      {removable && (
        <span
          role="button"
          aria-label="Remove"
          style={{
            marginLeft: spacing[1],
            cursor: 'pointer',
            opacity: 0.6,
            fontWeight: fw.bold,
            lineHeight: 1,
          }}
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          ×
        </span>
      )}
    </span>
  );
}

// ============================================================================
// Stat
// ============================================================================

interface StatComponentProps {
  props: StatProps;
  style?: CSSProperties;
}

export function StatComponent({ props, style }: StatComponentProps) {
  const {
    value,
    label,
    prefix,
    suffix,
    trend,
    trendValue,
    caption,
    variant = 'default',
  } = props;

  const valueColor = statColors[variant] ?? statColors.default;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[1], ...style }}>
      <div style={{ fontSize: fontSize.sm, color: colors.text.tertiary, fontWeight: fw.medium }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: spacing[1] }}>
        {prefix && (
          <span style={{ fontSize: fontSize.xl, color: valueColor, fontWeight: fw.semibold }}>{prefix}</span>
        )}
        <span style={{ fontSize: fontSize['4xl'], fontWeight: fw.bold, color: valueColor, lineHeight: 1 }}>
          {String(value)}
        </span>
        {suffix && (
          <span style={{ fontSize: fontSize.xl, color: valueColor, fontWeight: fw.semibold }}>{suffix}</span>
        )}
      </div>
      {(trend || trendValue) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: spacing[1],
            color: trend ? (trendColors[trend] ?? trendColors.neutral) : colors.text.tertiary,
            fontSize: fontSize.sm,
            fontWeight: fw.medium,
          }}
        >
          {trend && <span>{trendIcons[trend]}</span>}
          {trendValue && <span>{trendValue}</span>}
        </div>
      )}
      {caption && <div style={{ fontSize: fontSize.sm, color: colors.text.disabled }}>{caption}</div>}
    </div>
  );
}
