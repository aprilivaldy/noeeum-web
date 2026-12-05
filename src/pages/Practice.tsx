import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mic, Square } from 'lucide-react';
import { PRACTICE_RESULTS } from '../data/mockData';

export default function Practice() {
  const [isRecording, setIsRecording] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isRecording) return;
    const interval = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRecording]);

  const formattedTime = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  const handleStart = () => {
    setSeconds(0);
    setShowResults(false);
    setIsRecording(true);
  };

  const handleStop = () => {
    setIsRecording(false);
    setShowResults(true);
  };

  return (
    <div className="min-h-screen bg-background pb-12">
      <header className="bg-primary pt-8 pb-10 px-6 rounded-b-[2rem]">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-primary-foreground text-sm font-medium mb-4 hover:opacity-80 transition-opacity"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>
        <h1 className="text-2xl font-bold text-primary-foreground">
          Latihan Berbicara
        </h1>
      </header>

      <main className="px-6 -mt-6">
        {!showResults ? (
          <div>
            <div className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm mb-12">
              <h2 className="text-base font-bold text-foreground mb-2">
                Topik: Presentasi Diri
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Perkenalkan diri Anda dalam 2-3 menit. Ceritakan tentang latar
                belakang, minat, dan tujuan Anda.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center py-4">
              {!isRecording ? (
                <>
                  <div className="w-44 h-44 rounded-full bg-primary-pale flex items-center justify-center mb-10">
                    <div className="w-32 h-32 rounded-full bg-card flex items-center justify-center shadow-sm">
                      <Mic className="w-14 h-14 text-muted-foreground" />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleStart}
                    className="h-14 px-8 rounded-full bg-primary text-primary-foreground font-semibold text-base flex items-center gap-2.5 shadow-sm hover:bg-primary-light transition-colors"
                  >
                    <Mic className="w-5 h-5" />
                    <span>Mulai Latihan Sekarang</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="relative flex items-center justify-center mb-6">
                    <div className="absolute w-56 h-56 rounded-full border-2 border-primary/30 animate-ping" />
                    <div className="absolute w-48 h-48 rounded-full border-2 border-primary/40 animate-ping [animation-delay:0.4s]" />
                    <div className="relative w-44 h-44 rounded-full bg-primary shadow-glow flex items-center justify-center">
                      <div className="w-32 h-32 rounded-full bg-card flex items-center justify-center shadow-sm">
                        <Mic className="w-14 h-14 text-accent" />
                      </div>
                    </div>
                  </div>

                  <p className="text-4xl font-bold text-foreground tabular-nums mb-2">
                    {formattedTime}
                  </p>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
                    <span className="w-2.5 h-2.5 rounded-full bg-destructive animate-pulse" />
                    <span>Sedang merekam...</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleStop}
                    className="h-14 px-10 rounded-full bg-destructive text-destructive-foreground font-semibold text-base flex items-center gap-2.5 shadow-sm hover:opacity-90 transition-opacity"
                  >
                    <Square className="w-4 h-4" />
                    <span>Selesai</span>
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            <section className="bg-card rounded-[1.5rem] p-8 border border-border shadow-sm flex flex-col items-center text-center">
              <div className="w-28 h-28 rounded-full bg-primary shadow-glow flex items-center justify-center mb-5">
                <span className="text-4xl font-bold text-primary-foreground">
                  {PRACTICE_RESULTS.totalScore}
                </span>
              </div>
              <h2 className="text-xl font-bold text-foreground mb-1">
                Hasil Latihan
              </h2>
              <p className="text-sm text-muted-foreground">Skor Total Anda</p>
            </section>

            <section className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
              <h2 className="text-base font-bold text-foreground mb-5">
                📊 Analisis Real-Time
              </h2>

              <div className="space-y-4">
                {PRACTICE_RESULTS.metrics.map((metric) => (
                  <div key={metric.label}>
                    <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                      <span className="text-foreground">{metric.label}</span>
                      <span className="text-accent font-semibold">
                        {metric.value}%
                      </span>
                    </div>
                    <div className="h-2.5 bg-primary-pale rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${metric.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-peach rounded-[1.5rem] p-6 border border-primary-soft/50">
              <h2 className="text-base font-bold text-foreground mb-2">
                💡 Saran Perbaikan
              </h2>
              <p className="text-sm text-foreground/80">
                {PRACTICE_RESULTS.suggestion}
              </p>
            </section>

            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-full h-14 rounded-full bg-primary text-primary-foreground font-semibold text-base hover:bg-primary-light transition-colors"
            >
              Kembali ke Dashboard
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
