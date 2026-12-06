import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';

export default function Privacy() {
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
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Sesuai UU No. 27 Tahun 2022 (UU PDP)</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
            Kebijakan Privasi NOEEUM
          </h1>
          <p className="text-sm text-primary-foreground/85 mt-2">
            Terakhir diperbarui: Desember 2026
          </p>
        </section>

        <div className="bg-card rounded-[1.5rem] border border-border p-6 sm:p-8 shadow-sm space-y-6 text-sm text-foreground/85 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              1. Data yang Kami Kumpulkan
            </h2>
            <p>
              Untuk menjalankan fitur latihan berbicara di NOEEUM, kami hanya
              mengumpulkan data yang Anda berikan secara langsung:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Data akun:</strong> nama, alamat email, dan foto profil
                (jika masuk dengan Google).
              </li>
              <li>
                <strong>Rekaman suara latihan:</strong> audio yang Anda rekam
                atau unggah di halaman Practice.
              </li>
              <li>
                <strong>Hasil latihan:</strong> transkrip ucapan, skor, metrik
                berbicara, umpan balik AI, serta jadwal latihan Anda.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Lock className="w-4 h-4 text-accent" />
              <span>2. Penyimpanan &amp; Keamanan Data</span>
            </h2>
            <p>
              Semua data disimpan di <strong>Supabase</strong> dengan aturan
              keamanan tingkat baris (<em>Row Level Security</em>) dan folder
              penyimpanan privat. Hanya akun Anda sendiri yang dapat mengakses,
              memutar, mengedit, atau menghapus rekaman Anda. File audio diakses
              menggunakan tautan sementara (<em>signed URL</em>) yang memiliki
              masa berlaku terbatas.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              3. Pemrosesan dengan AI
            </h2>
            <p>
              Saat Anda menekan <strong>Analisis dengan AI</strong>, rekaman
              suara dikirim melalui fungsi server aman kami ke layanan AI
              (Google Gemini) semata-mata untuk menghasilkan transkrip, skor,
              dan saran perbaikan berbicara Anda. Kami tidak menjual atau
              membagikan rekaman suara Anda kepada pihak ketiga untuk iklan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              4. Kendali &amp; Hak Anda atas Data (UU PDP)
            </h2>
            <p>Anda memegang kendali penuh atas data pribadi dan rekaman Anda:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Mengedit rekaman:</strong> ubah judul sesi atau perbaiki
                transkrip melalui halaman{' '}
                <Link to="/progress" className="text-accent underline">
                  Progress
                </Link>
                .
              </li>
              <li>
                <strong>Mengunduh data:</strong> unduh file audio rekaman Anda
                masing-masing atau ekspor seluruh riwayat dalam format JSON di{' '}
                <Link to="/profile" className="text-accent underline">
                  Profil → Privasi &amp; Data Saya
                </Link>
                .
              </li>
              <li>
                <strong>Menghapus file audio saja:</strong> hapus suara asli
                dari penyimpanan privat sambil tetap menyimpan skor dan
                transkrip.
              </li>
              <li>
                <strong>Menghapus sesi atau semua rekaman:</strong> hapus satu
                per satu atau hapus seluruh rekaman sekaligus kapan saja.
              </li>
              <li>
                <strong>Menghapus akun permanen:</strong> hapus akun beserta
                seluruh file audio dan catatan terkait secara permanen dari
                halaman Profil.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              5. Hubungi Kami
            </h2>
            <p>
              Jika Anda memiliki pertanyaan terkait privasi atau ingin meminta
              bantuan penghapusan data, hubungi kami melalui email{' '}
              <a
                href="mailto:support@noeeum.com"
                className="text-accent underline"
              >
                support@noeeum.com
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>© 2026 NOEEUM</span>
          <Link to="/terms" className="hover:text-foreground underline">
            Syarat &amp; Ketentuan
          </Link>
        </div>
      </footer>
    </div>
  );
}
