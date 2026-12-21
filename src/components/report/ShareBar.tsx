"use client";

import { useState } from "react";

export function ShareBar({ url, message }: { url: string; message: string }) {
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied("yes");
      setTimeout(() => setCopied("no"), 2_500);
    } catch {
      setCopied("failed");
    }
  }

  const intent = `https://x.com/intent/post?${new URLSearchParams({ text: message, url })}`;
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={copy} className="button button-solid">
          <span aria-live="polite">{copied === "yes" ? "Link copied" : "Copy link"}</span>
        </button>
        <a href={intent} target="_blank" rel="noreferrer" className="button button-plain">
          Post on X
        </a>
      </div>
      {copied === "failed" && (
        <p role="alert" className="mt-2 text-sm">
          Your browser blocked copying. The link is{" "}
          <span className="font-semibold break-all">{url}</span>
        </p>
      )}
    </div>
  );
}
