import { ArrowLeft, Lock, ShieldCheck, Trash2, Webhook } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LANGUAGES, useLanguage } from '../hooks/useLanguage.jsx';

const PRIVACY_CONTENT = {
  en: {
    back: 'Back to Home',
    eyebrow: 'Privacy & Strava API Compliance',
    title: 'Privacy Policy',
    updated: 'Last updated: December 11, 2026',
    intro:
      'Strava Recap ("we", "our", "the application") is an independent personal analytics and year-in-review tool powered by the Strava API. We are committed to protecting your privacy and complying strictly with the Strava API Agreement.',
    sections: [
      {
        title: '1. Data We Collect',
        items: [
          'Basic athlete profile information (name, athlete ID, profile picture URL) provided during Strava OAuth 2.0 authentication.',
          'Activity metadata and summary statistics (activity name, sport type, distance, moving/elapsed time, elevation gain, speed, heart rate, calories, timestamps, and summary route polylines) within the read-only scopes you authorize (read, activity:read, and optionally activity:read_all).',
          'Photos you voluntarily upload to generate custom Photo Wrapped posters.',
        ],
      },
      {
        title: '2. How We Use Your Data',
        items: [
          'Solely to generate your personal analytics, personal records, maps report, and downloadable year-in-review visuals.',
          'Your Strava data is strictly private to your account and is never displayed to other users.',
          'We NEVER sell, rent, or share your Strava data with third parties, advertisers, or data brokers.',
          'We NEVER use your Strava data to train artificial intelligence or machine learning models.',
        ],
      },
      {
        title: '3. Data Security & Storage',
        items: [
          'All OAuth access and refresh tokens are encrypted at rest using AES-256-GCM and stored in HTTP-only secure cookies/session storage, never exposed to client-side JavaScript.',
          'All traffic between your browser and our servers is encrypted via HTTPS.',
        ],
      },
      {
        title: '4. Data Retention, Webhooks & Deletion',
        items: [
          'We listen to Strava Webhook events in real time so that when you update or delete an activity on Strava, our database reflects those changes automatically.',
          'You can disconnect your Strava account and permanently delete all stored tokens, activities, summaries, and uploaded photos at any time using the "Disconnect Strava" button in the navigation bar.',
          'If you revoke access directly from your Strava Account Settings (My Apps), Strava sends a deauthorization webhook and we automatically purge all your account data and tokens.',
        ],
      },
      {
        title: '5. Strava Attribution & Independence',
        items: [
          'This application is Powered by Strava, but is an independent project and is not affiliated with, endorsed, or sponsored by Strava, Inc.',
        ],
      },
    ],
    contactTitle: 'Contact & Data Requests',
    contactDesc:
      'If you have questions about this Privacy Policy or wish to request manual data deletion, please contact the site administrator via your connected account domain.',
  },
  id: {
    back: 'Kembali ke Beranda',
    eyebrow: 'Privasi & Kepatuhan API Strava',
    title: 'Kebijakan Privasi',
    updated: 'Terakhir diperbarui: 11 Desember 2026',
    intro:
      'Strava Recap ("kami", "aplikasi") adalah alat analitik pribadi dan rangkuman tahunan independen yang didukung oleh Strava API. Kami berkomitmen melindungi privasi Anda dan mematuhi sepenuhnya Strava API Agreement.',
    sections: [
      {
        title: '1. Data yang Kami Kumpulkan',
        items: [
          'Informasi profil atlet dasar (nama, ID atlet, URL foto profil) yang diberikan saat autentikasi Strava OAuth 2.0.',
          'Metadata dan statistik ringkasan aktivitas (nama aktivitas, jenis olahraga, jarak, waktu gerak/total, elevasi, kecepatan, detak jantung, kalori, waktu lokal, dan ringkasan rute polyline) sesuai cakupan izin baca yang Anda setujui (read, activity:read, dan opsional activity:read_all).',
          'Foto yang Anda unggah secara sukarela untuk membuat poster Photo Wrapped.',
        ],
      },
      {
        title: '2. Cara Kami Menggunakan Data Anda',
        items: [
          'Hanya untuk menghasilkan analitik pribadi, rekor pribadi, laporan peta, dan visual rangkuman tahunan milik Anda sendiri.',
          'Data Strava Anda bersifat pribadi untuk akun Anda sendiri dan tidak pernah ditampilkan kepada pengguna lain.',
          'Kami TIDAK PERNAH menjual, menyewakan, atau membagikan data Strava Anda kepada pihak ketiga, pengiklan, atau broker data.',
          'Kami TIDAK PERNAH menggunakan data Strava Anda untuk melatih model kecerdasan buatan (AI) atau machine learning.',
        ],
      },
      {
        title: '3. Keamanan & Penyimpanan Data',
        items: [
          'Seluruh token akses dan refresh OAuth dienkripsi saat disimpan menggunakan AES-256-GCM dan dikelola melalui cookie HTTP-only yang aman, tanpa pernah terekspos ke JavaScript browser.',
          'Seluruh komunikasi antara browser Anda dan server kami dienkripsi menggunakan HTTPS.',
        ],
      },
      {
        title: '4. Retensi Data, Webhook & Penghapusan',
        items: [
          'Kami menerima event Webhook Strava secara real-time sehingga saat Anda mengubah atau menghapus aktivitas di Strava, database kami ikut diperbarui secara otomatis.',
          'Anda dapat memutuskan koneksi akun Strava dan menghapus seluruh token, aktivitas, ringkasan, serta foto yang diunggah secara permanen kapan saja melalui tombol "Disconnect Strava" di bilah navigasi.',
          'Jika Anda mencabut izin akses langsung dari Pengaturan Akun Strava (My Apps), Strava akan mengirim webhook deotorisasi dan kami akan otomatis menghapus seluruh data akun serta token Anda.',
        ],
      },
      {
        title: '5. Atribusi Strava & Independensi',
        items: [
          'Aplikasi ini Powered by Strava, namun merupakan proyek independen dan tidak berafiliasi, didukung, atau disponsori oleh Strava, Inc.',
        ],
      },
    ],
    contactTitle: 'Kontak & Permintaan Data',
    contactDesc:
      'Jika Anda memiliki pertanyaan mengenai Kebijakan Privasi ini atau ingin mengajukan penghapusan data secara manual, silakan hubungi administrator situs melalui domain aplikasi ini.',
  },
};

