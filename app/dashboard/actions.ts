"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

type WorkoutInput = {
  name: string;
  exercises: {
    name: string;
    sets: { reps: number; weight: number }[];
  }[];
};

export async function createWorkout(data: WorkoutInput) {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const workout = await db.workout.create({
    data: {
      userId,
      name: data.name,
      exercises: {
        create: data.exercises.map((exercise, exerciseIndex) => ({
          name: exercise.name,
          order: exerciseIndex,
          sets: {
            create: exercise.sets.map((set, setIndex) => ({
              reps: set.reps,
              weight: set.weight,
              order: setIndex,
            })),
          },
        })),
      },
    },
  });

  revalidatePath("/dashboard");
  return workout;
}

export async function getWorkouts() {
  const { userId } = await auth();

  if (!userId) {
    return [];
  }

  const workouts = await db.workout.findMany({
    where: { userId },
    include: {
      exercises: {
        include: { sets: true },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return workouts;
}

export async function getWorkoutStats() {
  const { userId } = await auth();

  if (!userId) {
    return { thisWeek: 0, thisMonth: 0, totalVolume: 0, streak: 0 };
  }

  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [thisWeek, thisMonth, allWorkouts] = await Promise.all([
    db.workout.count({
      where: {
        userId,
        createdAt: { gte: startOfWeek },
      },
    }),
    db.workout.count({
      where: {
        userId,
        createdAt: { gte: startOfMonth },
      },
    }),
    db.workout.findMany({
      where: {
        userId,
        createdAt: { gte: startOfWeek },
      },
      include: {
        exercises: {
          include: { sets: true },
        },
      },
    }),
  ]);

  // Calculate total volume (weight × reps) for the week
  const totalVolume = allWorkouts.reduce((total, workout) => {
    return (
      total +
      workout.exercises.reduce((exerciseTotal, exercise) => {
        return (
          exerciseTotal +
          exercise.sets.reduce((setTotal, set) => {
            return setTotal + set.weight * set.reps;
          }, 0)
        );
      }, 0)
    );
  }, 0);

  // Calculate streak (consecutive days with workouts)
  const workoutDates = await db.workout.findMany({
    where: { userId },
    select: { createdAt: true },
    orderBy: { createdAt: "desc" },
  });

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const uniqueDays = new Set(
    workoutDates.map((w) => {
      const d = new Date(w.createdAt);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );

  const checkDate = new Date(today);
  while (uniqueDays.has(checkDate.getTime())) {
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return {
    thisWeek,
    thisMonth,
    totalVolume: Math.round(totalVolume),
    streak,
  };
}
