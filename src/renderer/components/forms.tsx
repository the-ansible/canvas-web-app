/**
 * Form component implementations with validation support.
 *
 * Each component:
 *   - Reports its value back to CanvasContext state on change
 *   - Runs client-side validation (required, min/max, minLength/maxLength, pattern)
 *   - Displays error messages when validation fails
 *   - Dispatches { value, error, valid } so form-level validity is queryable
 *   - Supports disabled and readOnly modes
 *
 * Validation is evaluated locally on change/blur. The resolved `error` string
 * is stored in component state as `{ value, error, valid }` so the StateEngine
 * can compute `formValidity` from it server-side.
 */
import { type CSSProperties, type ReactNode, useId, useState, useCallback } from 'react';
import type {
  FormFieldProps,
  ButtonProps,
  FormProps,
  SliderProps,
  ToggleProps,
  FileProps,
  MultiSelectProps,
} from '../../types';
import type { ComponentState } from '../CanvasContext';
import { colors, fontSize, fontWeight as fw, spacing, radius, transition, inputBase, buttonVariants, buttonSizes } from '../../theme';

// ============================================================================
// Validation helpers
// ============================================================================

/**
 * Evaluate validation rules against a string value.
 * Returns an error message string, or '' if valid.
 */
function validateString(
  value: string,
  rules: FormFieldProps['validation'],
  required: boolean | undefined,
  label?: string,
): string {
  const fieldName = label ?? 'This field';
  if (required && (value === '' || value == null)) return `${fieldName} is required`;
  if (!value) return '';
  if (rules?.minLength != null && value.length < rules.minLength) {
    return `${fieldName} must be at least ${rules.minLength} characters`;
  }
  if (rules?.maxLength != null && value.length > rules.maxLength) {
    return `${fieldName} must be at most ${rules.maxLength} characters`;
  }
  if (rules?.pattern) {
    const re = new RegExp(rules.pattern);
    if (!re.test(value)) return rules.patternMessage ?? `${fieldName} format is invalid`;
  }
  return '';
}

/**
 * Evaluate validation rules against a numeric value.
 * Returns an error message string, or '' if valid.
 */
function validateNumber(
  value: string | number,
  min: number | undefined,
  max: number | undefined,
  required: boolean | undefined,
  label?: string,
): string {
  const fieldName = label ?? 'This field';
  const str = String(value);
  if (required && (str === '' || value == null)) return `${fieldName} is required`;
  if (str === '') return '';
  const n = Number(str);
  if (isNaN(n)) return `${fieldName} must be a number`;
  if (min != null && n < min) return `${fieldName} must be at least ${min}`;
  if (max != null && n > max) return `${fieldName} must be at most ${max}`;
  return '';
}

/**
 * Validate a date string (YYYY-MM-DD).
 */
function validateDate(
  value: string,
  min: string | undefined,
  max: string | undefined,
  required: boolean | undefined,
  label?: string,
): string {
  const fieldName = label ?? 'This field';
  if (required && !value) return `${fieldName} is required`;
  if (!value) return '';
  if (min && value < min) return `${fieldName} must be on or after ${min}`;
  if (max && value > max) return `${fieldName} must be on or before ${max}`;
  return '';
}

/**
 * Validate a required checkbox or multi-select (at least one selected).
 */
function validateRequired(
  hasValue: boolean,
  required: boolean | undefined,
  label?: string,
): string {
  if (required && !hasValue) return `${label ?? 'This field'} is required`;
  return '';
}

// ============================================================================
// Shared field wrapper
// ============================================================================

function FieldWrapper({
  label,
  htmlFor,
  error,
  helperText,
  required,
  children,
}: {
  label?: string;
  htmlFor?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[1] }}>
      {label && (
        <label htmlFor={htmlFor} style={{ fontSize: fontSize.sm, fontWeight: fw.medium, color: colors.text.primary }}>
          {label}
          {required && <span style={{ color: colors.error, marginLeft: '2px' }}>*</span>}
        </label>
      )}
      {children}
      {error ? (
        <span role="alert" style={{ fontSize: fontSize.sm, color: colors.error }}>
          {error}
        </span>
      ) : helperText ? (
        <span style={{ fontSize: fontSize.sm, color: colors.text.disabled }}>{helperText}</span>
      ) : null}
    </div>
  );
}


function inputBorderColor(error?: string, disabled?: boolean): string {
  if (error) return colors.border.error;
  if (disabled) return colors.border.light;
  return colors.border.default;
}

