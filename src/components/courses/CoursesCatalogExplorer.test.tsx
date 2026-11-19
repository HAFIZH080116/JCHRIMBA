import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  CoursesCatalogExplorer,
  type CatalogCourseItem,
} from "./CoursesCatalogExplorer";

const sampleCourses: CatalogCourseItem[] = [
  {
    id: "crs_html",
    slug: "html-dasar",
    title: "HTML Dasar",
    description: "Fondasi struktur halaman web semantik.",
    level: "BEGINNER",
    order: 1,
    moduleCount: 1,
    lessonCount: 2,
    exerciseCount: 2,
    completedLessonCount: 1,
    certificateId: null,
    nextLessonSlug: "tabel-html-dasar",
    nextLessonTitle: "Menyusun Tabel Data dengan HTML",
    modules: [
      {
        id: "mod_1",
        slug: "bab-1",
        title: "Struktur & Tabel",
        order: 1,
        lessons: [
          {
            id: "les_1",
            slug: "apa-itu-html",
            title: "Apa Itu HTML?",
            objective: "Memahami elemen dasar HTML",
            order: 1,
            exerciseCount: 1,
            completed: true,
          },
          {
            id: "les_2",
            slug: "tabel-html-dasar",
            title: "Menyusun Tabel Data dengan HTML",
            objective: "Membuat tabel jadwal dengan thead dan tbody",
            order: 2,
            exerciseCount: 1,
            completed: false,
          },
        ],
      },
    ],
  },
  {
    id: "crs_capstone",
    slug: "proyek-akhir-web",
    title: "Proyek Akhir: Aplikasi Web Interaktif",
    description: "Integrasi HTML, CSS, dan JavaScript menjadi aplikasi utuh.",
    level: "INTERMEDIATE",
    order: 4,
    moduleCount: 1,
    lessonCount: 3,
    exerciseCount: 3,
    completedLessonCount: 3,
    certificateId: "enr_cert_99",
    nextLessonSlug: null,
    nextLessonTitle: null,
    modules: [
      {
        id: "mod_cap",
        slug: "studio-proyek",
        title: "Aplikasi Web Multi-File",
        order: 1,
        lessons: [
          {
            id: "les_cap_1",
            slug: "arsitektur-todo-interaktif",
            title: "Aplikasi Daftar Tugas Interaktif",
            objective: "Membangun Todo App dengan filter state",
            order: 1,
            exerciseCount: 1,
            completed: true,
          },
        ],
      },
    ],
  },
];

describe("CoursesCatalogExplorer component", () => {
  it("renders courses, progress telemetry, and certificate link for authenticated users", () => {
    render(<CoursesCatalogExplorer courses={sampleCourses} isAuthenticated={true} />);

    expect(screen.getByRole("heading", { name: "HTML Dasar" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Proyek Akhir: Aplikasi Web Interaktif" })
    ).toBeInTheDocument();
    expect(screen.getByText("PROGRES STUDI AKTIF")).toBeInTheDocument();
    expect(screen.getByText("KURIKULUM TUNTAS")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sertifikat/i })).toHaveAttribute(
      "href",
      "/certificates/enr_cert_99"
    );
  });

  it("filters courses by level, discipline, and deep lesson keyword search", () => {
    render(<CoursesCatalogExplorer courses={sampleCourses} isAuthenticated={false} />);

    // Filter by Menengah (INTERMEDIATE)
    fireEvent.click(screen.getByRole("button", { name: "Menengah" }));
    expect(screen.queryByRole("heading", { name: "HTML Dasar" })).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Proyek Akhir: Aplikasi Web Interaktif" })
    ).toBeInTheDocument();

    // Reset to Semua Level & search for "thead" inside HTML lesson objective
    fireEvent.click(screen.getByRole("button", { name: "Semua Level" }));
    const searchInput = screen.getByRole("searchbox", {
      name: /Cari topik atau materi di katalog kursus/i,
    });
    fireEvent.change(searchInput, { target: { value: "thead" } });

    expect(screen.getByRole("heading", { name: "HTML Dasar" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Proyek Akhir: Aplikasi Web Interaktif" })
    ).toBeNull();
    expect(screen.getByText("Menyusun Tabel Data dengan HTML")).toBeInTheDocument();
  });

  it("toggles module syllabus preview and resets empty search state", () => {
    render(<CoursesCatalogExplorer courses={sampleCourses} isAuthenticated={false} />);

    const previewButtons = screen.getAllByRole("button", { name: /Intip Silabus/i });
    fireEvent.click(previewButtons[0]!);
    expect(screen.getByText("Struktur & Tabel")).toBeInTheDocument();

    const searchInput = screen.getByRole("searchbox", {
      name: /Cari topik atau materi di katalog kursus/i,
    });
    fireEvent.change(searchInput, { target: { value: " topik-tidak-ada-xyz " } });
    expect(screen.getByText(/Tidak ada kursus atau materi yang cocok/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reset Filter Pencarian/i }));
    expect(screen.getByRole("heading", { name: "HTML Dasar" })).toBeInTheDocument();
  });

  it("renders locked badge, prerequisite checklist, and locked CTA for locked courses", () => {
    const lockedCourses: CatalogCourseItem[] = [
      {
        ...sampleCourses[1]!,
        isLocked: true,
        prerequisites: [
          { slug: "html-dasar", title: "HTML Dasar", completed: true },
          { slug: "css-dasar", title: "CSS Dasar", completed: false },
          { slug: "javascript-dasar", title: "JavaScript Dasar", completed: false },
        ],
      },
    ];

    render(<CoursesCatalogExplorer courses={lockedCourses} isAuthenticated={true} />);

    expect(screen.getByText("🔒 TERKUNCI")).toBeInTheDocument();
    expect(screen.getByText("🔒 Syarat Membuka Proyek Akhir")).toBeInTheDocument();
    expect(screen.getAllByText("HTML Dasar").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("CSS Dasar")).toBeInTheDocument();
    expect(screen.getAllByText("JavaScript Dasar").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("link", { name: /Lihat Prasyarat/i })).toHaveAttribute(
      "href",
      "/courses/proyek-akhir-web"
    );
  });
});