export function PrivacyPolicyPage() {
  const { lang, setLang } = useLanguage();
  const content = PRIVACY_CONTENT[lang === 'id' || lang === 'su' ? 'id' : 'en'];

  return (
    <div className="min-h-screen bg-[#090909] text-white">
      <header className="border-b border-zinc-800/80 bg-[#090909]/90 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-zinc-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{content.back}</span>
          </Link>

          <div
            className="inline-flex items-center rounded-lg border border-zinc-800 bg-[#141414] p-0.5"
            role="group"
            aria-label="Language"
          >
            {LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLang(item.code)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                  lang === item.code
                    ? 'bg-[#FC4C02] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {item.short}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-8">
        <div className="space-y-3 border-b border-zinc-800/80 pb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#FC4C02]">
            <ShieldCheck className="w-4 h-4" />
            <span>{content.eyebrow}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            {content.title}
          </h1>
          <p className="text-xs text-zinc-500">{content.updated}</p>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed pt-2">
            {content.intro}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#FC4C02] shrink-0 mt-0.5" />
            <div className="text-xs text-zinc-300">
              <p className="font-semibold text-white mb-1">AES-256-GCM</p>
              <p className="text-zinc-400">Encrypted OAuth tokens</p>
            </div>
          </div>
          <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 flex items-start gap-3">
            <Webhook className="w-5 h-5 text-[#FC4C02] shrink-0 mt-0.5" />
            <div className="text-xs text-zinc-300">
              <p className="font-semibold text-white mb-1">Webhook Sync</p>
              <p className="text-zinc-400">Real-time update & deauth</p>
            </div>
          </div>
          <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 flex items-start gap-3">
            <Trash2 className="w-5 h-5 text-[#FC4C02] shrink-0 mt-0.5" />
            <div className="text-xs text-zinc-300">
              <p className="font-semibold text-white mb-1">Instant Purge</p>
              <p className="text-zinc-400">1-click disconnect & delete</p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {content.sections.map((section) => (
            <section
              key={section.title}
              className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6 space-y-3"
            >
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {section.title}
              </h2>
              <ul className="space-y-2 text-sm text-zinc-300 leading-relaxed list-disc pl-5">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <section className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-white">{content.contactTitle}</h2>
          <p className="text-sm text-zinc-400 leading-relaxed">{content.contactDesc}</p>
        </section>
      </main>
    </div>
  );
}
export default PrivacyPolicyPage;
