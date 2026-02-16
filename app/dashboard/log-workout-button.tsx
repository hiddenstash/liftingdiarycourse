"use client";

import { useState } from "react";
import { WorkoutForm } from "./workout-form";

export function LogWorkoutButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        Log Workout
      </button>
      {isOpen && <WorkoutForm onClose={() => setIsOpen(false)} />}
    </>
  );
}
