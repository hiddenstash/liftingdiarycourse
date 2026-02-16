import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkoutForm } from "./workout-form";

vi.mock("./actions", () => ({
  createWorkout: vi.fn().mockResolvedValue({}),
}));

import { createWorkout } from "./actions";
const mockCreateWorkout = vi.mocked(createWorkout);

describe("WorkoutForm", () => {
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders workout name input and Save Workout button", () => {
    render(<WorkoutForm onClose={onClose} />);
    expect(
      screen.getByPlaceholderText("e.g., Push Day, Upper Body")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Save Workout" })
    ).toBeInTheDocument();
  });

  it("calls onClose when Cancel is clicked", async () => {
    const user = userEvent.setup();
    render(<WorkoutForm onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("calls onClose after successful submit", async () => {
    const user = userEvent.setup();
    render(<WorkoutForm onClose={onClose} />);

    await user.type(
      screen.getByPlaceholderText("e.g., Push Day, Upper Body"),
      "Leg Day"
    );
    await user.type(screen.getByPlaceholderText("Exercise 1"), "Squat");

    const [repsInput, weightInput] = screen.getAllByRole("spinbutton");
    await user.type(repsInput, "5");
    await user.type(weightInput, "225");

    await user.click(screen.getByRole("button", { name: "Save Workout" }));

    expect(mockCreateWorkout).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("shows Saving... and disables button while submitting", async () => {
    let resolveSubmit!: () => void;
    mockCreateWorkout.mockImplementationOnce(
      () => new Promise((resolve) => { resolveSubmit = resolve; })
    );

    const user = userEvent.setup();
    render(<WorkoutForm onClose={onClose} />);

    await user.type(
      screen.getByPlaceholderText("e.g., Push Day, Upper Body"),
      "Leg Day"
    );
    await user.type(screen.getByPlaceholderText("Exercise 1"), "Squat");

    const [repsInput, weightInput] = screen.getAllByRole("spinbutton");
    await user.type(repsInput, "5");
    await user.type(weightInput, "225");

    await user.click(screen.getByRole("button", { name: "Save Workout" }));

    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();

    resolveSubmit();
  });
});
