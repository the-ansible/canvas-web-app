/**
 * Dynamic UI Canvas - Core TypeScript Schema Types
 *
 * This file defines the type system for declarative UI component descriptors
 * that Jane (Claude Code agent) can author to generate interactive interfaces.
 */

// ============================================================================
// Base Types
// ============================================================================

/**
 * Unique identifier for components and canvases
 */
export type ComponentId = string;

/**
 * Component type discriminator
 */
export type ComponentType =
  // Layout
  | 'container'
  | 'row'
  | 'column'
  | 'grid'
  | 'stack'
  | 'tabs'
  | 'accordion'
  // Text
  | 'text'
  | 'heading'
  | 'markdown'
  | 'code'
  // Data Display
  | 'table'
  | 'list'
  | 'key-value'
  | 'tree'
  | 'card'
  | 'tag'
  | 'stat'
  // Charts & Visualizations
  | 'chart'
  // Form Fields
  | 'input'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'slider'
  | 'toggle'
  | 'file'
  | 'button'
  | 'button-group'
  | 'confirm-dialog'
  | 'toast'
  | 'inline-edit'
  | 'action-menu'
  | 'form'
  // Rich Content
  | 'progress'
  | 'badge'
  | 'image'
  | 'link'
  | 'divider'
  | 'spacer'
  | 'alert'
  | 'callout'
  | 'embed'
  // Meta-Components
  | 'conditional'
  | 'loading'
  | 'error-boundary';

/**
 * Layout alignment options
 */
export type Alignment = 'start' | 'center' | 'end' | 'stretch';

/**
 * Flex direction for layout containers
 */
export type FlexDirection = 'row' | 'column' | 'row-reverse' | 'column-reverse';

/**
 * Chart types supported
 */
export type ChartType = 'line' | 'bar' | 'pie' | 'scatter' | 'area' | 'doughnut' | 'heatmap';

/**
 * Input field types
 */
export type InputType = 'text' | 'number' | 'email' | 'password' | 'url' | 'tel' | 'date' | 'time' | 'datetime-local';

// ============================================================================
// Style Types
// ============================================================================

/**
 * CSS color value (hex, rgb, named, etc.)
 */
export type Color = string;

/**
 * CSS size value (px, rem, %, etc.)
 */
export type Size = string | number;

/**
 * Spacing values (margin, padding)
 */
export interface Spacing {
  top?: Size;
  right?: Size;
  bottom?: Size;
  left?: Size;
  /** Shorthand for all sides */
  all?: Size;
  /** Shorthand for horizontal (left/right) */
  horizontal?: Size;
  /** Shorthand for vertical (top/bottom) */
  vertical?: Size;
}

/**
 * Style overrides for any component
 */
export interface StyleOverrides {
  width?: Size;
  height?: Size;
  minWidth?: Size;
  minHeight?: Size;
  maxWidth?: Size;
  maxHeight?: Size;
  margin?: Spacing;
  padding?: Spacing;
  backgroundColor?: Color;
  color?: Color;
  border?: string;
  borderRadius?: Size;
  fontSize?: Size;
  fontWeight?: string | number;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  display?: string;
  gap?: Size;
  opacity?: number;
  boxShadow?: string;
  /** Any additional CSS properties */
  [key: string]: any;
}

// ============================================================================
// Event Types
// ============================================================================

/**
 * Action event triggered by user interactions
 */
export interface ActionEvent {
  /** Event type identifier */
  type: 'click' | 'submit' | 'change' | 'input' | 'focus' | 'blur' | 'custom';
  /** Optional event name for custom events */
  name?: string;
  /** Action to perform */
  action: ActionDefinition;
}

/**
 * Definition of an action to perform
 */
export type ActionDefinition =
  | { type: 'callback'; callbackId: string; payload?: Record<string, any> }
  | { type: 'navigate'; url: string }
  | { type: 'update'; componentId: ComponentId; updates: Partial<ComponentNode> }
  | { type: 'emit'; eventName: string; data?: any };

// ============================================================================
// Component Props Types
// ============================================================================

