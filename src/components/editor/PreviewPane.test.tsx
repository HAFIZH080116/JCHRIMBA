import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PreviewPane, buildSrcDoc } from "./PreviewPane";

describe("PreviewPane & Sandbox Isolation (SEC-01 / SEC-02)", () => {
  it("enforces strict Content-Security-Policy inside iframe srcdoc", () => {
    const doc = buildSrcDoc("<h1>Halo</h1>", "h1 { color: red; }", "console.log(1);");
    expect(doc).toContain("connect-src 'none'");
    expect(doc).toContain("form-action 'none'");
    expect(doc).toContain("frame-src 'none'");
    expect(doc).toContain("object-src 'none'");
    expect(doc).toContain("base-uri 'none'");
  });

  it("escapes </script> and </style> tag breakout payloads", () => {
    const doc = buildSrcDoc(
      "<p>Aman</p>",
      "body { color: black; }</style><script>alert(1)</script>",
      "const s = '</script><img src=x onerror=alert(1)>';"
    );
    // Ensure raw closing tags inside CSS/JS blocks are neutralized
    expect(doc).toContain("<\\/style>");
    expect(doc).toContain("<\\/script>");
  });

  it("renders iframe strictly with sandbox='allow-scripts' and without allow-same-origin", () => {
    render(<PreviewPane html="<p>Tes</p>" css="" js="" />);
    const iframe = screen.getByTitle("Preview hasil kode");
    expect(iframe).toHaveAttribute("sandbox", "allow-scripts");
    expect(iframe.getAttribute("sandbox")).not.toContain("allow-same-origin");
  });
});

