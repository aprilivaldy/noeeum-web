import { Award, BookOpen, Clock, Play } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { BOOTCAMP_COURSES } from '../data/mockData';

export default function Bootcamp() {
  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="bg-gradient-primary pt-12 pb-8 px-6 rounded-b-3xl">
        <h1 className="text-2xl font-bold text-primary-foreground">Bootcamp</h1>
        <p className="text-primary-foreground/85 text-sm mt-1">
          Tingkatkan skill dengan kursus terstruktur
        </p>
      </header>

      <main className="px-6 mt-6 space-y-6">
        <section className="bg-peach rounded-[1.5rem] p-5 border border-primary-soft/50 flex items-center gap-4">
          <Award className="w-8 h-8 text-accent shrink-0" />
          <div>
            <h2 className="font-bold text-foreground text-base">
              Dapatkan Sertifikat!
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Selesaikan 3 kursus untuk mendapatkan badge Gold Speaker
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-bold text-foreground">
            Kursus Tersedia
          </h2>

          <div className="space-y-4">
            {BOOTCAMP_COURSES.map((course) => (
              <div
                key={course.id}
                className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm"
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
                    <span>{course.modules}</span>
                  </span>
                </div>

                {course.progress !== undefined && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                      <span>Progress</span>
                      <span>{course.progress}%</span>
                    </div>
                    <div className="h-2 bg-primary-pale rounded-full overflow-hidden">
                      <div
                        className={`h-full ${course.gradientClass} rounded-full`}
                        style={{ width: `${course.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  className={`w-full h-11 rounded-full ${course.gradientClass} text-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity`}
                >
                  <Play className="w-4 h-4" />
                  <span>{course.buttonLabel}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
