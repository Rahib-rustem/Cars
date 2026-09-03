# SEO — Açıq Tapşırıqlar

> 2026-08-02 dərin auditdən sonra, 2026-08-04-də əlavə tədqiqatla, və **2026-08-06/07-də** böyük
> bir tətbiq mərhələsi ilə yenilənib (aşağıda ✅ **Bu mərhələdə edildi** bölməsinə bax).
> Arxitektura/necə-işləyir üçün bax `docs/SEO.md` — bu sənəd yalnız **nə çatışmır, nə edilməlidir**
> siyahısıdır, prioritet sırası ilə.
>
> Ümumi nəticə: əsas SEO infrastrukturu (sitemap, robots.txt, JSON-LD, canonical, hreflang, şəkil
> optimizasiyası, analytics, hub-page məzmunu, blog) artıq peşəkar səviyyədədir. Qalan maddələr
> ya xarici proseslərdir (Google-un öz crawl/index tempi), ya da aşağı prioritetli təkmilləşdirmələrdir.

---

## ✅ 2026-08-06/07 mərhələsində edildi

- **`NEXT_PUBLIC_SITE_URL` prod env-də səhv idi** (`placeholder.amplifyapp.com`) — `robots.txt`-in
  `Sitemap:`/`Host:` sətirləri səhv domenə işarə edirdi, Google sitemap-ı tapa bilmirdi. Env
  dəyişəni düzəldildi, real domenə (`https://avtoline.az`) yönləndirildi, canlıda təsdiqləndi.
  Search Console-da sitemap.xml indi "Sitemap index processed successfully" statusundadır.
- **Ana səhifənin `<title>`-də brend adı təkrarlanırdı**: "Avtoline — Avtomobil alqı-satqısı |
  Avtoline" (Google-un öz indekslənmiş nəticəsində aşkarlandı). Səbəb: `page.tsx` root layout-un
  `title.default`-i ilə eyni mətni yenidən `title` kimi qaytarırdı, bu da layout-un
  `title.template`-ni tətikləyirdi. Düzəldildi (`app/(main)/(catalog)/page.tsx`).
- **Analytics/GTM əlavə olundu** — GA4 (`NEXT_PUBLIC_GA_MEASUREMENT_ID`), `root layout.tsx`-də
  `gtag` inteqrasiyası. Əvvəlki 🔴 "ən vacib" bənd bağlandı.
- **`NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` prod-da təsdiqləndi** — canlı meta teqi mövcuddur və
  düzgün dəyərlə doldurulub (əvvəlki audit-dən qalan açıq sual bağlandı).
- **AI botları üçün `robots.txt` qaydası artıq mövcuddur** (`app/robots.ts`) —
  GPTBot/CCBot/Google-Extended (təlim botları) bloklanıb, axtarış/sitat botları (OAI-SearchBot,
  PerplexityBot və s.) `*` qaydası altında açıqdır. Əvvəlki 🟡 bənd bağlandı.
- **Hub səhifələrində (marka/model/şəhər) "thin content" problemi həll olundu** —
  `CatalogHubView.tsx` indi real elan sayı və cari ən ucuz qiymətə əsaslanan unikal, dinamik
  paraqraf göstərir (uydurma statistika yoxdur — mövcud elan datasından hesablanır). Əvvəlki 🟡
  bənd bağlandı.
- **i18n interpolyasiya bug-ı tapıldı və düzəldildi**: eyni `{{placeholder}}` mətndə iki dəfə
  keçəndə yalnız birincisi əvəz olunurdu (`String.replace` → `replaceAll`, iki paralel
  implementasiyada — `packages/shared/src/i18n/index.ts` və `runtime.ts`).
- **IndexNow protokolu əlavə olundu** (Bing/Yandex fast-crawl push — **Google bu protokola
  qoşulmayıb**, ona görə Google-a birbaşa təsiri yoxdur). Mövcud `/api/revalidate` hook-una
  calaşdırılıb, backend dəyişikliyi tələb olunmayıb.
- **Blog bölməsi əlavə olundu** (`/bloq`) — fayl-əsaslı məzmun (CMS/admin panel yoxdur, bilərəkdən),
  4 real məqalə (uydurma statistika olmadan), tam SEO (canonical, hreflang, `Article` JSON-LD),
  build zamanı statik prerender olunur.
