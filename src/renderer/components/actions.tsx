/**
 * Action and Feedback Components
 *
 * Components that trigger user actions and send events back to the server:
 *   - ButtonGroupComponent   — Row of buttons, each with its own action ID
 *   - ConfirmDialogComponent — Modal that blocks until user confirms/cancels
 *   - ToastComponent         — Auto-dismissing notification
 *   - InlineEditComponent    — Click-to-edit text field
 *   - ActionMenuComponent    — Dropdown button with a list of actions
 *
 * All action events are dispatched via the CanvasContext `dispatch` function,
 * which forwards them to the external `onEvent` callback (WebSocket bridge).
 * The event payload includes the component ID and any relevant data.
 */
import { type CSSProperties, useState, useEffect, useRef, useCallback } from 'react';
import type {
  ButtonGroupProps,
  ConfirmDialogProps,
  ToastProps,
  InlineEditProps,
  ActionMenuProps,
} from '../../types';
import type { DispatchedEvent } from '../CanvasContext';
import { colors, fontSize, fontWeight as fw, spacing, radius, shadow, transition, buttonVariants, buttonSizes, toastVariants } from '../../theme';

// ============================================================================
// ButtonGroup
// ============================================================================

interface ButtonGroupComponentProps {
  id: string;
  props: ButtonGroupProps;
  style?: CSSProperties;
  dispatch: (event: DispatchedEvent) => void;
}

/**
 * A group of buttons that each dispatch a click event with their button ID
 * as the value payload.
 */
export function ButtonGroupComponent({ id, props, style, dispatch }: ButtonGroupComponentProps) {
  const {
    buttons,
    orientation = 'horizontal',
    size = 'medium',
    attached = false,
  } = props;

  const isHorizontal = orientation === 'horizontal';

  return (
    <div
      data-testid="button-group"
      style={{
        display: 'inline-flex',
        flexDirection: isHorizontal ? 'row' : 'column',
        gap: attached ? 0 : spacing[2],
        ...style,
      }}
    >
      {buttons.map((btn, idx) => {
        const variant = btn.variant ?? 'secondary';
        const isFirst = idx === 0;
        const isLast = idx === buttons.length - 1;

        let borderRadius: string = radius.sm;
        if (attached && buttons.length > 1) {
          if (isHorizontal) {
            if (isFirst) borderRadius = `${radius.sm} 0 0 ${radius.sm}`;
            else if (isLast) borderRadius = `0 ${radius.sm} ${radius.sm} 0`;
            else borderRadius = '0';
          } else {
            if (isFirst) borderRadius = `${radius.sm} ${radius.sm} 0 0`;
            else if (isLast) borderRadius = `0 0 ${radius.sm} ${radius.sm}`;
            else borderRadius = '0';
          }
        }

        return (
          <button
            key={btn.id}
            data-testid={`button-group-item-${btn.id}`}
            disabled={btn.disabled}
            onClick={() => {
              if (btn.disabled) return;
              dispatch({
                componentId: id,
                eventType: 'click',
                value: btn.id,
                metadata: { buttonId: btn.id, label: btn.label },
              });
            }}
            style={{
              cursor: btn.disabled ? 'not-allowed' : 'pointer',
              opacity: btn.disabled ? 0.6 : 1,
              fontWeight: fw.medium,
              transition: `opacity ${transition.fast}`,
              borderRadius,
              ...(attached && !isFirst && isHorizontal
                ? { borderLeft: 'none', marginLeft: '-1px' }
                : {}),
              ...(attached && !isFirst && !isHorizontal
                ? { borderTop: 'none', marginTop: '-1px' }
                : {}),
              ...buttonVariants[variant],
              ...buttonSizes[size],
            }}
          >
            {btn.icon ? `${btn.icon} ` : ''}
            {btn.label}
          </button>
        );
      })}
    </div>
  );
}

// ============================================================================
// ConfirmDialog
// ============================================================================

interface ConfirmDialogComponentProps {
  id: string;
  props: ConfirmDialogProps;
  style?: CSSProperties;
  dispatch: (event: DispatchedEvent) => void;
}

/**
 * A modal confirmation dialog. When open=true it overlays the page and blocks
 * interaction until the user confirms or cancels. Dispatches a click event
 * with value 'confirmed' or 'cancelled'.
 */
