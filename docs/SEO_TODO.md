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

## ✅ 2026-09-18 mərhələsində edildi

- **Root layout-un `AUTH_HINT_COOKIE` üçün `cookies()` çağırışı silindi** (`AuthContext.tsx`,
  `app/layout.tsx`) — auth vəziyyəti indi client-side (`localStorage` + client-oxunan cookie)
  həll olunur, server-tərəfli hint-ə ehtiyac qalmadı. Bax §🔴 yuxarıda, ətraflı.
- **2 real bug tapılıb düzəldildi** bu dəyişikliyin yan-təsiri kimi: FavoritesContext-in
  auth-bootstrap-ı gözləyərək qonaq üçün lazımsız gecikməsi, və `CarFiltersLazy`-nin
  (`next/dynamic`) hər root-səviyyəli state yeniləməsində skeleton-a "sıçrayıb-düşməsi" —
  ikincisi üçün kod-bölmə tam çıxarıldı.
- **`getLocale()`/`headers()` üçün tam statik render araşdırıldı, bilərəkdən edilmədi** — miqyası
  (~20 fayl, bütün `app/` strukturu) risk/fayda baxımından haqlı çıxarılmadı.
- **TTFB-nin əsl kök səbəbi tapıldı: keşləmə deyil, Lambda/Amplify cold-start.** Mövcud fetch
  keşi (`revalidate:60`+tag) real production build-də test edildi, düzgün işlədiyi təsdiqləndi
  (2.3s→30-40ms). Mitiqasiya: EventBridge Scheduler + Lambda keep-warm ping (10 dəq-də bir),
  tam pulsuz, AWS konsolunda quruldu — kod tərəfi yoxdur, bu sənəddə də əks olunmayıb (infra).

---

## 🔴 Ən vacib

- [x] **`AUTH_HINT_COOKIE` (auth-hint) hissəsi düzəldildi (2026-09-18).** Root layout-un
  `cookies()` çağırışı (`AuthProvider`-ə server-tərəfli auth hint ötürmək üçün) tamamilə silindi
  — bax `AuthContext.tsx` commit `b6c3cbc0`. Hər ziyarətçinin ilk render-i indi deterministikdir
  (server və client eyni: "yoxlanılır" vəziyyəti), real vəziyyət `useLayoutEffect`-lə (brauzer
  boyamazdan əvvəl) həll olunur. Yolüstü 2 real regressiya tapılıb düzəldildi: FavoritesContext-in
  "iki dəfə yüklənməsi" və `CarFiltersLazy`-nin (`next/dynamic` code-splitting) skeleton-a
  "sıçrayıb-düşməsi" (kod-bölmə tam çıxarıldı). Permanent regressiya testləri əlavə olundu
  (`AuthContext.test.tsx`, `FavoritesContext.test.tsx`).

- [ ] **`getLocale()`/`headers()` hissəsi HƏLƏ açıqdır.** Bu, ~20 fayldan çağırılan, bütün
  səhifələrə yayılmış bir asılılıqdır (təkcə root layout deyil) — real statik render yalnız
  `app/[locale]/...` route-seqment restrukturizasiyası ilə mümkündür, PPR-in "kiçik Suspense
  adası" texnikası BURADA işləmir (dil bütün səhifənin özüdür, kiçik təcrid oluna bilən hissə
  deyil). **Bilərəkdən edilmədi (2026-09-18)** — miqyası (bütün `app/` strukturunun köçürülməsi,
  middleware-in tam yenidən yazılması) risk/fayda baxımından haqlı çıxarılmadı, xüsusilə aşağıdakı
  tapıntıdan sonra.

- [x] **Əsl kök səbəb tapıldı: Lambda/Amplify cold-start, KEŞLƏMƏ YOX (2026-09-18).** İzolə
  edilmiş `git worktree`-də real production build + real OTP login ilə ölçüldü: mövcud fetch
  keşi (`revalidate:60` + tag) **düzgün işləyir** (ilk sorğu 2.3s, sonrakılar 30-40ms — 60-80x
  fərq). Backend özü sürətlidir (`/api/cars` 64-184ms). "Yavaşlıq" hər route-un serverdə İLK dəfə
  yüklənməsinin (Lambda cold-start) birdəfəlik xərcidir — statik/dinamik render statusu ilə
  əlaqəsi yoxdur (statik səhifə də eyni cold-start xərcini ödəyərdi). **Mitiqasiya**: EventBridge
  Scheduler → hər 10 dəqiqədə Lambda (`avtoline-keepwarm`) `https://avtoline.az/`-ə ping göndərir,
  serveri "isti" saxlayır. Tam pulsuz (AWS-in "always free" kvotasının ~0.4%-i). AWS konsolunda
  quruldu, kod tərəfi yoxdur.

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
- Salon səhifələri (2026-11-05): əvvəl `robots.txt` onları bağlayırdı və sitemap-də yox idi (proqram canlı olsa da). İndi crawl açıqdır, salon + salon×marka (`/avtosalonlar/{slug}/{marka}`) sitemap-dədir, `AutoDealer` zənginləşdirilib — `docs/flows/dealer-seo/FLOW.md`

**Açıq (salon SEO-su):** merge-dən sonra Rich Results Test və Search Console-da salon URL-lərinin indekslənməsinin izlənməsi; prod-da Lighthouse təkrarı. Lokal ölçmə (2026-11-06, production build, mobil): salon 87 / LCP 1,4 s / CLS 0, salon×marka 99 / LCP 1,4 s / CLS 0 — `docs/flows/dealer-seo/FLOW.md` §4.
