import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  ListChecks,
  Mic,
  PenLine,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';
import { LiveAudioWaveform } from '../components/LiveAudioWaveform';
import {
  SyncedTranscript,
  type TranscriptSegment,
} from '../components/SyncedTranscript';
import { useAuth } from '../contexts/AuthContext';
import { PRACTICE_TOPICS } from '../data/mockData';
import type { FillerFinding } from '../lib/practiceHistory';
import { supabase } from '../lib/supabase';

type PracticeStage = 'idle' | 'recording' | 'review' | 'analyzing' | 'results';

interface SpeechMetrics {
  relevansi_struktur?: number;
  intonasi: number;
  tempo: number;
  artikulasi: number;
  kejelasan: number;
  wpm: number;
  total_words?: number;
  filler_rate_per_100_words?: number;
  non_lexical_per_min?: number;
  filler_words: string[];
  filler_findings?: FillerFinding[];
  strengths: string[];
  suggestions: string[];
  transcript_segments: TranscriptSegment[];
}

interface AnalysisResult {
  attemptId?: string;
  totalScore: number;
  transcript: string;
  feedback: string;
  metrics: SpeechMetrics;
  earnedPoints: number;
}

const MAX_DURATION_SECONDS = 180;
const MIN_DURATION_SECONDS = 3;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_CUE_POINTS = 8;
const RECORDING_CONSENT_KEY = 'noeeum.recordingConsent.v1';
const CUE_POINTS_STORAGE_KEY = 'noeeum.cuePoints.v1';

const DEFAULT_OUTLINE_POINTS = [
  'Pembukaan: sapa audiens & perkenalkan topik utama',
  'Isi utama: sampaikan 2–3 poin penting beserta contoh nyata',
  'Penutup: rangkum pesan inti & tutup dengan percaya diri',
];

function readSavedConsent(): boolean {
  try {
    return localStorage.getItem(RECORDING_CONSENT_KEY) === 'true';
  } catch {
    return false;
  }
}

function readSavedCuePoints(): string[] {
  try {
    const raw = localStorage.getItem(CUE_POINTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, MAX_CUE_POINTS);
    }
  } catch {
    // Ignore storage read errors.
  }
  return [];
}

const ALLOWED_UPLOAD_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
]);

const SUPPORTED_MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
];

function normalizeAudioMime(rawType: string, fileName?: string): string | null {
  const cleaned = rawType.split(';')[0].trim().toLowerCase();

  const aliasMap: Record<string, string> = {
    'audio/x-m4a': 'audio/mp4',
    'audio/m4a': 'audio/mp4',
    'video/mp4': 'audio/mp4',
    'video/webm': 'audio/webm',
    'audio/mp3': 'audio/mpeg',
    'audio/x-wav': 'audio/wav',
    'audio/wave': 'audio/wav',
    'audio/vnd.wave': 'audio/wav',
  };

  const mapped = aliasMap[cleaned] ?? cleaned;
  if (ALLOWED_UPLOAD_MIMES.has(mapped)) {
    return mapped;
  }

  const lowerName = fileName?.toLowerCase() ?? '';
  if (lowerName.endsWith('.mp3')) return 'audio/mpeg';
  if (lowerName.endsWith('.m4a') || lowerName.endsWith('.mp4')) return 'audio/mp4';
  if (lowerName.endsWith('.wav')) return 'audio/wav';
  if (lowerName.endsWith('.ogg')) return 'audio/ogg';
  if (lowerName.endsWith('.webm')) return 'audio/webm';

  return null;
}

function readAudioDuration(url: string): Promise<number | null> {
  return new Promise((resolve) => {
    const audio = new Audio();
    let settled = false;

    const finish = (value: number | null) => {
      if (settled) return;
      settled = true;
      audio.src = '';
      resolve(value);
    };

    const timer = window.setTimeout(() => finish(null), 3000);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        finish(Math.round(audio.duration));
      } else {
        finish(null);
      }
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      finish(null);
    };
    audio.src = url;
  });
}

