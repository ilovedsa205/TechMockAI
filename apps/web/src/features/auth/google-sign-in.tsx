import { connection } from "next/server";

import { isGoogleAuthConfigured } from "@/lib/google-auth";

/** Login only admits an account that is already registered; the register page's button may create one. */
export async function GoogleSignIn({ mode = "login" }: { mode?: "login" | "register" }) {
  await connection();
  if (!isGoogleAuthConfigured()) return null;

  return (
    <div className="mb-5">
      <a href={mode === "register" ? "/auth/google/start?mode=register" : "/auth/google/start"} className="btn btn-secondary h-11 w-full">
        {mode === "register" ? "Đăng ký bằng Google" : "Đăng nhập bằng Google"}
      </a>
      <div className="mt-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />hoặc dùng email<span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}

/** Forgot-password: Google proves ownership of the account e-mail, so no mail needs to be sent. */
export async function GoogleResetButton() {
  await connection();
  if (!isGoogleAuthConfigured()) return null;

  return (
    <div className="mb-5">
      <a href="/auth/google/start?mode=reset" className="btn btn-secondary h-11 w-full">Xác nhận qua Google</a>
      <p className="mt-2 text-xs text-muted-foreground">Chọn tài khoản Google có cùng email đã đăng ký. Khớp thì bạn được đặt mật khẩu mới ngay, không cần chờ email.</p>
      <div className="mt-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />hoặc nhận mã qua email<span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}

export function GoogleNotice({ result, linking = false }: { result?: string | string[] | null; linking?: boolean }) {
  let message: string;
  if (linking && result === "linked") {
    return <p role="status" className="mb-4 rounded-md bg-success-soft px-4 py-3 text-sm text-success">Đã liên kết Google. Bạn có thể dùng Google để đăng nhập vào tài khoản này.</p>;
  }
  switch (result) {
    case "cancelled": message = "Bạn đã hủy xác thực với Google. Tài khoản không thay đổi."; break;
    case "conflict": message = linking
      ? "Không thể liên kết. Hãy chọn tài khoản Google dùng đúng email trong hồ sơ và chưa liên kết với tài khoản khác."
      : "Email này đã được liên kết với một tài khoản Google khác. Hãy chọn đúng tài khoản Google đã liên kết, hoặc đăng nhập bằng mật khẩu."; break;
    case "unavailable": message = "Đăng nhập bằng Google hiện không khả dụng. Vui lòng thử lại sau."; break;
    case "noaccount": message = "Email của tài khoản Google này chưa đăng ký TechMock AI. Hãy chọn đúng tài khoản Google hoặc đăng ký mới."; break;
    case "unverified": message = "Email này đã đăng ký nhưng chưa xác minh. Hãy nhập mã xác minh đã gửi tới email, hoặc bấm \"Đăng ký bằng Google\" ở trang đăng ký."; break;
    case "locked": message = "Tài khoản này đang bị khóa hoặc không khớp tài khoản Google đã liên kết. Hãy liên hệ quản trị viên."; break;
    case "failed": message = "Không thể hoàn tất xác thực với Google. Hãy bắt đầu lại."; break;
    default: return null;
  }
  return <p role="status" className="mb-4 rounded-md bg-warning-soft px-4 py-3 text-sm text-warning">{message}</p>;
}
