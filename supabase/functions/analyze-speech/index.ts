import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function resolveMimeType(blobType: string, audioPath: string): string {
  const cleaned = blobType.split(';')[0].trim().toLowerCase();
  if (cleaned.startsWith('audio/')) {
    return cleaned;
  }
  const lowerPath = audioPath.toLowerCase();
  if (lowerPath.endsWith('.mp4') || lowerPath.endsWith('.m4a')) {
    return 'audio/mp4';
  }
  if (lowerPath.endsWith('.ogg')) return 'audio/ogg';
  if (lowerPath.endsWith('.wav')) return 'audio/wav';
  if (lowerPath.endsWith('.mp3')) return 'audio/mpeg';
  return 'audio/webm';
}

function clampScore(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function clampNonNegativeInt(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.round(num));
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
}

function countTranscriptWords(text: string): number {
  const cleaned = text.replace(/\(.*?\)/g, ' ').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

// =========================================================
// INDONESIAN SPEECH FILLER DETECTION ENGINE (10 CATEGORIES)
// =========================================================
type FillerPriority = 'tinggi' | 'sedang' | 'kontekstual' | 'struktural';

interface FillerFinding {
  text: string;
  normalized: string;
  category: string;
  priority: FillerPriority;
  start_sec: number;
  confidence: 'tinggi' | 'sedang';
  reason: string;
}

interface TranscriptSegment {
  start_sec: number;
  end_sec: number;
  text: string;
}

const VALID_PRIORITIES = new Set<FillerPriority>([
  'tinggi',
  'sedang',
  'kontekstual',
  'struktural',
]);

// Valid Indonesian plural/lexical reduplications that must NOT be flagged
// as stuttering even if ASR omits the hyphen.
const VALID_REDUPLICATION_ROOTS = new Set([
  'anak',
  'buku',
  'orang',
  'teman',
  'bapak',
  'ibu',
  'saudara',
  'rekan',
  'rata',
  'kira',
  'tiba',
  'sama',
  'hati',
  'masing',
  'pelan',
  'benar',
  'betul',
  'kali',
  'hari',
  'jalan',
  'macam',
  'ragam',
  'lain',
  'awal',
  'akhir',
  'kecil',
  'besar',
  'sedikit',
  'banyak',
  'satu',
  'dua',
  'tiga',
  'poin',
  'hal',
  'data',
  'langkah',
  'bagian',
  'faktor',
  'nilai',
  'ide',
  'masalah',
  'solusi',
]);

export function normalizeFillerToken(rawToken: string): string {
  const token = rawToken
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:“”"']/g, '')
    .replace(/\s+/g, ' ');

  if (!token) return '';
  if (/^(?:e+\s*m+|m{2,})$/.test(token)) return 'emm';
  if (/^euh+$/.test(token)) return 'euh';
  if (/^e+$/.test(token)) return 'eee';
  if (/^(?:e{2,}h+|eh+)$/.test(token)) return 'eh';
  if (/^um+$/.test(token)) return 'umm';
  if (/^uh+$/.test(token)) return 'uhh';
  if (/^hm+$/.test(token)) return 'hmm';
  if (/^a+h+$/.test(token)) return 'ah';
  if (/^(?:oh{2,}|o{3,})$/.test(token)) return 'ooo';
  if (/^er+$/.test(token)) return 'err';
  if (/^anu+$/.test(token)) return 'anu';

  // Collapse elongated trailing characters on stretched words (e.g. "jadiii" -> "jadi")
  return token.replace(/([a-z])\1{2,}$/g, '$1');
}

interface DictionaryRule {
  regex: RegExp;
  category: string;
  priority: FillerPriority;
  reason: string;
}

// Unambiguous Layer 4 dictionary patterns (Tinggi & Sedang multi-word signals).
// Contextual single words ("jadi", "ya", "mungkin", "kayak", etc.) are intentionally
// left to Pass 2's Context Filter so valid Indonesian usage is NEVER auto-punished.
const UNAMBIGUOUS_DICTIONARY_RULES: DictionaryRule[] = [
  {
    regex:
      /\b(e+\s*m+|euh+|e{2,}h+|eh{2,}|u+m+|u+h+|h+m+|e+r+|m{2,}|a{2,}h*|o{3,}|e+)\b/gi,
    category: '01 Suara Jeda',
    priority: 'tinggi',
    reason: 'Bunyi jeda atau gumaman spontan saat berpikir',
  },
  {
    regex:
      /\b(anu-anu|anu\s+ya|anu\s+itu|yang\s+anu|anuuu+|anu)\b/gi,
    category: '02 Placeholder',
    priority: 'tinggi',
    reason: 'Kata placeholder penunda istilah yang belum ditemukan',
  },
  {
    regex:
      /\b(maksudnya\s+apa\s+ya|yang\s+namanya\s+itu|bagaimana\s+ya|gimana\s+ya|apa\s+gitu|apa\s+sih|apa\s+ya)\b/gi,
    category: '02 Placeholder',
    priority: 'sedang',
    reason: 'Ungkapan pencari kata di tengah penyampaian',
  },
  {
    regex:
      /\b(saya\s+lupa\s+istilahnya|sebentar\s+apa\s+tadi|apa\s+namanya\s+tadi|ya\s+ampun,?\s+apa\s+ya|aduh,?\s+apa\s+ya|bentar\s+apa\s+ya|istilahnya\s+apa|sebutannya\s+apa|siapa\s+namanya|apa\s+namanya|apa\s+tadi|tadi\s+apa|itu\s+lho|itu\s+loh|ini\s+lho|ini\s+loh)\b/gi,
    category: '03 Kehilangan Alur',
    priority: 'sedang',
    reason: 'Ekspresi membeli waktu saat lupa istilah atau alur',
  },
];

function scanSegmentsProgrammatically(
  segments: TranscriptSegment[],
  fallbackTranscript: string
): FillerFinding[] {
  const sourceSegments: TranscriptSegment[] =
    segments.length > 0
      ? segments
      : fallbackTranscript
        ? [{ start_sec: 0, end_sec: 0, text: fallbackTranscript }]
        : [];

  const findings: FillerFinding[] = [];

  for (const seg of sourceSegments) {
    for (const rule of UNAMBIGUOUS_DICTIONARY_RULES) {
      rule.regex.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = rule.regex.exec(seg.text)) !== null) {
        const rawText = match[0].trim();
        const normalized = normalizeFillerToken(rawText);
        if (!normalized) continue;
        findings.push({
          text: rawText,
          normalized,
          category: rule.category,
          priority: rule.priority,
          start_sec: seg.start_sec,
          confidence: 'tinggi',
          reason: rule.reason,
        });
      }
    }

    // Layer 5: Adjacent word repetition (Kategori 04), skipping hyphenated words
    // and valid Indonesian reduplication roots.
    const repetitionRegex = /\b([a-zA-Z]{2,})\s*(?:,\s*|\s+)\1\b/gi;
    let repMatch: RegExpExecArray | null;
    while ((repMatch = repetitionRegex.exec(seg.text)) !== null) {
      const fullMatch = repMatch[0].trim();
      const word = repMatch[1].toLowerCase();

      // Skip if preceded or followed immediately by a hyphen (true reduplication like "buku-buku")
      const beforeChar = seg.text[repMatch.index - 1] ?? '';
      const afterChar = seg.text[repMatch.index + fullMatch.length] ?? '';
      if (beforeChar === '-' || afterChar === '-') continue;
      if (VALID_REDUPLICATION_ROOTS.has(word)) continue;
      // Skip vocal fillers already caught by Kategori 01
      if (/^(?:e+|m+|em+|um+|uh+|hm+|eh+|ah+)$/.test(word)) continue;

      findings.push({
        text: fullMatch,
        normalized: `${word}, ${word}`,
        category: '04 Pengulangan Kata',
        priority: 'sedang',
        start_sec: seg.start_sec,
        confidence: 'sedang',
        reason: 'Pengulangan kata berdekatan karena tersendat',
      });
    }
  }

  return findings;
}

