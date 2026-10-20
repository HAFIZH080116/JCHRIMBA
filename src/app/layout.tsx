import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "JCHRIMBA — Belajar kode, langsung terasa.",
    template: "%s | JCHRIMBA",
  },
  description:
    "Platform belajar pemrograman interaktif untuk pemula. Kuasai HTML, CSS, dan JavaScript lewat pelajaran terstruktur, editor langsung di browser, dan latihan dengan penilaian otomatis.",
  keywords: ["belajar coding", "html css javascript", "pemrograman pemula", "kursus web"],
  authors: [{ name: "JCHRIMBA" }],
  metadataBase: new URL(
    process.env.NEXTAUTH_URL ?? "http://localhost:3000"
  ),
  openGraph: {
    type: "website",
    locale: "id_ID",
    title: "JCHRIMBA — Belajar kode, langsung terasa.",
    description:
      "Platform belajar pemrograman interaktif untuk pemula. HTML, CSS, JavaScript.",
    siteName: "JCHRIMBA",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
