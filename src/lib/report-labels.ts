/**
 * Published reports only carry generic line names. The browser that made a report keeps the names
 * the user typed, so they still see their own.
 */
const key = (reportId: string) => `overkill:labels:${reportId}`;

export function saveLabels(reportId: string, labels: readonly string[]): void {
  try {
    localStorage.setItem(key(reportId), JSON.stringify(labels));
  } catch {
    // Without storage the owner sees the generic names too.
  }
}

export function readLabels(reportId: string): string | null {
  try {
    return localStorage.getItem(key(reportId));
  } catch {
    return null;
  }
}
