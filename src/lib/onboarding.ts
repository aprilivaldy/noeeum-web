import type { PracticePlan } from '../data/smartPlanner';
import { supabase } from './supabase';

export interface OnboardingGoalOption {
  id: string;
  label: string;
  description: string;
  defaultEventType: string;
  recommendedTopicCategory: string;
}

export const ONBOARDING_GOALS: OnboardingGoalOption[] = [
  {
    id: 'interview',
    label: 'Wawancara Kerja / Magang',
    description: 'Menjawab pertanyaan HR & user dengan tenang dan terstruktur',
    defaultEventType: 'Interview',
    recommendedTopicCategory: 'interview',
  },
  {
    id: 'presentasi-kuliah',
    label: 'Presentasi Kuliah / Skripsi',
    description: 'Menyampaikan materi akademik, data, dan tanya jawab dosen',
    defaultEventType: 'Presentasi Kuliah',
    recommendedTopicCategory: 'presentasi-kuliah',
  },
  {
    id: 'pitching',
    label: 'Presentasi Kantor / Pitching',
    description: 'Meyakinkan tim, klien, atau investor dengan pesan yang tajam',
    defaultEventType: 'Pitching / Kerja',
    recommendedTopicCategory: 'presentasi-kuliah',
  },
  {
    id: 'pidato-inspiratif',
    label: 'Pidato / Acara Publik',
    description: 'Membangun cerita dan mengajak audiens lewat pesan berkesan',
    defaultEventType: 'Pidato Inspiratif',
    recommendedTopicCategory: 'pidato-inspiratif',
  },
  {
    id: 'percaya-diri',
    label: 'Meningkatkan Percaya Diri',
    description: 'Melatih kelancaran berbicara sehari-hari dan mengurangi gugup',
    defaultEventType: 'Interview',
    recommendedTopicCategory: 'pidato-inspiratif',
  },
];

export interface ExperienceLevelOption {
  id: string;
  label: string;
  description: string;
}

export const EXPERIENCE_LEVELS: ExperienceLevelOption[] = [
  {
    id: 'pemula',
    label: 'Pemula',
    description: 'Jarang tampil berbicara dan masih sering merasa gugup',
  },
  {
    id: 'menengah',
    label: 'Menengah',
    description: 'Sudah pernah presentasi, ingin lebih rapi dan terstruktur',
  },
  {
    id: 'lanjutan',
    label: 'Lanjutan',
    description: 'Sudah cukup percaya diri, ingin mengasah intonasi & dampak',
  },
];

export const SPEAKING_CHALLENGES: string[] = [
  'Gugup / demam panggung',
  'Banyak kata pengisi (ee, umm, anu)',
  'Bicara terlalu cepat atau lambat',
  'Bingung menyusun alur jawaban',
  'Intonasi terdengar datar',
  'Kehabisan waktu saat berbicara',
];

export const EVENT_TYPES: string[] = [
  'Interview',
  'Presentasi Kuliah',
  'Pitching / Kerja',
  'Pidato Inspiratif',
];

export function generateDefaultSessions(
  eventType: string
): Array<{ title: string; days_before: number }> {
  switch (eventType) {
    case 'Presentasi Kuliah':
      return [
        { title: 'Pembukaan & latar belakang masalah', days_before: 7 },
        { title: 'Menjelaskan data & temuan utama', days_before: 4 },
        { title: 'Simulasi presentasi & tanya jawab', days_before: 1 },
      ];
    case 'Pitching / Kerja':
      return [
        { title: 'Hook masalah & solusi utama', days_before: 7 },
        { title: 'Menyampaikan nilai & dampak bisnis', days_before: 4 },
        { title: 'Simulasi pitching lengkap', days_before: 1 },
      ];
    case 'Pidato Inspiratif':
      return [
        { title: 'Pembukaan cerita personal', days_before: 7 },
        { title: 'Inti pesan & ajakan aksi', days_before: 4 },
        { title: 'Gladi bersih pidato lengkap', days_before: 1 },
      ];
    case 'Interview':
    default:
      return [
        { title: 'Perkenalan diri', days_before: 7 },
        { title: 'Ceritakan pengalaman & proyek utama', days_before: 4 },
        { title: 'Simulasi wawancara lengkap', days_before: 1 },
      ];
  }
}

