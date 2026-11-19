export interface GamificationInput {
  completedLessonsCount: number;
  passedExercisesCount: number;
  zeroHintPassesCount: number;
  earnedCertificatesCount: number;
  activeDaysInWeek: number;
}

export interface StudioAchievementBadge {
  id: string;
  code: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
}

export interface GamificationSummary {
  totalXp: number;
  levelNumber: number;
  rankCode: string;
  rankTitle: string;
  currentLevelFloorXp: number;
  nextLevelXp: number | null;
  progressToNextLevel: number;
  unlockedBadgesCount: number;
  totalBadgesCount: number;
  badges: StudioAchievementBadge[];
}

const RANK_TIERS = [
  { level: 1, minXp: 0, code: "Level 1 · Pemula", title: "Pemula Web" },
  { level: 2, minXp: 200, code: "Level 2 · Dasar", title: "Perancang Halaman" },
  { level: 3, minXp: 600, code: "Level 3 · Terampil", title: "Pengembang Web" },
  { level: 4, minXp: 1500, code: "Level 4 · Mahir", title: "Pengembang Mahir" },
  { level: 5, minXp: 3000, code: "Level 5 · Ahli Web", title: "Ahli Web" },
] as const;

export function calculateGamificationSummary(
  input: GamificationInput
): GamificationSummary {
  const completedLessons = Math.max(0, input.completedLessonsCount);
  const passedExercises = Math.max(0, input.passedExercisesCount);
  const zeroHintPasses = Math.max(0, input.zeroHintPassesCount);
  const earnedCerts = Math.max(0, input.earnedCertificatesCount);
  const activeDays = Math.min(7, Math.max(0, input.activeDaysInWeek));

  const totalXp =
    completedLessons * 50 +
    passedExercises * 100 +
    zeroHintPasses * 25 +
    earnedCerts * 300 +
    activeDays * 15;

  let currentTierIndex = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    const tier = RANK_TIERS[i];
    if (tier && totalXp >= tier.minXp) {
      currentTierIndex = i;
    }
  }

  const currentTier = RANK_TIERS[currentTierIndex] ?? RANK_TIERS[0];
  const nextTier = RANK_TIERS[currentTierIndex + 1] ?? null;

  const progressToNextLevel = nextTier
    ? Math.min(
        100,
        Math.round(
          ((totalXp - currentTier.minXp) / (nextTier.minXp - currentTier.minXp)) * 100
        )
      )
    : 100;

  const badges: StudioAchievementBadge[] = [
    {
      id: "first-step",
      code: "Lencana 01",
      title: "Langkah Pertama",
      description: "Menyelesaikan materi pelajaran pertama Anda.",
      unlocked: completedLessons >= 1,
      progressLabel: `${Math.min(completedLessons, 1)}/1 Materi`,
    },
    {
      id: "first-pass",
      code: "Lencana 02",
      title: "Lulus Latihan Pertama",
      description: "Lulus pemeriksaan kode otomatis pada latihan praktik pertama.",
      unlocked: passedExercises >= 1,
      progressLabel: `${Math.min(passedExercises, 1)}/1 Latihan`,
    },
    {
      id: "clean-coder",
      code: "Lencana 03",
      title: "Kemandirian Kode",
      description: "Lulus latihan skor 100% tanpa membuka petunjuk sama sekali.",
      unlocked: zeroHintPasses >= 1,
      progressLabel: `${Math.min(zeroHintPasses, 1)}/1 Tanpa Hint`,
    },
    {
      id: "cadence-streak",
      code: "Lencana 04",
      title: "Ritme Konsisten",
      description: "Aktif belajar atau mengirim kode minimal 3 hari dalam sepekan.",
      unlocked: activeDays >= 3,
      progressLabel: `${Math.min(activeDays, 3)}/3 Hari Aktif`,
    },
    {
      id: "graduate-cert",
      code: "Lencana 05",
      title: "Lulusan Kurikulum",
      description: "Menyelesaikan 100% satu jalur kursus dan menerbitkan sertifikat resmi.",
      unlocked: earnedCerts >= 1,
      progressLabel: `${Math.min(earnedCerts, 1)}/1 Sertifikat`,
    },
    {
      id: "full-curriculum",
      code: "Lencana 06",
      title: "Pejuang Kurikulum",
      description: "Menaklukkan minimal 15 tantangan latihan di seluruh jalur kurikulum.",
      unlocked: passedExercises >= 15,
      progressLabel: `${Math.min(passedExercises, 15)}/15 Latihan`,
    },
  ];

  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  return {
    totalXp,
    levelNumber: currentTier.level,
    rankCode: currentTier.code,
    rankTitle: currentTier.title,
    currentLevelFloorXp: currentTier.minXp,
    nextLevelXp: nextTier ? nextTier.minXp : null,
    progressToNextLevel,
    unlockedBadgesCount,
    totalBadgesCount: badges.length,
    badges,
  };
}

