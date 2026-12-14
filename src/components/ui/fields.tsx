"use client";
import { useState } from "react";

export function Field({
  label,
  suffix,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; suffix?: string }) {
  return (
    <label className={`group block ${className}`}>
      <span className="label transition-colors group-focus-within:text-ink">{label}</span>
      <span className="relative flex items-baseline">
        <input className="field text-[17px]" {...props} />
        {suffix && <span className="pointer-events-none absolute right-0 bottom-2.5 text-[13px] text-muted">{suffix}</span>}
      </span>
    </label>
  );
}

export function TextArea({ label, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className="group block">
      <span className="label transition-colors group-focus-within:text-ink">{label}</span>
      <textarea className="field min-h-24 resize-y text-[16px] leading-relaxed" {...props} />
    </label>
  );
}

type Opt = { value: string; label: string; hint?: string; swatch?: string };
const norm = (o: string | Opt): Opt => (typeof o === "string" ? { value: o, label: o } : o);

/**
 * Typographic choice list. Options are plain words; the selected one is set in ink
 * with a small filled mark. No pills, no boxes.
 */
export function Choice({
  name,
  options,
  defaultValue,
  multiple = false,
  label,
  layout = "inline",
}: {
  name: string;
  options: readonly (string | Opt)[];
  defaultValue?: string | string[] | null;
  multiple?: boolean;
  label?: string;
  layout?: "inline" | "list";
}) {
  const initial = new Set(Array.isArray(defaultValue) ? defaultValue : defaultValue ? [defaultValue] : []);
  const [selected, setSelected] = useState(initial);
  const toggle = (v: string) =>
    setSelected((prev) => {
      if (!multiple) return prev.has(v) ? new Set() : new Set([v]);
      const next = new Set(prev);
      next.has(v) ? next.delete(v) : next.add(v);
      return next;
    });

  return (
    <fieldset>
      {label && <legend className="label mb-4">{label}</legend>}
      {[...selected].map((v) => (
        <input key={v} type="hidden" name={name} value={v} />
      ))}
      <div className={layout === "list" ? "grid gap-x-10 sm:grid-cols-2" : "flex flex-wrap gap-x-7 gap-y-3"}>
        {options.map(norm).map((o) => {
          const on = selected.has(o.value);
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => toggle(o.value)}
              aria-pressed={on}
              className={`group flex items-center gap-2.5 text-left transition-colors duration-300 ${
                layout === "list" ? "rule py-3.5" : "py-0.5"
              } ${on ? "text-ink" : "text-muted hover:text-ink-2"}`}
            >
              {o.swatch ? (
                <span
                  className={`size-4 shrink-0 rounded-full transition-transform duration-300 ${on ? "scale-110 ring-1 ring-ink ring-offset-2 ring-offset-paper" : ""}`}
                  style={{ background: o.swatch }}
                />
              ) : (
                <span
                  className={`size-1.5 shrink-0 rounded-full transition-all duration-300 ${on ? "bg-ink" : "bg-transparent shadow-[inset_0_0_0_1px_currentColor]"}`}
                />
              )}
              <span className={layout === "list" ? "flex flex-1 items-baseline justify-between gap-4" : ""}>
                <span className="text-[16px]">{o.label}</span>
                {o.hint && layout === "list" && <span className="text-[12.5px] text-muted">{o.hint}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Select({
  label,
  name,
  options,
  defaultValue,
  placeholder = "—",
}: {
  label: string;
  name: string;
  options: readonly string[];
  defaultValue?: string | null;
  placeholder?: string;
}) {
  return (
    <label className="group block">
      <span className="label transition-colors group-focus-within:text-ink">{label}</span>
      <span className="relative block">
        <select name={name} defaultValue={defaultValue ?? ""} className="field appearance-none pr-6 text-[17px]">
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <svg className="pointer-events-none absolute right-0 bottom-4 text-muted" width="10" height="6" viewBox="0 0 10 6" fill="none">
          <path d="M1 1l4 4 4-4" stroke="currentColor" />
        </svg>
      </span>
    </label>
  );
}

export function FormMessage({ state }: { state?: { error?: string; message?: string } }) {
  if (!state?.error && !state?.message) return null;
  return (
    <p role="status" className={`text-[13.5px] ${state.error ? "text-accent" : "text-ink-2"}`}>
      {state.error ?? state.message}
    </p>
  );
}
