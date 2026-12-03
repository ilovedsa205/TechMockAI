type AccountSummaryProps = {
  fullName: string;
  email: string;
  role: "USER" | "ADMIN";
  createdAt?: string;
};

const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "Asia/Ho_Chi_Minh" });

export function AccountSummary({ fullName, email, role, createdAt }: AccountSummaryProps) {
  const name = fullName.trim();
  return (
    <section className="panel" aria-label="Thông tin tài khoản">
      <div className="flex items-center gap-4 rounded-t-xl border-b border-border bg-brand-soft/40 px-5 py-5">
        <span className="avatar size-12 text-lg" aria-hidden="true">{(name || email).charAt(0).toUpperCase()}</span>
        <div className="min-w-0">
          <h2 className="wrap-break-word text-xl font-semibold tracking-tight">{name || "Chưa có tên hiển thị"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{role === "ADMIN" ? "Quản trị viên" : "Người dùng"}</p>
        </div>
      </div>
      <dl className="divide-y divide-border px-5 text-sm">
        <div className="grid gap-1 py-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3">
          <dt className="text-muted-foreground">Email đăng nhập</dt>
          <dd className="wrap-break-word font-medium">{email}</dd>
        </div>
        {createdAt && (
          <div className="grid gap-1 py-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3">
            <dt className="text-muted-foreground">Ngày tham gia</dt>
            <dd><time dateTime={createdAt}>{date.format(new Date(createdAt))}</time></dd>
          </div>
        )}
      </dl>
    </section>
  );
}
