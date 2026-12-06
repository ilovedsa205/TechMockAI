import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ErrorState } from "@/components/app/states";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { api, ApiError } from "@/lib/api";
import type { PublicTopicDetail } from "@/types/api";

type Props = { params: Promise<{ id: string }> };

async function Topic({ params }: Props) {
  const { id } = await params;
  let topic: PublicTopicDetail;

  try {
    topic = await api<PublicTopicDetail>(`/public/topics/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();

    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  return (
    <article className="max-w-2xl space-y-6">
      <Link href="/topics" className="link text-sm">Tất cả chủ đề</Link>
      <h1 className="text-3xl font-semibold tracking-tight">{topic.name}</h1>
      <p className="leading-7 text-muted-foreground">{topic.description}</p>
      {topic.samplePosition && <p className="text-sm">Vị trí: {topic.samplePosition.name}</p>}
      <section className="panel p-5">
        <h2 className="font-medium">Nội dung mẫu</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{topic.sampleContent ?? "Chưa có nội dung mẫu."}</p>
      </section>
      <p className="text-sm text-muted-foreground">
        Xem mẫu không tạo phiên phỏng vấn. <Link href="/register" className="link">Đăng ký</Link> hoặc <Link href="/login" className="link">đăng nhập</Link> để bắt đầu luyện.
      </p>
    </article>
  );
}

export default function TopicPage(props: Props) {
  return (
    <>
      <Navbar />
      <main className="mx-auto min-h-[60vh] w-full max-w-6xl px-4 py-12 sm:px-6">
        <Suspense fallback={<div aria-busy="true" className="skeleton h-48 w-full max-w-2xl" />}>
          <Topic {...props} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
