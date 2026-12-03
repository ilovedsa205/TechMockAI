"use client";

import { useId, useLayoutEffect, useRef } from "react";

/**
 * Modal confirmation step built on the native <dialog>: focus is trapped, Esc cancels, and focus starts on
 * the cancel button so a destructive action is never one stray Enter away.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  pendingLabel,
  tone = "primary",
  pending = false,
  onConfirm,
  onCancel,
  cancelLabel = "Hủy",
  confirmDisabled = false,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  tone?: "primary" | "danger";
  pending?: boolean;
  onConfirm?: () => void;
  onCancel: () => void;
  cancelLabel?: string;
  confirmDisabled?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[34rem] overflow-y-auto overscroll-contain rounded-xl border border-border bg-card p-0 text-foreground shadow-lg backdrop:bg-foreground/40"
    >
      {open && (
        <div className="space-y-4 p-6">
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          <div className="space-y-3 text-sm leading-6">{children}</div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" className="btn btn-secondary" disabled={pending} onClick={onCancel}>{cancelLabel}</button>
            {onConfirm && confirmLabel && (
              <button
                type="button"
                className={`btn ${tone === "danger" ? "btn-danger" : "btn-primary"}`}
                disabled={pending || confirmDisabled}
                onClick={onConfirm}
              >
                {pending ? (pendingLabel ?? "Đang xử lý...") : confirmLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
