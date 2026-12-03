"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

export function PasswordInput({ name, autoComplete, minLength }: {
  name: "password" | "confirmPassword" | "currentPassword";
  autoComplete: "current-password" | "new-password";
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);
  const fieldLabel = name === "confirmPassword" ? "mật khẩu xác nhận" : name === "currentPassword" ? "mật khẩu hiện tại" : "mật khẩu";
  const toggleLabel = `${visible ? "Ẩn" : "Hiện"} ${fieldLabel}`;
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <input
        id={name}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        minLength={minLength}
        required
        className="field pr-12 [&::-ms-reveal]:hidden"
      />
      <button
        type="button"
        aria-label={toggleLabel}
        aria-controls={name}
        title={toggleLabel}
        onClick={() => setVisible((value) => !value)}
        className="btn btn-quiet absolute inset-y-0 right-1 my-auto size-9 px-0 text-muted-foreground"
      >
        <Icon className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