export function ConfirmDialogComponent({ id, props, style, dispatch }: ConfirmDialogComponentProps) {
  const {
    open,
    title = 'Confirm',
    message = 'Are you sure?',
    confirmLabel = 'Confirm',
    confirmVariant = 'primary',
    cancelLabel = 'Cancel',
  } = props;

  const handleConfirm = useCallback(() => {
    dispatch({ componentId: id, eventType: 'click', value: 'confirmed', metadata: { action: 'confirm' } });
  }, [id, dispatch]);

  const handleCancel = useCallback(() => {
    dispatch({ componentId: id, eventType: 'click', value: 'cancelled', metadata: { action: 'cancel' } });
  }, [id, dispatch]);

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        data-testid="confirm-dialog-backdrop"
        onClick={handleCancel}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: colors.bg.overlay,
          zIndex: 1000,
        }}
      />
      {/* Dialog box */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        data-testid="confirm-dialog"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          backgroundColor: colors.bg.primary,
          borderRadius: radius.lg,
          boxShadow: shadow.overlay,
          padding: spacing[6],
          minWidth: '320px',
          maxWidth: '480px',
          zIndex: 1001,
          ...style,
        }}
      >
        <h3
          id={`${id}-title`}
          style={{ margin: `0 0 ${spacing[3]}`, fontSize: fontSize.lg, fontWeight: fw.semibold, color: colors.text.primary }}
        >
          {title}
        </h3>
        <p style={{ margin: `0 0 ${spacing[6]}`, fontSize: fontSize.base, color: colors.text.secondary, lineHeight: '1.5' }}>
          {message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: spacing[3] }}>
          <button
            data-testid="confirm-dialog-cancel"
            onClick={handleCancel}
            style={{
              cursor: 'pointer',
              borderRadius: radius.sm,
              fontWeight: fw.medium,
              ...buttonVariants.secondary,
              ...buttonSizes.medium,
            }}
          >
            {cancelLabel}
          </button>
          <button
            data-testid="confirm-dialog-confirm"
            onClick={handleConfirm}
            style={{
              cursor: 'pointer',
              borderRadius: radius.sm,
              fontWeight: fw.medium,
              ...buttonVariants[confirmVariant],
              ...buttonSizes.medium,
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </>
  );
}

// ============================================================================
// Toast / Notification
// ============================================================================

interface ToastComponentProps {
  id: string;
  props: ToastProps;
  style?: CSSProperties;
  dispatch: (event: DispatchedEvent) => void;
}

/**
 * A self-dismissing toast notification. Auto-dismisses after `duration` ms
 * (default 4000ms). Dispatches a click event with value 'dismissed' when
 * either auto-dismissed or manually closed.
 */
export function ToastComponent({ id, props, style, dispatch }: ToastComponentProps) {
  const {
    message,
    variant = 'info',
    duration = 4000,
    open = true,
    title,
    dismissible = true,
  } = props;

  const [visible, setVisible] = useState(open);

  // Sync with external open prop changes.
  useEffect(() => {
    setVisible(open);
  }, [open]);

  // Auto-dismiss.
  useEffect(() => {
    if (!visible || duration === 0) return;
    const timer = setTimeout(() => {
      setVisible(false);
      dispatch({ componentId: id, eventType: 'custom', value: 'dismissed', metadata: { reason: 'timeout' } });
    }, duration);
    return () => clearTimeout(timer);
  }, [visible, duration, id, dispatch]);

  const handleDismiss = useCallback(() => {
    setVisible(false);
    dispatch({ componentId: id, eventType: 'click', value: 'dismissed', metadata: { reason: 'manual' } });
  }, [id, dispatch]);

  if (!visible) return null;

  const variantStyle = toastVariants[variant] ?? toastVariants.info;

  return (
    <div
      role="alert"
      aria-live="polite"
      data-testid="toast"
      data-variant={variant}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: spacing[3],
        padding: `${spacing[3]} ${spacing[4]}`,
        borderRadius: radius.md,
        border: `1px solid ${variantStyle.borderColor}`,
        backgroundColor: variantStyle.background,
        boxShadow: shadow.md,
        maxWidth: '400px',
        ...style,
      }}
    >
      <span style={{ fontSize: fontSize.md, flexShrink: 0, lineHeight: '1.4' }} aria-hidden="true">
        {variantStyle.icon}
      </span>
      <div style={{ flex: 1 }}>
        {title && (
          <div style={{ fontWeight: fw.semibold, fontSize: fontSize.base, marginBottom: spacing[1] }}>{title}</div>
        )}
        <div style={{ fontSize: fontSize.base, lineHeight: '1.4' }}>{message}</div>
      </div>
      {dismissible && (
        <button
          data-testid="toast-dismiss"
          onClick={handleDismiss}
          aria-label="Dismiss notification"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: fontSize.md,
            color: colors.text.disabled,
            padding: '0',
            lineHeight: '1',
            flexShrink: 0,
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}

// ============================================================================
// InlineEdit
// ============================================================================

interface InlineEditComponentProps {
  id: string;
  props: InlineEditProps;
  style?: CSSProperties;
  dispatch: (event: DispatchedEvent) => void;
  componentState?: Record<string, unknown>;
}

/**
 * A text value displayed inline that turns into an input field when clicked.
 * Dispatches a change event on commit (blur or Enter) and a 'cancelled' click
 * on Escape. The committed value is sent as the event value.
 */
export function InlineEditComponent({
  id,
  props,
  style,
  dispatch,
  componentState,
}: InlineEditComponentProps) {
  const {
    name,
    placeholder = 'Click to edit',
    inputType = 'text',
    disabled = false,
  } = props;

  const currentValue =
    (componentState?.value as string | undefined) ??
    props.value ??
    props.defaultValue ??
    '';

  const [editing, setEditing] = useState(false);
  const [draftValue, setDraftValue] = useState(currentValue);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when entering edit mode.
  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  // Keep draft in sync when external value changes.
  useEffect(() => {
    if (!editing) {
      setDraftValue(currentValue);
    }
  }, [currentValue, editing]);

  const commit = useCallback(() => {
    setEditing(false);
    dispatch({ componentId: id, eventType: 'change', value: draftValue, metadata: { name } });
  }, [id, dispatch, draftValue, name]);

  const cancel = useCallback(() => {
    setEditing(false);
    setDraftValue(currentValue);
    dispatch({ componentId: id, eventType: 'click', value: 'cancelled', metadata: { name } });
  }, [id, dispatch, currentValue, name]);

  if (editing) {
    return (
      <input
        ref={inputRef}
        data-testid="inline-edit-input"
        name={name}
        type={inputType}
        value={draftValue}
        onChange={(e) => setDraftValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); commit(); }
          if (e.key === 'Escape') { e.preventDefault(); cancel(); }
        }}
        style={{
          padding: `${spacing[1]} ${spacing[2]}`,
          border: `2px solid ${colors.border.focus}`,
          borderRadius: radius.sm,
          fontSize: fontSize.base,
          outline: 'none',
          ...style,
        }}
      />
    );
  }

  return (
    <span
      data-testid="inline-edit-display"
      role="button"
      tabIndex={disabled ? -1 : 0}
      onClick={() => { if (!disabled) { setEditing(true); setDraftValue(currentValue); } }}
      onKeyDown={(e) => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) { setEditing(true); setDraftValue(currentValue); } }}
      aria-label={`Edit ${name}`}
      style={{
        cursor: disabled ? 'default' : 'text',
        padding: `${spacing[1]} ${spacing[2]}`,
        borderRadius: radius.sm,
        fontSize: fontSize.base,
        lineHeight: 1.5,
        border: '1px dashed transparent',
        display: 'inline-block',
        minWidth: '80px',
        color: currentValue ? colors.text.primary : colors.text.disabled,
        transition: `border-color ${transition.fast}, background-color ${transition.fast}`,
        ...style,
      }}
    >
      {currentValue || placeholder}
    </span>
  );
}