export interface OnboardingAnswersRecord {
  user_id: string;
  goal: string | null;
  event_type: string | null;
  experience_level: string | null;
  challenges: string[];
  created_at: string;
}

export async function fetchOnboardingAnswers(
  userId: string
): Promise<OnboardingAnswersRecord | null> {
  const { data, error } = await supabase
    .from('onboarding_answers')
    .select('user_id, goal, event_type, experience_level, challenges, created_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Failed to load onboarding answers:', error.message);
    return null;
  }

  return (data as OnboardingAnswersRecord | null) ?? null;
}

export interface SaveOnboardingParams {
  userId: string;
  goal: string;
  eventType: string;
  experienceLevel: string;
  challenges: string[];
  upcomingEvent?: {
    name: string;
    eventType: string;
    eventDate: string;
  } | null;
}

export async function saveOnboardingAndOptionalEvent({
  userId,
  goal,
  eventType,
  experienceLevel,
  challenges,
  upcomingEvent,
}: SaveOnboardingParams): Promise<void> {
  const { error: answersError } = await supabase
    .from('onboarding_answers')
    .upsert(
      {
        user_id: userId,
        goal,
        event_type: eventType,
        experience_level: experienceLevel,
        challenges,
      },
      { onConflict: 'user_id' }
    );

  if (answersError) {
    throw new Error(
      'Gagal menyimpan jawaban onboarding: ' + answersError.message
    );
  }

  if (
    upcomingEvent &&
    upcomingEvent.name.trim() &&
    upcomingEvent.eventDate.trim()
  ) {
    const cleanType = upcomingEvent.eventType.trim() || eventType;
    const { data: createdEvent, error: eventError } = await supabase
      .from('events')
      .insert({
        name: upcomingEvent.name.trim(),
        event_type: cleanType,
        event_date: upcomingEvent.eventDate.trim(),
      })
      .select('id')
      .single();

    if (eventError || !createdEvent) {
      throw new Error(
        'Gagal membuat jadwal acara: ' +
          (eventError?.message ?? 'Data tidak tersedia')
      );
    }

    const sessionsPayload = generateDefaultSessions(cleanType).map(
      (session) => ({
        event_id: createdEvent.id,
        title: session.title,
        days_before: session.days_before,
      })
    );

    const { error: sessionsError } = await supabase
      .from('plan_sessions')
      .insert(sessionsPayload);

    if (sessionsError) {
      throw new Error(
        'Gagal membuat sesi latihan jadwal: ' + sessionsError.message
      );
    }
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ onboarding_completed: true })
    .eq('id', userId);

  if (profileError) {
    throw new Error(
      'Gagal memperbarui status onboarding: ' + profileError.message
    );
  }
}

export async function skipOnboarding(userId: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ onboarding_completed: true })
    .eq('id', userId);

  if (error) {
    throw new Error('Gagal melewati onboarding: ' + error.message);
  }
}

export async function fetchLatestPracticePlan(): Promise<PracticePlan | null> {
  const { data: eventRow, error: eventError } = await supabase
    .from('events')
    .select('id, name, event_type, event_date')
    .order('event_date', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (eventError || !eventRow) {
    if (eventError) {
      console.error('Failed to load latest event:', eventError.message);
    }
    return null;
  }

  const { data: sessionRows, error: sessionsError } = await supabase
    .from('plan_sessions')
    .select('id, title, days_before, completed_at')
    .eq('event_id', eventRow.id)
    .order('days_before', { ascending: false });

  if (sessionsError) {
    console.error('Failed to load plan sessions:', sessionsError.message);
    return null;
  }

  return {
    name: eventRow.name,
    type: eventRow.event_type,
    eventDate: eventRow.event_date,
    sessions: (sessionRows ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      daysBefore: row.days_before,
      completed: Boolean(row.completed_at),
    })),
  };
}
