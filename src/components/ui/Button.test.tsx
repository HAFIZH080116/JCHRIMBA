import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "./Button";

describe("Button component", () => {
  it("renders with default props and text children", () => {
    render(<Button>Klik Saya</Button>);
    const button = screen.getByRole("button", { name: "Klik Saya" });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass("btn", "btn-primary", "btn-md");
  });

  it("applies secondary variant and sm size classes", () => {
    render(
      <Button variant="secondary" size="sm">
        Batal
      </Button>
    );
    const button = screen.getByRole("button", { name: "Batal" });
    expect(button).toHaveClass("btn", "btn-secondary", "btn-sm");
  });

  it("handles click events properly", () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Kirim</Button>);
    const button = screen.getByRole("button", { name: "Kirim" });
    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("disables button when disabled prop is set", () => {
    render(<Button disabled>Nonaktif</Button>);
    const button = screen.getByRole("button", { name: "Nonaktif" });
    expect(button).toBeDisabled();
  });
});
