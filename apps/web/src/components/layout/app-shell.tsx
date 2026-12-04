import Link from "next/link";

import { NavLinks, type NavItem } from "@/components/layout/nav-links";
import { logoutAction } from "@/features/auth/actions";
import { homeFor, type CurrentUser } from "@/lib/auth";

export type NavGroup = { heading?: string; items: NavItem[] };

function Brand({ home }: { home: string }) {
  return (
    <Link href={home} className="brand">
      <span className="brand-mark">T</span>
      TechMock AI
    </Link>
  );
}

function UserMenu({ user, compact }: { user: CurrentUser; compact: boolean }) {
  const name = user.fullName || user.email;

  return (
    <div className="flex items-center gap-3">
      <Link href={user.role === "ADMIN" ? "/admin/account" : "/profile"} aria-label="Tài khoản của tôi" title={name} className={`btn btn-quiet btn-sm gap-2 p-0 ${compact ? "" : "sm:pr-2"}`}>
        <span aria-hidden="true" className="avatar">{name.trim().charAt(0).toUpperCase()}</span>
        {!compact && <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline">{name}</span>}
      </Link>
      <form action={logoutAction}>
        <button type="submit" className="btn btn-quiet btn-sm">
          Đăng xuất
        </button>
      </form>
    </div>
  );
}

/**
 * Shell for signed-in areas. `top`: one bar with the navigation inside (few destinations).
 * `side`: a bar plus a sidebar (many destinations); under 64rem the sidebar becomes a scrolling strip.
 */
export function AppShell({
  user,
  groups,
  variant,
  children,
}: {
  user: CurrentUser;
  groups: NavGroup[];
  variant: "top" | "side";
  children: React.ReactNode;
}) {
  const allItems = groups.flatMap((group) => group.items);
  // The top bar variant has few destinations and reading-width pages, so bar and content share one centred width.
  const width = variant === "top" ? "max-w-6xl" : "max-w-[88rem]";

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-card">
        <div className={`mx-auto flex h-14 ${width} items-center justify-between gap-6 px-4 sm:px-6`}>
          <div className="flex min-w-0 items-center gap-6 xl:gap-8">
            <Brand home={homeFor(user.role)} />
            {variant === "top" && (
              <nav aria-label="Điều hướng chính" className="hidden xl:block">
                <NavLinks items={allItems} orientation="row" />
              </nav>
            )}
          </div>
          <UserMenu user={user} compact={variant === "top"} />
        </div>
        {variant === "top" && (
          <nav aria-label="Điều hướng chính" className="overflow-x-auto border-t border-border px-4 py-1 xl:hidden">
            <NavLinks items={allItems} orientation="row" />
          </nav>
        )}
        {variant === "side" && (
          <nav aria-label="Điều hướng quản trị" className="overflow-x-auto border-t border-border px-4 py-1 lg:hidden">
            <NavLinks items={allItems} orientation="row" />
          </nav>
        )}
      </header>
      <div className={`mx-auto flex w-full ${width} flex-1`}>
        {variant === "side" && (
          <aside className="hidden w-60 shrink-0 border-r border-border lg:block">
            <nav aria-label="Điều hướng quản trị" className="sticky top-14.25 max-h-[calc(100dvh-3.5625rem)] divide-y divide-border overflow-y-auto px-3 py-5">
              {groups.map((group) => (
                <div key={group.heading ?? group.items[0]?.href} className="py-4 first:pt-0 last:pb-0">
                  {group.heading && (
                    <p className="mb-2 px-3 text-base font-bold text-foreground">{group.heading}</p>
                  )}
                  <NavLinks items={group.items} orientation="column" />
                </div>
              ))}
            </nav>
          </aside>
        )}
        <main className="min-w-0 flex-1 px-4 pb-24 pt-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