/**
 * Row layout props (horizontal flex container)
 */
export interface RowProps {
  /** Alignment along main axis (horizontal) */
  justifyContent?: Alignment | 'space-between' | 'space-around' | 'space-evenly';
  /** Alignment along cross axis (vertical) */
  alignItems?: Alignment;
  /** Gap between children */
  gap?: Size;
  /** Wrap children to multiple lines */
  wrap?: boolean;
}

/**
 * Column layout props (vertical flex container)
 */
export interface ColumnProps {
  /** Alignment along main axis (vertical) */
  justifyContent?: Alignment | 'space-between' | 'space-around' | 'space-evenly';
  /** Alignment along cross axis (horizontal) */
  alignItems?: Alignment;
  /** Gap between children */
  gap?: Size;
}

/**
 * Layout container props (container, grid, stack)
 */
export interface LayoutProps {
  /** Flex direction for stack layouts */
  direction?: FlexDirection;
  /** Alignment along main axis */
  alignItems?: Alignment;
  /** Alignment along cross axis */
  justifyContent?: Alignment;
  /** Gap between children */
  gap?: Size;
  /** Wrap children to multiple lines */
  wrap?: boolean;
  /** Grid-specific: number of columns */
  columns?: number;
  /** Grid-specific: column template */
  gridTemplateColumns?: string;
  /** Grid-specific: row template */
  gridTemplateRows?: string;
}

/**
 * Data display props (table, list)
 */
export interface DataDisplayProps {
  /** Data source for the component */
  data: Array<Record<string, any>> | any[];
  /** Column definitions for tables */
  columns?: Array<{
    key: string;
    label: string;
    width?: Size;
    align?: 'left' | 'center' | 'right';
    /** Column data type — controls sort order */
    type?: 'string' | 'number' | 'date' | 'boolean';
    format?: (value: any) => string;
  }>;
  /** Enable sorting */
  sortable?: boolean;
  /** Enable filtering */
  filterable?: boolean;
  /** Enable pagination */
  paginated?: boolean;
  /** Items per page (if paginated) */
  pageSize?: number;
  /** Enable row selection */
  selectable?: boolean;
  /** Row ID key — used to identify rows for selection (defaults to 'id') */
  rowIdKey?: string;
  /** List variant: ordered (ol) or unordered (ul) */
  ordered?: boolean;
  /** Item renderer for lists */
  itemRenderer?: string; // Reference to a component template
}

/**
 * Axis configuration for chart components
 */
export interface ChartAxisConfig {
  /** Axis label */
  label?: string;
  /** Minimum value (for numeric axes) */
  min?: number;
  /** Maximum value (for numeric axes) */
  max?: number;
  /** Tick count hint */
  tickCount?: number;
  /** Number format for tick labels (e.g., 'percent', 'currency') */
  tickFormat?: 'default' | 'percent' | 'currency' | 'compact';
  /** Hide the axis entirely */
  hide?: boolean;
}

/**
 * Single data point for scatter charts (x,y pair)
 */
export interface ScatterPoint {
  x: number;
  y: number;
}

/**
 * Chart component props
 */
export interface ChartProps {
  /** Chart type */
  chartType: ChartType;
  /** Chart data */
  data: {
    /** Category labels (used as X-axis for line/bar/area; ignored for scatter) */
    labels?: string[];
    datasets: Array<{
      label: string;
      /** Numeric values (line/bar/area/pie) or ScatterPoint array (scatter) */
      data: number[] | ScatterPoint[];
      backgroundColor?: Color | Color[];
      borderColor?: Color;
      borderWidth?: number;
      fill?: boolean;
    }>;
  };
  /** Chart options */
  options?: {
    responsive?: boolean;
    maintainAspectRatio?: boolean;
    /** Animation duration in ms (0 = disabled, default = 300) */
    animationDuration?: number;
    plugins?: {
      legend?: {
        display?: boolean;
        position?: 'top' | 'bottom' | 'left' | 'right';
      };
      title?: {
        display?: boolean;
        text?: string;
      };
    };
    /** X-axis configuration */
    xAxis?: ChartAxisConfig;
    /** Y-axis configuration */
    yAxis?: ChartAxisConfig;
    /** Scale options (legacy, passed through to Recharts) */
    scales?: Record<string, any>;
  };
  /** Chart width */
  width?: Size;
  /** Chart height */
  height?: Size;
}

