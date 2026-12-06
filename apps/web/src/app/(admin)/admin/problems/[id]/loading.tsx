export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Đang tải" className="space-y-6">
      <div className="skeleton h-8 w-72" />
      <div className="panel space-y-5 p-5">
        <div className="skeleton h-10 w-full" />
        <div className="skeleton h-56 w-full" />
        <div className="skeleton h-10 w-full" />
      </div>
    </div>
  );
}
