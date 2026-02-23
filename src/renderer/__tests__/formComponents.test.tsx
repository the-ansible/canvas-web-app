/**
 * Form component tests
 *
 * Success criteria:
 *   ✅ All form components render and capture user input
 *   ✅ Validation rules (required, min/max, minLength/maxLength, pattern) trigger error messages
 *   ✅ Form state is tracked and queryable via canvas context
 *   ✅ Complete form submission flow works end-to-end
 *   ✅ Disabled and readOnly modes work correctly
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ComponentRenderer } from '../ComponentRenderer';
import { CanvasProvider, useCanvas } from '../CanvasContext';
import type { ComponentNode } from '../../types';

// ============================================================================
// Helpers
// ============================================================================

function renderWithCanvas(node: ComponentNode, onEvent?: (e: any) => void) {
  return render(
    <CanvasProvider onEvent={onEvent}>
      <ComponentRenderer node={node} />
    </CanvasProvider>,
  );
}

/**
 * Helper: render a node and expose the canvas state via onEvent callback.
 * Returns the rendered result and a function to get all captured events.
 */
function renderWithEvents(node: ComponentNode) {
  const events: any[] = [];
  const onEvent = (e: any) => events.push(e);
  const result = renderWithCanvas(node, onEvent);
  return { ...result, getEvents: () => events };
}

// ============================================================================
// 1. TextInput
// ============================================================================

describe('TextInputComponent', () => {
  it('renders with label and placeholder', () => {
    renderWithCanvas({
      id: 'ti-1',
      type: 'input',
      props: { name: 'username', label: 'Username', placeholder: 'Enter name', inputType: 'text' },
    });
    expect(screen.getByText('Username')).toBeTruthy();
    expect(screen.getByPlaceholderText('Enter name')).toBeTruthy();
  });

  it('captures value on change and stores in state', () => {
    const { getEvents } = renderWithEvents({
      id: 'ti-2',
      type: 'input',
      props: { name: 'user', inputType: 'text' },
    });
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: 'Jane' } }); });
    const lastEvent = getEvents().at(-1);
    expect(lastEvent?.value).toBe('Jane');
    expect(lastEvent?.componentId).toBe('ti-2');
  });

  it('validates required field — shows error on empty change', () => {
    renderWithCanvas({
      id: 'ti-3',
      type: 'input',
      props: { name: 'email', label: 'Email', required: true, inputType: 'email', defaultValue: 'x' },
    });
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: '' } }); });
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toMatch(/required/i);
  });

  it('clears error when required field is filled', () => {
    renderWithCanvas({
      id: 'ti-3b',
      type: 'input',
      props: { name: 'email', label: 'Email', required: true, inputType: 'email', defaultValue: 'x' },
    });
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: '' } }); });
    expect(screen.getByRole('alert')).toBeTruthy();
    act(() => { fireEvent.change(input, { target: { value: 'test@example.com' } }); });
    expect(screen.queryByRole('alert')).toBeFalsy();
  });

  it('validates minLength rule', () => {
    renderWithCanvas({
      id: 'ti-4',
      type: 'input',
      props: {
        name: 'pwd',
        label: 'Password',
        inputType: 'password',
        validation: { minLength: 8 },
      },
    });
    const input = screen.getByDisplayValue('');
    act(() => { fireEvent.change(input, { target: { value: 'abc' } }); });
    expect(screen.getByRole('alert').textContent).toMatch(/at least 8/);
    act(() => { fireEvent.change(input, { target: { value: 'abcdefgh' } }); });
    expect(screen.queryByRole('alert')).toBeFalsy();
  });

  it('validates maxLength rule', () => {
    renderWithCanvas({
      id: 'ti-5',
      type: 'input',
      props: { name: 'code', label: 'Code', inputType: 'text', validation: { maxLength: 5 } },
    });
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: 'toolongstring' } }); });
    expect(screen.getByRole('alert').textContent).toMatch(/at most 5/);
  });

  it('validates pattern rule with custom message', () => {
    renderWithCanvas({
      id: 'ti-6',
      type: 'input',
      props: {
        name: 'zip',
        label: 'ZIP',
        inputType: 'text',
        validation: { pattern: '^\\d{5}$', patternMessage: 'Must be 5 digits' },
      },
    });
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: 'abc' } }); });
    expect(screen.getByRole('alert').textContent).toBe('Must be 5 digits');
    act(() => { fireEvent.change(input, { target: { value: '12345' } }); });
    expect(screen.queryByRole('alert')).toBeFalsy();
  });

  it('shows error rendered as alert role', () => {
    renderWithCanvas({
      id: 'ti-7',
      type: 'input',
      props: { name: 'x', label: 'Field', required: true, inputType: 'text', defaultValue: 'x' },
    });
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: '' } }); });
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'ti-8',
      type: 'input',
      props: { name: 'x', inputType: 'text', disabled: true },
    });
    expect(screen.getByRole('textbox')).toHaveProperty('disabled', true);
  });

  it('renders as readOnly', () => {
    renderWithCanvas({
      id: 'ti-9',
      type: 'input',
      props: { name: 'x', inputType: 'text', readOnly: true, value: 'fixed' },
    });
    const input = screen.getByDisplayValue('fixed');
    expect(input).toHaveProperty('readOnly', true);
  });

  it('shows required asterisk in label', () => {
    renderWithCanvas({
      id: 'ti-10',
      type: 'input',
      props: { name: 'f', label: 'Name', required: true, inputType: 'text' },
    });
    expect(screen.getByText('*')).toBeTruthy();
  });

  it('sets aria-invalid when error present', () => {
    renderWithCanvas({
      id: 'ti-11',
      type: 'input',
      props: { name: 'x', label: 'X', required: true, inputType: 'text', defaultValue: 'x' },
    });
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: '' } }); });
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});

