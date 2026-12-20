import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import CodeEditor from "./CodeEditor";
import { SandboxEditor } from "./SandboxEditor";
import nextConfig from "../../../next.config";
import { buildContentSecurityPolicy } from "@/lib/csp";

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

  it("menetapkan header keamanan statis pada next.config.ts dan CSP nonce ketat untuk rute non-sandbox", async () => {
    expect(nextConfig.headers).toBeDefined();
    const headerRules = await nextConfig.headers!();
    const rootHeaders = headerRules[0]?.headers ?? [];
    expect(rootHeaders.find((h) => h.key === "X-Frame-Options")?.value).toBe("SAMEORIGIN");
    expect(rootHeaders.find((h) => h.key === "X-Content-Type-Options")?.value).toBe("nosniff");

    const publicCsp = buildContentSecurityPolicy({
      nonce: "sampleNonce==",
      pathname: "/",
      isDev: false,
    });
    expect(publicCsp).toContain("script-src 'self' 'nonce-sampleNonce=='");
    expect(publicCsp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(publicCsp).toContain("object-src 'none'");
    expect(publicCsp).toContain("worker-src 'none'");
    expect(publicCsp).toContain("frame-ancestors 'self'");

    const playgroundCsp = buildContentSecurityPolicy({
      nonce: "sampleNonce==",
      pathname: "/playground",
      isDev: false,
    });
    expect(playgroundCsp).toContain("script-src 'self' 'unsafe-inline'");
  });
});
