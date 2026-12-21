import { useSyncExternalStore } from "react";
import { findModel } from "@/lib/catalog";
import { emptyLine, type Draft } from "./draft";

const KEY = "overkill:draft:v1";
const INITIAL: Draft = { description: "", lines: [emptyLine("first")], excludedProviders: [] };

let current: Draft | undefined;
const listeners = new Set<() => void>();

function load(): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Draft | null;
    if (!saved?.lines?.length) return INITIAL;
    // Saved drafts can outlive a model or a field, so fill gaps and drop what we no longer know.
    const lines = saved.lines.map((line) => {
      const complete = { ...emptyLine(line.id), ...line };
      return findModel(complete.modelId)
        ? complete
        : { ...complete, modelId: emptyLine("").modelId };
    });
    return { ...INITIAL, ...saved, lines };
  } catch {
    return INITIAL; // Storage is blocked or the saved value is damaged.
  }
}

const getSnapshot = () => (current ??= load());

export function updateDraft(change: (draft: Draft) => Draft): void {
  current = change(getSnapshot());
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private mode or full storage: the form still works, it just will not survive a reload.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

/** The form's contents, saved on every change so a reload never loses them. */
export function useDraft(): Draft {
  return useSyncExternalStore(subscribe, getSnapshot, () => INITIAL);
}