// ============================================================================
// 2. NumberInput
// ============================================================================

describe('NumberInputComponent', () => {
  it('renders number input', () => {
    renderWithCanvas({
      id: 'ni-1',
      type: 'input',
      props: { name: 'qty', label: 'Quantity', inputType: 'number' },
    });
    expect(screen.getByRole('spinbutton')).toBeTruthy();
  });

  it('captures numeric value as number type', () => {
    const { getEvents } = renderWithEvents({
      id: 'ni-2',
      type: 'input',
      props: { name: 'qty', inputType: 'number' },
    });
    const input = screen.getByRole('spinbutton');
    act(() => { fireEvent.change(input, { target: { value: '42' } }); });
    const lastEvent = getEvents().at(-1);
    expect(lastEvent?.value).toBe(42);
  });

  it('validates min constraint', () => {
    renderWithCanvas({
      id: 'ni-3',
      type: 'input',
      props: { name: 'age', label: 'Age', inputType: 'number', min: 18 },
    });
    const input = screen.getByRole('spinbutton');
    act(() => { fireEvent.change(input, { target: { value: '10' } }); });
    expect(screen.getByRole('alert').textContent).toMatch(/at least 18/);
    act(() => { fireEvent.change(input, { target: { value: '20' } }); });
    expect(screen.queryByRole('alert')).toBeFalsy();
  });

  it('validates max constraint', () => {
    renderWithCanvas({
      id: 'ni-4',
      type: 'input',
      props: { name: 'score', label: 'Score', inputType: 'number', max: 100 },
    });
    const input = screen.getByRole('spinbutton');
    act(() => { fireEvent.change(input, { target: { value: '150' } }); });
    expect(screen.getByRole('alert').textContent).toMatch(/at most 100/);
  });

  it('validates required number field', () => {
    renderWithCanvas({
      id: 'ni-5',
      type: 'input',
      props: { name: 'val', label: 'Value', required: true, inputType: 'number', defaultValue: 5 },
    });
    const input = screen.getByRole('spinbutton');
    act(() => { fireEvent.change(input, { target: { value: '' } }); });
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'ni-6',
      type: 'input',
      props: { name: 'qty', inputType: 'number', disabled: true },
    });
    expect(screen.getByRole('spinbutton')).toHaveProperty('disabled', true);
  });

  it('renders as readOnly', () => {
    renderWithCanvas({
      id: 'ni-7',
      type: 'input',
      props: { name: 'qty', inputType: 'number', readOnly: true, value: 5 },
    });
    const input = screen.getByRole('spinbutton') as HTMLInputElement;
    expect(input.readOnly).toBe(true);
  });
});

// ============================================================================
// 3. DatePicker
// ============================================================================

describe('DatePickerComponent', () => {
  function getDateInput() {
    return document.querySelector('input[type="date"]') as HTMLInputElement;
  }

  it('renders date input via inputType=date', () => {
    renderWithCanvas({
      id: 'dp-1',
      type: 'input',
      props: { name: 'dob', label: 'Date of Birth', inputType: 'date' },
    });
    expect(screen.getByText('Date of Birth')).toBeTruthy();
    expect(getDateInput()).toBeTruthy();
  });

  it('captures date value on change', () => {
    const { getEvents } = renderWithEvents({
      id: 'dp-2',
      type: 'input',
      props: { name: 'start', inputType: 'date' },
    });
    act(() => { fireEvent.change(getDateInput(), { target: { value: '2026-03-15' } }); });
    expect(getEvents().at(-1)?.value).toBe('2026-03-15');
  });

  it('validates required date — shows error', () => {
    renderWithCanvas({
      id: 'dp-3',
      type: 'input',
      props: { name: 'appt', label: 'Appointment', required: true, inputType: 'date', defaultValue: '2026-01-01' },
    });
    act(() => { fireEvent.change(getDateInput(), { target: { value: '' } }); });
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('validates min date constraint', () => {
    renderWithCanvas({
      id: 'dp-4',
      type: 'input',
      props: { name: 'date', label: 'Date', inputType: 'date', minDate: '2026-01-01' } as any,
    });
    act(() => { fireEvent.change(getDateInput(), { target: { value: '2025-12-01' } }); });
    expect(screen.getByRole('alert').textContent).toMatch(/on or after/);
  });

  it('validates max date constraint', () => {
    renderWithCanvas({
      id: 'dp-5',
      type: 'input',
      props: { name: 'date', label: 'Date', inputType: 'date', maxDate: '2026-12-31' } as any,
    });
    act(() => { fireEvent.change(getDateInput(), { target: { value: '2027-01-01' } }); });
    expect(screen.getByRole('alert').textContent).toMatch(/on or before/);
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'dp-6',
      type: 'input',
      props: { name: 'date', inputType: 'date', disabled: true },
    });
    expect(getDateInput().disabled).toBe(true);
  });
});

