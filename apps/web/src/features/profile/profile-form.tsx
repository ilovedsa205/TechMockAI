"use client";

import { useActionState, useState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import { saveProfileAction, type ProfileState, type ProfileValues } from "@/features/profile/actions";
import type { Option, Profile } from "@/types/api";

function profileValues(profile: Profile): ProfileValues {
  return {
    fullName: profile.fullName,
    phone: profile.phone ?? "",
    skills: profile.skills ?? "",
    desiredPositionId: profile.desiredPosition?.id ?? "",
  };
}

export function ProfileForm({ profile, positions }: { profile: Profile; positions: Option[] }) {
  const [state, action, pending] = useActionState(saveProfileAction, { revision: 0, profile });
  return <ProfileFields key={state.revision} state={state} profile={state.profile ?? profile} positions={positions} action={action} pending={pending} />;
}

function ProfileFields({ state, profile, positions, action, pending }: {
  state: ProfileState;
  profile: Profile;
  positions: Option[];
  action: (data: FormData) => void;
  pending: boolean;
}) {
  const [values, setValues] = useState(state.values ?? profileValues(profile));
  const [cancelled, setCancelled] = useState(false);
  const update = (key: keyof ProfileValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setCancelled(false);
  };
  const currentPosition = profile.desiredPosition;

  return (
    <form action={action} className="panel space-y-4 p-4">
      <h2 className="font-semibold">Thông tin ứng tuyển</h2>
      {!cancelled && <FormErrors errors={state.errors} />}
      {state.saved && !cancelled && (
        <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">
          Đã lưu hồ sơ thành công.
        </p>
      )}
      <fieldset disabled={pending} className="grid gap-3 disabled:opacity-70 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="field-label">Họ và tên</label>
          <input id="fullName" name="fullName" autoComplete="name" required maxLength={150} value={values.fullName} onChange={(event) => update("fullName", event.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="phone" className="field-label">Số điện thoại</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={(event) => update("phone", event.target.value)} className="field" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="desiredPositionId" className="field-label">Vị trí mong muốn</label>
          <select id="desiredPositionId" name="desiredPositionId" value={values.desiredPositionId} onChange={(event) => update("desiredPositionId", event.target.value)} className="field">
            <option value="">Chưa chọn vị trí</option>
            {currentPosition && !positions.some((position) => position.id === currentPosition.id) && <option value={currentPosition.id}>{currentPosition.name} (không còn hoạt động)</option>}
            {positions.map((position) => <option key={position.id} value={position.id}>{position.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="skills" className="field-label">Kỹ năng</label>
          <textarea id="skills" name="skills" rows={3} maxLength={2000} value={values.skills} onChange={(event) => update("skills", event.target.value)} className="field" />
          <p className="field-hint">Để trống để xóa số điện thoại, kỹ năng hoặc vị trí mong muốn.</p>
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "Đang lưu..." : "Lưu thay đổi"}</button>
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => { setValues(profileValues(profile)); setCancelled(true); }}>Hủy thay đổi</button>
      </div>
    </form>
  );
}
