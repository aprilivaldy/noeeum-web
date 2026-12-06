import { supabase } from './supabase';

export async function fetchBootcampProgress(
  userId: string
): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('bootcamp_progress')
    .select('course_id, completed_lessons')
    .eq('user_id', userId);

  if (error) {
    throw new Error('Gagal memuat progres bootcamp: ' + error.message);
  }

  const progressMap: Record<string, number> = {};
  for (const row of (data ?? []) as Array<{
    course_id: string;
    completed_lessons: number;
  }>) {
    progressMap[row.course_id] = Math.max(0, row.completed_lessons);
  }

  return progressMap;
}

export async function saveBootcampProgress(
  userId: string,
  courseId: string,
  completedLessons: number
): Promise<void> {
  const { error } = await supabase.from('bootcamp_progress').upsert(
    {
      user_id: userId,
      course_id: courseId,
      completed_lessons: Math.max(0, Math.round(completedLessons)),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,course_id' }
  );

  if (error) {
    throw new Error('Gagal menyimpan progres modul: ' + error.message);
  }
}
