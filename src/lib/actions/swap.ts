"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type SwapActionState = { error: string | null };

async function notify(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  householdId: string,
  message: string,
  link?: string,
) {
  await supabase.from("notifications").insert({
    user_id: userId,
    household_id: householdId,
    message,
    link: link ?? null,
  });
}

export async function createSwapRequest(
  prevState: SwapActionState,
  formData: FormData,
): Promise<SwapActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in" };

  const choreId = formData.get("choreId") as string;
  const householdId = formData.get("householdId") as string;
  const requestedTo = formData.get("requestedTo") as string;

  const { data: chore } = await supabase
    .from("chores")
    .select("name")
    .eq("id", choreId)
    .single();

  const { error } = await supabase.from("swap_requests").insert({
    household_id: householdId,
    chore_id: choreId,
    requested_by: user.id,
    requested_to: requestedTo,
  });
  if (error) return { error: error.message };

  await notify(
    supabase,
    requestedTo,
    householdId,
    `Someone wants to swap "${chore?.name}" with you`,
    "/swaps",
  );

  revalidatePath("/chores");
  revalidatePath("/swaps");
  return { error: null };
}

export async function respondToSwapRequest(requestId: string, accept: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in" };

  const { data: request, error: fetchError } = await supabase
    .from("swap_requests")
    .select(
      "chore_id, roster_entry_id, requested_to, requested_by, household_id, chores(name)",
    )
    .eq("id", requestId)
    .single();

  if (fetchError || !request) return { error: "Swap request not found" };
  if (request.requested_to !== user.id) {
    return { error: "Not authorized to respond to this request" };
  }

  if (request.roster_entry_id) {
    // Rotating turn: the database function changes the name and the status
    const { error } = await supabase.rpc("respond_turn_swap", {
      p_request_id: requestId,
      p_accept: accept,
    });
    if (error) return { error: error.message };
  } else {
    // One-time chore
    if (accept) {
      const { error } = await supabase
        .from("chores")
        .update({ assigned_to: user.id })
        .eq("id", request.chore_id);
      if (error) return { error: error.message };
    }

    const { error } = await supabase
      .from("swap_requests")
      .update({ status: accept ? "accepted" : "declined" })
      .eq("id", requestId);
    if (error) return { error: error.message };
  }

  await notify(
    supabase,
    request.requested_by,
    request.household_id,
    `Your swap request for "${request.chores?.name}" was ${accept ? "accepted" : "declined"}`,
    "/swaps",
  );

  revalidatePath("/chores");
  revalidatePath("/swaps");
  return { error: null };
}
