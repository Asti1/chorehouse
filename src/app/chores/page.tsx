import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AddChore from "./add-chore";
import MarkDoneButton from "./mark-done-button";
import SwapRequestForm from "./swap-request-form";
import { DoneButton, RemoveButton, SwapButton } from "./turn-buttons";

const TIME_ZONE = "America/Los_Angeles";
const formatDay = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export default async function SchedulePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) redirect("/household");
  const householdId = membership.household_id;

  const today = new Date().toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
  const weekAgo = new Date(Date.parse(today) - 7 * 86400000)
    .toISOString()
    .slice(0, 10);

  const [
    { data: members },
    { data: chores },
    { data: entries },
    { data: logs },
  ] = await Promise.all([
    supabase
      .from("household_members")
      .select("user_id, profiles(display_name, email)")
      .eq("household_id", householdId),
    supabase
      .from("chores")
      .select(
        "id, name, assigned_to, due_date, recurrence_days, is_roster_duty",
      )
      .eq("household_id", householdId)
      .order("created_at"),
    supabase
      .from("chore_roster_entries")
      .select("id, chore_id, duty_date, assignee_ids")
      .eq("household_id", householdId)
      .gte("duty_date", weekAgo)
      .order("duty_date"),
    supabase
      .from("chore_logs")
      .select("chore_id, roster_entry_id")
      .eq("household_id", householdId),
  ]);

  const names = new Map(
    (members ?? []).map((m) => [
      m.user_id,
      m.profiles?.display_name || m.profiles?.email.split("@")[0] || "Unknown",
    ]),
  );
  const duties = (chores ?? []).filter((c) => c.is_roster_duty);
  const oneOffs = (chores ?? []).filter((c) => !c.is_roster_duty);
  const doneTurns = new Set((logs ?? []).map((l) => l.roster_entry_id));
  const doneChores = new Set((logs ?? []).map((l) => l.chore_id));
  const dates = [...new Set((entries ?? []).map((e) => e.duty_date))];
  const cell = new Map(
    (entries ?? []).map((e) => [`${e.duty_date}|${e.chore_id}`, e]),
  );
  const { data: pendingSwaps } = await supabase
    .from("swap_requests")
    .select("roster_entry_id")
    .eq("requested_by", user.id)
    .eq("status", "pending");
  const asked = new Set((pendingSwaps ?? []).map((s) => s.roster_entry_id));
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
      <h1 className="font-display text-3xl">Schedule</h1>
      <AddChore householdId={householdId} members={members ?? []} />

      {dates.length ? (
        <div className="max-h-[70vh] overflow-auto rounded-xl border border-rule bg-white">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-pine-light">
              <tr>
                <th className="p-3">Date</th>
                {duties.map((d) => (
                  <th key={d.id} className="p-3">
                    {d.name}
                    <RemoveButton choreId={d.id} name={d.name} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {dates.map((date) => (
                <tr
                  key={date}
                  className={date === today ? "bg-amber-light" : ""}
                >
                  <td className="whitespace-nowrap p-3 text-ink/60">
                    {date === today ? "Today" : formatDay(date)}
                  </td>
                  {duties.map((d) => {
                    const e = cell.get(`${date}|${d.id}`);
                    if (!e)
                      return (
                        <td key={d.id} className="p-3 text-ink/30">
                          –
                        </td>
                      );
                    const mine = e.assignee_ids.includes(user.id);
                    return (
                      <td
                        key={d.id}
                        className={`p-3 ${mine ? "font-semibold text-pine" : ""}`}
                      >
                        {e.assignee_ids
                          .map((id) => names.get(id) ?? "Left")
                          .join(" & ")}
                        {doneTurns.has(e.id)
                          ? " ✓"
                          : mine && (
                              <>
                                {date <= today && <DoneButton entryId={e.id} />}
                                {date >= today &&
                                  (asked.has(e.id) ? (
                                    <span className="ml-2 text-xs font-normal text-amber">
                                      asked
                                    </span>
                                  ) : (
                                    <SwapButton
                                      entryId={e.id}
                                      others={[...names]
                                        .filter(
                                          ([id]) =>
                                            !e.assignee_ids.includes(id),
                                        )
                                        .map(([id, name]) => ({ id, name }))}
                                    />
                                  ))}
                              </>
                            )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-ink/60">
          No rotating chores yet. Tap “Add chore” to make your sheet.
        </p>
      )}

      {oneOffs.length > 0 && (
        <section className="rounded-xl border border-rule bg-white p-5">
          <h2 className="mb-2 font-display text-lg">One-time chores</h2>
          <div className="divide-y divide-rule">
            {oneOffs.map((c) => {
              const finished = !c.recurrence_days && doneChores.has(c.id);
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div>
                    <p
                      className={
                        finished ? "text-ink/40 line-through" : "font-medium"
                      }
                    >
                      {c.name}
                    </p>
                    <p className="text-xs text-ink/50">
                      {(c.assigned_to && names.get(c.assigned_to)) ||
                        "Unassigned"}
                      {!finished &&
                        c.due_date &&
                        ` · ${c.due_date < today ? "Overdue since" : "Due"} ${formatDay(c.due_date)}`}
                    </p>
                    {!finished && c.assigned_to === user.id && (
                      <SwapRequestForm
                        choreId={c.id}
                        householdId={householdId}
                        members={(members ?? []).filter(
                          (m) => m.user_id !== user.id,
                        )}
                      />
                    )}
                  </div>
                  {finished ? (
                    <span className="text-pine">Done</span>
                  ) : (
                    <MarkDoneButton choreId={c.id} householdId={householdId} />
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
