import type { LawPageContent, LegalPageContent } from '../types';

/**
 * Avtoline hüquqi məzmunu.
 * Struktur: klassik elan portalı praktikası (nömrələnmiş bölmələr, qaydalar səhifəsi).
 * Mətn və qaydalar yalnız Avtoline platforması üçündür — başqa saytların surəti deyil.
 */

export const termsAz: LegalPageContent = {
  type: 'legal',
  meta: {
    title: 'İstifadəçi razılaşması — Avtoline',
    description: 'Avtoline platformasından istifadə şərtləri, hüquq və öhdəliklər.',
  },
  hero: {
    title: 'İstifadəçi razılaşması',
    subtitle: 'Platformadan istifadə etməklə bu şərtləri qəbul etmiş olursunuz.',
    lastUpdated: '2026-07-15',
  },
  sections: [
    {
      id: 'general',
      title: '1. Ümumi müddəalar',
      variant: 'section',
      paragraphs: [
        '1.1. Bu sənəd Avtoline («Platforma») xidmətlərindən istifadə qaydalarını müəyyən edir.',
        '1.2. Aşağıdakı terminlər bu razılaşmada istifadə olunur:',
        '1.2.1. Platforma — avtoline.az veb saytı, mobil interfeyslər və əlaqəli proqram təminatı.',
        '1.2.2. Operator — Platformanın idarə edilməsini həyata keçirən hüquqi şəxs.',
        '1.2.3. İstifadəçi — Platformaya daxil olan və ya elanlara baxan hər bir şəxs.',
        '1.2.4. Satıcı — Platformada avtomobil elanı yerləşdirən istifadəçi.',
        '1.2.5. Kabinet — istifadəçinin şəxsi paneli (elanlar, sorğular, parametrlər).',
        '1.2.6. Biznes hesabı — Operatorun yoxlamasından keçmiş Avtosalon statuslu hesab.',
        '1.2.7. Avtosalon — şirkət məlumatları təsdiqlənmiş avtomobil satışı biznesi. İki rol var: Diler (adi avtosalon) və Distributor (rəsmi nümayəndə).',
        '1.2.8. Distributor — təmsil etdiyi markalar üzrə rəsmi nümayəndə statusu təsdiqlənmiş Avtosalon; həmin markalar üzrə elanlarında «Rəsmi» nişanı göstərilir.',
        '1.3. Platformadan istifadə Azərbaycan Respublikasının qanunvericiliyinə və bu razılaşmaya tabedir.',
        '1.4. Xidmət ictimai oferta kimi təqdim olunur; istifadə şərtlərinin qəbulu qeydiyyat və ya SMS kodu ilə təsdiq zamanı baş verir.',
        '1.5. Operator razılaşmaya dəyişiklik edə bilər; yenilənmiş versiya saytda dərc olunduqdan sonra tətbiq edilir.',
      ],
    },
    {
      id: 'business-accounts',
      title: '4. Biznes hesabları',
      variant: 'section',
      paragraphs: [
        '4.1. Avtosalon statusu üçün təqdim edilən şirkət məlumatları, VÖEN və təsdiq sənədləri düzgün və aktual olmalıdır.',
        '4.2. Biznes statusunun təsdiqi rəsmi nümayəndəlik statusu demək deyil. Distributor (rəsmi nümayəndə) statusu yalnız ayrıca təsdiqləyici sənədlər yoxlanıldıqdan sonra göstərilə bilər.',
        '4.3. Distributor statusu yalnız təsdiqlənmiş markalar üzrə verilir; istənilən Avtosalon elanı «Sifarişlə» kimi işarələnə bilər.',
        '4.4. Operator yanlış, vaxtı keçmiş və ya yanıltıcı biznes məlumatlarına görə statusu dayandıra və ya ləğv edə bilər.',
        '4.5. Biznes müraciətləri ilə bağlı əlaqə ünvanı: businesses@avtoline.az.',
      ],
    },
    {
      id: 'accounts',
      title: '2. Hesablar və autentifikasiya',
      variant: 'section',
      paragraphs: [
        '2.1. Platformaya mobil nömrə və SMS kodu ilə daxil olun. Eyni hesabla həm elanlara baxa, həm də elan yerləşdirə bilərsiniz.',
        '2.2. Hər mobil nömrə yalnız bir hesaba bağlana bilər.',
        '2.3. İstifadəçi təqdim etdiyi məlumatların düzgünlüyünə və hesab təhlükəsizliyinə görə məsuliyyət daşıyır.',
        '2.4. SMS kodunu və giriş məlumatlarını üçüncü şəxslərlə paylaşmaq hesabınıza icazəsiz girişə və məlumatlarınızın itirilməsinə gətirib çıxara bilər.',
        '2.5. Operator saxta hesabları, bot fəaliyyətini və qaydaları pozan hesabları məhdudlaşdıra və ya bağlaya bilər.',
      ],
    },
    {
      id: 'listings',
      title: '3. Elanlar və məzmun',
      variant: 'section',
      paragraphs: [
        '3.1. Satıcı yerləşdirdiyi elanın düzgünlüyünə, şəkillərinin həqiqiliyinə və qanunauyğunluğuna görə tam məsuliyyət daşıyır.',
        '3.2. Alıcı və satıcı arasındakı əməliyyat birbaşa onların öhdəliyindədir; Platforma satış müqaviləsinin tərəfi deyil.',
        '3.3. Elanların dəqiq yerləşdirilmə qaydaları «Qaydalar» səhifəsində göstərilir.',
        '3.4. Operator keyfiyyətsiz, aldadıcı və ya qanunları pozan elanları moderasiya edə, imtina edə və ya silə bilər.',
        // TEMP: AI marketing paused — restore with PUBLIC_AI_FEATURES_ENABLED
        // '3.5. Elanların avtomatik AI moderasiyası məzmunu qaydalara uyğun saxlamaq üçündür; yeganə qərar mənbəyi deyil (admin yoxlaması da ola bilər).',
      ],
    },
    {
      id: 'prohibited',
      title: '5. Qadağan olunmuş davranış',
      variant: 'section',
      paragraphs: [
        '5.1. Aşağıdakılar qəti qadağandır: dolandırıcılıq və fişinq; həddindən artıq sorğu və sorğu limitlərinin pozulması; başqasının şəkil və məlumatlarından icazəsiz istifadə; zərərli proqram və sistemə hücum; qanunları və üçüncü şəxs hüquqlarını pozan məzmun.',
        '5.2. Platformanın adından çıxış edərək istifadəçiləri kənar ödənişə yönləndirmək qadağandır.',
      ],
    },
    {
      id: 'liability',
      title: '6. Məsuliyyət',
      variant: 'section',
      paragraphs: [
        '6.1. Operator elan məzmununa, istifadəçilər arası danışıqlara və üçüncü tərəf xidmətlərinə görə zaminlik vermir.',
        '6.2. Platforma «olduğu kimi» təqdim olunur; planlı və ya plansız texniki fasilələr mümkündür.',
        '6.3. Məsuliyyət qanunvericiliyin icazə verdiyi həddə məhdudlaşdırılır.',
      ],
    },
    {
      id: 'contact',
      title: '7. Əlaqə',
      variant: 'section',
      paragraphs: [
        '7.1. Razılaşma ilə bağlı suallar: support@avtoline.az',
        '7.2. Məxfilik məsələləri: support@avtoline.az (mövzu: Məxfilik)',
      ],
    },
  ],
};

