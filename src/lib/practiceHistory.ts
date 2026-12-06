import type { TranscriptSegment } from '../components/SyncedTranscript';
import { supabase } from './supabase';

export type FillerPriority =
  | 'tinggi'
  | 'sedang'
  | 'kontekstual'
  | 'struktural';

export interface FillerFinding {
  text: string;
  normalized: string;
  category: string;
  priority: FillerPriority;
  start_sec: number;
  confidence: 'tinggi' | 'sedang';
  reason: string;
}

export interface PracticeAttemptMetrics {
  relevansi_struktur?: number;
  intonasi?: number;
  tempo?: number;
  artikulasi?: number;
  kejelasan?: number;
  wpm?: number;
  total_words?: number;
  filler_rate_per_100_words?: number;
  non_lexical_per_min?: number;
  filler_words?: string[];
  filler_findings?: FillerFinding[];
  strengths?: string[];
  suggestions?: string[];
  transcript_segments?: TranscriptSegment[];
}

export interface PracticeAttemptRecord {
  id: string;
  topic_id: string | null;
  topic_title: string;
  prompt: string | null;
  duration_seconds: number | null;
  audio_path: string | null;
  status: 'pending' | 'processing' | 'done' | 'failed';
  transcript: string | null;
  total_score: number | null;
  metrics: PracticeAttemptMetrics | null;
  feedback: string | null;
  created_at: string;
}

export interface WeeklyChartPoint {
  day: string;
  dateKey: string;
  score: number | null;
}

export interface WeeklySkillAverage {
  label: string;
  value: number;
}

export interface WeeklySummary {
  averageScore: number | null;
  practicedDaysThisWeek: number;
  weeklyTargetDays: number;
  totalAttempts: number;
  streakDays: number;
  averageWpm: number | null;
  skills: WeeklySkillAverage[] | null;
}

export interface DerivedAchievement {
  id: string;
  emoji: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export const POINTS_PER_LEVEL = 500;

export function getLevelProgress(level: number, points: number) {
  const safeLevel = Math.max(1, level);
  const safePoints = Math.max(0, points);
  const pointsInLevel = safePoints % POINTS_PER_LEVEL;
  const progressPercent = Math.round((pointsInLevel / POINTS_PER_LEVEL) * 100);
  const pointsRemaining = POINTS_PER_LEVEL - pointsInLevel;

  let title = 'Rising Speaker';
  if (safeLevel >= 10) title = 'Master Speaker';
  else if (safeLevel >= 5) title = 'Advanced Speaker';
  else if (safeLevel >= 3) title = 'Confident Speaker';

  return {
    level: safeLevel,
    title,
    points: safePoints,
    progressPercent,
    pointsRemaining,
  };
}

export async function fetchCompletedAttempts(
  limit = 50
): Promise<PracticeAttemptRecord[]> {
  const { data, error } = await supabase
    .from('practice_attempts')
    .select(
      'id, topic_id, topic_title, prompt, duration_seconds, audio_path, status, transcript, total_score, metrics, feedback, created_at'
    )
    .eq('status', 'done')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error('Gagal memuat riwayat latihan: ' + error.message);
  }

  return (data as PracticeAttemptRecord[] | null) ?? [];
}

export async function getRecordingSignedUrl(
  audioPath: string
): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from('recordings')
    .createSignedUrl(audioPath, 3600);

  if (error) {
    console.error('Failed to create signed URL:', error.message);
    return null;
  }

  return data?.signedUrl ?? null;
}

export async function deletePracticeAttempt(
  attempt: Pick<PracticeAttemptRecord, 'id' | 'audio_path'>
): Promise<void> {
  if (attempt.audio_path) {
    const { error: storageError } = await supabase.storage
      .from('recordings')
      .remove([attempt.audio_path]);

    if (storageError) {
      console.warn('Could not delete audio file:', storageError.message);
    }
  }

  const { error } = await supabase
    .from('practice_attempts')
    .delete()
    .eq('id', attempt.id);

  if (error) {
    throw new Error('Gagal menghapus rekaman: ' + error.message);
  }
}

const ATTEMPT_SELECT_COLUMNS =
  'id, topic_id, topic_title, prompt, duration_seconds, audio_path, status, transcript, total_score, metrics, feedback, created_at';

function formatUpdatePermissionError(prefix: string, message: string): Error {
  const lower = message.toLowerCase();
  if (lower.includes('permission denied') || lower.includes('row-level security')) {
    return new Error(
      `${prefix}: izin update belum aktif di database. Jalankan file SQL supabase/migrations/0002_privacy_and_recording_controls.sql di Supabase SQL Editor.`
    );
  }
  return new Error(`${prefix}: ${message}`);
}

