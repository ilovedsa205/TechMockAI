"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** While the QR waits to be scanned, re-read the order every few seconds so the page switches to the receipt by itself. */
export function StatusRefresher({ everyMs = 3000 }: { everyMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), everyMs);
    return () => window.clearInterval(timer);
  }, [router, everyMs]);

  return null;
}