export const privacyAz: LegalPageContent = {
  type: 'legal',
  meta: {
    title: 'Məxfilik siyasəti — Avtoline',
    description: 'Avtoline-da şəxsi məlumatların toplanması, saxlanması və hüquqlarınız.',
  },
  hero: {
    title: 'Məxfilik siyasəti',
    subtitle: 'İstifadəçi razılaşmasının ayrılmaz hissəsi',
    lastUpdated: '2026-07-15',
  },
  sections: [
    {
      id: 'intro',
      title: '1. Ümumi müddəalar',
      variant: 'section',
      paragraphs: [
        '1.1. Bu Məxfilik Siyasəti Avtoline İstifadəçi Razılaşmasının tərkib hissəsidir.',
        '1.2. Siyasət şəxsi məlumatların hansı hallarda toplandığını, nə üçün istifadə olunduğunu və necə qorunduğunu izah edir.',
        '1.3. Məlumatların silinməsini və ya düzəlişini hesab profilindən (Şəxsi məlumatlar) edə bilərsiniz. Aktiv elanınız varsa, əvvəlcə onu silməlisiniz. Əlavə suallar üçün support@avtoline.az ünvanına yaza bilərsiniz.',
      ],
    },
    {
      id: 'collected',
      title: '2. Hansı məlumatlar toplanır',
      variant: 'section',
      paragraphs: [
        '2.1. Hesab məlumatları: mobil nömrə (SMS təsdiqi), istəyə bağlı e-poçt.',
        '2.2. Elan məlumatları: şəkillər, video, avtomobil göstəriciləri, qiymət, şəhər.',
        '2.3. Xidmət məlumatları: IP ünvanı, brauzer tipi, sessiya, dil seçimi, kukilər.',
        '2.4. İstifadə statistikası: baxışlar, favoritlər, sorğular.',
        '2.5. Biznes müraciəti məlumatları: şirkət adı, VÖEN, ünvan, veb-sayt, əlaqədar şəxs, fəaliyyət göstərilən markalar və təqdim edilən təsdiq sənədləri.',
      ],
    },
    {
      id: 'purpose',
      title: '3. İstifadə məqsədləri',
      variant: 'section',
      paragraphs: [
        '3.1. Hesab yaradılması və SMS kodu ilə təsdiq.',
        '3.2. Elanların dərci, axtarışda göstərilməsi və moderasiyası.',
        '3.3. Alıcı-satıcı sorğularının çatdırılması.',
        '3.4. Dəstək, təhlükəsizlik və platformanın təkmilləşdirilməsi.',
        '3.5. Avtosalon müraciətlərinin yoxlanılması, biznes statusunun idarə olunması və yanlış təqdimatın qarşısının alınması.',
        // TEMP: AI marketing paused — restore with PUBLIC_AI_FEATURES_ENABLED
        // '3.5. Elan moderasiyası üçün AI istifadəsi — anonimləşdirilmiş statistika ilə.',
      ],
    },
    {
      id: 'sharing',
      title: '4. Paylaşım və saxlama',
      variant: 'section',
      paragraphs: [
        '4.1. Şəxsi məlumatlar satılmır və reklam profilləri üçün ötürülmür.',
        '4.2. Yalnız SMS, hosting və media saxlama kimi zəruri xidmət tərəfdaşları ilə məhdud paylaşım edilir.',
        '4.3. Hesab aktiv olduqca məlumat saxlanılır; silinmə tələbi qəbul edildikdə qanuni müddətlər çərçivəsində silinir və ya anonimləşdirilir.',
      ],
    },
    {
      id: 'rights',
      title: '5. Hüquqlarınız',
      variant: 'section',
      paragraphs: [
        '5.1. Məlumatlarınıza çıxış, düzəliş və silinmə tələb edə bilərsiniz.',
        '5.2. Cookie idarəetməsi barədə ayrıca Kukilər Siyasətinə baxın.',
      ],
    },
    {
      id: 'changes',
      title: '6. Dəyişikliklər',
      variant: 'section',
      paragraphs: [
        '6.1. Operator bu siyasətə dəyişiklik edə bilər; aktual versiya həmişə bu səhifədə dərc olunur.',
      ],
    },
  ],
};

