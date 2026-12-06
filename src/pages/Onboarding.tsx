import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarDays,
  Check,
  Loader2,
  Mic,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { ONBOARDING_SLIDES } from '../data/mockData';
import {
  EVENT_TYPES,
  EXPERIENCE_LEVELS,
  fetchOnboardingAnswers,
  ONBOARDING_GOALS,
  saveOnboardingAndOptionalEvent,
  skipOnboarding,
  SPEAKING_CHALLENGES,
} from '../lib/onboarding';

function getTodayLocalIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function Onboarding() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Public intro state (when logged out)
  const [currentSlide, setCurrentSlide] = useState(0);

  // Personalized quiz state (when logged in)
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState(ONBOARDING_GOALS[0].id);
  const [experienceLevel, setExperienceLevel] = useState(
    EXPERIENCE_LEVELS[0].id
  );
  const [challenges, setChallenges] = useState<string[]>([]);
  const [hasUpcomingEvent, setHasUpcomingEvent] = useState(false);
  const [eventType, setEventType] = useState(
    ONBOARDING_GOALS[0].defaultEventType
  );
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const isEditMode =
    searchParams.get('edit') === '1' || Boolean(profile?.onboarding_completed);
  const todayIso = getTodayLocalIso();

  useEffect(() => {
    let active = true;
    if (!user?.id) return;

    setLoadingSaved(true);
    fetchOnboardingAnswers(user.id)
      .then((saved) => {
        if (!active) return;
        if (saved) {
          if (saved.goal) setGoal(saved.goal);
          if (saved.event_type) setEventType(saved.event_type);
          if (saved.experience_level) {
            setExperienceLevel(saved.experience_level);
          }
          if (Array.isArray(saved.challenges)) {
            setChallenges(saved.challenges);
          }
        }
        setLoadingSaved(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadingSaved(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm font-medium text-muted-foreground">
            Memuat...
          </p>
        </div>
      </div>
    );
  }

  // Public 3-slide intro when visitor is not logged in
  if (!user) {
    const slide = ONBOARDING_SLIDES[currentSlide];

    const handleNextSlide = () => {
      if (currentSlide < ONBOARDING_SLIDES.length - 1) {
        setCurrentSlide((prev) => prev + 1);
      } else {
        navigate('/auth');
      }
    };

    const renderIcon = () => {
      switch (slide.icon) {
        case 'mic':
          return <Mic className="w-16 h-16 text-primary" />;
        case 'trending-up':
          return <TrendingUp className="w-16 h-16 text-accent" />;
        case 'award':
          return <Award className="w-16 h-16 text-foreground" />;
      }
    };

    return (
      <div className="min-h-screen bg-background flex flex-col justify-between p-6">
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Beranda</span>
          </Link>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="px-4 py-2 text-sm font-medium text-accent hover:bg-primary-pale rounded-full transition-colors"
          >
            Mulai / Masuk
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center max-w-md mx-auto text-center animate-fade-in">
          <div className="w-32 h-32 bg-primary-pale rounded-3xl shadow-soft flex items-center justify-center mb-8">
            {renderIcon()}
          </div>

          <h2 className="text-2xl font-bold text-foreground mb-3">
            {slide.title}
          </h2>
          <p className="text-muted-foreground text-base leading-relaxed mb-8">
            {slide.description}
          </p>

          <div className="flex items-center justify-center gap-2 mb-8">
            {ONBOARDING_SLIDES.map((item, index) => (
              <button
                key={item.title}
                type="button"
                aria-label={`Slide ${index + 1}`}
                onClick={() => setCurrentSlide(index)}
                className={`h-2 rounded-full transition-all ${
                  index === currentSlide ? 'w-8 bg-primary' : 'w-2 bg-muted'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNextSlide}
            className="w-full max-w-xs h-12 rounded-full bg-primary text-primary-foreground font-semibold text-base hover:bg-primary-light transition-colors"
          >
            {slide.buttonText}
          </button>
        </div>

        <div className="h-8" />
      </div>
    );
  }

  // Logged-in 4-step Personalized Onboarding Quiz
  const totalSteps = 4;

  const handleSelectGoal = (goalId: string) => {
    setGoal(goalId);
    const matched = ONBOARDING_GOALS.find((g) => g.id === goalId);
    if (matched) {
      setEventType(matched.defaultEventType);
    }
  };

  const toggleChallenge = (item: string) => {
    setChallenges((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  };

  const handleSkip = async () => {
    setSaving(true);
    try {
      await skipOnboarding(user.id);
      await refreshProfile();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal melewati onboarding.'
      );
      setSaving(false);
    }
  };

  const handleFinish = async () => {
    if (hasUpcomingEvent) {
      if (!eventName.trim()) {
        toast.error('Masukkan nama acara terdekat Anda.');
        return;
      }
      if (!eventDate) {
        toast.error('Pilih tanggal acara Anda.');
        return;
      }
    }

    setSaving(true);
    try {
      await saveOnboardingAndOptionalEvent({
        userId: user.id,
        goal,
        eventType,
        experienceLevel,
        challenges,
        upcomingEvent: hasUpcomingEvent
          ? {
              name: eventName.trim(),
              eventType,
              eventDate,
            }
          : null,
      });
      await refreshProfile();
      toast.success('Profil latihan Anda siap!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menyimpan preferensi.'
      );
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="max-w-4xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {isEditMode ? (
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Dashboard</span>
          </Link>
        ) : (
          <BrandLogo variant="nav" className="h-8 sm:h-9 w-auto" />
        )}

        <button
          type="button"
          disabled={saving}
          onClick={handleSkip}
          className="px-4 py-2 text-sm font-medium text-accent hover:bg-primary-pale rounded-full transition-colors disabled:opacity-50"
        >
          Lewati
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-2xl bg-card rounded-[2rem] border border-border shadow-soft p-6 sm:p-10 space-y-6 animate-fade-in">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground mb-2">
              <span className="inline-flex items-center gap-1.5 text-accent">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Personalisasi Latihan</span>
              </span>
              <span>
                Langkah {step} dari {totalSteps}
              </span>
            </div>
            <div className="h-2 rounded-full bg-primary-pale overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${(step / totalSteps) * 100}%` }}
              />
            </div>
          </div>

          {loadingSaved ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>Memuat preferensi Anda...</span>
            </div>
          ) : (
            <>
              {step === 1 && (
                <div key="step-1" className="space-y-4 animate-fade-in">
                  <div>
                    <h1 className="text-2xl font-bold text-foreground">
                      Apa tujuan utama Anda berlatih?
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                      Kami akan menyesuaikan rekomendasi topik latihan sesuai
                      target Anda.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {ONBOARDING_GOALS.map((option) => {
                      const selected = goal === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => handleSelectGoal(option.id)}
                          aria-pressed={selected}
                          className={`w-full text-left rounded-2xl p-4 border transition-all flex items-start justify-between gap-3 ${
                            selected
                              ? 'bg-primary-pale/70 border-primary shadow-sm'
                              : 'bg-background border-border hover:border-primary-soft'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-bold text-foreground">
                              {option.label}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {option.description}
                            </p>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              selected
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-border bg-card'
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div key="step-2" className="space-y-4 animate-fade-in">
                  <div>
                    <h1 className="text-2xl font-bold text-foreground">
                      Seberapa nyaman Anda berbicara di depan umum?
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                      Pilih level pengalaman Anda saat ini.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {EXPERIENCE_LEVELS.map((option) => {
                      const selected = experienceLevel === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setExperienceLevel(option.id)}
                          aria-pressed={selected}
                          className={`w-full text-left rounded-2xl p-4 border transition-all flex items-start justify-between gap-3 ${
                            selected
                              ? 'bg-primary-pale/70 border-primary shadow-sm'
                              : 'bg-background border-border hover:border-primary-soft'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-bold text-foreground">
                              {option.label}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {option.description}
                            </p>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              selected
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-border bg-card'
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div key="step-3" className="space-y-4 animate-fade-in">
                  <div>
                    <h1 className="text-2xl font-bold text-foreground">
                      Apa tantangan terbesar Anda saat berbicara?
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                      Pilih satu atau beberapa hal yang paling ingin Anda
                      perbaiki.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {SPEAKING_CHALLENGES.map((item) => {
                      const selected = challenges.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleChallenge(item)}
                          aria-pressed={selected}
                          className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium border transition-colors inline-flex items-center gap-2 ${
                            selected
                              ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                              : 'bg-background border-border text-foreground hover:border-primary-soft'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                          <span>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div key="step-4" className="space-y-5 animate-fade-in">
                  <div>
                    <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                      <CalendarDays className="w-6 h-6 text-accent" />
                      <span>Ada acara berbicara dalam waktu dekat?</span>
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                      Opsional — kami bisa langsung membuatkan jadwal persiapan
                      di Smart Planner Anda.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setHasUpcomingEvent(true)}
                      aria-pressed={hasUpcomingEvent}
                      className={`rounded-2xl p-4 border text-left transition-all ${
                        hasUpcomingEvent
                          ? 'bg-primary-pale/70 border-primary shadow-sm'
                          : 'bg-background border-border hover:border-primary-soft'
                      }`}
                    >
                      <p className="text-sm font-bold text-foreground">
                        Ya, buatkan jadwal otomatis
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Masukkan nama &amp; tanggal acara Anda
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHasUpcomingEvent(false)}
                      aria-pressed={!hasUpcomingEvent}
                      className={`rounded-2xl p-4 border text-left transition-all ${
                        !hasUpcomingEvent
                          ? 'bg-primary-pale/70 border-primary shadow-sm'
                          : 'bg-background border-border hover:border-primary-soft'
                      }`}
                    >
                      <p className="text-sm font-bold text-foreground">
                        Belum ada acara dekat
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Latihan bebas dulu tanpa jadwal khusus
                      </p>
                    </button>
                  </div>

                  {hasUpcomingEvent && (
                    <div className="rounded-2xl bg-background border border-border p-4 sm:p-5 space-y-4">
                      <label className="block text-xs font-semibold text-foreground">
                        Jenis Acara
                        <select
                          value={eventType}
                          onChange={(e) => setEventType(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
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
                          type="text"
                          value={eventName}
                          onChange={(e) => setEventName(e.target.value)}
                          placeholder="Contoh: Wawancara Magang / Sidang Skripsi"
                          className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                      </label>

                      <label className="block text-xs font-semibold text-foreground">
                        Tanggal Acara
                        <input
                          type="date"
                          min={todayIso}
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  disabled={step === 1 || saving}
                  onClick={() => setStep((prev) => Math.max(1, prev - 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-background border border-border text-sm font-semibold text-foreground hover:bg-peach/40 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>

                {step < totalSteps ? (
                  <button
                    type="button"
                    onClick={() =>
                      setStep((prev) => Math.min(totalSteps, prev + 1))
                    }
                    className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-light transition-colors"
                  >
                    <span>Lanjutkan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleFinish}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{saving ? 'Menyimpan...' : 'Selesai & Simpan'}</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
