"use client";

import { X } from "lucide-react";
import { useId, useRef } from "react";

/**
 * A history list kept out of the page until asked for. The row shows the title and a button; the list opens in a modal
 * over the page, which is dimmed and blurred behind it. The native <dialog> traps focus and Esc closes it; clicking
 * the dimmed area closes it too. The list scrolls inside the dialog, so every row stays reachable.
 */
export function ListDialog({
  title,
  count,
  buttonLabel = "Xem danh sách",
  children,
}: {
  title: string;
  count?: number;
  buttonLabel?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <div className="panel flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="font-medium">
          {title}
          {count !== undefined && <span className="num ml-1.5 text-sm font-normal text-muted-foreground">({count})</span>}
        </h2>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => ref.current?.showModal()}>{buttonLabel}</button>
      </div>

      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-3rem)] w-[calc(100%-2rem)] max-w-4xl flex-col overflow-hidden overscroll-contain rounded-xl border border-border bg-card p-0 text-foreground shadow-lg open:flex backdrop:bg-foreground/40 backdrop:backdrop-blur-sm"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
            {count !== undefined && <span className="num ml-1.5 text-sm font-normal text-muted-foreground">({count})</span>}
          </h2>
          <button type="button" aria-label="Đóng danh sách" className="btn btn-quiet btn-sm" onClick={() => ref.current?.close()}>
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
      </dialog>
    </>
  );
}
