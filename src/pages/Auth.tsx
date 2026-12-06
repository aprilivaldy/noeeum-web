import { type FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

type AuthMode = 'login' | 'signup' | 'forgot';

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email atau password salah. Silakan periksa kembali.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email Anda belum dikonfirmasi. Silakan cek kotak masuk atau folder spam.';
  }
  if (lower.includes('user already registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.';
  }
  if (lower.includes('password should be at least 6 characters')) {
    return 'Password harus terdiri dari minimal 6 karakter.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Terlalu banyak percobaan. Silakan tunggu beberapa saat lalu coba lagi.';
  }
  if (lower.includes('unable to validate email address')) {
    return 'Format alamat email tidak valid.';
  }
  return message;
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      className="w-5 h-5"
      viewBox="0 0 24 24"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function Auth() {
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname || '/dashboard';

  if (!loading && user) {
    return <Navigate to={from} replace />;
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setInfoNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setInfoNotice(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (!trimmedEmail) {
      toast.error('Masukkan alamat email Anda.');
      return;
    }

    if (mode === 'signup') {
      if (!trimmedName) {
        toast.error('Masukkan nama lengkap Anda.');
        return;
      }
      if (password.length < 6) {
        toast.error('Password minimal 6 karakter.');
        return;
      }
    }

    setSubmitting(true);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          toast.error(translateAuthError(error.message));
          return;
        }
        toast.success('Berhasil masuk!');
        navigate(from, { replace: true });
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: { full_name: trimmedName },
            emailRedirectTo: `${window.location.origin}/dashboard`,
          },
        });
        if (error) {
          toast.error(translateAuthError(error.message));
          return;
        }
        if (data.session) {
          toast.success('Akun berhasil dibuat!');
          navigate(from, { replace: true });
        } else {
          const message =
            'Pendaftaran berhasil! Silakan cek kotak masuk atau folder spam email Anda untuk mengonfirmasi akun sebelum masuk.';
          setInfoNotice(message);
          toast.info('Silakan konfirmasi email Anda terlebih dahulu.');
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(
          trimmedEmail,
          {
            redirectTo: `${window.location.origin}/reset-password`,
          }
        );
        if (error) {
          toast.error(translateAuthError(error.message));
          return;
        }
        const message =
          'Tautan atur ulang password telah dikirim ke email Anda. Silakan periksa kotak masuk atau folder spam.';
        setInfoNotice(message);
        toast.success('Tautan reset password dikirim!');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setInfoNotice(null);
    setGoogleSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (error) {
        toast.error(
          'Login Google belum aktif di Supabase. Gunakan email & password dulu atau aktifkan Google di langkah berikutnya.'
        );
        setGoogleSubmitting(false);
      }
    } catch {
      toast.error(
        'Login Google belum aktif di Supabase. Gunakan email & password dulu atau aktifkan Google di langkah berikutnya.'
      );
      setGoogleSubmitting(false);
    }
  };

  const headingTitle =
    mode === 'login'
      ? 'Selamat Datang Kembali'
      : mode === 'signup'
        ? 'Daftar Sekarang'
        : 'Lupa Password';

  const headingSubtitle =
    mode === 'login'
      ? 'Masuk ke akun Anda untuk melanjutkan latihan'
      : mode === 'signup'
        ? 'Buat akun untuk mulai berlatih di Noeeum'
        : 'Masukkan email Anda untuk menerima tautan atur ulang password';

  const isBusy = submitting || googleSubmitting;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </Link>
        <Link to="/" className="flex items-center hover:opacity-95 transition-opacity">
          <BrandLogo variant="nav" className="h-8 sm:h-9 w-auto" />
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-card rounded-3xl border border-border shadow-soft p-8 animate-scale-in">
          <div className="flex justify-center mb-6">
            <BrandLogo variant="full" className="h-12 sm:h-14 w-auto animate-fade-in" />
          </div>

          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-foreground mb-2">
              {headingTitle}
            </h1>
            <p className="text-sm text-muted-foreground">{headingSubtitle}</p>
          </div>

          {infoNotice && (
            <div
              role="status"
              className="mb-5 rounded-2xl bg-peach border border-primary-soft/60 p-4 flex items-start gap-3 text-xs sm:text-sm text-foreground"
            >
              <MailCheck className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <p className="leading-relaxed">{infoNotice}</p>
            </div>
          )}

          {mode !== 'forgot' && (
            <>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleGoogleSignIn}
                className="btn-press w-full h-12 rounded-full bg-background border border-border text-sm font-semibold text-foreground flex items-center justify-center gap-2.5 hover:bg-peach/40 hover:border-primary-soft disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {googleSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                <span>
                  {googleSubmitting
                    ? 'Menghubungkan ke Google...'
                    : 'Lanjutkan dengan Google'}
                </span>
              </button>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs font-medium text-muted-foreground">
                  atau
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="full-name"
                  className="block text-sm font-medium text-foreground"
                >
                  Nama Lengkap
                </label>
                <input
                  id="full-name"
                  type="text"
                  required
                  autoComplete="name"
                  disabled={isBusy}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                  className="w-full h-12 px-5 rounded-full bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-foreground"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                disabled={isBusy}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full h-12 px-5 rounded-full bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
              />
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-foreground"
                  >
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-accent hover:text-primary transition-colors"
                    >
                      Lupa password?
                    </button>
                  )}
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={mode === 'signup' ? 6 : undefined}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  disabled={isBusy}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'signup'
                      ? 'Minimal 6 karakter'
                      : 'Masukkan password'
                  }
                  className="w-full h-12 px-5 rounded-full bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="btn-press w-full h-12 rounded-full bg-primary text-primary-foreground font-semibold text-base mt-2 hover:bg-primary-light hover:shadow-soft flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {submitting
                  ? 'Memproses...'
                  : mode === 'login'
                    ? 'Masuk'
                    : mode === 'signup'
                      ? 'Daftar'
                      : 'Kirim Tautan Reset'}
              </span>
            </button>
          </form>

          <div className="mt-6 text-center space-y-2">
            {mode === 'forgot' ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => switchMode('login')}
                className="text-sm font-medium text-accent hover:text-primary transition-colors underline underline-offset-4"
              >
                Kembali ke halaman Masuk
              </button>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  switchMode(mode === 'login' ? 'signup' : 'login')
                }
                className={`text-sm font-medium text-accent hover:text-primary transition-colors ${
                  mode === 'login' ? 'underline underline-offset-4' : ''
                }`}
              >
                {mode === 'login'
                  ? 'Belum punya akun? Daftar'
                  : 'Sudah punya akun? Masuk'}
              </button>
            )}
          </div>

          <p className="mt-6 pt-4 border-t border-border text-center text-[11px] text-muted-foreground leading-relaxed">
            Dengan melanjutkan, Anda menyetujui{' '}
            <Link to="/terms" className="text-accent underline">
              Syarat &amp; Ketentuan
            </Link>{' '}
            serta{' '}
            <Link to="/privacy" className="text-accent underline">
              Kebijakan Privasi
            </Link>{' '}
            NOEEUM.
          </p>
        </div>
      </main>
    </div>
  );
}
