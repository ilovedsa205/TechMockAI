"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { FormErrors } from "@/features/auth/form-errors";
import { savePlanAction, type PlanState } from "./actions";
import type { AdminPlan } from "./types";

const field = "field mt-1.5 font-normal";

export function PlanForm({ plan }: { plan?: AdminPlan }) {
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  const [state, action, pending] = useActionState(savePlanAction, {} as PlanState);
  const [values, setValues] = useState({
    code: plan?.code ?? "", name: plan?.name ?? "", benefits: plan?.benefits ?? "",
    publishedPrice: plan?.publishedPrice ?? "0", currencyCode: plan?.currencyCode ?? "VND",
    sessionLimit: plan?.sessionLimit?.toString() ?? "", hintLimit: plan?.hintLimit?.toString() ?? "",
    durationDays: plan?.durationDays?.toString() ?? "",
    isPublic: plan?.isPublic ?? false, isDefault: plan?.isDefault ?? false, isActive: plan?.isActive ?? true,
  });
  function update<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setDirty(true);
  }
  let price = "Giá chưa hợp lệ";
  if (/^\d{1,12}(\.\d{1,2})?$/.test(values.publishedPrice) && /^[A-Z]{3}$/.test(values.currencyCode)) {
    price = new Intl.NumberFormat("vi-VN", { style: "currency", currency: values.currencyCode }).format(Number(values.publishedPrice));
  }
  return <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
    <form action={action} className="panel space-y-6 p-5">
      <input type="hidden" name="id" value={plan?.id ?? ""} />
      <FormErrors errors={state.errors} />
      <p className="text-sm text-muted-foreground">Thay đổi chỉ áp dụng cho quyền sử dụng cấp mới. Hạn mức đã cấp được giữ nguyên.</p>
      <fieldset disabled={pending} className="space-y-5">
        <label className="field-label">Mã gói<input name="code" required maxLength={40} value={values.code} onChange={(e) => update("code", e.target.value)} className={field} /></label>
        <label className="field-label">Tên gói<input name="name" required maxLength={150} value={values.name} onChange={(e) => update("name", e.target.value)} className={field} /></label>
        <label className="field-label">Quyền lợi<textarea name="benefits" required maxLength={10000} rows={4} value={values.benefits} onChange={(e) => update("benefits", e.target.value)} className={field} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field-label">Giá công bố<input name="publishedPrice" inputMode="decimal" required pattern="[0-9]{1,12}(\.[0-9]{1,2})?" value={values.publishedPrice} onChange={(e) => update("publishedPrice", e.target.value)} className={field} /></label>
          <label className="field-label">Đơn vị tiền<input name="currencyCode" required pattern="[A-Z]{3}" maxLength={3} value={values.currencyCode} onChange={(e) => update("currencyCode", e.target.value.toUpperCase())} className={field} /></label>
        </div>
        <p className="text-sm text-muted-foreground">Để trống hạn mức/thời hạn nghĩa là không giới hạn; số 0 nghĩa là không có lượt.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="field-label">Lượt phỏng vấn<input type="number" name="sessionLimit" min={0} max={2147483647} step={1} value={values.sessionLimit} onChange={(e) => update("sessionLimit", e.target.value)} className={field} /></label>
          <label className="field-label">Gợi ý mỗi phiên<input type="number" name="hintLimit" min={0} max={2147483647} step={1} value={values.hintLimit} onChange={(e) => update("hintLimit", e.target.value)} className={field} /></label>
          <label className="field-label">Thời hạn (ngày)<input type="number" name="durationDays" min={1} max={365000} step={1} value={values.durationDays} onChange={(e) => update("durationDays", e.target.value)} className={field} /></label>
        </div>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-primary" name="isPublic" checked={values.isPublic} onChange={(e) => update("isPublic", e.target.checked)} />Công khai trên bảng giá</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-primary" name="isActive" checked={values.isActive} onChange={(e) => update("isActive", e.target.checked)} />Còn hiệu lực để cấp mới</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-primary" name="isDefault" checked={values.isDefault} onChange={(e) => update("isDefault", e.target.checked)} />Gói mặc định cho tài khoản mới</label>
        {values.isDefault && !plan?.isDefault && (
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="size-4 accent-primary" name="confirmReplaceDefault" required />
            Tôi xác nhận thay thế gói mặc định hiện tại bằng gói này.
          </label>
        )}
        {plan?.isDefault && <p className="text-sm text-muted-foreground">Muốn ngừng áp dụng, hãy đặt một gói khác làm mặc định trước.</p>}
      </fieldset>
      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Đang lưu..." : "Lưu gói dịch vụ"}</button>
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => { if (!dirty || window.confirm("Bỏ các thay đổi chưa lưu?")) router.push("/admin/plans"); }}>Hủy</button>
      </div>
    </form>
    <aside className="panel space-y-4 p-5" aria-label="Xem trước bảng giá">
      <h2 className="text-sm font-medium text-muted-foreground">Xem trước, chưa lưu</h2>
      <h3 className="text-xl font-semibold">{values.name || "Tên gói"}</h3>
      <p className="num text-3xl font-semibold">{price}</p>
      <p className="whitespace-pre-wrap">{values.benefits || "Quyền lợi của gói"}</p>
      <dl className="num space-y-3 text-sm">
        <div><dt className="text-muted-foreground">Lượt phỏng vấn</dt><dd>{values.sessionLimit || "Không giới hạn"}</dd></div>
        <div><dt className="text-muted-foreground">Gợi ý mỗi phiên</dt><dd>{values.hintLimit || "Không giới hạn"}</dd></div>
        <div><dt className="text-muted-foreground">Thời hạn</dt><dd>{values.durationDays ? `${values.durationDays} ngày` : "Không giới hạn"}</dd></div>
      </dl>
      <p className="text-sm text-muted-foreground">Gói có giá lớn hơn 0 và đang công khai sẽ có nút Mua gói cho người dùng. Thanh toán bằng mã QR ảo.</p>
    </aside>
  </div>;
}