export const postingRulesAz: LegalPageContent = {
  type: 'legal',
  meta: {
    title: 'Qaydalar — Avtoline',
    description: 'Avtoline-da elan yerləşdirmə, media, qiymət və moderasiya qaydaları.',
  },
  hero: {
    title: 'Qaydalar',
    subtitle: 'Keyfiyyətli elanlar bütün istifadəçilər üçün ədalətli bazar yaradır.',
    lastUpdated: '2026-07-15',
  },
  sections: [
    {
      id: 'general-rules',
      title: 'Ümumi prinsiplər',
      variant: 'group',
      paragraphs: [
        'Avtoline-da hər elan eyni keyfiyyət standartlarına tabedir. Qaydaların pozulması elanın imtinasına, silinməsinə və ya hesabın məhdudlaşdırılmasına səbəb ola bilər. Elan verməzdən əvvəl bu səhifəni oxuyun.',
      ],
    },
    {
      id: 'placement',
      title: '1. Elan yerləşdirmə və limitlər',
      variant: 'section',
      paragraphs: [
        '1.1. Əsas funksiyalar pulsuzdur. Aşağıdakı hesab limitlərinə riayət edilməlidir.',
        '1.2. Bir hesab saat ərzində ən çox 5, gün ərzində isə ən çox 10 yeni elan yarada bilər.',
        '1.3. Eyni anda moderasiya gözləməsində (yoxlanılmamış) ən çox 5 elan ola bilər. Limit dolubsa, mövcud elanlar yoxlanılana qədər gözləyin.',
        // TEMP: showroom program paused — restore with PUBLIC_SHOWROOM_PROGRAM_ENABLED
        // '1.2. Adi diler: 5 aktiv elan, gündə 3 yeni elan, 30 gün müddət.',
        // '1.3. Doğrulanmış salon: 50 aktiv elan, gündə 10 yeni elan, 90 gün müddət.',
        '1.4. Eyni avtomobil üçün eyni vaxtda bir neçə aktiv elan saxlanıla bilməz.',
        '1.5. Satılmış və ya artıq mövcud olmayan avtomobil üçün aktiv elan saxlanılmamalıdır.',
        '1.6. Bir elanda göstərilən avtomobil məlumatını sonradan tamamilə başqa avtomobilə dəyişmək qadağandır — yeni elan yaradın.',
        '1.7. Elan «Sifarişlə» kimi işarələndikdə bu status göstərilir; Distributor üçün «Rəsmi» nişanı yalnız təsdiqlənmiş markalar üzrə tətbiq olunur.',
        '1.8. Avtosalon elanlarında şirkət adı və əlaqə məlumatları təsdiqlənmiş biznes profilinə uyğun olmalıdır.',
      ],
    },
    {
      id: 'photos',
      title: '2. Şəkillər',
      variant: 'section',
      paragraphs: [
        '2.1. Minimum 3 şəkil mütləqdir: ön, arxa və salon (qəzalı avtomobillər üçün salon şəkli məcburi deyil, lakin ümumi minimum 3 qalır).',
        '2.2. Maksimum 25 şəkil.',
        '2.3. Şəkillər real avtomobilinizə aid olmalıdır; keyfiyyətli, fokuslanmış və kifayət qədər işıqlı olmalıdır.',
        '2.4. Qadağandır: skrinşot, çərçivəli şəkil, su nişanı, başqa saytdan kopya və ya ağır redaktə olunmuş şəkil.',
        // TEMP: showroom / AI marketing paused — restore with flags
        // '2.2. Maksimum: adi diler — 10 şəkil, doğrulanmış salon — 20 şəkil.',
        // '2.4. … AI ilə yaradılmış …',
        '2.5. Dövlət nömrə nişanını və şəxsləri gizlətmək üçün stiker/smiley istifadəsi qadağandır.',
        '2.6. Şəkildə reklam, əlaqə nömrəsi və ya başqa platforma loqosu olmamalıdır.',
        '2.7. Qəza və ya ciddi qüsur varsa, bunu elanda açıq şəkildə qeyd edin.',
      ],
    },
    {
      id: 'video',
      title: '3. Video',
      variant: 'section',
      paragraphs: [
        '3.1. Video məcburi deyil — istəyə bağlıdır. Bir elana yalnız 1 video əlavə edilə bilər.',
        // TEMP: showroom program paused
        // '3.1. Video tövsiyə olunur: adi diler — 1, doğrulanmış salon — 2 video.',
        '3.2. Video real avtomobili göstərməlidir; reklam overlay və kənar platforma loqotipləri qadağandır.',
      ],
    },
    {
      id: 'price',
      title: '4. Qiymət',
      variant: 'section',
      paragraphs: [
        '4.1. Qiymət sahəsində avtomobilin tam satış qiyməti göstərilməlidir.',
        '4.2. Qiymət tam satış qiyməti olmalıdır — ilkin ödəniş və ya aldadıcı məbləğ qadağandır.',
      ],
    },
    {
      id: 'description',
      title: '5. Təsvir və məlumat dəqiqliyi',
      variant: 'section',
      paragraphs: [
        '5.1. Marka, model, il, yürüş, yanacaq, ötürücü və digər göstəricilər düzgün olmalıdır.',
        '5.2. Təsvirdə təhqiredici ifadə, reklam və birbaşa əlaqə nömrəsi olmamalıdır.',
        '5.3. Formada seçilmiş məlumat ilə təsvir bir-birinə zidd olmamalıdır.',
      ],
    },
    {
      id: 'moderation',
      title: '6. Moderasiya',
      variant: 'section',
      paragraphs: [
        '6.1. Bütün elanlar yoxlanılır. Bu səhifədəki qaydalara uyğun olmayan elanlar yayımlanmır.',
        '6.2. İmtina səbəbi kabinetdə göstərilir; düzəldib yenidən göndərə bilərsiniz.',
        '6.3. Təkrar pozuntular hesab məhdudiyyəti və ya bağlanma ilə nəticələnə bilər.',
      ],
    },
    {
      id: 'restrictions',
      title: '7. Hesab məhdudiyyətləri',
      variant: 'section',
      paragraphs: [
        '7.1. Moderatora qarşı hörmətsizlik, saxta qiymət, oğurlanmış şəkil və ya sistemli qayda pozuntusu hesabın bloklanmasına səbəb ola bilər.',
        '7.2. Blok qərarı support@avtoline.az vasitəsilə apellyasiya edilə bilər.',
      ],
    },
    {
      id: 'support',
      title: '8. Dəstək',
      variant: 'section',
      paragraphs: [
        '8.1. Dəstək və moderasiya sualları: support@avtoline.az (iş günləri, 09:00–18:00, UTC+4).',
        '8.2. Müraciətdə elan nömrəsini və ya mobil nömrənizi qeyd edin.',
      ],
    },
  ],
  footnotes: [
    'Qayda pozuntusu aşkar edilərsə, elan istifadəçiyə xəbərdarlıq edilmədən də silinə bilər.',
    'Avtoline qaydaları vaxtaşırı yenilənir; cari versiya həmişə bu səhifədədir.',
  ],
};

