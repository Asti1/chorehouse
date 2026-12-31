"use server";

import { createClient } from "@/lib/supabase/server";
import { getAIResponse } from "@/lib/ai";
import { revalidatePath } from "next/cache";

export type ScheduleState = { error: string | null };

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export async function createRotation(
  formData: FormData,
): Promise<ScheduleState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in" };

  const householdId = formData.get("householdId") as string;
  const areas = String(formData.get("areas"))
    .split("\n")
    .map((a) => a.trim())
    .filter(Boolean);
  const people = formData.getAll("participants") as string[];
  const days = (formData.getAll("days") as string[]).map((d) =>
    DAYS.indexOf(d),
  );
  const size = Number(formData.get("groupSize"));

  if (!areas.length) return { error: "Enter at least one chore" };
  if (!people.length) return { error: "Pick at least one person" };
  if (!days.length) return { error: "Pick at least one day" };

  const dates: string[] = [];
  const day = new Date(`${formData.get("startDate")}T00:00:00Z`);
  const end = new Date(`${formData.get("endDate")}T00:00:00Z`);
  for (; day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
    if (days.includes(day.getUTCDay()))
      dates.push(day.toISOString().slice(0, 10));
  }
  if (!dates.length) return { error: "No matching dates" };

  // Plain grouping first, used if the AI's answer isn't usable
  let teams: string[][] = [];
  for (let i = 0; i < people.length; i += size)
    teams.push(people.slice(i, i + size));

  try {
    const { data: home } = await supabase
      .from("households")
      .select("ai_provider, ai_api_key")
      .eq("id", householdId)
      .single();
    const raw = await getAIResponse(
      `Split these ids into teams of ${size}, in a random fair order: ${JSON.stringify(people)}. Reply with only a JSON array of arrays of ids.`,
      home?.ai_provider ?? null,
      home?.ai_api_key ?? null,
    );
    const ai: string[][] = JSON.parse(raw.replace(/```json|```/g, "").trim());
    const ids = ai.flat();
    const valid =
      ids.length === people.length &&
      people.every((p) => ids.includes(p)) &&
      ai.length === teams.length &&
      ai.every((t) => t.length <= size);
    if (valid) teams = ai;
  } catch {
    // keep the plain grouping
  }

  const { data: chores, error } = await supabase
    .from("chores")
    .insert(
      areas.map((name) => ({
        household_id: householdId,
        name,
        points: Number(formData.get("points")) || 1,
        is_roster_duty: true,
        created_by: user.id,
      })),
    )
    .select("id");
  if (error || !chores) return { error: error?.message ?? "Could not save" };

  // Teams take turns in order; each gets the area it has done least
  const done = teams.map(() => chores.map(() => 0));
  let next = 0;
  const rows = dates.flatMap((date, i) => {
    const onDuty = chores.map(() => next++ % teams.length);
    return chores.map((_, n) => {
      const area = (n + i) % chores.length;
      onDuty.sort((a, b) => done[a][area] - done[b][area]);
      const team = onDuty.shift()!;
      done[team][area]++;
      return {
        chore_id: chores[area].id,
        household_id: householdId,
        duty_date: date,
        assignee_ids: teams[team],
      };
    });
  });

  const { error: rowError } = await supabase
    .from("chore_roster_entries")
    .insert(rows);
  if (rowError) return { error: rowError.message };

  revalidatePath("/chores");
  return { error: null };
}

export async function completeTurn(entryId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_turn", {
    p_entry_id: entryId,
  });
  revalidatePath("/chores");
  return { error: error?.message ?? null };
}

export async function removeDuty(choreId: string) {
  const supabase = await createClient();
  await supabase.from("chores").delete().eq("id", choreId);
  revalidatePath("/chores");
}
export async function requestTurnSwap(entryId: string, to: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in" };

  const { data: entry } = await supabase
    .from("chore_roster_entries")
    .select("chore_id, household_id, duty_date, chores(name)")
    .eq("id", entryId)
    .single();
  if (!entry) return { error: "Turn not found" };

  const { error } = await supabase.from("swap_requests").insert({
    household_id: entry.household_id,
    chore_id: entry.chore_id,
    roster_entry_id: entryId,
    requested_by: user.id,
    requested_to: to,
  });
  if (error) return { error: error.message };

  await supabase.from("notifications").insert({
    user_id: to,
    household_id: entry.household_id,
    link: "/swaps",
    message: `Can you cover ${entry.chores?.name} on ${entry.duty_date}?`,
  });
  revalidatePath("/chores");
  revalidatePath("/swaps");
  return { error: null };
}
