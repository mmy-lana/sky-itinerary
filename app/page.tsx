"use client";

import { Compass } from "lucide-react";
import { EmptyState } from "@/components/ui/atoms/EmptyState";

export default function HomePage() {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-6 py-16"
    >
      <h1 className="text-balance text-center text-3xl font-semibold text-slate-900 sm:text-4xl">
        Sky Itinerary
      </h1>
      <p className="mt-3 text-balance text-center text-base text-slate-600">
        Plan, reorder, and share luxury travel itineraries — no server required.
      </p>
      <div className="mt-10 w-full">
        <EmptyState
          icon={Compass}
          title="No Trip Board Yet"
          description="The itinerary board is under construction. Check back soon to start planning your journey."
          size="full"
        />
      </div>
    </main>
  );
}