import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@clerk/nextjs/server", () => ({
  auth: vi.fn().mockResolvedValue({ userId: "user_abc" }),
}));

vi.mock("@/lib/db", () => ({
  db: {
    workout: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { createWorkout, getWorkouts, getWorkoutStats } from "./actions";

const mockAuth = vi.mocked(auth);
const mockDb = vi.mocked(db);

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.mockResolvedValue({ userId: "user_abc" });
});

describe("createWorkout", () => {
  it("throws Unauthorized when no userId", async () => {
    mockAuth.mockResolvedValueOnce({ userId: null });

    await expect(
      createWorkout({ name: "Push Day", exercises: [] })
    ).rejects.toThrow("Unauthorized");

    expect(mockDb.workout.create).not.toHaveBeenCalled();
  });

  it("creates workout with correct nested structure", async () => {
    const fakeWorkout = {
      id: "w1",
      userId: "user_abc",
      name: "Push Day",
      createdAt: new Date(),
    };
    mockDb.workout.create.mockResolvedValue(fakeWorkout);

    const result = await createWorkout({
      name: "Push Day",
      exercises: [
        { name: "Bench Press", sets: [{ reps: 8, weight: 135 }] },
      ],
    });

    expect(mockDb.workout.create).toHaveBeenCalledOnce();
    expect(mockDb.workout.create).toHaveBeenCalledWith({
      data: {
        userId: "user_abc",
        name: "Push Day",
        exercises: {
          create: [
            {
              name: "Bench Press",
              order: 0,
              sets: {
                create: [{ reps: 8, weight: 135, order: 0 }],
              },
            },
          ],
        },
      },
    });
    expect(result).toEqual(fakeWorkout);
  });
});

describe("getWorkouts", () => {
  it("returns empty array when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce({ userId: null });

    const result = await getWorkouts();

    expect(result).toEqual([]);
    expect(mockDb.workout.findMany).not.toHaveBeenCalled();
  });

  it("queries workouts filtered by userId", async () => {
    mockDb.workout.findMany.mockResolvedValue([]);

    await getWorkouts();

    expect(mockDb.workout.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user_abc" },
      })
    );
  });
});

describe("getWorkoutStats", () => {
  it("returns zeros when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce({ userId: null });

    const result = await getWorkoutStats();

    expect(result).toEqual({
      thisWeek: 0,
      thisMonth: 0,
      totalVolume: 0,
      streak: 0,
    });
  });

  it("calculates totalVolume as sum of weight x reps", async () => {
    mockDb.workout.count
      .mockResolvedValueOnce(2) // thisWeek
      .mockResolvedValueOnce(4); // thisMonth

    mockDb.workout.findMany
      .mockResolvedValueOnce([
        {
          exercises: [
            {
              sets: [
                { weight: 100, reps: 10 },
                { weight: 100, reps: 8 },
              ],
            },
          ],
        },
      ]) // allWorkouts for volume
      .mockResolvedValueOnce([]); // workoutDates for streak

    const result = await getWorkoutStats();

    // 100*10 + 100*8 = 1800
    expect(result.totalVolume).toBe(1800);
    expect(result.thisWeek).toBe(2);
    expect(result.thisMonth).toBe(4);
    expect(result.streak).toBe(0);
  });

  it("calculates streak for consecutive days", async () => {
    mockDb.workout.count.mockResolvedValue(0);
    mockDb.workout.findMany
      .mockResolvedValueOnce([]) // allWorkouts
      .mockResolvedValueOnce([
        { createdAt: new Date() },
        { createdAt: new Date(Date.now() - 86400000) }, // yesterday
      ]); // workoutDates

    const result = await getWorkoutStats();

    expect(result.streak).toBe(2);
  });
});