// ============================================================================
// onChange dispatcher type (used by all change-emitting components)
// ============================================================================

interface ChangeDispatch {
  /** Called with the current value + validation result */
  (value: unknown, error: string): void;
}

// ============================================================================
// TextInput (inputType = 'text' | 'email' | 'password' | 'url' | 'tel')
// ============================================================================

interface TextInputProps {
  props: FormFieldProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
  onFocus?: (e: React.FocusEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
}

export function TextInputComponent({ props, style, componentState, onDispatch, onFocus, onBlur }: TextInputProps) {
  const uid = useId();
  const { name, label, placeholder, required, disabled, readOnly, inputType = 'text', validation, helperText } = props;
  const currentValue = (componentState?.value as string) ?? props.value ?? props.defaultValue ?? '';
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? props.error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      const err = validateString(val, validation, required, label);
      onDispatch?.(val, err);
    },
    [validation, required, label, onDispatch],
  );

  return (
    <FieldWrapper label={label} htmlFor={uid} error={displayError} helperText={helperText} required={required}>
      <input
        id={uid}
        name={name}
        type={inputType}
        value={currentValue as string}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        minLength={validation?.minLength}
        maxLength={validation?.maxLength}
        pattern={validation?.pattern}
        onChange={handleChange}
        onFocus={onFocus}
        onBlur={onBlur}
        aria-invalid={!!displayError}
        aria-describedby={displayError ? `${uid}-error` : undefined}
        style={{
          ...inputBase,
          borderColor: inputBorderColor(displayError, disabled),
          backgroundColor: disabled || readOnly ? colors.bg.secondary : colors.bg.primary,
          cursor: disabled ? 'not-allowed' : 'text',
          ...style,
        }}
      />
    </FieldWrapper>
  );
}

// ============================================================================
// NumberInput (inputType = 'number')
// ============================================================================

interface NumberInputProps {
  props: FormFieldProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
  onFocus?: (e: React.FocusEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
}

export function NumberInputComponent({ props, style, componentState, onDispatch, onFocus, onBlur }: NumberInputProps) {
  const uid = useId();
  const { name, label, placeholder, required, disabled, readOnly, min, max, step, helperText } = props;
  const currentValue = (componentState?.value as string | number) ?? props.value ?? props.defaultValue ?? '';
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? props.error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      const err = validateNumber(val, min, max, required, label);
      // Store as number when valid and non-empty, otherwise keep string
      const numVal = val !== '' && !isNaN(Number(val)) ? Number(val) : val;
      onDispatch?.(numVal, err);
    },
    [min, max, required, label, onDispatch],
  );

  return (
    <FieldWrapper label={label} htmlFor={uid} error={displayError} helperText={helperText} required={required}>
      <input
        id={uid}
        name={name}
        type="number"
        value={currentValue as string | number}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        min={min}
        max={max}
        step={step}
        onChange={handleChange}
        onFocus={onFocus}
        onBlur={onBlur}
        aria-invalid={!!displayError}
        style={{
          ...inputBase,
          borderColor: inputBorderColor(displayError, disabled),
          backgroundColor: disabled || readOnly ? colors.bg.secondary : colors.bg.primary,
          cursor: disabled ? 'not-allowed' : 'text',
          ...style,
        }}
      />
    </FieldWrapper>
  );
}

// ============================================================================
// Textarea
// ============================================================================

interface TextareaComponentProps {
  props: FormFieldProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
}

export function TextareaComponent({ props, style, componentState, onDispatch }: TextareaComponentProps) {
  const uid = useId();
  const { name, label, placeholder, required, disabled, readOnly, rows = 4, validation, helperText } = props;
  const currentValue = (componentState?.value as string) ?? props.value ?? props.defaultValue ?? '';
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? props.error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      const err = validateString(val, validation, required, label);
      onDispatch?.(val, err);
    },
    [validation, required, label, onDispatch],
  );

  return (
    <FieldWrapper label={label} htmlFor={uid} error={displayError} helperText={helperText} required={required}>
      <textarea
        id={uid}
        name={name}
        value={currentValue as string}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        rows={rows}
        minLength={validation?.minLength}
        maxLength={validation?.maxLength}
        onChange={handleChange}
        aria-invalid={!!displayError}
        style={{
          ...inputBase,
          resize: 'vertical',
          borderColor: inputBorderColor(displayError, disabled),
          backgroundColor: disabled || readOnly ? colors.bg.secondary : colors.bg.primary,
          cursor: disabled ? 'not-allowed' : 'text',
          ...style,
        }}
      />
    </FieldWrapper>
  );
}

