# SEO — Açıq Tapşırıqlar

> 2026-08-02 dərin auditdən sonra, 2026-08-04-də Google-un rəsmi sənədləri (Search Central) və
> cari (2026) AI-axtarış vəziyyəti üzrə əlavə tədqiqatla yenilənib. Arxitektura/necə-işləyir üçün
> bax `docs/SEO.md` — bu sənəd yalnız **nə çatışmır, nə edilməlidir** siyahısıdır, prioritet
> sırası ilə.
>
> Ümumi nəticə: əsas SEO infrastrukturu (sitemap, robots.txt, JSON-LD, canonical, hreflang, şəkil
> optimizasiyası) artıq peşəkar səviyyədədir. Aşağıdakılar təkmilləşdirmə/boşluqlardır, sıfırdan
> qurulacaq bir şey deyil.

## 2026-08-04 tədqiqatının nəticələri

- **Google "Vehicle Listing" strukturlaşdırılmış datasını tam ləğv edib** (2025-07-31 deprecated,
  2025-09-09 Rich Results Test-dən silinib, 2026-01-dan Search Console API dəstəyi kəsiləcək —
  mənbə: [Google Search Central](https://developers.google.com/search/blog/2025/11/update-on-our-efforts)).
  Bizim kod artıq düzgün yoldadır — `Car`/`Offer` (schema.org `Product` ailəsi), köhnəlmiş
  `VehicleListing` tipi heç vaxt istifadə olunmayıb. Aşağıdakı "Rich Results Test ilə
  təsdiqlənməyib" bəndi bununla aydınlaşdı və bağlandı.
- **`offers.priceValidUntil` və `offers.itemCondition` əlavə edildi** — Google-un rəsmi Product
  snippet sənədinə görə tövsiyə olunan sahələr idi, yox idi. Düzəldildi
  (`packages/shared/src/seo/structured-data.ts`).
- **AI axtarış motorları (ChatGPT, Perplexity, Gemini) JavaScript icra etmir, yalnız ilk HTML-i
  oxuyur** — yoxlanıldı: elan detalı səhifəsi (`CarDetailView.tsx`) artıq tam server component-dir,
  qiymət/spesifikasiya/təsvir ilk HTML-də var. Əlavə iş lazım deyil, təsdiqləndi.
- **`robots.txt`-də AI botları (GPTBot, PerplexityBot, ClaudeBot, Google-Extended) üçün ayrıca
  qayda yoxdur** — biznes qərarı tələb edir (təlim botlarını bloklamaq / sitat botlarını buraxmaq
  strategiyası), istifadəçi ilə müzakirə edilib, hələlik təxirə salınıb (aşağıda 🟡-də saxlanılır).
- **`llms.txt` tövsiyə edilmir** — Google-un öz nümayəndəsi (Gary Illyes, 2025-07) rəsmən təsdiq
  edib ki, Google bunu oxumur və oxumağı planlaşdırmır; digər böyük AI şirkətləri də (OpenAI,
  Anthropic, Meta) rəsmən dəstəkləmir. Sənaye ölçmələrinə görə tətbiq edən saytların 8/9-da heç bir
  trafik dəyişikliyi olmayıb. Prioritet siyahısından çıxarıldı.

---

## 🔴 Ən vacib

- [ ] **Analytics/GTM tamamilə yoxdur.** Kodda `gtag`/`GTM`/`dataLayer`/`GoogleAnalytics` üçün
  heç bir iz tapılmadı (`apps/public/src` üzrə tam axtarış). Bunsuz real üzvi trafiki, hansı
  səhifə tipinin konversiyaya apardığını, axtarış sorğusu performansını ölçmək mümkün deyil —
  GSC tək başına yalnız sorğu/impression datası verir, sayt-daxili davranışı yox. Google Tag
  Manager (və ya birbaşa GA4) root layout-a əlavə edilməlidir.
  **Status (2026-08-04): istifadəçinin hələ GA4/GTM hesabı yoxdur — əvvəlcə hesab yaradılmalıdır,
  ID əldə ediləndən sonra kod tərəfi (root layout-a inteqrasiya) 15 dəqiqəlik işdir.**
- [ ] **`NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` prod-da təyin olunubmu, təsdiqlənməyib.** Kod
  tərəfi hazırdır (`apps/public/src/app/layout.tsx`) — dəyər boşdursa, verification meta teqi
  heç render olunmur (sistemi sındırmır, sadəcə səssiz boşluqdur). Real deploy env-də yoxlayın.
- [ ] **Web Vitals / RUM ölçülmür.** `useReportWebVitals` və ya bənzəri inteqrasiya yoxdur —
  Core Web Vitals konfiqurasiyası güclüdür (font, image, cache), amma real istifadəçi datası
  olmadan bunun işlədiyini sübut etmək mümkün deyil. Analytics həllilə birlikdə edilə bilər.

---

## 🟡 Orta prioritet (kod var, məzmun/qərar tələb edir)

- [ ] **Marka/model/şəhər hub səhifələrində demək olar sıfır unikal mətn var.**
  `CatalogHubView.tsx` yalnız başlıq + say + elan grid-i göstərir. Miqyas artdıqca (onlarla
  marka × yüzlərlə model × şəhərlər) bu səhifələr bir-birindən demək olar yalnız "hazırda hansı
  elanlar var"la fərqlənir — Google-un "thin content" qiymətləndirməsinə düşmə riski var.
  Həll: hər hub üçün qısa unikal paraqraf (marka haqqında, modelin texniki xülasəsi, şəhər üzrə
  bazar qeydi) — CMS-dən idarə oluna bilər, kodlaşdırmaq lazım deyil, məzmun yazılmalıdır.
- [ ] **Elan yaradarkən minimum təsvir (description) tələbi yoxdur.** Spec cədvəli yaxşı
  kompensasiya edir, amma sıfır-mətn elanlar mindən çox oxşar (məs. "2018 Toyota Camry")
  elanla birlikdə near-duplicate-content riskini artırır. Ya minimum simvol tələbi (create-
  listing formunda validasiya), ya da AI-generasiya təklifi (aşağı prioritetli, ayrı feature).
- [ ] **`robots.txt`-də AI botları üçün ayrıca qayda əlavə edilsin.** GPTBot/CCBot (təlim) vs.
  OAI-SearchBot/PerplexityBot/Claude-SearchBot (axtarış/sitat) vs. Google-Extended (Gemini
  təlimi) — hazırda hamısı `userAgent: '*'` altında eyni cür rəftar görür. Biznes qərarı
  gözlənilir (istifadəçi ilə müzakirə edilib, 2026-08-04, hələlik təxirə salınıb): təlim
  botlarını bloklamaq, axtarış botlarını buraxmaq tövsiyə olunur, amma son qərar istifadəçidədir.

---

## 🟢 Kiçik təkmilləşdirmələr

- [ ] `/elanlar?page=2` (filtrsiz, yalnız səhifələmə) həm `canonical: /elanlar` göstərir, həm də
  özü `index: true` qalır — funksional problem yoxdur (canonical udur), amma GSC-də "Google
  fərqli canonical seçdi" xəbərdarlığı yarada bilər. Hub səhifələrindəki kimi page 2+ üçün
  `noindex,follow` etmək daha təmizdir (`catalogQuerySeoPolicy`, `carFilterUtils.ts`).
- [ ] `robots.ts`-də `host:` direktivi yalnız Yandex üçündür, Google/Bing üçün lazımsızdır —
  zərərsizdir, təmizlik üçün silinə bilər.
- [ ] Native Next.js `sitemap.ts` (`MetadataRoute.Sitemap`) əvəzinə əl ilə yazılmış XML route
  istifadə olunur (`app/sitemap.xml/route.ts`). İşləyir, amma Next-in tip yoxlaması/avtomatik
  validasiyasından kənarda qalır. Prioritet aşağıdır — funksional fərq yoxdur.
- [ ] CSP-də `script-src 'self' 'unsafe-inline'` var (JSON-LD inline script-lər üçün, kodda
  qeyd olunub: "until nonces"). Nonce-based CSP-yə keçid təhlükəsizliyi artırar, SEO-ya birbaşa
  təsiri yoxdur, amma eyni faylda olduğu üçün qeyd edirəm.

---

## ✅ Artıq peşəkar səviyyədədir (arayış üçün)

- Sitemap: index + pages/hubs/listings shard-ları, hər elanın şəkli ilə, 3 dildə (`sitemapXml.ts`)
- robots.txt: düzgün disallow/sitemap referansı, filtr URL-ləri noindex ilə (disallow yox — düzgün seçim)
- Metadata: hər səhifə tipi üçün unikal başlıq/təsvir (`packages/shared/src/seo/metadata.ts`)
- JSON-LD: `Car`+`Offer`, `BreadcrumbList`, `Organization`, `WebSite`, `FAQPage`, `ItemList`, `CollectionPage`
- Canonical: query-parametrli filtr URL-ləri hub path-lərinə və ya `noindex`-ə düzgün yönləndirilir
- hreflang: az/en/ru + x-default, bütün indekslənən səhifə tiplərində düzgün işləyir
- Hub səhifələri (marka/model/şəhər): real, boş-inventarsız-gate edilmiş route-lardır (thin-content riski yalnız MƏZMUN səviyyəsindədir, texniki qat sağlamdır)
- Şəkillər: `next/image`, təsviri `alt` mətni, ilk 4 kart üçün `priority`/`fetchPriority=high`
- Core Web Vitals: font optimizasiyası, AVIF/WebP, uzunmüddətli keşləmə — hamısı qurulub
