import React, { createContext, useContext, useState, useId, type ReactNode } from "react";

type Validation = { errors: Record<string, string>; clear: (id: string) => void };
const ValidationContext = createContext<Validation | null>(null);

export function Field({ label, children, hint, error: providedError }: {
  label: string;
  children: ReactNode;
  hint?: string;
  error?: string;
}) {
  const id = useId();
  const validation = useContext(ValidationContext);
  const child = children as React.ReactElement<React.InputHTMLAttributes<HTMLInputElement>>;
  const error = providedError || validation?.errors[id];
  const description = [hint && id + "-hint", error && id + "-error"].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {React.cloneElement(child, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": description,
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
          validation?.clear(id);
          child.props.onChange?.(event);
        },
        onInput: (event: React.InputEvent<HTMLInputElement>) => {
          validation?.clear(id);
          child.props.onInput?.(event);
        },
      })}
      {hint && <small id={id + "-hint"}>{hint}</small>}
      {error && <small id={id + "-error"} className="field-error" role="alert">{error}</small>}
    </div>
  );
}

type FormProps = React.FormHTMLAttributes<HTMLFormElement> & { onValidationError?: () => void };
export function Form({ children, onSubmit, onValidationError, ...props }: FormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const clear = (id: string) => setErrors(current => {
    if (!current[id]) return current;
    const next = { ...current };
    delete next[id];
    return next;
  });
  return (
    <ValidationContext.Provider value={{ errors, clear }}>
      <form
        {...props}
        noValidate
        onInvalidCapture={(event) => {
          event.preventDefault();
          props.onInvalidCapture?.(event);
        }}
        onSubmit={(event) => {
          setErrors({});
          for (const element of Array.from(event.currentTarget.elements)) {
            if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) || element.disabled)
              continue;
            const trigger = element instanceof HTMLSelectElement && element.dataset.selectTrigger
              ? document.getElementById(element.dataset.selectTrigger) as HTMLButtonElement | null : null;
            const label = trigger?.labels?.[0]?.textContent?.trim() || element.labels?.[0]?.textContent?.trim() || "This field";
            let error = "";
            if (element.required && !element.value.trim()) error = label + " is required.";
            else if (element instanceof HTMLInputElement && element.type === "email" && element.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(element.value))
              error = "Enter a valid email address.";
            else if ((element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) && element.value && element.minLength > 0 && element.value.length < element.minLength)
              error = label + " must contain at least " + element.minLength + " characters.";
            else if (!element.validity.valid) error = "Enter a valid value for " + label.toLowerCase() + ".";
            if (error) {
              event.preventDefault();
              onValidationError?.();
              const control = trigger || element;
              setErrors({ [control.id]: error });
              control.focus();
              return;
            }
          }
          onSubmit?.(event);
        }}
      >{children}</form>
    </ValidationContext.Provider>
  );
}
