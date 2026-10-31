import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import CodeEditor from "./CodeEditor";
import { SandboxEditor } from "./SandboxEditor";
import nextConfig from "../../../next.config";

beforeAll(() => {
  if (typeof Range !== "undefined" && !Range.prototype.getClientRects) {
    Range.prototype.getClientRects = () =>
      ({
        length: 0,
        item: () => null,
        [Symbol.iterator]: function* () {},
      }) as unknown as DOMRectList;
  }
  if (typeof Range !== "undefined" && !Range.prototype.getBoundingClientRect) {
    Range.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
  }
});

describe("CodeEditor, SandboxEditor & Next.js CSP Hydration Guard", () => {
  it("mounts CodeMirror 6 (.cm-editor) cleanly across html, css, and javascript modes", () => {
    const handleChange = vi.fn();
    const { container, rerender } = render(
      <CodeEditor value="<h1>Halo Studio</h1>" onChange={handleChange} language="html" />
    );

    expect(container.querySelector(".cm-editor")).not.toBeNull();
    expect(container.textContent).toContain("Halo Studio");

    rerender(
      <CodeEditor value="body { color: #f25c2a; }" onChange={handleChange} language="css" />
    );
    expect(container.querySelector(".cm-editor")).not.toBeNull();
    expect(container.textContent).toContain("color: #f25c2a");

    rerender(
      <CodeEditor value="const total = 42;" onChange={handleChange} language="javascript" />
    );
    expect(container.querySelector(".cm-editor")).not.toBeNull();
    expect(container.textContent).toContain("const total = 42;");
  });

  it("resolves dynamic CodeEditor inside SandboxEditor and switches MULTI tabs cleanly", async () => {
    const { container } = render(
      <SandboxEditor
        initialHtml="<main>Konten Utama</main>"
        initialCss=".kartu { padding: 16px; }"
        initialJs="console.log('Siap!');"
        mode="MULTI"
        multiFile
      />
    );

    await waitFor(() => {
      expect(container.querySelector(".cm-editor")).not.toBeNull();
    });

    expect(screen.queryByText("Memuat mesin editor studio...")).toBeNull();
    expect(container.textContent).toContain("Konten Utama");

    fireEvent.click(screen.getByRole("tab", { name: /style\.css/i }));
    await waitFor(() => {
      expect(container.textContent).toContain(".kartu");
    });

    fireEvent.click(screen.getByRole("tab", { name: /script\.js/i }));
    await waitFor(() => {
      expect(container.textContent).toContain("Siap!");
    });
  });

  it("includes explicit script-src in next.config.ts CSP so Next.js client hydration is not blocked", async () => {
    expect(nextConfig.headers).toBeDefined();
    const headerRules = await nextConfig.headers!();
    const rootHeaders = headerRules[0]?.headers ?? [];
    const cspHeader = rootHeaders.find((h) => h.key === "Content-Security-Policy");

    expect(cspHeader).toBeDefined();
    expect(cspHeader?.value).toContain("script-src 'self' 'unsafe-inline'");
    expect(cspHeader?.value).toContain("object-src 'none'");
    expect(cspHeader?.value).toContain("worker-src 'none'");
    expect(cspHeader?.value).toContain("frame-ancestors 'self'");
  });
});