/**
 * Form field props (input, textarea, select, checkbox, radio)
 */
export interface FormFieldProps {
  /** Field name (for form submission) */
  name: string;
  /** Field label */
  label?: string;
  /** Field value */
  value?: any;
  /** Default value */
  defaultValue?: any;
  /** Placeholder text */
  placeholder?: string;
  /** Required field */
  required?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Read-only state */
  readOnly?: boolean;
  /** Input type (for input fields) */
  inputType?: InputType;
  /** Options for select/radio */
  options?: Array<{ value: any; label: string; disabled?: boolean }>;
  /** Min value (for number inputs) */
  min?: number;
  /** Max value (for number inputs) */
  max?: number;
  /** Step value (for number inputs) */
  step?: number;
  /** Rows (for textarea) */
  rows?: number;
  /** Columns (for textarea) */
  cols?: number;
  /** Multiple selection (for select) */
  multiple?: boolean;
  /** Validation rules */
  validation?: {
    pattern?: string;
    /** Human-readable message shown when pattern doesn't match */
    patternMessage?: string;
    minLength?: number;
    maxLength?: number;
    custom?: string; // Reference to custom validator
  };
  /** Error message */
  error?: string;
  /** Help text */
  helperText?: string;
}

/**
 * Text content props
 */
export interface TextProps {
  /** Text content */
  content: string;
  /** Text variant/size */
  variant?: 'body1' | 'body2' | 'caption' | 'overline';
  /** Text weight */
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  /** Truncate text */
  truncate?: boolean;
  /** Maximum lines before truncation */
  maxLines?: number;
}

/**
 * Heading props
 */
export interface HeadingProps {
  /** Heading content */
  content: string;
  /** Heading level */
  level: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * Button props
 */
export interface ButtonProps {
  /** Button label */
  label: string;
  /** Button variant */
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  /** Button size */
  size?: 'small' | 'medium' | 'large';
  /** Disabled state */
  disabled?: boolean;
  /** Loading state */
  loading?: boolean;
  /** Full width */
  fullWidth?: boolean;
  /** Icon (component reference or icon name) */
  icon?: string;
  /** Icon position */
  iconPosition?: 'left' | 'right';
  /** HTML button type — use 'submit' inside forms to trigger form submission */
  buttonType?: 'button' | 'submit' | 'reset';
}

/**
 * ButtonGroup props — a row of buttons that act as a unit
 */
export interface ButtonGroupProps {
  /** Buttons in the group */
  buttons: Array<{
    id: string;
    label: string;
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
    disabled?: boolean;
    icon?: string;
  }>;
  /** Orientation of the group */
  orientation?: 'horizontal' | 'vertical';
  /** Size applied to all buttons */
  size?: 'small' | 'medium' | 'large';
  /** Whether buttons are connected (joined borders) */
  attached?: boolean;
}

/**
 * ConfirmDialog props — blocking confirmation modal
 */
export interface ConfirmDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Dialog title */
  title?: string;
  /** Dialog body message */
  message?: string;
  /** Label for the confirm button */
  confirmLabel?: string;
  /** Variant for the confirm button */
  confirmVariant?: 'primary' | 'danger';
  /** Label for the cancel button */
  cancelLabel?: string;
}

/**
 * Toast/Notification props
 */
export interface ToastProps {
  /** Toast message */
  message: string;
  /** Toast variant */
  variant?: 'info' | 'success' | 'warning' | 'error';
  /** Auto-dismiss duration in ms (0 = no auto-dismiss) */
  duration?: number;
  /** Whether the toast is visible */
  open?: boolean;
  /** Optional title */
  title?: string;
  /** Show close button */
  dismissible?: boolean;
}

/**
 * InlineEdit props — text that can be clicked to edit in place
 */
