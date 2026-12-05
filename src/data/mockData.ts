export interface OnboardingSlide {
  title: string;
  description: string;
  icon: 'mic' | 'trending-up' | 'award';
  buttonText: string;
}

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    title: 'Latihan Real-Time',
    description:
      'Berlatih berbicara kapan saja dengan umpan balik AI yang cepat dan akurat',
    icon: 'mic',
    buttonText: 'Lanjutkan',
  },
  {
    title: 'Skor & Feedback Otomatis',
    description:
      'Dapatkan analisis lengkap tentang intonasi, kejelasan, dan tempo bicara Anda',
    icon: 'trending-up',
    buttonText: 'Lanjutkan',
  },
  {
    title: 'Progress Tracker',
    description:
      'Pantau perkembangan Anda dengan statistik detail dan raih pencapaian baru',
    icon: 'award',
    buttonText: 'Mulai',
  },
];

export const DAILY_TIPS: string[] = [
  'Gunakan kontak mata untuk tingkatkan kepercayaan diri',
  'Berlatih pernapasan dalam sebelum berbicara',
  'Ceritakan dengan antusias untuk menarik perhatian',
  'Gunakan jeda untuk penekanan dan kejelasan',
];

export interface WeeklySkillMetric {
  label: string;
  value: number;
}

export const WEEKLY_SKILLS: WeeklySkillMetric[] = [
  { label: 'Intonasi', value: 85 },
  { label: 'Kejelasan', value: 88 },
  { label: 'Tempo', value: 82 },
  { label: 'Artikulasi', value: 90 },
];

export interface TopicCategory {
  id: string;
  title: string;
  description: string;
  countLabel: string;
  iconBgClass: string;
  icon: 'graduation-cap' | 'briefcase' | 'sparkles';
}

export const TOPIC_CATEGORIES: TopicCategory[] = [
  {
    id: 'presentasi-kuliah',
    title: 'Presentasi Kuliah',
    description: 'Latihan untuk tugas presentasi akademik',
    countLabel: '12 topik tersedia',
    iconBgClass: 'bg-primary',
    icon: 'graduation-cap',
  },
  {
    id: 'interview',
    title: 'Interview',
    description: 'Persiapan wawancara kerja dan tips',
    countLabel: '8 topik tersedia',
    iconBgClass: 'bg-secondary',
    icon: 'briefcase',
  },
  {
    id: 'pidato-inspiratif',
    title: 'Pidato Inspiratif',
    description: 'Berlatih menyampaikan pesan inspiratif',
    countLabel: '15 topik tersedia',
    iconBgClass: 'bg-accent',
    icon: 'sparkles',
  },
];

export interface BootcampCourse {
  id: string;
  emoji: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Expert';
  duration: string;
  lessons: string[];
  progress?: number;
  buttonLabel: string;
  gradientClass: string;
}

