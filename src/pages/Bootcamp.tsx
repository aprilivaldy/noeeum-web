import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Play,
  RotateCcw,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { BOOTCAMP_COURSES } from '../data/mockData';
import { fetchBootcampProgress, saveBootcampProgress } from '../lib/bootcampDb';

export default function Bootcamp() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [completed, setCompleted] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadProgress = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const progressMap = await fetchBootcampProgress(user.id);
      setCompleted(progressMap);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat progres bootcamp.'
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const getCompletedCount = (courseId: string, totalLessons: number) =>
    Math.min(totalLessons, Math.max(0, completed[courseId] ?? 0));

  const selected = BOOTCAMP_COURSES.find(
    (course) => course.id === params.get('kursus')
  );
  const finished = BOOTCAMP_COURSES.filter(
    (course) =>
      getCompletedCount(course.id, course.lessons.length) ===
      course.lessons.length
  );

  if (selected) {
    const count = getCompletedCount(selected.id, selected.lessons.length);
    const lesson = selected.lessons[count];
    const progressPct = Math.round((100 * count) / selected.lessons.length);

    async function updateCourseProgress(nextCount: number, successMsg: string) {
      if (!user?.id || !selected) return;
      setSaving(true);
      try {
        await saveBootcampProgress(user.id, selected.id, nextCount);
        setCompleted((previous) => ({
          ...previous,
          [selected.id]: nextCount,
        }));
        toast.success(successMsg);
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : 'Progres modul gagal disimpan ke database.'
        );
      } finally {
        setSaving(false);
      }
    }

    return (
      <AppShell>
        <div className="max-w-3xl mx-auto space-y-6">
          <header
            className={`${selected.gradientClass} px-6 sm:px-8 py-8 rounded-[2rem] shadow-sm space-y-5`}
          >
            <Link
              to="/bootcamp"
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold text-accent shadow-sm transition-colors hover:bg-peach focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Kembali ke Bootcamp
            </Link>

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                {selected.emoji} {selected.title}
              </h1>
              <p className="text-sm text-foreground/80 mt-1">
                {selected.level} · {selected.duration} · {count} dari{' '}
                {selected.lessons.length} modul ({progressPct}% selesai)
              </p>
            </div>

            <div className="h-2.5 bg-card/60 rounded-full overflow-hidden">
              <div
                className="h-full bg-accent rounded-full bar-origin-left animate-bar-grow transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </header>

          {loading ? (
            <div className="rounded-[1.5rem] border border-border bg-card p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>Memuat progres modul...</span>
            </div>
          ) : (
            <>
              <main
                className="space-y-5 rounded-[1.5rem] border border-border bg-card p-6 sm:p-8 shadow-sm"
                aria-live="polite"
              >
                <h2 className="text-lg font-bold text-foreground">
                  {lesson
                    ? `Modul ${count + 1} dari ${selected.lessons.length}`
                    : 'Kursus selesai 🎉'}
                </h2>
                {lesson ? (
                  <>
                    <p className="text-base text-foreground/90 leading-relaxed">
                      {lesson}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          updateCourseProgress(
                            count + 1,
                            count + 1 === selected.lessons.length
                              ? `Selamat! Anda menyelesaikan ${selected.title}!`
                              : `Modul ${count + 1} ditandai selesai!`
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-6 py-3 text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
                      >
                        {saving && (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        <span>
                          {saving ? 'Menyimpan...' : 'Tandai modul selesai'}
                        </span>
                      </button>
                      <Link
                        to={`/practice?${new URLSearchParams({
                          judul: `${selected.title} — Modul ${count + 1}`,
                          kategoriLabel: 'Bootcamp',
                          prompt: lesson,
                        }).toString()}`}
                        className="rounded-full bg-primary-pale text-accent px-6 py-3 text-sm font-semibold hover:bg-primary-soft/50 transition-colors"
                      >
                        Latih modul ini sekarang
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-foreground/85 leading-relaxed">
                      Selamat! Anda telah menyelesaikan seluruh{' '}
                      {selected.lessons.length} modul dalam kursus{' '}
                      <strong>{selected.title}</strong>.
                    </p>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        updateCourseProgress(0, 'Progres kursus direset.')
                      }
                      className="inline-flex items-center gap-2 rounded-full bg-background border border-border px-5 py-2.5 text-xs font-semibold text-foreground hover:bg-peach/40 transition-colors disabled:opacity-60"
                    >
                      {saving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5 text-accent" />
                      )}
                      <span>Ulangi Kursus</span>
                    </button>
                  </div>
                )}
              </main>

              <section className="rounded-[1.5rem] border border-border bg-card p-6 shadow-sm space-y-4">
                <h2 className="text-base font-bold text-foreground">
                  Daftar Modul ({count}/{selected.lessons.length})
                </h2>
                <ol className="divide-y divide-border">
                  {selected.lessons.map((item, idx) => {
                    const isDone = idx < count;
                    const isCurrent = idx === count;
                    return (
                      <li
                        key={`${selected.id}-lesson-${idx}`}
                        className="py-3 flex items-start gap-3"
                      >
                        <span className="mt-0.5 shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-accent" />
                          ) : isCurrent ? (
                            <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold flex items-center justify-center">
                              {idx + 1}
                            </span>
                          ) : (
                            <Circle className="w-5 h-5 text-muted-foreground/60" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                              Modul {idx + 1}
                            </span>
                            {isCurrent && (
                              <span className="rounded-full bg-primary-pale px-2 py-0.5 text-[11px] font-semibold text-accent">
                                Sedang dipelajari
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-sm mt-0.5 leading-relaxed ${
                              isDone
                                ? 'text-muted-foreground line-through'
                                : 'text-foreground'
                            }`}
                          >
                            {item}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </>
          )}
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-8">
        <section className="rounded-[2rem] bg-gradient-primary p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
            Bootcamp
          </h1>
          <p className="text-primary-foreground/85 text-sm sm:text-base mt-1">
            Tingkatkan kemampuan berbicara Anda dengan kursus terstruktur
          </p>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-[1.5rem] bg-destructive/10 border border-destructive/30 p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3 text-sm text-foreground">
              <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
            <button
              type="button"
              onClick={loadProgress}
              className="px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold hover:bg-peach/40 transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        )}

        <details className="bg-peach rounded-[1.5rem] p-5 sm:p-6 border border-primary-soft/50">
          <summary className="flex cursor-pointer items-center gap-4">
            <Award className="w-8 h-8 text-accent shrink-0" />
            <div>
              <h2 className="font-bold text-foreground text-base">
                Dapatkan Sertifikat!
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Selesaikan 3 kursus untuk mendapatkan badge Gold Speaker
              </p>
            </div>
          </summary>
          <p className="mt-4 text-sm text-foreground">
            {finished.length === BOOTCAMP_COURSES.length
              ? 'Selamat! Anda mendapatkan badge Gold Speaker.'
              : `${finished.length} dari ${BOOTCAMP_COURSES.length} kursus selesai.`}
          </p>
        </details>

        <section className="space-y-4">
          <h2 className="text-lg font-bold text-foreground">Kursus Tersedia</h2>

          {loading ? (
            <div className="bg-card rounded-[1.5rem] p-10 border border-border flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>Memuat progres kursus...</span>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {BOOTCAMP_COURSES.map((course, idx) => {
                const count = getCompletedCount(
                  course.id,
                  course.lessons.length
                );
                const progress = Math.round(
                  (100 * count) / course.lessons.length
                );
                const action =
                  progress === 100
                    ? 'Lihat hasil'
                    : progress > 0
                      ? 'Lanjutkan'
                      : 'Mulai Kursus';
                return (
                  <Link
                    key={course.id}
                    to={`/bootcamp?kursus=${course.id}`}
                    aria-label={`${action} · ${course.title}`}
                    className={`group hover-lift btn-press flex flex-col justify-between bg-card rounded-[1.5rem] p-6 border border-border shadow-sm hover:border-accent animate-fade-in-up stagger-${idx + 1}`}
                  >
                    <div>
                      <div
                        className={`h-24 ${course.gradientClass} rounded-2xl flex items-center justify-center text-4xl mb-4 overflow-hidden`}
                      >
                        <span className="transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6">
                          {course.emoji}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h3 className="font-bold text-foreground text-base">
                          {course.title}
                        </h3>
                        <span className="px-3 py-0.5 rounded-full bg-secondary text-secondary-foreground text-xs font-medium shrink-0">
                          {course.level}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{course.duration}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{course.lessons.length} modul</span>
                        </span>
                      </div>
                    </div>

                    <div>
                      {progress > 0 && (
                        <div className="mb-4">
                          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                            <span>
                              {count}/{course.lessons.length} modul
                            </span>
                            <span>{progress}%</span>
                          </div>
                          <div className="h-2 bg-primary-pale rounded-full overflow-hidden">
                            <div
                              className={`h-full ${course.gradientClass} rounded-full bar-origin-left animate-bar-grow`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <span
                        className={`w-full h-11 rounded-full ${course.gradientClass} text-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity`}
                      >
                        <Play className="w-4 h-4" />
                        <span>{action}</span>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
