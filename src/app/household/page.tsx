import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { createHousehold, joinHousehold } from "@/lib/actions/household";
import CreateJoinForms from "./create-join-forms";
import CopyInviteButton from "./copy-invite-button";
import LeaveButton from "./leave-button";

export default async function HouseholdPage() {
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

  if (!membership || !membership.households) {
    return <CreateJoinForms />;
  }

  const household = membership.households;
  const householdId = membership.household_id;

  const { data: members } = await supabase
    .from("household_members")
    .select("user_id, profiles(display_name, email)")
    .eq("household_id", householdId);

  const sevenDaysAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const { data: recentLogs } = await supabase
    .from("chore_logs")
    .select("chores(points)")
    .eq("household_id", householdId)
    .gte("completed_at", sevenDaysAgo);

  const pointsThisWeek = (recentLogs ?? []).reduce(
    (sum, log) => sum + (log.chores?.points ?? 0),
    0,
  );
  const choresDone = recentLogs?.length ?? 0;

  const today = new Date().toISOString().slice(0, 10);
  const { count: overdueCount } = await supabase
    .from("chores")
    .select("id", { count: "exact", head: true })
    .eq("household_id", householdId)
    .lt("due_date", today);

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="font-display text-2xl mb-6">Household</h1>

      <div className="grid max-w-lg grid-cols-3 gap-3 mb-5">
        <div className="rounded-lg bg-amber-light p-4">
          <p className="text-sm text-ink/60">Points this week</p>
          <p className="text-2xl font-medium">{pointsThisWeek}</p>
        </div>
        <div className="rounded-lg bg-amber-light p-4">
          <p className="text-sm text-ink/60">Chores done</p>
          <p className="text-2xl font-medium">{choresDone}</p>
        </div>
        <div className="rounded-lg bg-red-50 p-4">
          <p className="text-sm text-red-700">Overdue</p>
          <p className="text-2xl font-medium text-red-700">
            {overdueCount ?? 0}
          </p>
        </div>
      </div>

      <div className="max-w-lg rounded-lg border border-rule bg-white p-5">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-xl">{household.name}</h2>
          <div className="flex items-center gap-2">
            <code className="rounded bg-amber-light px-2 py-1 text-sm">
              {household.invite_code}
            </code>
            <CopyInviteButton inviteCode={household.invite_code} />
          </div>
        </div>

        <div className="divide-y divide-rule">
          {(members ?? []).map((member) => (
            <div key={member.user_id} className="flex items-center gap-3 py-2">
              <span className="text-sm">
                {member.profiles?.display_name || member.profiles?.email}
              </span>
              {member.user_id === user.id && (
                <span className="text-xs text-ink/40">you</span>
              )}
            </div>
          ))}
        </div>

        <LeaveButton householdId={householdId} />
      </div>
    </div>
  );
}
