import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Mic, TrendingUp } from 'lucide-react';
import { ONBOARDING_SLIDES } from '../data/mockData';

export default function Onboarding() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const navigate = useNavigate();

  const slide = ONBOARDING_SLIDES[currentSlide];

  const handleNext = () => {
    if (currentSlide < ONBOARDING_SLIDES.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else {
      navigate('/auth');
    }
  };

  const renderIcon = () => {
    switch (slide.icon) {
      case 'mic':
        return <Mic className="w-16 h-16 text-primary" />;
      case 'trending-up':
        return <TrendingUp className="w-16 h-16 text-accent" />;
      case 'award':
        return <Award className="w-16 h-16 text-foreground" />;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between p-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="px-4 py-2 text-sm font-medium text-accent hover:bg-primary-pale rounded-full transition-colors"
        >
          Lewati
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center max-w-md mx-auto text-center animate-fade-in">
        <div className="w-32 h-32 bg-primary-pale rounded-3xl shadow-soft flex items-center justify-center mb-8">
          {renderIcon()}
        </div>

        <h2 className="text-2xl font-bold text-foreground mb-3">{slide.title}</h2>
        <p className="text-muted-foreground text-base leading-relaxed mb-8">
          {slide.description}
        </p>

        <div className="flex items-center justify-center gap-2 mb-8">
          {ONBOARDING_SLIDES.map((item, index) => (
            <button
              key={item.title}
              type="button"
              aria-label={`Slide ${index + 1}`}
              onClick={() => setCurrentSlide(index)}
              className={`h-2 rounded-full transition-all ${
                index === currentSlide ? 'w-8 bg-primary' : 'w-2 bg-muted'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleNext}
          className="w-full max-w-xs h-12 rounded-full bg-primary text-primary-foreground font-semibold text-base hover:bg-primary-light transition-colors"
        >
          {slide.buttonText}
        </button>
      </div>

      <div className="h-8" />
    </div>
  );
}
