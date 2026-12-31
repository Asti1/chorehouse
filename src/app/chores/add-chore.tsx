"use client";

import { useState, useTransition, type SyntheticEvent } from "react";
import { createRotation } from "@/lib/actions/schedule";
import ChoreForm from "./chore-form";

type Member = {
  user_id: string;
  profiles: { display_name: string | null; email: string } | null;
};

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const field = "w-full rounded-lg border border-rule bg-white px-3 py-2";

function Chip({
  name,
  value,
  label,
  type = "checkbox",
  checked,
}: {
  name: string;
  value: string;
  label: string;
  type?: string;
  checked?: boolean;
}) {
  return (
    <label className="cursor-pointer">
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={checked}
        className="peer sr-only"
      />
      <span className="inline-block rounded-full border border-rule px-3 py-1.5 text-sm peer-checked:border-pine peer-checked:bg-pine peer-checked:text-white peer-focus-visible:ring-2">
        {label}
      </span>
    </label>
  );
}

function RotationForm({
  householdId,
  members,
  onDone,
}: {
  householdId: string;
  members: Member[];
  onDone: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [from, setFrom] = useState(0);
  const [length, setLength] = useState(12);

  const now = new Date();
  const monthStart = (m: number) =>
    new Date(Date.UTC(now.getFullYear(), now.getMonth() + m, 1));
  const startDate =
    from === 0
      ? now.toLocaleDateString("en-CA")
      : monthStart(from).toISOString().slice(0, 10);
  const endDate = new Date(monthStart(from + length).getTime() - 86400000)
    .toISOString()
    .slice(0, 10);

  // onSubmit (not action) keeps your choices if there's an error
  function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    start(async () => {
      const result = await createRotation(data);
      if (result.error) setError(result.error);
      else onDone();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <input type="hidden" name="householdId" value={householdId} />
      <input type="hidden" name="startDate" value={startDate} />
      <input type="hidden" name="endDate" value={endDate} />

      <label className="block text-sm">
        Chores, one per line
        <textarea
          name="areas"
          rows={4}
          placeholder={
            "Stove + sink\nUpper floor\nLower floor\nStaircase + slabs"
          }
          className={field}
        />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm">Who takes part</legend>
        <div className="flex flex-wrap gap-2">
          {members.map((m) => (
            <Chip
              key={m.user_id}
              name="participants"
              value={m.user_id}
              checked
              label={
                m.profiles?.display_name ||
                m.profiles?.email.split("@")[0] ||
                "Unknown"
              }
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm">Which days</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => (
            <Chip key={d} name="days" value={d} label={d.slice(0, 3)} />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm">Each turn is done by</legend>
        <div className="flex flex-wrap gap-2">
          <Chip
            type="radio"
            name="groupSize"
            value="1"
            label="One person"
            checked
          />
          <Chip type="radio" name="groupSize" value="2" label="A pair" />
          <Chip type="radio" name="groupSize" value="3" label="Three" />
        </div>
      </fieldset>

      <div className="grid grid-cols-3 gap-3 text-sm">
        <label>
          Starting
          <select
            value={from}
            onChange={(e) => setFrom(Number(e.target.value))}
            className={field}
          >
            {Array.from({ length: 12 }, (_, m) => (
              <option key={m} value={m}>
                {m === 0
                  ? "Today"
                  : monthStart(m).toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                      timeZone: "UTC",
                    })}
              </option>
            ))}
          </select>
        </label>
        <label>
          For
          <select
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className={field}
          >
            <option value={1}>1 month</option>
            <option value={3}>3 months</option>
            <option value={6}>6 months</option>
            <option value={12}>12 months</option>
          </select>
        </label>
        <label>
          Points
          <input
            name="points"
            type="number"
            min={1}
            defaultValue={1}
            className={field}
          />
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        disabled={pending}
        className="rounded-full bg-pine px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {pending ? "Creating…" : "Create schedule"}
      </button>
    </form>
  );
}

export default function AddChore({
  householdId,
  members,
}: {
  householdId: string;
  members: Member[];
}) {
  const [mode, setMode] = useState<"closed" | "pick" | "rotating" | "once">(
    "closed",
  );
  const button = "rounded-full border border-pine px-4 py-2 text-sm text-pine";

  if (mode === "closed") {
    return (
      <button onClick={() => setMode("pick")} className={button}>
        + Add chore
      </button>
    );
  }

  return (
    <div className="w-full space-y-4 rounded-xl border border-rule bg-white p-5">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setMode("rotating")} className={button}>
          Rotating (repeats on set days)
        </button>
        <button onClick={() => setMode("once")} className={button}>
          One-time
        </button>
        <button
          onClick={() => setMode("closed")}
          className="ml-auto text-sm text-ink/50"
        >
          Close
        </button>
      </div>
      {mode === "rotating" && (
        <RotationForm
          householdId={householdId}
          members={members}
          onDone={() => setMode("closed")}
        />
      )}
      {mode === "once" && (
        <ChoreForm householdId={householdId} members={members} />
      )}
    </div>
  );
}
