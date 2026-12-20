import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LessonMarkdownContent } from "./LessonMarkdownContent";
import { renderMarkdown } from "@/lib/markdown";

describe("LessonMarkdownContent (Copy Code & Try in Playground)", () => {
  it("merender blok kode dengan tombol Salin Kode dan tautan Coba di Playground untuk HTML/CSS/JS", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    const html = renderMarkdown(
      "Paragraf pengantar.\n\n```html\n<h1>Halo JCHRIMBA</h1>\n```\n\n```txt\ncatatan biasa\n```"
    );

    render(<LessonMarkdownContent html={html} lessonTitle="Pengenalan HTML" />);

    expect(screen.getByText("Paragraf pengantar.")).toBeDefined();
    expect(screen.getByText("HTML")).toBeDefined();
    expect(screen.getByText("TXT")).toBeDefined();

    // HTML gets Try in Playground link; TXT does not
    const tryLinks = screen.getAllByRole("link", { name: /Coba di Playground/i });
    expect(tryLinks).toHaveLength(1);
    expect(tryLinks[0]?.getAttribute("href")).toMatch(/^\/playground\?s=/);

    const copyBtn = screen.getByRole("button", { name: /Salin contoh kode HTML/i });
    fireEvent.click(copyBtn);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("<h1>Halo JCHRIMBA</h1>");
    });
  });
});
