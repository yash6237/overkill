"use client";

import { useSyncExternalStore } from "react";
import { readLabels } from "@/lib/report-labels";

const neverChanges = () => () => {};

/** Shows the name the user typed if this browser made the report, and the public name otherwise. */
export function LineLabel({
  reportId,
  index,
  publicLabel,
}: {
  reportId: string;
  index: number;
  publicLabel: string;
}) {
  const saved = useSyncExternalStore(
    neverChanges,
    () => readLabels(reportId),
    () => null,
  );
  if (!saved) return publicLabel;
  try {
    return (JSON.parse(saved) as string[])[index] || publicLabel;
  } catch {
    return publicLabel;
  }
}
