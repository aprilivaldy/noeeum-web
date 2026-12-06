import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="text-center max-w-md bg-card rounded-3xl border border-border shadow-soft p-8 animate-scale-in">
        <BrandLogo
          variant="icon"
          animated
          className="w-16 h-16 mx-auto mb-4"
        />
        <p className="text-sm font-semibold text-accent mb-2">Error 404</p>
        <h1 className="text-3xl font-bold text-foreground mb-3">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-sm text-muted-foreground mb-6">
          Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan.
        </p>
        <Link
          to="/dashboard"
          className="btn-press inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-light"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Dashboard</span>
        </Link>
      </div>
    </div>
  );
}
