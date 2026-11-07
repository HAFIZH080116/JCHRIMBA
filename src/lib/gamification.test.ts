import { describe, it, expect } from "vitest";
import { calculateGamificationSummary } from "./gamification";

describe("calculateGamificationSummary (Studio XP, Rank & Achievement Badges)", () => {
  it("memberikan status LVL 01 Magang Markup dan 0 lencana untuk pengguna baru", () => {
    const res = calculateGamificationSummary({
      completedLessonsCount: 0,
      passedExercisesCount: 0,
      zeroHintPassesCount: 0,
      earnedCertificatesCount: 0,
      activeDaysInWeek: 0,
    });

    expect(res.totalXp).toBe(0);
    expect(res.levelNumber).toBe(1);
    expect(res.rankTitle).toBe("Magang Markup");
    expect(res.unlockedBadgesCount).toBe(0);
    expect(res.totalBadgesCount).toBe(6);
  });

  it("menghitung XP, naik level ke Insinyur Frontend / Arsitek, dan membuka lencana secara akurat", () => {
    const res = calculateGamificationSummary({
      completedLessonsCount: 8,   // 400 XP
      passedExercisesCount: 6,    // 600 XP
      zeroHintPassesCount: 4,     // 100 XP
      earnedCertificatesCount: 1, // 300 XP
      activeDaysInWeek: 4,        // 60 XP => Total 1460 XP
    });

    expect(res.totalXp).toBe(1460);
    expect(res.levelNumber).toBe(3);
    expect(res.rankTitle).toBe("Insinyur Frontend");
    expect(res.unlockedBadgesCount).toBe(5);
    expect(res.badges.find((b) => b.id === "graduate-cert")?.unlocked).toBe(true);
    expect(res.badges.find((b) => b.id === "full-curriculum")?.unlocked).toBe(false);
  });

  it("mencapai LVL 05 Maestro Atelier Web saat XP >= 3000", () => {
    const res = calculateGamificationSummary({
      completedLessonsCount: 23,
      passedExercisesCount: 23,
      zeroHintPassesCount: 20,
      earnedCertificatesCount: 4,
      activeDaysInWeek: 7,
    });

    expect(res.levelNumber).toBe(5);
    expect(res.nextLevelXp).toBeNull();
    expect(res.progressToNextLevel).toBe(100);
    expect(res.unlockedBadgesCount).toBe(6);
  });
});