export interface InlineEditProps {
  /** Field name */
  name: string;
  /** Current display value */
  value?: string;
  /** Default value */
  defaultValue?: string;
  /** Placeholder when empty */
  placeholder?: string;
  /** Input type */
  inputType?: 'text' | 'number';
  /** Disabled */
  disabled?: boolean;
}

/**
 * ActionMenu item definition
 */
export interface ActionMenuItem {
  /** Item ID (sent with event payload) */
  id: string;
  /** Display label */
  label: string;
  /** Optional icon */
  icon?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Render as a separator */
  separator?: boolean;
  /** Danger/destructive styling */
  danger?: boolean;
}

/**
 * ActionMenu (dropdown) props
 */
export interface ActionMenuProps {
  /** Trigger button label */
  label: string;
  /** Menu items */
  items: ActionMenuItem[];
  /** Button variant for the trigger */
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  /** Button size */
  size?: 'small' | 'medium' | 'large';
  /** Disabled trigger */
  disabled?: boolean;
}

/**
 * Form props
 */
export interface FormProps {
  /** Form submission URL or callback */
  onSubmit?: ActionDefinition;
  /** Form method */
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Validate on blur */
  validateOnBlur?: boolean;
  /** Validate on change */
  validateOnChange?: boolean;
  /** Disable native browser validation UI */
  noValidate?: boolean;
}

/**
 * Image props
 */
export interface ImageProps {
  /** Image source URL */
  src: string;
  /** Alt text */
  alt: string;
  /** Image width */
  width?: Size;
  /** Image height */
  height?: Size;
  /** Object fit */
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  /** Loading strategy */
  loading?: 'lazy' | 'eager';
}

/**
 * Link props
 */
export interface LinkProps {
  /** Link text */
  text: string;
  /** Link URL */
  href: string;
  /** Open in new tab */
  external?: boolean;
  /** Underline */
  underline?: 'none' | 'hover' | 'always';
}

/**
 * Card props
 */
export interface CardProps {
  /** Card title */
  title?: string;
  /** Card subtitle */
  subtitle?: string;
  /** Card footer text */
  footer?: string;
  /** Card image */
  image?: string;
  /** Card elevation/shadow */
  elevation?: 0 | 1 | 2 | 3 | 4;
  /** Clickable card */
  clickable?: boolean;
}

/**
 * Divider props
 */
export interface DividerProps {
  /** Orientation */
  orientation?: 'horizontal' | 'vertical';
  /** Thickness */
  thickness?: Size;
  /** Color */
  color?: Color;
}

/**
 * Spacer props
 */
export interface SpacerProps {
  /** Size of the spacer */
  size?: Size;
}

/**
 * Alert props (info, warning, error, success notification banners)
 */
export interface AlertProps {
  /** Alert message content */
  content: string;
  /** Alert title (optional) */
  title?: string;
  /** Alert variant */
  variant: 'info' | 'warning' | 'error' | 'success';
  /** Whether the alert can be dismissed */
  dismissible?: boolean;
}

/**
 * Callout props (highlighted content block with optional title and icon)
 */
export interface CalloutProps {
  /** Callout content */
  content: string;
  /** Callout title (optional) */
  title?: string;
  /** Callout variant/color */
  variant?: 'info' | 'warning' | 'error' | 'success' | 'note';
  /** Emoji or short icon string */
  icon?: string;
}

/**
 * Embed props (iframe for external content)
 */
export interface EmbedProps {
  /** URL to embed */
  src: string;
  /** Embed title (for accessibility) */
  title?: string;
  /** Width of the embed */
  width?: Size;
  /** Height of the embed */
  height?: Size;
  /** Sandbox attribute for security */
  sandbox?: string;
  /** Allow attribute for permissions */
  allow?: string;
}

// ============================================================================
// Layout Component Props
// ============================================================================

/**
 * Tab item definition
 */
export interface TabItem {
  /** Tab identifier */
  id: string;
  /** Tab label */
  label: string;
  /** Tab icon */
  icon?: string;
  /** Tab content (child components) */
  children: ComponentNode[];
  /** Disabled state */
  disabled?: boolean;
}