export async function updatePracticeAttempt(
  id: string,
  updates: { topic_title?: string; transcript?: string }
): Promise<PracticeAttemptRecord> {
  const payload: { topic_title?: string; transcript?: string } = {};
  if (typeof updates.topic_title === 'string') {
    payload.topic_title = updates.topic_title.trim();
  }
  if (typeof updates.transcript === 'string') {
    payload.transcript = updates.transcript;
  }

  const { data, error } = await supabase
    .from('practice_attempts')
    .update(payload)
    .eq('id', id)
    .select(ATTEMPT_SELECT_COLUMNS)
    .single();

  if (error || !data) {
    throw formatUpdatePermissionError(
      'Gagal menyimpan perubahan',
      error?.message ?? 'Data tidak ditemukan'
    );
  }

  return data as PracticeAttemptRecord;
}

export async function deleteRecordingAudioOnly(
  attempt: Pick<PracticeAttemptRecord, 'id' | 'audio_path'>
): Promise<void> {
  if (attempt.audio_path) {
    const { error: storageError } = await supabase.storage
      .from('recordings')
      .remove([attempt.audio_path]);

    if (storageError) {
      console.warn('Could not delete audio file:', storageError.message);
    }
  }

  const { error } = await supabase
    .from('practice_attempts')
    .update({ audio_path: null })
    .eq('id', attempt.id);

  if (error) {
    throw formatUpdatePermissionError('Gagal menghapus file audio', error.message);
  }
}

export async function deleteAllUserRecordings(userId: string): Promise<void> {
  const { data: rows, error: fetchError } = await supabase
    .from('practice_attempts')
    .select('id, audio_path')
    .eq('user_id', userId);

  if (fetchError) {
    throw new Error('Gagal membaca daftar rekaman: ' + fetchError.message);
  }

  const audioPaths = (rows ?? [])
    .map((row) => row.audio_path)
    .filter((path): path is string => typeof path === 'string' && path.length > 0);

  for (let i = 0; i < audioPaths.length; i += 100) {
    const chunk = audioPaths.slice(i, i + 100);
    const { error: storageError } = await supabase.storage
      .from('recordings')
      .remove(chunk);

    if (storageError) {
      console.warn('Could not delete some audio files:', storageError.message);
    }
  }

  const { error: deleteError } = await supabase
    .from('practice_attempts')
    .delete()
    .eq('user_id', userId);

  if (deleteError) {
    throw new Error('Gagal menghapus semua rekaman: ' + deleteError.message);
  }
}

export async function exportUserDataJson(profile: unknown): Promise<string> {
  const [
    { data: practiceAttempts, error: attemptsError },
    { data: events, error: eventsError },
    { data: bootcampProgress, error: bootcampError },
  ] = await Promise.all([
    supabase
      .from('practice_attempts')
      .select(ATTEMPT_SELECT_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(500),
    supabase
      .from('events')
      .select('id, name, event_type, event_date, created_at')
      .order('event_date', { ascending: true }),
    supabase
      .from('bootcamp_progress')
      .select('course_id, completed_lessons, updated_at'),
  ]);

  if (attemptsError) {
    throw new Error('Gagal mengekspor riwayat latihan: ' + attemptsError.message);
  }
  if (eventsError) {
    throw new Error('Gagal mengekspor data jadwal: ' + eventsError.message);
  }
  if (bootcampError) {
    throw new Error(
      'Gagal mengekspor progres bootcamp: ' + bootcampError.message
    );
  }

  return JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      profile: profile ?? null,
      practice_attempts: practiceAttempts ?? [],
      events: events ?? [],
      bootcamp_progress: bootcampProgress ?? [],
    },
    null,
    2
  );
}

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function getCurrentWeekDates(now = new Date()): Date[] {
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const mondayOffset = (startOfDay.getDay() + 6) % 7;
  const monday = new Date(startOfDay);
  monday.setDate(startOfDay.getDate() - mondayOffset);

  return Array.from({ length: 7 }, (_, index) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + index);
    return d;
  });
}

