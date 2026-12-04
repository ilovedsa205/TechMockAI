export function FormErrors({ errors }: { errors?: string[] }) {
  if (!errors?.length) {
    return null;
  }

  return (
    <div
      role="alert"
      className="rounded-md border border-destructive/30 bg-danger-soft px-4 py-3 text-sm text-destructive"
    >
      <ul className="list-disc space-y-1 pl-4">
        {errors.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  );
}
