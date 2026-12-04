"use client";

import Link from "next/link";
import { useActionState, useRef, useState, useTransition } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import type { FormState } from "@/features/admin/shared/format";

import { createTemplateAction, previewPromptAction, publishVersionAction } from "./actions";
import type { AiConfigSummary, PreviewState, PurposeInfo } from "./types";

const variableHints: Record<string, string> = {
  position: "Vị trí ứng tuyển",
  topic: "Chủ đề",
  difficulty: "Độ khó",
  cv: "Nội dung CV đã xác nhận",
  history: "Hội thoại trước đó",
  questionNumber: "Số thứ tự câu hỏi",
  totalQuestions: "Tổng số câu hỏi",
  question: "Câu hỏi hiện tại",
  answer: "Câu trả lời của ứng viên",
  testSummary: "Tóm tắt kết quả chạy Test Case",
  hintNumber: "Gợi ý thứ mấy",
  transcript: "Toàn bộ nội dung phiên",
  rubric: "Các tiêu chí chấm điểm",
  hintsUsed: "Số gợi ý đã dùng",
  code: "Mã nguồn của ứng viên",
  language: "Ngôn ngữ lập trình",
  kind: "Loại nội dung cần sinh",
  constraints: "Ràng buộc do quản trị viên nhập",
  request: "Yêu cầu tự do của quản trị viên",
  problem: "Tóm tắt bài toán đang có",
  answers: "Câu trả lời khảo sát",
};

type Props =
  | { mode: "create"; purposes: PurposeInfo[]; configs: AiConfigSummary[] }
  | { mode: "version"; templateId: string; purpose: PurposeInfo; configs: AiConfigSummary[]; initialContent: string; initialConfigId: string; nextVersion: number; restoredFrom?: number };

