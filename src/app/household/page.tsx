import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import CreateJoinForms from "./create-join-forms";
import CopyInviteButton from "./copy-invite-button";
import LeaveButton from "./leave-button";

const TIME_ZONE = "America/Los_Angeles";
const formatDay = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export default async function HousePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id, households(name, invite_code)")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership?.households) return <CreateJoinForms />;

  const householdId = membership.household_id;
  const household = membership.households;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
  const weekAgo = Date.now() - 7 * 86400000;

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
        "id, name, points, assigned_to, due_date, recurrence_days, is_roster_duty",
      )
      .eq("household_id", householdId),
    supabase
      .from("chore_roster_entries")
      .select("id, chore_id, duty_date, assignee_ids")
      .eq("household_id", householdId)
      .order("duty_date"),
    supabase
      .from("chore_logs")
      .select("chore_id, roster_entry_id, completed_by, completed_at")
      .eq("household_id", householdId),
  ]);

  const choreById = new Map((chores ?? []).map((c) => [c.id, c]));
  const pointsFor = (choreId: string) => choreById.get(choreId)?.points ?? 0;
  const doneTurns = new Set((logs ?? []).map((l) => l.roster_entry_id));
  const doneChores = new Set((logs ?? []).map((l) => l.chore_id));

  const missed = (entries ?? []).filter(
    (e) => e.duty_date < today && !doneTurns.has(e.id),
  );
  const overdue = (chores ?? []).filter(
    (c) =>
      !c.is_roster_duty &&
      c.due_date &&
      c.due_date < today &&
      (c.recurrence_days || !doneChores.has(c.id)),
  );

  const people = (members ?? [])
    .map((m) => {
      const mine = (logs ?? []).filter((l) => l.completed_by === m.user_id);
      const myMissed = missed.filter((e) => e.assignee_ids.includes(m.user_id));
      const earned = mine.reduce((sum, l) => sum + pointsFor(l.chore_id), 0);
      const lost =
        myMissed.reduce((sum, e) => sum + pointsFor(e.chore_id), 0) +
        overdue
          .filter((c) => c.assigned_to === m.user_id)
          .reduce((sum, c) => sum + c.points, 0);

      return {
        id: m.user_id,
        name:
          m.profiles?.display_name ||
          m.profiles?.email.split("@")[0] ||
          "Unknown",
        next: (entries ?? []).find(
          (e) => e.duty_date >= today && e.assignee_ids.includes(m.user_id),
        ),
        week: mine.filter(
          (l) => l.completed_at && Date.parse(l.completed_at) >= weekAgo,
        ).length,
        missed: myMissed.length,
        score: earned - lost,
      };
    })
    .sort((a, b) => b.score - a.score);

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-6 py-8">
      <h1 className="font-display text-3xl">{household.name}</h1>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-pine-light p-6">
        <div>
          <p className="text-sm text-pine">
            Invite your housemates with this code
          </p>
          <p className="mt-1 font-mono text-2xl">{household.invite_code}</p>
        </div>
        <CopyInviteButton inviteCode={household.invite_code} />
      </section>

      <section className="rounded-xl border border-rule bg-white p-5">
        <h2 className="mb-2 font-display text-lg">Housemates and points</h2>
        <div className="divide-y divide-rule">
          {people.map((p) => (
            <div key={p.id} className="flex items-center gap-4 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-light font-medium uppercase text-amber">
                {p.name[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {p.name}{" "}
                  {p.id === user.id && (
                    <span className="font-normal text-ink/40">(you)</span>
                  )}
                </p>
                <p className="text-xs text-ink/60">
                  {p.next
                    ? `Next: ${choreById.get(p.next.chore_id)?.name}, ${formatDay(p.next.duty_date)}`
                    : "No turns coming up"}
                </p>
              </div>
              <div className="text-right">
                <p
                  className={`font-display text-lg ${p.score < 0 ? "text-red-600" : "text-pine"}`}
                >
                  {p.score} pts
                </p>
                <p className="text-xs text-ink/50">
                  {p.week} done this week
                  {p.missed > 0 && ` · ${p.missed} missed`}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-between">
        <LeaveButton householdId={householdId} />
      </div>
    </main>
  );
}