// ============================================================================
// Select (single selection)
// ============================================================================

interface SelectComponentProps {
  props: FormFieldProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
}

export function SelectComponent({ props, style, componentState, onDispatch }: SelectComponentProps) {
  const uid = useId();
  const { name, label, required, disabled, options = [], helperText } = props;
  const currentValue = (componentState?.value as string) ?? props.value ?? props.defaultValue ?? '';
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? props.error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const val = e.target.value;
      const err = validateRequired(val !== '', required, label);
      onDispatch?.(val, err);
    },
    [required, label, onDispatch],
  );

  return (
    <FieldWrapper label={label} htmlFor={uid} error={displayError} helperText={helperText} required={required}>
      <select
        id={uid}
        name={name}
        value={currentValue as string}
        required={required}
        disabled={disabled}
        onChange={handleChange}
        aria-invalid={!!displayError}
        style={{
          ...inputBase,
          cursor: disabled ? 'not-allowed' : 'pointer',
          borderColor: inputBorderColor(displayError, disabled),
          backgroundColor: disabled ? colors.bg.secondary : colors.bg.primary,
          ...style,
        }}
      >
        {!required && <option value="">-- Select --</option>}
        {options.map((opt) => (
          <option key={String(opt.value)} value={String(opt.value)} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}

// ============================================================================
// MultiSelect (multiple selection via <select multiple>)
// ============================================================================

interface MultiSelectComponentProps {
  props: MultiSelectProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
}

export function MultiSelectComponent({ props, style, componentState, onDispatch }: MultiSelectComponentProps) {
  const uid = useId();
  const { name, label, required, disabled, options = [], helperText, size = 4 } = props;
  const rawValue = componentState?.value ?? props.value ?? props.defaultValue ?? [];
  const currentValue: string[] = Array.isArray(rawValue) ? (rawValue as string[]) : [];
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? props.error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const selected = Array.from(e.target.selectedOptions, (opt) => opt.value);
      const err = validateRequired(selected.length > 0, required, label);
      onDispatch?.(selected, err);
    },
    [required, label, onDispatch],
  );

  return (
    <FieldWrapper label={label} htmlFor={uid} error={displayError} helperText={helperText} required={required}>
      <select
        id={uid}
        name={name}
        multiple
        size={size}
        value={currentValue}
        required={required}
        disabled={disabled}
        onChange={handleChange}
        aria-invalid={!!displayError}
        style={{
          ...inputBase,
          height: 'auto',
          borderColor: inputBorderColor(displayError, disabled),
          backgroundColor: disabled ? colors.bg.secondary : colors.bg.primary,
          ...style,
        }}
      >
        {options.map((opt) => (
          <option key={String(opt.value)} value={String(opt.value)} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}

// ============================================================================
// Checkbox
// ============================================================================

interface CheckboxComponentProps {
  props: FormFieldProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
}

export function CheckboxComponent({ props, style, componentState, onDispatch }: CheckboxComponentProps) {
  const uid = useId();
  const { name, label, required, disabled, helperText } = props;
  const checked = (componentState?.value as boolean) ?? Boolean(props.value ?? props.defaultValue ?? false);
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? props.error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.checked;
      const err = validateRequired(val, required, label);
      onDispatch?.(val, err);
    },
    [required, label, onDispatch],
  );

  return (
    <FieldWrapper error={displayError} helperText={helperText}>
      <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], ...style }}>
        <input
          id={uid}
          type="checkbox"
          name={name}
          checked={checked}
          required={required}
          disabled={disabled}
          onChange={handleChange}
          aria-invalid={!!displayError}
          style={{ width: '16px', height: '16px', cursor: disabled ? 'not-allowed' : 'pointer' }}
        />
        {label && (
          <label htmlFor={uid} style={{ fontSize: fontSize.base, cursor: disabled ? 'not-allowed' : 'pointer' }}>
            {label}
            {required && <span style={{ color: colors.error, marginLeft: '2px' }}>*</span>}
          </label>
        )}
      </div>
    </FieldWrapper>
  );
}

// ============================================================================
// RadioGroup
// ============================================================================

interface RadioComponentProps {
  props: FormFieldProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
}

