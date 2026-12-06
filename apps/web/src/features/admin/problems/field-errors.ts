/** API validation messages arrive as "field: text". Split them into per-field messages and the remainder. */
export function splitErrors(errors: string[] | undefined, fields: readonly string[]) {
  const byField: Record<string, string[]> = {};
  const rest: string[] = [];
  for (const error of errors ?? []) {
    const field = fields.find((name) => error.startsWith(`${name}: `));
    if (field) (byField[field] ??= []).push(error.slice(field.length + 2));
    else rest.push(error);
  }
  return { byField, rest };
}
