import { describe, it, expect } from "vitest";
import { buildStandaloneHtmlExport } from "./html-exporter";

describe("buildStandaloneHtmlExport", () => {
  it("bundles partial HTML, CSS, and JS into a valid HTML5 document", () => {
    const out = buildStandaloneHtmlExport({
      title: "Kartu <Profil>",
      html: "<h1>Halo Studio</h1>",
      css: "h1 { color: #f25c2a; }",
      js: "console.log('aktif');",
    });

    expect(out).toContain("<!DOCTYPE html>");
    expect(out).toContain("<title>Kartu &lt;Profil&gt;</title>");
    expect(out).toContain("<h1>Halo Studio</h1>");
    expect(out).toContain("h1 { color: #f25c2a; }");
    expect(out).toContain("console.log('aktif');");
  });

  it("injects CSS and JS cleanly into full HTML document without corrupting $& replacement patterns", () => {
    const out = buildStandaloneHtmlExport({
      html: "<!DOCTYPE html><html><head><title>Dok</title></head><body><p>Isi</p></body></html>",
      css: "p { font-size: 18px; }",
      js: 'const replaced = "abc".replace(/b/, "[$&]");',
    });

    expect(out.match(/<!DOCTYPE html>/gi)?.length).toBe(1);
    expect(out).toContain("<style>\np { font-size: 18px; }\n</style>\n</head>");
    expect(out).toContain('const replaced = "abc".replace(/b/, "[$&]");');
  });

  it("neutralizes closing </style> and </script > tag breakouts", () => {
    const out = buildStandaloneHtmlExport({
      html: "<div>Tes</div>",
      css: "body{}</style><script>evil()</script>",
      js: "const a = '</script >';",
    });

    expect(out).toContain("<\\/style>");
    expect(out).toContain("<\\/script >");
  });
});
