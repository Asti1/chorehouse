import { createClient } from "@/lib/supabase/server";
// import Anthropic from "@anthropic-ai/sdk";
// import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";
import { getAIResponse } from "@/lib/ai";
// export async function getAIResponse(
//   prompt: string,
//   provider: string | null,
//   customKey: string | null,
// ): Promise<string> {
//   if (provider === "anthropic" && customKey) {
//     const anthropic = new Anthropic({ apiKey: customKey });
//     const message = await anthropic.messages.create({
//       model: "claude-sonnet-4-5",
//       max_tokens: 2000,
//       messages: [{ role: "user", content: prompt }],
//     });
//     return message.content[0].type === "text" ? message.content[0].text : "";
//   }

//   if (provider === "openai" && customKey) {
//     const openai = new OpenAI({ apiKey: customKey });
//     const completion = await openai.chat.completions.create({
//       model: "gpt-4o-mini",
//       max_tokens: 2000,
//       messages: [{ role: "user", content: prompt }],
//     });
//     return completion.choices[0]?.message?.content ?? "";
//   }

//   const groq = new OpenAI({
//     apiKey: process.env.GROQ_API_KEY,
//     baseURL: "https://api.groq.com/openai/v1",
//   });
//   const completion = await groq.chat.completions.create({
//     model: "openai/gpt-oss-20b",
//     max_tokens: 2000,
//     messages: [{ role: "user", content: prompt }],
//   });
//   return completion.choices[0]?.message?.content ?? "";
// }

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const { feature, householdId } = await request.json();

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id)
    .eq("household_id", householdId)
    .maybeSingle();

  if (!membership) {
    return NextResponse.json(
      { error: "Not a member of this household" },
      { status: 403 },
    );
  }

  const { data: household } = await supabase
    .from("households")
    .select("ai_provider, ai_api_key")
    .eq("id", householdId)
    .single();

  let prompt: string;

  switch (feature) {
    case "weekly-summary": {
      const { data: logs } = await supabase
        .from("chore_logs")
        .select(
          "completed_at, chores(name, points), profiles(display_name, email)",
        )
        .eq("household_id", householdId)
        .gte(
          "completed_at",
          new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        );

      prompt = `Here is a household's chore completion data from the past week: ${JSON.stringify(logs)}. Write a brief, friendly weekly summary (3-4 sentences) highlighting who did what and any notable patterns.`;
      break;
    }
    case "auto-suggest": {
      const { data: chores } = await supabase
        .from("chores")
        .select("name, points, assigned_to, profiles(display_name, email)")
        .eq("household_id", householdId);

      const { data: members } = await supabase
        .from("household_members")
        .select("user_id, profiles(display_name, email)")
        .eq("household_id", householdId);

      prompt = `Here is a household's chores: ${JSON.stringify(chores)}. Here are the household members: ${JSON.stringify(members)}. Suggest a fair rotation or reassignment of chores across members so total points are balanced. Keep it to 4-5 sentences, friendly and practical.`;
      break;
    }

    case "nudge": {
      const { data: chores } = await supabase
        .from("chores")
        .select("name, points, assigned_to, profiles(display_name, email)")
        .eq("household_id", householdId);

      const { data: logs } = await supabase
        .from("chore_logs")
        .select("chore_id, completed_at")
        .eq("household_id", householdId)
        .order("completed_at", { ascending: false });

      prompt = `Here is a household's chores: ${JSON.stringify(chores)}. Here is their completion history: ${JSON.stringify(logs)}. Identify chores that seem overdue or neglected (no recent completion, or unassigned), and write 1-2 short, friendly nudge messages reminding the responsible person. If everything looks fine, say so briefly.`;
      break;
    }

    case "roast-mode": {
      const { data: logs } = await supabase
        .from("chore_logs")
        .select(
          "completed_at, chores(name, points), profiles(display_name, email)",
        )
        .eq("household_id", householdId);

      prompt = `Here is a household's full chore completion history: ${JSON.stringify(logs)}. Write a short, playful, good-natured "roast" (4-5 sentences) calling out whoever has done the least, in a funny but not mean-spirited way — like friendly roommate banter.`;
      break;
    }

    case "household-personality": {
      const { data: logs } = await supabase
        .from("chore_logs")
        .select(
          "completed_at, chores(name, points), profiles(display_name, email)",
        )
        .eq("household_id", householdId);

      const { data: chores } = await supabase
        .from("chores")
        .select("name, points")
        .eq("household_id", householdId);

      prompt = `Here is a household's chores: ${JSON.stringify(chores)}. Here is their chore completion history: ${JSON.stringify(logs)}. Based on this data, write a fun, short "household personality" profile (4-5 sentences) — give the house a persona or vibe based on how chores get done (organized, chaotic, procrastinators, team players, etc.), in a lighthearted tone.`;
      break;
    }
    default:
      return NextResponse.json({ error: "Unknown feature" }, { status: 400 });
  }

  try {
    // Drop empty names so the AI doesn't comment on them
    const cleanPrompt = prompt.replace(/"display_name":null,?/g, "");

    const text = await getAIResponse(
      `${cleanPrompt}

Reply in plain text with no Markdown. Call people by their display_name, or the part of their email before the @.`,
      household?.ai_provider ?? null,
      household?.ai_api_key ?? null,
    );

    // Remove any bold marks the model adds anyway
    return NextResponse.json({ result: text.replaceAll("**", "") });
  } catch (err) {
    console.error("AI route error:", err);
    return NextResponse.json({ error: "AI request failed" }, { status: 500 });
  }
}
