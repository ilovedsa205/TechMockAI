"use client";

import { useActionState, useState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import { statusLabels, type FeedbackStatus } from "@/features/feedback/types";

import { handleFeedbackAction, type HandleFeedbackState } from "./actions";

/** Mirrors the transitions the API accepts; the API remains the authority. */
const nextStatuses: Record<FeedbackStatus, FeedbackStatus[]> = {
  OPEN: ["IN_PROGRESS", "RESOLVED", "REJECTED"],
  IN_PROGRESS: ["IN_PROGRESS", "RESOLVED", "REJECTED"],
  RESOLVED: ["IN_PROGRESS"],
  REJECTED: ["IN_PROGRESS"],
};

const initialState: HandleFeedbackState = { revision: 0 };

function Fields({
  id,
  revision,
  status,
  resolutionResult,
  pending,
  resolutionError,
}: {
  id: string;
  revision: number;
  status: FeedbackStatus;
  resolutionResult: string | null;
  pending: boolean;
  resolutionError?: string;
}) {
  const options = nextStatuses[status];
  const reopening = status === "RESOLVED" || status === "REJECTED";
  const [next, setNext] = useState<FeedbackStatus>(options[0]);
  const [note, setNote] = useState(resolutionResult ?? "");
  const finalState = next === "RESOLVED" || next === "REJECTED";

  return (
    <>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="expectedRevision" value={revision} />
      <div>
        <label htmlFor="handle-status" className="field-label">
          Trạng thái mới
        </label>
        <select
          id="handle-status"
          name="status"
          value={next}
          disabled={pending}
          onChange={(event) => setNext(event.target.value as FeedbackStatus)}
          className="field"
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {reopening && option === "IN_PROGRESS" ? "Mở lại, đang xử lý" : statusLabels[option]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="handle-note" className="field-label">
          Nội dung xử lý
        </label>
        <textarea
          id="handle-note"
          name="resolutionResult"
          rows={6}
          maxLength={4000}
          required={finalState}
          disabled={pending}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          aria-invalid={resolutionError ? true : undefined}
          aria-describedby="handle-note-hint"
          className="field"
        />
        {resolutionError ? (
          <p id="handle-note-hint" className="mt-1.5 text-sm text-destructive">
            {resolutionError}
          </p>
        ) : (
          <p id="handle-note-hint" className="field-hint">
            {finalState
              ? "Bắt buộc khi chọn Đã xử lý hoặc Không phù hợp. Người gửi sẽ thấy nội dung này."
              : "Có thể để trống khi đang xử lý."}
          </p>
        )}
      </div>
    </>
  );
}

export function HandleForm({
  id,
  revision,
  status,
  resolutionResult,
  version,
}: {
  id: string;
  revision: number;
  status: FeedbackStatus;
  resolutionResult: string | null;
  /** Changes whenever the stored item changes, so the fields restart from the fresh values. */
  version: string;
}) {
  const [state, action, pending] = useActionState(handleFeedbackAction, initialState);

  return (
    <form action={action} className="space-y-4" noValidate>
      <FormErrors errors={state.errors} />
      {state.saved && (
        <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">
          Đã lưu xử lý.
        </p>
      )}
      <Fields
        key={version}
        id={id}
        revision={revision}
        status={status}
        resolutionResult={resolutionResult}
        pending={pending}
        resolutionError={state.resolutionError}
      />
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Đang lưu..." : "Lưu xử lý"}
      </button>
    </form>
  );
}