// ============================================================================
// 4. Textarea
// ============================================================================

describe('TextareaComponent', () => {
  it('renders with label', () => {
    renderWithCanvas({
      id: 'ta-1',
      type: 'textarea',
      props: { name: 'bio', label: 'Biography' },
    });
    expect(screen.getByText('Biography')).toBeTruthy();
    expect(screen.getByRole('textbox')).toBeTruthy();
  });

  it('captures value on change', () => {
    const { getEvents } = renderWithEvents({
      id: 'ta-2',
      type: 'textarea',
      props: { name: 'msg' },
    });
    act(() => { fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hello world' } }); });
    expect(getEvents().at(-1)?.value).toBe('Hello world');
  });

  it('validates required textarea — shows error', () => {
    renderWithCanvas({
      id: 'ta-3',
      type: 'textarea',
      props: { name: 'notes', label: 'Notes', required: true, defaultValue: 'x' },
    });
    act(() => { fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } }); });
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toMatch(/required/i);
  });

  it('validates minLength for textarea', () => {
    renderWithCanvas({
      id: 'ta-4',
      type: 'textarea',
      props: { name: 'desc', label: 'Desc', validation: { minLength: 10 } },
    });
    act(() => { fireEvent.change(screen.getByRole('textbox'), { target: { value: 'short' } }); });
    expect(screen.getByRole('alert').textContent).toMatch(/at least 10/);
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'ta-5',
      type: 'textarea',
      props: { name: 'x', disabled: true },
    });
    expect(screen.getByRole('textbox')).toHaveProperty('disabled', true);
  });

  it('renders as readOnly', () => {
    renderWithCanvas({
      id: 'ta-6',
      type: 'textarea',
      props: { name: 'x', readOnly: true, value: 'readonly text' },
    });
    const ta = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(ta.readOnly).toBe(true);
  });
});

// ============================================================================
// 5. Select
// ============================================================================

