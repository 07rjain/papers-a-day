import type { PaperMeta } from "./types";

export function formatSent(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function padNumber(n: number): string {
  return String(n).padStart(2, "0");
}

export function readingTitle(paper: PaperMeta): string {
  return `${paper.shortName} - ${paper.beginnerQuestion}`;
}
