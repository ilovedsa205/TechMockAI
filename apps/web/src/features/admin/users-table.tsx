"use client";

import { CheckCircle2, LockKeyhole, PackagePlus, UnlockKeyhole, X } from "lucide-react";
import { useState, useTransition } from "react";

import { grantEntitlementAction, setUserStatusAction } from "@/features/admin/actions";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { FormErrors } from "@/features/auth/form-errors";
import type { AdminUser, Option } from "@/types/api";

const date = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
type Operation = { kind: "lock" | "unlock" | "grant"; user: AdminUser };

function Entitlement({ value }: { value: AdminUser["entitlement"] }) {
  if (!value) return <span className="text-muted-foreground">Chưa có kỳ quyền</span>;

  return (
    <>
      <p className="font-medium">{value.planName}</p>
      <p className="num text-muted-foreground">{value.sessionLimit === null ? "Không giới hạn lượt" : `${value.used}/${value.sessionLimit} lượt`}</p>
      {value.endsAt && <p className="num text-muted-foreground">Hết hạn {date.format(new Date(value.endsAt))}</p>}
    </>
  );
}

export function UsersTable({ users, plans, total }: { users: AdminUser[]; plans: Option[]; total: number }) {
  const [operation, setOperation] = useState<Operation>();
  const [planId, setPlanId] = useState("");
  const [errors, setErrors] = useState<string[]>();
  const [notice, setNotice] = useState("");
  const [pending, start] = useTransition();
  const kind = operation?.kind;
  const verb = kind === "lock" ? "Khóa tài khoản" : kind === "unlock" ? "Mở khóa tài khoản" : "Cấp / gia hạn kỳ quyền";

  function open(next: Operation) {
    setErrors(undefined);
    setNotice("");
    setPlanId("");
    setOperation(next);
  }

  function confirm() {
    if (!operation || pending) return;
    const data = new FormData();
    data.set("id", operation.user.id);
    if (operation.kind === "grant") data.set("planId", planId);
    else {
      data.set("status", operation.kind === "lock" ? "LOCKED" : "ACTIVE");
      if (operation.kind === "lock") data.set("confirmed", "yes");
    }
    start(async () => {
      const result = await (operation.kind === "grant" ? grantEntitlementAction : setUserStatusAction)({}, data);
      setErrors(result.errors);
      if (result.message) {
        setNotice(result.message);
        setOperation(undefined);
      }
    });
  }

  return (
    <section aria-labelledby="users-title" className="panel overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-4 sm:px-5">
        <h2 id="users-title" className="font-semibold">Danh sách tài khoản</h2>
        <span className="num pill bg-brand-soft text-brand">{total}</span>
      </div>
      <table className="data-table table-fixed border-t border-border">
        <caption>Danh sách tài khoản người dùng</caption>
        <colgroup>
          <col />
          <col className="hidden md:table-column md:w-36 xl:w-48" />
          <col className="hidden xl:table-column xl:w-32" />
          <col className="hidden md:table-column md:w-36" />
          <col className="w-28 md:w-48" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Người dùng</th>
            <th scope="col" className="hidden md:table-cell">Gói dịch vụ</th>
            <th scope="col" className="hidden xl:table-cell">Ngày đăng ký</th>
            <th scope="col" className="hidden md:table-cell">Trạng thái</th>
            <th scope="col" className="text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const closed = user.status === "CLOSED";
            const locked = user.status === "LOCKED";
            const status = <span className={`pill whitespace-nowrap ${closed ? "" : locked ? "pill-danger" : "pill-success"}`}>{closed ? "Đã đóng" : locked ? "Đã khóa" : "Đang hoạt động"}</span>;
            const name = user.userProfile?.fullName?.trim() || "Chưa có hồ sơ";
            return (
              <tr key={user.id} className="hover:bg-brand-soft/35 focus-within:bg-brand-soft/45">
                <td>
                  <div className="flex items-start gap-3">
                    <span className="avatar hidden sm:flex" aria-hidden="true">{(user.userProfile?.fullName?.trim() || user.email).charAt(0).toUpperCase()}</span>
                    <div className="min-w-0">
                      <p className="font-semibold wrap-break-word">{name}</p>
                      <p className="mt-0.5 wrap-break-word text-muted-foreground">{user.email}</p>
                      <p className="num mt-1 text-xs text-muted-foreground xl:hidden">Đăng ký {date.format(new Date(user.createdAt))}</p>
                      <div className="mt-2 space-y-1 text-xs md:hidden">{status}<div><Entitlement value={user.entitlement} /></div></div>
                    </div>
                  </div>
                </td>
                <td className="hidden md:table-cell"><Entitlement value={user.entitlement} /></td>
                <td className="num hidden whitespace-nowrap text-muted-foreground xl:table-cell">{date.format(new Date(user.createdAt))}</td>
                <td className="hidden md:table-cell">{status}</td>
                <td>
                  {closed ? (
                    <p className="text-right text-xs text-muted-foreground">Người dùng tự đóng</p>
                  ) : (
                    <div className="flex flex-col items-end gap-1.5 md:flex-row md:justify-end">
                      <button type="button" className={`btn btn-secondary btn-sm w-20 px-0 ${locked ? "" : "text-destructive"}`} aria-label={`${locked ? "Mở khóa" : "Khóa"} ${user.email}`} onClick={() => open({ kind: locked ? "unlock" : "lock", user })}>
                        {locked ? <UnlockKeyhole aria-hidden="true" className="size-3.5" /> : <LockKeyhole aria-hidden="true" className="size-3.5" />}
                        {locked ? "Mở khóa" : "Khóa"}
                      </button>
                      <button type="button" className="btn btn-quiet btn-sm w-20 px-0 text-link" aria-label={`Cấp gói cho ${user.email}`} onClick={() => open({ kind: "grant", user })}>
                        <PackagePlus aria-hidden="true" className="size-3.5" /> Cấp gói
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ConfirmDialog
        open={Boolean(operation)}
        title={verb}
        confirmLabel={kind !== "grant" || plans.length ? verb : undefined}
        confirmDisabled={kind === "grant" && !planId}
        pending={pending}
        tone={kind === "lock" ? "danger" : "primary"}
        onCancel={() => setOperation(undefined)}
        onConfirm={confirm}
      >
        <p className="wrap-break-word font-medium">{operation?.user.email}</p>
        {kind === "lock" && <p>Tài khoản sẽ bị khóa và đăng xuất khỏi mọi phiên đang hoạt động.</p>}
        {kind === "unlock" && <p>Người dùng có thể đăng nhập lại sau khi mở khóa.</p>}
        {kind === "grant" && (plans.length ? (
          <label className="block">
            <span className="field-label">Gói dịch vụ</span>
            <select className="field" value={planId} onChange={(event) => setPlanId(event.target.value)} disabled={pending}>
              <option value="">Chọn gói dịch vụ</option>
              {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
            </select>
          </label>
        ) : <p>Chưa có gói đang áp dụng để cấp.</p>)}
        <FormErrors errors={errors} />
      </ConfirmDialog>
      {notice && (
        <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 ml-auto flex max-w-sm items-center gap-3 rounded-xl border border-success/25 bg-success-soft p-4 text-sm text-success shadow-lg sm:right-6 sm:bottom-6">
          <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
          <span>{notice}</span>
          <button type="button" aria-label="Đóng thông báo" className="btn btn-quiet pointer-events-auto ml-auto size-7 px-0" onClick={() => setNotice("")}><X aria-hidden="true" className="size-4" /></button>
        </div>
      )}
    </section>
  );
}
