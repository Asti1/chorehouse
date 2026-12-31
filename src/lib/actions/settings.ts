"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function saveNames(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const myName = String(formData.get("myName")).trim();
  const houseName = String(formData.get("houseName")).trim();

  await supabase
    .from("profiles")
    .update({ display_name: myName || null })
    .eq("id", user.id);
  if (houseName) {
    await supabase
      .from("households")
      .update({ name: houseName })
      .eq("id", formData.get("householdId") as string);
  }
  revalidatePath("/", "layout");
}