export const BOOTCAMP_COURSES: BootcampCourse[] = [
  {
    id: 'dasar-public-speaking',
    emoji: '🎯',
    title: 'Dasar Public Speaking',
    level: 'Beginner',
    duration: '2 jam',
    lessons: [
      'Perkenalkan diri dalam tiga kalimat.',
      'Tentukan satu pesan yang ingin diingat pendengar.',
      'Buka pembicaraan dengan pertanyaan tentang pengalaman pendengar.',
      'Susun tiga poin pendukung dalam urutan yang mudah diikuti.',
      'Ucapkan satu kalimat dengan penekanan pada kata yang berbeda.',
      'Beri jeda setelah setiap gagasan utama saat berbicara.',
      'Sampaikan penutup yang mengajak pendengar bertindak.',
      'Gabungkan pembukaan, isi, dan penutup dalam pidato dua menit.',
    ],
    progress: 60,
    buttonLabel: 'Lanjutkan',
    gradientClass: 'bg-gradient-primary',
  },
  {
    id: 'presentasi-profesional',
    emoji: '📊',
    title: 'Presentasi Profesional',
    level: 'Intermediate',
    duration: '3 jam',
    lessons: [
      'Jelaskan keputusan yang Anda harapkan dari audiens.',
      'Sebutkan dua kebutuhan audiens yang berkaitan dengan usulan Anda.',
      'Ringkas usulan Anda dalam satu kalimat.',
      'Siapkan pembukaan dengan satu masalah konkret.',
      'Jelaskan satu grafik dengan menyebutkan tren dan dampaknya.',
      'Gunakan contoh untuk mendukung rekomendasi Anda.',
      'Hubungkan dua bagian presentasi dengan satu kalimat transisi.',
      'Jelaskan isi satu slide tanpa membaca teksnya.',
      'Bandingkan dua pilihan dan jelaskan alasan pilihan Anda.',
      'Jawab satu pertanyaan kritis tentang usulan Anda.',
      'Tutup dengan menyebutkan siapa yang perlu melakukan apa.',
      'Sampaikan presentasi tiga menit dan periksa kejelasan rekomendasinya.',
    ],
    progress: 30,
    buttonLabel: 'Lanjutkan',
    gradientClass: 'bg-gradient-secondary',
  },
  {
    id: 'teknik-storytelling',
    emoji: '📖',
    title: 'Teknik Storytelling',
    level: 'Expert',
    duration: '4 jam',
    lessons: [
      'Pilih satu pengalaman yang mengubah cara pandang Anda.',
      'Perkenalkan tokoh utama melalui satu tindakan.',
      'Gambarkan tempat kejadian dengan dua detail indrawi.',
      'Jelaskan apa yang diinginkan tokoh utama.',
      'Perkenalkan hambatan yang menghalangi tokoh.',
      'Ceritakan akibat jika tokoh gagal.',
      'Susun tiga peristiwa yang saling berkaitan.',
      'Ganti satu penjelasan dengan dialog singkat.',
      'Perlambat tempo sebelum mengungkap keputusan penting.',
      'Ceritakan titik balik melalui tindakan tokoh.',
      'Tunjukkan perubahan tokoh pada akhir cerita.',
      'Hubungkan pengalaman tokoh dengan pengalaman pendengar.',
      'Pangkas satu detail yang mengalihkan perhatian.',
      'Latih kalimat terakhir agar menggemakan pembukaan.',
      'Bawakan cerita lengkap lalu ringkas pesannya dalam satu kalimat.',
    ],
    buttonLabel: 'Mulai Kursus',
    gradientClass: 'bg-gradient-accent',
  },
];

export const PRACTICE_RESULTS = {
  totalScore: 85,
  metrics: [
    { label: 'Intonasi', value: 82 },
    { label: 'Tempo', value: 87 },
    { label: 'Artikulasi', value: 88 },
  ],
  suggestion: 'Bagus! Cobalah lebih percaya diri pada bagian penutup.',
};

export const WEEKLY_CHART_DATA = [
  { day: 'Sen', score: 78 },
  { day: 'Sel', score: 82 },
  { day: 'Rab', score: 85 },
  { day: 'Kam', score: 88 },
  { day: 'Jum', score: null },
  { day: 'Sab', score: null },
  { day: 'Min', score: null },
];

export interface LeaderboardEntry {
  name: string;
  rank: number;
  points: string;
  isCurrentUser?: boolean;
  icon: 'trophy' | 'medal' | 'star';
}

export const LEADERBOARD: LeaderboardEntry[] = [
  {
    name: 'Anda',
    rank: 1,
    points: '1,240',
    isCurrentUser: true,
    icon: 'trophy',
  },
  {
    name: 'Sarah K.',
    rank: 2,
    points: '1,180',
    icon: 'medal',
  },
  {
    name: 'Ahmad R.',
    rank: 3,
    points: '1,120',
    icon: 'star',
  },
];

export interface AchievementBadge {
  emoji: string;
  title: string;
  unlocked: boolean;
}

export const ACHIEVEMENTS: AchievementBadge[] = [
  { emoji: '🎤', title: 'First Speaker', unlocked: true },
  { emoji: '🔥', title: '5 Latihan Beruntun', unlocked: true },
  { emoji: '⭐', title: 'Perfect Score', unlocked: false },
  { emoji: '🏆', title: 'Speaker of the Week', unlocked: false },
];

export const USER_PROFILE = {
  initials: 'AS',
  name: 'Kate Bishop',
  email: 'katebish@email.com',
  level: 5,
  levelTitleProfile: 'Advanced Speaker',
  levelTitleProgress: 'Confident Speaker',
  points: '1,240',
  pointsRemainingText: '260 poin lagi ke Level 6',
};
