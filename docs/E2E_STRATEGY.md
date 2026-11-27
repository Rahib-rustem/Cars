# E2E strategiyası — real istifadəçi kimi, sübutla

**Məqsəd:** "yaşıl" e2e = həmin istifadəçi səyahəti real işləyir. Bunun üçün testin özü də sübut olunmalıdır.

## Qaydalar (hər test üçün məcburi)
1. **Qırmızı → yaşıl sübutu.** Yeni test qəbul edilməzdən əvvəl bilərəkdən sındırılmış davranışa qarşı işə salınır və **uğursuz olmalıdır** (məs. yükləmə endpoint-i 500, status keçidi atlanır). Heç vaxt sınmayan test qəbul edilmir. Sübut PR/commit qeydində yazılır.
2. **Nəticəni yoxla, kliki yox.** UI-də görünən nəticə **və** sistemin vəziyyəti: elan statusu API-də, axtarışda görünmə, şəkil brauzerdə real göstərilir (`naturalWidth > 0`), video oynayır (`duration`), bildiriş gəlib.
3. **Deterministik mühit.** Hər qaçış təmiz baza + eyni seed; xarici xidmət yoxdur (S3 → lokal, AI moderasiya söndürülüb → admin qərarı manual, SMS/WhatsApp/Telegram yox).
4. **Kor gözləmə yoxdur.** `waitForTimeout` qadağandır (yalnız ölçmə alətlərində); konkret vəziyyət gözlənilir: `expect.poll`, `waitForResponse`, görünmə.
5. **Müstəqillik.** Hər test öz istifadəçisini/elanını yaradır; sıradan asılı deyil; paralel işləyə bilər.
6. **Qeyri-sabitliyə sıfır dözüm.** Yeni test `--repeat-each=10` ilə 10/10 keçməlidir. Avtomatik retry lokalda söndürülüb — flaky test bug sayılır.
7. **Mənfi yollar da.** Səhv fayl, limit, icazəsiz əməliyyat, bitmiş sessiya.
8. **Düzgün qat.** E2E — tam səyahət; çoxlu kombinasiya (20 fayl formatı) — API/inteqrasiya testi (daha sürətli, daha dəqiq).
9. **Stabil selektorlar.** Rol/label/`data-testid`; CSS strukturu yox.

## Arxitektura
- **Təcrid olunmuş stend** (`scripts/e2e/stack.sh up|down|status|logs`): ayrıca Postgres (təmiz, tmpfs), backend `:18080` (`target-e2e`), public `:13000` (`.next-e2e`), admin `:13001` (ayrı vite cache). İşlək dev serverlərə və dev bazasına **toxunmur**.
- **Seed** (Playwright `globalSetup`): admin bootstrap, test dilerləri, sabit kataloq (classpath JSON).
- **Yüngül rejim (2026-11-27): `E2E_LIGHT=1 scripts/e2e/stack.sh up`.** 8 GB laptopda dev stek + stend `next dev` rejimində 26 GB swap-a çıxıb maşını dondururdu, səhifə kompilyasiyası 10 s–7 dəq çəkirdi, 82 testlik dəst 40–50 dəq.
  - Sayt bir dəfə `next build` (stendin `.next-e2e`-si, canlı `.next`-ə toxunmur), sonra `next start` — test vaxtı kompilyasiya yoxdur. Kod dəyişəndə `down` + `up`. Yalnız build: `E2E_NEXT_PROD=1`.
  - Yaddaş tavanları: backend JVM 768 MB, `next build` 1.5 GB, `next start` 512 MB; stend prosesləri `nice` ilə.
  - Dev sayt/admin (:3000/:3001) stend işləyərkən **dondurulur** (SIGSTOP), `down` açır. Öldürülmür: `concurrently --kill-others-on-fail` dev backend-i də söndürərdi, :8080 isə kataloq yoxlamasına lazımdır. :8080-ə toxunulmur.
  - Production CSP mediani yalnız tanınan hostlardan buraxır → stend `MEDIA_CDN_BASE_URL`/`CATALOG_MEDIA_PUBLIC_BASE_URL`-u öz backend-inə yönəldir (əks halda :18080 şəkilləri bloklanırdı).
  - Nəticə: 28 test 5.6 dəq, boş yaddaş 22–28%, maşın donmur.
