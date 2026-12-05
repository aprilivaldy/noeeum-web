export interface PracticePlan {
  name: string;
  type: string;
  eventDate: string; // Local calendar date in YYYY-MM-DD format
  sessions: { id: string; title: string; daysBefore: number; completed: boolean }[];
}

export const MOCK_PRACTICE_PLAN: PracticePlan = {
  name: 'Wawancara magang',
  type: 'Interview',
  eventDate: '2026-12-10',
  sessions: [
    { id: 'intro', title: 'Perkenalan diri', daysBefore: 7, completed: true },
    { id: 'experience', title: 'Ceritakan pengalaman organisasi', daysBefore: 5, completed: false },
    { id: 'rehearsal', title: 'Simulasi wawancara lengkap', daysBefore: 1, completed: false },
  ],
};
