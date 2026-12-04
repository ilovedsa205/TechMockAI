export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Đang tải" className="space-y-6">
      <div className="skeleton h-8 w-48" />
      <div className="flex gap-3">
        <div className="skeleton h-10 w-44" />
        <div className="skeleton h-10 w-44" />
        <div className="skeleton h-10 w-24" />
      </div>
      <div className="panel grid gap-px overflow-hidden bg-border sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-3 bg-card p-4">
            <div className="skeleton h-4 w-32" />
            <div className="skeleton h-9 w-20" />
            <div className="skeleton h-4 w-40" />
          </div>
        ))}
      </div>
      <div className="skeleton h-56 w-full" />
    </div>
  );
}
