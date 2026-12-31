"use client";

import { useTransition } from "react";
import { respondToSwapRequest } from "@/lib/actions/swap";

export default function RespondButtons({ requestId }: { requestId: string }) {
  const [pending, start] = useTransition();

  function respond(accept: boolean) {
    start(async () => {
      const result = await respondToSwapRequest(requestId, accept);
      if (result?.error) alert(result.error);
    });
  }

  return (
    <div className="flex shrink-0 gap-2">
      <button
        onClick={() => respond(true)}
        disabled={pending}
        className="rounded-full bg-pine px-3 py-1 text-xs text-white disabled:opacity-50"
      >
        Accept
      </button>
      <button
        onClick={() => respond(false)}
        disabled={pending}
        className="rounded-full border border-rule px-3 py-1 text-xs disabled:opacity-50"
      >
        Decline
      </button>
    </div>
  );
}
