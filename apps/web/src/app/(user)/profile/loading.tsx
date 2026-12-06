export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Đang tải" className="space-y-6">
      <div className="skeleton h-8 w-56" />
      <div className="panel max-w-xl space-y-5 p-5">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-2">
            <div className="skeleton h-4 w-28" />
            <div className="skeleton h-10 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