describe('SelectComponent', () => {
  const options = [
    { value: 'a', label: 'Apple' },
    { value: 'b', label: 'Banana' },
    { value: 'c', label: 'Cherry' },
  ];

  it('renders options', () => {
    renderWithCanvas({
      id: 'sel-1',
      type: 'select',
      props: { name: 'fruit', label: 'Fruit', options },
    });
    expect(screen.getByText('Apple')).toBeTruthy();
    expect(screen.getByText('Banana')).toBeTruthy();
  });

  it('captures selection on change', () => {
    const { getEvents } = renderWithEvents({
      id: 'sel-2',
      type: 'select',
      props: { name: 'fruit', options },
    });
    const select = screen.getByRole('combobox');
    act(() => { fireEvent.change(select, { target: { value: 'b' } }); });
    expect(getEvents().at(-1)?.value).toBe('b');
  });

  it('validates required selection — shows error on empty', () => {
    renderWithCanvas({
      id: 'sel-3',
      type: 'select',
      props: { name: 'fruit', label: 'Fruit', required: true, options },
    });
    const select = screen.getByRole('combobox');
    act(() => { fireEvent.change(select, { target: { value: '' } }); });
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('clears error when valid option selected', () => {
    renderWithCanvas({
      id: 'sel-3b',
      type: 'select',
      props: { name: 'fruit', label: 'Fruit', required: true, options },
    });
    const select = screen.getByRole('combobox');
    act(() => { fireEvent.change(select, { target: { value: '' } }); });
    expect(screen.getByRole('alert')).toBeTruthy();
    act(() => { fireEvent.change(select, { target: { value: 'a' } }); });
    expect(screen.queryByRole('alert')).toBeFalsy();
  });

  it('renders disabled select', () => {
    renderWithCanvas({
      id: 'sel-4',
      type: 'select',
      props: { name: 'x', disabled: true, options },
    });
    expect(screen.getByRole('combobox')).toHaveProperty('disabled', true);
  });

  it('shows placeholder for non-required selects', () => {
    renderWithCanvas({
      id: 'sel-5',
      type: 'select',
      props: { name: 'x', options },
    });
    expect(screen.getByText('-- Select --')).toBeTruthy();
  });
});

// ============================================================================
// 6. MultiSelect
// ============================================================================

describe('MultiSelectComponent', () => {
  const options = [
    { value: 'r', label: 'Red' },
    { value: 'g', label: 'Green' },
    { value: 'b', label: 'Blue' },
  ];

  it('renders with label and all options', () => {
    renderWithCanvas({
      id: 'ms-1',
      type: 'multiselect',
      props: { name: 'colors', label: 'Colors', options },
    });
    expect(screen.getByText('Colors')).toBeTruthy();
    expect(screen.getByText('Red')).toBeTruthy();
    expect(screen.getByText('Green')).toBeTruthy();
    expect(screen.getByText('Blue')).toBeTruthy();
  });

  it('is a multiple select element', () => {
    renderWithCanvas({
      id: 'ms-2',
      type: 'multiselect',
      props: { name: 'colors', options },
    });
    const select = screen.getByRole('listbox');
    expect(select).toHaveProperty('multiple', true);
  });

  it('captures multiple selected values on change', () => {
    const { getEvents } = renderWithEvents({
      id: 'ms-3',
      type: 'multiselect',
      props: { name: 'colors', options },
    });
    const select = screen.getByRole('listbox') as HTMLSelectElement;
    act(() => {
      // Select Red and Blue
      Array.from(select.options).forEach((o) => { o.selected = false; });
      select.options[0].selected = true; // Red
      select.options[2].selected = true; // Blue
      fireEvent.change(select);
    });
    const lastEvent = getEvents().at(-1);
    expect(Array.isArray(lastEvent?.value)).toBe(true);
    expect((lastEvent?.value as string[]).sort()).toEqual(['b', 'r']);
  });

  it('validates required multiselect (nothing selected)', () => {
    renderWithCanvas({
      id: 'ms-4',
      type: 'multiselect',
      props: { name: 'colors', label: 'Colors', required: true, options },
    });
    const select = screen.getByRole('listbox') as HTMLSelectElement;
    act(() => {
      Array.from(select.options).forEach((o) => { o.selected = false; });
      fireEvent.change(select);
    });
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('clears error when at least one option selected', () => {
    renderWithCanvas({
      id: 'ms-4b',
      type: 'multiselect',
      props: { name: 'colors', label: 'Colors', required: true, options },
    });
    const select = screen.getByRole('listbox') as HTMLSelectElement;
    // Trigger error first
    act(() => {
      Array.from(select.options).forEach((o) => { o.selected = false; });
      fireEvent.change(select);
    });
    expect(screen.getByRole('alert')).toBeTruthy();
    // Now select one option
    act(() => {
      select.options[0].selected = true;
      fireEvent.change(select);
    });
    expect(screen.queryByRole('alert')).toBeFalsy();
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'ms-5',
      type: 'multiselect',
      props: { name: 'x', disabled: true, options },
    });
    expect(screen.getByRole('listbox')).toHaveProperty('disabled', true);
  });
});

// ============================================================================
// 7. Checkbox
// ============================================================================

describe('CheckboxComponent', () => {
  it('renders with label', () => {
    renderWithCanvas({
      id: 'cb-1',
      type: 'checkbox',
      props: { name: 'agree', label: 'I agree' },
    });
    expect(screen.getByText('I agree')).toBeTruthy();
  });

  it('captures checked state on change', () => {
    const { getEvents } = renderWithEvents({
      id: 'cb-2',
      type: 'checkbox',
      props: { name: 'accept', label: 'Accept' },
    });
    const checkbox = screen.getByRole('checkbox');
    act(() => { fireEvent.click(checkbox); });
    expect(getEvents().length).toBeGreaterThan(0);
  });

  it('validates required checkbox — error when unchecked', () => {
    renderWithCanvas({
      id: 'cb-3',
      type: 'checkbox',
      props: { name: 'terms', label: 'Terms', required: true, defaultValue: true },
    });
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
    // Click to uncheck — triggers onChange with checked=false, which fails required validation
    act(() => { fireEvent.click(checkbox); });
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('validates required checkbox — no error when checked', () => {
    renderWithCanvas({
      id: 'cb-3b',
      type: 'checkbox',
      props: { name: 'terms', label: 'Terms', required: true },
    });
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
    // Simulate checked change
    act(() => {
      Object.defineProperty(checkbox, 'checked', { value: true, configurable: true });
      fireEvent.change(checkbox);
    });
    expect(screen.queryByRole('alert')).toBeFalsy();
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'cb-4',
      type: 'checkbox',
      props: { name: 'x', disabled: true },
    });
    expect(screen.getByRole('checkbox')).toHaveProperty('disabled', true);
  });

  it('shows required asterisk', () => {
    renderWithCanvas({
      id: 'cb-5',
      type: 'checkbox',
      props: { name: 'x', label: 'Accept', required: true },
    });
    expect(screen.getByText('*')).toBeTruthy();
  });
});

// ============================================================================
// 8. RadioGroup
// ============================================================================

describe('RadioComponent (RadioGroup)', () => {
  const options = [
    { value: 'yes', label: 'Yes' },
    { value: 'no', label: 'No' },
    { value: 'maybe', label: 'Maybe' },
  ];

  it('renders all options', () => {
    renderWithCanvas({
      id: 'rg-1',
      type: 'radio',
      props: { name: 'answer', label: 'Answer', options },
    });
    expect(screen.getByText('Yes')).toBeTruthy();
    expect(screen.getByText('No')).toBeTruthy();
    expect(screen.getByText('Maybe')).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('captures selected value on change', () => {
    const { getEvents } = renderWithEvents({
      id: 'rg-2',
      type: 'radio',
      props: { name: 'vote', options },
    });
    const radios = screen.getAllByRole('radio');
    act(() => { fireEvent.click(radios[1]); });
    expect(getEvents().length).toBeGreaterThan(0);
  });

  it('validates required radio group — error when no selection', () => {
    // Include a placeholder option with empty value to simulate "no selection"
    const optionsWithEmpty = [{ value: '', label: 'None' }, ...options];
    renderWithCanvas({
      id: 'rg-3',
      type: 'radio',
      props: { name: 'choice', label: 'Choice', required: true, options: optionsWithEmpty, defaultValue: 'yes' },
    });
    const radios = screen.getAllByRole('radio');
    // Click the empty-value option — triggers required validation failure
    act(() => { fireEvent.click(radios[0]); });
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('validates required radio group — no error when option selected', () => {
    renderWithCanvas({
      id: 'rg-3b',
      type: 'radio',
      props: { name: 'choice', label: 'Choice', required: true, options },
    });
    const radios = screen.getAllByRole('radio');
    // Click a radio to select it
    act(() => { fireEvent.click(radios[0]); });
    // Value 'yes' is non-empty — should pass required validation
    expect(screen.queryByRole('alert')).toBeFalsy();
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'rg-4',
      type: 'radio',
      props: { name: 'x', disabled: true, options },
    });
    screen.getAllByRole('radio').forEach((r) => {
      expect(r).toHaveProperty('disabled', true);
    });
  });

  it('renders within a radiogroup container', () => {
    renderWithCanvas({
      id: 'rg-5',
      type: 'radio',
      props: { name: 'opts', options },
    });
    expect(screen.getByRole('radiogroup')).toBeTruthy();
  });
});

// ============================================================================
// 9. Slider
// ============================================================================

describe('SliderComponent', () => {
  it('renders with label showing current value', () => {
    renderWithCanvas({
      id: 'sl-1',
      type: 'slider',
      props: { name: 'vol', label: 'Volume', min: 0, max: 100, defaultValue: 50 },
    });
    expect(screen.getByText('Volume: 50')).toBeTruthy();
  });

  it('captures numeric value on change', () => {
    const { getEvents } = renderWithEvents({
      id: 'sl-2',
      type: 'slider',
      props: { name: 'level', min: 0, max: 10, defaultValue: 5 },
    });
    const slider = screen.getByRole('slider');
    act(() => { fireEvent.change(slider, { target: { value: '7' } }); });
    // The dispatched value is a number
    expect(getEvents().at(-1)?.value).toBe(7);
  });

  it('label updates to reflect new value', () => {
    renderWithCanvas({
      id: 'sl-3',
      type: 'slider',
      props: { name: 'x', label: 'Level', min: 0, max: 100, defaultValue: 0 },
    });
    const slider = screen.getByRole('slider');
    act(() => { fireEvent.change(slider, { target: { value: '75' } }); });
    expect(screen.getByText('Level: 75')).toBeTruthy();
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'sl-4',
      type: 'slider',
      props: { name: 'x', disabled: true },
    });
    expect(screen.getByRole('slider')).toHaveProperty('disabled', true);
  });

  it('renders with helperText', () => {
    renderWithCanvas({
      id: 'sl-5',
      type: 'slider',
      props: { name: 'x', min: 0, max: 100, helperText: 'Drag to adjust' },
    });
    expect(screen.getByText('Drag to adjust')).toBeTruthy();
  });
});

// ============================================================================
// 10. Toggle
// ============================================================================

describe('ToggleComponent', () => {
  it('renders with label', () => {
    renderWithCanvas({
      id: 'tg-1',
      type: 'toggle',
      props: { name: 'dark', label: 'Dark Mode' },
    });
    expect(screen.getByText('Dark Mode')).toBeTruthy();
  });

  it('renders a switch-role checkbox', () => {
    renderWithCanvas({
      id: 'tg-role',
      type: 'toggle',
      props: { name: 'feature', label: 'Feature' },
    });
    expect(screen.getByRole('switch')).toBeTruthy();
  });

  it('captures toggle state on click', () => {
    const { getEvents } = renderWithEvents({
      id: 'tg-2',
      type: 'toggle',
      props: { name: 'feature', label: 'Feature' },
    });
    const toggle = screen.getByRole('switch') as HTMLInputElement;
    act(() => { fireEvent.click(toggle); });
    expect(getEvents().length).toBeGreaterThan(0);
  });

  it('renders with label on the left when labelPosition=left', () => {
    renderWithCanvas({
      id: 'tg-3',
      type: 'toggle',
      props: { name: 'x', label: 'Enable', labelPosition: 'left' },
    });
    expect(screen.getByText('Enable')).toBeTruthy();
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'tg-4',
      type: 'toggle',
      props: { name: 'x', disabled: true, label: 'Test' },
    });
    expect(screen.getByRole('switch')).toHaveProperty('disabled', true);
  });

  it('is checked by default when defaultChecked=true', () => {
    renderWithCanvas({
      id: 'tg-5',
      type: 'toggle',
      props: { name: 'x', defaultChecked: true },
    });
    expect(screen.getByRole('switch')).toHaveProperty('checked', true);
  });

  it('dispatches boolean value on change', () => {
    const { getEvents } = renderWithEvents({
      id: 'tg-6',
      type: 'toggle',
      props: { name: 'feature', label: 'Feature', defaultChecked: false },
    });
    const toggle = screen.getByRole('switch') as HTMLInputElement;
    // Click to toggle from false to true — triggers onChange with checked=true
    act(() => { fireEvent.click(toggle); });
    const lastEvent = getEvents().at(-1);
    // Value should be a boolean true
    expect(typeof lastEvent?.value).toBe('boolean');
  });
});

