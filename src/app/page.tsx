import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

const STEPS = [
  [
    "Set up your house",
    "Create one, or join with the invite code a housemate sends you.",
  ],
  [
    "Make the schedule",
    "Pick the chores, days and people, and the rotation is filled in for you.",
  ],
  ["Tick off your turn", "Mark it done, ask for a swap and collect points."],
];

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-3xl px-6 py-20 text-center">
      <h1 className="font-display text-5xl">ChoreHouse</h1>
      <p className="mt-4 text-lg text-ink/60">
        The chore sheet on your fridge, on everyone&apos;s phone.
      </p>

      <div className="mt-8 flex justify-center gap-3">
        <Link
          href="/signup"
          className="rounded-full bg-pine px-5 py-2.5 text-white"
        >
          Get started
        </Link>
        <Link
          href="/login"
          className="rounded-full border border-pine px-5 py-2.5 text-pine"
        >
          Log in
        </Link>
      </div>

      <ol className="mt-16 grid gap-4 text-left sm:grid-cols-3">
        {STEPS.map(([title, text], i) => (
          <li
            key={title}
            className="rounded-xl border border-rule bg-white p-5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-light text-amber">
              {i + 1}
            </span>
            <h2 className="mt-3 font-display text-lg">{title}</h2>
            <p className="mt-1 text-sm text-ink/60">{text}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