- **Playwright trace (2026-11-27):** lokalda söndürülüb (`E2E_TRACE=retain-on-failure` ilə açılır); CI-da `retain-on-failure` qalır. Əvvəl hər testin hər addımı snapshot olunurdu, keçəndə atılırdı.
- **Real şəkillər (2026-11-27):** `fixtures/real-listings/<car>/light/` — eyni şəkillər 1280 px (~270 KB, orijinal ~2.5 MB); dəst bunları yükləyir. Orijinalları yalnız REAL-CRT-001 yükləyir (1024×768 standartını tam ölçülü şəkildə sübut edir).
- **İkinci stend (2026-11-05):** `stack.sh` portları və konteyner adı env ilə dəyişir (`E2E_PG_CONTAINER`, `E2E_PG_PORT`, `E2E_BACKEND_PORT`, `E2E_PUBLIC_PORT`, `E2E_ADMIN_PORT`). Əvvəl sabit idi, ona görə ikinci worktree-dən stend qaldırmaq birincini söndürməyi tələb edirdi. Nümunə (diler demo stendi): `E2E_PG_CONTAINER=cars-demo-dealer-postgres E2E_PG_PORT=25433 E2E_BACKEND_PORT=28080 E2E_PUBLIC_PORT=23000 E2E_ADMIN_PORT=23001 scripts/e2e/stack.sh up`.
- **Worktree paketləri (2026-11-14):** `stack.sh up` worktree-də `node_modules/@cars/{shared,ui,types,api-client}` → həmin worktree-nin `packages/*` linklərini yaradır. Əvvəl worktree-nin öz `node_modules`-u yox idi, ona görə public/admin `@cars/*`-ı əsas qovluğun `node_modules`-undan — yəni **əsas qovluğun budağındakı** paketlərdən götürürdü: worktree-nin `apps/*` dəyişiklikləri sınanırdı, `packages/*` dəyişiklikləri (i18n mətnləri, xəta xəritəsi, nişan məntiqi) isə yox. Diler auditində admin köhnə mətni göstərəndə tapıldı.
- **Keş təmizləmə (2026-11-14):** stend backend və public-ə ortaq `REVALIDATE_SECRET` verir (`E2E_REVALIDATE_SECRET`, default sabit test dəyəri). Əvvəl təyin olunmurdu — backend hər revalidate çağırışını atlayırdı («revalidate-secret is empty»), silinmiş elan Next keşindən göstərilməyə davam edirdi və e2e bunu yoxlaya bilmirdi.
- **Diler axını auditi (2026-11-14)** — `apps/e2e/tests/public/dealer-flow-audit.spec.ts`, 16 ardıcıl ssenari, real istifadəçi + real admin brauzerdə, real salon şəkilləri ilə: müraciət (boş forma, Rəsmi markasız, minimal → imtina, tam → təsdiq, optional-sız → sahib yayımlayır, «dərhal yayımla», təkrar qərar 409), Rəsmi və adi diler (real fotolarla 4 elan, admin moderasiya kartından təsdiq, Rəsmi yalnız müraciətdəki markada, qrant ləğvi, yenidən yayımda geri qayıtmır), komanda (menecer/satıcı dəvəti, imtina, qəbul, rol sərhədləri, menecerin real loqosu → admin təsdiqi), mesajlar (3 fərqli alıcı → Rəsmi və adi diler, satıcı cavabı, menecer mərhələ + qeyd, alıcı cavabı görür), statistika (baxış, nömrə göstərmə, sorğu), salon profili (sahəni silmək → admin imtina → düzəliş → təsdiq), admin bloklama (komanda 403 `dealer.disabled`) və silmə (elan və səhifə 404). Hər qaçış öz nömrələrini və salon adlarını yaradır — eyni stenddə sıfırlamadan təkrar işləyir.
  **İşə salma:** (1) real şəkil dəsti bir dəfə: `python3 scripts/prep-qa-real-photos.py` (→ `scripts/data/qa-real-photos/`, gitignore); (2) `scripts/e2e/stack.sh up`; (3) `npm run test:dealer-audit --workspace=@cars/e2e` (URL-lər default stend: 13000/13001). Worktree-dən: `QA_REAL_DATA_MANIFEST=<əsas qovluq>/scripts/data/qa-real-photos/manifest.json` əlavə edin; ekran görüntüləri üçün `E2E_SHOTS_DIR=<qovluq>`. Dəst yoxdursa spec «skipped» olur, yıxılmır. Backend tərəfi: `mvn -f backend/pom.xml test -Dtest=DealerFlowAuditIntegrationTest`.
