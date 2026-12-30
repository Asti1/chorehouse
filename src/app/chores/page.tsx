import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ChoreForm from "./chore-form";
import MarkDoneButton from "./mark-done-button";
import SwapRequestForm from "./swap-request-form";
import AIFeatureButton from "./ai-feature-button";
import Link from "next/link";
export default async function ChoresPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) {
    redirect("/household");
  }
  const { data: members } = await supabase
    .from("household_members")
    .select("user_id, profiles(email, display_name)")
    .eq("household_id", membership.household_id);

  const { data: chores } = await supabase
    .from("chores")
    .select(
      "id, name, description, points, assigned_to, due_date, recurrence_days, profiles(email, display_name)",
    )
    .eq("household_id", membership.household_id)
    .order("created_at", { ascending: false });
  const sortedChores = [...(chores ?? [])].sort((a, b) => {
    const today = new Date().toISOString().slice(0, 10);
    const aOverdue = a.due_date && a.due_date < today;
    const bOverdue = b.due_date && b.due_date < today;
    if (aOverdue && !bOverdue) return -1;
    if (!aOverdue && bOverdue) return 1;
    return 0;
  });
  const { data: recentLogs } = await supabase
    .from("chore_logs")
    .select("chore_id, completed_at, profiles(email, display_name)")
    .eq("household_id", membership.household_id)
    .order("completed_at", { ascending: false });
  const lastCompletedByChore = new Map<
    string,
    {
      completed_at: string;
      profiles: { email: string; display_name: string | null } | null;
    }
  >();

  for (const log of recentLogs ?? []) {
    if (!lastCompletedByChore.has(log.chore_id)) {
      lastCompletedByChore.set(log.chore_id, log);
    }
  }

  return (
    <div className="p-8">
      <h1 className="font-display text-2xl mb-6">Chores</h1>

      <ChoreForm
        householdId={membership.household_id}
        members={members ?? []}
      />

      <div className="mt-8 divide-y divide-rule border-t border-rule">
        {sortedChores.length ? (
          sortedChores.map((chore) => {
            const lastLog = lastCompletedByChore.get(chore.id);
            const isCompleted = !chore.recurrence_days && !!lastLog;
            const isOverdue =
              chore.due_date &&
              chore.due_date < new Date().toISOString().slice(0, 10);

            return (
              <div
                key={chore.id}
                className={`flex items-center justify-between gap-6 py-4 ${isCompleted ? "opacity-50" : ""}`}
              >
                <div>
                  <p
                    className={`font-display text-lg ${isCompleted ? "line-through" : ""}`}
                  >
                    {chore.name}
                  </p>
                  {chore.description && (
                    <p className="text-sm text-ink/60">{chore.description}</p>
                  )}
                  <p className="mt-1 text-sm text-ink/50">
                    {chore.profiles
                      ? `Assigned to ${chore.profiles.display_name || chore.profiles.email}`
                      : "Unassigned"}
                    {lastLog &&
                      ` · Last done ${new Date(lastLog.completed_at).toLocaleDateString()}`}
                  </p>
                  {chore.due_date && !isCompleted && (
                    <p
                      className={`mt-1 text-sm ${isOverdue ? "text-red-600" : "text-ink/50"}`}
                    >
                      {isOverdue ? "Overdue since " : "Due "}
                      {new Date(chore.due_date).toLocaleDateString()}
                      {chore.recurrence_days && " · Repeats"}
                    </p>
                  )}
                  {!isCompleted && chore.assigned_to === user.id && (
                    <SwapRequestForm
                      choreId={chore.id}
                      householdId={membership.household_id}
                      members={(members ?? []).filter(
                        (m) => m.user_id !== user.id,
                      )}
                    />
                  )}
                </div>
                <Link
                  href={`/chores/${chore.id}/roster`}
                  className="text-xs text-pine underline"
                >
                  Manage roster
                </Link>
                <div className="flex shrink-0 items-center gap-4">
                  <span className="rounded-full bg-amber-light px-2.5 py-1 text-xs text-amber">
                    {chore.points} pt{chore.points === 1 ? "" : "s"}
                  </span>
                  {isCompleted ? (
                    <span className="text-sm text-pine">Done</span>
                  ) : (
                    <MarkDoneButton
                      choreId={chore.id}
                      householdId={membership.household_id}
                    />
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <p className="py-6 text-ink/50">No chores yet — add one above.</p>
        )}
      </div>
      <AIFeatureButton
        feature="weekly-summary"
        householdId={membership.household_id}
        label="Generate weekly summary"
      />
      <AIFeatureButton
        feature="auto-suggest"
        householdId={membership.household_id}
        label="Suggest chore rotation"
      />
      <AIFeatureButton
        feature="nudge"
        householdId={membership.household_id}
        label="Check for overdue chores"
      />
      <AIFeatureButton
        feature="roast-mode"
        householdId={membership.household_id}
        label="Roast us"
      />
      <AIFeatureButton
        feature="household-personality"
        householdId={membership.household_id}
        label="What's our household personality?"
      />
    </div>
  );
}