export function RadioComponent({ props, style, componentState, onDispatch }: RadioComponentProps) {
  const { name, label, required, disabled, options = [], helperText } = props;
  const currentValue = (componentState?.value as string) ?? props.value ?? props.defaultValue ?? '';
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? props.error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      const err = validateRequired(val !== '', required, label);
      onDispatch?.(val, err);
    },
    [required, label, onDispatch],
  );

  return (
    <FieldWrapper label={label} error={displayError} helperText={helperText} required={required}>
      <div role="radiogroup" style={{ display: 'flex', flexDirection: 'column', gap: spacing[2], ...style }}>
        {options.map((opt) => {
          const uid = `${name}-${opt.value}`;
          return (
            <div key={String(opt.value)} style={{ display: 'flex', alignItems: 'center', gap: spacing[2] }}>
              <input
                type="radio"
                id={uid}
                name={name}
                value={String(opt.value)}
                checked={currentValue === String(opt.value)}
                required={required}
                disabled={disabled || opt.disabled}
                onChange={handleChange}
                aria-invalid={!!displayError}
                style={{ width: '16px', height: '16px', cursor: disabled || opt.disabled ? 'not-allowed' : 'pointer' }}
              />
              <label htmlFor={uid} style={{ fontSize: fontSize.base, cursor: disabled || opt.disabled ? 'not-allowed' : 'pointer' }}>
                {opt.label}
              </label>
            </div>
          );
        })}
      </div>
    </FieldWrapper>
  );
}

// ============================================================================
// DatePicker
// ============================================================================

interface DatePickerProps {
  props: FormFieldProps & { minDate?: string; maxDate?: string };
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
}

export function DatePickerComponent({ props, style, componentState, onDispatch }: DatePickerProps) {
  const uid = useId();
  const { name, label, required, disabled, readOnly, helperText, minDate, maxDate } = props;
  const currentValue = (componentState?.value as string) ?? props.value ?? props.defaultValue ?? '';
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? props.error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      const err = validateDate(val, minDate, maxDate, required, label);
      onDispatch?.(val, err);
    },
    [minDate, maxDate, required, label, onDispatch],
  );

  return (
    <FieldWrapper label={label} htmlFor={uid} error={displayError} helperText={helperText} required={required}>
      <input
        id={uid}
        name={name}
        type="date"
        value={currentValue as string}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        min={minDate}
        max={maxDate}
        onChange={handleChange}
        aria-invalid={!!displayError}
        style={{
          ...inputBase,
          borderColor: inputBorderColor(displayError, disabled),
          backgroundColor: disabled || readOnly ? colors.bg.secondary : colors.bg.primary,
          cursor: disabled ? 'not-allowed' : 'text',
          ...style,
        }}
      />
    </FieldWrapper>
  );
}

// ============================================================================
// Slider
// ============================================================================

interface SliderComponentProps {
  props: SliderProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
}

export function SliderComponent({ props, style, componentState, onDispatch }: SliderComponentProps) {
  const uid = useId();
  const { name, label, min = 0, max = 100, step = 1, disabled, helperText } = props;
  const currentValue = (componentState?.value as number) ?? props.value ?? props.defaultValue ?? min;
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? (props as any).error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = Number(e.target.value);
      // Slider cannot produce invalid values within min/max via native input
      onDispatch?.(val, '');
    },
    [onDispatch],
  );

  return (
    <FieldWrapper
      label={label ? `${label}: ${currentValue}` : String(currentValue)}
      htmlFor={uid}
      error={displayError}
      helperText={helperText}
    >
      <input
        id={uid}
        type="range"
        name={name}
        value={currentValue as number}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={handleChange}
        style={{ width: '100%', cursor: disabled ? 'not-allowed' : 'pointer', ...style }}
      />
    </FieldWrapper>
  );
}

// ============================================================================
// Toggle (Switch)
// ============================================================================

interface ToggleComponentProps {
  props: ToggleProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
}

export function ToggleComponent({ props, style, componentState, onDispatch }: ToggleComponentProps) {
  const uid = useId();
  const { name, label, disabled, labelPosition = 'right' } = props;
  const checked = (componentState?.value as boolean) ?? Boolean(props.checked ?? props.defaultChecked ?? false);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.checked;
      onDispatch?.(val, '');
    },
    [onDispatch],
  );

  const toggle = (
    <label
      htmlFor={uid}
      style={{
        position: 'relative',
        display: 'inline-block',
        width: '44px',
        height: '24px',
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      <input
        id={uid}
        type="checkbox"
        role="switch"
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={handleChange}
        aria-checked={checked}
        style={{ opacity: 0, width: 0, height: 0 }}
      />
      <span
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: checked ? colors.primary : colors.border.default,
          borderRadius: '24px',
          transition: `background-color ${transition.normal}`,
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <span
          style={{
            position: 'absolute',
            width: '18px',
            height: '18px',
            top: '3px',
            left: checked ? '23px' : '3px',
            backgroundColor: '#fff',
            borderRadius: '50%',
            transition: `left ${transition.normal}`,
          }}
        />
      </span>
    </label>
  );

  if (!label) return <div style={style}>{toggle}</div>;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], ...style }}>
      {labelPosition === 'left' && <span style={{ fontSize: fontSize.base }}>{label}</span>}
      {toggle}
      {labelPosition === 'right' && <span style={{ fontSize: fontSize.base }}>{label}</span>}
    </div>
  );
}

