"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

interface ToastItem {
  id: number;
  type: "success" | "error";
  message: string;
}

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface AdminUIContextValue {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
  };
  confirmAction: (options: ConfirmOptions) => Promise<boolean>;
}

const AdminUIContext = createContext<AdminUIContextValue | null>(null);

export function AdminUIProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);

  const pushToast = useCallback((type: "success" | "error", message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts([{ id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const toast = React.useMemo(
    () => ({
      success: (message: string) => pushToast("success", message),
      error: (message: string) => pushToast("error", message),
    }),
    [pushToast]
  );

  const confirmAction = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const closeConfirm = useCallback(
    (result: boolean) => {
      if (confirmState) {
        confirmState.resolve(result);
        setConfirmState(null);
      }
    },
    [confirmState]
  );

  useEffect(() => {
    if (!confirmState) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeConfirm(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [confirmState, closeConfirm]);

  return (
    <AdminUIContext.Provider value={{ toast, confirmAction }}>
      {children}

      {/* Visible Action Confirmation Popup — centered, crisp & unmistakable */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-xs"
          onClick={() => setToasts([])}
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 text-center shadow-2xl sm:p-6"
            >
              <div
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
                  t.type === "success"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-600"
                }`}
              >
                {t.type === "success" ? (
                  <CheckCircle2 className="h-6 w-6" />
                ) : (
                  <AlertCircle className="h-6 w-6" />
                )}
              </div>
              <h3 className="mt-4 text-base font-bold text-zinc-950">
                {t.type === "success" ? "Action confirmée" : "Action impossible"}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{t.message}</p>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-zinc-800"
              >
                OK
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Clean Centered Confirm Modal */}
      {confirmState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl sm:p-6">
            <h3 className="text-base font-bold text-zinc-950">
              {confirmState.options.title}
            </h3>
            {confirmState.options.description && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                {confirmState.options.description}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => closeConfirm(false)}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                {confirmState.options.cancelLabel || "Annuler"}
              </button>
              <button
                type="button"
                onClick={() => closeConfirm(true)}
                className={`rounded-xl px-4 py-2 text-xs font-bold text-white transition ${
                  confirmState.options.danger
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-zinc-950 hover:bg-zinc-800"
                }`}
              >
                {confirmState.options.confirmLabel || "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminUIContext.Provider>
  );
}

export function useAdminUI() {
  const ctx = useContext(AdminUIContext);
  if (!ctx) {
    throw new Error("useAdminUI must be used inside AdminUIProvider");
  }
  return ctx;
}
