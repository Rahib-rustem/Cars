import type { BlogPost } from './types';

/**
 * File-based blog content — add a new object to this array to publish a post.
 * No CMS/admin UI by design (see decision in project history); slug becomes
 * the URL segment under /bloq/{slug}. Keep az-only unless multi-locale is
 * actually needed — most of the team's authoring happens in Azerbaijani.
 */
export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'islenmis-avtomobil-alarkan-nelere-diqqet-etmek',
    title: 'İşlənmiş avtomobil alarkən nələrə diqqət etmək lazımdır',
    description:
      'İşlənmiş avtomobil alarkən yoxlanılmalı əsas məqamlar: VIN tarixçəsi, texniki baxış, sınaq sürüşü və qiymət müqayisəsi.',
    publishedAt: '2026-08-06',
    body: [
      {
        type: 'paragraph',
        text: 'İşlənmiş avtomobil almaq həmişə müəyyən risklə müşayiət olunur — amma bir neçə sadə addımı izləməklə bu riski xeyli azaltmaq mümkündür.',
      },
      { type: 'heading', text: '1. VIN kodunu yoxlayın' },
      {
        type: 'paragraph',
        text: 'Hər avtomobilin unikal VIN (şassi) kodu var. Bu kod vasitəsilə avtomobilin qəza tarixçəsini, əvvəlki sahiblərin sayını və rəsmi xüsusiyyətlərini öyrənmək mümkündür. Elanda VIN kod göstərilmirsə, satıcıdan soruşun.',
      },
      { type: 'heading', text: '2. Sınaq sürüşü edin' },
      {
        type: 'paragraph',
        text: 'Şəkillər heç vaxt real vəziyyəti tam əks etdirmir. Mümkünsə, avtomobili həm şəhər daxilində, həm də bir qədər sürətlə sınayın — mühərrik, transmissiya və əyləclərin işini hiss edə bilərsiniz.',
      },
      { type: 'heading', text: '3. Servis tarixçəsini soruşun' },
      {
        type: 'paragraph',
        text: 'Mütəmadi baxımdan keçmiş avtomobil, uzun müddət diqqətsiz qalmış avtomobildən fərqli davranır. Servis qeydləri və ya çeklər varsa, onlara baxın.',
      },
      { type: 'heading', text: '4. Bir neçə oxşar elanla müqayisə edin' },
      {
        type: 'paragraph',
        text: 'Eyni marka, model və il üzrə bir neçə elana baxaraq real bazar qiymətini hiss edə bilərsiniz — qiymət çox aşağıdırsa, bu, adətən bir səbəbdən irəli gəlir.',
      },
      {
        type: 'paragraph',
        text: 'Avtoline-də hər elanda VIN yoxlama, video və satıcı ilə birbaşa əlaqə imkanı var — bu addımların hamısını platforma daxilində ata bilərsiniz.',
      },
    ],
  },
  {
    slug: 'vin-kodu-nedir-ve-niye-vacibdir',
    title: 'VIN kodu nədir və avtomobil alarkən niyə vacibdir?',
    description:
      'VIN (şassi) kodunun nə olduğu, avtomobildə harada yerləşdiyi və alış-satış zamanı niyə vacib olduğu haqqında qısa bələdçi.',
    publishedAt: '2026-08-06',
    body: [
      {
        type: 'paragraph',
        text: 'VIN (Vehicle Identification Number) — hər avtomobilə istehsal zamanı verilən, 17 simvoldan ibarət unikal koddur. İki avtomobilin eyni VIN kodu ola bilməz.',
      },
      { type: 'heading', text: 'VIN kodu harada yerləşir?' },
      {
        type: 'list',
        items: [
          'Ön şüşənin altında, sürücü tərəfindən görünən lövhədə',
          'Sürücü qapısının çərçivəsində (qapını açanda görünən yarlıqda)',
          'Mühərrik bölməsində, şassi üzərində həkk olunmuş şəkildə',
          'Texniki pasportda (qeydiyyat sənədində)',
        ],
      },
      { type: 'heading', text: 'VIN kodu nə üçün lazımdır?' },
      {
        type: 'paragraph',
        text: 'VIN kodu vasitəsilə avtomobilin real istehsal ili, zavod komplektasiyası, əvvəlki qəza/zədə tarixçəsi və bəzi hallarda yürüş göstəricisinin ardıcıllığı yoxlanıla bilər. Bu, elanda yazılan məlumatın doğruluğunu təsdiqləməyin ən etibarlı yoludur.',
      },
      {
        type: 'paragraph',
        text: 'Avtoline-də elan yerləşdirərkən VIN kodu əlavə etmək mümkündür — bu, həm alıcıların etibarını artırır, həm də elanın daha şəffaf görünməsini təmin edir.',
      },
    ],
  },
  {
    slug: 'kredit-lizinqle-avtomobil-almaq',
    title: 'Kredit və ya lizinqlə avtomobil almaq: nələri bilmək lazımdır',
    description:
      'Kredit və ya lizinqlə avtomobil alarkən diqqət edilməli əsas məqamlar: satıcının şərtləri, faiz dərəcəsi və büdcə planlaması.',
    publishedAt: '2026-08-07',
    body: [
      {
        type: 'paragraph',
        text: 'Avtomobili bir dəfəyə tam məbləğlə almaq hər kəs üçün mümkün olmur — kredit və ya lizinq bu zaman real alternativdir. Amma qərar verməzdən əvvəl bir neçə məqamı aydınlaşdırmaq vacibdir.',
      },
      { type: 'heading', text: 'Kredit ilə lizinq arasındakı fərq' },
      {
        type: 'paragraph',
        text: 'Kreditdə avtomobili ödədikcə mülkiyyət sizə keçir. Lizinqdə isə adətən müddət bitənədək avtomobil lizinq şirkətinin adına qeydiyyatda qalır, siz aylıq haqq ödəyirsiniz. Şərtlər təchizatçıdan təchizatçıya fərqlənir — imzalamazdan əvvəl mütləq sənədi diqqətlə oxuyun.',
      },
      { type: 'heading', text: 'Satıcının şərtlərini soruşun' },
      {
        type: 'paragraph',
        text: 'Bəzi satıcılar (fərdi və ya diler) avtomobili birbaşa kredit və ya lizinq şərti ilə təklif edir. Bu halda faiz dərəcəsi, ilkin ödəniş məbləği və aylıq ödəniş cədvəli barədə yazılı təsdiq alın — sözlə razılaşma kifayət etmir.',
      },
      { type: 'heading', text: 'Büdcənizi real hesablayın' },
      {
        type: 'list',
        items: [
          'Aylıq ödəniş gəlirinizin nə qədərini əhatə edəcək?',
          'Sığorta və texniki xidmət xərcləri əlavə olunubmu?',
          'Erkən bağlama (vaxtından əvvəl tam ödəmə) mümkündürmü, əlavə haqq varmı?',
        ],
      },
      {
        type: 'paragraph',
        text: 'Avtoline-də elanlarda satıcı kredit və ya lizinq imkanının mövcud olduğunu qeyd edə bilər — bu, elanlarda müvafiq nişanla göstərilir. Dəqiq faiz və şərtləri birbaşa satıcı ilə əlaqə saxlayaraq aydınlaşdırın.',
      },
    ],
  },
  {
    slug: 'avtomobil-satarkan-elani-duzgun-yazmaq',
    title: 'Avtomobil satarkən elanı necə düzgün yazmaq lazımdır',
    description:
      'Avtomobil elanını daha tez satmaq üçün faydalı tövsiyələr: keyfiyyətli şəkillər, dəqiq təsvir, düzgün qiymət və sürətli cavab.',
    publishedAt: '2026-08-07',
    body: [
      {
        type: 'paragraph',
        text: 'Yaxşı yazılmış elan həm daha tez satılır, həm də alıcıların etibarını qazanır. Bir neçə sadə addım fərq yaradır.',
      },
      { type: 'heading', text: '1. Keyfiyyətli, işıqlı şəkillər çəkin' },
      {
        type: 'paragraph',
        text: 'Gündüz, təbii işıqda, avtomobilin bütün tərəflərini, salonu və mühərrik bölməsini əhatə edən şəkillər çəkin. Qaranlıq və ya bulanıq şəkillər alıcının elanı keçib getməsinə səbəb olur.',
      },
      { type: 'heading', text: '2. Video əlavə edin' },
      {
        type: 'paragraph',
        text: 'Video, şəklin göstərə bilmədiyi səs (mühərrik işi) və hərəkəti göstərir. Avtoline-də elana video əlavə etmək mümkündür — bu, xüsusilə uzaqdan baxan alıcılar üçün əlavə etibar yaradır.',
      },
      { type: 'heading', text: '3. Təsviri dəqiq və dürüst yazın' },
      {
        type: 'paragraph',
        text: 'Zədə, təmir tarixçəsi və ya boyanmış hissə varsa, bunu gizlətməyin — alıcı sınaq sürüşü zamanı və ya VIN yoxlaması ilə bunu artıq öyrənə bilər. Dürüst təsvir uzun müddətdə daha çox real alıcı gətirir.',
      },
      { type: 'heading', text: '4. VIN kodunu əlavə edin' },
      {
        type: 'paragraph',
        text: 'VIN kodu göstərilən elanlar daha etibarlı görünür — alıcı bunu özü yoxlaya bilər, sizə əlavə sual verməyə ehtiyac qalmır.',
      },
      { type: 'heading', text: '5. Qiyməti bazarla müqayisə edin' },
      {
        type: 'paragraph',
        text: 'Elan yerləşdirməzdən əvvəl eyni marka, model və il üzrə bir neçə mövcud elana baxın. Qiyməti çox yüksək qoymaq elanın uzun müddət satılmadan qalmasına səbəb ola bilər.',
      },
      { type: 'heading', text: '6. Sürətli cavab verin' },
      {
        type: 'paragraph',
        text: 'Maraqlanan alıcıya tez cavab vermək, satış ehtimalını əhəmiyyətli dərəcədə artırır — bir çox alıcı eyni vaxtda bir neçə elana baxır və ilk cavab verənlə davam edir.',
      },
    ],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function getAllBlogPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
