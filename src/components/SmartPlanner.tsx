import { CalendarDays, Mic } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PracticePlan } from '../data/smartPlanner';

const formatDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' });
const dayInMs = 86_400_000;

export function SmartPlanner({ plan }: { plan: PracticePlan }) {
  const eventDay = Date.parse(plan.eventDate);
  const today = new Date();
  const localDay = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const daysLeft = (eventDay - localDay) / dayInMs;
  const countdown = daysLeft > 0 ? `${daysLeft} hari lagi` : daysLeft === 0 ? 'Hari ini' : 'Sudah berlalu';
  const completed = plan.sessions.filter((session) => session.completed).length;
  const progress = plan.sessions.length ? Math.round(100 * completed / plan.sessions.length) : 0;

  return (
    <section aria-labelledby="smart-planner-title">
      <h2 id="smart-planner-title" className="flex items-center gap-2 text-lg font-bold mb-4">
        <CalendarDays aria-hidden="true" className="w-5 h-5 text-accent" />
        Smart Planner
      </h2>
      <div className="grid gap-6 rounded-[1.5rem] border border-border bg-card p-6 shadow-sm md:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{plan.type}</p>
          <h3 className="mt-1 text-xl font-bold">{plan.name}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <time dateTime={plan.eventDate}>{formatDate.format(eventDay)}</time>
            <span className="rounded-full bg-primary-pale px-2.5 py-1 text-xs font-semibold text-accent">{countdown}</span>
          </div>
          <div className="mt-5 flex justify-between text-sm font-semibold">
            <span>Progress persiapan</span>
            <span>{progress}%</span>
          </div>
          <div role="progressbar" aria-label="Progress persiapan" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}
            className="mt-2 h-2 overflow-hidden rounded-full bg-primary-pale">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">{completed} dari {plan.sessions.length} latihan selesai</p>
        </div>
        <div>
          <h3 className="text-base font-bold">Jadwal latihan</h3>
          <ol className="mt-1 divide-y divide-border">
            {plan.sessions.map((session) => (
              <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-xs text-muted-foreground">{formatDate.format(eventDay - session.daysBefore * dayInMs)}</p>
                  <p className="text-sm font-medium">{session.title}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${session.completed ? 'bg-primary-pale text-accent' : 'bg-muted text-muted-foreground'}`}>
                  {session.completed ? 'Selesai' : 'Belum selesai'}
                </span>
              </li>
            ))}
          </ol>
          <Link to="/practice" className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary-light md:w-fit">
            <Mic aria-hidden="true" className="h-5 w-5" /> Mulai latihan
          </Link>
        </div>
      </div>
    </section>
  );
}
