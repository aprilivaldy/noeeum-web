import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Mic,
  Presentation,
  Sparkles,
} from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { SmartPlanner } from '../components/SmartPlanner';
import { MOCK_PRACTICE_PLAN } from '../data/smartPlanner';
import { DAILY_TIPS, WEEKLY_SKILLS } from '../data/mockData';

const TOPIC_SHORTCUTS = [
  { label: 'Presentasi Kuliah', icon: Presentation, to: '/topics' },
  { label: 'Interview', icon: Briefcase, to: '/topics' },
  { label: 'Pidato Inspiratif', icon: Sparkles, to: '/topics' },
  { label: 'Random Topic Mode', icon: Mic, to: '/practice' },
];

export default function Dashboard() {
  const [tipIndex, setTipIndex] = useState(0);
  const navigate = useNavigate();

  const handlePrevTip = () => {
    setTipIndex((prev) => (prev === 0 ? DAILY_TIPS.length - 1 : prev - 1));
  };

  const handleNextTip = () => {
    setTipIndex((prev) => (prev === DAILY_TIPS.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="bg-primary pt-12 pb-10 px-6 rounded-b-[2rem]">
        <h1 className="text-3xl font-bold text-primary-foreground">Halo! 👋</h1>
        <p className="text-primary-foreground/85 text-base mt-1">
          Siap untuk latihan hari ini?
        </p>
      </header>

      <main className="px-6 -mt-6 space-y-6">
        <section className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Tip sebelumnya"
              onClick={handlePrevTip}
              className="w-8 h-8 rounded-full bg-primary-pale flex items-center justify-center text-accent hover:bg-primary-soft/60 transition-colors shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 text-center px-2">
              <p className="text-xs font-medium text-muted-foreground mb-2">
                💡 Tips Hari Ini
              </p>
              <p className="text-base font-medium text-foreground min-h-[2.75rem] flex items-center justify-center">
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
                      index === tipIndex ? 'w-5 bg-primary' : 'w-1.5 bg-muted'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              aria-label="Tip berikutnya"
              onClick={handleNextTip}
              className="w-8 h-8 rounded-full bg-primary-pale flex items-center justify-center text-accent hover:bg-primary-soft/60 transition-colors shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <SmartPlanner plan={MOCK_PRACTICE_PLAN} />

        <section>
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground mb-4">
            <Mic className="w-5 h-5 text-accent" />
            <span>Pilih Topik Latihan</span>
          </h2>

          <div className="grid grid-cols-2 gap-4">
            {TOPIC_SHORTCUTS.map(({ label, icon: Icon, to }) => (
              <button
                key={label}
                type="button"
                onClick={() => navigate(to)}
                className="bg-card rounded-[1.5rem] p-5 border border-border shadow-sm hover:border-primary-soft hover:shadow-soft transition-all text-left flex flex-col items-start gap-3"
              >
                <Icon className="w-7 h-7 text-primary" />
                <span className="text-sm font-semibold text-foreground leading-snug">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-bold text-foreground mb-4">
            Skor &amp; Progress Mingguan
          </h2>

          <div className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
            <div className="flex items-start justify-between mb-6">
              <div>
                <p className="text-4xl font-bold text-accent leading-none">87</p>
                <p className="text-xs text-muted-foreground mt-1.5">Skor Total</p>
              </div>
              <div className="text-right">
                <p className="text-base font-bold text-foreground">3/5 hari</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Target minggu ini
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {WEEKLY_SKILLS.map((skill) => (
                <div key={skill.label}>
                  <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                    <span className="text-foreground">{skill.label}</span>
                    <span className="text-muted-foreground">{skill.value}%</span>
                  </div>
                  <div className="h-2 bg-primary-pale rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${skill.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
