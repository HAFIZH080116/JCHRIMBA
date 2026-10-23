import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConsolePanel, type ConsoleMessage } from "./ConsolePanel";

describe("ConsolePanel component", () => {
  const sampleMessages: ConsoleMessage[] = [
    {
      id: "1",
      level: "log",
      args: ["Halo dari log"],
      timestamp: new Date("2026-10-23T10:00:00"),
    },
    {
      id: "2",
      level: "warn",
      args: ["Peringatan variabel"],
      timestamp: new Date("2026-10-23T10:01:00"),
    },
    {
      id: "3",
      level: "error",
      args: ["ReferenceError: x is not defined"],
      timestamp: new Date("2026-10-23T10:02:00"),
    },
  ];

  it("renders messages and count badges correctly", () => {
    render(<ConsolePanel messages={sampleMessages} onClear={vi.fn()} />);

    expect(screen.getByText("Konsol")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument(); // total badge
    expect(screen.getByText("1 error")).toBeInTheDocument();
    expect(screen.getByText("1 warn")).toBeInTheDocument();
    expect(screen.getByText("Halo dari log")).toBeInTheDocument();
    expect(screen.getByText("ReferenceError: x is not defined")).toBeInTheDocument();
  });

  it("filters messages by level", () => {
    render(<ConsolePanel messages={sampleMessages} onClear={vi.fn()} />);

    // Click 'error' filter
    const errorFilterBtn = screen.getByRole("button", { name: "error" });
    fireEvent.click(errorFilterBtn);

    expect(screen.getByText("ReferenceError: x is not defined")).toBeInTheDocument();
    expect(screen.queryByText("Halo dari log")).not.toBeInTheDocument();
  });

  it("calls onClear when Clear button is clicked", () => {
    const handleClear = vi.fn();
    render(<ConsolePanel messages={sampleMessages} onClear={handleClear} />);

    const clearBtn = screen.getByRole("button", { name: "Clear" });
    fireEvent.click(clearBtn);

    expect(handleClear).toHaveBeenCalledTimes(1);
  });

  it("toggles collapse/expand on header click", () => {
    render(<ConsolePanel messages={sampleMessages} onClear={vi.fn()} />);

    const toggleBtn = screen.getByRole("button", { name: /Konsol/ });
    fireEvent.click(toggleBtn);

    // Collapsed -> body and filters should not be visible
    expect(screen.queryByText("Clear")).not.toBeInTheDocument();
    expect(screen.queryByText("Halo dari log")).not.toBeInTheDocument();
  });
});
