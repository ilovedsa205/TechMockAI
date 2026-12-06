import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, ErrorState } from "@/components/app/states";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { api, ApiError } from "@/lib/api";
import type { PublicTopic } from "@/types/api";

export const metadata = { title: "Chủ đề phỏng vấn mẫu" };

async function Topics() {
  let topics: PublicTopic[];

  try {
    topics = await api<PublicTopic[]>("/public/topics");
  } catch (error) {
    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  if (topics.length === 0) {
    return <EmptyState title="Chưa có chủ đề mẫu công khai" description="Quản trị viên chưa công khai chủ đề nào." />;
  }

  return (
    <ul className="divide-y divide-border border-y border-border">
      {topics.map((topic) => (
        <li key={topic.id} className="grid gap-1 py-5 sm:grid-cols-[minmax(0,18rem)_1fr] sm:gap-8">
          <h2 className="font-medium">
            <Link href={`/topics/${topic.id}`} className="link text-foreground">{topic.name}</Link>
          </h2>
          <div>
            <p className="text-sm leading-6 text-muted-foreground">{topic.description}</p>
            {topic.samplePosition && <p className="mt-1 text-sm">Vị trí: {topic.samplePosition.name}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function TopicsPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto min-h-[60vh] w-full max-w-6xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">Chủ đề phỏng vấn mẫu</h1>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">Xem trước các chủ đề bạn có thể luyện. Xem chủ đề không tạo phiên phỏng vấn.</p>
        <div className="mt-8">
          <Suspense fallback={<div aria-busy="true" className="skeleton h-48 w-full" />}>
            <Topics />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