- **VIN yoxlama sətri** elan detalı səhifəsinə əlavə olundu (kopyala + Google-da axtar) — VIN
  daha əvvəl darısqal 3-sütunlu spec grid-də kəsilirdi (truncate), indi ayrıca, tam-enli sətirdə.
- **Meta keywords lokallaşdırıldı** — tək, dil-neytral ingiliscə siyahı əvəzinə hər lokal üçün
  real bazar terminləri (`layout.tsx`). Qeyd: Google `<meta keywords>`-i 2009-dan bəri rankinq
  üçün istifadə etmir — bu, Bing kimi digər axtarış sistemləri üçün kiçik, əlavə fayda idi.
- **"Xarici resurslar" səhifəsi** (`/sehifeler/resurslar`) — directory backlink mübadilələri
  (məs. AAMAX) üçün, tək səhifədə cəmlənmiş, hər səhifədə təkrarlanan link əvəzinə.

---

## ✅ 2026-08-19 mərhələsində edildi

- **Web Vitals / RUM ölçülməyə başladı** — `next/web-vitals`-in `useReportWebVitals` hook-u yeni
  `WebVitalsReporter.tsx` client komponentində (`shared/components/`) GA4-ə calaşdırıldı (Next.js
  rəsmi sənədlərindəki tövsiyə olunan `gtag('event', ...)` formatı ilə — CLS `×1000` miqyaslanır,
  digər metriklər tam ədədə yuvarlaqlaşdırılır, `non_interaction: true`). GA4 konfiqurasiya
  olunmadıqda (`gtag` yoxdursa, məs. local dev-də) sükutla heç nə etmir. Əvvəlki 🔴 bəndin birinci
  yarısı bağlandı — "Not enough usage data" hələ də doğrudur (real trafik yığılana qədər), amma
  data indi toplanmağa başlayacaq, əvvəllər heç toplanmırdı.

---

## 🔴 Ən vacib

- [ ] **TTFB (server response time) qeyri-sabitdir** (960ms–3.5san arası ölçüldü, real Lighthouse
  testləri ilə). Kök səbəb: root layout-da `cookies()` çağırışı (`AUTH_HINT_COOKIE` oxunması +
  `getLocale()`) bütün saytı dinamik render rejiminə salır (statik səhifələr belə keşlənmir).
  **Qeyd (2026-08-19), 2026-08-07-dəki "PPR canary-only" iddiası yenidən yoxlanıldı və köhnəlmiş
  çıxdı:** quraşdırılmış Next.js 15.5.20-nin öz bundle-ında (`node_modules/next/dist/server/lib/
  experimental/ppr.js`) `experimental.ppr: 'incremental'` + route-səviyyəli
  `export const experimental_ppr = true` mexanizmi canary-gate olmadan mövcuddur — bu, "hər
  route-u özü seçir" modeli, qlobal `ppr: true` (hələ də experimental) ilə qarışdırılmamalıdır.
  Rəsmi Next.js platform sənədinə görə "Origin-Only" PPR (statik shell + Suspense-də dinamik
  hissə axını) **əlavə infrastruktur tələb etmir** — yalnız ən aqressiv variant (CDN-də shell
  keşləmə) yeni infra/DNS tələb edir. Yəni "yeni infrastruktur lazımdır" maneəsi əvvəlki qədər
  mütləq deyil. **Hələ tətbiq edilməyib** — bu, root layout-un render rejiminə toxunan, bütün
  saytı əhatə edən arxitektur dəyişikliyidir, ona görə tətbiqdən əvvəl istifadəçi ilə konkret plan
  (Suspense sərhədi haradan keçəcək, auth-hint flash riski) razılaşdırılmalıdır.

---

## 🟡 Orta prioritet

- [ ] **Elan yaradarkən minimum təsvir (description) tələbi yoxdur.** Spec cədvəli yaxşı
  kompensasiya edir, amma sıfır-mətn elanlar mindən çox oxşar (məs. "2018 Toyota Camry")
  elanla birlikdə near-duplicate-content riskini artırır. Ya minimum simvol tələbi (create-
  listing formunda validasiya), ya da AI-generasiya təklifi (aşağı prioritetli, ayrı feature).
