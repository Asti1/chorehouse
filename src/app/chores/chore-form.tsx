"use client";

import { useActionState } from "react";
import { createChore, type ChoreActionState } from "@/lib/actions/chore";

const initialState: ChoreActionState = { error: null };

type Member = {
  user_id: string;
  profiles: { email: string; display_name: string | null } | null;
};

export default function ChoreForm({
  householdId,
  members,
}: {
  householdId: string;
  members: Member[];
}) {
  const [state, formAction, pending] = useActionState(
    createChore,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-3 rounded border p-4">
      <input type="hidden" name="householdId" value={householdId} />

      <input
        name="name"
        placeholder="Chore name"
        required
        className="w-full rounded border px-3 py-2"
      />
      <input
        name="description"
        placeholder="Description (optional)"
        className="w-full rounded border px-3 py-2"
      />
      <input
        name="points"
        type="number"
        placeholder="Points"
        defaultValue={1}
        min={1}
        className="w-full rounded border px-3 py-2"
      />
      <input
        name="dueDate"
        type="date"
        className="w-full rounded border border-rule px-3 py-2"
      />
      <select
        name="recurrence"
        className="w-full rounded border border-rule px-3 py-2"
      >
        <option value="">No recurrence (one-time)</option>
        <option value="1">Daily</option>
        <option value="7">Weekly</option>
        <option value="30">Monthly</option>
      </select>
      <select name="assignedTo" className="w-full rounded border px-3 py-2">
        <option value="">Unassigned</option>
        {members.map((member) => (
          <option key={member.user_id} value={member.user_id}>
            {member.profiles?.display_name || member.profiles?.email}
          </option>
        ))}
      </select>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {pending ? "Adding..." : "Add chore"}
      </button>
    </form>
  );
}
