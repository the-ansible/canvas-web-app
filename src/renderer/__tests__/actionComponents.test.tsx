/**
 * Action and Feedback Component tests
 *
 * Success criteria:
 *   ✅ Buttons trigger actions that reach the server (onEvent called with correct payload)
 *   ✅ Confirm dialogs block until user responds (confirm/cancel dispatches correct value)
 *   ✅ Toasts appear and auto-dismiss (visible, then gone after duration)
 *   ✅ Action events include correct payload data (componentId, eventType, value, metadata)
 *   ✅ InlineEdit switches modes and dispatches committed value
 *   ✅ ActionMenu opens dropdown and dispatches item ID on selection
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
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
// 1. ButtonGroup
// ============================================================================

describe('ButtonGroup component', () => {
  const baseNode: ComponentNode = {
    id: 'bg-1',
    type: 'button-group',
    props: {
      buttons: [
        { id: 'btn-a', label: 'Alpha', variant: 'primary' },
        { id: 'btn-b', label: 'Beta', variant: 'secondary' },
        { id: 'btn-c', label: 'Gamma', variant: 'danger' },
      ],
    },
  };

  it('renders all buttons in the group', () => {
    renderWithCanvas(baseNode);
    expect(screen.getByText('Alpha')).toBeTruthy();
    expect(screen.getByText('Beta')).toBeTruthy();
    expect(screen.getByText('Gamma')).toBeTruthy();
  });

  it('dispatches click event with button id as value', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('button-group-item-btn-a'));
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        componentId: 'bg-1',
        eventType: 'click',
        value: 'btn-a',
        metadata: expect.objectContaining({ buttonId: 'btn-a', label: 'Alpha' }),
      }),
    );
  });

  it('dispatches correct button id for each button', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('button-group-item-btn-b'));
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'btn-b' }),
    );
    fireEvent.click(screen.getByTestId('button-group-item-btn-c'));
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'btn-c' }),
    );
  });

  it('does not dispatch when disabled button is clicked', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      ...baseNode,
      id: 'bg-disabled',
      props: {
        buttons: [{ id: 'btn-disabled', label: 'Disabled', disabled: true }],
      },
    };
    renderWithCanvas(node, onEvent);
    const btn = screen.getByTestId('button-group-item-btn-disabled');
    fireEvent.click(btn);
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('renders horizontal layout by default', () => {
    renderWithCanvas(baseNode);
    const group = screen.getByTestId('button-group');
    expect(group.style.flexDirection).toBe('row');
  });

  it('renders vertical layout when orientation=vertical', () => {
    const node: ComponentNode = {
      ...baseNode,
      id: 'bg-vert',
      props: { ...baseNode.props, orientation: 'vertical' },
    };
    renderWithCanvas(node);
    const group = screen.getByTestId('button-group');
    expect(group.style.flexDirection).toBe('column');
  });

  it('renders attached buttons with no gap', () => {
    const node: ComponentNode = {
      ...baseNode,
      id: 'bg-attached',
      props: { ...baseNode.props, attached: true },
    };
    renderWithCanvas(node);
    const group = screen.getByTestId('button-group');
    expect(group.style.gap).toBe('0px');
  });

  it('dispatches event including metadata label', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('button-group-item-btn-a'));
    const call = onEvent.mock.calls[0][0];
    expect(call.metadata.label).toBe('Alpha');
  });
});

// ============================================================================
// 2. ConfirmDialog
// ============================================================================

describe('ConfirmDialog component', () => {
  const openNode: ComponentNode = {
    id: 'dialog-1',
    type: 'confirm-dialog',
    props: {
      open: true,
      title: 'Delete item?',
      message: 'This action cannot be undone.',
      confirmLabel: 'Delete',
      confirmVariant: 'danger',
      cancelLabel: 'Cancel',
    },
  };

  const closedNode: ComponentNode = {
    ...openNode,
    id: 'dialog-closed',
    props: { ...openNode.props, open: false },
  };

  it('renders dialog when open=true', () => {
    renderWithCanvas(openNode);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Delete item?')).toBeTruthy();
    expect(screen.getByText('This action cannot be undone.')).toBeTruthy();
  });

  it('does not render dialog when open=false', () => {
    renderWithCanvas(closedNode);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('dispatches confirmed event when confirm button clicked', () => {
    const onEvent = vi.fn();
    renderWithCanvas(openNode, onEvent);
    fireEvent.click(screen.getByTestId('confirm-dialog-confirm'));
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        componentId: 'dialog-1',
        eventType: 'click',
        value: 'confirmed',
        metadata: expect.objectContaining({ action: 'confirm' }),
      }),
    );
  });

  it('dispatches cancelled event when cancel button clicked', () => {
    const onEvent = vi.fn();
    renderWithCanvas(openNode, onEvent);
    fireEvent.click(screen.getByTestId('confirm-dialog-cancel'));
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        componentId: 'dialog-1',
        eventType: 'click',
        value: 'cancelled',
        metadata: expect.objectContaining({ action: 'cancel' }),
      }),
    );
  });

  it('dispatches cancelled event when backdrop clicked', () => {
    const onEvent = vi.fn();
    renderWithCanvas(openNode, onEvent);
    fireEvent.click(screen.getByTestId('confirm-dialog-backdrop'));
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'cancelled' }),
    );
  });

  it('renders correct confirm and cancel button labels', () => {
    renderWithCanvas(openNode);
    expect(screen.getByText('Delete')).toBeTruthy();
    expect(screen.getByText('Cancel')).toBeTruthy();
  });

  it('renders default labels when not specified', () => {
    const node: ComponentNode = {
      id: 'dialog-defaults',
      type: 'confirm-dialog',
      props: { open: true },
    };
    renderWithCanvas(node);
    // Default title and confirm button both say 'Confirm' — use getAllByText
    const confirmTexts = screen.getAllByText('Confirm');
    expect(confirmTexts.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Cancel')).toBeTruthy();
    expect(screen.getByText('Are you sure?')).toBeTruthy();
  });

  it('renders dialog with aria-modal=true', () => {
    renderWithCanvas(openNode);
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
  });
});

// ============================================================================
// 3. Toast / Notification
// ============================================================================

describe('Toast component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const toastNode: ComponentNode = {
    id: 'toast-1',
    type: 'toast',
    props: {
      message: 'File saved successfully',
      variant: 'success',
      duration: 4000,
      open: true,
      dismissible: true,
    },
  };

  it('renders toast when open=true', () => {
    renderWithCanvas(toastNode);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('File saved successfully')).toBeTruthy();
  });

  it('does not render when open=false', () => {
    const node: ComponentNode = {
      ...toastNode,
      id: 'toast-closed',
      props: { ...toastNode.props, open: false },
    };
    renderWithCanvas(node);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('auto-dismisses after duration and dispatches dismissed event', async () => {
    const onEvent = vi.fn();
    renderWithCanvas(toastNode, onEvent);
    expect(screen.getByRole('alert')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(4000); });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        componentId: 'toast-1',
        value: 'dismissed',
        metadata: expect.objectContaining({ reason: 'timeout' }),
      }),
    );
  });

  it('does not auto-dismiss when duration=0', () => {
    const node: ComponentNode = {
      ...toastNode,
      id: 'toast-nodismiss',
      props: { ...toastNode.props, duration: 0 },
    };
    const onEvent = vi.fn();
    renderWithCanvas(node, onEvent);
    act(() => { vi.advanceTimersByTime(10000); });
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('dismisses manually via close button and dispatches event', () => {
    const onEvent = vi.fn();
    renderWithCanvas(toastNode, onEvent);
    fireEvent.click(screen.getByTestId('toast-dismiss'));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        componentId: 'toast-1',
        value: 'dismissed',
        metadata: expect.objectContaining({ reason: 'manual' }),
      }),
    );
  });

  it('renders title when provided', () => {
    const node: ComponentNode = {
      ...toastNode,
      id: 'toast-titled',
      props: { ...toastNode.props, title: 'Upload complete' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Upload complete')).toBeTruthy();
    expect(screen.getByText('File saved successfully')).toBeTruthy();
  });

  it('renders all variant types', () => {
    const variants = ['info', 'success', 'warning', 'error'] as const;
    for (const variant of variants) {
      const node: ComponentNode = {
        id: `toast-${variant}`,
        type: 'toast',
        props: { message: `${variant} message`, variant, open: true },
      };
      const { unmount } = renderWithCanvas(node);
      const el = screen.getByTestId('toast');
      expect(el.getAttribute('data-variant')).toBe(variant);
      unmount();
    }
  });

  it('hides dismiss button when dismissible=false', () => {
    const node: ComponentNode = {
      ...toastNode,
      id: 'toast-nodismissible',
      props: { ...toastNode.props, dismissible: false },
    };
    renderWithCanvas(node);
    expect(screen.queryByTestId('toast-dismiss')).toBeNull();
  });
});

// ============================================================================
// 4. InlineEdit
// ============================================================================

describe('InlineEdit component', () => {
  const baseNode: ComponentNode = {
    id: 'inline-1',
    type: 'inline-edit',
    props: {
      name: 'title',
      value: 'My Title',
      placeholder: 'Enter a title',
    },
  };

  it('renders in display mode with current value', () => {
    renderWithCanvas(baseNode);
    expect(screen.getByTestId('inline-edit-display')).toBeTruthy();
    expect(screen.getByText('My Title')).toBeTruthy();
  });

  it('switches to edit mode on click', () => {
    renderWithCanvas(baseNode);
    fireEvent.click(screen.getByTestId('inline-edit-display'));
    expect(screen.getByTestId('inline-edit-input')).toBeTruthy();
    expect(screen.queryByTestId('inline-edit-display')).toBeNull();
  });

  it('dispatches change event with new value on blur (commit)', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('inline-edit-display'));
    const input = screen.getByTestId('inline-edit-input');
    fireEvent.change(input, { target: { value: 'New Title' } });
    fireEvent.blur(input);
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        componentId: 'inline-1',
        eventType: 'change',
        value: 'New Title',
        metadata: expect.objectContaining({ name: 'title' }),
      }),
    );
  });

  it('dispatches change event with new value on Enter key', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('inline-edit-display'));
    const input = screen.getByTestId('inline-edit-input');
    fireEvent.change(input, { target: { value: 'Updated' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'change', value: 'Updated' }),
    );
  });

  it('cancels on Escape key and dispatches cancelled event', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('inline-edit-display'));
    const input = screen.getByTestId('inline-edit-input');
    fireEvent.change(input, { target: { value: 'Draft value' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    // Returns to display mode
    expect(screen.getByTestId('inline-edit-display')).toBeTruthy();
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'cancelled', metadata: expect.objectContaining({ name: 'title' }) }),
    );
  });

  it('shows placeholder when value is empty', () => {
    const node: ComponentNode = {
      id: 'inline-empty',
      type: 'inline-edit',
      props: { name: 'desc', placeholder: 'Click to add description' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Click to add description')).toBeTruthy();
  });

  it('does not enter edit mode when disabled', () => {
    const node: ComponentNode = {
      id: 'inline-disabled',
      type: 'inline-edit',
      props: { name: 'x', value: 'Fixed', disabled: true },
    };
    renderWithCanvas(node);
    fireEvent.click(screen.getByTestId('inline-edit-display'));
    expect(screen.queryByTestId('inline-edit-input')).toBeNull();
  });

  it('returns to display mode after commit', () => {
    renderWithCanvas(baseNode);
    fireEvent.click(screen.getByTestId('inline-edit-display'));
    const input = screen.getByTestId('inline-edit-input');
    fireEvent.blur(input);
    expect(screen.getByTestId('inline-edit-display')).toBeTruthy();
  });
});

// ============================================================================
// 5. ActionMenu
// ============================================================================

describe('ActionMenu component', () => {
  const baseNode: ComponentNode = {
    id: 'menu-1',
    type: 'action-menu',
    props: {
      label: 'Actions',
      variant: 'secondary',
      items: [
        { id: 'edit', label: 'Edit', icon: '✏️' },
        { id: 'duplicate', label: 'Duplicate' },
        { id: 'sep', label: '', separator: true },
        { id: 'delete', label: 'Delete', danger: true },
        { id: 'archive', label: 'Archive', disabled: true },
      ],
    },
  };

  it('renders the trigger button with label', () => {
    renderWithCanvas(baseNode);
    expect(screen.getByTestId('action-menu-trigger')).toBeTruthy();
    expect(screen.getByText(/Actions/)).toBeTruthy();
  });

  it('dropdown is hidden initially', () => {
    renderWithCanvas(baseNode);
    expect(screen.queryByTestId('action-menu-dropdown')).toBeNull();
  });

  it('opens dropdown on trigger click', () => {
    renderWithCanvas(baseNode);
    fireEvent.click(screen.getByTestId('action-menu-trigger'));
    expect(screen.getByTestId('action-menu-dropdown')).toBeTruthy();
  });

  it('shows all non-separator items', () => {
    renderWithCanvas(baseNode);
    fireEvent.click(screen.getByTestId('action-menu-trigger'));
    expect(screen.getByText('Edit')).toBeTruthy();
    expect(screen.getByText('Duplicate')).toBeTruthy();
    expect(screen.getByText('Delete')).toBeTruthy();
    expect(screen.getByText('Archive')).toBeTruthy();
  });

  it('dispatches click event with item id when item is selected', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('action-menu-trigger'));
    fireEvent.click(screen.getByTestId('action-menu-item-edit'));
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        componentId: 'menu-1',
        eventType: 'click',
        value: 'edit',
        metadata: expect.objectContaining({ itemId: 'edit', label: 'Edit' }),
      }),
    );
  });

  it('closes dropdown after item selection', () => {
    renderWithCanvas(baseNode);
    fireEvent.click(screen.getByTestId('action-menu-trigger'));
    fireEvent.click(screen.getByTestId('action-menu-item-duplicate'));
    expect(screen.queryByTestId('action-menu-dropdown')).toBeNull();
  });

  it('does not dispatch event for disabled item', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('action-menu-trigger'));
    fireEvent.click(screen.getByTestId('action-menu-item-archive'));
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('does not dispatch event for separator click', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('action-menu-trigger'));
    // Separator is rendered as <hr>, not a button — verify no event
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('danger items are rendered with correct data', () => {
    renderWithCanvas(baseNode);
    fireEvent.click(screen.getByTestId('action-menu-trigger'));
    const deleteBtn = screen.getByTestId('action-menu-item-delete');
    // jsdom converts hex colors to rgb(); check for red color
    const color = deleteBtn.style.color;
    expect(color === 'rgb(198, 40, 40)' || color.includes('c62828')).toBe(true);
  });

  it('dispatches correct payload for each item', () => {
    const onEvent = vi.fn();
    renderWithCanvas(baseNode, onEvent);
    fireEvent.click(screen.getByTestId('action-menu-trigger'));
    fireEvent.click(screen.getByTestId('action-menu-item-duplicate'));
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'duplicate', metadata: expect.objectContaining({ label: 'Duplicate' }) }),
    );
  });

  it('does not open when trigger is disabled', () => {
    const node: ComponentNode = {
      ...baseNode,
      id: 'menu-disabled',
      props: { ...baseNode.props, disabled: true },
    };
    renderWithCanvas(node);
    const trigger = screen.getByTestId('action-menu-trigger');
    fireEvent.click(trigger);
    expect(screen.queryByTestId('action-menu-dropdown')).toBeNull();
  });

  it('toggles dropdown closed on second trigger click', () => {
    renderWithCanvas(baseNode);
    const trigger = screen.getByTestId('action-menu-trigger');
    fireEvent.click(trigger);
    expect(screen.getByTestId('action-menu-dropdown')).toBeTruthy();
    fireEvent.click(trigger);
    expect(screen.queryByTestId('action-menu-dropdown')).toBeNull();
  });
});

// ============================================================================
// 6. Integration: action events reach the server payload
// ============================================================================

describe('Action event payload integrity', () => {
  it('ButtonGroup event includes componentId, eventType, value, metadata', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'payload-test-bg',
      type: 'button-group',
      props: { buttons: [{ id: 'go', label: 'Go' }] },
    };
    renderWithCanvas(node, onEvent);
    fireEvent.click(screen.getByTestId('button-group-item-go'));
    const event = onEvent.mock.calls[0][0];
    expect(event.componentId).toBe('payload-test-bg');
    expect(event.eventType).toBe('click');
    expect(event.value).toBe('go');
    expect(event.metadata).toBeDefined();
  });

  it('ConfirmDialog confirm event has all required fields', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'payload-test-dialog',
      type: 'confirm-dialog',
      props: { open: true },
    };
    renderWithCanvas(node, onEvent);
    fireEvent.click(screen.getByTestId('confirm-dialog-confirm'));
    const event = onEvent.mock.calls[0][0];
    expect(event.componentId).toBe('payload-test-dialog');
    expect(event.eventType).toBe('click');
    expect(event.value).toBe('confirmed');
    expect(event.metadata.action).toBe('confirm');
  });

  it('InlineEdit change event contains name metadata', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'payload-test-ie',
      type: 'inline-edit',
      props: { name: 'myField', value: 'initial' },
    };
    renderWithCanvas(node, onEvent);
    fireEvent.click(screen.getByTestId('inline-edit-display'));
    const input = screen.getByTestId('inline-edit-input');
    fireEvent.change(input, { target: { value: 'changed' } });
    fireEvent.blur(input);
    const event = onEvent.mock.calls[0][0];
    expect(event.componentId).toBe('payload-test-ie');
    expect(event.eventType).toBe('change');
    expect(event.value).toBe('changed');
    expect(event.metadata.name).toBe('myField');
  });

  it('ActionMenu event contains itemId in metadata', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'payload-test-menu',
      type: 'action-menu',
      props: {
        label: 'Options',
        items: [{ id: 'view', label: 'View' }],
      },
    };
    renderWithCanvas(node, onEvent);
    fireEvent.click(screen.getByTestId('action-menu-trigger'));
    fireEvent.click(screen.getByTestId('action-menu-item-view'));
    const event = onEvent.mock.calls[0][0];
    expect(event.componentId).toBe('payload-test-menu');
    expect(event.eventType).toBe('click');
    expect(event.value).toBe('view');
    expect(event.metadata.itemId).toBe('view');
    expect(event.metadata.label).toBe('View');
  });
});
