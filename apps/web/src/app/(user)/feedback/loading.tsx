export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Đang tải" className="space-y-6">
      <div className="skeleton h-8 w-72" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div className="panel space-y-4 p-5">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-28 w-full" />
          <div className="skeleton h-10 w-32" />
        </div>
        <div className="panel divide-y divide-border">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex items-center gap-4 px-4 py-4">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton h-4 flex-1" />
              <div className="skeleton h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
