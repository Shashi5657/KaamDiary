"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { useVoice } from "@/lib/use-voice";

export type VoiceFieldHandle = {
  /** Stops listening and returns the full text, with any words still being heard. */
  finish: () => string;
  focus: () => void;
};

/** A text box you can type in or talk to. Every add and edit box in the app uses this one. */
export function VoiceField({
  ref,
  label,
  value,
  onChange,
  onEnter,
  placeholder,
  autoFocus = false,
  className = "",
  inline = false,
  actions,
  children,
}: {
  ref?: Ref<VoiceFieldHandle>;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** If given, Enter calls this and Shift+Enter makes a new line. */
  onEnter?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
  /** One line on a wide screen: everything sits beside the text instead of under it. */
  inline?: boolean;
  /** The buttons after the mic, such as Add. */
  actions?: ReactNode;
  /** More fields, shown before the mic. */
  children?: ReactNode;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const text = useRef(value);
  const caret = useRef<number | null>(null); // null = the end
  useEffect(() => {
    text.current = value;
  }, [value]);

  function insert(phrase: string) {
    const at = Math.min(caret.current ?? text.current.length, text.current.length);
    const before = text.current.slice(0, at);
    const after = text.current.slice(at);
    const spoken = (before && !/\s$/.test(before) ? " " : "") + phrase + (after && !/^\s/.test(after) ? " " : "");
    text.current = before + spoken + after;
    caret.current = after ? at + spoken.length : null;
    onChange(text.current);
    const position = at + spoken.length;
    requestAnimationFrame(() => {
      if (document.activeElement === box.current) box.current?.setSelectionRange(position, position);
    });
  }

  const voice = useVoice(insert);

  useImperativeHandle(ref, () => ({
    finish() {
      const rest = voice.flush();
      if (rest) insert(rest);
      return text.current;
    },
    focus: () => box.current?.focus(),
  }));

  useEffect(() => {
    if (!autoFocus || !box.current) return;
    box.current.focus();
    box.current.setSelectionRange(box.current.value.length, box.current.value.length);
  }, [autoFocus]);

  const mic = (
    <button
      type="button"
      aria-label={voice.listening ? `Stop voice typing: ${label}` : `Voice typing: ${label}`}
      title={voice.listening ? "Stop listening" : "Speak instead of typing"}
      aria-pressed={voice.listening}
      onClick={voice.toggle}
      className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors ${
        voice.listening ? "bg-danger text-white" : "text-soft hover:bg-brand-tint hover:text-brand-dark"
      }`}
    >
      {voice.listening ? <Square size={15} fill="currentColor" /> : <Mic size={19} />}
    </button>
  );

  return (
    <div className="flex min-h-0 flex-col rounded-xl border border-line bg-sheet transition-shadow has-[textarea:focus]:border-brand has-[textarea:focus]:shadow-[0_0_0_3px_var(--color-brand-tint)]">
      <div className={`flex min-h-0 items-end ${inline ? "max-sm:flex-wrap" : ""}`}>
        <textarea
          ref={box}
          rows={1}
          data-autofocus={autoFocus || undefined}
          aria-label={label}
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            text.current = e.target.value;
            caret.current = e.target.selectionStart;
            onChange(e.target.value);
          }}
          onSelect={(e) => (caret.current = e.currentTarget.selectionStart)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || !onEnter || e.nativeEvent.isComposing) return;
            e.preventDefault();
            onEnter();
          }}
          className={`min-w-0 flex-1 bg-transparent ${inline ? "max-sm:basis-full max-sm:pb-1" : ""} px-4 py-3.5 text-[15px] leading-6 outline-none placeholder:text-soft ${className}`}
        />
        {inline && (
          <div className="flex shrink-0 items-center gap-1 p-1.5 max-sm:w-full">
            {children && <div className="max-sm:mr-auto">{children}</div>}
            {mic}
            {actions}
          </div>
        )}
      </div>
      {voice.listening && (
        <p className="flex items-start gap-2 px-4 pb-3 text-sm text-soft">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-danger motion-safe:animate-pulse" />
          <span className="min-w-0 wrap-anywhere">
            {voice.interim ||
              (voice.quiet
                ? "Still listening, but no words yet. Check your microphone, or try Chrome."
                : "Listening… speak now")}
          </span>
        </p>
      )}
      {voice.error && (
        <p role="alert" className="px-4 pb-3 text-sm text-danger">
          {voice.error}
        </p>
      )}
      {!inline && (
        <div className="flex flex-wrap items-center gap-1.5 px-2 pb-2">
          {children}
          <div className="ml-auto flex shrink-0 gap-1.5">
            {mic}
            {actions}
          </div>
        </div>
      )}
    </div>
  );
}