// ============================================================================
// 11. FileUpload
// ============================================================================

describe('FileComponent (FileUpload)', () => {
  function getFileInput() {
    return document.querySelector('input[type="file"]') as HTMLInputElement;
  }

  it('renders with label', () => {
    renderWithCanvas({
      id: 'fu-1',
      type: 'file',
      props: { name: 'doc', label: 'Upload Document' },
    });
    expect(screen.getByText('Upload Document')).toBeTruthy();
  });

  it('captures file list on change', () => {
    const { getEvents } = renderWithEvents({
      id: 'fu-2',
      type: 'file',
      props: { name: 'upload' },
    });
    const input = getFileInput();
    const file = new File(['hello'], 'hello.txt', { type: 'text/plain' });
    act(() => {
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      fireEvent.change(input);
    });
    const lastEvent = getEvents().at(-1);
    expect(Array.isArray(lastEvent?.value)).toBe(true);
    expect((lastEvent?.value as any[])[0]?.name).toBe('hello.txt');
  });

  it('validates required file — error when no files selected', () => {
    renderWithCanvas({
      id: 'fu-3',
      type: 'file',
      props: { name: 'upload', label: 'File', required: true },
    });
    const input = getFileInput();
    act(() => {
      Object.defineProperty(input, 'files', { value: [], configurable: true });
      fireEvent.change(input);
    });
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('renders as disabled', () => {
    renderWithCanvas({
      id: 'fu-4',
      type: 'file',
      props: { name: 'x', disabled: true },
    });
    expect(getFileInput().disabled).toBe(true);
  });

  it('accepts file type filter', () => {
    renderWithCanvas({
      id: 'fu-5',
      type: 'file',
      props: { name: 'img', accept: 'image/*' },
    });
    expect(getFileInput().accept).toBe('image/*');
  });

  it('accepts multiple files when multiple=true', () => {
    renderWithCanvas({
      id: 'fu-6',
      type: 'file',
      props: { name: 'docs', multiple: true },
    });
    expect(getFileInput().multiple).toBe(true);
  });
});

// ============================================================================
// 12. Button
// ============================================================================

describe('ButtonComponent', () => {
  it('renders with label', () => {
    renderWithCanvas({
      id: 'btn-1',
      type: 'button',
      props: { label: 'Submit' },
    });
    expect(screen.getByRole('button', { name: 'Submit' })).toBeTruthy();
  });

  it('fires onClick via event definition', () => {
    const onEvent = vi.fn();
    renderWithCanvas(
      {
        id: 'btn-2',
        type: 'button',
        props: { label: 'Click Me' },
        events: [{ type: 'click', action: { type: 'emit', eventName: 'test' } }],
      },
      onEvent,
    );
    act(() => { fireEvent.click(screen.getByRole('button')); });
    expect(onEvent).toHaveBeenCalled();
  });

  it('renders as disabled when disabled=true', () => {
    renderWithCanvas({
      id: 'btn-3',
      type: 'button',
      props: { label: 'Disabled', disabled: true },
    });
    expect(screen.getByRole('button')).toHaveProperty('disabled', true);
  });

  it('renders as disabled when loading=true', () => {
    renderWithCanvas({
      id: 'btn-4',
      type: 'button',
      props: { label: 'Loading', loading: true },
    });
    expect(screen.getByRole('button')).toHaveProperty('disabled', true);
  });

  it('shows loading indicator text when loading=true', () => {
    renderWithCanvas({
      id: 'btn-4b',
      type: 'button',
      props: { label: 'Save', loading: true },
    });
    const btn = screen.getByRole('button');
    expect(btn.textContent).toContain('⏳');
  });

  it('renders primary variant by default', () => {
    renderWithCanvas({
      id: 'btn-5',
      type: 'button',
      props: { label: 'Primary' },
    });
    const btn = screen.getByRole('button') as HTMLButtonElement;
    expect(btn.style.backgroundColor).toBe('rgb(21, 101, 192)');
  });

  it('renders danger variant', () => {
    renderWithCanvas({
      id: 'btn-6',
      type: 'button',
      props: { label: 'Delete', variant: 'danger' },
    });
    const btn = screen.getByRole('button') as HTMLButtonElement;
    expect(btn.style.backgroundColor).toBe('rgb(198, 40, 40)');
  });
});

// ============================================================================
// 13. Form wrapper + end-to-end submission flow
// ============================================================================

describe('FormComponent + end-to-end submission', () => {
  it('renders children inside a <form> element', () => {
    const node: ComponentNode = {
      id: 'frm-1',
      type: 'form',
      children: [
        { id: 'f1-name', type: 'input', props: { name: 'username', label: 'Name', inputType: 'text' } },
        { id: 'f1-submit', type: 'button', props: { label: 'Submit' } },
      ],
    };
    renderWithCanvas(node);
    expect(document.querySelector('form')).toBeTruthy();
    expect(screen.getByText('Name')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeTruthy();
  });

  it('fires onSubmit event when form is submitted', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'frm-2',
      type: 'form',
      events: [{ type: 'submit', action: { type: 'emit', eventName: 'form-submitted' } }],
      children: [
        { id: 'f2-name', type: 'input', props: { name: 'name', inputType: 'text' } },
      ],
    };
    renderWithCanvas(node, onEvent);
    const form = document.querySelector('form') as HTMLFormElement;
    act(() => { fireEvent.submit(form); });
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'submit', componentId: 'frm-2' }),
    );
  });

  it('prevents default form submission (no page navigation)', () => {
    const node: ComponentNode = {
      id: 'frm-3',
      type: 'form',
      children: [],
    };
    renderWithCanvas(node);
    const form = document.querySelector('form') as HTMLFormElement;
    const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
    act(() => { form.dispatchEvent(submitEvent); });
    // FormComponent calls e.preventDefault() so the event should be cancelled
    expect(submitEvent.defaultPrevented).toBe(true);
  });

  it('tracks field state — value queryable after user input', () => {
    const stateRef = { current: {} as any };
    function StateCapture() {
      const { getComponentState } = useCanvas();
      stateRef.current = getComponentState('e2e-name');
      return null;
    }
    render(
      <CanvasProvider>
        <>
          <ComponentRenderer node={{
            id: 'e2e-form',
            type: 'form',
            children: [
              { id: 'e2e-name', type: 'input', props: { name: 'name', label: 'Name', required: true, inputType: 'text' } },
            ],
          }} />
          <StateCapture />
        </>
      </CanvasProvider>,
    );
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: 'Jane' } }); });
    expect(stateRef.current.value).toBe('Jane');
    expect(stateRef.current.valid).toBe(true);
    expect(stateRef.current.error).toBe('');
  });

  it('tracks error state — validation queryable after invalid input', () => {
    const stateRef = { current: {} as any };
    function StateCapture() {
      const { getComponentState } = useCanvas();
      stateRef.current = getComponentState('e2e-req-name');
      return null;
    }
    render(
      <CanvasProvider>
        <>
          <ComponentRenderer node={{
            id: 'e2e-req-name',
            type: 'input',
            props: { name: 'name', label: 'Name', required: true, inputType: 'text', defaultValue: 'x' },
          }} />
          <StateCapture />
        </>
      </CanvasProvider>,
    );
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: '' } }); });
    expect(stateRef.current.valid).toBe(false);
    expect(stateRef.current.error).toBeTruthy();
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('complete form submission flow: fill fields and submit', () => {
    const onEvent = vi.fn();
    const node: ComponentNode = {
      id: 'e2e-valid-form',
      type: 'form',
      events: [{ type: 'submit', action: { type: 'emit', eventName: 'submitted' } }],
      children: [
        { id: 'e2e-v-name', type: 'input', props: { name: 'name', label: 'Name', required: true, inputType: 'text' } },
        { id: 'e2e-v-email', type: 'input', props: { name: 'email', label: 'Email', required: true, inputType: 'email' } },
        { id: 'e2e-v-btn', type: 'button', props: { label: 'Submit' } },
      ],
    };
    renderWithCanvas(node, onEvent);

    const inputs = screen.getAllByRole('textbox');
    act(() => { fireEvent.change(inputs[0], { target: { value: 'Jane' } }); });
    act(() => { fireEvent.change(inputs[1], { target: { value: 'jane@example.com' } }); });

    // No validation errors
    expect(screen.queryByRole('alert')).toBeFalsy();

    const form = document.querySelector('form') as HTMLFormElement;
    act(() => { fireEvent.submit(form); });
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'submit', componentId: 'e2e-valid-form' }),
    );
  });

  it('multiple form fields have independent state', () => {
    const nameRef = { current: {} as any };
    const emailRef = { current: {} as any };

    function StateCapture() {
      const { getComponentState } = useCanvas();
      nameRef.current = getComponentState('multi-name');
      emailRef.current = getComponentState('multi-email');
      return null;
    }

    render(
      <CanvasProvider>
        <>
          <ComponentRenderer node={{ id: 'multi-name', type: 'input', props: { name: 'name', inputType: 'text' } }} />
          <ComponentRenderer node={{ id: 'multi-email', type: 'input', props: { name: 'email', inputType: 'email' } }} />
          <StateCapture />
        </>
      </CanvasProvider>,
    );

    const inputs = screen.getAllByRole('textbox');
    act(() => { fireEvent.change(inputs[0], { target: { value: 'Alice' } }); });
    act(() => { fireEvent.change(inputs[1], { target: { value: 'alice@example.com' } }); });

    expect(nameRef.current.value).toBe('Alice');
    expect(emailRef.current.value).toBe('alice@example.com');
    // States are independent
    expect(nameRef.current.value).not.toBe(emailRef.current.value);
  });
});

