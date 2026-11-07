"use client";

import { useState } from "react";
import Link from "next/link";
import { IconCheckCircle, IconCopy, IconDownload } from "@/components/ui/Icons";

export interface CertificateCredentialMetadata {
  recipientName: string;
  courseTitle: string;
  courseSlug: string;
  levelLabel: string;
  issuedAtIso: string;
  completedLessons: number;
  totalLessons: number;
  passedExercisesCount: number;
  modules: string[];
}

interface CertificateActionsProps {
  certificateCode: string;
  credential?: CertificateCredentialMetadata;
}

export function buildLinkedInCertificationUrl(
  certificateCode: string,
  credential?: CertificateCredentialMetadata,
  certUrl?: string
): string {
  const issuedDate = credential?.issuedAtIso ? new Date(credential.issuedAtIso) : new Date();
  const issueYear = String(issuedDate.getUTCFullYear());
  const issueMonth = String(issuedDate.getUTCMonth() + 1);
  const certName = credential
    ? `${credential.courseTitle} — JCHRIMBA Studio`
    : `Sertifikat Kurikulum (${certificateCode})`;

  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: certName,
    organizationName: "JCHRIMBA Studio",
    issueYear,
    issueMonth,
    certId: certificateCode,
  });

  if (certUrl) {
    params.set("certUrl", certUrl);
  }

  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export function CertificateActions({
  certificateCode,
  credential,
}: CertificateActionsProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  async function handleCopyVerificationUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleCopySerialCode() {
    try {
      await navigator.clipboard.writeText(certificateCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      // Clipboard API unavailable
    }
  }

  function handleDownloadCredentialJson() {
    const verificationUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/verify?code=${encodeURIComponent(certificateCode)}`
        : `/verify?code=${encodeURIComponent(certificateCode)}`;

    const payload = {
      "@context": "https://w3id.org/openbadges/v2",
      type: "Assertion",
      id: certificateCode,
      issuer: {
        name: "JCHRIMBA Studio",
        verificationPortal: verificationUrl,
      },
      recipient: {
        name: credential?.recipientName ?? "Pelajar JCHRIMBA",
      },
      badge: {
        name: credential?.courseTitle ?? "Kurikulum JCHRIMBA",
        slug: credential?.courseSlug ?? null,
        level: credential?.levelLabel ?? null,
        modules: credential?.modules ?? [],
      },
      telemetry: {
        completedLessons: credential?.completedLessons ?? null,
        totalLessons: credential?.totalLessons ?? null,
        passedExercisesCount: credential?.passedExercisesCount ?? null,
      },
      issuedOn: credential?.issuedAtIso ?? new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sertifikat-${certificateCode.toLowerCase()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handlePrintPdf() {
    window.print();
  }

  const currentOriginVerifyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/verify?code=${encodeURIComponent(certificateCode)}`
      : undefined;

  const linkedInUrl = buildLinkedInCertificationUrl(
    certificateCode,
    credential,
    currentOriginVerifyUrl
  );

  return (
    <div className="cert-toolbar cert-no-print">
      <div className="cert-toolbar-meta">
        <IconCheckCircle size={16} />
        <span>
          TERVERIFIKASI SERVER // KODE SERI <strong>{certificateCode}</strong>
        </span>
      </div>

      <div className="cert-toolbar-actions">
        <button
          type="button"
          onClick={handleCopySerialCode}
          className="btn btn-secondary btn-sm"
          title="Salin nomor registrasi seri sertifikat"
        >
          <IconCopy size={14} />
          <span>{copiedCode ? "Kode Tersalin!" : "Salin Kode Seri"}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyVerificationUrl}
          className="btn btn-secondary btn-sm"
        >
          <IconCopy size={14} />
          <span>{copiedUrl ? "Tautan Tersalin!" : "Salin Tautan"}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadCredentialJson}
          className="btn btn-secondary btn-sm"
          title="Unduh metadata kredensial digital berformat JSON (Open Badges)"
        >
          <IconDownload size={14} />
          <span>Bukti .json</span>
        </button>

        <a
          href={linkedInUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary btn-sm"
          title="Tambahkan sertifikat ini langsung ke bagian Lisensi & Sertifikasi profil LinkedIn"
        >
          <span>+ LinkedIn</span>
        </a>

        <button
          type="button"
          onClick={handlePrintPdf}
          className="btn btn-primary btn-sm"
        >
          <IconDownload size={14} />
          <span>Cetak / Simpan PDF</span>
        </button>

        <Link
          href={`/verify?code=${encodeURIComponent(certificateCode)}`}
          className="btn btn-ghost btn-sm"
        >
          Portal Verifikasi
        </Link>

        <Link href="/dashboard" className="btn btn-ghost btn-sm">
          Dashboard →
        </Link>
      </div>
    </div>
  );
}
