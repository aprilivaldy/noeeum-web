import { Link } from 'react-router-dom';
import { ArrowRight, Award, CalendarDays, Mic, TrendingUp } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { ONBOARDING_SLIDES } from '../data/mockData';

export default function Splash() {
  const { user } = useAuth();
  const renderIcon = (icon: (typeof ONBOARDING_SLIDES)[number]['icon']) => {
    switch (icon) {
      case 'mic':
        return <Mic className="w-6 h-6 text-primary" />;
      case 'trending-up':
        return <TrendingUp className="w-6 h-6 text-accent" />;
      case 'award':
        return <Award className="w-6 h-6 text-foreground" />;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center hover:opacity-95 transition-opacity shrink-0"
          >
            <BrandLogo variant="nav" className="h-9 sm:h-10 w-auto" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="btn-press inline-flex items-center gap-1.5 h-10 px-4 sm:px-5 rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-sm hover:bg-primary-light"
              >
                <span>Buka Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="btn-press px-4 py-2 rounded-full text-sm font-medium text-foreground hover:bg-muted/60"
                >
                  Masuk
                </Link>
                <Link
                  to="/auth"
                  className="btn-press inline-flex items-center gap-1.5 h-10 px-4 sm:px-5 rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-sm hover:bg-primary-light"
                >
                  <span>Mulai Latihan</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 animate-fade-in-up">
              <div className="mb-5">
                <BrandLogo
                  variant="full"
                  className="h-12 sm:h-14 w-auto"
                />
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-primary-pale px-3.5 py-1.5 text-xs font-semibold text-accent mb-5">
                <CalendarDays className="w-3.5 h-3.5" />
                <span>AI Public Speaking Coach berbasis Web</span>
              </span>

              <h1 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight leading-tight">
                Speak Smarter,{' '}
                <span className="text-accent">Speak Confidently.</span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
                Latih presentasi kuliah, wawancara kerja, hingga pidato penting
                langsung dari browser Anda dengan Smart Planner, simulasi
                berbicara, dan umpan balik terstruktur.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/dashboard"
                  className="btn-press inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-primary text-primary-foreground font-semibold text-base shadow-soft hover:bg-primary-light hover:shadow-glow"
                >
                  <Mic className="w-5 h-5" />
                  <span>Coba Dashboard</span>
                </Link>
                <Link
                  to="/auth"
                  className="btn-press inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-card border border-border text-foreground font-semibold text-base hover:border-primary-soft hover:bg-peach/40"
                >
                  <span>Masuk / Daftar</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 animate-scale-in stagger-2">
              <div className="rounded-[2rem] bg-gradient-primary p-6 sm:p-8 shadow-glow animate-float">
                <div className="rounded-[1.5rem] bg-card p-6 shadow-card space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Simulasi Latihan
                      </p>
                      <h2 className="text-lg font-bold text-foreground mt-0.5">
                        Wawancara Magang
                      </h2>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-primary-pale flex items-center justify-center animate-pop-in stagger-3">
                      <span className="text-lg font-bold text-accent">87</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'Intonasi', value: 85, delay: 'stagger-2' },
                      { label: 'Kejelasan', value: 88, delay: 'stagger-3' },
                      { label: 'Artikulasi', value: 90, delay: 'stagger-4' },
                    ].map((metric) => (
                      <div key={metric.label}>
                        <div className="flex justify-between text-xs font-medium mb-1">
                          <span className="text-foreground">{metric.label}</span>
                          <span className="text-accent font-semibold">
                            {metric.value}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-primary-pale overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-primary bar-origin-left animate-bar-grow ${metric.delay}`}
                            style={{ width: `${metric.value}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-peach p-4 text-xs text-foreground/85 leading-relaxed">
                    💡 <strong>Saran AI:</strong> Tempo bicara sudah stabil.
                    Tambahkan jeda singkat sebelum poin penutup agar pesan lebih
                    kuat.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="grid gap-5 md:grid-cols-3">
            {ONBOARDING_SLIDES.map((item, idx) => (
              <div
                key={item.title}
                className={`group bg-card rounded-[1.5rem] p-6 border border-border shadow-sm hover-lift hover:border-primary-soft animate-fade-in-up stagger-${idx + 1}`}
              >
                <div className="w-12 h-12 rounded-2xl bg-primary-pale flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                  {renderIcon(item.icon)}
                </div>
                <h2 className="text-lg font-bold text-foreground mb-2">
                  {item.title}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>© 2026 NOEEUM — Siap Tampil di Momen Pentingmu.</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/onboarding"
              className="hover:text-foreground underline underline-offset-4"
            >
              Lihat Panduan Singkat
            </Link>
            <Link
              to="/privacy"
              className="hover:text-foreground underline underline-offset-4"
            >
              Kebijakan Privasi
            </Link>
            <Link
              to="/terms"
              className="hover:text-foreground underline underline-offset-4"
            >
              Syarat &amp; Ketentuan
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