- [ ] **Google Business Profile** — yaradıldı, doğrulama gözlənilir (Google-un öz prosesi,
  bizim əlimizdə deyil). Doğrulandıqdan sonra yerli axtarışlarda (Maps/local pack) görünmə
  başlayacaq.
- [ ] **Backlink strategiyası davam edir** — pulsuz yerli kataloqlar (GoMap.az, AzerbaijanYP.com,
  Startup.az) istifadəçi tərəfindən qeydiyyata alınır. Diler tərəfdaşlıq nişanı (backlink
  mənbəyi) **bilərəkdən qurulmayıb** — real diler danışıqları başlamayana qədər istifadəsiz
  infrastruktur qurmaq mənasızdır.
- [-] **Çin avtomobilləri üzrə mövcud blog kontentinin auditi və inkişafı** — hələlik
  dayandırılıb və mövcud materiallar olduğu kimi saxlanılır. İş branch-i:
  `feature/vehicle-model-content-guides`. Davam etdikdə yeni model əlavə edilməyəcək;
  repository-də artıq olan BYD, Li Auto, Zeekr, Xiaomi, Changan, Haval, Geely, Chery,
  GWM və Jetour materialları yerli idxal, zəmanət, servis, app/OTA, şarj standartı,
  batareya və recall baxımından təkmilləşdiriləcək. Ətraflı audit növbəsi həmin branch-də
  `docs/MODEL_CONTENT_AUDIT.md` faylındadır.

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
- [ ] `packages/ui/src/components/homepage/WhyUs.tsx` hazırda **heç bir yerdə istifadə
  olunmur** (About səhifəsindən çıxarıldı, redundant idi). Silinsin, ya da uyğun yerə (məs. ana
  səhifə) köçürülsün — qərar gözlənilir.

---

## 🔵 Google indeksləməsi — cari status (2026-08-07)

- Sitemap Search Console-da **submit olunub, "Success"** statusundadır.
- 3 alt-sitemap (`pages.xml`, `hubs.xml`, `listings/0`) Search Console-da hələ "Couldn't fetch"
  göstərir — server tərəfində bu fayllar 200/düzgün XML qaytarır (birbaşa yoxlanıldı, Googlebot
  user-agent ilə də), status köhnə (env-bug düzəlməzdən əvvəlki) cəhddən qalma məlumatdır.
  Google-un növbəti crawl keçidini gözləyir, 1-2 gün.
- Yalnız ana səhifə indekslənib (`site:avtoline.az` — qeyri-etibarlı ölçü, amma Search
  Console-un öz "Page indexing" hesabatı da hələ "processing" idi). Sitemap düzəlişi çox təzə
  olduğu üçün bu, gözlənilən haldır.
- Manual "Request Indexing" (URL Inspection alətilə) statik səhifələr üçün istifadəçi tərəfindən
  davam etdirilir (gündəlik kvota məhdudiyyəti var, ~10-12 URL/gün).

---

## ✅ Artıq peşəkar səviyyədədir (arayış üçün)

- Sitemap: index + pages/hubs/listings shard-ları, hər elanın şəkli ilə, 3 dildə (`sitemapXml.ts`)
- robots.txt: düzgün disallow/sitemap referansı, filtr URL-ləri noindex ilə, AI-təlim botları bloklanıb
- Metadata: hər səhifə tipi üçün unikal başlıq/təsvir (`packages/shared/src/seo/metadata.ts`)
- JSON-LD: `Car`+`Offer`, `BreadcrumbList`, `Organization`, `WebSite`, `FAQPage`, `ItemList`, `CollectionPage`, `Article`
- Canonical: query-parametrli filtr URL-ləri hub path-lərinə və ya `noindex`-ə düzgün yönləndirilir
- hreflang: az/en/ru + x-default, bütün indekslənən səhifə tiplərində düzgün işləyir
- Hub səhifələri (marka/model/şəhər): real, unikal-məzmunlu, boş-inventarsız-gate edilmiş route-lar
- Şəkillər: `next/image`, təsviri `alt` mətni, ilk 4 kart üçün `priority`/`fetchPriority=high`
- Core Web Vitals (lab): font preload düzəldildi (CLS 0.241→0), keşləmə, AVIF/WebP
- Analytics: GA4 quraşdırılıb, Search Console doğrulanıb
- Blog: `/bloq`, fayl-əsaslı, SEO-tam, genişlənə bilən