function pickRandomTopic(excludeId?: string) {
  const pool =
    PRACTICE_TOPICS.length > 1 && excludeId
      ? PRACTICE_TOPICS.filter((topic) => topic.id !== excludeId)
      : PRACTICE_TOPICS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function getPreferredMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  if (typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
  return SUPPORTED_MIME_CANDIDATES.find((type) =>
    MediaRecorder.isTypeSupported(type)
  );
}

function getExtensionFromMime(baseMime: string): string {
  switch (baseMime) {
    case 'audio/mp4':
      return 'mp4';
    case 'audio/ogg':
      return 'ogg';
    case 'audio/wav':
      return 'wav';
    case 'audio/mpeg':
      return 'mp3';
    default:
      return 'webm';
  }
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

async function extractFunctionError(error: unknown): Promise<string> {
  if (error && typeof error === 'object') {
    const maybeContext = (error as { context?: unknown }).context;
    if (maybeContext instanceof Response) {
      try {
        const cloned = maybeContext.clone();
        const json = (await cloned.json()) as { error?: string; message?: string };
        if (json?.error) return json.error;
        if (json?.message) return json.message;
      } catch {
        // Fallback to standard error message if response isn't JSON.
      }
    }
    const maybeMessage = (error as { message?: unknown }).message;
    if (typeof maybeMessage === 'string' && maybeMessage.trim()) {
      if (maybeMessage.toLowerCase().includes('failed to send a request')) {
        return 'Fungsi AI (analyze-speech) belum aktif atau belum di-deploy ke Supabase.';
      }
      return maybeMessage;
    }
  }
  return 'Gagal menganalisis rekaman. Silakan coba lagi.';
}

export default function Practice() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [stage, setStage] = useState<PracticeStage>('idle');
  const [needsConsentPrompt] = useState(() => !readSavedConsent());
  const [consentChecked, setConsentChecked] = useState(() => readSavedConsent());
  const [seconds, setSeconds] = useState(0);
  const [randomTopic, setRandomTopic] = useState(() => pickRandomTopic());
  const [micError, setMicError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioSource, setAudioSource] = useState<'recorded' | 'uploaded'>(
    'recorded'
  );
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [durationKnown, setDurationKnown] = useState(true);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [liveStream, setLiveStream] = useState<MediaStream | null>(null);

  // Custom topic mode ("Topik Sendiri")
  const [isCustomTopicOpen, setIsCustomTopicOpen] = useState(false);
  const [customTopicActive, setCustomTopicActive] = useState(false);
  const [customTitleInput, setCustomTitleInput] = useState('');
  const [customPromptInput, setCustomPromptInput] = useState('');

  // On-screen cue cards ("Catatan Poin")
  const [cueCardsOpen, setCueCardsOpen] = useState(false);
  const [cuePoints, setCuePoints] = useState<string[]>(() =>
    readSavedCuePoints()
  );
  const [newCuePoint, setNewCuePoint] = useState('');
  const [showCueWhileRecording, setShowCueWhileRecording] = useState(true);
  const [checkedCueIndices, setCheckedCueIndices] = useState<number[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isCancellingRef = useRef(false);

  const rawSessionId = searchParams.get('sessionId');
  const planSessionId =
    rawSessionId &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      rawSessionId
    )
      ? rawSessionId
      : null;

  const activePrompt = useMemo(() => {
    if (customTopicActive && customTitleInput.trim()) {
      return {
        id: 'custom',
        categoryLabel: 'Topik Sendiri',
        title: customTitleInput.trim(),
        prompt:
          customPromptInput.trim() ||
          'Sampaikan topik Anda dengan pembukaan yang menarik, isi yang terstruktur, dan penutup yang meyakinkan.',
        durationHint: 'Bebas · maks. 3 menit',
      };
    }

    const customTitle = searchParams.get('judul');
    const customPrompt = searchParams.get('prompt');
    const customCategory = searchParams.get('kategoriLabel');
    if (customTitle) {
      return {
        id: 'custom',
        categoryLabel: customCategory ?? 'Smart Planner',
        title: customTitle,
        prompt:
          customPrompt ??
          'Sampaikan topik ini dengan struktur pembukaan, isi, dan penutup yang jelas.',
        durationHint: '2–3 menit',
      };
    }

    const topicId = searchParams.get('topik');
    if (topicId) {
      const matched = PRACTICE_TOPICS.find((t) => t.id === topicId);
      if (matched) return matched;
    }

    const categoryId = searchParams.get('kategori');
    if (categoryId) {
      const matched = PRACTICE_TOPICS.find((t) => t.categoryId === categoryId);
      if (matched) return matched;
    }

    if (searchParams.get('mode') === 'acak') {
      return randomTopic;
    }

    return PRACTICE_TOPICS[0];
  }, [
    searchParams,
    randomTopic,
    customTopicActive,
    customTitleInput,
    customPromptInput,
  ]);

  const stopMediaTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setLiveStream(null);
  }, []);

  const clearAudioPreview = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setAudioUrl(null);
    setAudioBlob(null);
  }, []);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      stopMediaTracks();
    }
  }, [stopMediaTracks]);

  // Recording timer
  useEffect(() => {
    if (stage !== 'recording') return;
    const interval = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [stage]);

  // Enforce 3-minute max recording limit
  useEffect(() => {
    if (stage === 'recording' && seconds >= MAX_DURATION_SECONDS) {
      toast.info('Batas waktu rekaman 3 menit tercapai.');
      stopRecording();
    }
  }, [stage, seconds, stopRecording]);

  // Cleanup microphone & object URLs on unmount
  useEffect(() => {
    return () => {
      isCancellingRef.current = true;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
      stopMediaTracks();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, [stopMediaTracks]);

  const handleStart = async () => {
    setMicError(null);
    setAnalysisError(null);
    setResult(null);
    clearAudioPreview();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      const msg =
        'Browser Anda belum mendukung perekaman audio langsung. Gunakan Chrome, Edge, atau Safari versi terbaru.';
      setMicError(msg);
      toast.error(msg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setLiveStream(stream);
      chunksRef.current = [];
      isCancellingRef.current = false;

      const preferredMime = getPreferredMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stopMediaTracks();
        mediaRecorderRef.current = null;

        if (isCancellingRef.current) {
          chunksRef.current = [];
          return;
        }

        const fallbackType = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: fallbackType });
        chunksRef.current = [];

        if (blob.size === 0) {
          const emptyMsg =
            'Rekaman suara kosong. Pastikan mikrofon aktif dan coba lagi.';
          setMicError(emptyMsg);
          toast.error(emptyMsg);
          setStage('idle');
          return;
        }

        const nextUrl = URL.createObjectURL(blob);
        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current);
        }
        audioUrlRef.current = nextUrl;
        setAudioBlob(blob);
        setAudioUrl(nextUrl);
        setStage('review');
      };

      recorder.onerror = () => {
        stopMediaTracks();
        mediaRecorderRef.current = null;
        const errMsg = 'Terjadi gangguan saat merekam audio. Silakan coba lagi.';
        setMicError(errMsg);
        toast.error(errMsg);
        setStage('idle');
      };

      setSeconds(0);
      setAudioSource('recorded');
      setUploadedFileName(null);
      setDurationKnown(true);
      setCheckedCueIndices([]);
      recorder.start(250);
      setStage('recording');
    } catch (err) {
      stopMediaTracks();
      let friendlyMsg =
        'Gagal mengakses mikrofon. Pastikan izin mikrofon diaktifkan di browser Anda.';

      if (err instanceof DOMException) {
        if (
          err.name === 'NotAllowedError' ||
          err.name === 'PermissionDeniedError'
        ) {
          friendlyMsg =
            'Izin mikrofon ditolak. Klik ikon gembok/mikrofon di address bar browser lalu pilih Izinkan (Allow).';
        } else if (
          err.name === 'NotFoundError' ||
          err.name === 'DevicesNotFoundError'
        ) {
          friendlyMsg =
            'Mikrofon tidak ditemukan. Hubungkan mikrofon atau headset Anda terlebih dahulu.';
        } else if (err.name === 'NotReadableError') {
          friendlyMsg =
            'Mikrofon sedang digunakan oleh aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.';
        }
      }

      setMicError(friendlyMsg);
      toast.error(friendlyMsg);
      setStage('idle');
    }
  };

  const handleFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setMicError(null);
    setAnalysisError(null);
    setResult(null);

    if (file.size === 0) {
      const msg = 'File audio kosong. Pilih rekaman lain yang valid.';
      setMicError(msg);
      toast.error(msg);
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      const msg =
        'Ukuran file melebihi batas 15 MB. Kompres atau pilih rekaman yang lebih pendek.';
      setMicError(msg);
      toast.error(msg);
      return;
    }

    const normalizedMime = normalizeAudioMime(file.type, file.name);
    if (!normalizedMime) {
      const msg =
        'Format file tidak didukung. Gunakan file MP3, M4A, WAV, OGG, atau WEBM.';
      setMicError(msg);
      toast.error(msg);
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
    }
    audioUrlRef.current = nextUrl;

    setAudioBlob(file);
    setAudioUrl(nextUrl);
    setAudioSource('uploaded');
    setUploadedFileName(file.name);
    setSeconds(0);
    setDurationKnown(false);
    setStage('review');

    const detectedDuration = await readAudioDuration(nextUrl);
    if (audioUrlRef.current !== nextUrl) return;
    if (detectedDuration !== null) {
      setSeconds(detectedDuration);
      setDurationKnown(true);
    }
  };

  const handleAnalyze = async () => {
    if (!user) {
      toast.error('Sesi login tidak ditemukan. Silakan masuk kembali.');
      return;
    }
    if (!audioBlob) {
      toast.error('File rekaman tidak ditemukan. Silakan rekam ulang.');
      setStage('idle');
      return;
    }
    const shouldRejectShort =
      audioSource === 'recorded'
        ? seconds < MIN_DURATION_SECONDS
        : durationKnown && seconds > 0 && seconds < MIN_DURATION_SECONDS;

    if (shouldRejectShort) {
      toast.error('Rekaman terlalu singkat. Berbicaralah minimal 3 detik.');
      return;
    }

    setAnalysisError(null);
    setStage('analyzing');

    try {
      const baseMime =
        normalizeAudioMime(audioBlob.type, uploadedFileName ?? undefined) ??
        'audio/webm';
      const ext = getExtensionFromMime(baseMime);
      const audioPath = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const uploadPayload = new Blob([audioBlob], { type: baseMime });

      const { error: uploadError } = await supabase.storage
        .from('recordings')
        .upload(audioPath, uploadPayload, {
          contentType: baseMime,
          upsert: false,
        });

      if (uploadError) {
        throw new Error('Gagal mengunggah rekaman: ' + uploadError.message);
      }

      const { data: attempt, error: insertError } = await supabase
        .from('practice_attempts')
        .insert({
          topic_id: activePrompt.id,
          topic_title: activePrompt.title,
          prompt: activePrompt.prompt,
          plan_session_id: planSessionId,
          duration_seconds: seconds,
          audio_path: audioPath,
        })
        .select('id')
        .single();

      if (insertError || !attempt) {
        throw new Error(
          'Gagal menyimpan sesi latihan: ' +
            (insertError?.message ?? 'Data tidak tersedia')
        );
      }

      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        'analyze-speech',
        {
          body: { attemptId: attempt.id },
        }
      );

      if (fnError) {
        const message = await extractFunctionError(fnError);
        throw new Error(message);
      }

      const payload = fnData as {
        error?: string;
        earnedPoints?: number;
        attempt?: {
          id?: string;
          total_score?: number;
          transcript?: string;
          feedback?: string;
          metrics?: Partial<SpeechMetrics>;
        };
      } | null;

      if (payload?.error) {
        throw new Error(payload.error);
      }

      const returnedAttempt = payload?.attempt;
      if (!returnedAttempt) {
        throw new Error('Hasil analisis AI kosong. Silakan coba lagi.');
      }

      const rawMetrics = returnedAttempt.metrics ?? {};
      const parsedResult: AnalysisResult = {
        attemptId: returnedAttempt.id ?? attempt.id,
        totalScore: returnedAttempt.total_score ?? 0,
        transcript: returnedAttempt.transcript ?? '',
        feedback: returnedAttempt.feedback ?? '',
        earnedPoints: payload?.earnedPoints ?? 10,
        metrics: {
          relevansi_struktur:
            typeof rawMetrics.relevansi_struktur === 'number'
              ? rawMetrics.relevansi_struktur
              : undefined,
          intonasi: rawMetrics.intonasi ?? 0,
          tempo: rawMetrics.tempo ?? 0,
          artikulasi: rawMetrics.artikulasi ?? 0,
          kejelasan: rawMetrics.kejelasan ?? 0,
          wpm: rawMetrics.wpm ?? 0,
          total_words:
            typeof rawMetrics.total_words === 'number'
              ? rawMetrics.total_words
              : undefined,
          filler_rate_per_100_words:
            typeof rawMetrics.filler_rate_per_100_words === 'number'
              ? rawMetrics.filler_rate_per_100_words
              : undefined,
          non_lexical_per_min:
            typeof rawMetrics.non_lexical_per_min === 'number'
              ? rawMetrics.non_lexical_per_min
              : undefined,
          filler_words: Array.isArray(rawMetrics.filler_words)
            ? rawMetrics.filler_words
            : [],
          filler_findings: Array.isArray(rawMetrics.filler_findings)
            ? rawMetrics.filler_findings.filter(
                (item): item is FillerFinding =>
                  Boolean(item) &&
                  typeof item.text === 'string' &&
                  typeof item.normalized === 'string' &&
                  typeof item.category === 'string' &&
                  typeof item.priority === 'string' &&
                  typeof item.start_sec === 'number'
              )
            : undefined,
          strengths: Array.isArray(rawMetrics.strengths)
            ? rawMetrics.strengths
            : [],
          suggestions: Array.isArray(rawMetrics.suggestions)
            ? rawMetrics.suggestions
            : [],
          transcript_segments: Array.isArray(rawMetrics.transcript_segments)
            ? rawMetrics.transcript_segments.filter(
                (seg): seg is TranscriptSegment =>
                  Boolean(seg) &&
                  typeof seg.start_sec === 'number' &&
                  typeof seg.end_sec === 'number' &&
                  typeof seg.text === 'string' &&
                  seg.text.trim().length > 0
              )
            : [],
        },
      };

      await refreshProfile();
      setResult(parsedResult);
      setStage('results');
      toast.success(
        planSessionId
          ? 'Analisis AI selesai & sesi Smart Planner ditandai selesai!'
          : 'Analisis AI selesai!'
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal menganalisis rekaman. Silakan coba lagi.';
      setAnalysisError(msg);
      toast.error(msg);
      setStage('review');
    }
  };

  const handleReset = () => {
    isCancellingRef.current = true;
    stopRecording();
    clearAudioPreview();
    setResult(null);
    setMicError(null);
    setAnalysisError(null);
    setAudioSource('recorded');
    setUploadedFileName(null);
    setDurationKnown(true);
    setSeconds(0);
    setStage('idle');
  };

  const handleShuffle = () => {
    handleReset();
    setCustomTopicActive(false);
    setIsCustomTopicOpen(false);
    const next = pickRandomTopic(activePrompt.id);
    setRandomTopic(next);
    setSearchParams({ topik: next.id });
  };

  const persistCuePoints = (nextPoints: string[]) => {
    setCuePoints(nextPoints);
    try {
      if (nextPoints.length === 0) {
        localStorage.removeItem(CUE_POINTS_STORAGE_KEY);
      } else {
        localStorage.setItem(
          CUE_POINTS_STORAGE_KEY,
          JSON.stringify(nextPoints)
        );
      }
    } catch {
      // Ignore storage write errors.
    }
  };

  const handleApplyCustomTopic = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!customTitleInput.trim()) {
      toast.error('Masukkan judul topik latihan Anda.');
      return;
    }
    setCustomTopicActive(true);
    setIsCustomTopicOpen(false);
    toast.success('Topik sendiri diterapkan!');
  };

  const handleClearCustomTopic = () => {
    setCustomTopicActive(false);
    setIsCustomTopicOpen(false);
    toast.info('Kembali menggunakan topik bawaan.');
  };

  const handleAddCuePoint = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = newCuePoint.trim();
    if (!trimmed) return;
    if (cuePoints.length >= MAX_CUE_POINTS) {
      toast.info(`Maksimal ${MAX_CUE_POINTS} poin agar tetap mudah dibaca.`);
      return;
    }
    persistCuePoints([...cuePoints, trimmed]);
    setNewCuePoint('');
  };

  const handleRemoveCuePoint = (indexToRemove: number) => {
    persistCuePoints(cuePoints.filter((_, idx) => idx !== indexToRemove));
    setCheckedCueIndices((prev) =>
      prev
        .filter((idx) => idx !== indexToRemove)
        .map((idx) => (idx > indexToRemove ? idx - 1 : idx))
    );
  };

  const handleToggleCueChecked = (idx: number) => {
    setCheckedCueIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const handleConsentToggle = (checked: boolean) => {
    setConsentChecked(checked);
    try {
      localStorage.setItem(RECORDING_CONSENT_KEY, String(checked));
    } catch {
      // Ignore storage failures in private browsing.
    }
  };

  const formattedTime = formatDuration(seconds);
  const isTooShort =
    audioSource === 'recorded'
      ? seconds < MIN_DURATION_SECONDS
      : durationKnown && seconds > 0 && seconds < MIN_DURATION_SECONDS;

  const metricBars = result
    ? [
        ...(typeof result.metrics.relevansi_struktur === 'number'
          ? [
              {
                label: 'Relevansi & Struktur',
                value: result.metrics.relevansi_struktur,
              },
            ]
          : []),
        { label: 'Intonasi', value: result.metrics.intonasi },
        { label: 'Tempo', value: result.metrics.tempo },
        { label: 'Artikulasi', value: result.metrics.artikulasi },
        { label: 'Kejelasan', value: result.metrics.kejelasan },
      ]
    : [];

  return (
    <AppShell hideBottomNav>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={stage === 'recording' || stage === 'analyzing'}
              onClick={() => setIsCustomTopicOpen((prev) => !prev)}
              className={`btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed ${
                customTopicActive || isCustomTopicOpen
                  ? 'bg-peach border-primary text-accent'
                  : 'bg-card border-border text-foreground hover:border-primary-soft'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>{customTopicActive ? 'Edit Topik Sendiri' : 'Topik Sendiri'}</span>
            </button>
            <Link
              to="/topics"
              className="btn-press px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold text-foreground hover:border-primary-soft"
            >
              Pilih Topik Lain
            </Link>
            <button
              type="button"
              disabled={stage === 'recording' || stage === 'analyzing'}
              onClick={handleShuffle}
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary-pale text-accent text-xs font-semibold hover:bg-primary-soft/50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Acak Topik</span>
            </button>
          </div>
        </div>

        <section className="rounded-[2rem] bg-primary p-6 sm:p-8 shadow-sm">
          <span className="inline-block rounded-full bg-card/90 px-3 py-1 text-xs font-semibold text-accent mb-3">
            {activePrompt.categoryLabel} · {activePrompt.durationHint}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
            {activePrompt.title}
          </h1>
          <p className="text-sm sm:text-base text-primary-foreground/90 mt-2 leading-relaxed max-w-2xl">
            {activePrompt.prompt}
          </p>
        </section>

        {isCustomTopicOpen &&
          stage !== 'recording' &&
          stage !== 'analyzing' && (
            <form
              onSubmit={handleApplyCustomTopic}
              className="bg-card rounded-[1.5rem] p-5 sm:p-6 border-2 border-primary shadow-soft space-y-4 animate-fade-in"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
                  <PenLine className="w-4 h-4 text-accent" />
                  <span>Atur Topik Latihan Sendiri</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setIsCustomTopicOpen(false)}
                  aria-label="Tutup form topik sendiri"
                  className="p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <label className="block text-xs font-semibold text-foreground">
                Judul Topik / Presentasi
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={customTitleInput}
                  onChange={(e) => setCustomTitleInput(e.target.value)}
                  placeholder="Contoh: Sidang Proposal Skripsi — Bab 1 atau Perkenalan Interview"
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </label>

              <label className="block text-xs font-semibold text-foreground">
                Konteks / Instruksi untuk AI (opsional)
                <textarea
                  rows={2}
                  maxLength={400}
                  value={customPromptInput}
                  onChange={(e) => setCustomPromptInput(e.target.value)}
                  placeholder="Contoh: Audiens adalah dosen penguji; fokus jelaskan latar belakang masalah dan tujuan penelitian secara runtut."
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="btn-press px-5 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-light"
                >
                  Terapkan Topik
                </button>
                {customTopicActive && (
                  <button
                    type="button"
                    onClick={handleClearCustomTopic}
                    className="btn-press px-4 py-2 rounded-full bg-background border border-border text-xs font-semibold text-foreground hover:bg-peach/40"
                  >
                    Gunakan Topik Bawaan
                  </button>
                )}
              </div>
            </form>
          )}

        {(stage === 'idle' || stage === 'review') && (
          <section className="bg-card rounded-[1.5rem] p-4 sm:p-5 border border-border shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={cueCardsOpen}
                onClick={() => setCueCardsOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-foreground hover:text-accent transition-colors"
              >
                <ListChecks className="w-4 h-4 text-accent" />
                <span>
                  Catatan Poin / Cue Card ({cuePoints.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setCueCardsOpen((prev) => !prev)}
                className="text-xs font-semibold text-accent hover:underline"
              >
                {cueCardsOpen ? 'Sembunyikan' : 'Atur Poin'}
              </button>
            </div>

            {!cueCardsOpen && cuePoints.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {cuePoints.length} poin pengingat siap ditampilkan di layar saat
                Anda merekam.
              </p>
            )}

            {cueCardsOpen && (
              <div className="space-y-3 pt-2 border-t border-border animate-fade-in">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Tulis poin singkat agar Anda tetap ingat alur bicara saat
                  merekam tanpa perlu membaca naskah penuh.
                </p>

                <form
                  onSubmit={handleAddCuePoint}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    maxLength={140}
                    value={newCuePoint}
                    onChange={(e) => setNewCuePoint(e.target.value)}
                    placeholder="Tambah poin pengingat, mis. Pembukaan & perkenalan..."
                    className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <button
                    type="submit"
                    disabled={
                      !newCuePoint.trim() || cuePoints.length >= MAX_CUE_POINTS
                    }
                    className="btn-press inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-light disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah</span>
                  </button>
                </form>

                {cuePoints.length === 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-background border border-border px-3.5 py-2.5 text-xs text-muted-foreground">
                    <span>Belum ada catatan poin.</span>
                    <button
                      type="button"
                      onClick={() => persistCuePoints(DEFAULT_OUTLINE_POINTS)}
                      className="font-semibold text-accent hover:underline"
                    >
                      + Isi kerangka 3 poin
                    </button>
                  </div>
                ) : (
                  <>
                    <ol className="space-y-1.5">
                      {cuePoints.map((point, idx) => (
                        <li
                          key={`${point}-${idx}`}
                          className="flex items-start justify-between gap-2 rounded-xl bg-background border border-border px-3 py-2 text-xs sm:text-sm text-foreground"
                        >
                          <span className="flex items-start gap-2 min-w-0">
                            <span className="w-5 h-5 rounded-full bg-primary-pale text-accent font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="leading-snug">{point}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCuePoint(idx)}
                            aria-label={`Hapus poin ${idx + 1}`}
                            className="p-1 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ol>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <label className="inline-flex items-center gap-2 text-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showCueWhileRecording}
                          onChange={(e) =>
                            setShowCueWhileRecording(e.target.checked)
                          }
                          className="w-4 h-4 accent-primary"
                        />
                        <span>Tampilkan di layar saat merekam</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => persistCuePoints([])}
                        className="text-muted-foreground hover:text-destructive font-medium"
                      >
                        Hapus semua
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        )}

        {stage === 'idle' && (
          <section className="bg-card rounded-[2rem] p-8 sm:p-12 border border-border shadow-sm flex flex-col items-center justify-center text-center animate-scale-in">
            <div className="w-40 h-40 rounded-full bg-primary-pale flex items-center justify-center mb-8 animate-float shadow-soft">
              <div className="w-28 h-28 rounded-full bg-card flex items-center justify-center shadow-sm">
                <Mic className="w-12 h-12 text-accent" />
              </div>
            </div>

            <h2 className="text-lg font-bold text-foreground mb-1">
              Siap berlatih sekarang?
            </h2>
            <p className="text-sm text-muted-foreground mb-6 max-w-md">
              Rekam suara langsung lewat mikrofon (maksimal 3 menit) atau unggah
              file rekaman yang sudah Anda miliki.
            </p>

            {micError && (
              <div
                role="alert"
                className="w-full max-w-md mb-6 rounded-2xl bg-destructive/10 border border-destructive/30 p-4 flex items-start gap-3 text-left text-xs sm:text-sm text-foreground"
              >
                <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <p>{micError}</p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,.m4a,.mp4,.wav,.ogg,.webm,audio/*"
              onChange={handleFileSelected}
              className="hidden"
            />

            {needsConsentPrompt && (
              <label className="w-full max-w-lg mb-6 rounded-2xl bg-peach border border-primary-soft/60 p-4 flex items-start gap-3 text-left text-xs sm:text-sm text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => handleConsentToggle(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-primary shrink-0"
                />
                <span className="leading-relaxed">
                  Saya menyetujui rekaman suara saya disimpan secara privat dan
                  diproses oleh AI untuk analisis latihan sesuai{' '}
                  <Link
                    to="/privacy"
                    className="font-semibold text-accent underline underline-offset-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Kebijakan Privasi
                  </Link>
                  .
                </span>
              </label>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                disabled={!consentChecked}
                onClick={handleStart}
                className="btn-press w-full sm:w-auto h-14 px-8 rounded-full bg-primary text-primary-foreground font-semibold text-base flex items-center justify-center gap-2.5 shadow-sm hover:bg-primary-light hover:shadow-glow disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Mic className="w-5 h-5" />
                <span>Mulai Rekam</span>
              </button>

              <button
                type="button"
                disabled={!consentChecked}
                onClick={() => fileInputRef.current?.click()}
                className="btn-press w-full sm:w-auto h-14 px-7 rounded-full bg-background border border-border text-foreground font-semibold text-base flex items-center justify-center gap-2.5 hover:border-primary-soft hover:bg-peach/40 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="w-5 h-5 text-accent" />
                <span>Unggah Rekaman</span>
              </button>
            </div>

            <p className="text-xs text-muted-foreground mt-4">
              Format unggah: MP3, M4A, WAV, OGG, WEBM · Maks. 15 MB ·{' '}
              <Link
                to="/privacy"
                className="text-accent hover:underline underline-offset-2"
              >
                Privasi rekaman
              </Link>
            </p>
          </section>
        )}

        {stage === 'recording' && (
          <section className="bg-card rounded-[2rem] p-6 sm:p-10 border border-border shadow-sm flex flex-col items-center justify-center text-center animate-scale-in">
            {cuePoints.length > 0 && (
              <div className="w-full mb-6 rounded-2xl bg-peach/70 border border-primary-soft/70 p-4 text-left space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-accent">
                    <ListChecks className="w-4 h-4" />
                    <span>
                      Catatan Poin Anda ({checkedCueIndices.length}/
                      {cuePoints.length})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCueWhileRecording((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                  >
                    {showCueWhileRecording ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Sembunyikan</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Tampilkan</span>
                      </>
                    )}
                  </button>
                </div>

                {showCueWhileRecording && (
                  <ul className="space-y-1.5">
                    {cuePoints.map((point, idx) => {
                      const isDone = checkedCueIndices.includes(idx);
                      return (
                        <li key={`${point}-${idx}`}>
                          <button
                            type="button"
                            onClick={() => handleToggleCueChecked(idx)}
                            className={`w-full text-left flex items-start gap-2.5 rounded-xl px-3 py-2 text-xs sm:text-sm transition-colors ${
                              isDone
                                ? 'bg-card/50 text-muted-foreground line-through'
                                : 'bg-card text-foreground font-medium shadow-sm hover:bg-primary-pale/50'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                            )}
                            <span className="leading-snug">{point}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            <div className="relative flex items-center justify-center mb-5">
              <div className="absolute w-48 h-48 rounded-full border-2 border-primary/30 animate-ping" />
              <div className="absolute w-40 h-40 rounded-full border-2 border-primary/40 animate-ping [animation-delay:0.4s]" />
              <div className="relative w-36 h-36 rounded-full bg-primary shadow-glow flex items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-card flex items-center justify-center shadow-sm">
                  <Mic className="w-11 h-11 text-accent" />
                </div>
              </div>
            </div>

            <p className="text-4xl font-bold text-foreground tabular-nums mb-1">
              {formattedTime}
            </p>

            <LiveAudioWaveform stream={liveStream} />

            <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground mt-1 mb-7">
              <span className="w-2.5 h-2.5 rounded-full bg-destructive animate-pulse" />
              <span>Sedang merekam... (maks. 3:00)</span>
            </div>

            <button
              type="button"
              onClick={stopRecording}
              className="btn-press h-14 px-10 rounded-full bg-destructive text-destructive-foreground font-semibold text-base flex items-center gap-2.5 shadow-sm hover:opacity-90"
            >
              <Square className="w-4 h-4" />
              <span>Selesai Rekam</span>
            </button>
          </section>
        )}

        {stage === 'review' && (
          <section className="bg-card rounded-[2rem] p-6 sm:p-10 border border-border shadow-sm space-y-6 animate-fade-in">
            <div className="text-center">
              <h2 className="text-xl font-bold text-foreground">
                Pratinjau Rekaman Anda
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Durasi rekaman:{' '}
                <span className="font-semibold">
                  {durationKnown || seconds > 0 ? formattedTime : 'Terdeteksi otomatis'}
                </span>
              </p>
              {uploadedFileName && (
                <span className="inline-flex items-center gap-1.5 mt-2 rounded-full bg-primary-pale px-3 py-1 text-xs font-medium text-accent max-w-full truncate">
                  File: {uploadedFileName}
                </span>
              )}
            </div>

            {audioUrl && (
              <div className="rounded-2xl bg-background border border-border p-4">
                <audio
                  controls
                  src={audioUrl}
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (
                      audioSource === 'uploaded' &&
                      Number.isFinite(dur) &&
                      dur > 0
                    ) {
                      setSeconds(Math.round(dur));
                      setDurationKnown(true);
                    }
                  }}
                  className="w-full"
                />
              </div>
            )}

            {isTooShort && (
              <div
                role="status"
                className="rounded-2xl bg-peach border border-primary-soft/60 p-4 flex items-start gap-3 text-xs sm:text-sm text-foreground"
              >
                <AlertCircle className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                <p>
                  Rekaman terlalu singkat ({seconds} detik). Silakan rekam ulang
                  dan berbicara minimal 3 detik agar AI dapat menilai dengan baik.
                </p>
              </div>
            )}

            {analysisError && (
              <div
                role="alert"
                className="rounded-2xl bg-destructive/10 border border-destructive/30 p-4 flex items-start gap-3 text-xs sm:text-sm text-foreground"
              >
                <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-0.5">Analisis belum berhasil</p>
                  <p>{analysisError}</p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 h-12 rounded-full bg-background border border-border text-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:bg-peach/40 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {audioSource === 'uploaded'
                    ? 'Ganti File / Rekam Ulang'
                    : 'Rekam Ulang'}
                </span>
              </button>

              <button
                type="button"
                disabled={isTooShort}
                onClick={handleAnalyze}
                className="flex-1 h-12 rounded-full bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-4 h-4" />
                <span>Analisis dengan AI</span>
              </button>
            </div>
          </section>
        )}

        {stage === 'analyzing' && (
          <section className="bg-card rounded-[2rem] p-10 sm:p-14 border border-border shadow-sm flex flex-col items-center justify-center text-center space-y-5 animate-scale-in">
            <div className="w-20 h-20 rounded-3xl bg-primary-pale/70 flex items-center justify-center shadow-soft">
              <BrandLogo variant="icon" animated className="w-14 h-14" />
            </div>
            <div className="flex items-center gap-1.5 h-6" aria-hidden="true">
              {[0, 120, 240, 120, 0].map((delay, idx) => (
                <span
                  key={idx}
                  className="w-1.5 h-5 rounded-full bg-primary animate-wave-bar"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
            <h2 className="text-lg font-bold text-foreground">
              AI sedang mendengarkan &amp; menilai ucapan Anda...
            </h2>
            <p className="text-sm text-muted-foreground max-w-md">
              Mengunggah rekaman, membuat transkrip Bahasa Indonesia, dan
              menyiapkan saran perbaikan. Proses ini biasanya memakan waktu
              5–20 detik.
            </p>
          </section>
        )}

        {stage === 'results' && result && (
          <div className="space-y-6 animate-fade-in">
            <div className="grid gap-6 md:grid-cols-5">
              <section className="md:col-span-2 bg-card rounded-[1.5rem] p-8 border border-border shadow-sm flex flex-col items-center justify-center text-center hover-lift animate-scale-in">
                <div className="w-28 h-28 rounded-full bg-primary shadow-glow animate-pop-in animate-glow-pulse flex items-center justify-center mb-4">
                  <span className="text-4xl font-bold text-primary-foreground">
                    {result.totalScore}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-foreground mb-1">
                  Hasil Latihan
                </h2>
                <p className="text-sm text-muted-foreground mb-3">
                  Durasi {formattedTime} · Skor Total
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-pale px-3 py-1 text-xs font-semibold text-accent">
                  +{result.earnedPoints} poin ditambahkan
                </span>
              </section>

              <section className="md:col-span-3 bg-card rounded-[1.5rem] p-6 border border-border shadow-sm flex flex-col justify-center">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h2 className="text-base font-bold text-foreground">
                    📊 Analisis AI
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-primary-pale px-3 py-1 text-xs font-semibold text-accent">
                      {result.metrics.wpm} kata/menit (WPM)
                    </span>
                    {typeof result.metrics.filler_rate_per_100_words ===
                      'number' && (
                      <span className="rounded-full bg-peach px-3 py-1 text-xs font-semibold text-foreground border border-primary-soft/50">
                        Filler: {result.metrics.filler_rate_per_100_words} / 100
                        kata
                      </span>
                    )}
                    {typeof result.metrics.non_lexical_per_min === 'number' && (
                      <span className="rounded-full bg-background px-3 py-1 text-xs font-medium text-muted-foreground border border-border">
                        Gumaman: {result.metrics.non_lexical_per_min}/menit
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {metricBars.map((metric, idx) => (
                    <div key={metric.label}>
                      <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                        <span className="text-foreground">{metric.label}</span>
                        <span className="text-accent font-semibold">
                          {metric.value}%
                        </span>
                      </div>
                      <div className="h-2.5 bg-primary-pale rounded-full overflow-hidden">
                        <div
                          className={`h-full bg-primary rounded-full bar-origin-left animate-bar-grow stagger-${idx + 1}`}
                          style={{ width: `${metric.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 pt-4 border-t border-border">
                  <p className="text-xs font-semibold text-foreground mb-2">
                    Kata Pengisi (Filler Words)
                  </p>
                  {result.metrics.filler_words.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {result.metrics.filler_words.map((word, idx) => (
                        <span
                          key={`${word}-${idx}`}
                          className="rounded-full bg-peach px-2.5 py-1 text-xs font-medium text-accent"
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
              </section>
            </div>

            <SyncedTranscript
              attemptId={result.attemptId}
              title={activePrompt.title}
              audioUrl={audioUrl}
              transcript={result.transcript}
              segments={result.metrics.transcript_segments}
              fillerWords={result.metrics.filler_words}
              fillerFindings={result.metrics.filler_findings}
            />

            <section className="bg-peach rounded-[1.5rem] p-6 border border-primary-soft/50">
              <h2 className="text-base font-bold text-foreground mb-2">
                💬 Ringkasan Umpan Balik
              </h2>
              <p className="text-sm text-foreground/85 leading-relaxed">
                {result.feedback}
              </p>
            </section>

            <div className="grid gap-6 md:grid-cols-2">
              <section className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
                <h2 className="text-base font-bold text-foreground mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-accent" />
                  <span>Kelebihan</span>
                </h2>
                <ul className="space-y-2 text-sm text-foreground/85">
                  {result.metrics.strengths.length > 0 ? (
                    result.metrics.strengths.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-accent font-bold">•</span>
                        <span>{item}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-muted-foreground">
                      Terus berlatih untuk melihat detail kelebihan Anda.
                    </li>
                  )}
                </ul>
              </section>

              <section className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
                <h2 className="text-base font-bold text-foreground mb-3">
                  💡 Saran Perbaikan
                </h2>
                <ul className="space-y-2 text-sm text-foreground/85">
                  {result.metrics.suggestions.length > 0 ? (
                    result.metrics.suggestions.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-accent font-bold">•</span>
                        <span>{item}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-muted-foreground">
                      Pertahankan konsistensi latihan Anda.
                    </li>
                  )}
                </ul>
              </section>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 h-12 rounded-full bg-card border border-border text-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:bg-peach/40 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Latihan Lagi</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="flex-1 h-12 rounded-full bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-light transition-colors"
              >
                Kembali ke Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