function parseAiVerifiedFindings(
  raw: unknown,
  maxDuration: number
): FillerFinding[] {
  if (!Array.isArray(raw)) return [];
  const cap = maxDuration > 0 ? maxDuration : 600;
  const parsedFindings: FillerFinding[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const text = typeof rec.text === 'string' ? rec.text.trim() : '';
    if (!text) continue;

    const category =
      typeof rec.category === 'string' && rec.category.trim()
        ? rec.category.trim()
        : '01 Suara Jeda';

    const rawPriority =
      typeof rec.priority === 'string'
        ? (rec.priority.trim().toLowerCase() as FillerPriority)
        : 'kontekstual';
    const priority: FillerPriority = VALID_PRIORITIES.has(rawPriority)
      ? rawPriority
      : 'kontekstual';

    const rawStart = Number(rec.start_sec);
    const startSec = Number.isFinite(rawStart)
      ? roundTenth(Math.max(0, Math.min(cap, rawStart)))
      : 0;

    const confidence =
      rec.confidence === 'tinggi' ? 'tinggi' : ('sedang' as const);

    const reason =
      typeof rec.reason === 'string' && rec.reason.trim()
        ? rec.reason.trim()
        : 'Mengisi jeda dan mengganggu kelancaran alur';

    const normalized = normalizeFillerToken(text) || text.toLowerCase();

    parsedFindings.push({
      text,
      normalized,
      category,
      priority,
      start_sec: startSec,
      confidence,
      reason,
    });
  }

  return parsedFindings;
}

