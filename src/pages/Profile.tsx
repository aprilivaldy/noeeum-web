import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, LogOut, Mail, Settings, User } from 'lucide-react';
import { toast } from 'sonner';
import { BottomNav } from '../components/BottomNav';
import { USER_PROFILE } from '../data/mockData';

const profileKey = 'noeeum.profile';
const visibilityKey = 'noeeum.profile.showEmail';

function readProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey) ?? 'null');
    if (typeof saved?.name === 'string' && typeof saved.email === 'string') {
      return { name: saved.name as string, email: saved.email as string };
    }
  } catch {
    // Use the initial profile when browser storage is unavailable.
  }
  return { name: USER_PROFILE.name, email: USER_PROFILE.email };
}

export default function Profile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(readProfile);
  const [showEmail, setShowEmail] = useState(() => {
    try {
      return localStorage.getItem(visibilityKey) !== 'false';
    } catch {
      return true;
    }
  });
  const [panel, setPanel] = useState<'edit' | 'settings' | 'help' | null>(null);
  function togglePanel(next: NonNullable<typeof panel>) {
    setPanel(current => current === next ? null : next);
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name')).trim();
    const email = String(fields.get('email')).trim();
    if (!name) {
      toast.error('Masukkan nama profil.');
      return;
    }
    try {
      localStorage.setItem(profileKey, JSON.stringify({ name, email }));
    } catch {
      toast.error('Profil gagal disimpan di perangkat ini.');
      return;
    }
    setProfile({ name, email });
    setPanel(null);
    toast.success('Profil disimpan.');
  }

  function changeEmailVisibility(visible: boolean) {
    try {
      localStorage.setItem(visibilityKey, String(visible));
      setShowEmail(visible);
    } catch {
      toast.error('Pengaturan gagal disimpan di perangkat ini.');
    }
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="bg-primary pt-12 pb-16 px-6 rounded-b-[2rem]">
        <h1 className="text-2xl font-bold text-primary-foreground mb-6">
          Profil Saya
        </h1>

        <div className="flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-card flex items-center justify-center shadow-sm mb-3">
            <span className="text-2xl font-bold text-accent">
              {profile.name.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase()}
            </span>
          </div>
          <h2 className="text-xl font-bold text-primary-foreground">
            {profile.name}
          </h2>
          {showEmail && (
            <p className="text-sm text-primary-foreground/85 mt-0.5 break-all">
              {profile.email}
            </p>
          )}
        </div>
      </header>

      <main className="px-6 -mt-8 space-y-6">
        <section className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-primary-pale flex items-center justify-center">
                <Award className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="font-bold text-foreground text-base">
                  Level {USER_PROFILE.level}
                </p>
                <p className="text-xs text-muted-foreground">
                  {USER_PROFILE.levelTitleProfile}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-xl font-bold text-accent">
                {USER_PROFILE.points}
              </p>
              <p className="text-xs text-muted-foreground">Total Poin</p>
            </div>
          </div>

          <div className="h-2.5 bg-primary-pale rounded-full overflow-hidden mb-2">
            <div className="h-full w-3/4 bg-primary rounded-full" />
          </div>

          <p className="text-xs text-muted-foreground">
            {USER_PROFILE.pointsRemainingText}
          </p>
        </section>

        <section className="space-y-3">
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
            <form onSubmit={saveProfile} className="bg-card rounded-3xl border p-5 space-y-4">
              <label className="block text-sm font-medium">
                Nama
                <input name="name" defaultValue={profile.name} autoComplete="name" required
                  className="block w-full mt-1 rounded-xl border px-3 py-2" />
              </label>
              <label className="block text-sm font-medium">
                Email
                <input name="email" type="email" defaultValue={profile.email} autoComplete="email" required
                  className="block w-full mt-1 rounded-xl border px-3 py-2" />
              </label>
              <div className="flex gap-3">
                <button className="rounded-full bg-primary text-primary-foreground px-5 py-2" type="submit">Simpan</button>
                <button type="button" onClick={() => setPanel(null)}>Batal</button>
              </div>
            </form>
          )}

          <button
            type="button"
            onClick={() => togglePanel('settings')}
            aria-expanded={panel === 'settings'}
            className="w-full bg-card rounded-[1.5rem] px-5 py-4 border border-border shadow-sm flex items-center gap-3 text-foreground font-medium text-sm hover:bg-peach/50 transition-colors"
          >
            <Settings className="w-4 h-4 text-accent" />
            <span>Pengaturan</span>
          </button>
          {panel === 'settings' && (
            <label className="flex items-center gap-3 bg-card border rounded-3xl p-5 text-sm">
              <input type="checkbox" checked={showEmail} onChange={event => changeEmailVisibility(event.target.checked)} />
              Tampilkan email di profil
            </label>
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
            <p className="bg-card border rounded-3xl p-5 text-sm">
              Hubungi tim bantuan melalui email{' '}
              <a className="text-accent underline" href="mailto:support@noeeum.com">support@noeeum.com</a>.
            </p>
          )}
        </section>

        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="w-full h-14 rounded-full bg-destructive text-destructive-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </main>

      <BottomNav />
    </div>
  );
}