// ============================================================================
// FileUpload
// ============================================================================

interface FileComponentProps {
  props: FileProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
}

export function FileComponent({ props, style, componentState, onDispatch }: FileComponentProps) {
  const uid = useId();
  const { name, label, accept, multiple, disabled, helperText, required } = props;
  const stateError = componentState?.error as string | undefined;
  const displayError = stateError ?? (props as any).error;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      const fileList = files ? Array.from(files).map((f) => ({ name: f.name, size: f.size, type: f.type })) : [];
      const err = validateRequired(fileList.length > 0, required, label);
      onDispatch?.(fileList, err);
    },
    [required, label, onDispatch],
  );

  return (
    <FieldWrapper label={label} htmlFor={uid} error={displayError} helperText={helperText} required={required}>
      <input
        id={uid}
        type="file"
        name={name}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        required={required}
        onChange={handleChange}
        aria-invalid={!!displayError}
        style={{ fontSize: fontSize.base, cursor: disabled ? 'not-allowed' : 'pointer', ...style }}
      />
    </FieldWrapper>
  );
}

// ============================================================================
// Button
// ============================================================================

interface ButtonComponentProps {
  props: ButtonProps;
  style?: CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function ButtonComponent({ props, style, onClick }: ButtonComponentProps) {
  const { label, variant = 'primary', size = 'medium', disabled, loading, fullWidth, buttonType = 'button' } = props;

  return (
    <button
      type={buttonType}
      onClick={onClick}
      disabled={disabled || loading}
      style={{
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        borderRadius: radius.sm,
        fontWeight: fw.medium,
        transition: `opacity ${transition.fast}`,
        opacity: disabled ? 0.6 : 1,
        width: fullWidth ? '100%' : undefined,
        ...buttonVariants[variant],
        ...buttonSizes[size],
        ...style,
      }}
    >
      {loading ? '⏳ ' : ''}
      {label}
    </button>
  );
}

// ============================================================================
// Form wrapper with validation-on-submit
// ============================================================================

interface FormComponentProps {
  props?: FormProps;
  style?: CSSProperties;
  children?: ReactNode;
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
}

export function FormComponent({ props, style, children, onSubmit }: FormComponentProps) {
  const [submitAttempted, setSubmitAttempted] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitAttempted(true);
    // The native form validation will fire via required/pattern attributes.
    // We call the external handler to allow the canvas context to process the event.
    onSubmit?.(e);
  }

  return (
    <form
      method={props?.method ?? 'POST'}
      noValidate={props?.noValidate ?? false}
      data-submit-attempted={submitAttempted}
      onSubmit={handleSubmit}
      style={{ display: 'flex', flexDirection: 'column', gap: spacing[4], ...style }}
    >
      {children}
    </form>
  );
}

// ============================================================================
// Legacy compatibility aliases
// (ComponentRenderer uses these names for input/textarea)
// ============================================================================

/** General InputComponent — routes to TextInput or NumberInput based on inputType */
export function InputComponent({
  props,
  style,
  componentState,
  onDispatch,
  onFocus,
  onBlur,
}: {
  props: FormFieldProps;
  style?: CSSProperties;
  componentState?: ComponentState;
  onDispatch?: ChangeDispatch;
  onFocus?: (e: React.FocusEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
}) {
  if (props.inputType === 'number') {
    return (
      <NumberInputComponent
        props={props}
        style={style}
        componentState={componentState}
        onDispatch={onDispatch}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    );
  }
  if (props.inputType === 'date') {
    return (
      <DatePickerComponent
        props={props as any}
        style={style}
        componentState={componentState}
        onDispatch={onDispatch}
      />
    );
  }
  return (
    <TextInputComponent
      props={props}
      style={style}
      componentState={componentState}
      onDispatch={onDispatch}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  );
}