- **Altı real salonun qoşulması (2026-11-15)** — `apps/e2e/tests/public/real-dealers-onboarding.spec.ts`, 8 ardıcıl addım. Mənbədəki 6 real salon (Geely, Mitsubishi, Kia — rəsmi; Salam Avto, Lider, Drive Train İmport — adi, sonuncusu yalnız sifarişlə) adi istifadəçi kimi müraciət edir: rədd → yenidən müraciət, «dərhal yayımla» və sahibin özü yayımlaması, profil dəyişikliyinin rəddi və təsdiqi, real şəkilli 17 elan (sifarişlə daxil), elanın rəddi → redaktə → təsdiq, komanda, alıcı mesajları və cavablar, statistika, ictimai səhifədə hər kartın şəklinin yüklənməsi. Axın: [`flows/dealer-onboarding`](flows/dealer-onboarding/FLOW.md).
  **İşə salma:** (1) real salon dəsti bir dəfə: `node scripts/prep-qa-real-dealers.mjs` (real brauzerlə toplayır, → `scripts/data/qa-real-dealers/`, gitignore); (2) `scripts/e2e/stack.sh up`; (3) `npm run test:real-dealers --workspace=@cars/e2e`. Adlara qaçışın şəkilçisi əlavə olunur ki, eyni stenddə təkrarlansın; `QA_EXACT_NAMES=1` real adları saxlayır (boş stendi bir dəfə doldurmaq üçün). Başqa qovluqdakı dəst: `QA_REAL_DEALERS_MANIFEST=<yol>`.
  **Real data tapılmayanda (2026-11-15):** əvvəl — real salon dəsti və ya real foto dəsti (`scripts/data/qa-real-photos`, `test:dealer-audit` üçün) tapılmayanda bütün testlər səssizcə «skipped» olurdu; worktree-dən qaçışda dəst yalnız əsas qovluqda olduğu üçün audit-in 16 halının hamısı atlandı. İndi — `realDataPath` (`helpers/realBusinessFlow.ts`) dəsti əvvəl öz qovluğunda, sonra əsas qovluqda axtarır; lokalda tapılmasa test açıq xəta ilə dayanır, yalnız `CI` təyin olunanda «skipped» olur. Qaçış nəticəsində bir «skipped» belə varsa, qaçış keçmiş sayılmır.
  **Stendin canlı bildirişləri (2026-11-16):** əvvəl — `NotificationsContext` dev-də WS-i `localhost:8080`-ə sabit qoşurdu, stendin səhifələri real dev backend-ə gedirdi (403), canlı bildiriş yox idi. İndi — `stack.sh` public-ə `NEXT_PUBLIC_DEV_WS_HOST=localhost:$BACKEND_PORT` verir; E2E-R 6 salon sahibinin səhifəsinin WS-inin 8080 olmadığını və mesajı canlı aldığını yoxlayır.
  **Stendin keşi (2026-11-15):** əvvəl — stend hər dəfə təzə baza qaldırırdı, amma Next-in öz fetch keşi (`apps/public/.next-e2e/cache/fetch-cache`) qalırdı; id-lər yenə 1-dən başladığı üçün keçmiş qaçışın `/cars/dealer/1` cavabı bu qaçışın salon səhifəsində göründü (audit B2). İndi — `stack.sh up` bu qovluğu baza ilə birlikdə sıfırlayır (yalnız stendin `.next-e2e`-si, canlı `.next`-ə toxunmur).