// ============================================================================
// 14. Error states and display
// ============================================================================

describe('Error states and display', () => {
  it('shows static error from props even without interaction', () => {
    renderWithCanvas({
      id: 'err-1',
      type: 'input',
      props: { name: 'x', label: 'X', error: 'Server-side error', inputType: 'text' },
    });
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Server-side error')).toBeTruthy();
  });

  it('dynamic state error replaces prop error after interaction', () => {
    renderWithCanvas({
      id: 'err-2',
      type: 'input',
      props: { name: 'x', label: 'Field', error: 'Server error', inputType: 'text' },
    });
    // Server error shows initially
    expect(screen.getByText('Server error')).toBeTruthy();
    // User types valid value — state error is '', overriding prop error
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: 'valid value' } }); });
    // State error is '' → no alert shown
    expect(screen.queryByRole('alert')).toBeFalsy();
  });

  it('shows helperText when no error', () => {
    renderWithCanvas({
      id: 'err-3',
      type: 'input',
      props: { name: 'x', helperText: 'Enter your full name', inputType: 'text' },
    });
    expect(screen.getByText('Enter your full name')).toBeTruthy();
  });

  it('hides helperText when error is present', () => {
    renderWithCanvas({
      id: 'err-4',
      type: 'input',
      props: { name: 'x', label: 'X', required: true, helperText: 'Enter something', inputType: 'text', defaultValue: 'x' },
    });
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: '' } }); });
    // Error is shown, helperText is not
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByText('Enter something')).toBeFalsy();
  });

  it('helperText appears in textarea', () => {
    renderWithCanvas({
      id: 'err-5',
      type: 'textarea',
      props: { name: 'x', helperText: 'Max 500 characters' },
    });
    expect(screen.getByText('Max 500 characters')).toBeTruthy();
  });

  it('error in select shows as alert', () => {
    renderWithCanvas({
      id: 'err-6',
      type: 'select',
      props: {
        name: 'x',
        label: 'X',
        required: true,
        options: [{ value: 'a', label: 'A' }],
      },
    });
    act(() => { fireEvent.change(screen.getByRole('combobox'), { target: { value: '' } }); });
    expect(screen.getByRole('alert')).toBeTruthy();
  });
});

