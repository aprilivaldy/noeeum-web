import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';

export default function Terms() {
  const { user } = useAuth();
  const backPath = user ? '/dashboard' : '/';

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to={backPath}
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </Link>
          <Link to="/" className="flex items-center hover:opacity-95 transition-opacity">
            <BrandLogo variant="nav" className="h-8 sm:h-9 w-auto" />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-fade-in">
        <section className="rounded-[2rem] bg-primary p-6 sm:p-8 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1 text-xs font-semibold text-accent mb-3">
            <FileText className="w-3.5 h-3.5" />
            <span>Ketentuan Penggunaan Layanan</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
            Syarat &amp; Ketentuan NOEEUM
          </h1>
          <p className="text-sm text-primary-foreground/85 mt-2">
            Terakhir diperbarui: Desember 2026
          </p>
        </section>

        <div className="bg-card rounded-[1.5rem] border border-border p-6 sm:p-8 shadow-sm space-y-6 text-sm text-foreground/85 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              1. Tujuan Layanan
            </h2>
            <p>
              NOEEUM adalah platform latihan public speaking berbasis web yang
              membantu Anda berlatih presentasi, wawancara, dan penyampaian
              pesan melalui simulasi suara dan umpan balik AI.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              2. Kepemilikan Konten &amp; Rekaman
            </h2>
            <p>
              Seluruh rekaman suara, transkrip, dan materi latihan yang Anda
              buat atau unggah tetap sepenuhnya menjadi milik Anda. Anda bebas
              mengedit, mengunduh, atau menghapus rekaman tersebut kapan saja.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              3. Sifat Umpan Balik AI
            </h2>
            <p>
              Skor, analisis tempo/intonasi, dan saran yang dihasilkan AI
              bersifat referensi pembelajaran untuk membantu latihan Anda, bukan
              penilaian resmi atau jaminan hasil wawancara/ujian tertentu.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              4. Penggunaan Wajar
            </h2>
            <p>
              Anda setuju untuk menggunakan NOEEUM secara wajar, tidak
              mengunggah konten yang melanggar hukum atau hak cipta pihak lain,
              dan tidak mencoba mengakses data pengguna lain atau menyalahgunakan
              layanan AI otomatis secara berlebihan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              5. Privasi &amp; Penghapusan Akun
            </h2>
            <p>
              Pengelolaan data pribadi dijelaskan secara lengkap pada{' '}
              <Link to="/privacy" className="text-accent underline">
                Kebijakan Privasi
              </Link>
              . Anda dapat berhenti menggunakan layanan dan menghapus akun Anda
              kapan saja melalui menu Profil.
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>© 2026 NOEEUM</span>
          <Link to="/privacy" className="hover:text-foreground underline">
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