- **Diler e2e dəsti (2026-11-06)** — `apps/e2e/tests/dealer/`, Playwright layihələri `dealer-setup` → `dealer`: setup test dilerini seed ilə sıfırlayır, sahib/menecer/satıcının sessiyalarını bir dəfə saxlayır (`apps/e2e/.auth/`, gitignore) və sonrakı qaçışlarda onları təkrar istifadə edir — backend nömrə başına 10 dəqiqədə 3 OTP verir. 5 axın: analitika (baxış → bugünkü sətir +1), toplu idxal (şablon → 3 düz + 1 səhv → qaralamalar, anonimə 404), sorğular (mərhələ, qeyd, şablon, göndər, yenidən yükləmədən sonra saxlanır), komanda (dəvət → ikinci sessiyada qəbul → satıcıda toplu seçim yoxdur), salon SEO (marka çipi, 404, sitemap, robots). İşə salma (demo stend nümunəsi): `E2E_PUBLIC_URL=http://localhost:23000 E2E_PG_CONTAINER=cars-demo-dealer-postgres E2E_UPLOADS=<worktree>/.e2e-stack/uploads E2E_MEDIA_BASE=http://localhost:28080/media/files npx playwright test --project=dealer` (`apps/e2e`). Dəstdə yeni kontekst həmişə `NO_SESSION` ilə açılır — `browser.newContext()` spec-in sessiyasını miras alır.
- **Elan yaratma dəsti (2026-11-25)** — `apps/e2e/tests/public/create-listing/` (alıcı, validasiya, qonaq OTP, server qaydaları API ilə, ekran vəziyyətləri, kataloqsuz model, telefon eni) + `tests/dealer/create-listing.spec.ts` (sahib, satıcı, saxta əlaqə, sifarişlə). Hər hal `docs/flows/create-listing/CASES.md`-dədir. Əvvəl — `create-listing.spec.ts` bir uğurlu yol, `create-listing-comprehensive.spec.ts` isə klikdən dərhal sonra «uğur pəncərəsi görünmür» yoxlayırdı (cavab gəlməmiş həmişə doğru — heç vaxt sınmırdı); ikisi də silindi. İndi — hər mənfi hal dəqiq mesajı **və** `POST /api/cars` getmədiyini yoxlayır, hər müsbət hal serverdə saxlananı oxuyur. **Yazılıb, işlədilməyib** (sahibin göstərişi); ilk qaçışda qırmızı→yaşıl sübutu və `--repeat-each=10` lazımdır.
- **Əl ilə yoxlama üçün test dileri** (`scripts/seed/test-dealer.py`): tam fəaliyyətli salon (canlı/gözləyən/rədd/satılmış/müddəti bitmiş elanlar, qaralamalar, 60 günlük statistika, seçilmişlər, hər mərhələdə sorğu, şablonlar, komanda, gözləyən dəvət, bildirişlər) və bazar qiymətini göstərmək üçün ikinci salon. Təkrar işə salınanda öz sətirlərini silib yenidən yaradır, başqa heç nəyə toxunmur. `--print-sql` əvvəlcə SQL-i göstərir. Hesablar skriptin başındadır.
  - **Şəkillər (2026-11-26):** `scripts/seed/test-dealer-photos/` — 18 dəst, hər biri **bir real avtomobilin** 3–4
    şəkli (Wikimedia Commons, sərbəst lisenziya, `ATTRIBUTION.md`), elan standartında (1024 qutu, q87). Elanın ili
    və rəngi şəkildəki avtomobilə uyğundur (`test-dealer-photos.json`: `color`, real `width`/`height`).
  - **Əvvəl:** 88 şəkil dev S3 bucket-dan endirilirdi; bucket indi 403 verir → seed ilk şəkildə düşürdü, `dealer`
    e2e layihəsi başlamırdı; mənbəyi naməlum idi; ölçü hər şəkil üçün 1024×768 yazılırdı. `--remote-media` silindi.
  - **İndi:** repo-dan kopyalanır, şəbəkə yoxdur. Dəyişən elanlar (şəklə görə): Optima 2014→2011, Malibu
    2019→2017, X-Trail 2014→2018, Elantra 2015→2013; işlənməyən 4 dəst (Sorento 2019/2022, Santa Fe 2015,
    Camry 2015) çıxarıldı.
- **Fixture kitabxanası** (`apps/e2e/fixtures/media`, ffmpeg ilə yaradılır, ölçüləri məlum): JPG/PNG/WebP/HEIC, EXIF fırlanma, minimum altı, limit üstü, saxta (uzantı jpg, içi mətn), video: 4 s / 30 s / 120 s, mp4/mov, səssiz/səsli.
- **Köməkçilər:** rol üzrə login (OTP API), elan yaratma axını, admin moderasiya, API ilə vəziyyət yoxlaması.

