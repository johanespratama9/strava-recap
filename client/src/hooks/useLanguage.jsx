import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'sw_lang';

export const LANGUAGES = [
  { code: 'su', label: 'Sunda', short: 'SU' },
  { code: 'id', label: 'Indonesia', short: 'ID' },
  { code: 'en', label: 'English', short: 'EN' },
];

export const LANDING_TRANSLATIONS = {
  su: {
    navConnect: 'Sambungkeun Strava',
    navDashboard: 'Buka Dasbor',
    badge: 'STRAVA RECAP',
    heroLine1: 'Taun Anjeun.',
    heroLine2: 'Léngkah Anjeun.',
    heroHighlight: 'Carita Anjeun.',
    heroDesc:
      'Robah unggal kagiatan olahraga jadi carita taunan anu pantes dipiéling. Sambungkeun akun Strava anjeun pikeun muka analitik édisi husus, rékor pribadi anu kajamin, sarta 11 slide carita taunan anu siap dibagikeun.',
    oauthMissingPrefix: 'Kredensial OAuth server (',
    oauthMissingAnd: ' & ',
    oauthMissingSuffix: ') tacan disetél. Tambahkeun dina ',
    ctaDashboard: 'Buka Dasbor 2026 Anjeun',
    ctaConnect: 'Sambungkeun jeung Strava',
    ctaHow: 'Kumaha Carana',
    privateLabel: 'Asupkeun kagiatan pribadi (ménta idin ',
    privateLabelEnd: ')',
    sampleLabel: 'Conto Tampilan',
    sampleBadge: 'Rangkuman 2026',
    sampleTitle: 'JARAK ANU DITEMPUH',
    sampleActivities: 'Kagiatan',
    sampleElevation: 'Tanjakan',
    sampleActiveDays: 'Poé Aktif',
    sampleFooterLeft: '11 Slide Carita Interaktif',
    sampleFooterRight: 'Ekspor 9:16 • 4:5 • 1:1',
    featuresEyebrow: 'DIJIEUN KEUR ATLET',
    featuresTitle: 'Leuwih ti sakadar angka. Sadaya usum latihan anjeun, diringkes.',
    features: [
      {
        title: 'Taun Anjeun dina Angka',
        desc: 'Total jarak taunan anu akurat, waktu gerak, tanjakan élévasi, poé aktif, sarta kalori lamun kacatet.',
      },
      {
        title: 'Rékor Pribadi',
        desc: 'Catatan waktu panggancangna, lumpat sarta sapedahan pangjauhna, jeung tanjakan pangluhurna tanpa angka palsu.',
      },
      {
        title: 'Performa Lumpat',
        desc: 'Lacak kamekaran pace dina min/km, trén jarak, sarta konsisténsi bulanan sapanjang taun.',
      },
      {
        title: 'Wawasan Kagiatan',
        desc: 'Téangan, saring, sarta urutkeun unggal lumpat, sapedah, jalan kaki, atawa renang nganggo grafik anu rapih.',
      },
      {
        title: 'Carita 11 Slide',
        desc: 'Tampilan layar pinuh anu interaktif kalayan transisi mulus, navigasi keyboard, jeung geser layar dina HP.',
      },
      {
        title: 'Bagikeun Carita Anjeun',
        desc: 'Ekspor hiji-hiji slide, kartu ringkasan ahir, atawa sadaya slide jadi ZIP dina format 9:16, 4:5, jeung 1:1.',
      },
    ],
    howEyebrow: 'KUMAHA CARANA',
    howTitle: 'Tina catetan Strava jadi carita anu siap dibagikeun dina opat léngkah.',
    steps: [
      { title: 'Sambungkeun akun Strava', desc: 'Otorisasi aman ngaliwatan Strava OAuth 2.0.' },
      { title: 'Sinkronkeun kagiatan', desc: 'Impor otomatis sacara bertahap tanpa data ganda.' },
      { title: 'Jieun Recap anjeun', desc: 'Itung statistik taunan, rékor pribadi, jeung profil atlet.' },
      { title: 'Bagikeun prestasi anjeun', desc: 'Unduh gambar résolusi luhur keur Instagram atawa babaturan.' },
    ],
    privacyBadge: 'Privasi & Kaamanan Utama',
    privacyTitle: 'Data latihan anjeun tetep aman milik anjeun.',
    privacyDesc:
      'Kami ngan ménta idin maca wungkul (read jeung activity:read). Token OAuth dienkripsi nganggo AES-256-GCM, teu pernah dibuka ka JavaScript browser, sarta bisa dicabut iraha waé tina dasbor.',
    privacyTag: 'Enkripsi AES-256-GCM • Izin Maca Wungkul',
    footerTagline: 'Unggal Léngkah Boga Carita.',
    footerPowered: 'Didukung ku Strava API • Dijieun keur Atlet',
  },
  id: {
    navConnect: 'Hubungkan Strava',
    navDashboard: 'Buka Dasbor',
    badge: 'STRAVA RECAP',
    heroLine1: 'Tahunmu.',
    heroLine2: 'Langkahmu.',
    heroHighlight: 'Ceritamu.',
    heroDesc:
      'Ubah setiap aktivitas olahraga menjadi kilas balik tahunan yang berkesan. Hubungkan akun Strava Anda untuk melihat analitik editorial, rekor pribadi terverifikasi, dan 11 slide cerita interaktif siap bagikan.',
    oauthMissingPrefix: 'Kredensial OAuth server (',
    oauthMissingAnd: ' & ',
    oauthMissingSuffix: ') belum dikonfigurasi. Tambahkan di ',
    ctaDashboard: 'Buka Dasbor 2026 Anda',
    ctaConnect: 'Hubungkan dengan Strava',
    ctaHow: 'Cara Kerja',
    privateLabel: 'Sertakan aktivitas privat (meminta izin ',
    privateLabelEnd: ')',
    sampleLabel: 'Pratinjau Contoh',
    sampleBadge: 'Kilas Balik 2026',
    sampleTitle: 'JARAK YANG DITEMPUH',
    sampleActivities: 'Aktivitas',
    sampleElevation: 'Elevasi',
    sampleActiveDays: 'Hari Aktif',
    sampleFooterLeft: '11 Slide Cerita Interaktif',
    sampleFooterRight: 'Ekspor 9:16 • 4:5 • 1:1',
    featuresEyebrow: 'DIBUAT UNTUK ATLET',
    featuresTitle: 'Lebih dari sekadar angka. Seluruh musim latihan Anda, dirangkum.',
    features: [
      {
        title: 'Tahun Anda dalam Angka',
        desc: 'Total jarak tahunan yang akurat, waktu bergerak, total elevasi, hari aktif, dan kalori jika tercatat.',
      },
      {
        title: 'Rekor Pribadi',
        desc: 'Catatan tercepat, lari dan bersepeda terjauh, serta puncak elevasi yang dapat diverifikasi.',
      },
      {
        title: 'Performa Lari',
        desc: 'Pantau perkembangan pace dalam min/km, tren jarak, dan konsistensi bulanan sepanjang tahun.',
      },
      {
        title: 'Wawasan Aktivitas',
        desc: 'Cari, saring, dan urutkan setiap lari, bersepeda, jalan kaki, atau renang dengan grafik yang bersih.',
      },
      {
        title: 'Cerita 11 Slide',
        desc: 'Slide layar penuh interaktif dengan animasi halus, navigasi keyboard, dan sentuhan geser.',
      },
      {
        title: 'Bagikan Cerita Anda',
        desc: 'Ekspor tiap slide, kartu ringkasan akhir, atau semua slide sebagai ZIP dalam format 9:16, 4:5, dan 1:1.',
      },
    ],
    howEyebrow: 'CARA KERJA',
    howTitle: 'Dari log Strava mentah menjadi cerita siap bagikan dalam empat langkah.',
    steps: [
      { title: 'Hubungkan akun Strava', desc: 'Otorisasi aman melalui Strava OAuth 2.0.' },
      { title: 'Sinkronkan aktivitas', desc: 'Impor bertahap dan cegah duplikasi data latihan.' },
      { title: 'Buat Recap Anda', desc: 'Hitung statistik tahunan, rekor pribadi, dan profil atlet.' },
      { title: 'Bagikan pencapaian Anda', desc: 'Unduh kartu resolusi tinggi untuk Instagram atau teman.' },
    ],
    privacyBadge: 'Privasi & Keamanan Utama',
    privacyTitle: 'Data latihan Anda tetap milik Anda.',
    privacyDesc:
      'Kami hanya meminta izin baca (read dan activity:read). Token OAuth dienkripsi dengan AES-256-GCM, tidak pernah terekspos ke browser, dan dapat diputus kapan saja dari dasbor.',
    privacyTag: 'Enkripsi AES-256-GCM • Izin Baca Saja',
    footerTagline: 'Setiap Langkah Punya Cerita.',
    footerPowered: 'Didukung oleh Strava API • Dibuat untuk Atlet',
  },
  en: {
    navConnect: 'Connect with Strava',
    navDashboard: 'Open Dashboard',
    badge: 'STRAVA RECAP',
    heroLine1: 'Your Year.',
    heroLine2: 'Your Miles.',
    heroHighlight: 'Your Story.',
    heroDesc:
      'Turn every activity into a year worth remembering. Connect your Strava account to unlock editorial analytics, verified personal records, and an interactive 11-slide annual recap ready to share.',
    oauthMissingPrefix: 'Server OAuth credentials (',
    oauthMissingAnd: ' & ',
    oauthMissingSuffix: ') are not configured yet. Add them in ',
    ctaDashboard: 'Go to Your 2026 Dashboard',
    ctaConnect: 'Connect with Strava',
    ctaHow: 'How It Works',
    privateLabel: 'Include private activities (requests ',
    privateLabelEnd: ' scope)',
    sampleLabel: 'Sample Preview',
    sampleBadge: '2026 Recap',
    sampleTitle: 'YOU WENT THE DISTANCE',
    sampleActivities: 'Activities',
    sampleElevation: 'Elevation',
    sampleActiveDays: 'Active Days',
    sampleFooterLeft: '11 Interactive Story Slides',
    sampleFooterRight: 'Export 9:16 • 4:5 • 1:1',
    featuresEyebrow: 'BUILT FOR ATHLETES',
    featuresTitle: 'More than numbers. Your entire season, distilled.',
    features: [
      {
        title: 'Your Year in Numbers',
        desc: 'Accurate yearly totals for distance, moving time, elevation gain, active days, and calories when recorded.',
      },
      {
        title: 'Personal Records',
        desc: 'Verifiable fastest splits, longest runs and rides, and peak elevation milestones without fabricated estimates.',
      },
      {
        title: 'Running Performance',
        desc: 'Track pace progression in min/km, distance trends, and monthly consistency across the entire year.',
      },
      {
        title: 'Activity Insights',
        desc: 'Search, filter, and sort every synced run, ride, walk, hike, or swim with clean editorial charts.',
      },
      {
        title: '11-Slide Storytelling',
        desc: 'Full-screen animated slides with keyboard and touch swipe navigation inspired by Spotify Wrapped.',
      },
      {
        title: 'Share Your Story',
        desc: 'Export individual slides, your final recap card, or all slides as a ZIP in 9:16, 4:5, and 1:1 formats.',
      },
    ],
    howEyebrow: 'HOW IT WORKS',
    howTitle: 'From raw Strava logs to shareable story in four steps.',
    steps: [
      { title: 'Connect your Strava account', desc: 'Authorize securely via Strava OAuth 2.0.' },
      { title: 'Synchronize activities', desc: 'Incrementally import and deduplicate your workouts.' },
      { title: 'Generate your Recap', desc: 'Compute verifiable yearly stats, PRs, and athlete profile.' },
      { title: 'Share your achievements', desc: 'Export crisp high-resolution cards for Instagram or friends.' },
    ],
    privacyBadge: 'Privacy & Security First',
    privacyTitle: 'Your training data stays yours.',
    privacyDesc:
      'We only request read-only Strava permissions (read and activity:read). OAuth access and refresh tokens are encrypted at rest using AES-256-GCM, never exposed to browser JavaScript, and can be revoked with one click.',
    privacyTag: 'AES-256-GCM Encrypted • Read-Only Scopes',
    footerTagline: 'Every Mile Has a Story.',
    footerPowered: 'Powered by Strava API • Built for Athletes',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && LANDING_TRANSLATIONS[saved]) return saved;
    } catch {
      // ignore storage errors
    }
    return 'su';
  });

  const setLang = (next) => {
    if (!LANDING_TRANSLATIONS[next]) return;
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: LANDING_TRANSLATIONS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
