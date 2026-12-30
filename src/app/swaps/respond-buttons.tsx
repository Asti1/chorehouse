"use client";

import { useTransition } from "react";
import { respondToSwapRequest } from "@/lib/actions/swap";

export default function RespondButtons({ requestId }: { requestId: string }) {
  const [isPending, startTransition] = useTransition();

  function respond(accept: boolean) {
    startTransition(async () => {
      await respondToSwapRequest(requestId, accept);
    });
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={() => respond(true)}
        disabled={isPending}
        className="rounded-full bg-pine px-3 py-1 text-xs text-white disabled:opacity-50"
      >
        Accept
      </button>
      <button
        onClick={() => respond(false)}
        disabled={isPending}
        className="rounded-full border border-rule px-3 py-1 text-xs disabled:opacity-50"
      >
        Decline
      </button>
    </div>
  );
}
