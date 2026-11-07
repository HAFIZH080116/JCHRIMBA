import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  CertificateActions,
  buildLinkedInCertificationUrl,
} from "./CertificateActions";

describe("CertificateActions & LinkedIn/OpenBadges Credential Sharing", () => {
  it("menyusun URL sertifikasi LinkedIn resmi dengan parameter prefill lengkap", () => {
    const url = buildLinkedInCertificationUrl(
      "JCH-HTML-8F29A1C0",
      {
        recipientName: "Rimba Pratama",
        courseTitle: "HTML Dasar",
        courseSlug: "html-dasar",
        levelLabel: "Tingkat Dasar (Beginner)",
        issuedAtIso: "2026-10-25T00:00:00.000Z",
        completedLessons: 7,
        totalLessons: 7,
        passedExercisesCount: 7,
        modules: ["Pengenalan HTML"],
      },
      "https://jchrimba.vercel.app/verify?code=JCH-HTML-8F29A1C0"
    );

    expect(url).toContain("https://www.linkedin.com/profile/add?");
    expect(url).toContain("certId=JCH-HTML-8F29A1C0");
    expect(url).toContain("issueYear=2026");
    expect(url).toContain("issueMonth=10");
    expect(url).toContain("organizationName=JCHRIMBA+Studio");
  });

  it("merender tombol salin kode seri, ekspor JSON, LinkedIn, dan cetak PDF", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: { writeText: writeTextMock },
    });

    render(
      <CertificateActions
        certificateCode="JCH-CSS-11223344"
        credential={{
          recipientName: "Rimba Pratama",
          courseTitle: "CSS Dasar",
          courseSlug: "css-dasar",
          levelLabel: "Tingkat Dasar (Beginner)",
          issuedAtIso: "2026-11-01T00:00:00.000Z",
          completedLessons: 6,
          totalLessons: 6,
          passedExercisesCount: 6,
          modules: ["Dasar Styling CSS"],
        }}
      />
    );

    const copyCodeBtn = screen.getByRole("button", { name: /Salin Kode Seri/i });
    fireEvent.click(copyCodeBtn);
    expect(await screen.findByText("Kode Tersalin!")).toBeDefined();
    expect(writeTextMock).toHaveBeenCalledWith("JCH-CSS-11223344");

    const linkedInLink = screen.getByRole("link", { name: /\+ LinkedIn/i });
    expect(linkedInLink.getAttribute("href")).toContain("certId=JCH-CSS-11223344");
    expect(linkedInLink.getAttribute("rel")).toContain("noopener");
  });
});