// ============================================================================
// ActionMenu
// ============================================================================

interface ActionMenuComponentProps {
  id: string;
  props: ActionMenuProps;
  style?: CSSProperties;
  dispatch: (event: DispatchedEvent) => void;
}

/**
 * A dropdown button that reveals a list of action items. Clicking an item
 * dispatches a click event with the item ID as the value payload.
 * The menu closes when the user clicks outside or selects an item.
 */
export function ActionMenuComponent({ id, props, style, dispatch }: ActionMenuComponentProps) {
  const {
    label,
    items,
    variant = 'secondary',
    size = 'medium',
    disabled = false,
  } = props;

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Close on Escape key.
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  const handleItemClick = useCallback(
    (item: ActionMenuProps['items'][number]) => {
      if (item.disabled || item.separator) return;
      setOpen(false);
      dispatch({
        componentId: id,
        eventType: 'click',
        value: item.id,
        metadata: { itemId: item.id, label: item.label },
      });
    },
    [id, dispatch],
  );

  return (
    <div
      ref={containerRef}
      data-testid="action-menu"
      style={{ position: 'relative', display: 'inline-block', ...style }}
    >
      <button
        data-testid="action-menu-trigger"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          fontWeight: fw.medium,
          borderRadius: radius.sm,
          transition: `opacity ${transition.fast}`,
          ...buttonVariants[variant],
          ...buttonSizes[size],
        }}
      >
        {label} {open ? '▲' : '▼'}
      </button>

      {open && (
        <div
          role="menu"
          data-testid="action-menu-dropdown"
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            marginTop: spacing[1],
            backgroundColor: colors.bg.primary,
            border: `1px solid ${colors.border.light}`,
            borderRadius: radius.md,
            boxShadow: shadow.lg,
            minWidth: '160px',
            zIndex: 500,
            overflow: 'hidden',
          }}
        >
          {items.map((item) => {
            if (item.separator) {
              return (
                <hr
                  key={item.id}
                  style={{ margin: `${spacing[1]} 0`, border: 'none', borderTop: `1px solid ${colors.bg.tertiary}` }}
                />
              );
            }
            return (
              <button
                key={item.id}
                role="menuitem"
                data-testid={`action-menu-item-${item.id}`}
                disabled={item.disabled}
                onClick={() => handleItemClick(item)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing[2],
                  width: '100%',
                  padding: `${spacing[3]} ${spacing[4]}`,
                  background: 'none',
                  border: 'none',
                  textAlign: 'left',
                  fontSize: fontSize.base,
                  cursor: item.disabled ? 'not-allowed' : 'pointer',
                  color: item.danger ? colors.error : item.disabled ? colors.text.disabled : colors.text.primary,
                  opacity: item.disabled ? 0.6 : 1,
                  fontWeight: item.danger ? fw.medium : 'normal',
                }}
              >
                {item.icon && <span aria-hidden="true">{item.icon}</span>}
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
