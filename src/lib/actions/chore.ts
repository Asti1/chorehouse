"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type ChoreActionState = {
  error: string | null;
};

export async function createChore(
  prevState: ChoreActionState,
  formData: FormData,
): Promise<ChoreActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Not logged in" };
  }

  const householdId = formData.get("householdId") as string;
  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const points = Number(formData.get("points")) || 1;
  const assignedTo = formData.get("assignedTo") as string;
  const dueDate = formData.get("dueDate") as string;
  const recurrence = formData.get("recurrence") as string;

  const { error } = await supabase.from("chores").insert({
    household_id: householdId,
    name,
    description: description || null,
    points,
    assigned_to: assignedTo || null,
    due_date: dueDate || null,
    recurrence_days: recurrence ? Number(recurrence) : null,
    created_by: user.id,
  });

  if (error) {
    return { error: error.message };
  }
  revalidatePath("/chores");
  return { error: null };
}
