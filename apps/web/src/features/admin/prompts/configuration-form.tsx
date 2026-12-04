"use client";

import { useActionState, useState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import type { FormState } from "@/features/admin/shared/format";

import { createConfigurationAction } from "./actions";

export function ConfigurationForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createConfigurationAction, {});
  const [providerName, setProviderName] = useState("");
  const [modelName, setModelName] = useState("");
  const [parameters, setParameters] = useState('{\n  "temperature": 0.4\n}');

  return (
    <form action={action} className="panel space-y-4 p-4">
      <h2 className="font-medium">Thêm cấu hình AI</h2>
      <FormErrors errors={state.errors} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cfg-provider" className="field-label">Dịch vụ</label>
          <input id="cfg-provider" name="providerName" required maxLength={100} value={providerName} onChange={(event) => setProviderName(event.target.value)} className="field" placeholder="OpenAI" />
        </div>
        <div>
          <label htmlFor="cfg-model" className="field-label">Mô hình</label>
          <input id="cfg-model" name="modelName" required maxLength={150} value={modelName} onChange={(event) => setModelName(event.target.value)} className="field" placeholder="gpt-4o-mini" />
        </div>
      </div>
      <div>
        <label htmlFor="cfg-params" className="field-label">Tham số (JSON)</label>
        <textarea id="cfg-params" name="parameters" rows={5} value={parameters} onChange={(event) => setParameters(event.target.value)} className="field font-mono text-[13px]" spellCheck={false} />
        <p className="field-hint">Chỉ tham số sinh văn bản như temperature, max_tokens. Khóa API đặt ở biến môi trường của máy chủ, không nhập ở đây. Cấu hình đã tạo không sửa được.</p>
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending ? "Đang lưu..." : "Tạo cấu hình"}
      </button>
    </form>
  );
}
