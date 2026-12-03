import Link from "next/link";

/** A failed region says so and offers a retry of the whole page; it never shows 0. */
export function RegionError({ retryHref }: { retryHref: string }) {
  return (
    <div role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm text-destructive">
      <p className="font-medium">Không tải được số liệu này</p>
      <p className="mt-1">
        Các phần khác vẫn hiển thị bình thường.{" "}
        <Link href={retryHref} className="underline underline-offset-4">
          Thử lại
        </Link>
      </p>
    </div>
  );
}

export function NoData() {
  return <p className="text-sm text-muted-foreground">Chưa có dữ liệu trong kỳ</p>;
}

/** Heading of a dashboard section. */
export function RegionHeading({ id, title }: { id: string; title: string }) {
  return (
    <h2 id={id} className="mb-3 text-lg font-semibold">
      {title}
    </h2>
  );
}
