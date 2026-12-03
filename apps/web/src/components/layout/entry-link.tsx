import Link from "next/link";
import { Suspense } from "react";

import { getOptionalUser, homeFor } from "@/lib/auth";

type Props = {
  guestLabel: string;
  className: string;
  /** For a signed-in user (not an admin): where to go and what to say, instead of the practice screen. */
  user?: { href: string; label: string };
  /** Where a visitor goes instead of the sign-up page, for example the sign-in page when the action needs an account. */
  guestHref?: string;
};

async function Destination({ guestLabel, className, user: userLink, guestHref = "/register" }: Props) {
  const user = await getOptionalUser();
  const target = user?.role === "USER" ? userLink : undefined;
  return (
    <Link href={target?.href ?? (user ? homeFor(user.role) : guestHref)} className={className}>
      {target?.label ?? (user ? (user.role === "ADMIN" ? "Vào trang quản trị" : "Tiếp tục luyện tập") : guestLabel)}
    </Link>
  );
}

export function EntryLink(props: Props) {
  return (
    <Suspense fallback={<span aria-hidden="true" className={`${props.className} invisible`}>{props.guestLabel}</span>}>
      <Destination {...props} />
    </Suspense>
  );
}
