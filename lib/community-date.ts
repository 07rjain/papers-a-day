const dateFormat = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function formatCommunityDate(value: string) {
  return dateFormat.format(new Date(value));
}
