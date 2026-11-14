import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { LessonAiVideoPlayer } from "./LessonAiVideoPlayer";

describe("LessonAiVideoPlayer (WPU YouTube Embed Player)", () => {
  it("merender iframe YouTube nocookie WPU (@sandhikagalihWPU) beserta atribusi dan navigasi latihan", () => {
    render(
      <LessonAiVideoPlayer
        lessonSlug="apa-itu-html"
        lessonTitle="Apa Itu HTML?"
        objective="Memahami fungsi HTML sebagai kerangka dasar halaman web."
        courseSlug="html-dasar"
        courseTitle="HTML Dasar"
        moduleTitle="Pengenalan HTML"
        lessonIndex={0}
        youtubeId="NBZ9Ro6UKV8"
        nextLessonHref="/learn/html-dasar/struktur-dasar-html"
        nextLessonTitle="Struktur Dasar HTML"
        exerciseHref="/exercise/ex-1"
      />
    );

    expect(
      screen.getByRole("region", { name: /Video Pembelajaran WPU: Apa Itu HTML\?/i })
    ).toBeDefined();
    expect(screen.getByText(/VIDEO YOUTUBE WPU \(@sandhikagalihWPU\)/i)).toBeDefined();
    expect(screen.getByText("ARSITEKTUR HTML5 SEMANTIK")).toBeDefined();
    expect(
      screen.getByText(/Web Programming UNPAS \(Sandhika Galih · @sandhikagalihWPU\)/i)
    ).toBeDefined();

    const iframe = screen.getByTitle("Video YouTube: Apa Itu HTML?");
    expect(iframe.getAttribute("src")).toBe(
      "https://www.youtube-nocookie.com/embed/NBZ9Ro6UKV8"
    );

    expect(screen.getByRole("link", { name: /Buka di YouTube/i }).getAttribute("href")).toBe(
      "https://www.youtube.com/watch?v=NBZ9Ro6UKV8"
    );
    expect(screen.getByRole("link", { name: /Tantangan Praktik/i }).getAttribute("href")).toBe(
      "/exercise/ex-1"
    );
    expect(
      screen.getByRole("link", { name: /Lanjut: Struktur Dasar HTML/i }).getAttribute("href")
    ).toBe("/learn/html-dasar/struktur-dasar-html");
  });

  it("menampilkan tema palet kursus CSS3 dengan benar", () => {
    render(
      <LessonAiVideoPlayer
        lessonSlug="css-flexbox-dasar"
        lessonTitle="Flexbox Dasar"
        objective="Menata tata letak satu dimensi dengan fleksibel."
        courseSlug="css-dasar"
        courseTitle="CSS Dasar"
        moduleTitle="Tata Letak"
        lessonIndex={2}
        youtubeId="-J372iDFU8Y"
      />
    );

    expect(screen.getByText("ATELIER DESAIN CSS3")).toBeDefined();
    const iframe = screen.getByTitle("Video YouTube: Flexbox Dasar");
    expect(iframe.getAttribute("src")).toBe(
      "https://www.youtube-nocookie.com/embed/-J372iDFU8Y"
    );
  });
});