/**
 * Tabs component props
 */
export interface TabsProps {
  /** Tab items */
  tabs: TabItem[];
  /** Currently active tab id */
  activeTab?: string;
  /** Tab variant */
  variant?: 'default' | 'pills' | 'underline' | 'enclosed';
  /** Tab position */
  position?: 'top' | 'bottom' | 'left' | 'right';
}

/**
 * Accordion panel definition
 */
export interface AccordionPanel {
  /** Panel identifier */
  id: string;
  /** Panel header label */
  label: string;
  /** Panel content (child components) */
  children: ComponentNode[];
  /** Initially expanded */
  defaultExpanded?: boolean;
  /** Disabled state */
  disabled?: boolean;
}

/**
 * Accordion component props
 */
export interface AccordionProps {
  /** Accordion panels */
  panels: AccordionPanel[];
  /** Allow multiple panels open simultaneously */
  multiple?: boolean;
  /** Variant style */
  variant?: 'default' | 'bordered' | 'separated';
}

// ============================================================================
// Rich Content Props
// ============================================================================

/**
 * Markdown content props
 */
export interface MarkdownProps {
  /** Markdown content string */
  content: string;
  /** Allow HTML within markdown */
  allowHtml?: boolean;
  /** Link target for external links */
  linkTarget?: '_blank' | '_self';
}

/**
 * Code block props
 */
export interface CodeProps {
  /** Code content */
  content: string;
  /** Programming language for syntax highlighting */
  language?: string;
  /** Show line numbers */
  lineNumbers?: boolean;
  /** Highlight specific lines (1-indexed) */
  highlightLines?: number[];
  /** Show copy button */
  copyable?: boolean;
  /** Maximum visible height before scroll */
  maxHeight?: Size;
}

/**
 * Progress bar props
 */
export interface ProgressProps {
  /** Current progress value */
  value: number;
  /** Minimum value */
  min?: number;
  /** Maximum value */
  max?: number;
  /** Progress variant */
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  /** Show value label */
  showLabel?: boolean;
  /** Custom label format (e.g., "{{value}}%") */
  labelFormat?: string;
  /** Bar thickness */
  size?: 'small' | 'medium' | 'large';
  /** Striped animation */
  animated?: boolean;
  /** Indeterminate mode (value ignored) */
  indeterminate?: boolean;
}

/**
 * Status badge props
 */
export interface BadgeProps {
  /** Badge label */
  label: string;
  /** Badge variant/color */
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
  /** Badge size */
  size?: 'small' | 'medium' | 'large';
  /** Dot indicator only (no text) */
  dot?: boolean;
  /** Outline style */
  outline?: boolean;
  /** Badge shape */
  shape?: 'rounded' | 'square' | 'pill';
}

/**
 * Tag props (clickable/removable label chips)
 */
export interface TagProps {
  /** Tag label */
  label: string;
  /** Tag color variant */
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
  /** Show remove button */
  removable?: boolean;
  /** Clickable tag */
  clickable?: boolean;
  /** Tag size */
  size?: 'small' | 'medium' | 'large';
  /** Tag icon (emoji or short string) */
  icon?: string;
}

/**
 * Stat (big number) props
 */
export interface StatProps {
  /** The statistic value (displayed large) */
  value: string | number;
  /** Label shown below/above the value */
  label: string;
  /** Optional prefix (e.g., "$", "#") */
  prefix?: string;
  /** Optional suffix (e.g., "%", "ms") */
  suffix?: string;
  /** Trend indicator */
  trend?: 'up' | 'down' | 'neutral';
  /** Trend value (e.g., "+12.5%") */
  trendValue?: string;
  /** Caption or sub-label */
  caption?: string;
  /** Color variant */
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error';
}

// ============================================================================
// Data Display Props
// ============================================================================

/**
 * Key-value pair definition
 */
export interface KeyValuePair {
  /** Key label */
  key: string;
  /** Display value */
  value: string | number | boolean | null;
  /** Optional value formatter (reference name) */
  format?: string;
  /** Copy-to-clipboard button */
  copyable?: boolean;
}

