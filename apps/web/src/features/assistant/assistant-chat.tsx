"use client";

import { Bot, SendHorizontal, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { askAssistantAction, type AssistantAnswer } from "./actions";

const SUGGESTIONS = [
  "Một phiên phỏng vấn gồm những bước nào?",
  "Điểm được tính như thế nào?",
  "Hết lượt phỏng vấn thì sao?",
  "Hỗ trợ những ngôn ngữ lập trình nào?",
  "Tôi nên dùng CV hay phiếu khảo sát?",
];

type Reply =
  | { status: "pending" }
  | { status: "answered"; answer: AssistantAnswer }
  | { status: "failed"; error: string };

type Exchange = { id: number; question: string; reply: Reply };

/** Local answers start with the section title on its own line; show it as a heading. */
function splitTitle(answer: string): { title: string | null; body: string } {
  const [first, ...rest] = answer.split("\n");

  return rest.length > 0 && first.length <= 80 && !/[.:;!?]$/.test(first) ? { title: first, body: rest.join("\n").trim() } : { title: null, body: answer };
}

/** Ask how TechMock AI works. Answers come from the project document and the knowledge bank, not from general knowledge. */
export function AssistantChat() {
  const [question, setQuestion] = useState("");
  const [thread, setThread] = useState<Exchange[]>([]);
  const nextId = useRef(1);
  const scroller = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  const busy = thread.some((item) => item.reply.status === "pending");
  const local = thread.some((item) => item.reply.status === "answered" && item.reply.answer.source === "LOCAL");

  // Bring the newest question to the top so a long answer is read from its start.
  useEffect(() => {
    const box = scroller.current;
    const last = latest.current;

    if (box && last) box.scrollTo({ top: box.scrollTop + last.getBoundingClientRect().top - box.getBoundingClientRect().top - 16, behavior: "smooth" });
  }, [thread]);

  async function ask(text: string) {
    const trimmed = text.trim();

    if (!trimmed || busy) return;

    const id = nextId.current++;
    const settle = (reply: Reply) => setThread((items) => items.map((item) => (item.id === id ? { ...item, reply } : item)));

    setThread((items) => [...items, { id, question: trimmed, reply: { status: "pending" } }]);
    setQuestion("");
    const outcome = await askAssistantAction(trimmed);

    settle(outcome.ok ? { status: "answered", answer: outcome.value } : { status: "failed", error: outcome.error });
  }

  return (
    <section aria-label="Trò chuyện với trợ lý" className="panel flex h-[min(42rem,calc(100dvh-13rem))] min-h-[26rem] flex-col overflow-hidden">
      <div ref={scroller} className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6" aria-live="polite">
        {thread.length === 0 ? (
          <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center gap-5 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Sparkles aria-hidden="true" className="size-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold">Bạn muốn hỏi gì?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Chọn một câu hỏi gợi ý hoặc tự nhập ở ô bên dưới.</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((text) => (
                <button key={text} type="button" className="btn btn-secondary btn-sm" onClick={() => void ask(text)}>
                  {text}
                </button>
              ))}
            </div>
          </div>
        ) : (
          thread.map(({ id, question: asked, reply }, index) => {
            const { title, body } = reply.status === "answered" ? splitTitle(reply.answer.answer) : { title: null, body: "" };

            return (
            <div key={id} ref={index === thread.length - 1 ? latest : undefined} className="space-y-4">
              <div className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-line wrap-break-word rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">{asked}</p>
              </div>

              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Bot className="size-4" />
                </span>
                <div className="min-w-0 max-w-[85%] space-y-3">
                  {reply.status === "pending" && (
                    <p role="status" className="rounded-2xl rounded-tl-sm bg-muted px-4 py-2.5 text-sm text-muted-foreground">Đang tìm câu trả lời...</p>
                  )}
                  {reply.status === "failed" && (
                    <p role="alert" className="rounded-2xl rounded-tl-sm bg-destructive/10 px-4 py-2.5 text-sm text-destructive">{reply.error}</p>
                  )}
                  {reply.status === "answered" && (
                    <>
                      <div className="rounded-2xl rounded-tl-sm bg-muted px-4 py-2.5 text-sm leading-relaxed">
                        {title && <p className="mb-1 font-semibold">{title}</p>}
                        <p className="whitespace-pre-line wrap-break-word">{body}</p>
                      </div>
                      {reply.answer.aiError && <p className="px-1 text-xs text-muted-foreground">AI ngoài chưa sẵn sàng ({reply.answer.aiError}).</p>}
                      {reply.answer.related && reply.answer.related.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="px-1 text-xs text-muted-foreground">Câu hỏi liên quan</p>
                          <div className="flex flex-wrap gap-2">
                            {reply.answer.related.map((text) => (
                              <button key={text} type="button" className="btn btn-secondary btn-sm text-left" disabled={busy} onClick={() => void ask(text)}>
                                {text}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
            );
          })
        )}
      </div>

      <form
        className="border-t border-border bg-card p-3 sm:p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void ask(question);
        }}
      >
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor="assistant-question" className="sr-only">Câu hỏi của bạn</label>
            <textarea
              id="assistant-question"
              className="field max-h-32 min-h-11 resize-none"
              rows={1}
              maxLength={500}
              value={question}
              placeholder="Nhập câu hỏi, Enter để gửi"
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void ask(question);
                }
              }}
            />
          </div>
          <button type="submit" className="btn btn-primary h-11" disabled={busy || question.trim() === ""} aria-label="Gửi câu hỏi">
            <SendHorizontal aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">{busy ? "Đang trả lời" : "Gửi"}</span>
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>
            {local ? "Câu trả lời tra từ ngân hàng kiến thức và tài liệu hệ thống, không do mô hình AI viết. " : ""}
            <span className="num">{question.length}/500</span>
          </span>
          {thread.length > 0 && (
            <button type="button" className="link" disabled={busy} onClick={() => setThread([])}>Xóa cuộc trò chuyện</button>
          )}
        </div>
      </form>
    </section>
  );
}