// ============================================================================
// 15. onEvent callback — state reportable to external systems
// ============================================================================

describe('onEvent integration', () => {
  it('onEvent fired with componentId and value on text change', () => {
    const onEvent = vi.fn();
    renderWithCanvas(
      {
        id: 'evtfield',
        type: 'input',
        props: { name: 'x', inputType: 'text' },
      },
      onEvent,
    );
    const input = screen.getByRole('textbox');
    act(() => { fireEvent.change(input, { target: { value: 'hello' } }); });
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        componentId: 'evtfield',
        eventType: 'change',
        value: 'hello',
      }),
    );
  });

  it('onEvent fired with numeric value for number input', () => {
    const onEvent = vi.fn();
    renderWithCanvas(
      {
        id: 'num-evt',
        type: 'input',
        props: { name: 'qty', inputType: 'number' },
      },
      onEvent,
    );
    const input = screen.getByRole('spinbutton');
    act(() => { fireEvent.change(input, { target: { value: '99' } }); });
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ componentId: 'num-evt', value: 99 }),
    );
  });

  it('onEvent fired for select change', () => {
    const onEvent = vi.fn();
    renderWithCanvas(
      {
        id: 'sel-evt',
        type: 'select',
        props: { name: 'color', options: [{ value: 'red', label: 'Red' }] },
      },
      onEvent,
    );
    act(() => { fireEvent.change(screen.getByRole('combobox'), { target: { value: 'red' } }); });
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ componentId: 'sel-evt', value: 'red' }),
    );
  });

  it('onEvent fired for checkbox click', () => {
    const onEvent = vi.fn();
    renderWithCanvas(
      {
        id: 'cb-evt',
        type: 'checkbox',
        props: { name: 'agree', label: 'Agree' },
      },
      onEvent,
    );
    act(() => { fireEvent.click(screen.getByRole('checkbox')); });
    expect(onEvent).toHaveBeenCalled();
  });

  it('onEvent fired for slider change', () => {
    const onEvent = vi.fn();
    renderWithCanvas(
      {
        id: 'sl-evt',
        type: 'slider',
        props: { name: 'vol', min: 0, max: 100 },
      },
      onEvent,
    );
    act(() => { fireEvent.change(screen.getByRole('slider'), { target: { value: '42' } }); });
    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ componentId: 'sl-evt', value: 42 }),
    );
  });
});