function mergeAndDeduplicateFindings(
  programmatic: FillerFinding[],
  aiVerified: FillerFinding[]
): FillerFinding[] {
  const combined: FillerFinding[] = [...programmatic];

  for (const candidate of aiVerified) {
    const isDuplicate = combined.some(
      (existing) =>
        existing.normalized === candidate.normalized &&
        Math.abs(existing.start_sec - candidate.start_sec) <= 3.5
    );
    if (!isDuplicate) {
      combined.push(candidate);
    }
  }

  return combined.sort((a, b) => a.start_sec - b.start_sec);
}

function summarizeFindingsToPills(findings: FillerFinding[]): string[] {
  const counts = new Map<string, number>();
  for (const f of findings) {
    const key = f.normalized || f.text.toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => `${key} (${count}x)`);
}

function computeWeightedFillerUnits(findings: FillerFinding[]): number {
  const selfCorrectionCount = findings.filter((f) =>
    f.category.startsWith('06')
  ).length;

  let weighted = 0;
  for (const f of findings) {
    // Page 8 & 14 rule: do NOT penalize a single clarifying self-correction!
    if (f.category.startsWith('06') && selfCorrectionCount <= 1) {
      continue;
    }

    switch (f.priority) {
      case 'tinggi':
        weighted += 1.0;
        break;
      case 'sedang':
        weighted += 0.7;
        break;
      case 'kontekstual':
        weighted += 0.45;
        break;
      case 'struktural':
        weighted += 0.3;
        break;
    }
  }

  return weighted;
}

function toTranscriptSegments(
  value: unknown,
  maxDuration: number
): TranscriptSegment[] {
  if (!Array.isArray(value)) return [];
  const cap = maxDuration > 0 ? maxDuration : 600;
  const segments: TranscriptSegment[] = [];

  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const text = typeof record.text === 'string' ? record.text.trim() : '';
    if (!text) continue;

    const rawStart = Number(record.start_sec);
    const rawEnd = Number(record.end_sec);
    if (!Number.isFinite(rawStart) || !Number.isFinite(rawEnd)) continue;

    const startSec = roundTenth(Math.max(0, Math.min(cap, rawStart)));
    const endSec = roundTenth(
      Math.max(startSec, Math.min(cap, Math.max(rawEnd, startSec)))
    );

    segments.push({
      start_sec: startSec,
      end_sec: endSec,
      text,
    });
  }

  return segments.sort((a, b) => a.start_sec - b.start_sec);
}

