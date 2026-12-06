import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  Captions,
  ChevronDown,
  ChevronUp,
  Download,
  Filter,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import type { FillerFinding, FillerPriority } from '../lib/practiceHistory';

export interface TranscriptSegment {
  start_sec: number;
  end_sec: number;
  text: string;
}

interface SyncedTranscriptProps {
  attemptId?: string;
  title?: string;
  audioUrl: string | null;
  transcript: string;
  segments: TranscriptSegment[];
  fillerWords: string[];
  fillerFindings?: FillerFinding[];
}

// Unambiguous Indonesian filler patterns (Categories 01–03 from the 213-candidate guide).
// Contextual words (jadi, terus, kayak, gitu, ya, mungkin, maksudnya) are intentionally
// excluded here and highlighted ONLY when verified in fillerFindings.
const BASE_STRONG_PATTERNS = [
  'e+\\s*m+',
  'euh+',
  'apa\\s+namanya(?:\\s+tadi)?',
  'saya\\s+lupa\\s+istilahnya',
  'maksudnya\\s+apa\\s+ya',
  'yang\\s+namanya\\s+itu',
  'istilahnya\\s+apa',
  'sebutannya\\s+apa',
  'siapa\\s+namanya',
  'bentar\\s+apa\\s+ya',
  'aduh\\s+apa\\s+ya',
  'bagaimana\\s+ya',
  'gimana\\s+ya',
  'semacam\\s+itu',
  'itu\\s+tadi',
  'itu\\s+lh?o',
  'ini\\s+lh?o',
  'siapa\\s+ya',
  'apa\\s+tadi',
  'apa\\s+gitu',
  'apa\\s+sih',
  'apa\\s+ya',
  'yang\\s+anu',
  'anu\\s+itu',
  'anu\\s+ya',
  'anu-anu',
  'anu+',
  'e{2,}h+',
  'eh{2,}',
  'u+m+',
  'u+h+',
  'a{2,}h*',
  'o{3,}',
  'h+m+',
  'e+r+',
  'm{2,}',
  'e+',
];

const NON_FILLER_SHORT_WORDS = new Set([
  'ya',
  'di',
  'ke',
  'ku',
  'mu',
  'si',
  'dan',
  'itu',
  'ini',
]);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanPhraseForPattern(raw: string): string | null {
  const cleaned = raw
    .replace(/\s*\(\s*\d+\s*x\s*\)$/i, '')
    .replace(/\s+x\s*\d+$/i, '')
    .replace(/[“”"']/g, '')
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '')
    .trim()
    .toLowerCase();

  if (!cleaned) return null;
  if (cleaned.length < 2 && cleaned !== 'e') return null;
  if (!cleaned.includes(' ') && NON_FILLER_SHORT_WORDS.has(cleaned)) {
    return null;
  }

  return escapeRegex(cleaned).replace(/\s+/g, '\\s+');
}

function sortPatternsLongestFirst(patterns: string[]): string[] {
  return Array.from(new Set(patterns)).sort((a, b) => {
    const aMulti = a.includes('\\s+') ? 1 : 0;
    const bMulti = b.includes('\\s+') ? 1 : 0;
    if (aMulti !== bMulti) return bMulti - aMulti;
    return b.length - a.length;
  });
}

interface CompiledHighlighter {
  combinedRegex: RegExp | null;
  strongExactRegex: RegExp | null;
  dismissedExactRegex: RegExp | null;
}

function compileHighlighter(
  strongExtra: string[],
  contextualExtra: string[],
  dismissedPhrases: string[]
): CompiledHighlighter {
  const strongPatterns = sortPatternsLongestFirst([
    ...BASE_STRONG_PATTERNS,
    ...strongExtra,
  ]);
  const contextualPatterns = sortPatternsLongestFirst(contextualExtra);
  const allPatterns = sortPatternsLongestFirst([
    ...strongPatterns,
    ...contextualPatterns,
  ]);

  const dismissedPatterns = sortPatternsLongestFirst(
    dismissedPhrases
      .map(cleanPhraseForPattern)
      .filter((item): item is string => Boolean(item))
  );

  return {
    combinedRegex:
      allPatterns.length > 0
        ? new RegExp(`\\b(${allPatterns.join('|')})\\b`, 'gi')
        : null,
    strongExactRegex:
      strongPatterns.length > 0
        ? new RegExp(`^(?:${strongPatterns.join('|')})$`, 'i')
        : null,
    dismissedExactRegex:
      dismissedPatterns.length > 0
        ? new RegExp(`^(?:${dismissedPatterns.join('|')})$`, 'i')
        : null,
  };
}

function getDismissStorageKey(attemptId?: string): string | null {
  return attemptId ? `noeeum.dismissedFillers.${attemptId}` : null;
}

function readDismissedKeys(attemptId?: string): Set<string> {
  const storageKey = getDismissStorageKey(attemptId);
  if (!storageKey) return new Set();
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // Ignore storage read errors.
  }
  return new Set();
}

