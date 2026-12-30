"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function markChoreDone(choreId: string, householdId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Not logged in" };
  }

  const { error } = await supabase.from("chore_logs").insert({
    chore_id: choreId,
    household_id: householdId,
    completed_by: user.id,
  });

  if (error) {
    return { error: error.message };
  }

  const { data: chore } = await supabase
    .from("chores")
    .select("recurrence_days")
    .eq("id", choreId)
    .single();

  if (chore?.recurrence_days) {
    const nextDue = new Date();
    nextDue.setDate(nextDue.getDate() + chore.recurrence_days);
    await supabase
      .from("chores")
      .update({ due_date: nextDue.toISOString().slice(0, 10) })
      .eq("id", choreId);
  }

  revalidatePath("/chores");
  revalidatePath("/leaderboard");
  return { error: null };
}
