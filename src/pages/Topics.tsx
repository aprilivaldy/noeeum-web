import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Clock,
  GraduationCap,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  PRACTICE_TOPICS,
  TOPIC_CATEGORIES,
  type TopicCategory,
} from '../data/mockData';

export default function Topics() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get('kategori') ?? 'all';

  const filteredTopics = useMemo(() => {
    if (selectedCategory === 'all') return PRACTICE_TOPICS;
    return PRACTICE_TOPICS.filter(
      (topic) => topic.categoryId === selectedCategory
    );
  }, [selectedCategory]);

  const renderCategoryIcon = (icon: TopicCategory['icon']) => {
    switch (icon) {
      case 'graduation-cap':
        return <GraduationCap className="w-6 h-6 text-primary-foreground" />;
      case 'briefcase':
        return <Briefcase className="w-6 h-6 text-secondary-foreground" />;
      case 'sparkles':
        return <Sparkles className="w-6 h-6 text-accent-foreground" />;
    }
  };

  const selectCategory = (categoryId: string) => {
    if (categoryId === 'all' || selectedCategory === categoryId) {
      setSearchParams({});
    } else {
      setSearchParams({ kategori: categoryId });
    }
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <section className="rounded-[2rem] bg-primary p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
              Library Topik
            </h1>
            <p className="text-primary-foreground/85 text-sm sm:text-base mt-1">
              Pilih kategori atau topik spesifik yang ingin Anda latih hari ini
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/practice?mode=acak')}
            className="btn-press inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-card text-foreground font-semibold text-sm shadow-sm hover:bg-peach shrink-0"
          >
            <Shuffle className="w-4 h-4 text-accent" />
            <span>Latihan Acak Hari Ini</span>
          </button>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-foreground">Kategori</h2>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="text-xs font-semibold text-accent hover:underline"
              >
                Tampilkan semua
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {TOPIC_CATEGORIES.map((category, idx) => {
              const isSelected = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => selectCategory(category.id)}
                  aria-pressed={isSelected}
                  className={`group hover-lift btn-press bg-card rounded-[1.5rem] p-5 border shadow-sm flex items-center gap-4 text-left animate-fade-in-up stagger-${idx + 1} ${
                    isSelected
                      ? 'border-accent ring-2 ring-accent/20 shadow-soft'
                      : 'border-border hover:border-primary-soft'
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl ${category.iconBgClass} flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3`}
                  >
                    {renderCategoryIcon(category.icon)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-foreground text-base">
                      {category.title}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                      {category.description}
                    </p>
                    <p className="text-xs font-medium text-accent mt-2">
                      {category.countLabel}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-foreground">
              Topik Latihan ({filteredTopics.length})
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTopics.map((topic, idx) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => navigate(`/practice?topik=${topic.id}`)}
                className={`group hover-lift btn-press bg-card rounded-[1.5rem] p-6 border border-border shadow-sm hover:border-primary-soft text-left flex flex-col justify-between gap-4 animate-fade-in-up stagger-${(idx % 6) + 1}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="rounded-full bg-primary-pale px-2.5 py-1 text-xs font-semibold text-accent">
                      {topic.categoryLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="w-3.5 h-3.5" />
                      {topic.durationHint}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-foreground group-hover:text-accent transition-colors">
                    {topic.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    {topic.prompt}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                  <span>Mulai topik ini</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
