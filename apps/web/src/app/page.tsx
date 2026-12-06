import Link from "next/link";
import { Suspense } from "react";

import { EntryLink } from "@/components/layout/entry-link";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { PlanList } from "@/features/subscription/plan-list";

// The default rubric as seeded; administrators can publish new versions.
const rubric = [
  { name: "Tính đúng đắn của mã", weight: 30, note: "Kết quả đúng trên Test Case mẫu và Test Case ẩn." },
  { name: "Tư duy giải quyết vấn đề", weight: 25, note: "Cách phân tích đề và chia nhỏ vấn đề." },
  { name: "Hiệu năng và độ phức tạp", weight: 15, note: "Thuật toán và cấu trúc dữ liệu phù hợp." },
  { name: "Chất lượng mã", weight: 15, note: "Đặt tên, cấu trúc, khả năng bảo trì." },
  { name: "Giao tiếp và trình bày", weight: 15, note: "Trả lời mạch lạc, giải thích được lựa chọn." },
];

// Languages the code sandbox can run (apps/api/src/sandbox/code-runner.service.ts).
const languages = ["Python", "JavaScript", "TypeScript", "Java", "C++", "C", "Go", "Rust", "PHP", "Ruby"];

const steps = [
  {
    title: "Chọn vị trí, chủ đề và thời lượng",
    body: "Có thể tải CV để câu hỏi sát với kinh nghiệm của bạn. Đồng hồ chỉ chạy khi bạn bấm bắt đầu.",
  },
  {
    title: "Trả lời người phỏng vấn AI",
    body: "Hai câu thảo luận và một bài lập trình từ ngân hàng đề. Mỗi câu trả lời có nhận xét, và bạn có thể xin gợi ý trong giới hạn của gói.",
  },
  {
    title: "Viết và chạy mã ngay trong phiên",
    body: "Mã chạy trong container cách ly, không có mạng, so với Test Case mẫu. Test Case ẩn chỉ dùng khi chấm.",
  },
  {
    title: "Nhận báo cáo theo rubric",
    body: "Điểm từng tiêu chí, điểm mạnh, điểm cần cải thiện và đề xuất tối ưu mã. Mọi phiên được lưu để xem lại.",
  },
];

export default function Home() {
  return (
    <>
      <Navbar />

      <main>
        <section className="relative overflow-clip border-b border-border">
          <div aria-hidden="true" className="dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_30%_40%,black,transparent_70%)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:py-24">
            <div>
              <h1 className="max-w-xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
                Luyện phỏng vấn kỹ thuật <span className="text-brand">như thật.</span>
              </h1>
              <p className="mt-5 max-w-lg text-lg leading-8 text-muted-foreground">
                Trả lời câu hỏi, viết mã chạy được và nhận điểm theo tiêu chí rõ ràng, bằng tiếng Việt.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <EntryLink guestLabel="Bắt đầu miễn phí" className="btn btn-primary h-11 px-6" />
                <Link href="/topics" className="btn btn-secondary h-11 px-6">Xem chủ đề mẫu</Link>
              </div>
              <ul aria-label="Ngôn ngữ chạy mã được hỗ trợ" className="mt-8 flex max-w-lg flex-wrap gap-2">
                {languages.map((name) => (
                  <li key={name} className="chip">{name}</li>
                ))}
              </ul>
            </div>

            <figure aria-label="Trọng số các tiêu chí chấm điểm mặc định" className="panel rounded-2xl p-6 sm:p-8">
              <figcaption className="flex items-end justify-between gap-4">
                <span className="max-w-44 text-xl font-semibold leading-tight tracking-tight">Thang điểm phỏng vấn</span>
                <span className="num text-4xl font-semibold tracking-tight">100 <span className="text-sm font-normal text-muted-foreground">điểm</span></span>
              </figcaption>
              <div aria-hidden="true" className="my-6 flex h-3 gap-1 overflow-hidden rounded-full">
                {rubric.map((item, i) => <span key={item.name} style={{ flex: item.weight, backgroundColor: `var(--chart-${i + 1})` }} />)}
              </div>
              <ul className="divide-y divide-border">
                {rubric.map((item, i) => (
                  <li key={item.name} className="flex items-center gap-3 py-2.5 text-sm last:pb-0">
                    <span aria-hidden="true" className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: `var(--chart-${i + 1})` }} />
                    <span>{item.name}</span>
                    <span className="num ml-auto font-medium">{item.weight}%</span>
                  </li>
                ))}
              </ul>
            </figure>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-14 border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="max-w-lg text-3xl font-semibold tracking-tight">Một phiên phỏng vấn diễn ra thế nào</h2>
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <li key={step.title} className="panel panel-lift flex flex-col gap-3 p-5">
                  <span className="num flex size-8 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">{index + 1}</span>
                  <h3 className="font-medium leading-snug">{step.title}</h3>
                  <p className="text-sm leading-6 text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="rubric" className="scroll-mt-14 border-b border-border">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">Điểm số có cách tính</h2>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Mỗi tiêu chí có điểm tối đa và trọng số. Điểm quy đổi bằng điểm đạt chia điểm tối đa, nhân trọng số, cộng lại trên thang 100. Báo cáo cũ giữ nguyên rubric đã dùng khi chấm.
              </p>
            </div>
            <div className="panel overflow-x-auto">
              <table className="data-table">
                <caption>Rubric mặc định</caption>
                <thead>
                  <tr>
                    <th scope="col">Tiêu chí</th>
                    <th scope="col" className="text-right">Trọng số</th>
                    <th scope="col">Đánh giá điều gì</th>
                  </tr>
                </thead>
                <tbody>
                  {rubric.map((item) => (
                    <tr key={item.name}>
                      <td className="font-medium">{item.name}</td>
                      <td className="num text-right">{item.weight}%</td>
                      <td className="text-muted-foreground">{item.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-14 border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="text-3xl font-semibold tracking-tight">Bảng giá</h2>
            <p className="mt-3 max-w-xl text-sm text-muted-foreground">
              Giá và hạn mức lấy từ cấu hình hiện hành của hệ thống. Thanh toán bằng mã QR; hiện là mã ảo để thử nghiệm.
            </p>
            <div className="mt-8">
              <Suspense fallback={<div aria-busy="true" className="skeleton h-40 w-full max-w-sm" />}>
                <PlanList />
              </Suspense>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6">
          <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 overflow-hidden rounded-2xl bg-primary px-8 py-12 text-primary-foreground">
            <div aria-hidden="true" className="absolute inset-0 [background-image:radial-gradient(oklch(1_0_0/0.09)_1px,transparent_1px)] [background-size:22px_22px]" />
            <h2 className="relative max-w-md text-2xl font-semibold tracking-tight">Phiên đầu tiên chỉ mất vài phút để thiết lập.</h2>
            <EntryLink guestLabel="Tạo tài khoản" className="btn relative h-11 bg-primary-foreground px-6 text-primary hover:bg-primary-foreground/90" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
