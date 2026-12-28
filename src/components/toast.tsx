"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type Toast = { text: string; undo?: () => void };

const ToastContext = createContext<(toast: Toast) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback((next: Toast) => setToast(next), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-4">
        {toast && (
          <div className="pointer-events-auto flex min-h-11 items-center gap-4 rounded-box bg-ink px-4 py-2 text-[15px] text-white shadow-lg">
            {toast.text}
            {toast.undo && (
              <button
                type="button"
                className="font-semibold text-[#8fdcc6] underline-offset-2 hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
