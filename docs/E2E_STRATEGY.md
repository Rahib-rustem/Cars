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
- **İkinci stend (2026-11-05):** `stack.sh` portları və konteyner adı env ilə dəyişir (`E2E_PG_CONTAINER`, `E2E_PG_PORT`, `E2E_BACKEND_PORT`, `E2E_PUBLIC_PORT`, `E2E_ADMIN_PORT`). Əvvəl sabit idi, ona görə ikinci worktree-dən stend qaldırmaq birincini söndürməyi tələb edirdi. Nümunə (diler demo stendi): `E2E_PG_CONTAINER=cars-demo-dealer-postgres E2E_PG_PORT=25433 E2E_BACKEND_PORT=28080 E2E_PUBLIC_PORT=23000 E2E_ADMIN_PORT=23001 scripts/e2e/stack.sh up`.
- **Diler e2e dəsti (2026-11-06)** — `apps/e2e/tests/dealer/`, Playwright layihələri `dealer-setup` → `dealer`: setup test dilerini seed ilə sıfırlayır, sahib/menecer/satıcının sessiyalarını bir dəfə saxlayır (`apps/e2e/.auth/`, gitignore) və sonrakı qaçışlarda onları təkrar istifadə edir — backend nömrə başına 10 dəqiqədə 3 OTP verir. 5 axın: analitika (baxış → bugünkü sətir +1), toplu idxal (şablon → 3 düz + 1 səhv → qaralamalar, anonimə 404), sorğular (mərhələ, qeyd, şablon, göndər, yenidən yükləmədən sonra saxlanır), komanda (dəvət → ikinci sessiyada qəbul → satıcıda toplu seçim yoxdur), salon SEO (marka çipi, 404, sitemap, robots). İşə salma (demo stend nümunəsi): `E2E_PUBLIC_URL=http://localhost:23000 E2E_PG_CONTAINER=cars-demo-dealer-postgres E2E_UPLOADS=<worktree>/.e2e-stack/uploads E2E_MEDIA_BASE=http://localhost:28080/media/files npx playwright test --project=dealer` (`apps/e2e`). Dəstdə yeni kontekst həmişə `NO_SESSION` ilə açılır — `browser.newContext()` spec-in sessiyasını miras alır.
- **Əl ilə yoxlama üçün test dileri** (`scripts/seed/test-dealer.py`): tam fəaliyyətli salon (canlı/gözləyən/rədd/satılmış/müddəti bitmiş elanlar, qaralamalar, 60 günlük statistika, seçilmişlər, hər mərhələdə sorğu, şablonlar, komanda, gözləyən dəvət, bildirişlər) və bazar qiymətini göstərmək üçün ikinci salon. Təkrar işə salınanda öz sətirlərini silib yenidən yaradır, başqa heç nəyə toxunmur. `--print-sql` əvvəlcə SQL-i göstərir. Hesablar skriptin başındadır.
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
