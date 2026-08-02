# SEO — Açıq Tapşırıqlar

> 2026-08-02 dərin auditdən sonra. Arxitektura/necə-işləyir üçün bax `docs/SEO.md` — bu sənəd
> yalnız **nə çatışmır, nə edilməlidir** siyahısıdır, prioritet sırası ilə.
>
> Ümumi nəticə: əsas SEO infrastrukturu (sitemap, robots.txt, JSON-LD, canonical, hreflang, şəkil
> optimizasiyası) artıq peşəkar səviyyədədir. Aşağıdakılar təkmilləşdirmə/boşluqlardır, sıfırdan
> qurulacaq bir şey deyil.

---

## 🔴 Ən vacib

- [ ] **Analytics/GTM tamamilə yoxdur.** Kodda `gtag`/`GTM`/`dataLayer`/`GoogleAnalytics` üçün
  heç bir iz tapılmadı (`apps/public/src` üzrə tam axtarış). Bunsuz real üzvi trafiki, hansı
  səhifə tipinin konversiyaya apardığını, axtarış sorğusu performansını ölçmək mümkün deyil —
  GSC tək başına yalnız sorğu/impression datası verir, sayt-daxili davranışı yox. Google Tag
  Manager (və ya birbaşa GA4) root layout-a əlavə edilməlidir.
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
- [ ] **JSON-LD `Car` sxem tipi Google-un Rich Results Test-i ilə təsdiqlənməyib.** Hazırkı
  seçim schema.org `Car` (`Product` alt-tipi) + `Offer` — tam və düzgün doldurulub
  (`structured-data.ts`), amma Google-un vasitə elanları üçün rich-snippet uyğunluğu bəzən
  `Vehicle`/`Product` kombinasiyasını üstün tutur. Real URL ilə
  [Rich Results Test](https://search.google.com/test/rich-results)-də yoxlanmalıdır (sadəcə bir
  klik, kod dəyişikliyi lazım olmaya da bilər).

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
