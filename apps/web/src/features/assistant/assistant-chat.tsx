"use client";

import { useState } from "react";

import { askAssistantAction, type AssistantAnswer } from "./actions";

const SUGGESTIONS = [
  "Một phiên phỏng vấn gồm những bước nào?",
  "Điểm được tính như thế nào?",
  "Hết lượt phỏng vấn thì sao?",
  "Hỗ trợ những ngôn ngữ lập trình nào?",
  "Tôi nên dùng CV hay phiếu khảo sát?",
];

type Exchange =
  | { question: string; status: "pending" }
  | { question: string; status: "answered"; answer: AssistantAnswer }
  | { question: string; status: "failed"; error: string };

/** Ask how TechMock AI works. Answers come from the project document, not from general knowledge. */
export function AssistantChat() {
  const [question, setQuestion] = useState("");
  const [exchange, setExchange] = useState<Exchange | null>(null);
  const busy = exchange?.status === "pending";

  async function ask(text: string) {
    const trimmed = text.trim();

    if (!trimmed || busy) return;

    setExchange({ question: trimmed, status: "pending" });
    const outcome = await askAssistantAction(trimmed);
    if (!outcome.ok) {
      setExchange({ question: trimmed, status: "failed", error: outcome.error });
      return;
    }

    setExchange({ question: trimmed, status: "answered", answer: outcome.value });
    setQuestion("");
  }

  return (
    <div className="space-y-6">
      <form
        className="panel space-y-3 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void ask(question);
        }}
      >
        <div>
          <label htmlFor="assistant-question" className="field-label">Câu hỏi của bạn</label>
          <textarea
            id="assistant-question"
            className="field min-h-24"
            maxLength={500}
            value={question}
            disabled={busy}
            placeholder="Ví dụ: Gợi ý trong phiên được dùng tối đa mấy lần?"
            onChange={(event) => setQuestion(event.target.value)}
          />
          <p className="mt-1 text-xs text-muted-foreground num">{question.length}/500</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-primary" disabled={busy || question.trim() === ""}>
            {busy ? "Đang trả lời..." : "Hỏi"}
          </button>
          {SUGGESTIONS.map((text) => (
            <button key={text} type="button" className="btn btn-secondary" disabled={busy} onClick={() => void ask(text)}>
              {text}
            </button>
          ))}
        </div>
      </form>

      {exchange && (
        <article className="panel space-y-3 p-5" aria-label="Câu hỏi mới nhất" aria-busy={busy}>
          <h2 className="text-base font-semibold wrap-break-word">{exchange.question}</h2>
          {exchange.status === "pending" && <p role="status" className="text-sm text-muted-foreground">Đang tìm câu trả lời...</p>}
          {exchange.status === "failed" && <p role="alert" className="text-sm text-destructive">{exchange.error}</p>}
          {exchange.status === "answered" && (
            <>
              <p className="whitespace-pre-line wrap-break-word text-sm leading-relaxed">{exchange.answer.answer}</p>
              {exchange.answer.source === "LOCAL" && (
                <p role="note" className="text-xs text-muted-foreground">
                  {exchange.answer.aiError ? `AI ngoài chưa sẵn sàng (${exchange.answer.aiError}). ` : ""}
                  Câu trả lời được tra từ ngân hàng kiến thức và tài liệu hệ thống của TechMock, không phải do mô hình AI viết. Nếu chưa đúng ý, hãy hỏi lại bằng từ khóa cụ thể hơn.
                </p>
              )}
              {exchange.answer.related && (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="text-xs text-muted-foreground">Câu hỏi liên quan, bấm để xem câu trả lời riêng:</p>
                  <div className="flex flex-wrap gap-2">
                    {exchange.answer.related.map((text) => (
                      <button key={text} type="button" className="btn btn-secondary btn-sm text-left" onClick={() => void ask(text)}>
                        {text}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </article>
      )}
    </div>
  );
}
