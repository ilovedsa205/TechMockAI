import { RetryButton } from "@/components/app/retry-button";

/** Empty region: what belongs here and the one action that fills it. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** Failed region: what broke, and how to retry. Never shown as an empty list. */
export function ErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-lg border border-destructive/30 bg-danger-soft px-5 py-4 text-sm text-destructive">
      <p className="font-medium">Không tải được dữ liệu</p>
      <p className="mt-1">{message}</p>
      <RetryButton />
    </div>
  );
}

/** Skeleton shaped like a titled list/table, used by loading.tsx files. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Đang tải" className="space-y-4">
      <div className="skeleton h-8 w-64" />
      <div className="panel divide-y divide-border">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-4">
            <div className="skeleton h-4 flex-1" />
            <div className="skeleton h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
