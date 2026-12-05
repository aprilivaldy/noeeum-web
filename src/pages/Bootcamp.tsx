import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Award, BookOpen, Clock, Play } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { BOOTCAMP_COURSES } from '../data/mockData';

export default function Bootcamp() {
  const [params] = useSearchParams();
  const [completed, setCompleted] = useState(() => Object.fromEntries(BOOTCAMP_COURSES.map(course => {
    const initial = Math.floor((course.progress ?? 0) * course.lessons.length / 100);
    try {
      const count = Number(localStorage.getItem('bootcamp.completed.' + course.id));
      if (Number.isInteger(count) && count >= initial && count <= course.lessons.length) return [course.id, count];
    } catch {
      // Start with the course's initial progress if storage is unavailable.
    }
    return [course.id, initial];
  })) as Record<string, number>);
  const selected = BOOTCAMP_COURSES.find(course => course.id === params.get('kursus'));
  const finished = BOOTCAMP_COURSES.filter(course => completed[course.id] === course.lessons.length);

  if (selected) {
    const count = completed[selected.id];
    const lesson = selected.lessons[count];
    function finishLesson() {
      if (!selected || !lesson) return;
      try {
        localStorage.setItem('bootcamp.completed.' + selected.id, String(count + 1));
        setCompleted(previous => ({ ...previous, [selected.id]: count + 1 }));
      } catch {
        toast.error('Progres modul gagal disimpan di perangkat ini.');
      }
    }
    return (
      <div className="min-h-screen bg-background pb-24">
        <header className={`${selected.gradientClass} px-6 pt-12 pb-8 rounded-b-3xl`}>
          <Link
            to="/bootcamp"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold text-accent shadow-sm transition-colors hover:bg-peach focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Kembali ke Bootcamp
          </Link>
          <h1 className="mt-4 text-2xl font-bold">{selected.title}</h1>
        </header>
        <main className="m-6 space-y-4 rounded-3xl border bg-card p-6" aria-live="polite">
          <h2 className="font-bold">{lesson ? `Modul ${count + 1} dari ${selected.lessons.length}` : 'Kursus selesai'}</h2>
          {lesson ? <>
            <p>{lesson}</p>
            <button onClick={finishLesson} className="rounded-full bg-primary px-5 py-3 font-semibold">Tandai modul selesai</button>
          </> : <p>Anda telah menyelesaikan semua modul {selected.title}.</p>}
        </main>
        <BottomNav />
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="bg-gradient-primary pt-12 pb-8 px-6 rounded-b-3xl">
        <h1 className="text-2xl font-bold text-primary-foreground">Bootcamp</h1>
        <p className="text-primary-foreground/85 text-sm mt-1">
          Tingkatkan skill dengan kursus terstruktur
        </p>
      </header>

      <main className="px-6 mt-6 space-y-6">
        <details className="bg-peach rounded-[1.5rem] p-5 border border-primary-soft/50">
          <summary className="flex cursor-pointer items-center gap-4">
          <Award className="w-8 h-8 text-accent shrink-0" />
          <div>
            <h2 className="font-bold text-foreground text-base">
              Dapatkan Sertifikat!
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Selesaikan 3 kursus untuk mendapatkan badge Gold Speaker
            </p>
          </div>
          </summary>
          <p className="mt-4 text-sm">{finished.length === BOOTCAMP_COURSES.length ? 'Selamat! Anda mendapatkan badge Gold Speaker.' : `${finished.length} dari ${BOOTCAMP_COURSES.length} kursus selesai.`}</p>
        </details>

        <section className="space-y-4">
          <h2 className="text-base font-bold text-foreground">
            Kursus Tersedia
          </h2>

          <div className="space-y-4">
            {BOOTCAMP_COURSES.map((course) => {
              const progress = Math.max(course.progress ?? 0, Math.round(100 * completed[course.id] / course.lessons.length));
              const action = progress === 100 ? 'Lihat hasil' : progress > 0 ? 'Lanjutkan' : course.buttonLabel;
              return (
              <Link
                key={course.id}
                to={`/bootcamp?kursus=${course.id}`}
                aria-label={`${action} · ${course.title}`}
                className="block bg-card rounded-[1.5rem] p-6 border border-border shadow-sm hover:border-accent"
              >
                <div
                  className={`h-20 ${course.gradientClass} rounded-2xl flex items-center justify-center text-4xl mb-4`}
                >
                  <span>{course.emoji}</span>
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

                {progress > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                      <span>Progress</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-2 bg-primary-pale rounded-full overflow-hidden">
                      <div
                        className={`h-full ${course.gradientClass} rounded-full`}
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
              </Link>
              );
            })}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
