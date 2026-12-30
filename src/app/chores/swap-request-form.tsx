"use client";

import { useActionState } from "react";
import { createSwapRequest, type SwapActionState } from "@/lib/actions/swap";

const initialState: SwapActionState = { error: null };

type Member = {
  user_id: string;
  profiles: { email: string; display_name: string | null } | null;
};

export default function SwapRequestForm({
  choreId,
  householdId,
  members,
}: {
  choreId: string;
  householdId: string;
  members: Member[];
}) {
  const [state, formAction, pending] = useActionState(
    createSwapRequest,
    initialState,
  );

  return (
    <form action={formAction} className="mt-2 flex items-center gap-2">
      <input type="hidden" name="choreId" value={choreId} />
      <input type="hidden" name="householdId" value={householdId} />

      <select
        name="requestedTo"
        required
        className="rounded border border-rule px-2 py-1 text-sm"
      >
        <option value="">Swap with...</option>
        {members.map((member) => (
          <option key={member.user_id} value={member.user_id}>
            {member.profiles?.display_name || member.profiles?.email}
          </option>
        ))}
      </select>

      <button
        type="submit"
        disabled={pending}
        className="rounded-full border border-amber px-3 py-1 text-xs text-amber disabled:opacity-50"
      >
        {pending ? "Requesting..." : "Request swap"}
      </button>

      {state.error && <p className="text-xs text-red-600">{state.error}</p>}
    </form>
  );
}