async function callGeminiJson(
  endpoint: string,
  parts: unknown[],
  responseSchema: Record<string, unknown>,
  temperature: number
): Promise<Record<string, unknown>> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
        responseSchema,
      },
    }),
  });

  const json = (await res.json()) as {
    error?: { message?: string };
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  if (!res.ok) {
    throw new Error(
      json.error?.message || `Gemini API mengembalikan status ${res.status}.`
    );
  }

  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!rawText) {
    throw new Error('Gemini tidak mengembalikan hasil analisis.');
  }

  const cleanedText = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  return JSON.parse(cleanedText) as Record<string, unknown>;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode harus POST.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY') ?? '';

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse(
      { error: 'Konfigurasi internal Supabase Edge Function belum lengkap.' },
      500
    );
  }

  if (!geminiApiKey) {
    return jsonResponse(
      {
        error:
          'GEMINI_API_KEY belum diatur di Supabase Edge Function Secrets.',
      },
      500
    );
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Header Authorization diperlukan.' }, 401);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: 'Sesi tidak valid atau telah berakhir.' }, 401);
  }

  let attemptId = '';
  try {
    const body = (await req.json()) as { attemptId?: unknown };
    attemptId = typeof body?.attemptId === 'string' ? body.attemptId.trim() : '';
  } catch {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  if (!attemptId) {
    return jsonResponse({ error: 'attemptId wajib diisi.' }, 400);
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey);

  try {
    const { data: attempt, error: fetchError } = await adminClient
      .from('practice_attempts')
      .select(
        'id, user_id, topic_id, topic_title, prompt, plan_session_id, duration_seconds, audio_path, status'
      )
      .eq('id', attemptId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (fetchError) {
      throw new Error('Gagal membaca data latihan: ' + fetchError.message);
    }

    if (
      !attempt ||
      !attempt.audio_path ||
      !attempt.audio_path.startsWith(`${user.id}/`)
    ) {
      return jsonResponse(
        { error: 'Data rekaman latihan tidak ditemukan.' },
        404
      );
    }

    await adminClient
      .from('practice_attempts')
      .update({ status: 'processing' })
      .eq('id', attempt.id)
      .eq('user_id', user.id);

    const { data: audioBlob, error: downloadError } = await adminClient.storage
      .from('recordings')
      .download(attempt.audio_path);

    if (downloadError || !audioBlob) {
      throw new Error(
        'Gagal mengunduh file rekaman audio: ' +
          (downloadError?.message ?? 'File kosong')
      );
    }

    const arrayBuffer = await audioBlob.arrayBuffer();
    const base64Audio = uint8ArrayToBase64(new Uint8Array(arrayBuffer));
    const mimeType = resolveMimeType(audioBlob.type, attempt.audio_path);

    const geminiModel =
      Deno.env.get('GEMINI_MODEL')?.trim() || 'gemini-3.5-flash-lite';
    const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`;

    const audioPart = {
      inline_data: {
        mime_type: mimeType,
        data: base64Audio,
      },
    };

    const maxDur = attempt.duration_seconds ?? 180;

    // =========================================================
    // LAYER 1 & 2 (PASS 1): Verbatim Disfluency ASR + Timestamps
    // =========================================================
    const transcriptionPrompt = [
      'Anda adalah mesin transkripsi akustik verbatim Bahasa Indonesia untuk diagnostik disfluensi public speaking.',
      'Tugas satu-satunya Anda adalah menulis ulang SETIAP bunyi ucapan, suara jeda, gumaman, placeholder, pengulangan kata, sentence restart, dan filler campur kode persis sesuai bunyi mentah di audio.',
      `Durasi audio: ${attempt.duration_seconds ?? 0} detik.`,
      '',
      'ATURAN WAJIB (SANGAT KETAT):',
      '1. DILARANG MERAPIKAN ATAU MEMBERSIHKAN KALIMAT! Jangan pernah menghapus bunyi jeda yang terdengar di audio.',
      '2. Tulis semua suara jeda dan gumaman (Kategori 01) persis di posisinya:',
      '   - Vokal jeda: "ee", "eee", "eeee", "eh", "euh", "euhh"',
      '   - Gumaman bibir/tenggorokan: "em", "emm", "mm", "mmm", "um", "umm", "uh", "uhh", "hm", "hmm", "ah", "aah", "oh", "ooo"',
      '   (Jangan menulis satu huruf "E" terpisah dari "mm"; jika terdengar gumaman sambung tulis "emm").',
      '3. Tulis semua placeholder & ekspresi lupa apa adanya: "anu", "anuuu", "apa ya", "gimana ya", "apa tadi", "apa namanya", "itu lho", "bentar apa ya".',
      '4. Tulis pengulangan kata tersendat ("jadi, jadi", "saya, saya"), pengulangan awal kalimat ("kami akan... kami ingin..."), koreksi diri ("eh bukan", "maksud saya"), partikel santai ("kayak", "gitu", "kan", "sih", "dong", "lho"), serta filler Inggris ("basically", "literally", "like", "you know", "I mean").',
      '5. Pecah transkrip menjadi segmen-segmen pendek bergaya subtitle (2–5 detik per segmen) dengan start_sec dan end_sec (angka detik desimal) dari awal sampai akhir, dengan seluruh filler tetap tertulis di setiap text segmen.',
      '6. Hanya jika audio benar-benar sunyi tanpa ucapan sama sekali, tulis "(Tidak ada suara terdengar)".',
    ].join('\n');

    const pass1Schema = {
      type: 'OBJECT',
      properties: {
        transcript: { type: 'STRING' },
        transcript_segments: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              start_sec: { type: 'NUMBER' },
              end_sec: { type: 'NUMBER' },
              text: { type: 'STRING' },
            },
            required: ['start_sec', 'end_sec', 'text'],
          },
        },
      },
      required: ['transcript', 'transcript_segments'],
    };

    const pass1Parsed = await callGeminiJson(
      geminiEndpoint,
      [{ text: transcriptionPrompt }, audioPart],
      pass1Schema,
      0.1
    );

    const transcriptSegments = toTranscriptSegments(
      pass1Parsed.transcript_segments,
      maxDur
    );
    const rawTranscript =
      typeof pass1Parsed.transcript === 'string'
        ? pass1Parsed.transcript.trim()
        : '';
    const transcript =
      rawTranscript ||
      transcriptSegments.map((segment) => segment.text).join(' ');

    // =========================================================
    // LAYER 3, 4 & 5: Programmatic Normalization, Dictionary & Stutters
    // =========================================================
    const programmaticFindings = scanSegmentsProgrammatically(
      transcriptSegments,
      transcript
    );

    // =========================================================
    // LAYER 6 (PASS 2): Audio Cross-Check + 10-Category Context Filter + Rubric
    // =========================================================
    const segmentsContext = transcriptSegments
      .map((s) => `[${s.start_sec}s-${s.end_sec}s] ${s.text}`)
      .join('\n');

    const evaluationPrompt = [
      'Anda adalah pemindai disfluensi Bahasa Indonesia & pelatih public speaking AI bernama NOEEUM.',
      'Cocokkan REKAMAN AUDIO ASLI dengan segmen transkrip di bawah menggunakan Panduan 10 Kategori Disfluensi Bahasa Indonesia.',
      `Topik latihan: ${attempt.topic_title}`,
      `Instruksi topik: ${attempt.prompt ?? '-'}`,
      `Durasi rekaman: ${attempt.duration_seconds ?? 0} detik`,
      '',
      'Segmen transkrip ber-timestamp:',
      segmentsContext || transcript,
      '',
      'PANDUAN 10 KATEGORI & FILTER KONTEKS (WAJIB DIIKUTI):',
      '- PRINSIP UTAMA: JANGAN menandai semua kemunculan kata "jadi", "nah", "ya", "mungkin", "menurut saya", "eh", "ah", "oh", atau "maksud saya" sebagai kesalahan bila memiliki fungsi makna/transisi yang sah!',
      '  * Contoh SAH (JANGAN ditandai): "Jadi, langkah pertama adalah mengumpulkan data." / "Menurut saya, strategi ini perlu diuji." / "Bukan 15 persen, maksud saya 50 persen." (koreksi akurat 1 kali jangan dihukum!).',
      '  * Contoh FILLER (TANDAI di verified_findings): "Jadi, eee, langkah pertama, jadi, kita..." / "Menurut saya, mungkin ya, kayaknya strategi ini, apa ya..." / "Kami akan... kami ingin... kami, anu, akan mencoba...".',
      '- Periksa AUDIO ASLI juga: jika ada bunyi jeda ("eee", "euh", "umm", "hmm", "emm") di audio yang terlewat di teks transkrip, tetap masukkan ke verified_findings dengan start_sec yang sesuai!',
      '- Gunakan label category persis salah satu dari 10 kategori ini:',
      '  "01 Suara Jeda" (priority: tinggi) -> e, eh (jeda), ee, eee, em, emm, euh, uh, um, umm, hm, hmm, mm, ah/oh/ooo (jeda)',
      '  "02 Placeholder" (priority: tinggi/sedang) -> anu, anu ya, apa ya, apa sih, gimana ya, yang anu, semacam itu, apa gitu',
      '  "03 Kehilangan Alur" (priority: sedang) -> apa tadi, apa namanya, itu lho/loh, siapa ya, istilahnya apa, bentar apa ya',
      '  "04 Pengulangan Kata" (priority: sedang) -> kata terucap berulang karena tersendat ("saya, saya", "jadi, jadi"), BUKAN reduplikasi sah ("buku-buku")',
      '  "05 Sentence Restart" (priority: struktural) -> mengulang/mengubah awal kalimat yang memutus alur',
      '  "06 Koreksi Diri" (priority: struktural) -> HANYA tandai jika koreksi berulang-ulang dan mengganggu alur',
      '  "07 Kata Penghubung Berlebih" (priority: kontekstual) -> jadi, nah, terus, oke jadi, intinya HANYA jika diulang berlebihan di hampir tiap kalimat tanpa fungsi transisi',
      '  "08 Ungkapan Ragu" (priority: kontekstual) -> mungkin ya, kayaknya, sepertinya, kalau nggak salah, bisa dibilang HANYA jika bertumpuk/melemahkan pernyataan tanpa alasan',
      '  "09 Partikel Santai" (priority: kontekstual) -> kayak, gitu, gitu loh, kan, sih, nih, dong, lho, kok HANYA jika berlebihan atau tidak sesuai konteks formal topik',
      '  "10 Campur Kode" (priority: kontekstual) -> basically, actually, literally, like, so, well, you know, I mean, kind of, sort of, to be honest HANYA jika pengisi jeda yang bisa dihapus tanpa mengubah makna (bukan istilah teknis)',
      '',
      'RUBRIK SKOR KETAT (0–100) untuk relevansi_struktur, intonasi, tempo, artikulasi, kejelasan (DILARANG selalu memberi angka rata-rata aman seperti 75!):',
      '- 0–25: Hening, bergumam tidak jelas, asal bicara, tidak nyambung dengan topik, atau macet parah.',
      '- 26–49: Sangat pendek, sangat monoton/datar, artikulasi kurang jelas, alur kacau, atau penuh filler berat.',
      '- 50–69: Cukup terdengar & agak sesuai topik, tetapi datar/terburu-buru/lambat, struktur belum rapi, atau cukup banyak filler.',
      '- 70–84: Baik, jelas, sesuai topik, tempo terjaga, struktur pembukaan–isi–penutup terasa, sedikit filler.',
      '- 85–100: Sangat baik/profesional, percaya diri, intonasi hidup & variatif, artikulasi jernih, struktur tajam, nyaris tanpa filler mengganggu.',
    ].join('\n');

    const pass2Schema = {
      type: 'OBJECT',
      properties: {
        verified_findings: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              text: { type: 'STRING' },
              category: { type: 'STRING' },
              priority: {
                type: 'STRING',
                enum: ['tinggi', 'sedang', 'kontekstual', 'struktural'],
              },
              start_sec: { type: 'NUMBER' },
              confidence: {
                type: 'STRING',
                enum: ['tinggi', 'sedang'],
              },
              reason: { type: 'STRING' },
            },
            required: [
              'text',
              'category',
              'priority',
              'start_sec',
              'confidence',
              'reason',
            ],
          },
        },
        strengths: {
          type: 'ARRAY',
          items: { type: 'STRING' },
        },
        suggestions: {
          type: 'ARRAY',
          items: { type: 'STRING' },
        },
        summary_feedback: { type: 'STRING' },
        relevansi_struktur: { type: 'INTEGER' },
        intonasi: { type: 'INTEGER' },
        tempo: { type: 'INTEGER' },
        artikulasi: { type: 'INTEGER' },
        kejelasan: { type: 'INTEGER' },
        wpm: { type: 'INTEGER' },
      },
      required: [
        'verified_findings',
        'strengths',
        'suggestions',
        'summary_feedback',
        'relevansi_struktur',
        'intonasi',
        'tempo',
        'artikulasi',
        'kejelasan',
        'wpm',
      ],
    };

    const pass2Parsed = await callGeminiJson(
      geminiEndpoint,
      [{ text: evaluationPrompt }, audioPart],
      pass2Schema,
      0.3
    );

    // =========================================================
    // LAYER 7: Reconciliation + Page 13 Metrics + Weighted Scoring
    // =========================================================
    const aiFindings = parseAiVerifiedFindings(
      pass2Parsed.verified_findings,
      maxDur
    );
    const fillerFindings = mergeAndDeduplicateFindings(
      programmaticFindings,
      aiFindings
    );
    const fillerWords = summarizeFindingsToPills(fillerFindings);

    const summaryFeedback =
      typeof pass2Parsed.summary_feedback === 'string'
        ? pass2Parsed.summary_feedback.trim()
        : '';

    const wordCount = countTranscriptWords(transcript);
    const isSilent =
      wordCount === 0 ||
      /(tidak ada suara|audio hening|hanya keheningan|suara tidak terdengar)/i.test(
        transcript
      );

    const durationSec = attempt.duration_seconds ?? 0;
    const realWpm = isSilent
      ? 0
      : durationSec >= 3 && wordCount > 0
        ? Math.round((wordCount / durationSec) * 60)
        : clampNonNegativeInt(pass2Parsed.wpm);

    // Page 13 Formula: Filler rate per 100 words & non-lexical sounds per minute
    const fillerRatePer100Words =
      !isSilent && wordCount > 0
        ? roundTenth((fillerFindings.length / wordCount) * 100)
        : 0;

    const nonLexicalCount = fillerFindings.filter((f) =>
      f.category.startsWith('01')
    ).length;
    const nonLexicalPerMin = isSilent
      ? 0
      : durationSec >= 5
        ? roundTenth(nonLexicalCount / (durationSec / 60))
        : nonLexicalCount;

    let relevansiStruktur = clampScore(pass2Parsed.relevansi_struktur);
    let intonasi = clampScore(pass2Parsed.intonasi);
    let tempo = clampScore(pass2Parsed.tempo);
    let artikulasi = clampScore(pass2Parsed.artikulasi);
    let kejelasan = clampScore(pass2Parsed.kejelasan);
    let totalScore: number;

    if (isSilent) {
      relevansiStruktur = Math.min(relevansiStruktur, 15);
      intonasi = Math.min(intonasi, 15);
      tempo = Math.min(tempo, 15);
      artikulasi = Math.min(artikulasi, 15);
      kejelasan = Math.min(kejelasan, 15);
      totalScore = Math.min(
        15,
        Math.round(
          (relevansiStruktur + intonasi + tempo + artikulasi + kejelasan) / 5
        )
      );
    } else {
      if (realWpm > 0 && (realWpm < 65 || realWpm > 195)) {
        tempo = Math.min(tempo, 55);
      }

      const weightedFillerUnits = computeWeightedFillerUnits(fillerFindings);
      const weightedFillerRatio = weightedFillerUnits / Math.max(1, wordCount);

      if (weightedFillerRatio > 0.04) {
        const clarityPenalty = Math.min(
          20,
          Math.round(weightedFillerRatio * 100)
        );
        kejelasan = Math.max(0, kejelasan - clarityPenalty);
      }

      const baseScore =
        relevansiStruktur * 0.3 +
        kejelasan * 0.2 +
        intonasi * 0.2 +
        artikulasi * 0.15 +
        tempo * 0.15;

      const fillerScorePenalty = Math.min(
        15,
        Math.max(0, Math.round((weightedFillerRatio - 0.03) * 80))
      );

      totalScore = Math.max(
        0,
        Math.min(100, Math.round(baseScore - fillerScorePenalty))
      );

      if (wordCount < 15) {
        const brevityCap = Math.max(25, Math.round((wordCount / 15) * 65));
        totalScore = Math.min(totalScore, brevityCap);
      }
    }

    const metrics = {
      relevansi_struktur: relevansiStruktur,
      intonasi,
      tempo,
      artikulasi,
      kejelasan,
      wpm: realWpm,
      total_words: wordCount,
      filler_rate_per_100_words: fillerRatePer100Words,
      non_lexical_per_min: nonLexicalPerMin,
      filler_words: fillerWords,
      filler_findings: fillerFindings,
      strengths: toStringArray(pass2Parsed.strengths),
      suggestions: toStringArray(pass2Parsed.suggestions),
      transcript_segments: transcriptSegments,
    };

    const { data: updatedAttempt, error: updateError } = await adminClient
      .from('practice_attempts')
      .update({
        status: 'done',
        transcript,
        total_score: totalScore,
        metrics,
        feedback: summaryFeedback,
      })
      .eq('id', attempt.id)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (updateError) {
      throw new Error('Gagal menyimpan hasil analisis: ' + updateError.message);
    }

    const earnedPoints = Math.max(10, Math.round(totalScore / 2));

    const { data: currentProfile } = await adminClient
      .from('profiles')
      .select('points')
      .eq('id', user.id)
      .maybeSingle();

    const currentPoints =
      typeof currentProfile?.points === 'number' ? currentProfile.points : 0;
    const newPoints = currentPoints + earnedPoints;
    const newLevel = Math.floor(newPoints / 500) + 1;

    await adminClient
      .from('profiles')
      .update({ points: newPoints, level: newLevel })
      .eq('id', user.id);

    if (attempt.plan_session_id) {
      await adminClient
        .from('plan_sessions')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', attempt.plan_session_id)
        .eq('user_id', user.id);
    }

    return jsonResponse({
      attempt: updatedAttempt,
      earnedPoints,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan saat menganalisis.';

    await adminClient
      .from('practice_attempts')
      .update({ status: 'failed' })
      .eq('id', attemptId)
      .eq('user_id', user.id);

    return jsonResponse({ error: message }, 500);
  }
});
