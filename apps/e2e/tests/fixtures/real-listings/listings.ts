import fs from 'node:fs';
import path from 'node:path';

/**
 * Real listings for the create-listing e2e suite (REAL-*, docs/flows/create-listing/CASES.md).
 *
 * Photos: unmodified Wikimedia Commons originals of the same car (see ATTRIBUTION.md).
 * Every cascade value is the label the stand's real catalog shows for that car — a test picks it by
 * name and fails when it is missing, never falls back to "the first option".
 *
 * Descriptions are written in the style of real Azerbaijani listings, with no personal data. The
 * server's posting rules read any 7–12 digit number as a phone number (ListingRuleChecker
 * PHONE_IN_TEXT), so the good descriptions have none — mileage is written "86 000".
 */

const DIR = __dirname;

export interface RealCar {
  /** Folder under real-listings/ */
  key: string;
  make: string;
  /** Label in the model picker (a series shows as its group name, e.g. "RX-series"). */
  model: string;
  year: number;
  generation: string;
  body: string;
  fuel: string;
  drivetrain: string;
  transmission: string;
  modification: string;
  color: string;
  market: string;
  /** Equipment chips ("Avadanlıq") — what the description mentions. */
  extras: string[];
  price: number;
  mileage: number;
  city: string;
  description: string;
  /**
   * Absolute paths, in upload order — the first becomes the main photo. The same real photos,
   * reduced to 1280 px (light/): still above the 1024 standard, so the server's resize runs, at
   * ~270 KB instead of ~2.5 MB per upload — the full-size uploads were a large part of why an
   * e2e run froze an 8 GB laptop (2026-11-27).
   */
  photos: string[];
  /** The untouched Commons originals (3264×2448 / 4000×3000) — only for checks of the photo standard. */
  originals: string[];
}

function photosOf(key: string, sub = ''): string[] {
  const dir = path.join(DIR, key, sub);
  return fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort().map((f) => path.join(dir, f));
}

export const CAMRY: RealCar = {
  key: 'toyota-camry-2019',
  make: 'Toyota',
  model: 'Camry',
  year: 2019,
  generation: 'VIII (XV70)',
  body: 'Sedan',
  fuel: 'Benzin',
  drivetrain: 'Ön',
  transmission: 'Avtomat (AT)',
  modification: '2 l / 150 a.g.',
  color: 'Qara',
  market: 'Rəsmi diler',
  extras: ['ABS', 'Arxa görüntü kamerası', 'Dəri salon', 'Kondisioner', 'Mərkəzi qapanma', 'Park radarı'],
  price: 38_500,
  mileage: 96_000,
  city: 'Bakı',
  description:
    'Avtomobil ideal vəziyyətdədir, heç bir texniki problemi yoxdur. Rəsmi dilerdən alınıb, bütün servis ' +
    'xidmətləri vaxtında dilerdə edilib. Rəngi orijinaldır, vurğunu yoxdur. Salon təmizdir, içində siqaret ' +
    'çəkilməyib. Mühərrik yağı və filtrlər bu yaxınlarda dəyişdirilib, təkərlər təzədir. Əlavələr: arxa ' +
    'görüntü kamerası, dəri salon, elektrik oturacaqlar, adaptiv kruiz-kontrol. Ciddi alıcıya yerində ' +
    'razılaşma olacaq.',
  photos: photosOf('toyota-camry-2019', 'light'),
  originals: photosOf('toyota-camry-2019'),
};

export const SPORTAGE: RealCar = {
  key: 'kia-sportage-2019',
  make: 'Kia',
  model: 'Sportage',
  year: 2019,
  generation: 'IV Restaylinq (QL)',
  body: 'Offroader / SUV, 5 qapı',
  fuel: 'Benzin',
  drivetrain: 'Ön',
  transmission: 'Avtomat (AT)',
  modification: '2.0 l / 150 a.g.',
  color: 'Qırmızı',
  market: 'Koreya',
  extras: ['ABS', 'Kondisioner', 'Mərkəzi qapanma', 'Park radarı'],
  price: 32_900,
  mileage: 71_000,
  city: 'Sumqayıt',
  description:
    'Ailə maşını olub, ehtiyatla sürülüb. Servis tarixçəsi tamdır, son baxış iki ay əvvəl olub. Salon ' +
    'səliqəlidir, baqaj genişdir. Qış və yay təkər dəsti verilir. Barter mümkündür, yalnız yeni model ' +
    'krossoverlə.',
  photos: photosOf('kia-sportage-2019', 'light'),
  originals: photosOf('kia-sportage-2019'),
};

export const IONIQ: RealCar = {
  key: 'hyundai-ioniq-2018',
  make: 'Hyundai',
  model: 'IONIQ',
  year: 2018,
  generation: 'I',
  body: 'Liftbek',
  fuel: 'Hibrid',
  drivetrain: 'Ön',
  transmission: 'Avtomat (Robot)',
  modification: '1.6 l / 1.56 kWh / 141 a.g.',
  color: 'Boz',
  market: 'Koreya',
  extras: ['ABS', 'Dəri salon', 'Kondisioner', 'Oturacaqların isidilməsi', 'Start-stop'],
  price: 22_500,
  mileage: 118_000,
  city: 'Bakı',
  description:
    'Hibrid, şəhərdə yanacaq sərfi təxminən dörd litrdir. Batareya tam sağlamdır, diaqnostikadan keçib. ' +
    'Koreyadan gətirilib, gömrük rüsumu ödənilib. Oturacaqlar dəridir, ön oturacaqlar isidilir. Hər iki ' +
    'açarı var.',
  photos: photosOf('hyundai-ioniq-2018', 'light'),
  originals: photosOf('hyundai-ioniq-2018'),
};

