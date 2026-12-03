const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
});

/** "14:05 29/11/2026" in Vietnam time, identical on server and browser. */
export function formatDateTime(iso: string) {
  const value = Object.fromEntries(parts.formatToParts(new Date(iso)).map((part) => [part.type, part.value]));
  return `${value.hour === "24" ? "00" : value.hour}:${value.minute} ${value.day}/${value.month}/${value.year}`;
}
