import { Award, Medal, Star, Target, TrendingUp, Trophy } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import {
  ACHIEVEMENTS,
  LEADERBOARD,
  LeaderboardEntry,
  USER_PROFILE,
  WEEKLY_CHART_DATA,
} from '../data/mockData';

const Y_TICKS = [100, 75, 50, 25, 0];

export default function Progress() {
  const renderRankIcon = (icon: LeaderboardEntry['icon']) => {
    switch (icon) {
      case 'trophy':
        return <Trophy className="w-6 h-6 text-accent" />;
      case 'medal':
        return <Medal className="w-6 h-6 text-muted-foreground" />;
      case 'star':
        return <Star className="w-6 h-6 text-primary" />;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="bg-primary pt-12 pb-12 px-6 rounded-b-[2rem]">
        <h1 className="text-2xl font-bold text-primary-foreground">
          Progress Tracker
        </h1>
        <p className="text-primary-foreground/85 text-sm mt-1">
          Pantau perkembangan Anda
        </p>
      </header>

      <main className="px-6 -mt-6 space-y-6">
        <section className="bg-secondary rounded-[1.5rem] p-6 shadow-sm">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-secondary-foreground/80">
                Level {USER_PROFILE.level}
              </p>
              <h2 className="text-xl font-bold text-secondary-foreground mt-0.5">
                {USER_PROFILE.levelTitleProgress}
              </h2>
            </div>
            <Target className="w-10 h-10 text-secondary-foreground" />
          </div>

          <p className="text-3xl font-bold text-secondary-foreground mb-3">
            {USER_PROFILE.points}
          </p>

          <div className="h-3 bg-foreground/20 rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-accent rounded-full"
              style={{ width: '82.67%' }}
            />
          </div>

          <p className="text-xs text-secondary-foreground/80">
            {USER_PROFILE.pointsRemainingText}
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground mb-4">
            <TrendingUp className="w-5 h-5 text-accent" />
            <span>Grafik Mingguan</span>
          </h2>

          <div className="bg-card rounded-[1.5rem] p-6 border border-border shadow-sm">
            <div className="flex">
              <div className="flex flex-col justify-between h-48 pr-4 text-xs text-muted-foreground text-right select-none">
                {Y_TICKS.map((tick) => (
                  <span key={tick} className="leading-none">
                    {tick}
                  </span>
                ))}
              </div>

              <div className="flex-1 relative h-48">
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                  {Y_TICKS.map((tick) => (
                    <div key={tick} className="border-b border-border w-full" />
                  ))}
                </div>

                <svg className="w-full h-full overflow-visible relative z-10">
                  <defs>
                    <linearGradient
                      id="lineGradient"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="hsl(var(--primary))" />
                      <stop offset="100%" stopColor="hsl(var(--accent))" />
                    </linearGradient>
                  </defs>
                  <polyline
                    fill="none"
                    stroke="url(#lineGradient)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points="0,22 16.6667,18 33.3333,15 50,12 66.6667,100 83.3333,100 100,100"
                  />
                  {WEEKLY_CHART_DATA.map((item, idx) =>
                    item.score !== null ? (
                      <circle
                        key={item.day}
                        cx={`${(idx / 6) * 100}%`}
                        cy={`${100 - item.score}%`}
                        r="3.5"
                        fill="hsl(var(--accent))"
                      />
                    ) : null
                  )}
                </svg>
              </div>
            </div>

            <div className="flex justify-between pl-10 mt-3 text-xs text-muted-foreground">
              {WEEKLY_CHART_DATA.map((item) => (
                <span key={item.day}>{item.day}</span>
              ))}
            </div>
          </div>
        </section>

        <section>
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground mb-4">
            <span>🏆</span>
            <span>Top 3 Minggu Ini</span>
          </h2>

          <div className="space-y-3">
            {LEADERBOARD.map((entry) => (
              <div
                key={entry.name}
                className={`rounded-[1.5rem] p-4 flex items-center justify-between ${
                  entry.isCurrentUser
                    ? 'bg-secondary'
                    : 'bg-card border border-border shadow-sm'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  {renderRankIcon(entry.icon)}
                  <div>
                    <p className="font-bold text-foreground text-sm">
                      {entry.name}
                    </p>
                    <p
                      className={`text-xs ${
                        entry.isCurrentUser
                          ? 'text-secondary-foreground/80'
                          : 'text-muted-foreground'
                      }`}
                    >
                      Rank #{entry.rank}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p
                    className={`font-bold text-base ${
                      entry.isCurrentUser
                        ? 'text-secondary-foreground'
                        : 'text-accent'
                    }`}
                  >
                    {entry.points}
                  </p>
                  <p
                    className={`text-xs ${
                      entry.isCurrentUser
                        ? 'text-secondary-foreground/80'
                        : 'text-muted-foreground'
                    }`}
                  >
                    poin
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground mb-4">
            <Award className="w-5 h-5 text-accent" />
            <span>Pencapaian</span>
          </h2>

          <div className="grid grid-cols-2 gap-4">
            {ACHIEVEMENTS.map((badge) => (
              <div
                key={badge.title}
                className={`rounded-[1.5rem] p-6 flex flex-col items-center text-center gap-2 ${
                  badge.unlocked
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground grayscale opacity-60'
                }`}
              >
                <span className="text-3xl">{badge.emoji}</span>
                <p className="text-xs font-semibold">{badge.title}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
