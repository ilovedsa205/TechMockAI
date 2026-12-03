"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Re-runs the server render of the current route so a failed region can load again. */
export function RetryButton({ className = "btn btn-secondary btn-sm mt-3" }: { className?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())} className={className}>
      {pending ? "Đang thử lại..." : "Thử lại"}
    </button>
  );
}