## Əhatə xəritəsi (rol × səyahət)
| Səyahət | Qonaq | Alıcı | Diler | Admin |
|---|---|---|---|---|
| Axtarış, filtr, SEO hub | ✔ | ✔ | | |
| OTP giriş / çıxış / bitmiş sessiya | | ✔ | ✔ | ✔ |
| Elan yarat (şəkil + video) → gözləmədə | ✔ (OTP publish-də) | ✔ | ✔ | |
| Moderasiya: təsdiq → axtarışda görünür; rədd → görünmür, səbəb satıcıya | | | | ✔ |
| Redaktə (qiymət → yenidən yoxlama), sil, satıldı | | ✔ | ✔ | |
| Favorit (lokal → girişdə birləşmə) | ✔ | ✔ | | |
| Əlaqə nömrəsi açma, limit | ✔ | ✔ | | |
| Sifarişlə elan + gömrük | | | ✔ | |
| Biznes müraciəti → admin təsdiqi → diler | | ✔ | | ✔ |
| Media: formatlar, limitlər, fırlanma, video kəsmə/sıxılma, göstərilmə | | ✔ | ✔ | ✔ (baxış) |

## Mərhələlər
1. **Stend + seed + fixture-lər** — bir əmrlə təmiz mühit.
2. **Mövcud dəsti yaşıl etmək** — 480 ms kaskad yarışı, kor gözləmələr, OTP limiti.
3. **Media dərin dəsti** — yükləmə → saxlama → göstərilmə, bütün formatlar və limitlər, API qatında kombinasiyalar.
4. **Əsas səyahətlər** — yuxarıdakı xəritə, hər biri qırmızı→yaşıl sübutu ilə.
5. **Avtomatlaşdırma** — gecə tam dəst (launchd), push-dan əvvəl qısa "smoke"; nəticə hesabatı; QA agenti uğursuzluğu araşdırır.

## Vəziyyət (2026-10-23)
| Mərhələ | Vəziyyət |
|---|---|
| 1. Stend + fixture-lər | ✅ `scripts/e2e/stack.sh` (up/down/status/logs/restart-backend); `apps/e2e/fixtures/make-media-fixtures.py` — 19 fixture, `manifest.json`, `globalSetup` avtomatik yaradır |
| 2. Mövcud dəst | 🔶 kaskad yarışı düzəldildi (`pickFirstOption` tək seçimdə avtomatik seçimi gözləyir) → elan yaratma testləri keçir; qalanlar: search-filter, contact-reveal, real-business-flow, edge-cases |
| 3. Media dəsti | ✅ `tests/public/media/` — 22 test (aşağıda); 10× təkrar yoxlaması |
| 4–5 | gözləyir |

### Media dəsti (`tests/public/media/`)
- `listing-media.spec.ts` — JPG/PNG/WebP/640 px qəbul + göstərilmə; EXIF fırlanma (brauzer yolu); kiçik / 40 MP-dan böyük rədd; 12 MB brauzerdə yenidən kodlanır və ≤10 MB saxlanır; saxta .jpg və PDF rədd; dublikat; MP4/MOV/səssiz video tam müddətlə oynayır; 120 s → server 90 s-ə kəsir; 4 s və 700 s modalsız rədd; **səyahət:** şəkil+video → gözləmə (ziyarətçiyə görünmür) → admin təsdiqi → ictimai səhifədə şəkillər dekod olunur, video oynayır; **rədd:** ziyarətçiyə görünmür, sahib səbəbi görür.
- `media-api-trust-boundary.spec.ts` — brauzersiz (presign → PUT → confirm): limit üstü / qeyri-media presign rədd; düzgün şəkil ≤1024 px (eyni nisbət) qayıdır; **birbaşa EXIF yükləməsi düz saxlanır**; ölçü yalanı (1 MB elan, 12 MB yüklə), saxta tip, 640 px-dən kiçik, 4 s video — server rədd edir.

