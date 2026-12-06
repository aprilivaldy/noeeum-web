import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export default function ResetPassword() {
  const { session, loading } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      toast.error('Password baru minimal 6 karakter.');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Konfirmasi password tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Password berhasil diperbarui!');
      navigate('/dashboard', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link
          to="/auth"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Masuk</span>
        </Link>
        <Link to="/" className="flex items-center hover:opacity-95 transition-opacity">
          <BrandLogo variant="nav" className="h-8 sm:h-9 w-auto" />
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-card rounded-3xl border border-border shadow-soft p-8 animate-scale-in">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm animate-pop-in">
            <KeyRound className="w-8 h-8 text-primary-foreground" />
          </div>

          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-foreground mb-2">
              Atur Ulang Password
            </h1>
            <p className="text-sm text-muted-foreground">
              Buat password baru untuk akun Noeeum Anda
            </p>
          </div>

          {loading ? (
            <div className="py-8 flex flex-col items-center gap-3 text-center">
              <Loader2 className="w-7 h-7 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">
                Memverifikasi tautan reset...
              </p>
            </div>
          ) : !session ? (
            <div className="space-y-4 text-center">
              <p className="rounded-2xl bg-peach border border-primary-soft/60 p-4 text-sm text-foreground leading-relaxed">
                Tautan atur ulang password tidak valid atau sudah kedaluwarsa.
                Silakan minta tautan baru dari halaman masuk.
              </p>
              <Link
                to="/auth"
                className="inline-flex items-center justify-center w-full h-12 rounded-full bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-light transition-colors"
              >
                Kembali ke Halaman Masuk
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-password"
                  className="block text-sm font-medium text-foreground"
                >
                  Password Baru
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  disabled={submitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full h-12 px-5 rounded-full bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-password"
                  className="block text-sm font-medium text-foreground"
                >
                  Konfirmasi Password Baru
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  disabled={submitting}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full h-12 px-5 rounded-full bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-full bg-primary text-primary-foreground font-semibold text-base mt-2 hover:bg-primary-light transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {submitting ? 'Menyimpan...' : 'Simpan Password Baru'}
                </span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
