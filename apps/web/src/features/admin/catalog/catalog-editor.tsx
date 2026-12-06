"use client";

import { CheckCircle2, LoaderCircle, Plus, X } from "lucide-react";
import { useActionState, useEffect, useId, useRef, useState, useTransition } from "react";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { FormErrors } from "@/features/auth/form-errors";
import { catalogAction } from "./actions";
import type { CatalogKind, CatalogRow, CatalogState } from "./types";

const noun = (kind: CatalogKind) => (kind === "topics" ? "chủ đề" : "vị trí");

function EditDialog({ kind, row, positions, onClose, onSaved }: {
  kind: CatalogKind; row?: CatalogRow; positions: CatalogRow[]; onClose: () => void; onSaved: (message: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [state, action, pending] = useActionState(catalogAction, {} as CatalogState);
  // Controlled fields keep what the admin typed when the server rejects the save.
  const [name, setName] = useState(row?.name ?? "");
  const [description, setDescription] = useState(row?.description ?? "");
  const [content, setContent] = useState(row?.sampleContent ?? "");
  const [position, setPosition] = useState(row?.samplePositionId ?? "");
  const [active, setActive] = useState(row?.isActive ?? true);
  const [publicSample, setPublicSample] = useState(row?.isPublicSample ?? false);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  useEffect(() => {
    if (state.message) {
      onSaved(state.message);
      ref.current?.close();
      onClose();
    }
  }, [state.message, onSaved, onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) { ref.current?.close(); onClose(); }
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-border bg-card p-0 text-foreground shadow-lg backdrop:bg-foreground/45"
    >
      <form action={action}>
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border bg-card px-5 py-4 sm:px-6">
          <h2 id={titleId} className="text-lg font-semibold leading-9 tracking-tight">{row ? `Sửa ${noun(kind)} “${row.name}”` : `Thêm ${noun(kind)}`}</h2>
          <button type="button" aria-label="Đóng hộp thoại" className="btn btn-quiet size-9 px-0 text-muted-foreground" disabled={pending} onClick={() => { ref.current?.close(); onClose(); }}>
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="operation" value="save" />
        <input type="hidden" name="id" value={row?.id ?? ""} />
        <fieldset disabled={pending} className="space-y-4 px-5 py-5 sm:px-6">
          <FormErrors errors={state.errors} />
          <div>
            <label className="field-label" htmlFor="cat-name">Tên</label>
            <input id="cat-name" name="name" className="field" required maxLength={150} value={name} onChange={(event) => setName(event.target.value)} aria-invalid={Boolean(state.fields?.name)} />
            {state.fields?.name && <p role="alert" className="mt-1.5 text-sm text-destructive">{state.fields.name}</p>}
          </div>
          <div>
            <label className="field-label" htmlFor="cat-description">Mô tả{kind === "topics" ? "" : " (không bắt buộc)"}</label>
            <textarea id="cat-description" name="description" className="field" rows={3} required={kind === "topics"} value={description} onChange={(event) => setDescription(event.target.value)} aria-invalid={Boolean(state.fields?.description)} />
            {state.fields?.description && <p role="alert" className="mt-1.5 text-sm text-destructive">{state.fields.description}</p>}
          </div>
          {kind === "topics" && (
            <>
              <div>
                <label className="field-label" htmlFor="cat-content">Nội dung mẫu</label>
                <textarea id="cat-content" name="sampleContent" className="field" rows={5} value={content} onChange={(event) => setContent(event.target.value)} />
                <p className="field-hint">Khách chưa đăng nhập xem được nội dung này khi chủ đề được công khai mẫu.</p>
              </div>
              <div>
                <label className="field-label" htmlFor="cat-position">Vị trí mẫu</label>
                <select id="cat-position" name="samplePositionId" className="field" value={position} onChange={(event) => setPosition(event.target.value)}>
                  <option value="">Không chọn</option>
                  {positions.filter((item) => item.isActive || item.id === position).map((item) => (
                    <option key={item.id} value={item.id}>{item.name}{item.isActive ? "" : " (đang ẩn, hãy chọn vị trí khác hoặc bỏ chọn)"}</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input name="isPublicSample" type="checkbox" className="size-4 accent-primary" checked={publicSample} onChange={(event) => setPublicSample(event.target.checked)} />
                Công khai chủ đề này làm mẫu cho khách
              </label>
            </>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input name="isActive" type="checkbox" className="size-4 accent-primary" checked={active} onChange={(event) => setActive(event.target.checked)} />
            Hiện {noun(kind)} này ở phía người dùng
          </label>
        </fieldset>
        <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-border bg-card px-5 py-3 sm:px-6">
          <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => { ref.current?.close(); onClose(); }}>Hủy</button>
          <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Đang lưu..." : "Lưu"}</button>
        </div>
      </form>
    </dialog>
  );
}

function RowActions({ row, kind, onEdit, notify }: { row: CatalogRow; kind: CatalogKind; onEdit: () => void; notify: (message: string, tone?: "error") => void }) {
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<string[]>();
  const [confirming, setConfirming] = useState(false);
  const references = Object.values(row._count).reduce((sum, count) => sum + (count ?? 0), 0);

  function run(operation: "status" | "delete") {
    start(async () => {
      const data = new FormData();
      data.set("kind", kind);
      data.set("operation", operation);
      data.set("id", row.id);
      if (operation === "status") data.set("isActive", String(!row.isActive));
      else data.set("confirmed", "yes");
      const result = await catalogAction({}, data);
      if (confirming) setErrors(result.errors);
      else if (result.errors?.length) notify(result.errors.join(" "), "error");
      if (result.message) {
        setConfirming(false);
        notify(operation === "delete" ? `Đã xóa ${noun(kind)} “${row.name}”.` : row.isActive ? `Đã ẩn ${noun(kind)} “${row.name}”.` : `Đã hiện ${noun(kind)} “${row.name}”.`);
      }
    });
  }

  return (
    <>
      <div className="flex items-center justify-end gap-1">
        <button type="button" className="btn btn-secondary btn-sm w-11 px-0" aria-label={`Sửa ${noun(kind)} ${row.name}`} disabled={pending} onClick={onEdit}>Sửa</button>
        <button type="button" className="btn btn-secondary btn-sm w-12 px-0 aria-disabled:opacity-65" aria-label={`${row.isActive ? "Ẩn" : "Hiện"} ${noun(kind)} ${row.name}`} aria-busy={pending && !confirming} aria-disabled={pending} onClick={() => { if (!pending) run("status"); }}>
          {pending && !confirming ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : row.isActive ? "Ẩn" : "Hiện"}
        </button>
        <button type="button" className="btn btn-quiet btn-sm w-11 px-0 text-destructive hover:bg-danger-soft" aria-label={`Xóa ${noun(kind)} ${row.name}`} disabled={pending} onClick={() => { setErrors(undefined); setConfirming(true); }}>Xóa</button>
      </div>
      <ConfirmDialog
        open={confirming}
        title={`Xóa ${noun(kind)} “${row.name}”?`}
        confirmLabel={references > 0 ? (row.isActive ? "Ẩn thay vì xóa" : undefined) : "Xóa vĩnh viễn"}
        pendingLabel={references > 0 ? "Đang ẩn..." : "Đang xóa..."}
        tone={references > 0 ? "primary" : "danger"}
        pending={pending}
        onConfirm={() => run(references > 0 ? "status" : "delete")}
        onCancel={() => setConfirming(false)}
      >
        {references > 0 ? (
          <>
            <p>Không thể xóa: {noun(kind)} này đang được dùng ở {references} nơi (bài toán, phiên phỏng vấn{kind === "positions" ? ", hồ sơ người dùng, chủ đề mẫu" : ""}).</p>
            <p>{row.isActive ? "Hãy ẩn để người dùng không còn thấy nó, dữ liệu đã có vẫn được giữ nguyên." : "Danh mục đã ở trạng thái Ẩn, dữ liệu đã có vẫn được giữ nguyên."}</p>
          </>
        ) : (
          <p>Xóa vĩnh viễn {noun(kind)} “{row.name}”? Không thể khôi phục. Hệ thống kiểm tra lại tham chiếu khi xóa và sẽ từ chối nếu vừa có nơi dùng nó.</p>
        )}
        <FormErrors errors={errors} />
      </ConfirmDialog>
    </>
  );
}

function Usage({ row, kind }: { row: CatalogRow; kind: CatalogKind }) {
  return (
    <div className="num text-muted-foreground">
      <p>{row._count.codingProblems} bài toán</p>
      <p>{row._count.interviewSessions} phiên phỏng vấn</p>
      {kind === "topics" && <p>{row._count.knowledgeQuestions ?? 0} câu hỏi tri thức</p>}
      {kind === "positions" && <p>{row._count.userProfiles ?? 0} hồ sơ</p>}
      {kind === "positions" && <p>{row._count.sampleTopics ?? 0} chủ đề mẫu</p>}
    </div>
  );
}

export function CatalogEditor({ kind, rows, positions, filtered }: { kind: CatalogKind; rows: CatalogRow[]; positions: CatalogRow[]; filtered: boolean }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; error: boolean }>();
  function notify(message: string, tone?: "error") {
    setNotice({ message, error: tone === "error" });
  }
  const editingRow = rows.find((row) => row.id === editing);
  return (
    <section aria-label={`Danh sách ${noun(kind)}`} className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-5">
        <h2 className="flex items-center gap-2 font-semibold">
          {kind === "topics" ? "Chủ đề" : "Vị trí ứng tuyển"}
          <span className="num pill bg-brand-soft text-brand">{rows.length}</span>
        </h2>
        <button type="button" className="btn btn-primary" onClick={() => { setNotice(undefined); setEditing("new"); }}>
          <Plus aria-hidden="true" className="size-4" /> Thêm {noun(kind)}
        </button>
      </div>
      {notice && (
        <div role={notice.error ? "alert" : "status"} className={`pointer-events-none fixed inset-x-4 bottom-4 z-50 ml-auto flex max-w-sm items-start gap-3 rounded-xl border p-4 text-sm shadow-lg sm:bottom-6 sm:right-6 ${notice.error ? "border-destructive/25 bg-danger-soft text-destructive" : "border-success/25 bg-success-soft text-success"}`}>
          {!notice.error && <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
          <span>{notice.message}</span>
          <button type="button" aria-label="Đóng thông báo" className="btn btn-quiet pointer-events-auto ml-auto size-7 px-0" onClick={() => setNotice(undefined)}><X aria-hidden="true" className="size-4" /></button>
        </div>
      )}
      {editing && (editing === "new" || editingRow) && (
        <EditDialog key={editing} kind={kind} row={editingRow} positions={positions} onClose={() => setEditing(null)} onSaved={notify} />
      )}
      {rows.length === 0 ? (
        <div className="border-t border-dashed border-border px-6 py-12 text-center">
          <p className="font-medium">{filtered ? `Không có ${noun(kind)} nào khớp` : `Chưa có ${noun(kind)} nào`}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{filtered ? "Thử đổi từ khóa hoặc bỏ bộ lọc trạng thái." : `Thêm ${noun(kind)} đầu tiên để dùng khi tạo bài toán và cấu hình phiên phỏng vấn.`}</p>
        </div>
      ) : (
        <div className="overflow-x-auto border-t border-border">
          <table className="data-table lg:table-fixed">
            <colgroup>
              <col />
              <col className="hidden lg:table-column" />
              <col className="hidden lg:table-column lg:w-28" />
              <col className="hidden lg:table-column lg:w-44" />
              <col className="w-44" />
            </colgroup>
            <caption>Danh sách {noun(kind)}</caption>
            <thead>
              <tr>
                <th scope="col">Tên</th>
                <th scope="col" className="hidden lg:table-cell">Mô tả</th>
                <th scope="col" className="hidden lg:table-cell">Trạng thái</th>
                <th scope="col" className="hidden lg:table-cell">Đang được dùng</th>
                <th scope="col" className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="focus-within:bg-brand-soft/45 hover:bg-brand-soft/35">
                  <td>
                    <p className="font-semibold break-words">{row.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground lg:hidden">{row.description || "Chưa có mô tả."}</p>
                    <span className={`pill mt-2 lg:hidden ${row.isActive ? "pill-success" : "pill-warning"}`}>{row.isActive ? "Hiện" : "Ẩn"}</span>
                    <details className="mt-2 space-y-1 text-xs lg:hidden">
                      <summary className="cursor-pointer text-link">Đang được dùng</summary>
                      <Usage row={row} kind={kind} />
                    </details>
                  </td>
                  <td className="hidden lg:table-cell"><p className="line-clamp-3 whitespace-pre-wrap break-words text-muted-foreground">{row.description || "Chưa có mô tả."}</p></td>
                  <td className="hidden lg:table-cell"><span className={`pill ${row.isActive ? "pill-success" : "pill-warning"}`}>{row.isActive ? "Hiện" : "Ẩn"}</span></td>
                  <td className="hidden lg:table-cell"><Usage row={row} kind={kind} /></td>
                  <td><RowActions row={row} kind={kind} onEdit={() => { setNotice(undefined); setEditing(row.id); }} notify={notify} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
