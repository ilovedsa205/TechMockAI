import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SessionView } from "@/features/interview/session-view";
import { ErrorState } from "@/components/app/states";
import { api, ApiError } from "@/lib/api";
import type { InterviewState } from "@/types/interview";

export const metadata: Metadata = { title: "Phiên phỏng vấn" };

export default async function InterviewSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let state: InterviewState;

  try {
    state = await api<InterviewState>(`/interview/sessions/${encodeURIComponent(id)}`, { auth: true });
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();

    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  return <SessionView initial={state} />;
}
