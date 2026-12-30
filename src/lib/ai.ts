import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

export async function getAIResponse(
  prompt: string,
  provider: string | null,
  customKey: string | null,
): Promise<string> {
  if (provider === "anthropic" && customKey) {
    const anthropic = new Anthropic({ apiKey: customKey });
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });
    return message.content[0].type === "text" ? message.content[0].text : "";
  }

  if (provider === "openai" && customKey) {
    const openai = new OpenAI({ apiKey: customKey });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });
    return completion.choices[0]?.message?.content ?? "";
  }

  const groq = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
  });
  const completion = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    max_tokens: 2000,
    messages: [{ role: "user", content: prompt }],
  });
  return completion.choices[0]?.message?.content ?? "";
}
