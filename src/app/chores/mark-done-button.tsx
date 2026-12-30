"use client";

import { useState, useTransition } from "react";
import { markChoreDone } from "@/lib/actions/chore-log";

export default function MarkDoneButton({
  choreId,
  householdId,
}: {
  choreId: string;
  householdId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    startTransition(async () => {
      const result = await markChoreDone(choreId, householdId);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={isPending}
        className="rounded-full bg-pine px-3 py-1.5 text-sm text-white disabled:opacity-50"
      >
        {isPending ? "Saving…" : "Mark done"}
      </button>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}
