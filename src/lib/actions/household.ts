"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export type ActionState = {
  error: string | null;
};
export async function createHousehold(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const name = formData.get("name") as string;
  const { data: existingMembership } = await supabase
    .from("household_members")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingMembership) {
    return { error: "You are already in a household" };
  }
  const { data: household, error } = await supabase
    .from("households")
    .insert({ name, created_by: user.id })
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  const { error: memberError } = await supabase
    .from("household_members")
    .insert({ household_id: household.id, user_id: user.id });

  if (memberError) {
    return { error: memberError.message };
  }
  redirect("/dashboard");
}

export async function joinHousehold(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const inviteCode = formData.get("inviteCode") as string;
  const { data: existingMembership } = await supabase
    .from("household_members")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingMembership) {
    return { error: "You are already in a household" };
  }
  const { data: householdId, error } = await supabase.rpc(
    "get_household_id_by_invite_code",
    { code: inviteCode },
  );

  if (error || !householdId) {
    return { error: "Invalid invite code" };
  }

  const { error: memberError } = await supabase
    .from("household_members")
    .insert({ household_id: householdId, user_id: user.id });

  if (memberError) {
    return { error: memberError.message };
  }

  redirect("/dashboard");
}
export async function updateAISettings(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const householdId = formData.get("householdId") as string;
  const provider = formData.get("provider") as string;
  const apiKey = formData.get("apiKey") as string;

  const updates: { ai_provider: string | null; ai_api_key?: string | null } = {
    ai_provider: provider || null,
  };

  if (!provider) {
    // Switching back to the shared default clears any saved key
    updates.ai_api_key = null;
  } else if (apiKey) {
    // Only overwrite the key if a new one was actually typed
    updates.ai_api_key = apiKey;
  }

  const { error } = await supabase
    .from("households")
    .update(updates)
    .eq("id", householdId);

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}

export async function leaveHousehold(householdId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in" };

  const { error } = await supabase.rpc("leave_household", {
    p_household_id: householdId,
  });

  if (error) return { error: error.message };

  revalidatePath("/household");
  revalidatePath("/dashboard");
  redirect("/household");
}
