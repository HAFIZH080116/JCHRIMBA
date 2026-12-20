import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import { RouteProgressBar } from "@/components/ui/RouteProgressBar";
import { ToastViewport } from "@/components/ui/Toast";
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
  twitter: {
    card: "summary_large_image",
    title: "JCHRIMBA — Belajar kode, langsung terasa.",
    description:
      "Platform belajar pemrograman interaktif untuk pemula. HTML, CSS, JavaScript.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="id" suppressHydrationWarning>
      <head />
      <body className="antialiased">
        <Script
          id="theme-initializer"
          strategy="beforeInteractive"
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("jchrimba:theme:v1");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}`,
          }}
        />
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        {children}
        <ToastViewport />
      </body>
    </html>
  );
}
