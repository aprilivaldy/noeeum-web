import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface LiveAudioWaveformProps {
  stream: MediaStream | null;
}

const BAR_COUNT = 19;
const HALF = Math.floor(BAR_COUNT / 2);

type MicActivity = 'listening' | 'speaking' | 'quiet';

export function LiveAudioWaveform({ stream }: LiveAudioWaveformProps) {
  const barRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [activity, setActivity] = useState<MicActivity>('listening');

  useEffect(() => {
    if (!stream) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioCtx) return;

    const audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {
        // Ignore resume rejection if autoplay policy intervenes.
      });
    }

    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.72;

    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);

    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const smoothed = new Float32Array(BAR_COUNT).fill(0.14);

    let rafId = 0;
    let lastVoiceTs = performance.now();
    let currentActivity: MicActivity = 'listening';

    const updateActivity = (next: MicActivity) => {
      if (next !== currentActivity) {
        currentActivity = next;
        setActivity(next);
      }
    };

    const tick = (now: number) => {
      analyser.getByteFrequencyData(freqData);

      // Human voice energy sits mostly in bins 1..22 (~170 Hz - 4 kHz).
      let vocalSum = 0;
      const vocalBins = 20;
      for (let i = 1; i <= vocalBins; i += 1) {
        vocalSum += freqData[i] ?? 0;
      }
      const avgLevel = vocalSum / vocalBins;

      if (avgLevel > 15) {
        lastVoiceTs = now;
        updateActivity('speaking');
      } else if (now - lastVoiceTs > 3500) {
        updateActivity('quiet');
      } else if (currentActivity === 'speaking' && now - lastVoiceTs > 700) {
        updateActivity('listening');
      }

      for (let i = 0; i < BAR_COUNT; i += 1) {
        const distFromCenter = Math.abs(i - HALF);
        const binIndex = Math.min(freqData.length - 1, 2 + distFromCenter * 2);
        const rawValue = (freqData[binIndex] ?? 0) / 255;

        // Emphasize center bars slightly so the silhouette echoes the Noeeum soundwave.
        const centerBoost = 1 - (distFromCenter / (HALF + 2)) * 0.45;
        const target = Math.min(1, Math.max(0.14, rawValue * 1.45 * centerBoost));

        smoothed[i] = smoothed[i] * 0.62 + target * 0.38;

        const el = barRefs.current[i];
        if (el) {
          const px = Math.round(8 + smoothed[i] * 44);
          el.style.height = `${px}px`;
          el.style.opacity = `${(0.45 + smoothed[i] * 0.55).toFixed(2)}`;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      try {
        source.disconnect();
        analyser.disconnect();
      } catch {
        // Ignore already-disconnected audio nodes.
      }
      audioCtx.close().catch(() => {
        // Ignore close errors.
      });
    };
  }, [stream]);

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-2.5 my-2">
      <div
        aria-hidden="true"
        className="h-14 w-full flex items-center justify-center gap-1.5 px-4 rounded-2xl bg-primary-pale/45 border border-primary-soft/50"
      >
        {Array.from({ length: BAR_COUNT }).map((_, idx) => {
          const isCenter = Math.abs(idx - HALF) <= 2;
          return (
            <span
              key={idx}
              ref={(el) => {
                barRefs.current[idx] = el;
              }}
              className={`w-1.5 rounded-full transition-[background-color] duration-150 ${
                isCenter ? 'bg-accent' : 'bg-primary'
              }`}
              style={{ height: '12px', opacity: 0.55 }}
            />
          );
        })}
      </div>

      <div
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
          activity === 'speaking'
            ? 'bg-success/25 text-foreground'
            : activity === 'quiet'
              ? 'bg-peach text-accent border border-primary-soft/60'
              : 'bg-muted/70 text-muted-foreground'
        }`}
      >
        {activity === 'quiet' ? (
          <VolumeX className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>
          {activity === 'speaking'
            ? 'Suara tertangkap jelas'
            : activity === 'quiet'
              ? 'Suara terlalu pelan — dekatkan mikrofon'
              : 'Mendengarkan mikrofon...'}
        </span>
      </div>
    </div>
  );
}
