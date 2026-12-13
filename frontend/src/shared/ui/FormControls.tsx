import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export interface TextInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: React.ReactNode;
  error?: string;
  hint?: string;
  describedBy?: string;
  errorId?: string;
  errorTestId?: string;
  wrapperClassName?: string;
  labelClassName?: string;
  srOnlyLabel?: boolean;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  (
    {
      id,
      label,
      error,
      hint,
      describedBy,
      errorId,
      errorTestId,
      required,
      wrapperClassName = '',
      labelClassName = '',
      srOnlyLabel = false,
      className = '',
      ...rest
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const resolvedErrorId = errorId ?? `${inputId}-error`;
    const resolvedHintId = `${inputId}-hint`;

    const describedByParts: string[] = [];
    if (error) describedByParts.push(resolvedErrorId);
    if (hint) describedByParts.push(resolvedHintId);
    if (describedBy) describedByParts.push(describedBy);
    const ariaDescribedBy =
      describedByParts.length > 0 ? describedByParts.join(' ') : undefined;

    return (
      <div className={wrapperClassName}>
        <label
          htmlFor={inputId}
          className={
            srOnlyLabel
              ? 'sr-only'
              : `block text-[13.5px] font-semibold text-ink ${labelClassName}`
          }
        >
          {label}
          {required && (
            <>
              {' '}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </>
          )}
        </label>
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-required={required ? 'true' : rest['aria-required']}
          aria-invalid={error ? true : rest['aria-invalid']}
          aria-describedby={ariaDescribedBy}
          className={`${srOnlyLabel ? '' : 'mt-1.5 '}min-h-[46px] w-full rounded-control border bg-canvas/60 px-4 py-2 text-[16px] font-normal text-ink placeholder:text-muted transition focus:bg-surface focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-[14.5px] ${
            error
              ? 'border-danger focus:border-danger'
              : 'border-border-strong focus:border-primary'
          } ${className}`}
          {...rest}
        />
        {hint && !error && (
          <p id={resolvedHintId} className="mt-1 text-[12.5px] text-muted">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={resolvedErrorId}
            role="alert"
            data-testid={errorTestId}
            className="mt-1 text-[12.5px] font-medium text-danger"
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);
TextInput.displayName = 'TextInput';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectInputProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: React.ReactNode;
  options?: ReadonlyArray<SelectOption>;
  error?: string;
  hint?: string;
  describedBy?: string;
  errorId?: string;
  wrapperClassName?: string;
  labelClassName?: string;
  srOnlyLabel?: boolean;
}

export const SelectInput = React.forwardRef<HTMLSelectElement, SelectInputProps>(
  (
    {
      id,
      label,
      options,
      children,
      error,
      hint,
      describedBy,
      errorId,
      required,
      wrapperClassName = '',
      labelClassName = '',
      srOnlyLabel = false,
      className = '',
      ...rest
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const resolvedErrorId = errorId ?? `${selectId}-error`;
    const resolvedHintId = `${selectId}-hint`;

    const describedByParts: string[] = [];
    if (error) describedByParts.push(resolvedErrorId);
    if (hint) describedByParts.push(resolvedHintId);
    if (describedBy) describedByParts.push(describedBy);
    const ariaDescribedBy =
      describedByParts.length > 0 ? describedByParts.join(' ') : undefined;

    return (
      <div className={wrapperClassName}>
        <label
          htmlFor={selectId}
          className={
            srOnlyLabel
              ? 'sr-only'
              : `block text-[13.5px] font-semibold text-ink ${labelClassName}`
          }
        >
          {label}
          {required && (
            <>
              {' '}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </>
          )}
        </label>
        <div className={`relative ${srOnlyLabel ? '' : 'mt-1.5'}`}>
          <select
            ref={ref}
            id={selectId}
            required={required}
            aria-required={required ? 'true' : rest['aria-required']}
            aria-invalid={error ? true : rest['aria-invalid']}
            aria-describedby={ariaDescribedBy}
            className={`min-h-[44px] w-full appearance-none rounded-control-sm border bg-surface py-2 pl-3.5 pr-9 text-[16px] font-semibold text-ink transition focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-[13.5px] ${
              error
                ? 'border-danger focus:border-danger'
                : 'border-border-strong hover:border-ink focus:border-primary'
            } ${className}`}
            {...rest}
          >
            {options
              ? options.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                  >
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
        </div>
        {hint && !error && (
          <p id={resolvedHintId} className="mt-1 text-[12.5px] text-muted">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={resolvedErrorId}
            role="alert"
            className="mt-1 text-[12.5px] font-medium text-danger"
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);
SelectInput.displayName = 'SelectInput';