### Qırmızı → yaşıl sübutları
| Bilərəkdən sındırılan | Gözlənən | Nəticə |
|---|---|---|
| `MediaService.normalizeListingImage` — EXIF düzəlişi söndürüldü | EXIF testi uğursuz | UI testi **keçdi** → brauzer özü düzəldirdi, test serveri yoxlamırdı. Brauzersiz test əlavə olundu: mutasiya ilə ✘ (1024×768), bərpadan sonra ✔ |
| `listingFormSchema` — video create sorğusundan çıxarıldı | səyahət testi uğursuz | ✘ "gözlənilən 1 video, alınan 0"; bərpadan sonra ✔ |
| Magic-bytes yoxlaması | — | müdafiə iki qatlıdır (tip + dekod); tək mutasiya saxta faylı keçirmir — davranış qorunur |

### Kataloq — ekran qatı (`tests/public/catalog/`, 2026-10-24)
- `form-offers-catalog-options.spec.ts` — elan formasında hər addım (il, ban, nəsil, yanacaq, ötürücü, qutu, modifikasiya) kataloq API-sinin verdiyi seçimlərin **hamısını** göstərir; Palisade 2025 Hibrid → ötürücü Ön və Tam. Mənbə ↔ API tərəfini `scripts/verify-catalog-formdata-full.py` yoxlayır; bu test API ↔ ekran tərəfini bağlayır.
- Qırmızı → yaşıl: köhnə kataloqlu stenddə ✘ (ötürücü addımında yalnız "Ön"), yeni JSON-la ✔; 5/5 təkrar.
- Stend qeydi: e2e bazasında kataloq cədvəlləri boş olmalıdır (backend JSON-dan oxuyur). Keş-izləyici testindən qalan 1 sətir ("Watch Test") bütün kataloqu 1 markaya endirmişdi — silindi.

### Tapılan məhsul məsələsi
- **Tək seçimli addımda 480 ms yarışı** — ✅ düzəldildi (2026-10-23). Mexanizm: seçim menyusu eyni yerdə "seçilmiş" çiplə əvəz olunur və **bütün çip** seçimi silən düymədir; avtomatik seçim (480 ms) istifadəçinin klikindən bir an əvvəl gəlirsə, klik çipə düşüb seçimi silirdi (e2e kaskadı da elə ilişirdi). **Əvvəl:** ilk anda çipə klik = seçim silinir. **İndi:** `SelectedChip` görünəndən sonra ilk `CHIP_CLEAR_GUARD_MS` (500 ms) ərzində klik nəzərə alınmır; sonrakı qəsdli klik yenə silir. Test: `SelectedChip.clearGuard.test.tsx` — qorumasız ✘, qoruma ilə ✔.
- **Müşahidə (araşdırılacaq):** video testlərindən dərhal sonra şəkil yükləməsi bir dəfə 30 s-dən çox "Yüklənir…" qaldı; ayrıca 5/5 keçdi. Server yük altında (video emalı) şəkil təsdiqinin yavaşlaması ola bilər — mərhələ 2-də ölçüləcək.

**Məhdudiyyət:** mobil tətbiq (Flutter) üçün avtomatik toxunma aləti hələ yoxdur — bu plan web + admin üçündür.

### Sifarişlə qiymət — "Qiymət nədən ibarətdir" (`tests/public/order-price-breakdown.spec.ts`, 2026-11-04)
- **Əvvəl (2026-11-04 səhər):** 3 test — gömrük daxil + Bakı təhvili, təhvil qiymətdən çox, gömrük daxil deyil.
- **İndi (§1c, gömrük həmişə hesablanır):** 1 test — formada checkbox və təhvil sahəsi yoxdur, şəhər yoxdur, canlı gömrük önizləməsi; dərc → admin təsdiqi → detalda "Bakı təhvili 12 800 $ ≈ 21 760 ₼" + "Gömrük xərcləri ≈ …", başlıq **≈ 21 760 + gömrük**, qayda/cəmi sətri yoxdur, "Xaricdən gətirilir"; ziyarətçi diler kartını görür; kartda eyni ≈ cəmi və "Sifarişlə"; redaktədə checkbox yoxdur.
- Diler olmaq burada yoxlanmır: test istifadəçini stendin öz bazasında (`cars-e2e-postgres`) aktiv salon edir.
- `duplicateListingPhotos` artıq hər nüsxənin sonuna fərqli bayt yazır — əvvəl eyni fayl 7 dəfə köçürülürdü və formanın "eyni şəkil" qoruması 4-nü atırdı (köməkçi səssiz sınmışdı). Köhnə `radio /daxildir$/` addımları yeni checkbox yoxlamasına dəyişdi.