/**
 * Key-value display props
 */
export interface KeyValueProps {
  /** Key-value pairs to display */
  pairs: KeyValuePair[];
  /** Layout direction */
  layout?: 'horizontal' | 'vertical';
  /** Column count for horizontal layout */
  columns?: number;
  /** Show separator between pairs */
  divider?: boolean;
  /** Key label style */
  keyStyle?: 'default' | 'bold' | 'muted';
}

/**
 * Tree node definition
 */
export interface TreeNode {
  /** Node identifier */
  id: string;
  /** Node label */
  label: string;
  /** Node icon */
  icon?: string;
  /** Child nodes */
  children?: TreeNode[];
  /** Initially expanded */
  defaultExpanded?: boolean;
  /** Selectable */
  selectable?: boolean;
  /** Arbitrary node data */
  data?: Record<string, any>;
}

/**
 * Tree component props
 */
export interface TreeProps {
  /** Tree data */
  nodes: TreeNode[];
  /** Currently selected node ids */
  selectedIds?: string[];
  /** Allow multi-select */
  multiSelect?: boolean;
  /** Show connecting lines */
  showLines?: boolean;
  /** Default expand depth (-1 for all) */
  defaultExpandDepth?: number;
}

// ============================================================================
// Form Field Props (Extensions)
// ============================================================================

/**
 * Slider props
 */
export interface SliderProps {
  /** Field name */
  name: string;
  /** Field label */
  label?: string;
  /** Current value */
  value?: number;
  /** Default value */
  defaultValue?: number;
  /** Minimum value */
  min?: number;
  /** Maximum value */
  max?: number;
  /** Step size */
  step?: number;
  /** Show tick marks */
  marks?: boolean | Array<{ value: number; label: string }>;
  /** Show current value tooltip */
  showTooltip?: boolean;
  /** Range mode (two handles) */
  range?: boolean;
  /** Range value [min, max] */
  rangeValue?: [number, number];
  /** Disabled state */
  disabled?: boolean;
  /** Orientation */
  orientation?: 'horizontal' | 'vertical';
  /** Help text */
  helperText?: string;
}

/**
 * Toggle (switch) props
 */
export interface ToggleProps {
  /** Field name */
  name: string;
  /** Toggle label */
  label?: string;
  /** Current state */
  checked?: boolean;
  /** Default state */
  defaultChecked?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Label position */
  labelPosition?: 'left' | 'right';
  /** Size */
  size?: 'small' | 'medium' | 'large';
  /** On/off labels */
  onLabel?: string;
  /** Off label */
  offLabel?: string;
  /** Help text */
  helperText?: string;
}

/**
 * File upload props
 */
export interface FileProps {
  /** Field name */
  name: string;
  /** Field label */
  label?: string;
  /** Accepted file types (e.g. ".pdf,.jpg,image/*") */
  accept?: string;
  /** Allow multiple file selection */
  multiple?: boolean;
  /** Maximum file size in bytes */
  maxSize?: number;
  /** Maximum number of files */
  maxFiles?: number;
  /** Show drag-and-drop zone */
  dropZone?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Help text */
  helperText?: string;
  /** Required field */
  required?: boolean;
  /** Error message */
  error?: string;
  /** Callback action ID for upload */
  onUpload?: string;
}

/**
 * Multi-select props (select multiple values from a list)
 */
export interface MultiSelectProps {
  /** Field name */
  name: string;
  /** Field label */
  label?: string;
  /** Currently selected values */
  value?: string[];
  /** Default selected values */
  defaultValue?: string[];
  /** Options to choose from */
  options?: Array<{ value: any; label: string; disabled?: boolean }>;
  /** Required (at least one selection) */
  required?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Error message */
  error?: string;
  /** Help text */
  helperText?: string;
  /** Visible option rows */
  size?: number;
}

// ============================================================================
// Meta-Component Props
// ============================================================================

/**
 * Conditional rendering props
 */
