import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { AssistantChat } from "@/features/assistant/assistant-chat";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Trợ lý" };

export default async function AssistantPage() {
  await requireUser("USER");

  return (
    <>
      <PageHeader
        title="Trợ lý TechMock AI"
        description="Hỏi cách hệ thống hoạt động (phiên phỏng vấn, chấm điểm, lượt dùng, ngôn ngữ, CV) hoặc một khái niệm trong ngân hàng kiến thức ngành (mảng, cấu trúc dữ liệu, JavaScript, SQL, HTTP, Git, thiết kế API, frontend, OOP, kiểm thử và Docker, bảo mật, thiết kế hệ thống, hệ điều hành và mạng, phỏng vấn hành vi, Python, Java, C#, C++)."
      />
      <AssistantChat />
    </>
  );
}
