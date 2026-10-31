"use client";

import { useState } from "react";
import Link from "next/link";
import { IconCheckCircle, IconCopy, IconDownload } from "@/components/ui/Icons";

interface CertificateActionsProps {
  certificateCode: string;
}

export function CertificateActions({ certificateCode }: CertificateActionsProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyVerificationUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard API unavailable
    }
  }

  function handlePrintPdf() {
    window.print();
  }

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
          onClick={handleCopyVerificationUrl}
          className="btn btn-secondary btn-sm"
        >
          <IconCopy size={14} />
          <span>{copied ? "Tautan Tersalin!" : "Salin Tautan Verifikasi"}</span>
        </button>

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
