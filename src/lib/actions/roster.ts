"use server";

import { createClient } from "@/lib/supabase/server";
import { getAIResponse } from "@/lib/ai";
import { revalidatePath } from "next/cache";

export type RosterActionState = { error: string | null };

function getDatesInRange(
  start: string,
  end: string,
  daysOfWeek: string[],
): string[] {
  const dayMap: Record<string, number> = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };
  const wantedDays = new Set(daysOfWeek.map((d) => dayMap[d]));
  const dates: string[] = [];
  const current = new Date(start + "T00:00:00");
  const endDate = new Date(end + "T00:00:00");
  while (current <= endDate) {
    if (wantedDays.has(current.getDay()))
      dates.push(current.toISOString().slice(0, 10));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

async function buildRosterEntries({
  supabase,
  householdId,
  choreId,
  participantIds,
  startDate,
  endDate,
  daysOfWeek,
  groupSize,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  householdId: string;
  choreId: string;
  participantIds: string[];
  startDate: string;
  endDate: string;
  daysOfWeek: string[];
  groupSize: number;
}): Promise<{
  rows?: {
    chore_id: string;
    household_id: string;
    duty_date: string;
    assignee_ids: string[];
  }[];
  error?: string;
}> {
  const dutyDates = getDatesInRange(startDate, endDate, daysOfWeek);
  if (dutyDates.length === 0)
    return { error: "No matching dates in that range" };

  const { data: members } = await supabase
    .from("household_members")
    .select("user_id, profiles(display_name, email)")
    .eq("household_id", householdId)
    .in("user_id", participantIds);

  if (!members || members.length === 0)
    return { error: "Select at least one participant" };

  const memberList = members
    .map(
      (m) => `${m.user_id}: ${m.profiles?.display_name || m.profiles?.email}`,
    )
    .join("\n");

  const { data: household } = await supabase
    .from("households")
    .select("ai_provider, ai_api_key")
    .eq("id", householdId)
    .single();

  const prompt = `Household members participating in this duty (id: name):
${memberList}

Group these members into teams of exactly ${groupSize} person/people each, as evenly as possible, in a fair rotation order (an order that would feel balanced if repeated over and over).

Respond with ONLY a raw JSON array, no markdown code fences, no explanation. Each element is an array of member ids for one team, e.g. [["id1","id2"],["id3","id4"]]. Use the exact ids given above.`;

  let raw: string;
  try {
    raw = await getAIResponse(
      prompt,
      household?.ai_provider ?? null,
      household?.ai_api_key ?? null,
    );
  } catch {
    return { error: "AI request failed" };
  }

  let teamOrder: string[][];
  try {
    const cleaned = raw
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/```\s*$/, "");
    teamOrder = JSON.parse(cleaned);
    if (!Array.isArray(teamOrder) || teamOrder.length === 0)
      throw new Error("empty");
  } catch {
    return { error: "Could not parse the generated rotation. Try again." };
  }

  const rows = dutyDates.map((date, i) => ({
    chore_id: choreId,
    household_id: householdId,
    duty_date: date,
    assignee_ids: teamOrder[i % teamOrder.length],
  }));

  return { rows };
}

export async function createDutyWithRoster(
  prevState: RosterActionState,
  formData: FormData,
): Promise<RosterActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in" };

  const householdId = formData.get("householdId") as string;
  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const points = Number(formData.get("points")) || 1;
  const startDate = formData.get("startDate") as string;
  const endDate = formData.get("endDate") as string;
  const groupSize = Number(formData.get("groupSize")) || 1;
  const daysOfWeek = formData.getAll("daysOfWeek") as string[];
  const participantIds = formData.getAll("participants") as string[];

  if (daysOfWeek.length === 0)
    return { error: "Select at least one day of the week" };
  if (participantIds.length === 0)
    return { error: "Select at least one participant" };

  const { data: chore, error: choreError } = await supabase
    .from("chores")
    .insert({
      household_id: householdId,
      name,
      description: description || null,
      points,
      is_roster_duty: true,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (choreError || !chore)
    return { error: choreError?.message ?? "Could not create duty" };

  const { rows, error } = await buildRosterEntries({
    supabase,
    householdId,
    choreId: chore.id,
    participantIds,
    startDate,
    endDate,
    daysOfWeek,
    groupSize,
  });
  if (error) return { error };

  const { error: insertError } = await supabase
    .from("chore_roster_entries")
    .insert(rows);
  if (insertError) return { error: insertError.message };

  revalidatePath("/chores");
  return { error: null };
}

export async function generateRoster(
  prevState: RosterActionState,
  formData: FormData,
): Promise<RosterActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in" };

  const choreId = formData.get("choreId") as string;
  const householdId = formData.get("householdId") as string;
  const startDate = formData.get("startDate") as string;
  const endDate = formData.get("endDate") as string;
  const groupSize = Number(formData.get("groupSize")) || 1;
  const daysOfWeek = formData.getAll("daysOfWeek") as string[];
  const participantIds = formData.getAll("participants") as string[];

  if (daysOfWeek.length === 0)
    return { error: "Select at least one day of the week" };
  if (participantIds.length === 0)
    return { error: "Select at least one participant" };

  const { rows, error } = await buildRosterEntries({
    supabase,
    householdId,
    choreId,
    participantIds,
    startDate,
    endDate,
    daysOfWeek,
    groupSize,
  });
  if (error) return { error };

  await supabase
    .from("chore_roster_entries")
    .delete()
    .eq("chore_id", choreId)
    .gte("duty_date", startDate)
    .lte("duty_date", endDate);

  const { error: insertError } = await supabase
    .from("chore_roster_entries")
    .insert(rows);
  if (insertError) return { error: insertError.message };

  revalidatePath("/chores");
  revalidatePath(`/chores/${choreId}/roster`);
  return { error: null };
}
