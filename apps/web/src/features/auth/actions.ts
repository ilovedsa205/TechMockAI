"use server";

import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import { clearSessionCookie, setSessionCookie } from "@/lib/session";

export type FormState = {
  errors?: string[];
  /** A success message that keeps the form on screen (for example "check your e-mail"). */
  notice?: string;
  /** Echoed back so a failed submit does not wipe the form. */
  values?: Record<string, string>;
};

type LoginResult = {
  accessToken: string;
  expiresAt: string;
  user: { role: "USER" | "ADMIN" };
};

function text(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

function failure(error: unknown, values: Record<string, string>): FormState {
  if (error instanceof ApiError) {
    return { errors: error.messages, values };
  }

  return { errors: ["Không thể kết nối tới máy chủ. Vui lòng thử lại sau."], values };
}

/** Only an address inside this site may be used after sign-in; anything else is ignored so the form cannot redirect elsewhere. */
function safeNext(value: string): string | null {
  return value.length <= 200 && /^\/(?![/\\])[\w\-./?=&%]*$/.test(value) ? value : null;
}

/** UC32 - sign in, then send the user to the area matching the role stored on the server. */
export async function loginAction(_: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  let role: "USER" | "ADMIN";

  try {
    const result = await api<LoginResult>("/auth/login", {
      method: "POST",
      body: { email: values.email, password: text(formData, "password") },
    });

    await setSessionCookie(result.accessToken, new Date(result.expiresAt));
    role = result.user.role;
  } catch (error) {
    if (error instanceof ApiError && error.code === "EMAIL_NOT_VERIFIED") {
      // Send a fresh code so the user can finish straight away; a failure here just means "use Gửi lại mã" on the next page.
      await api("/auth/resend-verification", { method: "POST", body: { email: values.email } }).catch(() => undefined);
      redirect(`/verify-email?email=${encodeURIComponent(values.email)}`);
    }

    return failure(error, values);
  }

  redirect(role === "ADMIN" ? "/admin/dashboard" : (safeNext(text(formData, "next")) ?? "/interview"));
}

/** UC03 - register, then ask for the e-mailed 6-digit code before the first sign-in. */
export async function registerAction(_: FormState, formData: FormData): Promise<FormState> {
  const values = { fullName: text(formData, "fullName"), email: text(formData, "email") };

  try {
    await api("/auth/register", {
      method: "POST",
      body: {
        ...values,
        password: text(formData, "password"),
        confirmPassword: text(formData, "confirmPassword"),
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) {
      return { errors: ["Dịch vụ gửi mã xác minh chưa sẵn sàng. Vui lòng thử lại sau."], values };
    }
    return failure(error, values);
  }

  redirect(`/verify-email?email=${encodeURIComponent(values.email)}`);
}

/**
 * One action for both buttons of the verification page, so a new result always replaces the previous one:
 * "Xác minh email" confirms the code and goes to the login page, "Gửi lại mã" (intent=resend) mails a new code.
 */
export async function verifyEmailAction(_: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email"), code: text(formData, "code") };

  if (formData.get("intent") === "resend") {
    try {
      await api("/auth/resend-verification", { method: "POST", body: { email: values.email } });
    } catch (error) {
      if (error instanceof ApiError && error.status === 503) {
        return { errors: ["Dịch vụ gửi mã xác minh chưa sẵn sàng. Vui lòng thử lại sau."], values };
      }
      return failure(error, values);
    }

    return { notice: "Đã gửi mã xác minh mới tới email của bạn. Mã cũ không còn dùng được.", values: { ...values, code: "" } };
  }

  try {
    await api("/auth/verify-email", { method: "POST", body: values });
  } catch (error) {
    return failure(error, values);
  }

  redirect("/login?verified=1");
}

/** The user closes their own account. The API anonymises it and revokes every session; the cookie is dropped here too. */
export async function closeAccountAction(_: FormState, formData: FormData): Promise<FormState> {
  if (formData.get("understood") !== "yes") {
    return { errors: ["Hãy tích ô xác nhận bạn hiểu việc đóng tài khoản không thể hoàn tác."] };
  }

  try {
    await api("/auth/close-account", {
      method: "POST",
      auth: true,
      body: { password: text(formData, "password") || undefined, confirmEmail: text(formData, "confirmEmail") || undefined },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");

    return failure(error, {});
  }

  await clearSessionCookie();
  redirect("/login?closed=1");
}

/** UC32 alternative flow - ask for a 6-digit code by e-mail; an unregistered, locked or password-less account is refused. */
export async function forgotPasswordAction(_: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };

  try {
    await api("/auth/forgot-password", { method: "POST", body: values });
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) {
      return { errors: ["Dịch vụ gửi mã xác nhận chưa sẵn sàng. Vui lòng thử lại sau."], values };
    }
    return failure(error, values);
  }

  redirect(`/reset-password?email=${encodeURIComponent(values.email)}`);
}

/** Choose a new password with the 6-digit code from the e-mail, then go to the login page. */
export async function resetPasswordWithCodeAction(_: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email"), code: text(formData, "code") };

  try {
    await api("/auth/reset-password/code", {
      method: "POST",
      body: {
        ...values,
        password: text(formData, "password"),
        confirmPassword: text(formData, "confirmPassword"),
      },
    });
  } catch (error) {
    return failure(error, values);
  }

  redirect("/login?reset=1");
}

/** Choose a new password with the one-time token from the Google confirmation, then go to the login page. */
export async function resetPasswordAction(_: FormState, formData: FormData): Promise<FormState> {
  try {
    await api("/auth/reset-password", {
      method: "POST",
      body: {
        token: text(formData, "token"),
        password: text(formData, "password"),
        confirmPassword: text(formData, "confirmPassword"),
      },
    });
  } catch (error) {
    return failure(error, {});
  }

  redirect("/login?reset=1");
}

/** Signed-in user or admin changes the password; the current session stays valid, every other one is signed out. */
export async function changePasswordAction(_: FormState, formData: FormData): Promise<FormState> {
  try {
    await api("/auth/change-password", {
      method: "POST",
      auth: true,
      body: {
        currentPassword: text(formData, "currentPassword"),
        password: text(formData, "password"),
        confirmPassword: text(formData, "confirmPassword"),
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");

    return failure(error, {});
  }

  return { notice: "Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất." };
}

export async function logoutAction(): Promise<void> {
  try {
    await api("/auth/logout", { method: "POST", auth: true });
  } catch (error) {
    // An already-expired session is fine; anything else must surface.
    if (!(error instanceof ApiError && error.status === 401)) {
      throw error;
    }
  }

  await clearSessionCookie();
  redirect("/login");
}
