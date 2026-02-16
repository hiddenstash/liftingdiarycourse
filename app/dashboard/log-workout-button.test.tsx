import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LogWorkoutButton } from "./log-workout-button";

vi.mock("./workout-form", () => ({
  WorkoutForm: ({ onClose }: { onClose: () => void }) => (
    <div data-testid="workout-form">
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));

describe("LogWorkoutButton", () => {
  it("renders the Log Workout button", () => {
    render(<LogWorkoutButton />);
    expect(
      screen.getByRole("button", { name: "Log Workout" })
    ).toBeInTheDocument();
  });

  it("does not show the form initially", () => {
    render(<LogWorkoutButton />);
    expect(screen.queryByTestId("workout-form")).not.toBeInTheDocument();
  });

  it("shows the form when the button is clicked", async () => {
    const user = userEvent.setup();
    render(<LogWorkoutButton />);

    await user.click(screen.getByRole("button", { name: "Log Workout" }));

    expect(screen.getByTestId("workout-form")).toBeInTheDocument();
  });

  it("hides the form when onClose is called", async () => {
    const user = userEvent.setup();
    render(<LogWorkoutButton />);

    await user.click(screen.getByRole("button", { name: "Log Workout" }));
    expect(screen.getByTestId("workout-form")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByTestId("workout-form")).not.toBeInTheDocument();
  });
});
