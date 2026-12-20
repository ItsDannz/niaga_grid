import type { ComponentProps, ReactNode } from 'react';
import { Input } from './input';
import { Label } from './label';
import { Select } from './select';
import { Textarea } from './textarea';

interface FormFieldProps extends ComponentProps<'input'> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
}

export function FormField({ id, label, hint, error, ...inputProps }: FormFieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} required={inputProps.required}>
        {label}
      </Label>
      <Input id={id} invalid={Boolean(error)} aria-describedby={describedBy} {...inputProps} />
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs font-medium text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface FormTextareaProps extends ComponentProps<'textarea'> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
}

export function FormTextarea({ id, label, hint, error, ...textareaProps }: FormTextareaProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} required={textareaProps.required}>
        {label}
      </Label>
      <Textarea id={id} invalid={Boolean(error)} aria-describedby={describedBy} {...textareaProps} />
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs font-medium text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface FormSelectProps extends ComponentProps<'select'> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function FormSelect({ id, label, hint, error, children, ...selectProps }: FormSelectProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} required={selectProps.required}>
        {label}
      </Label>
      <Select id={id} invalid={Boolean(error)} aria-describedby={describedBy} {...selectProps}>
        {children}
      </Select>
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs font-medium text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
