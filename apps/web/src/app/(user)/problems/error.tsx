"use client";

import { PageHeader } from "@/components/app/page-header";

export default function ProblemsError({ reset }: { reset: () => void }) {
  return (
    <>
      <PageHeader title="Ngân hàng bài toán" />
      <div role="alert" className="rounded-lg border border-destructive/30 bg-danger-soft px-5 py-4 text-sm text-destructive">
        <p className="font-medium">Không tải được dữ liệu</p>
        <p className="mt-1">Đã có lỗi khi tải bài toán. Dữ liệu của bạn không bị ảnh hưởng.</p>
        <button type="button" onClick={reset} className="btn btn-secondary mt-3">
          Thử lại
        </button>
      </div>
    </>
  );
}