export const lawAz: LawPageContent = {
  type: 'law',
  meta: {
    title: 'Faydalı qanunvericilik — Avtoline',
    description: 'Avtomobil alğı-satqısı və yol hərəkəti ilə bağlı rəsmi qanunvericiliyə keçidlər.',
  },
  hero: {
    title: 'Faydalı qanunvericilik',
    subtitle: 'Aşağıdakı keçidlər informasiya məqsədlidir; aktual mətn üçün rəsmi mənbəyə baxın.',
  },
  links: [
    {
      label: 'Yol hərəkəti haqqında Azərbaycan Respublikasının Qanunu',
      href: 'https://e-qanun.az/framework/3423',
    },
    {
      label: 'İnzibati xətalar məcəlləsi',
      href: 'https://e-qanun.az/framework/32184',
    },
    {
      label: 'Nəqliyyat xidmətləri — rəsmi dövlət portalı',
      href: 'https://www.e-gov.az/az/services',
      description: 'Qeydiyyat, cərimələr və digər dövlət xidmətləri.',
    },
  ],
};

export const orderRecommendationsAz: LegalPageContent = {
  type: 'legal',
  meta: {
    title: 'Uzaqdan və sifarişlə alış tövsiyələri — Avtoline',
    description: 'Stokda olmayan, idxal və ya sifarişlə satılan avtomobillər üçün alıcı tövsiyələri.',
  },
  hero: {
    title: 'Uzaqdan və sifarişlə alış tövsiyələri',
    subtitle: 'Fiziki yoxlama mümkün olmadıqda əlavə ehtiyatlı olun.',
  },
  sections: [
    {
      id: 'intro',
      title: 'Nə vaxt tətbiq olunur',
      variant: 'group',
      paragraphs: [
        'Bu tövsiyələr stokda olmayan, sifarişlə gətirilən və ya başqa şəhərdən alınan avtomobillər üçündür. Avtoline əlaqə qurmağa kömək edir; müqavilə və ödəniş birbaşa alıcı ilə satıcı arasındadır.',
      ],
    },
    {
      id: 'seller',
      title: '1. Satıcını yoxlayın',
      variant: 'section',
      paragraphs: [
        '1.1. Satıcının əlaqə məlumatını və yazışma tarixçəsini yoxlayın.',
        '1.2. Şirkət və ya satıcı kimliyini özlünüz təsdiqləyin.',
        '1.3. Qiymətə nə daxildir (gömrük, çatdırılma, rəsmiləşdirmə) — yazılı soruşun.',
      ],
    },
    {
      id: 'contract',
      title: '2. Müqavilə',
      variant: 'section',
      paragraphs: [
        '2.1. Avans ödənişindən əvvəl yazılı müqavilə imzalayın.',
        '2.2. Çatdırılma müddəti, konfiqurasiya, rəng və geri qaytarma şərtləri müqavilədə olsun.',
        '2.3. Ödəniş yalnız satıcının rəsmi rekvizitlərinə edilsin.',
      ],
    },
    {
      id: 'delivery',
      title: '3. Təhvil alarkən',
      variant: 'section',
      paragraphs: [
        '3.1. VIN, komplektasiya, rəng və sənədləri fiziki qəbul zamanı yoxlayın.',
        '3.2. Uyğunsuzluq varsa, imzalamadan əvvəl akta qeyd edin.',
        '3.3. Mümkün olduqda test sürüşü edin və ya müstəqil ekspertizə müraciət edin.',
      ],
    },
  ],
};