export const MAZDA6: RealCar = {
  key: 'mazda-6-2019',
  make: 'Mazda',
  model: '6',
  year: 2019,
  generation: 'III Restaylinq 2 (GJ)',
  body: 'Sedan',
  fuel: 'Benzin',
  drivetrain: 'Ön',
  transmission: 'Mexaniki (MT)',
  modification: '2 l / 145 a.g.',
  color: 'Qırmızı',
  market: 'Yaponiya',
  extras: ['ABS', 'Kondisioner', 'Mərkəzi qapanma'],
  price: 27_800,
  mileage: 84_000,
  city: 'Gəncə',
  description:
    'Çox səliqəli maşındır, ikinci sahibiyəm. Mühərrik və sürətlər qutusu problemsiz işləyir. Bəzi ' +
    'detallarda kiçik cızıqlar var, şəkillərdə görünür. Kondisioner və multimedia işləkdir.',
  photos: photosOf('mazda-6-2019', 'light'),
  originals: photosOf('mazda-6-2019'),
};

export const LEXUS_RX: RealCar = {
  key: 'lexus-rx-2018',
  make: 'Lexus',
  model: 'RX-series',
  year: 2018,
  generation: 'IV (AL20)',
  body: 'Offroader / SUV, 5 qapı',
  fuel: 'Benzin',
  drivetrain: 'Tam',
  transmission: 'Avtomat (AT)',
  modification: '2.0 l / 245 a.g.',
  color: 'Ağ',
  market: 'Yaponiya',
  extras: ['360º kamera', 'ABS', 'Dəri salon', 'Kondisioner', 'Oturacaqların ventilyasiyası', 'Park radarı'],
  price: 98_000,
  mileage: 89_000,
  city: 'Bakı',
  description:
    'Tam ötürücülü, dilerdə servis olunub. Komplektasiya: dəri salon, ventilyasiyalı oturacaqlar, dairəvi ' +
    'görüntü kamerası, elektrik baqaj qapağı. Vəziyyəti yeni kimidir, heç bir xərc tələb etmir.',
  photos: photosOf('lexus-rx-2018', 'light'),
  originals: photosOf('lexus-rx-2018'),
};

/**
 * Descriptions the server's posting rules refuse on their own, AI or not (REAL-RUL-*). The reason
 * is the exact seller-facing text (backend RejectionReasons).
 */
export const RULE_BREAKING_DESCRIPTIONS = {
  phone: {
    text: 'Maşın əla vəziyyətdədir. Ətraflı məlumat üçün zəng edin: 050 123 45 67, axşamlar da cavab verirəm.',
    reason: 'Təsvirdə mobil nömrə və ya digər əlaqə məlumatı ola bilməz.',
  },
  link: {
    text: 'Bütün servis sənədləri və əlavə şəkillər instagram.com/avtoline.test səhifəmizdədir.',
    reason: 'Təsvirdə mobil nömrə və ya digər əlaqə məlumatı ola bilməz.',
  },
  deposit: {
    text: 'Göstərilən qiymət ilkin ödənişdir, qalan məbləğ bank vasitəsilə hissə-hissə ödənilir.',
    reason: 'Qiymət sahəsində avtomobilin tam satış qiyməti göstərilməlidir.',
  },
} as const;

/**
 * Admin reject presets — label in the panel, the message the backend stores (rejectPresets.ts), and
 * what the seller is shown: the site translates the one AI-shared reason ("kontent" →
 * `moderation.reason.noncompliant`, localizeModerationReason); every other reason is shown as stored.
 */
export const REJECT_PRESETS = [
  { id: 'NONCOMPLIANT_CONTENT', label: 'Tələblərə uyğun olmayan kontent', message: 'Tələblərə uyğun olmayan məzmun paylaşımı.' },
  { id: 'MIN_PHOTOS', label: 'Minimum şəkil tələbi', message: 'Elanda minimum 3 şəkil olmalıdır (ön, arxa və salon).' },
  { id: 'PRICE_FULL', label: 'Tam qiymət tələbi', message: 'Qiymət sahəsində avtomobilin tam satış qiyməti göstərilməlidir.' },
  { id: 'DESCRIPTION_CONTACT', label: 'Təsvirdə əlaqə məlumatı', message: 'Təsvirdə mobil nömrə və ya digər əlaqə məlumatı ola bilməz.' },
  { id: 'FAKE_PHOTOS', label: 'Uyğunsuz / saxta şəkillər', message: 'Şəkillər tələblərə uyğun deyil (skrinşot, su nişanı, AI və ya saxta foto).' },
] as const;

/** A free-text reason an admin types (REAL-REJ-006). */
export const CUSTOM_REJECT_REASON =
  'Şəkillərdə avtomobilin nömrə nişanı açıq görünür. Nişanı örtüb şəkilləri yenidən yükləyin.';

/** Seller-facing notification titles (backend NotificationService). */
export const NOTIFICATIONS = {
  submitted: 'Elan moderasiya üçün göndərildi',
  approved: 'Elanınız təsdiqləndi',
  rejected: 'Elanınız imtina edildi',
  adminNewListing: 'Yeni elan moderasiyada',
} as const;
