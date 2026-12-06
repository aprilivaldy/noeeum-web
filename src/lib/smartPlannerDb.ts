import { generateDefaultSessions } from './onboarding';
import { supabase } from './supabase';

export interface PlannerSession {
  id: string;
  event_id: string;
  title: string;
  days_before: number;
  completed_at: string | null;
}

export interface PlannerEvent {
  id: string;
  name: string;
  event_type: string;
  event_date: string;
  sessions: PlannerSession[];
}

export async function fetchPlannerEvents(): Promise<PlannerEvent[]> {
  const { data: eventRows, error: eventError } = await supabase
    .from('events')
    .select('id, name, event_type, event_date')
    .order('event_date', { ascending: true });

  if (eventError) {
    throw new Error('Gagal memuat jadwal acara: ' + eventError.message);
  }

  const events = (eventRows ?? []) as Array<{
    id: string;
    name: string;
    event_type: string;
    event_date: string;
  }>;

  if (events.length === 0) {
    return [];
  }

  const eventIds = events.map((ev) => ev.id);
  const { data: sessionRows, error: sessionsError } = await supabase
    .from('plan_sessions')
    .select('id, event_id, title, days_before, completed_at')
    .in('event_id', eventIds)
    .order('days_before', { ascending: false });

  if (sessionsError) {
    throw new Error('Gagal memuat sesi latihan: ' + sessionsError.message);
  }

  const sessionsByEvent = new Map<string, PlannerSession[]>();
  for (const row of (sessionRows ?? []) as PlannerSession[]) {
    const list = sessionsByEvent.get(row.event_id) ?? [];
    list.push(row);
    sessionsByEvent.set(row.event_id, list);
  }

  return events.map((ev) => ({
    ...ev,
    sessions: sessionsByEvent.get(ev.id) ?? [],
  }));
}

export async function createPlannerEvent(input: {
  name: string;
  eventType: string;
  eventDate: string;
}): Promise<PlannerEvent> {
  const cleanName = input.name.trim();
  const cleanType = input.eventType.trim() || 'Interview';
  const cleanDate = input.eventDate.trim();

  const { data: createdEvent, error: eventError } = await supabase
    .from('events')
    .insert({
      name: cleanName,
      event_type: cleanType,
      event_date: cleanDate,
    })
    .select('id, name, event_type, event_date')
    .single();

  if (eventError || !createdEvent) {
    throw new Error(
      'Gagal membuat jadwal acara: ' +
        (eventError?.message ?? 'Data tidak tersedia')
    );
  }

  const defaultSessions = generateDefaultSessions(cleanType).map((s) => ({
    event_id: createdEvent.id,
    title: s.title,
    days_before: s.days_before,
  }));

  const { data: insertedSessions, error: sessionsError } = await supabase
    .from('plan_sessions')
    .insert(defaultSessions)
    .select('id, event_id, title, days_before, completed_at')
    .order('days_before', { ascending: false });

  if (sessionsError) {
    throw new Error(
      'Acara dibuat, tetapi gagal membuat sesi latihan: ' +
        sessionsError.message
    );
  }

  return {
    id: createdEvent.id,
    name: createdEvent.name,
    event_type: createdEvent.event_type,
    event_date: createdEvent.event_date,
    sessions: (insertedSessions ?? []) as PlannerSession[],
  };
}

export async function updatePlannerEvent(
  id: string,
  input: { name: string; eventType: string; eventDate: string }
): Promise<void> {
  const { error } = await supabase
    .from('events')
    .update({
      name: input.name.trim(),
      event_type: input.eventType.trim() || 'Interview',
      event_date: input.eventDate.trim(),
    })
    .eq('id', id);

  if (error) {
    throw new Error('Gagal memperbarui jadwal acara: ' + error.message);
  }
}

export async function deletePlannerEvent(id: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', id);

  if (error) {
    throw new Error('Gagal menghapus jadwal acara: ' + error.message);
  }
}

export async function togglePlanSession(
  sessionId: string,
  completed: boolean
): Promise<string | null> {
  const completedAt = completed ? new Date().toISOString() : null;
  const { error } = await supabase
    .from('plan_sessions')
    .update({ completed_at: completedAt })
    .eq('id', sessionId);

  if (error) {
    throw new Error('Gagal memperbarui status sesi: ' + error.message);
  }

  return completedAt;
}

export async function addPlanSession(
  eventId: string,
  input: { title: string; daysBefore: number }
): Promise<PlannerSession> {
  const { data, error } = await supabase
    .from('plan_sessions')
    .insert({
      event_id: eventId,
      title: input.title.trim(),
      days_before: Math.max(0, Math.round(input.daysBefore)),
    })
    .select('id, event_id, title, days_before, completed_at')
    .single();

  if (error || !data) {
    throw new Error(
      'Gagal menambah sesi latihan: ' + (error?.message ?? 'Data tidak tersedia')
    );
  }

  return data as PlannerSession;
}

export async function deletePlanSession(sessionId: string): Promise<void> {
  const { error } = await supabase
    .from('plan_sessions')
    .delete()
    .eq('id', sessionId);

  if (error) {
    throw new Error('Gagal menghapus sesi latihan: ' + error.message);
  }
}
