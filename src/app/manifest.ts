import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JCHRIMBA — Platform Belajar Pemrograman Web",
    short_name: "JCHRIMBA",
    description:
      "Belajar HTML, CSS, dan JavaScript interaktif dari nol dengan editor terisolasi, penilaian otomatis, kamus kode, dan sertifikat terverifikasi.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d0f13",
    theme_color: "#f25c2a",
    lang: "id",
  };
}
