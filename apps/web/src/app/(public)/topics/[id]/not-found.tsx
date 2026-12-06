import Link from "next/link";

import { EmptyState } from "@/components/app/states";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

export default function TopicNotFound() {
  return (
    <>
      <Navbar />
      <main className="mx-auto min-h-[60vh] w-full max-w-6xl px-4 py-12 sm:px-6">
        <EmptyState
          title="Chủ đề không còn khả dụng"
          description="Chủ đề có thể đã bị gỡ hoặc đường dẫn không đúng. Quay về danh sách để chọn chủ đề khác."
          action={<Link href="/topics" className="btn btn-primary">Về danh sách chủ đề</Link>}
        />
      </main>
      <Footer />
    </>
  );
}
