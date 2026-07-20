import type { InfoPageContentMap } from '../types';
import { lawAz, orderRecommendationsAz, postingRulesAz, privacyAz, termsAz } from './az-legal-pages';

const az: InfoPageContentMap = {
  about: {
    type: 'about',
    meta: {
      title: 'Haqqımızda — Avtoline',
      description:
        'Avtoline Azərbaycanın müasir avtomobil elan platformasıdır. AI qiymət analizi, doğrulanmış salonlar, video elanlar və şəffaf alış-satış təcrübəsi.',
    },
    hero: {
      title: 'Haqqımızda',
      subtitle:
        'Biz avtomobil alış-satışını daha şəffaf, daha təhlükəsiz və daha ağıllı etmək üçün buradayıq.',
    },
    mission: {
      title: 'Missiyamız',
      paragraphs: [
        'Avtoline Azərbaycan bazarında alıcı və satıcıları bir platformada birləşdirir. Məqsədimiz — etibarlı məlumat, keyfiyyətli elanlar və real salonların doğrulanması ilə avtomobil bazarında standartı yüksəltməkdir.',
        'Platformamız həm fərdi satıcılar, həm də rəsmi salonlar üçün nəzərdə tutulub. AI dəstəyi, VIN yoxlaması, video elanlar və ağıllı axtarış ilə hər istifadəçi özünə uyğun avtomobili daha tez tapır.',
      ],
    },
    values: [
      {
        title: 'Şəffaflıq',
        description: 'Qiymət analizi, VIN məlumatı və salon doğrulaması ilə qərar verməni asanlaşdırırıq.',
      },
      {
        title: 'Təhlükəsizlik',
        description: 'OTP ilə hesab təsdiqi, elan qaydaları və dolandırıcılıqdan qorunma təlimatları təqdim edirik.',
      },
      {
        title: 'Keyfiyyət',
        description: 'Yanlış və ya aldadıcı elanlara qarşı moderasiya və media tələbləri tətbiq olunur.',
      },
      {
        title: 'İnnovasiya',
        description: 'AI axtarış, avtomatik təsvir və bazar analizi ilə klassik elan saytlarından fərqlənirik.',
      },
    ],
  },

  contact: {
    type: 'contact',
    meta: {
      title: 'Əlaqə — Avtoline',
      description:
        'Avtoline dəstək komandası ilə əlaqə saxlayın. Texniki problemlər, elan moderasiyası, salon doğrulaması və ümumi suallar.',
    },
    hero: {
      title: 'Bizimlə əlaqə',
      subtitle: 'Komandamız iş günləri ərzində suallarınıza cavab verməyə hazırdır.',
    },
    channels: [
      {
        id: 'email',
        label: 'E-poçt',
        value: 'support.avtoline@gmail.com',
        href: 'mailto:support.avtoline@gmail.com',
        hint: 'Ümumi suallar və texniki dəstək',
      },
      {
        id: 'dealers',
        label: 'Salon dəstəyi',
        value: 'dealers@avtoline.az',
        href: 'mailto:dealers@avtoline.az',
        hint: 'Doğrulama və diler hesabları',
      },
      {
        id: 'abuse',
        label: 'Pozuntu bildirişi',
        value: 'abuse@avtoline.az',
        href: 'mailto:abuse@avtoline.az?subject=Elan%20pozuntusu',
        hint: 'Şübhəli elan və ya dolandırıcılıq',
      },
      {
        id: 'hours',
        label: 'İş saatları',
        value: 'B.e – Cümə, 09:00 – 18:00',
        hint: 'Azərbaycan vaxtı (UTC+4)',
      },
    ],
    topicsTitle: 'Tez-tez müraciət olunan mövzular',
    topics: [
      { label: 'Tez-tez verilən suallar', href: '/help/popular_questions' },
      { label: 'Qaydalar', href: '/pages/rules' },
      { label: 'Alıcı təhlükəsizliyi', href: '/help/safety' },
      { label: 'Salon doğrulaması', href: '/help/dealers' },
      { label: 'Məxfilik siyasəti', href: '/pages/privacy' },
    ],
    responseNote:
      'Mesajlarınıza adətən 1–2 iş günü ərzində cavab verilir. Təcili təhlükəsizlik hallarında mövzu sətirində «Təcili» qeyd edin.',
  },

  faq: {
    type: 'faq',
    meta: {
      title: 'Tez-tez verilən suallar — Avtoline',
      description:
        'Avtoline haqqında ən çox verilən suallar: hesab, elan yerləşdirmə, salon doğrulaması, ödənişlər və təhlükəsizlik.',
    },
    hero: {
      title: 'Tez-tez verilən suallar',
      subtitle: 'Axtardığınız cavabı tapa bilmirsinizsə, bizimlə əlaqə saxlayın.',
    },
    categories: [
      {
        id: 'buyers',
        title: 'Alıcılar üçün',
        items: [
          {
            id: 'search',
            question: 'Avtomobil axtarışı pulsuzdur?',
            answer:
              'Bəli. Bütün elanlara baxmaq, filtrləmək və salon profillərinə baxmaq tamamilə pulsuzdur. AI təbii dil axtarışı gündə 20 sorğu ilə məhdudlaşdırılıb.',
          },
          {
            id: 'favorites',
            question: 'Seçilmiş elanları necə saxlayım?',
            answer:
              'Telefon nömrənizlə daxil olduqdan sonra elan kartındakı ürək ikonuna klikləyin. Maksimum 50 elan saxlaya bilərsiniz.',
          },
          {
            id: 'inquiry',
            question: 'Satıcıya necə mesaj göndərə bilərəm?',
            answer:
              'Elan səhifəsində «Satıcıya yaz» düyməsini istifadə edin. Gündə 5 sorğu göndərə bilərsiniz. Satıcı panelində cavab görünəcək.',
          },
          {
            id: 'otp',
            question: 'Niyə SMS kod tələb olunur?',
            answer:
              'OTP (birdəfəlik kod) real istifadəçiləri təsdiqləyir, spam və saxta sorğuların qarşısını alır. Nömrəniz üçüncü tərəflərlə paylaşılmır.',
          },
        ],
      },
      {
        id: 'sellers',
        title: 'Satıcılar və dilerlər',
        items: [
          {
            id: 'post-free',
            question: 'Elan yerləşdirmək pulsuzdur?',
            answer:
              'Bəli, hazırkı mərhələdə bütün əsas funksiyalar pulsuzdur. Spamın qarşısını almaq üçün aktiv elan və gündəlik yerləşdirmə limitləri tətbiq olunur.',
          },
          {
            id: 'limits',
            question: 'Neçə elan yerləşdirə bilərəm?',
            answer:
              'Adi diler: 5 aktiv elan, gündə 3 yeni elan. Doğrulanmış salon: 50 aktiv elan, gündə 10 yeni elan. Limitlər hesab tipinizə görə avtomatik tətbiq olunur.',
          },
          {
            id: 'verification',
            question: 'Salon doğrulaması necə işləyir?',
            answer:
              'Kabinet → Parametrlər bölməsindən müraciət edin. Biznes sənədləri, VÖEN və salon şəkilləri təqdim edin. Admin komandası yoxladıqdan sonra «Salon» nişanı verilir.',
          },
          {
            id: 'moderation',
            question: 'Elanım niyə rədd olundu?',
            answer:
              'Səbəb adətən keyfiyyətsiz şəkillər, yanlış məlumat və ya qadağan olunmuş məzmundur. Kabinetdə rədd səbəbini görə və düzəldib yenidən göndərə bilərsiniz.',
          },
        ],
      },
      {
        id: 'account',
        title: 'Hesab və məxfilik',
        items: [
          {
            id: 'one-phone',
            question: 'Bir telefon nömrəsi ilə neçə hesab açıla bilər?',
            answer: 'Hər telefon nömrəsi yalnız bir alıcı hesabına bağlana bilər. Bu, etibarlılıq və təhlükəsizlik üçündür.',
          },
          {
            id: 'delete',
            question: 'Hesabımı silmək mümkündür?',
            answer:
              'Bəli. Dəstək komandasına support.avtoline@gmail.com ünvanına yazın. Aktiv elanlarınız və şəxsi məlumatlarınız məxfilik siyasətinə uyğun silinəcək.',
          },
          {
            id: 'data',
            question: 'Hansı məlumatlarım toplanır?',
            answer:
              'Telefon, e-poçt (dilerlər üçün), elan məlumatları və platformadan istifadə statistikası. Ətraflı məlumat üçün Məxfilik Siyasətinə baxın.',
          },
        ],
      },
    ],
  },

  terms: termsAz,

  privacy: privacyAz,

  cookies: {
    type: 'legal',
    meta: {
      title: 'Kukilər siyasəti — Avtoline',
      description: 'Avtoline saytında istifadə olunan kukilər, məqsədləri və idarəetmə üsulları.',
    },
    hero: {
      title: 'Kukilər siyasəti',
      subtitle: 'Saytda hansı kukilərdən istifadə edirik və niyə.',
      lastUpdated: '2026-07-01',
    },
    sections: [
      {
        id: 'what',
        title: '1. Kuki nədir?',
        paragraphs: [
          'Kukilər brauzerinizdə saxlanılan kiçik mətn fayllarıdır. Saytın düzgün işləməsi, dil seçiminizin yadda saxlanması və təhlükəsizlik üçün istifadə olunur.',
        ],
      },
      {
        id: 'essential',
        title: '2. Zəruri kukilər',
        paragraphs: ['Bu kukilər olmadan platforma düzgün işləyə bilməz:'],
        bullets: [
          'Autentifikasiya sessiyası (daxil olmuş istifadəçilər)',
          'Dil seçimi (az / en / ru)',
          'Təhlükəsizlik və CSRF qorunması',
        ],
      },
      {
        id: 'analytics',
        title: '3. Analitika',
        paragraphs: [
          'Aqreqat istifadə statistikası platformanı təkmilləşdirmək üçün toplana bilər. Şəxsi reklam profilləri yaratmaq məqsədilə məlumat satılmır.',
        ],
      },
      {
        id: 'manage',
        title: '4. Kukiləri idarə etmək',
        paragraphs: [
          'Brauzer parametrlərindən kukiləri silə və ya bloklaya bilərsiniz. Zəruri kukiləri söndürmək bəzi funksiyaların (məsələn, daxil olma) işləməməsinə səbəb ola bilər.',
        ],
      },
      {
        id: 'contact',
        title: '5. Əlaqə',
        paragraphs: ['Suallar: support.avtoline@gmail.com'],
      },
    ],
  },

  safety: {
    type: 'legal',
    meta: {
      title: 'Alıcı təhlükəsizliyi — Avtoline',
      description:
        'Avtomobil alarkən təhlükəsiz qalmaq üçün tövsiyələr: görüş, ödəniş, sənədlər və dolandırıcılıq siqnalları.',
    },
    hero: {
      title: 'Alıcı təhlükəsizliyi',
      subtitle: 'Şəxsən görüş və yerli alış üçün praktik tövsiyələr.',
    },
    sections: [
      {
        id: 'basics',
        title: '1. Əsas prinsiplər',
        paragraphs: [
          'Avtoline alıcı və satıcı arasında əlaqə qurmağa kömək edir, lakin əməliyyatın tərəfi deyil. Ödəniş və rəsmiləşdirmə birbaşa sizin və satıcının məsuliyyətindədir.',
        ],
        bullets: [
          'Avtomobili mütləq şəxsən yoxlayın',
          'Bazar qiymətini müqayisə edin (AI qiymət nişanına baxın)',
          'Çox aşağı qiymətə şübhə ilə yanaşın',
        ],
      },
      {
        id: 'meeting',
        title: '2. Görüş təhlükəsizliyi',
        paragraphs: ['Satıcı ilə görüşərkən:'],
        bullets: [
          'Gündüz, ictimai və ya tanış ərazidə görüşün',
          'Yalnız getməyin — mümkünsə yanında bir nəfər olsun',
          'Əvvəlcədən ünvanı və satıcı məlumatını yoxlayın',
          'Test sürüşü üçün etibarlı sürücülük vəsiqəniz olsun',
        ],
      },
      {
        id: 'payment',
        title: '3. Ödəniş qaydaları',
        paragraphs: ['Dolandırıcılıqdan qorunmaq üçün:'],
        bullets: [
          'Avtomobili görmədən və sənədləri yoxlamadan ödəniş etməyin',
          'Naməlum hesaba köçürmə və ya «rezerv» ödənişi tələb edənlərə etibar etməyin',
          'Rəsmi satış müqaviləsi və qaimə-faktura tələb edin',
          'Nağd ödənişdə məkanı və şəxsiyyəti təsdiqləyin',
        ],
      },
      {
        id: 'documents',
        title: '4. Sənədlərin yoxlanması',
        paragraphs: ['Alışdan əvvəl yoxlayın:'],
        bullets: [
          'Qeydiyyat şəhadətnaməsi (texniki passport) — VIN uyğunluğu',
          'Sahiblik hüququ — satıcı adı ilə uyğunluq',
          'Zədə, həbs və ya kredit yükü olub-olmadığı',
          'VIN kod ilə tarixçə (mümkün olduqda)',
        ],
      },
      {
        id: 'scams',
        title: '5. Dolandırıcılıq siqnalları',
        paragraphs: ['Aşağıdakı hallarda ehtiyatlı olun:'],
        bullets: [
          'Satıcı tez tələbkar ödəniş və ya depozit istəyir',
          'Şəkillər keyfiyyətsizdir və ya başqa elandan kopyalanmışdır',
          'Satıcı görüşdən qaçır və yalnız onlayn ünsiyyət istəyir',
          'Qiymət bazarın çox altındadır və səbəb izah edilmir',
        ],
      },
      {
        id: 'report',
        title: '6. Pozuntu bildirin',
        paragraphs: [
          'Şübhəli elan görsəniz, elan linkini və qısa təsvirini abuse@avtoline.az ünvanına göndərin. Komandamız mümkün qədər tez araşdırır.',
        ],
      },
    ],
  },

  'posting-rules': postingRulesAz,

  'dealers-help': {
    type: 'legal',
    meta: {
      title: 'Diler və salon bələdçisi — Avtoline',
      description:
        'Diler qeydiyyatı, salon doğrulaması, nişanlar, limitlər və profil optimallaşdırması.',
    },
    hero: {
      title: 'Diler və salon bələdçisi',
      subtitle: 'Salonunuzu qurun, doğrulayın və daha çox alıcı cəlb edin.',
    },
    sections: [
      {
        id: 'tiers',
        title: '1. Diler səviyyələri',
        paragraphs: ['İki əsas səviyyə mövcuddur:'],
        bullets: [
          'Adi diler — dərhal qeydiyyat, 5 aktiv elan, əsas profil',
          'Doğrulanmış salon — sənəd təsdiqi, «Salon» nişanı, 50 aktiv elan, tam profil və analitika',
        ],
      },
      {
        id: 'register',
        title: '2. Qeydiyyat',
        paragraphs: [
          'Şirkət adı, e-poçt, şifrə və telefon ilə qeydiyyatdan keçin. E-poçtu təsdiqlədikdən sonra kabinet açılır və elan yerləşdirə bilərsiniz.',
        ],
      },
      {
        id: 'verification',
        title: '3. Salon doğrulaması',
        paragraphs: ['Kabinet → Parametrlər → «Salon doğrulaması üçün müraciət»:'],
        bullets: [
          'VÖEN və biznes qeydiyyat nömrəsi',
          'Salon ünvanı və şəhər',
          '1–5 salon şəkli (min. 800px en)',
          'Biznes lisenziyası (PDF və ya şəkil)',
          'İsteğe bağlı: rəsmi distribütor sənədi («Rəsmi» nişanı üçün)',
        ],
      },
      {
        id: 'badges',
        title: '4. Nişanlar',
        paragraphs: ['Profilinizdə və elanlarınızda görünən nişanlar:'],
        bullets: [
          'Salon — doğrulanmış biznes',
          'Rəsmi — brend autorizasiyası təsdiqlənib',
          'Kreditdədir — elan səviyyəsində, faiz dərəcəsi göstərilir',
          'Telefon təsdiqlənib — OTP ilə yoxlanmış nömrə',
        ],
      },
      {
        id: 'profile',
        title: '5. Profil optimallaşdırması',
        paragraphs: [
          'Doğrulanmış salonlar üz qabığı şəkli, loqo, xidmətlər, xəritə və iş saatları əlavə edə bilər. Tam profil alıcı etimadını artırır.',
        ],
      },
      {
        id: 'support',
        title: '6. Dəstək',
        paragraphs: ['Diler sualları üçün: dealers@avtoline.az'],
      },
    ],
  },

  law: lawAz,

  'order-recommendations': orderRecommendationsAz,
};

export default az;
