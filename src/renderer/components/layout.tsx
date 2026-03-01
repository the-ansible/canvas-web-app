/**
 * Layout component implementations: container, row, column, grid, stack, tabs, accordion
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import type { LayoutProps, RowProps, ColumnProps, TabsProps, AccordionProps } from '../../types';
import { colors, fontSize, fontWeight as fw, radius, spacing, transition } from '../../theme';

// ============================================================================
// Container / Stack / Grid
// ============================================================================

interface LayoutWrapperProps {
  props?: LayoutProps;
  style?: CSSProperties;
  children?: ReactNode;
  [key: string]: unknown;
}

export function ContainerComponent({ props, style, children, ...rest }: LayoutWrapperProps) {
  const css: CSSProperties = {
    display: 'flex',
    flexDirection: props?.direction ?? 'column',
    alignItems: props?.alignItems ?? 'stretch',
    justifyContent: props?.justifyContent ?? 'flex-start',
    gap: props?.gap !== undefined ? (typeof props.gap === 'number' ? `${props.gap}px` : props.gap) : undefined,
    flexWrap: props?.wrap ? 'wrap' : undefined,
    ...style,
  };
  // Filter to only pass React event handlers (on*) and data-* attributes to the DOM element
  const domProps: Record<string, unknown> = {};
  let className: string | undefined;
  for (const [k, v] of Object.entries(rest)) {
    if (/^on[A-Z]/.test(k) && typeof v === 'function') {
      domProps[k] = v;
    } else if (k === 'className' && typeof v === 'string') {
      className = v;
    } else if (k.startsWith('data-')) {
      domProps[k] = v;
    }
  }
  return <div style={css} className={className} {...domProps}>{children}</div>;
}

export function StackComponent({ props, style, children }: LayoutWrapperProps) {
  const css: CSSProperties = {
    display: 'flex',
    flexDirection: props?.direction ?? 'column',
    alignItems: props?.alignItems ?? 'stretch',
    justifyContent: props?.justifyContent ?? 'flex-start',
    gap: props?.gap !== undefined ? (typeof props.gap === 'number' ? `${props.gap}px` : props.gap) : spacing[2],
    flexWrap: props?.wrap ? 'wrap' : undefined,
    ...style,
  };
  return <div style={css}>{children}</div>;
}

export function GridComponent({ props, style, children }: LayoutWrapperProps) {
  const css: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: props?.gridTemplateColumns ?? (props?.columns ? `repeat(${props.columns}, 1fr)` : 'repeat(2, 1fr)'),
    gridTemplateRows: props?.gridTemplateRows,
    gap: props?.gap !== undefined ? (typeof props.gap === 'number' ? `${props.gap}px` : props.gap) : spacing[4],
    ...style,
  };
  return <div style={css}>{children}</div>;
}

// ============================================================================
// Row (horizontal flex)
// ============================================================================

interface RowComponentProps {
  props?: RowProps;
  style?: CSSProperties;
  children?: ReactNode;
}

export function RowComponent({ props, style, children }: RowComponentProps) {
  const css: CSSProperties = {
    display: 'flex',
    flexDirection: 'row',
    alignItems: props?.alignItems ?? 'center',
    justifyContent: props?.justifyContent ?? 'flex-start',
    gap: props?.gap !== undefined ? (typeof props.gap === 'number' ? `${props.gap}px` : props.gap) : spacing[2],
    flexWrap: props?.wrap ? 'wrap' : undefined,
    ...style,
  };
  return <div style={css}>{children}</div>;
}

// ============================================================================
// Column (vertical flex)
// ============================================================================

interface ColumnComponentProps {
  props?: ColumnProps;
  style?: CSSProperties;
  children?: ReactNode;
}

export function ColumnComponent({ props, style, children }: ColumnComponentProps) {
  const css: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: props?.alignItems ?? 'stretch',
    justifyContent: props?.justifyContent ?? 'flex-start',
    gap: props?.gap !== undefined ? (typeof props.gap === 'number' ? `${props.gap}px` : props.gap) : spacing[2],
    ...style,
  };
  return <div style={css}>{children}</div>;
}

// ============================================================================
// Tabs
// ============================================================================

interface TabsComponentProps {
  id: string;
  props: TabsProps;
  style?: CSSProperties;
  renderChildren: (nodes: import('../../types').ComponentNode[]) => ReactNode;
}

export function TabsComponent({ id, props, style, renderChildren }: TabsComponentProps) {
  const { tabs, variant = 'default', position = 'top' } = props;
  const [activeTab, setActiveTab] = useState<string>(props.activeTab ?? tabs[0]?.id ?? '');

  const activePanel = tabs.find((t) => t.id === activeTab);

  const tabBarStyles: CSSProperties = {
    display: 'flex',
    flexDirection: position === 'left' || position === 'right' ? 'column' : 'row',
    gap: spacing[1],
    borderBottom: variant === 'underline' && (position === 'top' || position === 'bottom') ? `2px solid ${colors.border.light}` : undefined,
    marginBottom: position === 'top' ? spacing[3] : undefined,
    marginTop: position === 'bottom' ? spacing[3] : undefined,
    marginRight: position === 'left' ? spacing[3] : undefined,
    marginLeft: position === 'right' ? spacing[3] : undefined,
  };

  const containerStyles: CSSProperties = {
    display: 'flex',
    flexDirection: position === 'left' ? 'row' : position === 'right' ? 'row-reverse' : position === 'bottom' ? 'column-reverse' : 'column',
    ...style,
  };

  function getTabStyle(tabId: string, disabled?: boolean): CSSProperties {
    const isActive = tabId === activeTab;
    const base: CSSProperties = {
      padding: `${spacing[2]} ${spacing[4]}`,
      cursor: disabled ? 'not-allowed' : 'pointer',
      border: 'none',
      background: 'none',
      opacity: disabled ? 0.5 : 1,
      fontSize: fontSize.base,
      fontWeight: isActive ? fw.semibold : fw.normal,
      color: isActive ? colors.primary : colors.text.secondary,
      borderRadius: variant === 'pills' ? radius.full : variant === 'enclosed' ? `${radius.sm} ${radius.sm} 0 0` : radius.sm,
      backgroundColor:
        variant === 'pills' && isActive ? colors.bg.active : variant === 'enclosed' && isActive ? colors.bg.primary : 'transparent',
      borderBottom:
        variant === 'underline' && isActive ? `2px solid ${colors.primary}` : undefined,
      transition: `color ${transition.fast}, background-color ${transition.fast}`,
    };
    return base;
  }

  return (
    <div style={containerStyles} data-testid={`tabs-${id}`}>
      <div style={tabBarStyles} role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={tab.id === activeTab}
            aria-controls={`tabpanel-${tab.id}`}
            disabled={tab.disabled}
            style={getTabStyle(tab.id, tab.disabled)}
            onClick={() => !tab.disabled && setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`tabpanel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
        style={{ flex: 1 }}
      >
        {activePanel && renderChildren(activePanel.children)}
      </div>
    </div>
  );
}

// ============================================================================
// Accordion
// ============================================================================

interface AccordionComponentProps {
  id: string;
  props: AccordionProps;
  style?: CSSProperties;
  renderChildren: (nodes: import('../../types').ComponentNode[]) => ReactNode;
}

export function AccordionComponent({ id, props, style, renderChildren }: AccordionComponentProps) {
  const { panels, multiple = false, variant = 'default' } = props;

  const defaultOpen = new Set(panels.filter((p) => p.defaultExpanded).map((p) => p.id));
  const [openPanels, setOpenPanels] = useState<Set<string>>(defaultOpen);

  function toggle(panelId: string) {
    setOpenPanels((prev) => {
      const next = new Set(prev);
      if (next.has(panelId)) {
        next.delete(panelId);
      } else {
        if (!multiple) next.clear();
        next.add(panelId);
      }
      return next;
    });
  }

  const containerStyle: CSSProperties = {
    border: variant === 'bordered' ? `1px solid ${colors.border.light}` : undefined,
    borderRadius: variant === 'bordered' ? radius.sm : undefined,
    ...style,
  };

  return (
    <div style={containerStyle} data-testid={`accordion-${id}`}>
      {panels.map((panel, idx) => {
        const isOpen = openPanels.has(panel.id);
        const panelStyle: CSSProperties = {
          borderBottom: variant !== 'separated' && idx < panels.length - 1 ? `1px solid ${colors.border.light}` : undefined,
          marginBottom: variant === 'separated' ? spacing[2] : undefined,
          border: variant === 'separated' ? `1px solid ${colors.border.light}` : undefined,
          borderRadius: variant === 'separated' ? radius.sm : undefined,
        };
        return (
          <div key={panel.id} style={panelStyle}>
            <button
              onClick={() => !panel.disabled && toggle(panel.id)}
              aria-expanded={isOpen}
              aria-controls={`acc-panel-${panel.id}`}
              disabled={panel.disabled}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: `${spacing[3]} ${spacing[4]}`,
                background: 'none',
                border: 'none',
                cursor: panel.disabled ? 'not-allowed' : 'pointer',
                fontWeight: fw.semibold,
                fontSize: fontSize.base,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                opacity: panel.disabled ? 0.5 : 1,
              }}
            >
              {panel.label}
              <span style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: `transform ${transition.normal}` }}>▼</span>
            </button>
            {isOpen && (
              <div id={`acc-panel-${panel.id}`} style={{ padding: `${spacing[3]} ${spacing[4]}` }}>
                {renderChildren(panel.children)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
