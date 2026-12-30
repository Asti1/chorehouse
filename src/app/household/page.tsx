"use client";
import {
  createHousehold,
  joinHousehold,
  type ActionState,
} from "@/lib/actions/household";
import { useActionState } from "react";
import Link from "next/link";
const initialState: ActionState = { error: null };
export default function HouseholdPage() {
  const [createState, createFormAction, createPending] = useActionState(
    createHousehold,
    initialState,
  );
  const [joinState, joinFormAction, joinPending] = useActionState(
    joinHousehold,
    initialState,
  );
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-sm space-y-8">
        <Link
          href="/household/settings"
          className="text-sm text-pine underline"
        >
          AI settings
        </Link>
        <form action={createFormAction} className="space-y-4">
          <h2 className="text-xl font-semibold">Create a household</h2>
          <input
            name="name"
            placeholder="Household name"
            required
            className="w-full rounded border px-3 py-2"
          />
          {createState.error && (
            <p className="text-sm text-red-600">{createState.error}</p>
          )}
          <button
            type="submit"
            disabled={createPending}
            className="w-full rounded bg-black px-3 py-2 text-white disabled:opacity-50"
          >
            {createPending ? "Creating..." : "Create"}
          </button>
        </form>
        <div className="text-center text-gray-400">or</div>
        <form action={joinFormAction} className="space-y-4">
          <h2 className="text-xl font-semibold">Join a household</h2>
          <input
            name="inviteCode"
            placeholder="Invite code"
            required
            className="w-full rounded border px-3 py-2"
          />
          {joinState.error && (
            <p className="text-sm text-red-600">{joinState.error}</p>
          )}
          <button
            type="submit"
            disabled={joinPending}
            className="w-full rounded bg-black px-3 py-2 text-white"
          >
            {joinPending ? "Joining..." : "Join"}
          </button>
        </form>
      </div>
    </div>
  );
}
