"use client";

import { useActionState } from "react";
import {
  createDutyWithRoster,
  type RosterActionState,
} from "@/lib/actions/roster";

const initialState: RosterActionState = { error: null };
const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

type Member = {
  user_id: string;
  profiles: { display_name: string | null; email: string } | null;
};

export default function AddDutyForm({
  householdId,
  members,
}: {
  householdId: string;
  members: Member[];
}) {
  const [state, formAction, pending] = useActionState(
    createDutyWithRoster,
    initialState,
  );

  return (
    <form
      action={formAction}
      className="space-y-3 rounded-lg border border-rule bg-white p-5"
    >
      <input type="hidden" name="householdId" value={householdId} />

      <input
        name="name"
        placeholder="Duty name (e.g. Garbage disposal)"
        required
        className="w-full rounded border border-rule px-3 py-2"
      />
      <input
        name="description"
        placeholder="Description (optional)"
        className="w-full rounded border border-rule px-3 py-2"
      />
      <input
        name="points"
        type="number"
        defaultValue={1}
        min={1}
        className="w-full rounded border border-rule px-3 py-2"
      />

      <div>
        <p className="mb-2 text-sm text-ink/60">Who&apos;s in the rotation</p>
        <div className="flex flex-wrap gap-3">
          {members.map((m) => (
            <label key={m.user_id} className="flex items-center gap-1 text-sm">
              <input
                type="checkbox"
                name="participants"
                value={m.user_id}
                defaultChecked
              />
              {m.profiles?.display_name || m.profiles?.email}
            </label>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm text-ink/60">Which days</p>
        <div className="flex flex-wrap gap-3">
          {DAYS.map((day) => (
            <label key={day} className="flex items-center gap-1 text-sm">
              <input type="checkbox" name="daysOfWeek" value={day} />
              {day}
            </label>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <label className="mb-1 block text-sm text-ink/60">Start date</label>
          <input
            name="startDate"
            type="date"
            required
            className="w-full rounded border border-rule px-3 py-2"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-sm text-ink/60">End date</label>
          <input
            name="endDate"
            type="date"
            required
            className="w-full rounded border border-rule px-3 py-2"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm text-ink/60">Group size</label>
        <select
          name="groupSize"
          defaultValue="1"
          className="w-full rounded border border-rule px-3 py-2"
        >
          <option value="1">Individual</option>
          <option value="2">Pairs of 2</option>
          <option value="3">Groups of 3</option>
          <option value="4">Groups of 4</option>
        </select>
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-pine px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {pending ? "Generating..." : "Create duty & generate roster"}
      </button>
    </form>
  );
}