export function computeWeeklyChartData(
  attempts: PracticeAttemptRecord[],
  now = new Date()
): WeeklyChartPoint[] {
  const weekDates = getCurrentWeekDates(now);
  const scoresByDate = new Map<string, number[]>();

  for (const attempt of attempts) {
    if (typeof attempt.total_score !== 'number') continue;
    const key = toLocalDateKey(new Date(attempt.created_at));
    const list = scoresByDate.get(key) ?? [];
    list.push(attempt.total_score);
    scoresByDate.set(key, list);
  }

  return weekDates.map((date, idx) => {
    const dateKey = toLocalDateKey(date);
    const dayScores = scoresByDate.get(dateKey);
    const average =
      dayScores && dayScores.length > 0
        ? Math.round(
            dayScores.reduce((sum, val) => sum + val, 0) / dayScores.length
          )
        : null;

    return {
      day: WEEKDAY_LABELS[idx],
      dateKey,
      score: average,
    };
  });
}

export function computeStreakDays(
  attempts: PracticeAttemptRecord[],
  now = new Date()
): number {
  if (attempts.length === 0) return 0;

  const practicedDates = new Set<string>();
  for (const attempt of attempts) {
    practicedDates.add(toLocalDateKey(new Date(attempt.created_at)));
  }

  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!practicedDates.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!practicedDates.has(toLocalDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (practicedDates.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function averageMetric(
  attempts: PracticeAttemptRecord[],
  extractor: (attempt: PracticeAttemptRecord) => number | undefined | null
): number | null {
  const values = attempts
    .map(extractor)
    .filter((val): val is number => typeof val === 'number' && Number.isFinite(val));

  if (values.length === 0) return null;
  return Math.round(values.reduce((sum, val) => sum + val, 0) / values.length);
}

export function computeWeeklySummary(
  attempts: PracticeAttemptRecord[],
  now = new Date()
): WeeklySummary {
  const weekDates = getCurrentWeekDates(now);
  const weekKeySet = new Set(weekDates.map(toLocalDateKey));
  const weekAttemptDays = new Set<string>();
  const weekAttempts: PracticeAttemptRecord[] = [];

  for (const attempt of attempts) {
    const key = toLocalDateKey(new Date(attempt.created_at));
    if (weekKeySet.has(key)) {
      weekAttemptDays.add(key);
      weekAttempts.push(attempt);
    }
  }

  const streakDays = computeStreakDays(attempts, now);

  if (attempts.length === 0) {
    return {
      averageScore: null,
      practicedDaysThisWeek: 0,
      weeklyTargetDays: 5,
      totalAttempts: 0,
      streakDays: 0,
      averageWpm: null,
      skills: null,
    };
  }

  const targetPool = weekAttempts.length > 0 ? weekAttempts : attempts;
  const averageScore = averageMetric(targetPool, (a) => a.total_score);
  const averageWpm = averageMetric(targetPool, (a) => a.metrics?.wpm);

  const intonasi = averageMetric(targetPool, (a) => a.metrics?.intonasi) ?? 0;
  const kejelasan = averageMetric(targetPool, (a) => a.metrics?.kejelasan) ?? 0;
  const tempo = averageMetric(targetPool, (a) => a.metrics?.tempo) ?? 0;
  const artikulasi = averageMetric(targetPool, (a) => a.metrics?.artikulasi) ?? 0;

  return {
    averageScore,
    practicedDaysThisWeek: weekAttemptDays.size,
    weeklyTargetDays: 5,
    totalAttempts: attempts.length,
    streakDays,
    averageWpm,
    skills: [
      { label: 'Intonasi', value: intonasi },
      { label: 'Kejelasan', value: kejelasan },
      { label: 'Tempo', value: tempo },
      { label: 'Artikulasi', value: artikulasi },
    ],
  };
}

export function computeAchievements(
  attempts: PracticeAttemptRecord[],
  streakDays: number
): DerivedAchievement[] {
  const hasHighScore = attempts.some(
    (attempt) => typeof attempt.total_score === 'number' && attempt.total_score >= 85
  );

  return [
    {
      id: 'first-practice',
      emoji: '🎤',
      title: 'Latihan Pertama',
      description: 'Selesaikan 1 sesi latihan',
      unlocked: attempts.length >= 1,
    },
    {
      id: 'streak-3',
      emoji: '🔥',
      title: '3 Hari Beruntun',
      description: 'Berlatih 3 hari berturut-turut',
      unlocked: streakDays >= 3,
    },
    {
      id: 'high-score',
      emoji: '⭐',
      title: 'Skor 85+',
      description: 'Raih skor minimal 85',
      unlocked: hasHighScore,
    },
    {
      id: 'five-sessions',
      emoji: '🏆',
      title: '5 Sesi Selesai',
      description: 'Kumpulkan 5 sesi latihan',
      unlocked: attempts.length >= 5,
    },
  ];
}
