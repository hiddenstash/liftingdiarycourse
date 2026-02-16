import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LogWorkoutButton } from "./log-workout-button";
import { getWorkouts, getWorkoutStats } from "./actions";

export default async function DashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const [workouts, stats] = await Promise.all([getWorkouts(), getWorkoutStats()]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Lifting Diary
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              Dashboard
            </h2>
            <p className="text-zinc-600 dark:text-zinc-400">
              Track your workouts and monitor progress
            </p>
          </div>
          <LogWorkoutButton />
        </div>

        {/* Stats Overview */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="This Week" value={stats.thisWeek.toString()} label="workouts" />
          <StatCard title="This Month" value={stats.thisMonth.toString()} label="workouts" />
          <StatCard title="Total Volume" value={stats.totalVolume.toLocaleString()} label="lbs this week" />
          <StatCard title="Streak" value={stats.streak.toString()} label="days" />
        </div>

        {/* Recent Workouts */}
        <section>
          <h3 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Recent Workouts
          </h3>
          {workouts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-900">
              <p className="text-zinc-500 dark:text-zinc-400">
                No workouts logged yet. Click &quot;Log Workout&quot; to get started!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {workouts.map((workout) => (
                <WorkoutCard
                  key={workout.id}
                  date={formatDate(workout.createdAt)}
                  name={workout.name}
                  exercises={workout.exercises.map((e) => e.name)}
                  setCount={workout.exercises.reduce((acc, e) => acc + e.sets.length, 0)}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function formatDate(date: Date): string {
  const now = new Date();
  const workoutDate = new Date(date);

  const diffTime = now.getTime() - workoutDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;

  return workoutDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function StatCard({
  title,
  value,
  label,
}: {
  title: string;
  value: string;
  label: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{title}</p>
      <p className="mt-1 text-3xl font-bold text-zinc-900 dark:text-zinc-100">
        {value}
      </p>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
    </div>
  );
}

function WorkoutCard({
  date,
  name,
  exercises,
  setCount,
}: {
  date: string;
  name: string;
  exercises: string[];
  setCount: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800/50">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
          <svg
            className="h-6 w-6 text-zinc-600 dark:text-zinc-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 6h18M3 12h18M3 18h18"
            />
          </svg>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <p className="font-medium text-zinc-900 dark:text-zinc-100">
              {name}
            </p>
            <span className="text-sm text-zinc-500 dark:text-zinc-400">
              {date}
            </span>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {exercises.join(" · ")}
          </p>
        </div>
      </div>
      <span className="text-sm text-zinc-500 dark:text-zinc-400">
        {setCount} sets
      </span>
    </div>
  );
}
