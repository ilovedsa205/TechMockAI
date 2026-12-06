export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Đang tải" className="space-y-6">
      <div className="skeleton h-8 w-72" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="panel space-y-3 p-5">
          <div className="skeleton h-4 w-40" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-2/3" />
        </div>
        <div className="panel space-y-3 p-5">
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-28 w-full" />
          <div className="skeleton h-10 w-28" />
        </div>
      </div>
    </div>
  );
}