export function PromptEditor(props: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    props.mode === "create" ? createTemplateAction : publishVersionAction,
    {},
  );
  const [content, setContent] = useState(props.mode === "version" ? props.initialContent : "");
  const [configId, setConfigId] = useState(
    props.mode === "version"
      ? (props.configs.find((config) => config.id === props.initialConfigId)?.id ?? props.configs[0]?.id ?? "")
      : (props.configs[0]?.id ?? ""),
  );
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [purposeKey, setPurposeKey] = useState(props.mode === "create" ? (props.purposes[0]?.purpose ?? "") : props.purpose.purpose);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [previewing, startPreview] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);

  const purpose = props.mode === "create" ? props.purposes.find((item) => item.purpose === purposeKey) : props.purpose;
  const variables = purpose?.variables ?? [];
  const unknown = [...new Set([...content.matchAll(/\{\{([^{}]*)\}\}/g)].map((match) => match[1] ?? ""))].filter(
    (variable) => !variables.includes(variable),
  );
  const noConfig = props.configs.length === 0;

  function insert(variable: string) {
    const element = area.current;

    if (!element) {
      return;
    }

    element.setRangeText(`{{${variable}}}`, element.selectionStart, element.selectionEnd, "end");
    setContent(element.value);
    element.focus();
  }

  function runPreview() {
    startPreview(async () => {
      setPreview(await previewPromptAction(purposeKey, content));
    });
  }

  return (
    <form action={action} className="space-y-6">
      {props.mode === "version" && <input type="hidden" name="id" value={props.templateId} />}
      <FormErrors errors={state.errors} />
      {noConfig && (
        <p role="alert" className="rounded-md border border-border bg-warning-soft px-4 py-3 text-sm text-warning">
          Chưa có cấu hình AI còn hiệu lực. <Link href="/admin/prompts/configurations" className="link">Tạo cấu hình AI</Link> trước khi phát hành.
        </p>
      )}
      {props.mode === "create" && (
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="tpl-code" className="field-label">Mã mẫu</label>
            <input id="tpl-code" name="code" required maxLength={60} value={code} onChange={(event) => setCode(event.target.value)} className="field" placeholder="interview-main" />
            <p className="field-hint">Chữ, số, gạch ngang hoặc gạch dưới. Không đổi được sau khi tạo.</p>
          </div>
          <div>
            <label htmlFor="tpl-name" className="field-label">Tên mẫu</label>
            <input id="tpl-name" name="name" required maxLength={150} value={name} onChange={(event) => setName(event.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="tpl-purpose" className="field-label">Mục đích</label>
            <select id="tpl-purpose" name="purpose" value={purposeKey} onChange={(event) => setPurposeKey(event.target.value)} className="field">
              {props.purposes.map((item) => (
                <option key={item.purpose} value={item.purpose}>{item.label}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label htmlFor="tpl-config" className="field-label">Cấu hình AI</label>
            <select id="tpl-config" name="aiConfigurationId" required value={configId} onChange={(event) => setConfigId(event.target.value)} className="field" disabled={noConfig}>
              {props.configs.map((config) => (
                <option key={config.id} value={config.id}>{config.providerName}, {config.modelName}</option>
              ))}
            </select>
            <p className="field-hint">Chỉ hiện cấu hình còn hiệu lực. Cần mô hình khác thì tạo cấu hình mới, không sửa cấu hình đã dùng.</p>
          </div>
          <div>
            <label htmlFor="tpl-content" className="field-label">Nội dung prompt</label>
            <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Chèn biến vào nội dung">
              {variables.map((variable) => (
                <button key={variable} type="button" onClick={() => insert(variable)} title={variableHints[variable] ?? variable} className="btn btn-secondary btn-sm font-mono text-xs">
                  {`{{${variable}}}`}
                </button>
              ))}
            </div>
            <textarea
              id="tpl-content"
              name="content"
              ref={area}
              required
              rows={16}
              maxLength={50000}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              aria-invalid={unknown.length > 0}
              aria-describedby="tpl-content-hint"
              className="field font-mono text-[13px]"
            />
            <p id="tpl-content-hint" className={unknown.length ? "mt-1.5 text-sm text-destructive" : "field-hint"}>
              {unknown.length
                ? `Biến không hợp lệ cho mục đích này: ${unknown.map((variable) => `{{${variable}}}`).join(", ")}.`
                : "CV, câu trả lời và mã nguồn của ứng viên được hệ thống bọc là dữ liệu, không phải lệnh. Không dán khóa API vào prompt."}
            </p>
          </div>
        </div>
        <section aria-labelledby="preview-heading" className="panel p-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-3">
            <h2 id="preview-heading" className="font-medium">Xem trước với dữ liệu mẫu</h2>
            <button type="button" onClick={runPreview} disabled={previewing || !content.trim()} className="btn btn-secondary btn-sm">
              {previewing ? "Đang dựng..." : "Xem trước"}
            </button>
          </div>
          <p className="field-hint">Chỉ thay biến bằng dữ liệu mẫu, không gọi AI.</p>
          <div className="mt-3" aria-live="polite">
            {preview?.errors && <FormErrors errors={preview.errors} />}
            {preview?.result && (
              <>
                {preview.result.problems.length > 0 && <FormErrors errors={preview.result.problems} />}
                <pre className="mt-3 max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-md border border-border bg-muted p-3 font-mono text-[13px] leading-5">{preview.result.rendered}</pre>
              </>
            )}
            {!preview && <p className="text-sm text-muted-foreground">Bản dựng sẽ hiện ở đây sau khi bạn chọn Xem trước.</p>}
          </div>
        </section>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || noConfig || !content.trim()} className="btn btn-primary">
          {pending ? "Đang lưu..." : props.mode === "create" ? "Tạo mẫu và phát hành phiên bản 1" : `Phát hành phiên bản ${props.nextVersion}`}
        </button>
        <Link href={props.mode === "create" ? "/admin/prompts" : `/admin/prompts/${props.templateId}`} className="btn btn-quiet">Hủy</Link>
        {props.mode === "version" && props.restoredFrom !== undefined && (
          <p className="text-sm text-muted-foreground">Đang soạn từ nội dung phiên bản {props.restoredFrom}. Bản cũ không bị sửa.</p>
        )}
      </div>
    </form>
  );
}
