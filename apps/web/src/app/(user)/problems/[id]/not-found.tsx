import Link from "next/link";

import { EmptyState } from "@/components/app/states";

export default function ProblemNotFound() {
  return (
    <EmptyState
      title="Bài toán không còn khả dụng"
      description="Bài toán có thể đã bị gỡ hoặc đường dẫn không đúng. Quay về danh sách để chọn bài khác."
      action={<Link href="/problems" className="btn btn-primary">Về danh sách bài toán</Link>}
    />
  );
}
