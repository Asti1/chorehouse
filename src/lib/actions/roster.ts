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
    if (wantedDays.has(current.getDay())) {
      dates.push(current.toISOString().slice(0, 10));
    }
    current.setDate(current.getDate() + 1);
  }

  return dates;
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

  if (daysOfWeek.length === 0) {
    return { error: "Select at least one day of the week" };
  }

  const dutyDates = getDatesInRange(startDate, endDate, daysOfWeek);
  if (dutyDates.length === 0) {
    return { error: "No matching dates in that range" };
  }

  const { data: members } = await supabase
    .from("household_members")
    .select("user_id, profiles(display_name, email)")
    .eq("household_id", householdId);

  if (!members || members.length === 0) {
    return { error: "No household members found" };
  }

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

  const prompt = `Household members (id: name):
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

  await supabase
    .from("chore_roster_entries")
    .delete()
    .eq("chore_id", choreId)
    .gte("duty_date", startDate)
    .lte("duty_date", endDate);

  const rows = dutyDates.map((date, i) => ({
    chore_id: choreId,
    household_id: householdId,
    duty_date: date,
    assignee_ids: teamOrder[i % teamOrder.length],
  }));

  const { error } = await supabase.from("chore_roster_entries").insert(rows);

  if (error) return { error: error.message };

  revalidatePath("/chores");
  revalidatePath(`/chores/${choreId}/roster`);
  return { error: null };
}
