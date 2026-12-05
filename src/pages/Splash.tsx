import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic } from 'lucide-react';

export default function Splash() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      navigate('/onboarding', { replace: true });
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-primary flex flex-col items-center justify-center p-6 animate-fade-in">
      <div className="flex flex-col items-center text-center">
        <div className="w-24 h-24 bg-card rounded-3xl shadow-glow flex items-center justify-center mb-6 animate-scale-in">
          <Mic className="w-12 h-12 text-primary" />
        </div>
        <h1 className="text-5xl font-bold text-primary-foreground mb-2 tracking-tight">
          Noeeum
        </h1>
        <p className="text-primary-foreground/85 text-base">
          Speak Smarter, Speak Confidently.
        </p>
        <div className="mt-8 flex items-center gap-2">
          <span className="w-2 h-2 bg-card rounded-full animate-bounce [animation-delay:-0.3s]" />
          <span className="w-2 h-2 bg-card rounded-full animate-bounce [animation-delay:-0.15s]" />
          <span className="w-2 h-2 bg-card rounded-full animate-bounce" />
        </div>
      </div>
    </div>
  );
}
