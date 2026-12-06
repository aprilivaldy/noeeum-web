import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Edit3,
  Flame,
  History,
  Loader2,
  Mic,
  Target,
  Trash2,
  TrendingUp,
  VolumeX,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../components/AppShell';
import {
  SyncedTranscript,
  type TranscriptSegment,
} from '../components/SyncedTranscript';
import { useAuth } from '../contexts/AuthContext';
import {
  computeAchievements,
  computeWeeklyChartData,
  computeWeeklySummary,
  deletePracticeAttempt,
  deleteRecordingAudioOnly,
  fetchCompletedAttempts,
  getLevelProgress,
  getRecordingSignedUrl,
  updatePracticeAttempt,
  type FillerFinding,
  type PracticeAttemptRecord,
} from '../lib/practiceHistory';

const Y_TICKS = [100, 75, 50, 25, 0];

const CHART_WIDTH = 560;
const CHART_HEIGHT = 210;
const PAD_LEFT = 38;
const PAD_RIGHT = 20;
const PAD_TOP = 20;
const PAD_BOTTOM = 30;
const PLOT_WIDTH = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

const formatDateTime = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatDuration(totalSeconds: number | null): string {
  if (typeof totalSeconds !== 'number' || totalSeconds < 0) return '0:00';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function parseSegments(raw: unknown): TranscriptSegment[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (seg): seg is TranscriptSegment =>
      Boolean(seg) &&
      typeof seg.start_sec === 'number' &&
      typeof seg.end_sec === 'number' &&
      typeof seg.text === 'string' &&
      seg.text.trim().length > 0
  );
}

function parseFillerFindings(raw: unknown): FillerFinding[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.filter(
    (item): item is FillerFinding =>
      Boolean(item) &&
      typeof item.text === 'string' &&
      typeof item.normalized === 'string' &&
      typeof item.category === 'string' &&
      typeof item.priority === 'string' &&
      typeof item.start_sec === 'number'
  );
}