export interface ConditionalProps {
  /** Condition expression (evaluated against canvas state) */
  condition: string | boolean;
  /** Children rendered when condition is true */
  children: ComponentNode[];
  /** Children rendered when condition is false */
  fallback?: ComponentNode[];
}

/**
 * Loading state props
 */
export interface LoadingProps {
  /** Whether loading is active */
  loading: boolean;
  /** Content to show while loading */
  children?: ComponentNode[];
  /** Loading indicator type */
  variant?: 'spinner' | 'skeleton' | 'dots' | 'bar';
  /** Loading message */
  message?: string;
  /** Overlay mode (overlay on top of children) */
  overlay?: boolean;
  /** Minimum display time in ms */
  minDelay?: number;
}

/**
 * Error boundary props
 */
export interface ErrorBoundaryProps {
  /** Content to render (may throw) */
  children: ComponentNode[];
  /** Fallback content shown on error */
  fallback?: ComponentNode[];
  /** Error message (when no fallback provided) */
  errorMessage?: string;
  /** Callback action ID to report errors */
  onError?: string;
  /** Show retry button */
  showRetry?: boolean;
}

// ============================================================================
// Component Node Types
// ============================================================================

/**
 * Base component node with common properties
 */
export interface BaseComponentNode {
  /** Unique component identifier */
  id: ComponentId;
  /** Component type */
  type: ComponentType;
  /** Optional component key for React reconciliation */
  key?: string;
  /** Child components */
  children?: ComponentNode[];
  /** Event handlers */
  events?: ActionEvent[];
  /** Style overrides */
  style?: StyleOverrides;
  /** CSS class names */
  className?: string;
  /** Conditional rendering */
  condition?: string | boolean;
  /** Visibility */
  visible?: boolean;
}

/**
 * Type-safe component node with discriminated union for props.
 *
 * Extensibility: New component types can be added by:
 *   1. Adding the type string to ComponentType
 *   2. Creating a props interface for it
 *   3. Adding a branch to this union
 *
 * The final fallback `BaseComponentNode & { type: T; props?: Record<string, any> }`
 * ensures forward-compatibility: unknown types still satisfy ComponentNode without
 * requiring changes to core consumers.
 */
