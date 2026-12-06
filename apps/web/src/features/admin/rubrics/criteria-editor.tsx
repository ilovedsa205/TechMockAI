"use client";

import { useActionState, useState } from "react";

import { FormErrors } from "@/features/auth/form-errors";

import { saveCriteriaAction } from "./actions";
import type { CriterionRow, RubricFormState } from "./types";
import { converted, type EditorRow, formatScaled, FULL_WEIGHT, serialize, totalScaled, validateRows } from "./weights";

const cell = "field h-8 px-2";

function toRows(criteria: CriterionRow[]): EditorRow[] {
  return criteria.map((criterion, index) => ({
    key: index + 1,
    code: criterion.code,
    name: criterion.name,
    description: criterion.description,
    weight: criterion.weightPercent,
    maxScore: criterion.maxScore,
    sequence: String(criterion.sequence),
    sample: criterion.maxScore,
  }));
}

export function CriteriaEditor({ versionId, initial, readOnly }: { versionId: string; initial: CriterionRow[]; readOnly: boolean }) {
  const [rows, setRows] = useState<EditorRow[]>(() => toRows(initial));
  const [state, action, pending] = useActionState<RubricFormState, FormData>(saveCriteriaAction, {});
  const [confirmed, setConfirmed] = useState(false);
  const [initialSerialized] = useState(() => serialize(rows));

  const problems = validateRows(rows);
  const total = totalScaled(rows);
  const exact = total === FULL_WEIGHT;
  const serialized = serialize(rows);
  const dirty = serialized !== (state.saved ?? initialSerialized);
  const previewTotal = rows.reduce((sum, row) => sum + (converted(row) ?? 0), 0);
  const canPublish = !readOnly && rows.length > 0 && problems.size === 0 && exact;

  function update(key: number, patch: Partial<EditorRow>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function add() {
    setRows((current) => {
      const highest = current.reduce((max, row) => Math.max(max, Number(row.sequence) || 0), 0);

      const key = current.reduce((max, row) => Math.max(max, row.key), 0) + 1;

      return [...current, { key, code: "", name: "", description: "", weight: "", maxScore: "10", sequence: String(highest + 1), sample: "" }];
    });
  }

  function remove(key: number) {
    setRows((current) => current.filter((row) => row.key !== key));
  }

  /** Swap position and sequence number with the neighbour so the order and the numbers stay consistent. */
  function move(index: number, direction: -1 | 1) {
    setRows((current) => {
      const target = index + direction;
      const a = current[index];
      const b = current[target];

      if (!a || !b) {
        return current;
      }

      const next = [...current];
      next[index] = { ...b, sequence: a.sequence };
      next[target] = { ...a, sequence: b.sequence };

      return next;
    });
  }

  const gap = total - FULL_WEIGHT;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="versionId" value={versionId} />
      <input type="hidden" name="criteria" value={serialized} />
      <FormErrors errors={state.errors} />
      {state.message && <p role="status" className="text-sm text-success">{state.message}</p>}

      <div className="panel overflow-x-auto">
        <table className="data-table min-w-[68rem]">
          <caption>Tiêu chí của rubric: trọng số theo phần trăm, điểm tối đa và điểm quy đổi minh họa</caption>
          <thead>
            <tr>
              <th scope="col" className="w-16">Thứ tự</th>
              <th scope="col" className="w-28">Mã</th>
              <th scope="col" className="w-44">Tên</th>
              <th scope="col">Mô tả các mức điểm</th>
              <th scope="col" className="w-24">Trọng số (%)</th>
              <th scope="col" className="w-24">Điểm tối đa</th>
              <th scope="col" className="w-28">Điểm minh họa</th>
              <th scope="col" className="w-24">Quy đổi</th>
              {!readOnly && <th scope="col" className="w-36"><span className="sr-only">Thao tác</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={readOnly ? 8 : 9} className="py-8 text-center text-muted-foreground">
                  Chưa có tiêu chí nào. {readOnly ? "" : "Chọn Thêm tiêu chí để bắt đầu."}
                </td>
              </tr>
            )}
            {rows.map((row, index) => {
              const rowProblems = problems.get(row.key);
              const bad = rowProblems !== undefined;
              const label = `tiêu chí ${index + 1}`;
              const score = converted(row);
              const overMax = Number(row.sample) > Number(row.maxScore);

              return [
                <tr key={row.key} className={bad ? "bg-danger-soft/40" : undefined}>
                  <td>
                    {readOnly ? <span className="num">{row.sequence}</span> : (
                      <input aria-label={`Thứ tự ${label}`} inputMode="numeric" value={row.sequence} onChange={(event) => update(row.key, { sequence: event.target.value })} className={`${cell} num`} aria-invalid={bad} />
                    )}
                  </td>
                  <td>
                    {readOnly ? <span className="font-mono text-xs">{row.code}</span> : (
                      <input aria-label={`Mã ${label}`} maxLength={40} value={row.code} onChange={(event) => update(row.key, { code: event.target.value })} className={`${cell} font-mono text-xs`} aria-invalid={bad} />
                    )}
                  </td>
                  <td>
                    {readOnly ? <span>{row.name}</span> : (
                      <input aria-label={`Tên ${label}`} maxLength={150} value={row.name} onChange={(event) => update(row.key, { name: event.target.value })} className={cell} aria-invalid={bad} />
                    )}
                  </td>
                  <td>
                    {readOnly ? <p className="whitespace-pre-wrap">{row.description}</p> : (
                      <textarea aria-label={`Mô tả ${label}`} rows={2} maxLength={5000} value={row.description} onChange={(event) => update(row.key, { description: event.target.value })} className="field min-h-16 px-2 py-1.5 text-sm" aria-invalid={bad} />
                    )}
                  </td>
                  <td>
                    {readOnly ? <span className="num">{row.weight}</span> : (
                      <input aria-label={`Trọng số phần trăm ${label}`} inputMode="decimal" value={row.weight} onChange={(event) => update(row.key, { weight: event.target.value })} className={`${cell} num`} aria-invalid={bad} />
                    )}
                  </td>
                  <td>
                    {readOnly ? <span className="num">{row.maxScore}</span> : (
                      <input aria-label={`Điểm tối đa ${label}`} inputMode="decimal" value={row.maxScore} onChange={(event) => update(row.key, { maxScore: event.target.value })} className={`${cell} num`} aria-invalid={bad} />
                    )}
                  </td>
                  <td>
                    <input aria-label={`Điểm minh họa ${label}`} inputMode="decimal" value={row.sample} onChange={(event) => update(row.key, { sample: event.target.value })} className={`${cell} num`} aria-invalid={overMax} />
                    {overMax && <p className="mt-1 text-xs text-destructive">Vượt điểm tối đa</p>}
                  </td>
                  <td className="num whitespace-nowrap pt-4">{score === null ? "Chưa có" : score.toFixed(2)}</td>
                  {!readOnly && (
                    <td>
                      <div className="flex flex-wrap gap-1">
                        <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="btn btn-secondary btn-sm px-2" aria-label={`Đưa ${label} lên trên`}>Lên</button>
                        <button type="button" onClick={() => move(index, 1)} disabled={index === rows.length - 1} className="btn btn-secondary btn-sm px-2" aria-label={`Đưa ${label} xuống dưới`}>Xuống</button>
                        <button type="button" onClick={() => remove(row.key)} className="btn btn-quiet btn-sm px-2 text-destructive" aria-label={`Xóa ${label}`}>Xóa</button>
                      </div>
                    </td>
                  )}
                </tr>,
                bad && (
                  <tr key={`${row.key}-errors`} className="bg-danger-soft/40">
                    <td colSpan={readOnly ? 8 : 9} className="pt-0! text-sm text-destructive">
                      <ul role="alert" className="list-disc pl-5">
                        {rowProblems.map((problem) => <li key={problem}>Hàng {index + 1}: {problem}</li>)}
                      </ul>
                    </td>
                  </tr>
                ),
              ];
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={4} className="border-t border-border bg-muted px-4 py-2.5 text-left font-medium">Tổng</th>
              <td className="num border-t border-border bg-muted px-4 py-2.5 font-medium">{formatScaled(total)}%</td>
              <td className="border-t border-border bg-muted" />
              <td className="border-t border-border bg-muted" />
              <td className="num border-t border-border bg-muted px-4 py-2.5 font-medium">{previewTotal.toFixed(2)}</td>
              {!readOnly && <td className="border-t border-border bg-muted" />}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-3" aria-live="polite">
        <span className={`pill ${exact ? "pill-success" : "pill-warning"}`}>Tổng trọng số {formatScaled(total)}%</span>
        <p className="text-sm text-muted-foreground">
          {exact
            ? "Đủ 100%. Điểm quy đổi mỗi tiêu chí = điểm đạt chia điểm tối đa, nhân trọng số; tổng nằm trên thang 100."
            : gap < 0
              ? `Còn thiếu ${formatScaled(-gap)}% để đủ 100%.`
              : `Đang vượt ${formatScaled(gap)}%, cần giảm để bằng đúng 100%.`}
        </p>
      </div>

      {!readOnly && (
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3 border-t border-border pt-4">
          <button type="button" onClick={add} disabled={rows.length >= 50} className="btn btn-secondary">Thêm tiêu chí</button>
          <button type="submit" name="intent" value="save" disabled={pending || problems.size > 0} className="btn btn-primary">
            {pending ? "Đang lưu..." : "Lưu nháp"}
          </button>
          <div className="space-y-2">
            <label className="flex max-w-sm items-start gap-2 text-sm leading-5 text-muted-foreground">
              <input type="checkbox" name="confirmed" value="yes" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} disabled={pending} className="mt-0.5 size-4 shrink-0 accent-primary" />
              <span>Tôi hiểu phiên bản đã công bố không sửa được; muốn đổi phải tạo phiên bản mới.</span>
            </label>
            <button type="submit" name="intent" value="publish" disabled={pending || !canPublish || !confirmed} className="btn btn-secondary">
              {pending ? "Đang xử lý..." : "Lưu và công bố"}
            </button>
            {!canPublish && <p className="max-w-sm text-sm text-muted-foreground">Cần ít nhất một tiêu chí hợp lệ và tổng trọng số đúng 100% mới công bố được.</p>}
          </div>
          {dirty && <p className="text-sm text-warning">Có thay đổi chưa lưu.</p>}
        </div>
      )}
    </form>
  );
}
