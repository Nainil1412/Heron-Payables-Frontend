import React, { useState, useId, type ReactNode } from 'react';
import { ErrorBox } from './feedback';
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {React.cloneElement(children as React.ReactElement<any>, {
        id,
        'aria-describedby': hint ? id + '-hint' : undefined,
      })}
      {hint && <small id={id + '-hint'}>{hint}</small>}
    </div>
  );
}

export function Form({ children, onSubmit, ...props }: React.FormHTMLAttributes<HTMLFormElement>) {
  const [validationError, setValidationError] = useState('');
  return (
    <form
      {...props}
      noValidate
      onSubmit={(event) => {
        setValidationError('');
        for (const element of Array.from(event.currentTarget.elements)) {
          if (
            !(
              element instanceof HTMLInputElement ||
              element instanceof HTMLSelectElement ||
              element instanceof HTMLTextAreaElement
            ) ||
            element.disabled
          )
            continue;
          const label = element.labels?.[0]?.textContent?.trim() || 'This field';
          let error = '';
          if (element.required && !element.value.trim()) error = label + ' is required.';
          else if (
            element instanceof HTMLInputElement &&
            element.type === 'email' &&
            element.value &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(element.value)
          )
            error = 'Enter a valid email address.';
          else if (
            (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) &&
            element.value &&
            element.minLength > 0 &&
            element.value.length < element.minLength
          )
            error = label + ' must contain at least ' + element.minLength + ' characters.';
          else if (!element.validity.valid)
            error = 'Enter a valid value for ' + label.toLowerCase() + '.';
          if (error) {
            event.preventDefault();
            element.setAttribute('aria-invalid', 'true');
            setValidationError(error);
            element.focus();
            return;
          }
          element.removeAttribute('aria-invalid');
        }
        onSubmit?.(event);
      }}
    >
      <ErrorBox error={validationError} />
      {children}
    </form>
  );
}
