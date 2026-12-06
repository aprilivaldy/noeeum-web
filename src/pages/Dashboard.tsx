import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mic,
  Presentation,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SmartPlanner } from '../components/SmartPlanner';
import { useAuth } from '../contexts/AuthContext';
import { DAILY_TIPS } from '../data/mockData';
import {
  EXPERIENCE_LEVELS,
  fetchOnboardingAnswers,
  ONBOARDING_GOALS,
  type OnboardingAnswersRecord,
} from '../lib/onboarding';
import {
  computeWeeklySummary,
  fetchCompletedAttempts,
  type PracticeAttemptRecord,
} from '../lib/practiceHistory';

const TOPIC_SHORTCUTS = [
  {
    label: 'Presentasi Kuliah',
    icon: Presentation,
    to: '/topics?kategori=presentasi-kuliah',
  },
  {
    label: 'Interview',
    icon: Briefcase,
    to: '/topics?kategori=interview',
  },
  {
    label: 'Pidato Inspiratif',
    icon: Sparkles,
    to: '/topics?kategori=pidato-inspiratif',
  },
  {
    label: 'Random Topic Mode',
    icon: Mic,
    to: '/practice?mode=acak',
  },
];

export default function Dashboard() {
  const [tipIndex, setTipIndex] = useState(0);
  const [attempts, setAttempts] = useState<PracticeAttemptRecord[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(true);
  const [onboardingAnswers, setOnboardingAnswers] =
    useState<OnboardingAnswersRecord | null>(null);
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setLoadingAttempts(false);
      return;
    }

    setLoadingAttempts(true);
    Promise.all([
      fetchCompletedAttempts(30).catch(() => [] as PracticeAttemptRecord[]),
      fetchOnboardingAnswers(user.id).catch(() => null),
    ]).then(([attemptsData, answersData]) => {
      if (!active) return;
      setAttempts(attemptsData);
      setOnboardingAnswers(answersData);
      setLoadingAttempts(false);
    });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const goalConfig = useMemo(
    () => ONBOARDING_GOALS.find((g) => g.id === onboardingAnswers?.goal) ?? null,
    [onboardingAnswers?.goal]
  );
  const experienceConfig = useMemo(
    () =>
      EXPERIENCE_LEVELS.find(
        (lvl) => lvl.id === onboardingAnswers?.experience_level
      ) ?? null,
    [onboardingAnswers?.experience_level]
  );

  const summary = useMemo(() => computeWeeklySummary(attempts), [attempts]);
  const latestAttempt = attempts[0] ?? null;

  const fullName =
    profile?.full_name?.trim() ||
    (typeof user?.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim()
      : '');
  const firstName = fullName.split(/\s+/).filter(Boolean)[0];

  const handlePrevTip = () => {
    setTipIndex((prev) => (prev === 0 ? DAILY_TIPS.length - 1 : prev - 1));
  };

  const handleNextTip = () => {
    setTipIndex((prev) => (prev === DAILY_TIPS.length - 1 ? 0 : prev + 1));
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <section className="rounded-[2rem] bg-primary p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm animate-fade-in">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
              {firstName ? `Halo, ${firstName}! 👋` : 'Halo! 👋'}
            </h1>
            <p className="text-primary-foreground/85 text-sm sm:text-base mt-1">
              Siap untuk meningkatkan kepercayaan diri berbicara hari ini?
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/practice?mode=acak"
              className="btn-press inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-card text-foreground font-semibold text-sm shadow-sm hover:bg-peach"
            >
              <Mic className="w-4 h-4 text-accent" />
              <span>Latihan Cepat</span>
            </Link>
            <Link
              to="/progress"
              className="btn-press inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full bg-primary-foreground/10 text-primary-foreground font-semibold text-sm hover:bg-primary-foreground/20"
            >
              <span>Lihat Progress</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {goalConfig && (
          <section className="rounded-[1.5rem] bg-peach border border-primary-soft/60 p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 animate-fade-in stagger-1 hover-lift">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold text-accent">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Fokus Latihan Anda</span>
                </span>
                {experienceConfig && (
                  <span className="rounded-full bg-primary-pale px-2.5 py-0.5 text-xs font-semibold text-foreground">
                    Level {experienceConfig.label}
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                {goalConfig.label}
              </h2>
              {onboardingAnswers && onboardingAnswers.challenges.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {onboardingAnswers.challenges.map((challenge) => (
                    <span
                      key={challenge}
                      className="rounded-full bg-card/90 border border-primary-soft/50 px-2.5 py-0.5 text-[11px] font-medium text-foreground/85"
                    >
                      {challenge}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to={`/topics?kategori=${goalConfig.recommendedTopicCategory}`}
                className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-light transition-colors"
              >
                <span>Latih Rekomendasi</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/onboarding?edit=1"
                className="px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold text-foreground hover:border-primary-soft transition-colors"
              >
                Ubah
              </Link>
            </div>
          </section>
        )}

        <SmartPlanner />

        <section>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
              <Mic className="w-5 h-5 text-accent" />
              <span>Pilih Topik Latihan</span>
            </h2>
            <Link
              to="/topics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              <span>Semua topik</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {TOPIC_SHORTCUTS.map(({ label, icon: Icon, to }, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => navigate(to)}
                className={`group hover-lift btn-press bg-card rounded-[1.5rem] p-5 border border-border shadow-sm hover:border-primary-soft text-left flex flex-col items-start gap-3 animate-fade-in-up stagger-${idx + 1}`}
              >
                <div className="w-11 h-11 rounded-2xl bg-primary-pale flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                  <Icon className="w-5 h-5 text-accent" />
                </div>
                <span className="text-sm font-semibold text-foreground leading-snug group-hover:text-accent transition-colors">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <section className="lg:col-span-7">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-lg font-bold text-foreground">
                Skor &amp; Progress Mingguan
              </h2>
              <Link
                to="/progress"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                <span>Detail grafik</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
              {loadingAttempts ? (
                <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>Memuat data latihan...</span>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <p className="text-4xl font-bold text-accent leading-none">
                        {summary.averageScore !== null
                          ? summary.averageScore
                          : '—'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        Rata-rata Skor
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-bold text-foreground">
                        {summary.practicedDaysThisWeek}/{summary.weeklyTargetDays}{' '}
                        hari
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Target minggu ini
                      </p>
                    </div>
                  </div>

                  {summary.skills ? (
                    <>
                      <div className="space-y-4">
                        {summary.skills.map((skill) => (
                          <div key={skill.label}>
                            <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                              <span className="text-foreground">
                                {skill.label}
                              </span>
                              <span className="text-muted-foreground">
                                {skill.value}%
                              </span>
                            </div>
                            <div className="h-2 bg-primary-pale rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full bar-origin-left animate-bar-grow"
                                style={{ width: `${skill.value}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {latestAttempt && (
                        <div className="mt-5 pt-4 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-muted-foreground truncate">
                            Terakhir:{' '}
                            <strong className="text-foreground">
                              {latestAttempt.topic_title}
                            </strong>{' '}
                            (Skor {latestAttempt.total_score ?? '—'})
                          </span>
                          <Link
                            to="/progress"
                            className="font-semibold text-accent hover:underline shrink-0"
                          >
                            Buka riwayat →
                          </Link>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="rounded-2xl bg-background border border-border p-5 text-center space-y-3">
                      <p className="text-sm text-muted-foreground">
                        Belum ada hasil latihan tersimpan. Mulai sesi pertama
                        untuk melihat skor asli Anda di sini!
                      </p>
                      <Link
                        to="/practice"
                        className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-light transition-colors"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Mulai Latihan Pertama</span>
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          <section className="lg:col-span-5">
            <h2 className="text-lg font-bold text-foreground mb-4">
              Tips Hari Ini
            </h2>
            <div className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  aria-label="Tip sebelumnya"
                  onClick={handlePrevTip}
                  className="w-9 h-9 rounded-full bg-primary-pale flex items-center justify-center text-accent hover:bg-primary-soft/60 transition-colors shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div key={tipIndex} className="flex-1 text-center px-2 animate-fade-in">
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    💡 Tips #{tipIndex + 1}
                  </p>
                  <p className="text-base font-medium text-foreground min-h-[3.5rem] flex items-center justify-center">
                    {DAILY_TIPS[tipIndex]}
                  </p>
                  <div className="flex items-center justify-center gap-1.5 mt-4">
                    {DAILY_TIPS.map((tip, index) => (
                      <button
                        key={tip}
                        type="button"
                        aria-label={`Tip ${index + 1}`}
                        onClick={() => setTipIndex(index)}
                        className={`h-1.5 rounded-full transition-all ${
                          index === tipIndex
                            ? 'w-5 bg-primary'
                            : 'w-1.5 bg-muted'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Tip berikutnya"
                  onClick={handleNextTip}
                  className="w-9 h-9 rounded-full bg-primary-pale flex items-center justify-center text-accent hover:bg-primary-soft/60 transition-colors shrink-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
