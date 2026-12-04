"use client";

import { PageHeader } from "@/components/app/page-header";

/**
 * The browser already blocks files over 5 MB. A request that gets past it (a script, or a file over the Server Action
 * body limit) is rejected by Next.js before the form action runs, and lands here instead of a generic crash page.
 */
export default function CvError({ reset }: { reset: () => void }) {
  return (
    <>
      <PageHeader title="CV của tôi" />
      <div role="alert" className="rounded-lg border border-destructive/30 bg-danger-soft px-5 py-4 text-sm text-destructive">
        <p className="font-medium">Không xử lý được yêu cầu CV</p>
        <p className="mt-1">Tệp CV chỉ được là PDF hoặc DOCX và tối đa 5 MB. Nếu tệp của bạn nhỏ hơn, hãy thử lại sau ít phút. Dữ liệu CV đã lưu không bị ảnh hưởng.</p>
        <button type="button" onClick={reset} className="btn btn-secondary mt-3">
          Thử lại
        </button>
      </div>
    </>
  );
}