export type ComponentNode<T extends ComponentType = ComponentType> =
  // Layout
  T extends 'container' | 'grid' | 'stack'
    ? BaseComponentNode & { type: T; props?: LayoutProps }
  : T extends 'row'
    ? BaseComponentNode & { type: T; props?: RowProps }
  : T extends 'column'
    ? BaseComponentNode & { type: T; props?: ColumnProps }
  : T extends 'tabs'
    ? BaseComponentNode & { type: T; props: TabsProps }
  : T extends 'accordion'
    ? BaseComponentNode & { type: T; props: AccordionProps }
  // Text
  : T extends 'text'
    ? BaseComponentNode & { type: T; props: TextProps }
  : T extends 'heading'
    ? BaseComponentNode & { type: T; props: HeadingProps }
  : T extends 'markdown'
    ? BaseComponentNode & { type: T; props: MarkdownProps }
  : T extends 'code'
    ? BaseComponentNode & { type: T; props: CodeProps }
  // Data Display
  : T extends 'table' | 'list'
    ? BaseComponentNode & { type: T; props: DataDisplayProps }
  : T extends 'key-value'
    ? BaseComponentNode & { type: T; props: KeyValueProps }
  : T extends 'tree'
    ? BaseComponentNode & { type: T; props: TreeProps }
  : T extends 'card'
    ? BaseComponentNode & { type: T; props?: CardProps }
  : T extends 'tag'
    ? BaseComponentNode & { type: T; props: TagProps }
  : T extends 'stat'
    ? BaseComponentNode & { type: T; props: StatProps }
  // Charts
  : T extends 'chart'
    ? BaseComponentNode & { type: T; props: ChartProps }
  // Form Fields
  : T extends 'input' | 'textarea' | 'select' | 'checkbox' | 'radio'
    ? BaseComponentNode & { type: T; props: FormFieldProps }
  : T extends 'multiselect'
    ? BaseComponentNode & { type: T; props: MultiSelectProps }
  : T extends 'slider'
    ? BaseComponentNode & { type: T; props: SliderProps }
  : T extends 'toggle'
    ? BaseComponentNode & { type: T; props: ToggleProps }
  : T extends 'file'
    ? BaseComponentNode & { type: T; props: FileProps }
  : T extends 'button'
    ? BaseComponentNode & { type: T; props: ButtonProps }
  : T extends 'button-group'
    ? BaseComponentNode & { type: T; props: ButtonGroupProps }
  : T extends 'confirm-dialog'
    ? BaseComponentNode & { type: T; props: ConfirmDialogProps }
  : T extends 'toast'
    ? BaseComponentNode & { type: T; props: ToastProps }
  : T extends 'inline-edit'
    ? BaseComponentNode & { type: T; props: InlineEditProps }
  : T extends 'action-menu'
    ? BaseComponentNode & { type: T; props: ActionMenuProps }
  : T extends 'form'
    ? BaseComponentNode & { type: T; props?: FormProps }
  // Rich Content
  : T extends 'progress'
    ? BaseComponentNode & { type: T; props: ProgressProps }
  : T extends 'badge'
    ? BaseComponentNode & { type: T; props: BadgeProps }
  : T extends 'image'
    ? BaseComponentNode & { type: T; props: ImageProps }
  : T extends 'link'
    ? BaseComponentNode & { type: T; props: LinkProps }
  : T extends 'divider'
    ? BaseComponentNode & { type: T; props?: DividerProps }
  : T extends 'spacer'
    ? BaseComponentNode & { type: T; props?: SpacerProps }
  : T extends 'alert'
    ? BaseComponentNode & { type: T; props: AlertProps }
  : T extends 'callout'
    ? BaseComponentNode & { type: T; props: CalloutProps }
  : T extends 'embed'
    ? BaseComponentNode & { type: T; props: EmbedProps }
  // Meta-Components
  : T extends 'conditional'
    ? BaseComponentNode & { type: T; props: ConditionalProps }
  : T extends 'loading'
    ? BaseComponentNode & { type: T; props: LoadingProps }
  : T extends 'error-boundary'
    ? BaseComponentNode & { type: T; props: ErrorBoundaryProps }
  // Extensibility fallback: satisfies ComponentNode without schema changes
  : BaseComponentNode & { type: T; props?: Record<string, any> };

// ============================================================================
// Canvas Descriptor
// ============================================================================

/**
 * Root canvas descriptor that defines the entire UI
 */
export interface CanvasDescriptor {
  /** Canvas identifier */
  id: string;
  /** Canvas title */
  title?: string;
  /** Canvas description */
  description?: string;
  /** Canvas version */
  version?: string;
  /** Created timestamp */
  createdAt?: string;
  /** Updated timestamp */
  updatedAt?: string;
  /** Root component tree */
  root: ComponentNode;
  /** Global theme/style settings */
  theme?: {
    primaryColor?: Color;
    secondaryColor?: Color;
    backgroundColor?: Color;
    textColor?: Color;
    fontFamily?: string;
    borderRadius?: Size;
    spacing?: Size;
  };
  /** Metadata */
  metadata?: Record<string, any>;
  /** Client-side JavaScript to execute when the canvas loads.
   *  The script receives a `canvas` API object for interacting with the UI.
   *  Stored as data in the database, not as source code. */
  script?: string;
}

// ============================================================================
// Helper Types
// ============================================================================

/**
 * Type guard to check if a node is a specific component type
 */
export type NodeOfType<T extends ComponentType> = Extract<ComponentNode, { type: T }>;

/**
 * Props type for a specific component type
 */
export type PropsForType<T extends ComponentType> = NodeOfType<T> extends { props: infer P }
  ? P
  : never;

/**
 * Update payload for component updates
 */
export interface ComponentUpdate {
  componentId: ComponentId;
  updates: Partial<ComponentNode>;
}

/**
 * Canvas update payload
 */
export interface CanvasUpdate {
  canvasId: string;
  updates: Partial<CanvasDescriptor>;
}
