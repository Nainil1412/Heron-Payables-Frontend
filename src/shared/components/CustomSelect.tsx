import React, {
  Children,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

type Choice = { value: string; label: string; disabled: boolean };
function text(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (isValidElement<{ children?: React.ReactNode }>(node))
    return text(node.props.children);
  return Children.toArray(node).map(text).join("");
}
function choices(
  children: React.ReactNode,
  inheritedDisabled = false,
): Choice[] {
  return Children.toArray(children).flatMap((node) => {
    if (
      !isValidElement<
        React.OptionHTMLAttributes<HTMLOptionElement> & {
          children?: React.ReactNode;
        }
      >(node)
    )
      return [];
    if (node.type === "option")
      return [
        {
          value: String(node.props.value ?? text(node.props.children)),
          label: text(node.props.children),
          disabled: inheritedDisabled || !!node.props.disabled,
        },
      ];
    return choices(
      node.props.children,
      inheritedDisabled || !!node.props.disabled,
    );
  });
}

/** Shared controlled select: native element is form-only; all interaction uses the themed listbox. */
export function CustomSelect({
  children,
  id: providedId,
  value,
  defaultValue,
  onChange,
  className,
  disabled,
  multiple,
  required,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const native = useRef<HTMLSelectElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
    maxHeight: 280,
  });
  const [internal, setInternal] = useState(
    defaultValue ?? (multiple ? [] : ""),
  );
  const options = choices(children);
  const selectedValue = value ?? internal;
  const selected = new Set(
    (Array.isArray(selectedValue) ? selectedValue : [selectedValue]).map(
      String,
    ),
  );
  const selectedLabels = options
    .filter((option) => selected.has(option.value))
    .map((option) => option.label);
  const search = useRef({ value: "", time: 0 });
  function show() {
    if (disabled || !trigger.current) return;
    const rect = trigger.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const useBelow = below >= 180 || below >= above;
    const height = Math.min(280, useBelow ? below : above);
    setPosition({
      left: Math.max(
        8,
        Math.min(rect.left, window.innerWidth - rect.width - 8),
      ),
      width: Math.min(rect.width, window.innerWidth - 16),
      top: useBelow
        ? rect.bottom + 6
        : Math.max(
            8,
            rect.top - Math.min(height, options.length * 44 + 12) - 6,
          ),
      maxHeight: Math.max(90, height),
    });
    setActive(
      Math.max(
        0,
        options.findIndex(
          (option) => selected.has(option.value) && !option.disabled,
        ),
      ),
    );
    setOpen(true);
  }
  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled || !native.current) return;
    const next = multiple
      ? selected.has(option.value)
        ? [...selected].filter((item) => item !== option.value)
        : [...selected, option.value]
      : option.value;
    const nextSet = new Set(Array.isArray(next) ? next : [next]);
    for (const item of native.current.options)
      item.selected = nextSet.has(item.value);
    setInternal(next);
    onChange?.({
      target: native.current,
      currentTarget: native.current,
    } as React.ChangeEvent<HTMLSelectElement>);
    if (!multiple) setOpen(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (
        !trigger.current?.contains(event.target as Node) &&
        !menu.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    const close = () => setOpen(false);
    const scroll = (event: Event) => {
      if (!menu.current?.contains(event.target as Node)) show();
    };
    document.addEventListener("pointerdown", dismiss);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", scroll, true);
    };
  }, [open]);
  useEffect(() => {
    const container = menu.current;
    const item = container?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!open || !container || !item) return;
    if (item.offsetTop < container.scrollTop) container.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > container.scrollTop + container.clientHeight)
      container.scrollTop = item.offsetTop + item.offsetHeight - container.clientHeight;
  }, [open, active]);
  return (
    <div className={`custom-select ${className || ""}`}>
      <select
        {...props}
        id={`${id}-native`}
        data-select-trigger={id}
        ref={native}
        value={selectedValue}
        onChange={onChange}
        multiple={multiple}
        required={required}
        disabled={disabled}
        hidden
        aria-hidden="true"
        aria-label={undefined}
        aria-labelledby={undefined}
        aria-describedby={undefined}
        tabIndex={-1}
      >
        {children}
      </select>
      <button
        id={id}
        ref={trigger}
        type="button"
        role="combobox"
        aria-label={props["aria-label"]}
        aria-invalid={props["aria-invalid"]}
        aria-describedby={props["aria-describedby"]}
        aria-labelledby={props["aria-labelledby"]}
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-haspopup="listbox"
        aria-required={required}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        disabled={disabled}
        className="custom-select-trigger"
        onClick={() => (open ? setOpen(false) : show())}
        onBlur={(event) => {
          if (!menu.current?.contains(event.relatedTarget as Node))
            setOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" || event.key === "Tab") {
            if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); }
            setOpen(false);
            return;
          }
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            if (!open) {
              show();
              return;
            }
            const direction =
              event.key === "ArrowUp" || event.key === "End" ? -1 : 1;
            let next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? options.length - 1
                  : (active + direction + options.length) % options.length;
            for (
              let attempts = 0;
              attempts < options.length && options[next]?.disabled;
              attempts++
            )
              next = (next + direction + options.length) % options.length;
            setActive(next);
            return;
          }
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (open) choose(active);
            else show();
            return;
          }
          if (
            event.key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
          ) {
            event.preventDefault();
            const now = Date.now();
            search.current.value =
              now - search.current.time > 700
                ? event.key
                : search.current.value + event.key;
            search.current.time = now;
            const match = options.findIndex(
              (option) =>
                !option.disabled &&
                option.label
                  .toLowerCase()
                  .startsWith(search.current.value.toLowerCase()),
            );
            if (!open) show();
            if (match >= 0) setActive(match);
          }
        }}
      >
        <span>
          {selectedLabels.length
            ? selectedLabels.join(", ")
            : "Select an option"}
        </span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div
            ref={menu}
            id={`${id}-listbox`}
            role="listbox"
            aria-label={
              props["aria-label"] ||
              trigger.current?.labels?.[0]?.textContent ||
              "Options"
            }
            aria-multiselectable={multiple || undefined}
            className="custom-select-menu"
            style={position}
            onPointerDown={(event) => event.preventDefault()}
          >
            {options.map((option, index) => (
              <div
                id={`${id}-option-${index}`}
                key={`${option.value}-${index}`}
                role="option"
                aria-selected={selected.has(option.value)}
                aria-disabled={option.disabled || undefined}
                data-value={option.value}
                data-index={index}
                className={`custom-select-option ${active === index ? "is-active" : ""}`}
                onPointerMove={() => {
                  if (!option.disabled) setActive(index);
                }}
                onClick={() => choose(index)}
              >
                <span>{option.label}</span>
                {selected.has(option.value) && (
                  <Check size={16} aria-hidden="true" />
                )}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
