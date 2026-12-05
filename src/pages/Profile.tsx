import { useNavigate } from 'react-router-dom';
import { Award, LogOut, Mail, Settings, User } from 'lucide-react';
import { toast } from 'sonner';
import { BottomNav } from '../components/BottomNav';
import { USER_PROFILE } from '../data/mockData';

export default function Profile() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="bg-primary pt-12 pb-16 px-6 rounded-b-[2rem]">
        <h1 className="text-2xl font-bold text-primary-foreground mb-6">
          Profil Saya
        </h1>

        <div className="flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-card flex items-center justify-center shadow-sm mb-3">
            <span className="text-2xl font-bold text-accent">
              {USER_PROFILE.initials}
            </span>
          </div>
          <h2 className="text-xl font-bold text-primary-foreground">
            {USER_PROFILE.name}
          </h2>
          <p className="text-sm text-primary-foreground/85 mt-0.5">
            {USER_PROFILE.email}
          </p>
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
            onClick={() => toast.info('Fitur segera hadir')}
            className="w-full bg-card rounded-[1.5rem] px-5 py-4 border border-border shadow-sm flex items-center gap-3 text-foreground font-medium text-sm hover:bg-peach/50 transition-colors"
          >
            <User className="w-4 h-4 text-accent" />
            <span>Edit Profil</span>
          </button>

          <button
            type="button"
            onClick={() => toast.info('Fitur segera hadir')}
            className="w-full bg-card rounded-[1.5rem] px-5 py-4 border border-border shadow-sm flex items-center gap-3 text-foreground font-medium text-sm hover:bg-peach/50 transition-colors"
          >
            <Settings className="w-4 h-4 text-accent" />
            <span>Pengaturan</span>
          </button>

          <button
            type="button"
            onClick={() => toast.info('Hubungi support@noeeum.com')}
            className="w-full bg-card rounded-[1.5rem] px-5 py-4 border border-border shadow-sm flex items-center gap-3 text-foreground font-medium text-sm hover:bg-peach/50 transition-colors"
          >
            <Mail className="w-4 h-4 text-accent" />
            <span>Bantuan</span>
          </button>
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