export default function Progress() {
  const { user, profile } = useAuth();
  const [attempts, setAttempts] = useState<PracticeAttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string | null>>(
    {}
  );
  const [loadingAudioIds, setLoadingAudioIds] = useState<Record<string, boolean>>(
    {}
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmAudioDeleteId, setConfirmAudioDeleteId] = useState<
    string | null
  >(null);
  const [deletingAudioId, setDeletingAudioId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTranscript, setEditTranscript] = useState('');
  const [savingEditId, setSavingEditId] = useState<string | null>(null);
  const editFormRef = useRef<HTMLFormElement | null>(null);
  const editTitleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!editingId) return;
    const frameId = window.requestAnimationFrame(() => {
      editFormRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      editTitleInputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [editingId]);

  const loadAttempts = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCompletedAttempts(50);
      setAttempts(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat data progress.'
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadAttempts();
  }, [loadAttempts]);

  const handleToggleAttempt = async (attempt: PracticeAttemptRecord) => {
    if (expandedId === attempt.id) {
      setExpandedId(null);
      setConfirmDeleteId(null);
      setConfirmAudioDeleteId(null);
      setEditingId(null);
      return;
    }

    setExpandedId(attempt.id);
    setConfirmDeleteId(null);
    setConfirmAudioDeleteId(null);
    setEditingId(null);

    if (
      attempt.audio_path &&
      !(attempt.id in signedUrls) &&
      !loadingAudioIds[attempt.id]
    ) {
      setLoadingAudioIds((prev) => ({ ...prev, [attempt.id]: true }));
      const url = await getRecordingSignedUrl(attempt.audio_path);
      setSignedUrls((prev) => ({ ...prev, [attempt.id]: url }));
      setLoadingAudioIds((prev) => ({ ...prev, [attempt.id]: false }));
    }
  };

  const startEditing = (attempt: PracticeAttemptRecord) => {
    if (editingId === attempt.id) {
      setEditingId(null);
      return;
    }
    setEditingId(attempt.id);
    setEditTitle(attempt.topic_title);
    setEditTranscript(attempt.transcript ?? '');
    setConfirmDeleteId(null);
    setConfirmAudioDeleteId(null);
  };

  const handleSaveEdit = async (
    event: FormEvent<HTMLFormElement>,
    attemptId: string
  ) => {
    event.preventDefault();
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      toast.error('Judul rekaman tidak boleh kosong.');
      return;
    }

    setSavingEditId(attemptId);
    try {
      const updated = await updatePracticeAttempt(attemptId, {
        topic_title: trimmedTitle,
        transcript: editTranscript,
      });
      setAttempts((prev) =>
        prev.map((item) => (item.id === attemptId ? updated : item))
      );
      setEditingId(null);
      toast.success('Perubahan disimpan.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan.'
      );
    } finally {
      setSavingEditId(null);
    }
  };

  const handleDeleteAudioOnly = async (attempt: PracticeAttemptRecord) => {
    setDeletingAudioId(attempt.id);
    try {
      await deleteRecordingAudioOnly(attempt);
      setAttempts((prev) =>
        prev.map((item) =>
          item.id === attempt.id ? { ...item, audio_path: null } : item
        )
      );
      setSignedUrls((prev) => ({ ...prev, [attempt.id]: null }));
      setConfirmAudioDeleteId(null);
      toast.success('File audio dihapus. Skor & transkrip tetap tersimpan.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menghapus file audio.'
      );
    } finally {
      setDeletingAudioId(null);
    }
  };

  const handleDeleteAttempt = async (attempt: PracticeAttemptRecord) => {
    setDeletingId(attempt.id);
    try {
      await deletePracticeAttempt(attempt);
      setAttempts((prev) => prev.filter((item) => item.id !== attempt.id));
      if (expandedId === attempt.id) {
        setExpandedId(null);
      }
      setConfirmDeleteId(null);
      toast.success('Rekaman berhasil dihapus.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menghapus rekaman.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const levelInfo = getLevelProgress(
    profile?.level ?? 1,
    profile?.points ?? 0
  );

  const summary = useMemo(() => computeWeeklySummary(attempts), [attempts]);
  const weeklyChart = useMemo(
    () => computeWeeklyChartData(attempts),
    [attempts]
  );
  const achievements = useMemo(
    () => computeAchievements(attempts, summary.streakDays),
    [attempts, summary.streakDays]
  );

  const chartPoints = weeklyChart.map((item, idx) => {
    const x =
      PAD_LEFT +
      (weeklyChart.length > 1
        ? (idx / (weeklyChart.length - 1)) * PLOT_WIDTH
        : 0);
    const y =
      item.score !== null
        ? PAD_TOP + ((100 - item.score) / 100) * PLOT_HEIGHT
        : null;
    return { ...item, x, y };
  });

  const recordedPoints = chartPoints.filter(
    (point): point is typeof point & { score: number; y: number } =>
      point.score !== null && point.y !== null
  );

  const linePoints = recordedPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints =
    recordedPoints.length > 1
      ? `${recordedPoints[0].x},${PAD_TOP + PLOT_HEIGHT} ${linePoints} ${recordedPoints[recordedPoints.length - 1].x},${PAD_TOP + PLOT_HEIGHT}`
      : '';

  return (
    <AppShell>
      <div className="space-y-8">
        <section className="rounded-[2rem] bg-primary p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
              Progress Tracker
            </h1>
            <p className="text-primary-foreground/85 text-sm sm:text-base mt-1">
              Pantau perkembangan skor berbicara, pencapaian, dan riwayat
              rekaman Anda
            </p>
          </div>
          <Link
            to="/practice"
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-card text-foreground font-semibold text-sm shadow-sm hover:bg-peach transition-colors shrink-0"
          >
            <Mic className="w-4 h-4 text-accent" />
            <span>Latihan Baru</span>
          </Link>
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
              onClick={loadAttempts}
              className="px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold hover:bg-peach/40 transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          <section className="lg:col-span-5 bg-secondary rounded-[1.5rem] p-6 sm:p-7 shadow-sm flex flex-col justify-between hover-lift animate-fade-in">
            <div>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-xs font-medium text-secondary-foreground/80">
                    Level {levelInfo.level}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold text-secondary-foreground mt-0.5">
                    {levelInfo.title}
                  </h2>
                </div>
                <Target className="w-10 h-10 text-secondary-foreground" />
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <p className="text-4xl font-bold text-secondary-foreground">
                  {levelInfo.points.toLocaleString('id-ID')}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-card/80 px-3 py-1 text-xs font-semibold text-accent">
                  <Flame className="w-3.5 h-3.5" />
                  {summary.streakDays} hari beruntun
                </span>
              </div>
              <p className="text-xs text-secondary-foreground/80 mt-1">
                Total poin terakumulasi
              </p>
            </div>

            <div className="mt-6">
              <div className="h-3 bg-foreground/20 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full bg-accent rounded-full bar-origin-left animate-bar-grow"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
              <p className="text-xs font-medium text-secondary-foreground/85">
                {levelInfo.pointsRemaining} poin lagi ke Level{' '}
                {levelInfo.level + 1}
              </p>
            </div>
          </section>

          <section className="lg:col-span-7 bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
                <TrendingUp className="w-5 h-5 text-accent" />
                <span>Grafik Mingguan</span>
              </h2>
              <span className="text-xs text-muted-foreground">
                {recordedPoints.length} dari 7 hari minggu ini
              </span>
            </div>

            <div className="relative">
              <svg
                viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                role="img"
                aria-label="Grafik perkembangan skor latihan mingguan"
                className="w-full h-auto overflow-visible"
              >
                <defs>
                  <linearGradient
                    id="lineGradient"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(var(--accent))" />
                  </linearGradient>
                  <linearGradient
                    id="areaGradient"
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    <stop
                      offset="0%"
                      stopColor="hsl(var(--primary))"
                      stopOpacity="0.24"
                    />
                    <stop
                      offset="100%"
                      stopColor="hsl(var(--primary))"
                      stopOpacity="0"
                    />
                  </linearGradient>
                </defs>

                {Y_TICKS.map((tick) => {
                  const y = PAD_TOP + ((100 - tick) / 100) * PLOT_HEIGHT;
                  return (
                    <g key={tick}>
                      <line
                        x1={PAD_LEFT}
                        y1={y}
                        x2={CHART_WIDTH - PAD_RIGHT}
                        y2={y}
                        stroke="hsl(var(--border))"
                        strokeWidth="1"
                      />
                      <text
                        x={PAD_LEFT - 10}
                        y={y + 4}
                        textAnchor="end"
                        fill="hsl(var(--muted-foreground))"
                        fontSize="11"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {areaPoints && (
                  <polygon points={areaPoints} fill="url(#areaGradient)" />
                )}

                {recordedPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="url(#lineGradient)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={linePoints}
                  />
                )}

                {chartPoints.map((point) => (
                  <g key={point.day}>
                    {point.y !== null && point.score !== null ? (
                      <>
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="5.5"
                          fill="hsl(var(--card))"
                          stroke="hsl(var(--accent))"
                          strokeWidth="3"
                        />
                        <text
                          x={point.x}
                          y={point.y - 11}
                          textAnchor="middle"
                          fill="hsl(var(--foreground))"
                          fontSize="11"
                          fontWeight="600"
                        >
                          {point.score}
                        </text>
                      </>
                    ) : (
                      <circle
                        cx={point.x}
                        cy={PAD_TOP + PLOT_HEIGHT}
                        r="3"
                        fill="hsl(var(--muted))"
                      />
                    )}
                    <text
                      x={point.x}
                      y={CHART_HEIGHT - 6}
                      textAnchor="middle"
                      fill="hsl(var(--muted-foreground))"
                      fontSize="11"
                    >
                      {point.day}
                    </text>
                  </g>
                ))}
              </svg>

              {!loading && recordedPoints.length === 0 && (
                <div className="mt-3 rounded-2xl bg-background border border-border p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                  <p className="text-muted-foreground">
                    Belum ada sesi latihan di minggu ini. Selesaikan latihan
                    pertama untuk mengisi grafik!
                  </p>
                  <Link
                    to="/practice"
                    className="font-semibold text-accent hover:underline shrink-0"
                  >
                    Mulai Latihan →
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <section className="lg:col-span-6 bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
                <BarChart3 className="w-5 h-5 text-accent" />
                <span>Rata-rata Kemampuan</span>
              </h2>
              {summary.totalAttempts > 0 && (
                <span className="text-xs text-muted-foreground">
                  {summary.totalAttempts} sesi ·{' '}
                  {summary.averageWpm !== null
                    ? `${summary.averageWpm} WPM`
                    : '—'}
                </span>
              )}
            </div>

            {loading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memuat statistik...</span>
              </div>
            ) : summary.skills ? (
              <div className="space-y-4">
                {summary.skills.map((skill, idx) => (
                  <div key={skill.label}>
                    <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                      <span className="text-foreground">{skill.label}</span>
                      <span className="text-accent font-semibold">
                        {skill.value}%
                      </span>
                    </div>
                    <div className="h-2.5 bg-primary-pale rounded-full overflow-hidden">
                      <div
                        className={`h-full bg-primary rounded-full bar-origin-left animate-bar-grow stagger-${idx + 1}`}
                        style={{ width: `${skill.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  Statistik kemampuan akan muncul otomatis setelah Anda
                  menyelesaikan latihan pertama.
                </p>
                <Link
                  to="/practice"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-light transition-colors"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Mulai Latihan</span>
                </Link>
              </div>
            )}
          </section>

          <section className="lg:col-span-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground mb-4">
              <Award className="w-5 h-5 text-accent" />
              <span>Pencapaian</span>
            </h2>

            <div className="grid grid-cols-2 gap-4">
              {achievements.map((badge, idx) => (
                <div
                  key={badge.id}
                  className={`group rounded-[1.5rem] p-5 flex flex-col items-center text-center gap-1.5 animate-fade-in-up stagger-${idx + 1} ${
                    badge.unlocked
                      ? 'bg-primary text-primary-foreground shadow-sm hover-lift'
                      : 'bg-muted text-muted-foreground grayscale opacity-70'
                  }`}
                >
                  <span className="text-3xl transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6">
                    {badge.emoji}
                  </span>
                  <p className="text-xs font-bold">{badge.title}</p>
                  <p
                    className={`text-[11px] leading-snug ${
                      badge.unlocked
                        ? 'text-primary-foreground/85'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {badge.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
              <History className="w-5 h-5 text-accent" />
              <span>Riwayat Latihan ({attempts.length})</span>
            </h2>
            {attempts.length > 0 && (
              <span className="text-xs text-muted-foreground">
                Klik salah satu sesi untuk memutar ulang audio &amp; transkrip
              </span>
            )}
          </div>

          {loading ? (
            <div className="bg-card rounded-[1.5rem] p-10 border border-border flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>Memuat riwayat latihan...</span>
            </div>
          ) : attempts.length === 0 ? (
            <div className="bg-card rounded-[1.5rem] p-10 border border-border text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-primary-pale flex items-center justify-center mx-auto">
                <Mic className="w-7 h-7 text-accent" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Belum ada riwayat latihan
                </h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                  Rekam atau unggah latihan berbicara Anda di halaman Practice,
                  dan semua skor serta transkripnya akan tersimpan di sini.
                </p>
              </div>
              <Link
                to="/practice"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-light transition-colors"
              >
                <Mic className="w-4 h-4" />
                <span>Mulai Latihan Pertama</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {attempts.map((attempt) => {
                const isExpanded = expandedId === attempt.id;
                const metrics = attempt.metrics ?? {};
                const segments = parseSegments(metrics.transcript_segments);
                const fillerWords = Array.isArray(metrics.filler_words)
                  ? metrics.filler_words
                  : [];
                const fillerFindings = parseFillerFindings(
                  metrics.filler_findings
                );
                const strengths = Array.isArray(metrics.strengths)
                  ? metrics.strengths
                  : [];
                const suggestions = Array.isArray(metrics.suggestions)
                  ? metrics.suggestions
                  : [];
                const isLoadingAudio = Boolean(loadingAudioIds[attempt.id]);
                const signedUrl = signedUrls[attempt.id] ?? null;

                const detailBars = [
                  ...(typeof metrics.relevansi_struktur === 'number'
                    ? [
                        {
                          label: 'Relevansi & Struktur',
                          value: metrics.relevansi_struktur,
                        },
                      ]
                    : []),
                  { label: 'Intonasi', value: metrics.intonasi ?? 0 },
                  { label: 'Tempo', value: metrics.tempo ?? 0 },
                  { label: 'Artikulasi', value: metrics.artikulasi ?? 0 },
                  { label: 'Kejelasan', value: metrics.kejelasan ?? 0 },
                ];

                return (
                  <article
                    key={attempt.id}
                    className="bg-card rounded-[1.5rem] border border-border shadow-sm overflow-hidden transition-shadow hover:shadow-soft"
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => handleToggleAttempt(attempt)}
                      className="w-full p-5 sm:p-6 text-left flex flex-wrap items-center justify-between gap-4 hover:bg-peach/20 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold text-foreground truncate">
                          {attempt.topic_title}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <time dateTime={attempt.created_at}>
                            {formatDateTime.format(new Date(attempt.created_at))}
                          </time>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {formatDuration(attempt.duration_seconds)}
                          </span>
                          {typeof metrics.wpm === 'number' &&
                            metrics.wpm > 0 && (
                              <span className="rounded-full bg-primary-pale px-2 py-0.5 text-[11px] font-semibold text-accent">
                                {metrics.wpm} WPM
                              </span>
                            )}
                          {typeof metrics.filler_rate_per_100_words ===
                            'number' && (
                            <span className="rounded-full bg-peach px-2 py-0.5 text-[11px] font-medium text-foreground border border-primary-soft/50">
                              {metrics.filler_rate_per_100_words} filler/100
                              kata
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="w-12 h-12 rounded-2xl bg-primary-pale flex flex-col items-center justify-center">
                          <span className="text-base font-bold text-accent leading-none">
                            {attempt.total_score ?? '—'}
                          </span>
                          <span className="text-[10px] text-muted-foreground mt-0.5">
                            Skor
                          </span>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-border p-5 sm:p-6 bg-background/50 space-y-5 animate-fade-in">
                        {!attempt.audio_path && (
                          <div className="rounded-2xl bg-peach border border-primary-soft/50 px-4 py-2.5 text-xs font-medium text-foreground flex items-center gap-2">
                            <VolumeX className="w-4 h-4 text-accent shrink-0" />
                            <span>
                              File audio telah dihapus oleh pengguna (skor &amp;
                              transkrip tetap tersimpan).
                            </span>
                          </div>
                        )}

                        {isLoadingAudio ? (
                          <div className="rounded-[1.5rem] bg-card border border-border p-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                            <span>Menyiapkan audio rekaman...</span>
                          </div>
                        ) : (
                          <SyncedTranscript
                            attemptId={attempt.id}
                            title={attempt.topic_title}
                            audioUrl={signedUrl}
                            transcript={attempt.transcript ?? ''}
                            segments={segments}
                            fillerWords={fillerWords}
                            fillerFindings={fillerFindings}
                          />
                        )}

                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="bg-card rounded-[1.5rem] p-5 border border-border space-y-3">
                            <h4 className="text-sm font-bold text-foreground">
                              📊 Rincian Skor
                            </h4>
                            {detailBars.map((bar) => (
                              <div key={bar.label}>
                                <div className="flex justify-between text-xs font-medium mb-1">
                                  <span>{bar.label}</span>
                                  <span className="text-accent font-semibold">
                                    {bar.value}%
                                  </span>
                                </div>
                                <div className="h-2 bg-primary-pale rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-primary rounded-full"
                                    style={{ width: `${bar.value}%` }}
                                  />
                                </div>
                              </div>
                            ))}

                            <div className="pt-2 border-t border-border">
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                <p className="text-xs font-semibold text-foreground">
                                  Kata Pengisi
                                </p>
                                {(typeof metrics.filler_rate_per_100_words ===
                                  'number' ||
                                  typeof metrics.non_lexical_per_min ===
                                    'number') && (
                                  <p className="text-[11px] text-muted-foreground">
                                    {typeof metrics.filler_rate_per_100_words ===
                                    'number'
                                      ? `${metrics.filler_rate_per_100_words} / 100 kata`
                                      : ''}
                                    {typeof metrics.filler_rate_per_100_words ===
                                      'number' &&
                                    typeof metrics.non_lexical_per_min ===
                                      'number'
                                      ? ' · '
                                      : ''}
                                    {typeof metrics.non_lexical_per_min ===
                                    'number'
                                      ? `Gumaman ${metrics.non_lexical_per_min}/mnt`
                                      : ''}
                                  </p>
                                )}
                              </div>
                              {fillerWords.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {fillerWords.map((word, idx) => (
                                    <span
                                      key={`${word}-${idx}`}
                                      className="rounded-full bg-peach px-2.5 py-0.5 text-xs font-medium text-accent"
                                    >
                                      “{word}”
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-muted-foreground">
                                  Tidak terdeteksi filler word
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="space-y-4">
                            {attempt.feedback && (
                              <div className="bg-peach rounded-[1.5rem] p-5 border border-primary-soft/50">
                                <h4 className="text-sm font-bold text-foreground mb-1.5">
                                  💬 Ringkasan Umpan Balik
                                </h4>
                                <p className="text-xs sm:text-sm text-foreground/85 leading-relaxed">
                                  {attempt.feedback}
                                </p>
                              </div>
                            )}

                            {strengths.length > 0 && (
                              <div className="bg-card rounded-[1.5rem] p-5 border border-border">
                                <h4 className="text-sm font-bold text-foreground mb-2 flex items-center gap-1.5">
                                  <CheckCircle2 className="w-4 h-4 text-accent" />
                                  <span>Kelebihan</span>
                                </h4>
                                <ul className="space-y-1.5 text-xs sm:text-sm text-foreground/85">
                                  {strengths.map((item, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2"
                                    >
                                      <span className="text-accent font-bold">
                                        •
                                      </span>
                                      <span>{item}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {suggestions.length > 0 && (
                              <div className="bg-card rounded-[1.5rem] p-5 border border-border">
                                <h4 className="text-sm font-bold text-foreground mb-2">
                                  💡 Saran Perbaikan
                                </h4>
                                <ul className="space-y-1.5 text-xs sm:text-sm text-foreground/85">
                                  {suggestions.map((item, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2"
                                    >
                                      <span className="text-accent font-bold">
                                        •
                                      </span>
                                      <span>{item}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>

                        {editingId === attempt.id && (
                          <form
                            ref={editFormRef}
                            onSubmit={(e) => handleSaveEdit(e, attempt.id)}
                            className="bg-card rounded-[1.5rem] p-5 border-2 border-primary space-y-4 shadow-soft animate-fade-in"
                          >
                            <h4 className="text-sm font-bold text-foreground">
                              Edit Judul &amp; Transkrip
                            </h4>
                            <label className="block text-xs font-semibold text-foreground">
                              Judul Sesi
                              <input
                                ref={editTitleInputRef}
                                type="text"
                                required
                                disabled={savingEditId === attempt.id}
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
                              />
                            </label>
                            <label className="block text-xs font-semibold text-foreground">
                              Transkrip Ucapan
                              <textarea
                                rows={4}
                                disabled={savingEditId === attempt.id}
                                value={editTranscript}
                                onChange={(e) =>
                                  setEditTranscript(e.target.value)
                                }
                                placeholder="Tulis atau perbaiki transkrip..."
                                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-normal leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring"
                              />
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="submit"
                                disabled={savingEditId === attempt.id}
                                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
                              >
                                {savingEditId === attempt.id && (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                )}
                                <span>Simpan Perubahan</span>
                              </button>
                              <button
                                type="button"
                                disabled={savingEditId === attempt.id}
                                onClick={() => setEditingId(null)}
                                className="px-4 py-2 rounded-full text-xs font-semibold text-muted-foreground hover:text-foreground"
                              >
                                Batal
                              </button>
                            </div>
                          </form>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              aria-expanded={editingId === attempt.id}
                              onClick={() => startEditing(attempt)}
                              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition-colors ${
                                editingId === attempt.id
                                  ? 'bg-primary-pale border-primary text-accent'
                                  : 'bg-card border-border text-foreground hover:border-primary-soft hover:bg-peach/40'
                              }`}
                            >
                              <Edit3 className="w-3.5 h-3.5 text-accent" />
                              <span>
                                {editingId === attempt.id
                                  ? 'Tutup Editor'
                                  : 'Edit Judul / Transkrip'}
                              </span>
                            </button>

                            {signedUrl && (
                              <a
                                href={signedUrl}
                                download={`noeeum-${attempt.topic_title
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, '-')}.audio`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-card border border-border text-foreground text-xs font-semibold hover:border-primary-soft hover:bg-peach/40 transition-colors"
                              >
                                <Download className="w-3.5 h-3.5 text-accent" />
                                <span>Unduh Audio</span>
                              </a>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {attempt.audio_path &&
                              (confirmAudioDeleteId === attempt.id ? (
                                <>
                                  <span className="text-xs font-medium text-muted-foreground">
                                    Hapus file suara saja? Skor &amp; transkrip
                                    tetap tersimpan.
                                  </span>
                                  <button
                                    type="button"
                                    disabled={deletingAudioId === attempt.id}
                                    onClick={() =>
                                      setConfirmAudioDeleteId(null)
                                    }
                                    className="px-3.5 py-2 rounded-full bg-card border border-border text-xs font-semibold text-foreground hover:bg-muted/50 transition-colors"
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingAudioId === attempt.id}
                                    onClick={() =>
                                      handleDeleteAudioOnly(attempt)
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
                                  >
                                    {deletingAudioId === attempt.id ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <VolumeX className="w-3.5 h-3.5" />
                                    )}
                                    <span>Hapus Audio</span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmAudioDeleteId(attempt.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-card border border-border text-foreground text-xs font-semibold hover:border-primary-soft hover:bg-peach/40 transition-colors"
                                >
                                  <VolumeX className="w-3.5 h-3.5 text-accent" />
                                  <span>Hapus Audio Saja</span>
                                </button>
                              ))}

                            {confirmDeleteId === attempt.id ? (
                              <>
                                <span className="text-xs font-medium text-muted-foreground">
                                  Hapus rekaman &amp; hasil ini secara permanen?
                                </span>
                                <button
                                  type="button"
                                  disabled={deletingId === attempt.id}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold text-foreground hover:bg-muted/50 transition-colors"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === attempt.id}
                                  onClick={() => handleDeleteAttempt(attempt)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-destructive text-destructive-foreground text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
                                >
                                  {deletingId === attempt.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>Yakin hapus?</span>
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteId(attempt.id);
                                  setConfirmAudioDeleteId(null);
                                }}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-card border border-destructive/30 text-destructive text-xs font-semibold hover:bg-destructive/10 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus Permanen</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
