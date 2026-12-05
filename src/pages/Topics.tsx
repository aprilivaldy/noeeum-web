import { useNavigate } from 'react-router-dom';
import { Briefcase, GraduationCap, Shuffle, Sparkles } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { TOPIC_CATEGORIES, TopicCategory } from '../data/mockData';

export default function Topics() {
  const navigate = useNavigate();

  const renderCategoryIcon = (icon: TopicCategory['icon']) => {
    switch (icon) {
      case 'graduation-cap':
        return <GraduationCap className="w-7 h-7 text-primary-foreground" />;
      case 'briefcase':
        return <Briefcase className="w-7 h-7 text-secondary-foreground" />;
      case 'sparkles':
        return <Sparkles className="w-7 h-7 text-accent-foreground" />;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="bg-primary pt-12 pb-8 px-6 rounded-b-[2rem]">
        <h1 className="text-2xl font-bold text-primary-foreground">
          Library Topik
        </h1>
        <p className="text-primary-foreground/85 text-sm mt-1">
          Pilih topik latihan yang sesuai
        </p>
      </header>

      <main className="px-6 mt-6 space-y-6">
        <button
          type="button"
          onClick={() => navigate('/practice')}
          className="w-full h-14 rounded-full bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:bg-primary-light transition-colors"
        >
          <Shuffle className="w-4 h-4" />
          <span>Latihan Acak Hari Ini</span>
        </button>

        <section className="space-y-4">
          <h2 className="text-base font-bold text-foreground">Kategori</h2>

          <div className="space-y-4">
            {TOPIC_CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => navigate('/practice')}
                className="w-full bg-card rounded-[1.5rem] p-4 border border-border shadow-sm hover:border-primary-soft hover:shadow-soft transition-all flex items-center gap-4 text-left"
              >
                <div
                  className={`w-16 h-16 rounded-2xl ${category.iconBgClass} flex items-center justify-center shrink-0`}
                >
                  {renderCategoryIcon(category.icon)}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-foreground text-base">
                    {category.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {category.description}
                  </p>
                  <p className="text-xs font-medium text-accent mt-2">
                    {category.countLabel}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
