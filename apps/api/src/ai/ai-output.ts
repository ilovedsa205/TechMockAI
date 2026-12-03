/** Read a string field from untrusted AI JSON; anything that is not a string counts as empty. */
export function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}