function getFindingKey(finding: FillerFinding, index: number): string {
  return `${finding.start_sec.toFixed(1)}:${finding.normalized}:${index}`;
}

function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatExportTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const totalMs = Math.round(safe * 1000);
  const hours = Math.floor(totalMs / 3600000);
  const mins = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function buildTranscriptExportText(params: {
  title?: string;
  transcript: string;
  segments: TranscriptSegment[];
  fillerWords: string[];
  activeFindings: FillerFinding[];
}): string {
  const lines: string[] = [];

  if (params.title) {
    lines.push(`Judul: ${params.title}`);
    lines.push('');
  }

  if (params.segments.length > 0) {
    for (const seg of params.segments) {
      lines.push(
        `${formatExportTimestamp(seg.start_sec)} --> ${formatExportTimestamp(seg.end_sec)}`
      );
      lines.push(seg.text);
      lines.push('');
    }
  } else if (params.transcript.trim()) {
    lines.push(params.transcript.trim());
    lines.push('');
  }

  if (params.activeFindings.length > 0) {
    lines.push('--- Detail Temuan Disfluensi ---');
    for (const finding of params.activeFindings) {
      lines.push(
        `[${formatTimestamp(finding.start_sec)}] "${finding.text}" | ${finding.category} (${finding.priority}) - ${finding.reason}`
      );
    }
    lines.push('');
  } else if (params.fillerWords.length > 0) {
    lines.push(`Kata Pengisi: ${params.fillerWords.join(', ')}`);
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

function getPriorityMeta(priority: FillerPriority): {
  label: string;
  badgeClass: string;
} {
  switch (priority) {
    case 'tinggi':
      return {
        label: 'Prioritas Tinggi',
        badgeClass:
          'bg-destructive/15 text-destructive border border-destructive/30',
      };
    case 'sedang':
      return {
        label: 'Prioritas Sedang',
        badgeClass:
          'bg-destructive/10 text-destructive border border-destructive/20',
      };
    case 'kontekstual':
      return {
        label: 'Kontekstual',
        badgeClass: 'bg-primary-pale text-accent border border-primary-soft',
      };
    case 'struktural':
      return {
        label: 'Struktural',
        badgeClass: 'bg-peach text-foreground border border-primary-soft/60',
      };
  }
}

function renderHighlightedText(
  text: string,
  highlighter: CompiledHighlighter,
  variant: 'stage' | 'row'
) {
  if (!highlighter.combinedRegex) {
    return text;
  }

  const parts = text.split(highlighter.combinedRegex);

  const strongClass =
    variant === 'stage'
      ? 'inline-block rounded-md bg-destructive px-1.5 py-0.5 text-destructive-foreground font-bold mx-0.5'
      : 'inline-block rounded-md bg-destructive/15 text-destructive font-semibold px-1.5 py-0.5 border border-destructive/30 mx-0.5';

  const contextualClass =
    variant === 'stage'
      ? 'inline-block rounded-md bg-primary px-1.5 py-0.5 text-primary-foreground font-bold mx-0.5'
      : 'inline-block rounded-md bg-primary-pale text-accent font-semibold px-1.5 py-0.5 border border-primary-soft mx-0.5';

  return parts.map((part, idx) => {
    if (!part) return null;
    if (idx % 2 === 1) {
      if (highlighter.dismissedExactRegex?.test(part)) {
        return <Fragment key={idx}>{part}</Fragment>;
      }
      const isStrong = highlighter.strongExactRegex?.test(part) ?? false;
      return (
        <mark key={idx} className={isStrong ? strongClass : contextualClass}>
          {part}
        </mark>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function SyncedTranscript({
  attemptId,
  title,
  audioUrl,
  transcript,
  segments,
  fillerWords,
  fillerFindings,
}: SyncedTranscriptProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showFindings, setShowFindings] = useState(true);
  const [dismissedKeys, setDismissedKeys] = useState<Set<string>>(() =>
    readDismissedKeys(attemptId)
  );

  useEffect(() => {
    setDismissedKeys(readDismissedKeys(attemptId));
  }, [attemptId]);

  const persistDismissedKeys = (next: Set<string>) => {
    setDismissedKeys(next);
    const storageKey = getDismissStorageKey(attemptId);
    if (!storageKey) return;
    try {
      if (next.size === 0) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
      }
    } catch {
      // Ignore storage write errors.
    }
  };

  const indexedFindings = useMemo(() => {
    if (!Array.isArray(fillerFindings)) return null;
    return fillerFindings.map((finding, idx) => ({
      finding,
      key: getFindingKey(finding, idx),
    }));
  }, [fillerFindings]);

  const activeFindings = useMemo(() => {
    if (!indexedFindings) return [];
    return indexedFindings.filter((item) => !dismissedKeys.has(item.key));
  }, [indexedFindings, dismissedKeys]);

  const dismissedFindings = useMemo(() => {
    if (!indexedFindings) return [];
    return indexedFindings
      .filter((item) => dismissedKeys.has(item.key))
      .map((item) => item.finding);
  }, [indexedFindings, dismissedKeys]);

  // Global highlighter (used for raw transcript fallback or legacy attempts without fillerFindings)
  const globalHighlighter = useMemo(() => {
    if (!indexedFindings) {
      // Legacy fallback: highlight based on fillerWords array
      const legacyPatterns = fillerWords
        .map(cleanPhraseForPattern)
        .filter((item): item is string => Boolean(item));
      return compileHighlighter(legacyPatterns, [], []);
    }

    const strongExtra: string[] = [];
    const contextualExtra: string[] = [];

    for (const { finding } of activeFindings) {
      const pattern = cleanPhraseForPattern(finding.text);
      if (!pattern) continue;
      if (finding.priority === 'tinggi' || finding.priority === 'sedang') {
        strongExtra.push(pattern);
      } else {
        contextualExtra.push(pattern);
      }
    }

    return compileHighlighter(
      strongExtra,
      contextualExtra,
      dismissedFindings.map((f) => f.text)
    );
  }, [indexedFindings, activeFindings, dismissedFindings, fillerWords]);

  // Per-segment highlighters so contextual words (e.g. "jadi", "mungkin") and manual
  // dismissals only affect the timestamp window where they actually occurred.
  const segmentHighlighters = useMemo(() => {
    if (!indexedFindings || segments.length === 0) {
      return segments.map(() => globalHighlighter);
    }

    return segments.map((seg) => {
      const windowStart = seg.start_sec - 2.5;
      const windowEnd = Math.max(seg.end_sec, seg.start_sec + 3) + 2.5;

      const strongExtra: string[] = [];
      const contextualExtra: string[] = [];

      for (const { finding } of activeFindings) {
        const pattern = cleanPhraseForPattern(finding.text);
        if (!pattern) continue;

        if (finding.priority === 'tinggi' || finding.priority === 'sedang') {
          strongExtra.push(pattern);
        } else if (
          finding.start_sec >= windowStart &&
          finding.start_sec <= windowEnd
        ) {
          contextualExtra.push(pattern);
        }
      }

      const localDismissed = dismissedFindings
        .filter(
          (f) => f.start_sec >= windowStart && f.start_sec <= windowEnd
        )
        .map((f) => f.text);

      return compileHighlighter(strongExtra, contextualExtra, localDismissed);
    });
  }, [
    indexedFindings,
    segments,
    activeFindings,
    dismissedFindings,
    globalHighlighter,
  ]);

  const activeIndex = useMemo(() => {
    if (segments.length === 0) return -1;
    if (!isPlaying && currentTime === 0) return -1;

    const exactIdx = segments.findIndex(
      (seg) => currentTime >= seg.start_sec && currentTime < seg.end_sec
    );
    if (exactIdx !== -1) return exactIdx;

    let fallbackIdx = -1;
    for (let i = 0; i < segments.length; i += 1) {
      if (segments[i].start_sec <= currentTime) {
        fallbackIdx = i;
      }
    }
    return fallbackIdx;
  }, [segments, currentTime, isPlaying]);

  const activeSegment = activeIndex >= 0 ? segments[activeIndex] : null;
  const activeStageHighlighter =
    activeIndex >= 0
      ? (segmentHighlighters[activeIndex] ?? globalHighlighter)
      : globalHighlighter;

  const handleSeekTo = (startSec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = startSec;
    setCurrentTime(startSec);
    audio.play().catch(() => {
      // Ignore autoplay blocks; currentTime is still updated for user control.
    });
  };

  const handleDismissFinding = (key: string) => {
    const next = new Set(dismissedKeys);
    next.add(key);
    persistDismissedKeys(next);
  };

  const handleRestoreDismissed = () => {
    persistDismissedKeys(new Set());
  };

  const canDownloadTranscript =
    segments.length > 0 || transcript.trim().length > 0;

  const handleDownloadTranscript = () => {
    if (!canDownloadTranscript) return;

    const content = buildTranscriptExportText({
      title,
      transcript,
      segments,
      fillerWords,
      activeFindings: activeFindings.map((item) => item.finding),
    });

    const slug = (title || 'transkrip')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `noeeum-${slug || 'transkrip'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasFindingsPanel =
    indexedFindings !== null &&
    (activeFindings.length > 0 || dismissedKeys.size > 0);

  return (
    <section className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <Captions className="w-5 h-5 text-accent" />
          <span>Rekaman &amp; Transkrip Sinkron</span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {segments.length > 0
              ? `${segments.length} segmen subtitle`
              : 'Transkrip mentah'}
          </span>
          {canDownloadTranscript && (
            <button
              type="button"
              onClick={handleDownloadTranscript}
              className="inline-flex items-center gap-1.5 rounded-full bg-background border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary-soft hover:bg-peach/40 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-accent" />
              <span>Unduh Transkrip (.txt)</span>
            </button>
          )}
        </div>
      </div>

      {audioUrl && (
        <audio
          ref={audioRef}
          controls
          src={audioUrl}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onSeeked={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          className="w-full"
        />
      )}

      {segments.length > 0 ? (
        <>
          <div
            aria-live="polite"
            className="rounded-2xl bg-foreground text-background px-5 py-4 min-h-[5rem] flex flex-col items-center justify-center text-center shadow-sm"
          >
            {activeSegment ? (
              <div key={activeIndex} className="animate-fade-in">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-background/65 mb-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-primary animate-pulse" />
                  <span>
                    {formatTimestamp(activeSegment.start_sec)} –{' '}
                    {formatTimestamp(activeSegment.end_sec)}
                  </span>
                </span>
                <p className="text-base sm:text-lg font-semibold leading-snug tracking-tight">
                  {renderHighlightedText(
                    activeSegment.text,
                    activeStageHighlighter,
                    'stage'
                  )}
                </p>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-background/70">
                Tekan Play atau klik baris transkrip di bawah untuk melihat
                subtitle sinkron
              </p>
            )}
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            <span className="text-destructive font-semibold">Merah</span> =
            filler utama (ee, euh, umm, anu, apa namanya) ·{' '}
            <span className="text-accent font-semibold">Oranye</span> = filler
            kontekstual/pola · Klik baris untuk memutar
          </p>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {segments.map((segment, idx) => {
              const isActive = idx === activeIndex;
              const rowHighlighter =
                segmentHighlighters[idx] ?? globalHighlighter;
              return (
                <button
                  key={`${segment.start_sec}-${idx}`}
                  type="button"
                  onClick={() => handleSeekTo(segment.start_sec)}
                  className={`w-full text-left rounded-2xl px-4 py-3 border transition-colors flex items-start gap-3 ${
                    isActive
                      ? 'bg-primary-pale/70 border-primary shadow-sm'
                      : 'bg-background border-border hover:border-primary-soft hover:bg-peach/30'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-1 rounded-lg shrink-0 mt-0.5 ${
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <Play className="w-3 h-3" />
                    <span>{formatTimestamp(segment.start_sec)}</span>
                  </span>
                  <span className="text-sm text-foreground leading-relaxed">
                    {renderHighlightedText(segment.text, rowHighlighter, 'row')}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground leading-relaxed">
            <span className="text-destructive font-semibold">Merah</span> =
            filler utama (ee, euh, umm, anu) ·{' '}
            <span className="text-accent font-semibold">Oranye</span> = filler
            kontekstual/pola
          </p>
          <p className="text-sm text-foreground/85 leading-relaxed bg-background rounded-2xl p-4 border border-border">
            {transcript
              ? renderHighlightedText(transcript, globalHighlighter, 'row')
              : '(Transkrip tidak tersedia)'}
          </p>
        </div>
      )}

      {hasFindingsPanel && (
        <div className="pt-3 border-t border-border space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              aria-expanded={showFindings}
              onClick={() => setShowFindings((prev) => !prev)}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-foreground hover:text-accent transition-colors"
            >
              <Filter className="w-4 h-4 text-accent" />
              <span>
                Detail Temuan Disfluensi ({activeFindings.length})
              </span>
              {showFindings ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>

            {dismissedKeys.size > 0 && (
              <button
                type="button"
                onClick={handleRestoreDismissed}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  Pulihkan {dismissedKeys.size} temuan yang diabaikan
                </span>
              </button>
            )}
          </div>

          {showFindings && (
            <>
              {activeFindings.length > 0 ? (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {activeFindings.map(({ finding, key }) => {
                    const meta = getPriorityMeta(finding.priority);
                    return (
                      <div
                        key={key}
                        className="rounded-2xl bg-background border border-border px-3.5 py-2.5 flex flex-wrap items-start justify-between gap-2 text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          {audioUrl ? (
                            <button
                              type="button"
                              onClick={() => handleSeekTo(finding.start_sec)}
                              title="Putar bagian ini"
                              className="inline-flex items-center gap-1 font-mono font-semibold px-2 py-1 rounded-lg bg-muted text-foreground hover:bg-primary hover:text-primary-foreground transition-colors shrink-0"
                            >
                              <Play className="w-3 h-3" />
                              <span>{formatTimestamp(finding.start_sec)}</span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center font-mono font-semibold px-2 py-1 rounded-lg bg-muted text-muted-foreground shrink-0">
                              {formatTimestamp(finding.start_sec)}
                            </span>
                          )}

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-foreground text-xs sm:text-sm">
                                “{finding.text}”
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                {finding.category}
                              </span>
                              {finding.confidence === 'sedang' && (
                                <span className="rounded-full bg-peach px-2 py-0.5 text-[10px] font-medium text-accent">
                                  Perlu tinjau
                                </span>
                              )}
                            </div>
                            {finding.reason && (
                              <p className="text-muted-foreground leading-snug">
                                {finding.reason}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDismissFinding(key)}
                          aria-label={`Abaikan temuan ${finding.text}`}
                          title="Tandai bukan filler (abaikan)"
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                        >
                          <X className="w-3 h-3" />
                          <span>Abaikan</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground bg-background rounded-2xl px-4 py-3 border border-border">
                  Semua temuan pada sesi ini telah Anda tandai sebagai bukan
                  filler.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
