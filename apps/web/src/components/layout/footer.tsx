import Link from "next/link";

const columns = [
  {
    heading: "Sản phẩm",
    links: [
      { label: "Cách hoạt động", href: "/#how-it-works" },
      { label: "Chấm điểm", href: "/#rubric" },
      { label: "Chủ đề mẫu", href: "/topics" },
      { label: "Bảng giá", href: "/#pricing" },
    ],
  },
  {
    heading: "Tài khoản",
    links: [
      { label: "Đăng ký", href: "/register" },
      { label: "Đăng nhập", href: "/login" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="font-semibold tracking-tight">TechMock AI</p>
          <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
            Website giả lập phỏng vấn và đánh giá kỹ năng lập trình tích hợp AI. Đồ án CDIO SE447 G, Trường Đại học Duy Tân.
          </p>
        </div>
        {columns.map((column) => (
          <nav key={column.heading} aria-label={column.heading}>
            <p className="text-sm font-medium">{column.heading}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-muted-foreground hover:text-foreground">{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="border-t border-border py-5 text-center text-sm text-muted-foreground">© 2026 TechMock AI</p>
    </footer>
  );
}
