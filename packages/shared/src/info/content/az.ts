import type { InfoPageContentMap } from '../types';
import { lawAz, orderRecommendationsAz, postingRulesAz, privacyAz, termsAz } from './az-legal-pages';

const az: InfoPageContentMap = {
  about: {
    type: 'about',
    meta: {
      title: 'Haqqımızda — Avtoline',
      description:
        'Avtoline Azərbaycanın müasir avtomobil elan platformasıdır. Video elanlar, moderasiya və şəffaf alış-satış təcrübəsi.',
    },
    hero: {
      title: 'Haqqımızda',
      subtitle:
        'Biz avtomobil alış-satışını daha şəffaf, daha təhlükəsiz və daha rahat etmək üçün buradayıq.',
    },
    mission: {
      title: 'Missiyamız',
      paragraphs: [
        'Avtoline Azərbaycan bazarında alıcı və satıcıları bir platformada birləşdirir. Məqsədimiz — etibarlı məlumat və keyfiyyətli elanlarla avtomobil bazarında standartı yüksəltməkdir.',
        'Platformamız fərdi satıcılar və alıcılar üçündür. Elan moderasiyası, video elanlar və rahat filtrlər ilə hər istifadəçi özünə uyğun avtomobili daha tez tapır.',
        // TEMP: AI / salon marketing paused
        // '…ağıllı filtrlər…',
        // '…real salonların doğrulanması…',
      ],
    },
    values: [
      {
        title: 'Şəffaflıq',
        description: 'Qiymət və VIN məlumatı ilə qərar verməni asanlaşdırırıq.',
      },
      {
        title: 'Təhlükəsizlik',
        description: 'SMS kodu ilə hesab təsdiqi, elan qaydaları və dolandırıcılıqdan qorunma təlimatları təqdim edirik.',
      },
      {
        title: 'Keyfiyyət',
        description: 'Yanlış və ya aldadıcı elanlara qarşı moderasiya və media tələbləri tətbiq olunur.',
      },
      // TEMP: AI marketing paused — restore with PUBLIC_AI_FEATURES_ENABLED
      // {
      //   title: 'İnnovasiya',
      //   description: 'Elanların avtomatik AI moderasiyası ilə qeyri-etik və qaydalara zidd kontenti dayandırırıq.',
      // },
    ],
  },

  contact: {
    type: 'contact',
    meta: {
      title: 'Əlaqə — Avtoline',
      description:
        'Avtoline dəstək komandası ilə əlaqə saxlayın. Elan moderasiyası və ümumi suallar.',
    },
    hero: {
      title: 'Bizimlə əlaqə',
      subtitle: '',
    },
    channels: [
      {
        id: 'email',
        label: 'E-poçt',
        value: 'support@avtoline.az',
        href: 'mailto:support@avtoline.az',
        hint: 'Ümumi suallar və dəstək',
      },
      {
        id: 'hours',
        label: 'İş saatları',
        value: 'B.e – Cümə, 09:00 – 18:00',
      },
    ],
    topicsTitle: 'Tez-tez müraciət olunan mövzular',
    topics: [
      { label: 'Tez-tez verilən suallar', href: '/komek/tez-tez-verilen-suallar' },
      { label: 'Qaydalar', href: '/sehifeler/qaydalar' },
      { label: 'Alıcı təhlükəsizliyi', href: '/komek/alici-tehlukesizliyi' },
      { label: 'Məxfilik siyasəti', href: '/sehifeler/mexfilik' },
    ],
    responseNote: '',
  },

  faq: {
    type: 'faq',
    meta: {
      title: 'Tez-tez verilən suallar — Avtoline',
      description:
        'Avtoline haqqında ən çox verilən suallar: hesab, elan yerləşdirmə və təhlükəsizlik.',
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
              'Bəli. Bütün elanlara baxmaq və filtrləmək tamamilə pulsuzdur.',
          },
          {
            id: 'favorites',
            question: 'Seçilmiş elanları necə saxlayım?',
            answer:
              'Elan kartındakı ürək ikonuna klikləyin. Daxil olmasanız belə, seçilmiş elanlar brauzerinizdə saxlanılır; mobil nömrə ilə daxil olduqda hesabınıza köçürülür və digər cihazlarda da görünür. Maksimum 50 elan.',
          },
          {
            id: 'inquiry',
            question: 'Satıcıya necə mesaj göndərə bilərəm?',
            answer:
              'Elan səhifəsində «Zəng et» və ya «WhatsApp» düyməsindən istifadə edin. WhatsApp keçidi avtomobilin adı və elan linki ilə hazır mesaj açır.',
          },
          {
            id: 'otp',
            question: 'Niyə SMS kod tələb olunur?',
            answer:
              'Birdəfəlik SMS kodu real istifadəçiləri təsdiqləyir və saxta sorğuların qarşısını alır. Nömrəniz üçüncü tərəflərlə paylaşılmır.',
          },
        ],
      },
      {
        id: 'sellers',
        title: 'Satıcılar üçün',
        items: [
          {
            id: 'post-free',
            question: 'Elan yerləşdirmək pulsuzdur?',
            answer:
              'Bəli, əsas funksiyalar pulsuzdur. Saatda ən çox 5, gündə ən çox 10 yeni elan və eyni anda ən çox 5 gözləmədə olan elan limiti tətbiq olunur.',
          },
          {
            id: 'limits',
            question: 'Neçə elan yerləşdirə bilərəm?',
            answer:
              'Saat ərzində ən çox 5, gün ərzində ən çox 10 yeni elan yarada bilərsiniz. Eyni anda moderasiya gözləməsində ən çox 5 elan ola bilər. Limitə çatsanız, bir az sonra yenidən cəhd edin və ya mövcud elanların yoxlanmasını gözləyin. Ətraflı: Qaydalar səhifəsi.',
          },
          {
            id: 'moderation',
            question: 'Elanım niyə imtina olundu?',
            answer:
              'Səbəb adətən keyfiyyətsiz şəkillər, yanlış məlumat və ya qadağan olunmuş məzmundur. Kabinetdə səbəbi görə və düzəldib yenidən göndərə bilərsiniz.',
          },
        ],
      },
      {
        id: 'business',
        title: 'Avtosalon və idxalçılar üçün',
        items: [
          {
            id: 'business-apply',
            question: 'Biznes hesabına necə müraciət edə bilərəm?',
            answer: 'Hesabınıza daxil olun, Hesabım → Biznes bölməsindən «Avtosalon» və ya «İdxalçı» növünü seçin, şirkət məlumatlarını və tələb olunan sənədləri təqdim edin. Müraciətin vəziyyətini eyni bölmədən izləyə bilərsiniz.',
          },
          {
            id: 'business-types',
            question: 'Avtosalon və İdxalçı hesablarının fərqi nədir?',
            answer: 'Avtosalon hesabı fiziki satış ünvanı və salon profili olan bizneslər üçündür. İdxalçı hesabı avtomobilləri əvvəlcədən sifariş əsasında gətirən bizneslər üçündür və təsdiqlənmiş markalar üzrə elanlar «Sifarişlə» göstərilir.',
          },
          {
            id: 'business-cost',
            question: 'Biznes hesabına müraciət ödənişlidirmi?',
            answer: 'Xeyr. Müraciət və biznes hesabının yoxlanılması pulsuzdur. Biznes sualları üçün businesses@avtoline.az ünvanına yaza bilərsiniz.',
          },
        ],
      },
      {
        id: 'account',
        title: 'Hesab və məxfilik',
        items: [
          {
            id: 'one-phone',
            question: 'Bir mobil nömrə ilə neçə hesab açıla bilər?',
            answer: 'Hər mobil nömrə ilə yalnız bir hesab açıla bilər. Eyni hesabla həm elan baxa, həm də elan yerləşdirə bilərsiniz. Bu, etibarlılıq və təhlükəsizlik üçündür.',
          },
          {
            id: 'delete',
            question: 'Hesabımı silmək mümkündür?',
            answer:
              'Bəli. Hesabınızı Şəxsi məlumatlar bölməsindən silə bilərsiniz. Aktiv prosesiniz varsa (məsələn, aktiv elan və ya yoxlanışda olan elan), əvvəlcə onu tamamlamalısınız. Proseslər bitdikdən sonra hesabı silə bilərsiniz.',
          },
          {
            id: 'data',
            question: 'Hansı məlumatlarım toplanır?',
            answer:
              'Mobil nömrə, elan məlumatları və platformadan istifadə statistikası. Ətraflı məlumat üçün Məxfilik Siyasətinə baxın.',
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
          'Daxilolma sessiyası',
          'Dil seçimi (az / en / ru)',
          'Hesab və forma təhlükəsizliyi',
        ],
      },
      {
        id: 'analytics',
        title: '3. Analitika',
        paragraphs: [
          'Ümumi istifadə statistikası platformanı təkmilləşdirmək üçün toplana bilər. Şəxsi reklam profilləri yaratmaq məqsədilə məlumat satılmır.',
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
        paragraphs: ['Suallar: support@avtoline.az'],
      },
    ],
  },

  safety: {
    type: 'legal',
    meta: {
      title: 'Alıcı təhlükəsizliyi — Avtoline',
      description:
        'Avtomobil alarkən təhlükəsiz qalmaq üçün tövsiyələr: ödəniş, sənədlər və dolandırıcılıq siqnalları.',
    },
    hero: {
      title: 'Alıcı təhlükəsizliyi',
      subtitle: 'Şəxsən yoxlama və yerli alış üçün praktik tövsiyələr.',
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
          'Oxşar elanların qiymətlərini müqayisə edin',
          'Çox aşağı qiymətə şübhə ilə yanaşın',
        ],
      },
      {
        id: 'payment',
        title: '2. Ödəniş qaydaları',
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
        title: '3. Sənədlərin yoxlanması',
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
        title: '4. Dolandırıcılıq siqnalları',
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
        title: '5. Pozuntu bildirin',
        paragraphs: [
          'Şübhəli elan görsəniz, elan linkini və qısa təsvirini complaints@avtoline.az ünvanına göndərin (mövzuda «Pozuntu» yazın). Mümkün qədər tez araşdırırıq.',
        ],
      },
    ],
  },

  'posting-rules': postingRulesAz,

  'dealers-help': {
    type: 'legal',
    meta: {
      title: 'Avtosalonlar üçün — Avtoline',
      description: 'Avtosalon biznes hesabının imkanları və Avtoline-də müraciət prosesi.',
    },
    hero: {
      title: 'Avtosalonlar üçün',
      subtitle: 'Doğrulanmış biznes profili ilə avtomobillərinizi peşəkar şəkildə təqdim edin.',
    },
    sections: [
      {
        id: 'benefits',
        title: '1. Üstünlüklər',
        paragraphs: ['Təsdiqlənmiş Avtosalon hesabı sizə aşağıdakı imkanları təqdim edir:'],
        bullets: [
          'Doğrulanmış «Salon» nişanı ilə artan alıcı etimadı',
          'Fərdi biznes paneli və brendinizə uyğun profil səhifəsi',
          'Elanların vahid şirkət adı və əlaqə məlumatları ilə idarə olunması',
          'Sənədlə təsdiq edildikdə rəsmi nümayəndəlik statusunun göstərilməsi',
        ],
      },
      {
        id: 'apply',
        title: '2. Müraciət',
        paragraphs: [
          'Hesabım → Biznes bölməsindən «Avtosalon» seçərək müraciət edin. Şirkət məlumatlarınız və sənədləriniz yoxlanıldıqdan sonra biznes statusu aktivləşdirilir. Daha sonra salon profilinizi idarəetmə panelindən tamamlaya bilərsiniz.',
        ],
      },
      {
        id: 'support',
        title: '3. Dəstək',
        paragraphs: ['Biznes sualları üçün: businesses@avtoline.az'],
      },
    ],
  },

  'importer-help': {
    type: 'legal',
    meta: {
      title: 'İdxalçı təlimatı — Avtoline',
      description: 'İdxalçı statusunun üstünlükləri və Avtoline-də biznesinizi necə qurmaq olar.',
    },
    hero: {
      title: 'İdxalçı təlimatı',
      subtitle: 'Sifariş əsasında gətirdiyiniz avtomobilləri şəffaf və düzgün statusla təqdim edin.',
    },
    sections: [
      {
        id: 'benefits',
        title: '1. Üstünlüklər',
        paragraphs: ['İdxalçı statusu sizə aşağıdakıları təmin edir:'],
        bullets: [
          'Təsdiqlənmiş markalarınız üzrə bütün elanların avtomatik «Sifarişlə» formatında yerləşməsi',
          'İdarəetmə panelinə tam giriş və biznes statusu',
          'Şirkət məlumatlarının yoxlanılması ilə alıcılar üçün daha şəffaf təqdimat',
        ],
      },
      {
        id: 'apply',
        title: '2. Müraciət',
        paragraphs: [
          'Hesabım → Biznes bölməsindən «İdxalçı» seçərək müraciət edə bilərsiniz. Müraciətiniz təsdiqləndikdən sonra idarəetmə panelinə giriş açılır.',
        ],
      },
      {
        id: 'support',
        title: '3. Dəstək',
        paragraphs: ['Biznes sualları üçün: businesses@avtoline.az'],
      },
    ],
  },

  law: lawAz,

  'order-recommendations': orderRecommendationsAz,
};

export default az;
