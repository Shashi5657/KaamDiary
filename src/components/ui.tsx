"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";

const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  plain: "border border-line bg-sheet text-ink hover:bg-page",
  danger: "bg-danger text-white hover:brightness-90",
};

export function Button({
  variant = "plain",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-box px-4 text-[15px] font-semibold transition-colors disabled:opacity-45 ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function IconButton({ label, className = "", ...props }: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-soft transition-colors hover:bg-page hover:text-ink ${className}`}
    />
  );
}

/** Two choices side by side, such as Short term / Long term. Radio buttons underneath, so arrow keys work. */
export function Choice<Value extends string>({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string;
  name: string;
  value: Value;
  /** The value, its name, and how many there are, if that helps to choose. */
  options: readonly (readonly [value: Value, name: string, amount?: number])[];
  onChange: (value: Value) => void;
}) {
  return (
    <fieldset className="inline-flex rounded-box bg-line/70 p-1 whitespace-nowrap">
      <legend className="sr-only">{label}</legend>
      {options.map(([option, text, amount]) => (
        <label
          key={option}
          className="cursor-pointer rounded-[7px] px-3 py-1.5 text-sm leading-5 font-medium text-soft transition-colors has-checked:bg-sheet has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand"
        >
          <input
            type="radio"
            className="sr-only"
            name={name}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          {text}
          {!!amount && <span className="ml-1.5 font-normal tabular-nums">{amount}</span>}
        </label>
      ))}
    </fieldset>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-box bg-danger-tint px-3 py-2 text-sm text-danger">
      {children}
    </p>
  );
}

export function Dialog({
  title,
  wide = false,
  onClose,
  children,
}: {
  title: string;
  wide?: boolean;
  /** Called for Escape, the X and a click outside. The parent decides whether to really close. */
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      // The browser puts the focus on the first button (the X). Move it to the box people type in.
      const box = dialog.querySelector<HTMLInputElement | HTMLTextAreaElement>("[data-autofocus]");
      box?.focus();
      box?.setSelectionRange(box.value.length, box.value.length);
    }
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault(); // some browsers force-close on a second Escape, which would lose text
        onClose();
      }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className={`m-auto w-[calc(100%-1.5rem)] ${wide ? "max-w-3xl" : "max-w-md"} max-h-[calc(100dvh-1.5rem)] overflow-hidden rounded-2xl bg-sheet p-0 text-ink shadow-xl open:flex`}
    >
      <div className="flex min-h-0 w-full flex-col">
        <header className="flex items-center justify-between gap-3 py-3 pr-3 pl-5">
          <h2 className="text-lg font-semibold">{title}</h2>
          <IconButton label="Close" onClick={onClose}>
            <X size={20} />
          </IconButton>
        </header>
        {children}
      </div>
    </dialog>
  );
}
