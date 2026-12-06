import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Circle,
  Edit3,
  Loader2,
  Mic,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { EVENT_TYPES } from '../lib/onboarding';
import {
  addPlanSession,
  createPlannerEvent,
  deletePlannerEvent,
  deletePlanSession,
  fetchPlannerEvents,
  togglePlanSession,
  updatePlannerEvent,
  type PlannerEvent,
  type PlannerSession,
} from '../lib/smartPlannerDb';

const formatDate = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeZone: 'UTC',
});
const dayInMs = 86_400_000;

function getTodayLocalIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildSessionPracticeUrl(event: PlannerEvent, session: PlannerSession) {
  const params = new URLSearchParams({
    sessionId: session.id,
    judul: session.title,
    kategoriLabel: `${event.event_type} · ${event.name}`,
    prompt: `Latihan persiapan "${event.name}": fokus pada sesi "${session.title}". Sampaikan jawaban Anda dengan struktur yang jelas dan intonasi meyakinkan.`,
  });
  return `/practice?${params.toString()}`;
}

export function SmartPlanner() {
  const { user } = useAuth();
  const [events, setEvents] = useState<PlannerEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create / Edit event form state
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState(EVENT_TYPES[0]);
  const [formDate, setFormDate] = useState('');
  const [savingForm, setSavingForm] = useState(false);

  // Delete event confirmation
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<
    string | null
  >(null);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);

  // Session actions
  const [togglingSessionId, setTogglingSessionId] = useState<string | null>(
    null
  );
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(
    null
  );
  const [showAddSession, setShowAddSession] = useState(false);
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newSessionDaysBefore, setNewSessionDaysBefore] = useState('3');
  const [addingSession, setAddingSession] = useState(false);

  const eventNameInputRef = useRef<HTMLInputElement | null>(null);
  const todayIso = getTodayLocalIso();

  const loadEvents = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchPlannerEvents();
      setEvents(data);
      setSelectedEventId((prev) => {
        if (prev && data.some((ev) => ev.id === prev)) return prev;
        return data[0]?.id ?? null;
      });
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Gagal memuat jadwal latihan.'
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (!formMode) return;
    const frame = window.requestAnimationFrame(() => {
      eventNameInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [formMode]);

  const activeEvent =
    events.find((ev) => ev.id === selectedEventId) ?? events[0] ?? null;

  const openCreateForm = () => {
    if (formMode === 'create') {
      setFormMode(null);
      return;
    }
    setFormMode('create');
    setEditingEventId(null);
    setFormName('');
    setFormType(EVENT_TYPES[0]);
    setFormDate('');
    setConfirmDeleteEventId(null);
  };

  const openEditForm = (event: PlannerEvent) => {
    if (formMode === 'edit' && editingEventId === event.id) {
      setFormMode(null);
      setEditingEventId(null);
      return;
    }
    setFormMode('edit');
    setEditingEventId(event.id);
    setFormName(event.name);
    setFormType(event.event_type);
    setFormDate(event.event_date);
    setConfirmDeleteEventId(null);
  };

  const handleSaveEvent = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error('Masukkan nama acara Anda.');
      return;
    }
    if (!formDate) {
      toast.error('Pilih tanggal acara.');
      return;
    }

    setSavingForm(true);
    try {
      if (formMode === 'create') {
        const created = await createPlannerEvent({
          name: formName,
          eventType: formType,
          eventDate: formDate,
        });
        setEvents((prev) =>
          [...prev, created].sort((a, b) =>
            a.event_date.localeCompare(b.event_date)
          )
        );
        setSelectedEventId(created.id);
        setFormMode(null);
        toast.success('Jadwal acara dibuat!');
      } else if (formMode === 'edit' && editingEventId) {
        await updatePlannerEvent(editingEventId, {
          name: formName,
          eventType: formType,
          eventDate: formDate,
        });
        setEvents((prev) =>
          prev
            .map((ev) =>
              ev.id === editingEventId
                ? {
                    ...ev,
                    name: formName.trim(),
                    event_type: formType,
                    event_date: formDate,
                  }
                : ev
            )
            .sort((a, b) => a.event_date.localeCompare(b.event_date))
        );
        setFormMode(null);
        setEditingEventId(null);
        toast.success('Jadwal acara diperbarui.');
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menyimpan jadwal acara.'
      );
    } finally {
      setSavingForm(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    setDeletingEventId(eventId);
    try {
      await deletePlannerEvent(eventId);
      setEvents((prev) => {
        const remaining = prev.filter((ev) => ev.id !== eventId);
        if (selectedEventId === eventId) {
          setSelectedEventId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
      setConfirmDeleteEventId(null);
      if (editingEventId === eventId) {
        setFormMode(null);
        setEditingEventId(null);
      }
      toast.success('Jadwal acara dihapus.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menghapus jadwal acara.'
      );
    } finally {
      setDeletingEventId(null);
    }
  };

  const handleToggleSession = async (
    eventId: string,
    session: PlannerSession
  ) => {
    const nextCompleted = !session.completed_at;
    setTogglingSessionId(session.id);
    try {
      const nextCompletedAt = await togglePlanSession(
        session.id,
        nextCompleted
      );
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                sessions: ev.sessions.map((s) =>
                  s.id === session.id
                    ? { ...s, completed_at: nextCompletedAt }
                    : s
                ),
              }
            : ev
        )
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal mengubah status sesi.'
      );
    } finally {
      setTogglingSessionId(null);
    }
  };

  const handleAddSession = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeEvent) return;
    if (!newSessionTitle.trim()) {
      toast.error('Masukkan judul sesi latihan.');
      return;
    }

    const parsedDays = Number(newSessionDaysBefore);
    const daysBefore = Number.isFinite(parsedDays) && parsedDays >= 0 ? parsedDays : 1;

    setAddingSession(true);
    try {
      const created = await addPlanSession(activeEvent.id, {
        title: newSessionTitle,
        daysBefore,
      });
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === activeEvent.id
            ? {
                ...ev,
                sessions: [...ev.sessions, created].sort(
                  (a, b) => b.days_before - a.days_before
                ),
              }
            : ev
        )
      );
      setNewSessionTitle('');
      setNewSessionDaysBefore('3');
      setShowAddSession(false);
      toast.success('Sesi latihan ditambahkan.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menambah sesi latihan.'
      );
    } finally {
      setAddingSession(false);
    }
  };

  const handleDeleteSession = async (eventId: string, sessionId: string) => {
    setDeletingSessionId(sessionId);
    try {
      await deletePlanSession(sessionId);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                sessions: ev.sessions.filter((s) => s.id !== sessionId),
              }
            : ev
        )
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menghapus sesi latihan.'
      );
    } finally {
      setDeletingSessionId(null);
    }
  };

  return (
    <section aria-labelledby="smart-planner-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="smart-planner-title"
          className="flex items-center gap-2 text-lg font-bold text-foreground"
        >
          <CalendarDays aria-hidden="true" className="w-5 h-5 text-accent" />
          <span>Smart Planner</span>
        </h2>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary-pale text-accent text-xs font-semibold hover:bg-primary-soft/60 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{formMode === 'create' ? 'Tutup Form' : 'Tambah Acara'}</span>
        </button>
      </div>

      {formMode && (
        <form
          onSubmit={handleSaveEvent}
          className="rounded-[1.5rem] border-2 border-primary bg-card p-5 sm:p-6 shadow-soft space-y-4 animate-fade-in"
        >
          <h3 className="text-base font-bold text-foreground">
            {formMode === 'create'
              ? 'Buat Jadwal Persiapan Baru'
              : 'Edit Jadwal Acara'}
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-xs font-semibold text-foreground">
              Jenis Acara
              <select
                value={formType}
                disabled={savingForm}
                onChange={(e) => setFormType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {EVENT_TYPES.map((typeOption) => (
                  <option key={typeOption} value={typeOption}>
                    {typeOption}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold text-foreground">
              Nama Acara
              <input
                ref={eventNameInputRef}
                type="text"
                required
                disabled={savingForm}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Contoh: Wawancara Magang"
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>

            <label className="block text-xs font-semibold text-foreground">
              Tanggal Acara
              <input
                type="date"
                required
                min={formMode === 'create' ? todayIso : undefined}
                disabled={savingForm}
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={savingForm}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
            >
              {savingForm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {savingForm
                  ? 'Menyimpan...'
                  : formMode === 'create'
                    ? 'Buat Jadwal Otomatis'
                    : 'Simpan Perubahan'}
              </span>
            </button>
            <button
              type="button"
              disabled={savingForm}
              onClick={() => {
                setFormMode(null);
                setEditingEventId(null);
              }}
              className="px-4 py-2 rounded-full text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-[1.5rem] border border-border bg-card p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Memuat jadwal latihan...</span>
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="rounded-[1.5rem] border border-destructive/30 bg-destructive/10 p-5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-sm text-foreground">
            <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <p>{loadError}</p>
          </div>
          <button
            type="button"
            onClick={loadEvents}
            className="px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold hover:bg-peach/40 transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      ) : !activeEvent ? (
        <div className="rounded-[1.5rem] border border-border bg-card p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-primary-pale flex items-center justify-center mx-auto">
            <CalendarDays className="w-6 h-6 text-accent" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              Belum ada jadwal acara
            </h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
              Tambahkan wawancara, presentasi kuliah, atau acara penting
              berikutnya, dan kami akan menyusun jadwal latihannya otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-light transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Jadwal Pertama</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {events.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {events.map((ev) => {
                const isSelected = ev.id === activeEvent.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setSelectedEventId(ev.id);
                      setConfirmDeleteEventId(null);
                      setShowAddSession(false);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card border-border text-foreground hover:border-primary-soft'
                    }`}
                  >
                    {ev.name}
                  </button>
                );
              })}
            </div>
          )}

          {(() => {
            const eventDay = Date.parse(activeEvent.event_date);
            const today = new Date();
            const localDay = Date.UTC(
              today.getFullYear(),
              today.getMonth(),
              today.getDate()
            );
            const daysLeft = Math.round((eventDay - localDay) / dayInMs);
            const countdown =
              daysLeft > 0
                ? `${daysLeft} hari lagi`
                : daysLeft === 0
                  ? 'Hari ini'
                  : 'Sudah berlalu';
            const completedCount = activeEvent.sessions.filter((s) =>
              Boolean(s.completed_at)
            ).length;
            const progress = activeEvent.sessions.length
              ? Math.round((100 * completedCount) / activeEvent.sessions.length)
              : 0;
            const nextSession =
              activeEvent.sessions.find((s) => !s.completed_at) ??
              activeEvent.sessions[0];

            return (
              <div className="grid gap-6 rounded-[1.5rem] border border-border bg-card p-6 shadow-sm md:grid-cols-2">
                <div className="flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {activeEvent.event_type}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-foreground">
                      {activeEvent.name}
                    </h3>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                      <time dateTime={activeEvent.event_date}>
                        {formatDate.format(eventDay)}
                      </time>
                      <span className="rounded-full bg-primary-pale px-2.5 py-1 text-xs font-semibold text-accent">
                        {countdown}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(activeEvent)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background border border-border text-xs font-semibold text-foreground hover:border-primary-soft hover:bg-peach/40 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-accent" />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteEventId === activeEvent.id ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingEventId === activeEvent.id}
                            onClick={() => handleDeleteEvent(activeEvent.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-destructive text-destructive-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-60"
                          >
                            {deletingEventId === activeEvent.id && (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            )}
                            <span>Yakin hapus?</span>
                          </button>
                          <button
                            type="button"
                            disabled={deletingEventId === activeEvent.id}
                            onClick={() => setConfirmDeleteEventId(null)}
                            className="px-3 py-1.5 rounded-full bg-background border border-border text-xs font-semibold text-foreground"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteEventId(activeEvent.id)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background border border-destructive/30 text-destructive text-xs font-semibold hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm font-semibold">
                      <span>Progress persiapan</span>
                      <span>{progress}%</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label="Progress persiapan"
                      aria-valuenow={progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="mt-2 h-2.5 overflow-hidden rounded-full bg-primary-pale"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {completedCount} dari {activeEvent.sessions.length} latihan
                      selesai
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-foreground">
                      Jadwal latihan
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddSession((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddSession ? 'Tutup' : 'Tambah sesi'}</span>
                    </button>
                  </div>

                  {showAddSession && (
                    <form
                      onSubmit={handleAddSession}
                      className="mt-2 rounded-2xl bg-background border border-border p-3.5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          required
                          disabled={addingSession}
                          value={newSessionTitle}
                          onChange={(e) => setNewSessionTitle(e.target.value)}
                          placeholder="Judul sesi latihan baru..."
                          className="flex-1 rounded-xl border border-border bg-card px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                        <label className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
                          <span>H-</span>
                          <input
                            type="number"
                            min={0}
                            max={90}
                            disabled={addingSession}
                            value={newSessionDaysBefore}
                            onChange={(e) =>
                              setNewSessionDaysBefore(e.target.value)
                            }
                            className="w-16 rounded-xl border border-border bg-card px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          />
                          <span>hari</span>
                        </label>
                      </div>
                      <button
                        type="submit"
                        disabled={addingSession}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-light disabled:opacity-60"
                      >
                        {addingSession && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>Tambah Sesi</span>
                      </button>
                    </form>
                  )}

                  {activeEvent.sessions.length === 0 ? (
                    <p className="mt-3 text-xs text-muted-foreground py-4">
                      Belum ada sesi latihan. Klik{' '}
                      <strong>+ Tambah sesi</strong> untuk membuat sesi baru.
                    </p>
                  ) : (
                    <ol className="mt-1 divide-y divide-border">
                      {activeEvent.sessions.map((session) => {
                        const isCompleted = Boolean(session.completed_at);
                        const isToggling = togglingSessionId === session.id;
                        const isDeleting = deletingSessionId === session.id;
                        return (
                          <li
                            key={session.id}
                            className="flex items-center justify-between gap-2.5 py-3"
                          >
                            <button
                              type="button"
                              disabled={isToggling}
                              aria-label={
                                isCompleted
                                  ? `Tandai ${session.title} belum selesai`
                                  : `Tandai ${session.title} selesai`
                              }
                              onClick={() =>
                                handleToggleSession(activeEvent.id, session)
                              }
                              className="shrink-0 text-accent hover:opacity-80 transition-opacity disabled:opacity-50"
                            >
                              {isToggling ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                              ) : isCompleted ? (
                                <CheckCircle2 className="w-5 h-5 text-accent" />
                              ) : (
                                <Circle className="w-5 h-5 text-muted-foreground" />
                              )}
                            </button>

                            <Link
                              to={buildSessionPracticeUrl(activeEvent, session)}
                              className="group min-w-0 flex-1"
                            >
                              <p className="text-xs text-muted-foreground">
                                {formatDate.format(
                                  eventDay - session.days_before * dayInMs
                                )}
                              </p>
                              <p
                                className={`text-sm font-medium transition-colors ${
                                  isCompleted
                                    ? 'line-through text-muted-foreground group-hover:text-accent'
                                    : 'text-foreground group-hover:text-accent'
                                }`}
                              >
                                {session.title}
                              </p>
                            </Link>

                            <span
                              className={`hidden sm:inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium shrink-0 ${
                                isCompleted
                                  ? 'bg-primary-pale text-accent'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {isCompleted ? 'Selesai' : 'Belum'}
                            </span>

                            <button
                              type="button"
                              disabled={isDeleting}
                              aria-label={`Hapus sesi ${session.title}`}
                              onClick={() =>
                                handleDeleteSession(activeEvent.id, session.id)
                              }
                              className="p-1 text-muted-foreground hover:text-destructive transition-colors shrink-0 disabled:opacity-40"
                            >
                              {isDeleting ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <X className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  {nextSession && (
                    <Link
                      to={buildSessionPracticeUrl(activeEvent, nextSession)}
                      className="mt-4 inline-flex min-h-11 w-full md:w-fit items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-light transition-colors"
                    >
                      <Mic aria-hidden="true" className="h-4 w-4" />
                      <span>Latih: {nextSession.title}</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </section>
  );
}
