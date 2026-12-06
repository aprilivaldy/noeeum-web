import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  Download,
  Loader2,
  LogOut,
  Mail,
  Shield,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteAllUserRecordings,
  exportUserDataJson,
  getLevelProgress,
} from '../lib/practiceHistory';
import { supabase } from '../lib/supabase';

export default function Profile() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [panel, setPanel] = useState<'edit' | 'privacy' | 'help' | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [confirmWipeRecordings, setConfirmWipeRecordings] = useState(false);
  const [wipingRecordings, setWipingRecordings] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const displayName =
    profile?.full_name?.trim() ||
    (typeof user?.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim()
      : '') ||
    user?.email?.split('@')[0] ||
    'Pengguna';
  const displayEmail = profile?.email || user?.email || '';
  const showEmail = profile?.show_email ?? true;
  const levelInfo = getLevelProgress(
    profile?.level ?? 1,
    profile?.points ?? 0
  );

  function togglePanel(next: NonNullable<typeof panel>) {
    setPanel((current) => (current === next ? null : next));
    setConfirmWipeRecordings(false);
    setShowDeleteAccount(false);
    setDeleteConfirmText('');
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') ?? '').trim();
    if (!name) {
      toast.error('Masukkan nama profil.');
      return;
    }

    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: name })
        .eq('id', user.id);

      if (error) {
        toast.error('Gagal menyimpan profil: ' + error.message);
        return;
      }

      await refreshProfile();
      setPanel(null);
      toast.success('Profil disimpan.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function changeEmailVisibility(visible: boolean) {
    if (!user) return;

    setSavingSettings(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ show_email: visible })
        .eq('id', user.id);

      if (error) {
        toast.error('Pengaturan gagal disimpan: ' + error.message);
        return;
      }

      await refreshProfile();
      toast.success('Pengaturan diperbarui.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleExportData() {
    setExportingData(true);
    try {
      const jsonText = await exportUserDataJson(profile);
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'noeeum-data-saya.json';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success('Data Anda berhasil diunduh.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal mengunduh data Anda.'
      );
    } finally {
      setExportingData(false);
    }
  }

  async function handleWipeAllRecordings() {
    if (!user) return;
    setWipingRecordings(true);
    try {
      await deleteAllUserRecordings(user.id);
      setConfirmWipeRecordings(false);
      toast.success('Semua rekaman dan riwayat latihan telah dihapus.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menghapus semua rekaman.'
      );
    } finally {
      setWipingRecordings(false);
    }
  }

  async function handleDeleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== 'HAPUS') {
      toast.error('Ketik HAPUS untuk mengonfirmasi penghapusan akun.');
      return;
    }

    setDeletingAccount(true);
    try {
      const { data, error } = await supabase.functions.invoke('delete-account');
      if (error) {
        const msg =
          error.message?.toLowerCase().includes('failed to send a request')
            ? 'Fungsi delete-account belum di-deploy ke Supabase Edge Functions.'
            : error.message || 'Gagal menghapus akun.';
        toast.error(msg);
        return;
      }
      if ((data as { error?: string } | null)?.error) {
        toast.error((data as { error: string }).error);
        return;
      }

      await signOut().catch(() => {
        // Ignore signOut error after user record has already been deleted.
      });
      toast.success('Akun dan seluruh data Anda telah dihapus permanen.');
      navigate('/', { replace: true });
    } finally {
      setDeletingAccount(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      toast.success('Berhasil keluar.');
      navigate('/auth', { replace: true });
    } catch {
      toast.error('Gagal keluar dari akun. Silakan coba lagi.');
      setSigningOut(false);
    }
  }

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();

  return (
    <AppShell>
      <div className="space-y-8">
        <section className="rounded-[2rem] bg-primary p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-20 h-20 rounded-full bg-card flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-2xl font-bold text-accent">
                {initials || 'N'}
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/75">
              Profil Saya
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground mt-0.5">
              {displayName}
            </h1>
            {showEmail && displayEmail && (
              <p className="text-sm text-primary-foreground/85 mt-0.5 break-all">
                {displayEmail}
              </p>
            )}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <section className="lg:col-span-5 bg-card rounded-[1.5rem] p-6 border border-border shadow-sm hover-lift">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-primary-pale flex items-center justify-center">
                  <Award className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="font-bold text-foreground text-base">
                    Level {levelInfo.level}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {levelInfo.title}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xl font-bold text-accent">
                  {levelInfo.points.toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-muted-foreground">Total Poin</p>
              </div>
            </div>

            <div className="h-2.5 bg-primary-pale rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-primary rounded-full bar-origin-left animate-bar-grow"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>

            <p className="text-xs text-muted-foreground">
              {levelInfo.pointsRemaining} poin lagi ke Level{' '}
              {levelInfo.level + 1}
            </p>
          </section>

          <section className="lg:col-span-7 space-y-3">
            <button
              type="button"
              onClick={() => togglePanel('edit')}
              aria-expanded={panel === 'edit'}
              className="w-full bg-card rounded-[1.5rem] px-5 py-4 border border-border shadow-sm flex items-center gap-3 text-foreground font-medium text-sm hover:bg-peach/50 transition-colors"
            >
              <User className="w-4 h-4 text-accent" />
              <span>Edit Profil</span>
            </button>
            {panel === 'edit' && (
              <form
                onSubmit={saveProfile}
                className="bg-card rounded-3xl border border-border p-5 space-y-4 shadow-sm animate-fade-in"
              >
                <label className="block text-sm font-medium text-foreground">
                  Nama
                  <input
                    name="name"
                    defaultValue={displayName}
                    autoComplete="name"
                    required
                    disabled={savingProfile}
                    className="block w-full mt-1.5 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                  />
                </label>
                <label className="block text-sm font-medium text-foreground">
                  Email
                  <input
                    name="email"
                    type="email"
                    value={displayEmail}
                    readOnly
                    disabled
                    className="block w-full mt-1.5 rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-sm text-muted-foreground cursor-not-allowed"
                  />
                  <span className="block text-xs text-muted-foreground mt-1">
                    Email terhubung ke akun masuk dan tidak dapat diubah di sini.
                  </span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    className="rounded-full bg-primary text-primary-foreground px-5 py-2 text-sm font-semibold hover:bg-primary-light transition-colors inline-flex items-center gap-2 disabled:opacity-60"
                    type="submit"
                    disabled={savingProfile}
                  >
                    {savingProfile && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>{savingProfile ? 'Menyimpan...' : 'Simpan'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={() => setPanel(null)}
                    className="text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            <Link
              to="/onboarding?edit=1"
              className="w-full bg-card rounded-[1.5rem] px-5 py-4 border border-border shadow-sm flex items-center justify-between gap-3 text-foreground font-medium text-sm hover:bg-peach/50 transition-colors"
            >
              <span className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-accent" />
                <span>Preferensi &amp; Tujuan Latihan</span>
              </span>
              <span className="text-xs text-muted-foreground">Ubah</span>
            </Link>

            <button
              type="button"
              onClick={() => togglePanel('privacy')}
              aria-expanded={panel === 'privacy'}
              className="w-full bg-card rounded-[1.5rem] px-5 py-4 border border-border shadow-sm flex items-center gap-3 text-foreground font-medium text-sm hover:bg-peach/50 transition-colors"
            >
              <Shield className="w-4 h-4 text-accent" />
              <span>Privasi &amp; Data Saya</span>
            </button>
            {panel === 'privacy' && (
              <div className="bg-card border border-border rounded-3xl p-5 space-y-5 shadow-sm text-sm">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showEmail}
                    disabled={savingSettings}
                    onChange={(event) =>
                      changeEmailVisibility(event.target.checked)
                    }
                    className="accent-primary w-4 h-4"
                  />
                  <span>Tampilkan email di profil</span>
                </label>

                <div className="flex flex-wrap gap-4 text-xs font-semibold text-accent pt-1 border-t border-border">
                  <Link to="/privacy" className="hover:underline">
                    Kebijakan Privasi (UU PDP)
                  </Link>
                  <Link to="/terms" className="hover:underline">
                    Syarat &amp; Ketentuan
                  </Link>
                </div>

                <div className="space-y-3 pt-2 border-t border-border">
                  <button
                    type="button"
                    disabled={exportingData}
                    onClick={handleExportData}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-background border border-border text-xs font-semibold text-foreground hover:border-primary-soft hover:bg-peach/40 transition-colors disabled:opacity-60"
                  >
                    {exportingData ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4 text-accent" />
                    )}
                    <span>
                      {exportingData
                        ? 'Menyiapkan data...'
                        : 'Unduh Data Saya (JSON)'}
                    </span>
                  </button>

                  <div>
                    {confirmWipeRecordings ? (
                      <div className="rounded-2xl bg-destructive/10 border border-destructive/30 p-4 space-y-3">
                        <p className="text-xs text-foreground leading-relaxed">
                          Semua file audio dan riwayat latihan akan dihapus
                          permanen. Lanjutkan?
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={wipingRecordings}
                            onClick={handleWipeAllRecordings}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-destructive text-destructive-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-60"
                          >
                            {wipingRecordings && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            <span>Ya, Hapus Semua Rekaman</span>
                          </button>
                          <button
                            type="button"
                            disabled={wipingRecordings}
                            onClick={() => setConfirmWipeRecordings(false)}
                            className="px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmWipeRecordings(true);
                          setShowDeleteAccount(false);
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-card border border-destructive/30 text-destructive text-xs font-semibold hover:bg-destructive/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Hapus Semua Rekaman</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-border">
                    {!showDeleteAccount ? (
                      <button
                        type="button"
                        onClick={() => {
                          setShowDeleteAccount(true);
                          setConfirmWipeRecordings(false);
                        }}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-destructive hover:underline"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        <span>Hapus Akun Permanen</span>
                      </button>
                    ) : (
                      <form
                        onSubmit={handleDeleteAccount}
                        className="rounded-2xl bg-destructive/10 border border-destructive/30 p-4 space-y-3"
                      >
                        <p className="text-xs font-semibold text-destructive flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Zona Berbahaya: Hapus Akun Permanen</span>
                        </p>
                        <p className="text-xs text-foreground/85 leading-relaxed">
                          Tindakan ini akan menghapus akun, profil, seluruh file
                          audio, jadwal, dan riwayat latihan Anda selamanya.
                        </p>
                        <label className="block text-xs font-medium text-foreground">
                          Ketik <strong>HAPUS</strong> untuk konfirmasi:
                          <input
                            type="text"
                            value={deleteConfirmText}
                            disabled={deletingAccount}
                            onChange={(e) =>
                              setDeleteConfirmText(e.target.value)
                            }
                            placeholder="HAPUS"
                            className="mt-1.5 w-full rounded-xl border border-destructive/40 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-destructive"
                          />
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={
                              deletingAccount ||
                              deleteConfirmText.trim().toUpperCase() !== 'HAPUS'
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-destructive text-destructive-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                          >
                            {deletingAccount && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            <span>Hapus Akun Saya Selamanya</span>
                          </button>
                          <button
                            type="button"
                            disabled={deletingAccount}
                            onClick={() => {
                              setShowDeleteAccount(false);
                              setDeleteConfirmText('');
                            }}
                            className="px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold"
                          >
                            Batal
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => togglePanel('help')}
              aria-expanded={panel === 'help'}
              className="w-full bg-card rounded-[1.5rem] px-5 py-4 border border-border shadow-sm flex items-center gap-3 text-foreground font-medium text-sm hover:bg-peach/50 transition-colors"
            >
              <Mail className="w-4 h-4 text-accent" />
              <span>Bantuan</span>
            </button>
            {panel === 'help' && (
              <p className="bg-card border border-border rounded-3xl p-5 text-sm shadow-sm">
                Hubungi tim bantuan melalui email{' '}
                <a
                  className="text-accent underline"
                  href="mailto:support@noeeum.com"
                >
                  support@noeeum.com
                </a>
                .
              </p>
            )}

            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="w-full h-12 rounded-full bg-destructive text-destructive-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity mt-2 disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              <span>{signingOut ? 'Keluar...' : 'Keluar'}</span>
            </button>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
