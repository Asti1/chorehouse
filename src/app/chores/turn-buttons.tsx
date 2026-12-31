"use client";

import { useTransition } from "react";
import {
  completeTurn,
  removeDuty,
  requestTurnSwap,
} from "@/lib/actions/schedule";

export function DoneButton({ entryId }: { entryId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          const { error } = await completeTurn(entryId);
          if (error) alert(error);
        })
      }
      className="ml-2 rounded-full bg-pine px-2 py-0.5 text-xs text-white disabled:opacity-50"
    >
      Done
    </button>
  );
}

export function RemoveButton({
  choreId,
  name,
}: {
  choreId: string;
  name: string;
}) {
  return (
    <button
      aria-label={`Remove ${name}`}
      onClick={() => {
        if (
          confirm(`Remove ${name}, its schedule and the points earned from it?`)
        )
          removeDuty(choreId);
      }}
      className="ml-2 text-ink/40"
    >
      ×
    </button>
  );
}

export function SwapButton({
  entryId,
  others,
}: {
  entryId: string;
  others: { id: string; name: string }[];
}) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Ask someone to cover this turn"
      value=""
      disabled={pending}
      onChange={(e) => {
        const to = e.target.value;
        start(async () => {
          const { error } = await requestTurnSwap(entryId, to);
          if (error) alert(error);
        });
      }}
      className="ml-2 w-16 rounded-full border border-rule text-xs font-normal"
    >
      <option value="">Swap</option>
      {others.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  );
}
