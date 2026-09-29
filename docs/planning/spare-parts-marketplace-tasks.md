# Ehtiyat hissələri mağazası — Task/Subtask bölgüsü

> **Status:** implementasiya-hazır tapşırıq bölgüsü (kod yazılmayıb).
> **Tarix:** 2026-09-29 (ilkin versiya), **yenilənib 2026-09-29** (sahibin məhsul qərarları +
> account-architecture §7 yenilənməsi).
> **Branch:** `research/spare-parts-marketplace`
> **Mənbə sənədlər:** [`spare-parts-marketplace.md`](./spare-parts-marketplace.md) (rəqib
> araşdırması, data modeli, forma dizaynı, admin tələbləri, mərhələli plan — bu sənəd onun
> üzərində qurulur, təkrarlamır) və
> [`multi-business-account-architecture-2026-09-28.md`](../research/multi-business-account-architecture-2026-09-28.md)
> (branch `research/account-architecture` — **§7** (2026-09-29 yenilənməsi): Store artıq öz
> müstəqil `Store`/`StoreOperator` cədvəl cütü DEYİL, paylaşılan `business_profiles`
> (`type='STORE'`) + paylaşılan `business_profile_operators` cədvəllərinin üzərində qurulur,
> Dealer-in eyni sahə dəsti və eyni bir-mərhələli admin-təsdiq modeli ilə. Bu sənəd həmin
> modeli tam mənimsəyir, əvvəlki müstəqil-cədvəl versiyasını əvəz edir.)

## Bu revizyada nə dəyişdi (qısa xülasə)

Bu, sənədin **ikinci versiyasıdır**. Səbəb: (1) account-architecture sənədinin §7-si Store-un
data modelini dəyişdi (paylaşılan `business_profiles`/`business_profile_operators`), (2) sahib
mağaza vertikalı üçün konkret məhsul qərarları verdi (asan qeydiyyat, rol-əsaslı dəvət +
owner-un proses izləmə görünüşü, gələcək "Etibarlı" nişanı, asan elan əlavəetmə, dizayn
paritetı). Konkret dəyişikliklər:

1. **Bütün `Store`/`StoreOperator` istinadları `business_profiles(type=STORE)` /
   `business_profile_operators`-a dəyişdi** — DB, backend entity/API, admin panel tapşırıqları
   təsirləndi (aşağıya bax).
2. **Admin təsdiq növbəsi paylaşılan oldu** — ayrıca "Mağaza müraciətləri" növbəsi/cədvəli
   YOX, mövcud Dealer-in `BusinessApplicationsView.tsx` pattern-inin **paylaşılan** analoqu
   (`BusinessProfileApplicationsView.tsx`, `type` tab-ı ilə) — Store bunun ilk istehlakçısıdır,
   Usta/İcarə gələndə sadəcə öz tab-ını əlavə edir.
3. **Qeydiyyat sahələri minimuma endirildi** — mağaza müraciəti üçün YALNIZ ad + tip məcburi
   (əvvəlki versiyada kateqoriya seçimi də məcburi idi — indi optional).
4. **Rol-əsaslı dəvət axını genişləndirildi** — icazə matrisi konkretləşdirildi, YENİ tapşırıq:
   owner-un proses izləmə/audit görünüşü (Task 2.9, əvvəlki versiyada yox idi).
5. **Profil doluluq indikatoru** üçün YENİ tapşırıq əlavə olundu (Task 1.13, account-architecture
   §7.4-ün birbaşa implementasiyası).
6. **"Etibarlı" nişanı tapşırığı (Task 3.4) aydınlaşdırıldı** — əvvəlki versiyada şərti/qeyri-müəyyən
   dil var idi ("əgər sahib bunu da istəmirsə..."); indi sahibin təsdiqi ilə qəti gələcək-faza
   yer tutucusudur, admin-only, ləğv olunmuş ictimai "trusted seller" layihəsindən aydın ayrılıb.
7. **Hissə elanı yaratma minimal sahə dəstinə endirildi** — foto + başlıq + qiymət + kateqoriya
   məcburi, qalan hamısı (təsvir, OEM, vəziyyət, say, fitment) optional (əvvəlki versiyada
   vəziyyət və fitment məcburi idi).
8. Store-un ictimai səhifəsi və elan kart/detal komponentləri üçün dizayn-paritet tələbləri
   (Avtosalon səhifəsi, avtomobil elanı kart/detal ailəsi) tapşırıq mətnində **açıq şəkildə**
   ifadə edildi (əvvəlki versiyada implisit idi).

Say dəyişikliyi: **36 Task → 39 Task** (Faza 1: 22→24, Faza 2: 8→9, Faza 3: 6→6, məzmun
dəyişdi). Ətraflı say bölgüsü sənədin sonundadır.

## Necə oxumaq

- **Faza (Epic) → Task → Subtask.** Hər Task ≈ bir PR-lık həcmdir (bir reviewer bir
  oturuşda baxa bilər). Subtask-lar Task daxilindəki konkret addımlardır.
- Hər Task üçün: məqsəd (1 sətir), konkret qəbul meyarları (sahə/endpoint/ekran/state
  səviyyəsində), toxunduğu stack qatı, avtomatlaşdırılmış test tələbi.
- Faza nömrələri mənbə sənədin §6-dakı Faza 1/2/3 bölgüsü ilə **eynidir** — burada sadəcə
  hər Faza-nın daxili tapşırıqlara açılışıdır.
- Kod yazılmır, faylı redaktə etmək lazım deyil — bu, gələcək icra sessiyası üçün
  "sual yaranmasın" səviyyəsində referansdır.

---

## Fərziyyələr — §7-dəki hər açıq sual üçün seçilmiş defolt

Mənbə sənədin §7-də **1 və 2 nömrəli suallar artıq həll edilib**
(`multi-business-account-architecture-2026-09-28.md`-ə istinadla): `SELLER_PART` rolu
yaradılmır; Store `Dealer`-dən **məntiqən** asılı deyil, amma artıq öz tək-başına cədvəlində
də deyil — paylaşılan `business_profiles`/`business_profile_operators`-ın `type='STORE'`
görünüşündədir (§7-nin 2026-09-29 yenilənməsi); eyni istifadəçi hər ikisinə (Dealer + Store)
sahib ola bilər, sessiya heç vaxt aktiv workspace daşımır. Aşağıda **qalan 5 açıq sual
(§7.3–§7.7)** üçün seçilmiş defolt və səbəbi var — hər biri aşağıdakı tapşırıqlarda konkret
qəbul meyarına çevrilib. Sahib review zamanı istənilənini override edə bilər, bölgü buna görə
bloklanmayıb.

| # | Sual (§7) | Seçilmiş defolt | Səbəb |
|---|---|---|---|
| §7.3 | Ödəniş modeli | **Pulsuz** (mövcud diler axını kimi), Faza 1-də limit/monetizasiya YOX. Anti-abuse üçün yalnız "1 istifadəçi = 1 aktiv mağaza" tətbiq-səviyyəli məhdudiyyəti (aşağıya bax) | `BUSINESS_FLOW.md`-dəki "Pulsuzdur" prinsipi ilə paritet — yeni vertikalı fərqli qaydalarla başlatmaq artıq mövcud olan istifadəçi gözləntisini pozar; monetizasiya ayrıca, gələcək məhsul qərarı kimi Faza 3-ün sonuna qeyd olunub (bax Faza 3, Task 3.6), blok deyil |
| §7.4 | Kateqoriya mənbəyi (`PartCategory` vs `store_type`) | Mənbə sənədin öz təklifi **təsdiqlənir**: ikisi ayrı qalır — `PartCategory` = məhsul taksonomiyası (iyerarxik), `store_type` (indi `store_profiles.store_type`) = mağazanın öz tipi (enum, tək sahə) | Sənədin §2.2/§3.1-də artıq əsaslandırılıb, ayırma real fərqli sualları cavablandırır (nə satır / necə bir biznesdir) — sadələşdirmə dəyər qatmır |
| §7.5 | Media limitləri (konkret ədədlər) | Yeni, **tamamilə ayrı** `PartListingMediaLimits.java` sinfi (avtomobil elanı `ListingMediaLimits`-ə TOXUNULMUR): min 1 şəkil, maks 8 şəkil, video Faza 1-də YOX, min kənar 480px, maks kənar 10 000px, maks fayl ölçüsü 8 MB/şəkil | `never-touch-listing-media-validation` qaydası — hətta `LOGO`/`COVER` kimi eyni faylda əlavə sabitlər presedenti olsa da, fərqli domen (hissə fotosu) üçün ayrı sinif sıfır-risk seçimdir; ədədlər avtomobil elanından yüngül saxlanılıb, çünki hissə şəkli çox vaxt tək məhsul fotosudur (RockAuto/Emex referansı, §1.4/§1.6) — **dəyişməyib**, bu revizyada toxunulmadı |
| §7.6 | RFQ-nun görünürlüyü | **İkili defolt**: açıq `PartRequest` siyahısı BÜTÜN aktiv mağazalara görünür (heç kim kənarda qalmır), amma **push/in-app bildiriş** yalnız `category_id` (və varsa `city`) uyğun gələn mağazalara göndərilir | Emex.ru-nun şəhər-hədəfləməsi ilə Exist.ru-nun "hamı görə bilər" açıqlığını birləşdirir — bildiriş-spam-ı önləyir, amma kateqoriyasını səhv seçmiş alıcının sorğusu hələ də tapıla bilər (açıq siyahıda) — **dəyişməyib** |
| §7.7 | "Mağaza" tab-ının giriş nöqtəsi | **Hər ikisi**: `/magazalar` müstəqil, SEO-lu bölmə kimi qalır (`/avtosalonlar` konvensiyasına paralel) VƏ mövcud Avto xidmətlər hub-undakı passiv "Mağaza" tab-ı (`AutoServicesBanner.tsx`, hazırda `Tezliklə` etiketli) aktivləşib bu səhifəyə link olur | Bu, ya/ya-da sualı deyil — hub artıq marketinq girişi kimi mövcuddur (`SHOWROOM_JOIN_FLOW.md`), silmək resurs itkisidir; `/magazalar` isə SEO/bookmark üçün lazımdır (`user-seo-priority` qaydası) — **dəyişməyib** |

### Əlavə fərziyyələr (mənbə sənəddə sual kimi yazılmasa da, tapşırıq dəqiqliyi üçün seçildi)

| Mövzu | Defolt | Səbəb |
|---|---|---|
| **Paylaşılan infrastruktur mülkiyyəti** (bu revizyada YENİ — §7 dəyişikliyinin birbaşa nəticəsi) | `business_profiles`, `business_profile_operators`, `business_profile_applications` cədvəlləri/entity qatı **Store, gələcək Usta, gələcək İcarə arasında paylaşılır**. Bu üç vertikal paralel `research/*` branch-lərində planlaşdırılır. Hansı branch `dev`-ə **əvvəl** birləşərsə, paylaşılan miqrasiya+entity qatını O yaradır (bu sənəddəki Task 1.1/1.2/1.6-da təsvir olunub); sonra birləşən vertikal(lar) yalnız öz `type` dəyərini və öz əlavə cədvəllərini (`store_profiles`, `mechanic_profiles` və s.) əlavə edir, `business_profiles` cədvəlinə YENİ miqrasiya YAZMIR | 3 paralel tədqiqat sənədi eyni paylaşılan cədvələ istinad edir — kod səviyyəsində kimin əvvəl gəldiyi qərar verməlidir, bu sənəd sadəcə "necə" sualını cavablandırır, "kim əvvəl" sualı icra zamanı `dev`-in vəziyyətinə görə həll olunur |
| **Admin təsdiq/idarəetmə ekranlarının mülkiyyəti** (YENİ, owner-un "ayrıca Store növbəsi lazım deyil" qərarının nəticəsi) | Mağaza müraciətləri VƏ mağazalar cədvəli üçün **ayrıca Store-spesifik admin ekranı YARADILMIR** — mövcud Dealer-in `BusinessApplicationsView.tsx`/`DealersView.tsx` pattern-inin **paylaşılan** analoqu qurulur (`BusinessProfileApplicationsView.tsx`, `BusinessProfilesView.tsx`), `type` sütunu/tab-ı ilə filtrlənir. Store bunun ilk real istehlakçısıdır (Task 1.14/1.15-də qurulur), Usta/İcarə gələndə sadəcə öz `type` tab-ını əlavə edir | Owner-un aydın tələbi ("sadə olsun, təkrar iş görməyək") + `business_profiles`/`business_profile_applications`-ın özü paylaşılan olduğu üçün admin UI-nin də paylaşılması təbii davamdır — bu, həm inkişaf vaxtına, həm gələcəkdə 3 ayrı moderasiya vərdişi öyrənmək məcburiyyətindən admini xilas edir |
| **Qeydiyyat üçün məcburi sahələr** (YENİDƏN BAXILDI — əvvəlki versiyada kateqoriya seçimi də məcburi idi) | Mağaza müraciəti forması: YALNIZ `storeName` + `storeType` məcburidir. `applicantName`/`phone` hesabdan avtomatik doldurulur (istifadəçi əlavə yazı aparmır, effektiv sürtünmə sıfırdır). `categoryIds`, `voen`, `city`, `address`, `whatsapp`, `logo`, `cover`, `description` HAMISI optional, sonra profil redaktəsindən doldurula bilər | Owner-un birbaşa tələbi: *"qeydiyyat asan olsun, istifadəçini yormayaq... ad + tip kifayətdir, qalanı sonra"* — bu, account-architecture §7.3-ün "yalnız `name`+`type` məcburi" qaydasının mağaza müraciəti formasına tətbiqidir (əvvəlki versiya bunu tam güzəştə getməmişdi, indi düzəldilib) |
| **Asan elan əlavəetmə — minimal sahə dəsti** (YENİDƏN BAXILDI — əvvəlki versiyada `condition` və fitment məcburi idi) | `PartListing` yaratmaq üçün məcburi: **foto (min 1) + başlıq + qiymət + kateqoriya**. Optional (defolt dəyərlə): `description` (boş), `oemNumber` (boş), `condition` (defolt `NEW`), `quantityAvailable` (defolt `1`), fitment (boşdursa elan "bütün maşınlara aid ola bilər" kimi qeyri-filtrlənmiş qalır, axtarışda görünməyə davam edir, sadəcə marka/model filterinə düşmür) | Owner-un birbaşa tələbi: *"elan əlavə etmək çox asan olmalıdır — foto, təsvir, əsas məlumatlar, artıq sürtünmə olmasın"*. Fitment-i məcburi saxlamaq (əvvəlki versiya) bu tələblə birbaşa ziddiyyət təşkil edirdi — satıcı hissəni bir dəfə tez yükləyib sonra fitment əlavə edə bilməlidir |
| **Store status state machine** (mənbə sənəd §2.2/§3.2-dəki köhnə `DRAFT→PENDING_REVIEW→ACTIVE` təklifini DƏYİŞİR, indi `business_profiles.status`-a aiddir) | `business_profiles` sətri yalnız admin təsdiqindən SONRA yaranır (birbaşa `ACTIVE`), profil hər zaman redaktə oluna bilər. Müraciətin öz statusu (`BusinessProfileApplication.status`: `PENDING/APPROVED/REJECTED`) ayrı, paylaşılan cədvəldə saxlanılır | V89 miqrasiyası (`V89__salon_single_stage_activate.sql`) artıq Dealer axınını İKİ-mərhələdən BİR-mərhələyə keçirib. account-architecture §7.2 bunu bütün yeni vertikallara ümumiləşdirir — köhnə pattern-i kopyalamamaq üçün saxlanılır |
| **1 istifadəçi = 1 aktiv mağaza (Faza 1)** | `BusinessProfileApplication(type=STORE)` yaradılanda: istifadəçinin artıq `business_profile_operators(role=OWNER, status=ACTIVE, business_profile.type=STORE)` qeydi varsa, yeni müraciət rədd edilir (tətbiq-səviyyəli, sxem-səviyyəli deyil) | account-architecture sənədinin §6.1 açıq sualına (limitsiz/məhdud) konkret cavab — Dealer-in "1 hesab = 1 diler" qaydası ilə paritet saxlayır, gələcəkdə asanlıqla aradan qaldırılan yumşaq limitdir. **Dəyişməyib**, sadəcə `StoreOperator`→`business_profile_operators` adlandırması yenilənib |
| **`PartListing.category_id`** (mənbə sənədin sxemində YOX idi) | `PartListing`-ə birbaşa, MƏCBURİ `category_id` FK əlavə olunur — `part_id` (sərbəst hissə üçün) `NULL` olsa belə kateqoriya həmişə var | Mənbə sənəddə kateqoriya yalnız `Part` üzərindən gəlirdi, amma `PartListing.part_id` nullable-dır ("sərbəst hissə") — bu halda kateqoriya filteri işləməzdi. MVP-nin əsas tələbi olan "kateqoriya + marka/model/il" axtarışı bunsuz mümkün deyil. **Dəyişməyib** |
| **Public/mobil API adlandırması "Store"da qalır** (YENİ qeyd — bu revizyada aydınlaşdırıldı) | Backend persistensiya qatı (`business_profiles`) paylaşılsa da, ictimai/seller-facing endpoint-lər (`POST /api/store-applications`, `GET /api/stores`, `GET /api/stores/{slug}`, `/dashboard/store/{storeId}/...`) öz "store" adlandırmasını SAXLAYIR — daxildə `type='STORE'` filterli `business_profiles` sorğulayan nazik fasad (facade) servisdir. Admin tərəfdə isə (əvvəlki sətrə bax) paylaşılan adlandırma (`business-profile-applications?type=STORE`) istifadə olunur | İctimai kontrakt (SEO URL-ləri, mobil API, `/magazalar`) təmiz "mağaza" konsepti kimi qalmalıdır — istifadəçiyə "biznes profili" termini göstərmək lazım deyil, bu, daxili memarlıq detalıdır; admin isə birdən çox vertikalı idarə etdiyi üçün paylaşılan terminologiya onun üçün faydalıdır |
| **Mobil Faza 1/2 bölgüsü** | Faza 1 mobil: yalnız **oxu-yönümlü** `/magazalar` analoqu (mağaza kataloqu + detal, `dealer_directory`/`dealer_detail` pattern-inin klonu). Mağaza müraciəti forması + satıcı dashboard-u (elan yarat/idarə et) mobildə **Faza 2**-yə saxlanılır | Mobil app-da `dealer/`, `business/`, `dashboard/`, `salon/`, `listings/` feature-ləri artıq TAM mövcuddur — texniki maneə yoxdur, amma iş yükünü Faza 1-də minimuma endirmək üçün alıcı-tərəfi əvvəlcə, satıcı-tərəfi bir faza sonra veriləcək. **Dəyişməyib** |
| **Admin icazə açarları** | Paylaşılan qat üçün `business_profiles.read/create/update/delete` (Store/Usta/İcarə hamısı üçün ortaq, `type` parametri ilə scope olunur), Store-a məxsus domen üçün `part_listings.read/moderate`, `part_categories.manage`, `part_requests.read` — mövcud `module.action` konvensiyası (`V7__admin_permissions.sql`) təkrarlanır | Paylaşılan cədvəl paylaşılan icazə açarı deməkdir — əks halda hər vertikal öz `stores.*`/`mechanics.*`/`rentals.*` açarını yaradıb eyni CRUD-u 3 dəfə modelləşdirərdi |
| **Miqrasiya nömrələnməsi** | Bu revizyanın yazıldığı an son miqrasiya `V91__business_application_full_profile_fields.sql`-dır — aşağıdakı tapşırıqlar `V92`-dən başlayaraq nömrələnib (əvvəlki versiyada `V94`-dən başlayırdı, `dev` bu vaxt ərzində geri getməyib, sadəcə ilkin fərziyyə səhv idi). İcraya başlamazdan əvvəl `ls backend/src/main/resources/db/migration \| sort -V \| tail` ilə **yenidən yoxlanmalı** və irəliləmişsə ardıcıllıqla sürüşdürülməlidir | `dev` bu branch açılandan bəri irəliləmiş ola bilər — nömrə konflikti Flyway-i sındırar |

**Account-architecture sənədinin öz §6 açıq suallarından bu bölgüyə birbaşa təsir edən
2-si üçün də (yalnız bu vertikalın tapşırıqlarını dəqiqləşdirmək üçün, həmin sənədi
dəyişmədən) defolt seçildi:** workspace-switcher UI-si mövcud `DashboardShell.tsx`
header-inə inteqrasiya olunur (ayrıca "hesab seçimi" səhifəsi yox — daha az novigasiya
addımı); admin panelində istifadəçinin bütün biznes profillərini görmək Faza 2-yə
saxlanılır (Faza 1-də blok deyil, `AdminUsersView`-a kiçik əlavə kimi).

---

## Faza 1 — MVP

### DB / Miqrasiya

**Task 1.1 — Paylaşılan `business_profiles` + `business_profile_operators` cədvəlləri
(Store-a məxsus `store_profiles` əlavəsi ilə)**
Məqsəd: mağaza (və gələcək Usta/İcarə) profili + operator/RBAC əlaqəsinin paylaşılan
verilənlər bazası təməlini qurmaq.
Stack: Backend (Flyway).
Qəbul meyarları:
- **Paylaşılan infrastruktur qeydi:** bu miqrasiya cütü Store, gələcək Usta və gələcək
  İcarə arasında paylaşılır (bax "Əlavə fərziyyələr" cədvəlindəki "Paylaşılan infrastruktur
  mülkiyyəti" sətri). İcra zamanı `dev` üzərində artıq mövcuddursa (başqa vertikal branch-i
  əvvəl birləşibsə), bu tapşırıq "yoxdursa yarat, varsa `store_profiles`-i əlavə et" formasına
  düşür — hər iki halı əhatə edən qəbul meyarı aşağıdadır.
- `V92__business_profiles.sql`: cədvəl `business_profiles` — `id BIGSERIAL PK`,
  `type VARCHAR(20) NOT NULL` (`STORE` bu tapşırıqda yeganə yazılan dəyər, sxem gələcək
  `MECHANIC`/`RENTAL_FLEET` üçün açıqdır), `name VARCHAR(200) NOT NULL`,
  `logo_url VARCHAR(500)`, `cover_photo_urls JSONB NOT NULL DEFAULT '[]'`,
  `tagline VARCHAR(80)`, `description VARCHAR(4000)`, `established_at DATE`,
  `address VARCHAR(300)`, `city VARCHAR(120)`, `country VARCHAR(100)`,
  `phone VARCHAR(30)`, `email VARCHAR(200)`, `whatsapp VARCHAR(30)`, `working_hours TEXT`,
  `status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'` (`ACTIVE|SUSPENDED|ARCHIVED` — sətir yalnız
  admin təsdiqindən sonra yaranır, bax "Store status state machine" fərziyyəsi),
  `verified BOOLEAN NOT NULL DEFAULT false` (admin-only, Faza 3-ün "Etibarlı" nişanı üçün
  indi sxemə qoyulur, istifadəsi Task 3.4-də), `created_at`, `updated_at`. İndekslər:
  `idx_business_profiles_type`, `idx_business_profiles_status`, `idx_business_profiles_city`.
- `V93__business_profile_operators.sql`: cədvəl `business_profile_operators` —
  `id BIGSERIAL PK`, `business_profile_id BIGINT NOT NULL REFERENCES business_profiles(id) ON DELETE CASCADE`,
  `user_id BIGINT NOT NULL REFERENCES users(id)`, `role VARCHAR(20) NOT NULL`
  (`OWNER|MANAGER|STAFF`), `status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'`
  (`ACTIVE|INVITED|REVOKED`), `invited_by BIGINT REFERENCES users(id)`,
  `invite_token VARCHAR(100) UNIQUE`, `invited_at TIMESTAMP`, `invite_expires_at TIMESTAMP`,
  `accepted_at TIMESTAMP`, `created_at`, `updated_at`. Unique `(business_profile_id, user_id)`.
  İndeks `idx_bp_operators_user_id` (workspace siyahısı sorğusu üçün),
  `idx_bp_operators_business_profile_id`. Faza 1-də yalnız `role='OWNER'` sətirləri yazılır
  (`invite_*` sahələri Faza 2-yə qədər NULL qalır, amma sxem indi qurulur ki, Faza 2-də yeni
  miqrasiya lazım olmasın).
- `V94__store_profiles.sql`: cədvəl `store_profiles` — `business_profile_id BIGINT PRIMARY KEY
  REFERENCES business_profiles(id) ON DELETE CASCADE`, `store_type VARCHAR(30) NOT NULL`
  (`RETAIL|SERVICE_CENTER|USED_PARTS|OFFICIAL_REPRESENTATIVE|WHOLESALE`). Bu, `business_profiles`-in
  paylaşılan "core" sahə dəstinə daxil edilməyən, YALNIZ Store-a məxsus 1:1 genişləndirmə
  cədvəlidir (Usta/İcarə üçün analoji `mechanic_profiles`/`rental_fleet_profiles` gələcəkdə
  öz branch-lərində əlavə olunacaq, bu tapşırığın əhatəsində DEYİL).
Test: miqrasiyaların `flyway:migrate` ilə təmiz DB-də xətasız keçməsi (backend-in mövcud
Flyway test suite-i, məs. `FlywayMigrationTest` presedenti varsa ona əlavə olunur; yoxdursa
`@SpringBootTest` context-load testi kifayətdir — mövcud konvensiya yoxlanılmalı).

**Task 1.2 — Paylaşılan `business_profile_applications` cədvəli (Store-a məxsus
`store_application_categories` əlavəsi ilə)**
Məqsəd: mağaza (və gələcək digər vertikalların) müraciət axınının paylaşılan verilənlər
bazası təməlini qurmaq.
Stack: Backend (Flyway).
Qəbul meyarları:
- `V95__business_profile_applications.sql`: cədvəl `business_profile_applications` —
  `id BIGSERIAL PK`, `type VARCHAR(20) NOT NULL` (`STORE`), `applicant_user_id BIGINT NOT NULL
  REFERENCES users(id)`, `name VARCHAR(200) NOT NULL`, `applicant_name VARCHAR(150) NOT NULL`
  (hesabdan avtomatik), `phone VARCHAR(30) NOT NULL` (hesabdan, read-only),
  `voen VARCHAR(20)`, `city VARCHAR(120)`, `address VARCHAR(300)`, `whatsapp VARCHAR(30)`,
  `logo_url VARCHAR(500)`, `cover_photo_url VARCHAR(500)`, `description VARCHAR(500)`,
  `status VARCHAR(20) NOT NULL DEFAULT 'PENDING'` (`PENDING|APPROVED|REJECTED`),
  `rejection_reason VARCHAR(500)`, `reviewed_by BIGINT REFERENCES users(id)`,
  `reviewed_at TIMESTAMP`, `created_at`, `updated_at`. Partial unique index:
  `CREATE UNIQUE INDEX idx_bp_app_one_pending ON business_profile_applications(applicant_user_id, type) WHERE status = 'PENDING'`
  (bir istifadəçi eyni tipdə birdən çox açıq müraciət göndərə bilməz — dublikat qorunması
  DB səviyyəsində, tip-səviyyəli, ümumi deyil, çünki eyni istifadəçi paralel Store VƏ Usta
  müraciəti göndərə bilər).
- Store-a məxsus əlavə cədvəl (paylaşılan `business_profile_applications`-in "core" sahə
  dəstinə daxil edilmir, çünki Usta/İcarə-yə aid deyil, həm də indi **optional**dır — bax
  "Qeydiyyat üçün məcburi sahələr" fərziyyəsi):
  `store_application_categories (id BIGSERIAL PK, application_id BIGINT NOT NULL
  REFERENCES business_profile_applications(id) ON DELETE CASCADE, category_id BIGINT NOT NULL)`.
- Store-a məxsus `store_type` müraciət sahəsi də eyni yanaşma ilə əlavə edilir:
  `store_application_type (application_id BIGINT PRIMARY KEY REFERENCES
  business_profile_applications(id) ON DELETE CASCADE, store_type VARCHAR(30) NOT NULL)`
  (məcburi — mağaza tipi seçimi sürtünmə yaratmır, tək seçimli düymədir, "asan qeydiyyat"
  prinsipini pozmur).
Test: partial unique index-in iki paralel `PENDING` müraciəti bloklaması üzərində inteqrasiya
testi; `store_application_categories`/`store_application_type` cascade-silinməsi testi.

**Task 1.3 — `PartCategory` cədvəli və toxum (seed) data**
Məqsəd: iyerarxik hissə kateqoriyası taksonomiyasını yaratmaq və ilkin siyahı ilə doldurmaq.
Stack: Backend (Flyway).
Qəbul meyarları:
- `V96__spare_parts_categories.sql`: cədvəl `part_categories` —
  `id BIGSERIAL PK`, `parent_id BIGINT REFERENCES part_categories(id)`,
  `name_az VARCHAR(150) NOT NULL`, `name_en VARCHAR(150)`, `name_ru VARCHAR(150)`,
  `slug VARCHAR(170) NOT NULL UNIQUE`, `icon VARCHAR(60)`,
  `sort_order INTEGER NOT NULL DEFAULT 0`, `active BOOLEAN NOT NULL DEFAULT true`,
  `created_at`, `updated_at`. İndeks `idx_part_categories_parent_id`.
- Eyni miqrasiyada (və ya `V96b`) turbo.az-ın alt-kateqoriya siyahısından (mənbə sənəd
  §1.1) uyğunlaşdırılmış ilkin sətirlər: Aksesuarlar, Audio/video texnika, Avtokosmetika
  və avtokimya, Ehtiyat hissələr (bu, əsas parent — altında Mühərrik, Transmissiya,
  Əyləc sistemi, Asma, Elektrik, Kuzov kimi alt-kateqoriyalar — RockAuto/PartsGeek
  naviqasiyasından uyğunlaşdırılıb, §1.4), GPS naviqatorlar, Qeydiyyat nişanları,
  Siqnalizasiyalar, Videoqeydiyyatçılar, Şinlər/disklər/təkərlər.
Test: seed sətirlərinin sayı və `slug` uniqueness-i üzərində sadə inteqrasiya testi.

**Task 1.4 — `Part`, `PartListing`, `PartFitment` cədvəlləri**
Məqsəd: konkret satılan hissə elanları və avtomobil uyğunluğu üçün sxem.
Stack: Backend (Flyway).
Qəbul meyarları:
- `V97__spare_parts_parts.sql`: cədvəl `parts` — `id BIGSERIAL PK`,
  `category_id BIGINT NOT NULL REFERENCES part_categories(id)`,
  `name VARCHAR(200) NOT NULL`, `oem_number VARCHAR(80)`, `brand VARCHAR(120)`,
  `description VARCHAR(2000)`, `created_at`, `updated_at`.
  İndekslər: `idx_parts_oem_number`, `idx_parts_category_id`.
- `V98__spare_parts_part_listings.sql`: cədvəl `part_listings` — `id BIGSERIAL PK`,
  `business_profile_id BIGINT NOT NULL REFERENCES business_profiles(id) ON DELETE CASCADE`
  (**`store_id`-dən dəyişdirilib** — tətbiq-səviyyəli yoxlama `business_profiles.type='STORE'`
  olmalıdır, DB-də CHECK constraint yoxdur, `StoreOwnershipService`/`BusinessProfileOwnershipService`
  bunu backend-də təmin edir),
  `part_id BIGINT REFERENCES parts(id)` (nullable — sərbəst hissə),
  `category_id BIGINT NOT NULL REFERENCES part_categories(id)` (**əlavə edilib**, bax
  "Əlavə fərziyyələr" cədvəli — `part_id` boş olsa belə axtarış işləsin deyə),
  `created_by_user_id BIGINT NOT NULL REFERENCES users(id)`,
  `title VARCHAR(200) NOT NULL`, `description VARCHAR(4000)` (**optional**, bax "Asan elan
  əlavəetmə" fərziyyəsi), `condition VARCHAR(20) NOT NULL DEFAULT 'NEW'` (`NEW|USED|REFURBISHED`,
  **optional sahə, defolt dəyərlə** — əvvəlki versiyada məcburi idi),
  `price NUMERIC(12,2) NOT NULL`, `price_currency VARCHAR(3) NOT NULL DEFAULT 'AZN'`,
  `quantity_available INTEGER NOT NULL DEFAULT 1` (**optional, defolt 1**),
  `photos JSONB NOT NULL DEFAULT '[]'`, `oem_number VARCHAR(80)` (optional),
  `fitment_universal BOOLEAN NOT NULL DEFAULT false` (fitment sahəsi boş qalanda elanın
  axtarışda görünməsini təmin edir, bax Task 1.9),
  `status VARCHAR(20) NOT NULL DEFAULT 'PENDING_REVIEW'`
  (`PENDING_REVIEW|ACTIVE|REJECTED|ARCHIVED|SOLD_OUT`), `rejection_reason VARCHAR(500)`,
  `view_count INTEGER NOT NULL DEFAULT 0`, `bumped_at TIMESTAMP`,
  `created_at`, `updated_at`. İndekslər: `idx_part_listings_business_profile_id`,
  `idx_part_listings_status`, `idx_part_listings_category_id`,
  `idx_part_listings_oem_number`.
- `V99__spare_parts_part_fitments.sql`: cədvəl `part_fitments` — `id BIGSERIAL PK`,
  `part_listing_id BIGINT NOT NULL REFERENCES part_listings(id) ON DELETE CASCADE`,
  `make VARCHAR(80) NOT NULL`, `model VARCHAR(80) NOT NULL`,
  `generation_id VARCHAR(50)`, `year_from INTEGER`, `year_to INTEGER`, `created_at`.
  İndekslər: `idx_part_fitments_listing_id`, `idx_part_fitments_make_model`.
  Bu cədvəlin özü **optional əlaqədir** — elanın heç bir sətri olmaya bilər
  (`fitment_universal=false` VƏ sıfır sətir = "fitment hələ göstərilməyib", axtarışda
  marka/model filterinə düşmür, amma kateqoriya/OEM axtarışında görünür).
Test: FK cascade davranışı (`business_profiles` silinəndə `part_listings` silinir) üzərində
inteqrasiya testi; `fitment_universal=false` + boş `part_fitments` halının axtarışı
pozmadığını (yalnız marka/model filterinə düşmədiyini) yoxlayan test.

**Task 1.5 — Admin icazə açarlarının toxumu**
Məqsəd: yeni modullar üçün `module.action` icazələrini mövcud konvensiyaya uyğun əlavə etmək.
Stack: Backend (Flyway).
Qəbul meyarları: `V100__business_profiles_admin_permissions.sql` — `admin_permissions`
cədvəlinə `business_profiles.read`, `business_profiles.create`, `business_profiles.update`,
`business_profiles.delete` (**paylaşılan**, Store/Usta/İcarə hamısı üçün ortaq),
`part_listings.read`, `part_listings.moderate`, `part_categories.manage`,
`part_requests.read` (Store-a məxsus, `PartListing` domenindən kənar vertikala aid olmadığı
üçün paylaşılmır) sətirləri (təsvirlə birlikdə, `V7`/`V8` formatını təkrarlayaraq); mövcud
`SUPER_ADMIN`/`MODERATOR` rollarına uyğun defolt təyinat (`V7`-dəki `WHERE perm_key IN (...)`
pattern-i).
Test: yeni açarların `admin_permissions` cədvəlində mövcudluğu üzərində sadə sorğu testi.

### Backend (Spring)

**Task 1.6 — `BusinessProfile` domeni (paylaşılan): entity, repository, ownership-check
servisi, `GET /api/me/workspaces`**
Məqsəd: `business_profiles`/`business_profile_operators` üçün əsas, paylaşılan domain qatını
qurmaq, account-architecture-un sahiblik-yoxlama pattern-ini tətbiq etmək. **Bu paket Store,
gələcək Usta, gələcək İcarə tərəfindən ortaq istifadə olunur** (bax "Paylaşılan infrastruktur
mülkiyyəti" fərziyyəsi).
Stack: Backend.
Qəbul meyarları:
- `com.cars.businessprofile.BusinessProfile` (JPA entity, Task 1.1 sxeminə uyğun, `Dealer.java`
  ilə eyni annotasiya konvensiyası: `@JdbcTypeCode(SqlTypes.JSON)` cover photos üçün).
- `com.cars.businessprofile.BusinessProfileOperator`, `BusinessProfileType`,
  `BusinessProfileStatus`, `BusinessProfileOperatorRole`, `BusinessProfileOperatorStatus`
  enum-ları.
- `BusinessProfileRepository` (`findByIdAndType`, `findByType`),
  `BusinessProfileOperatorRepository` (`existsByUserIdAndBusinessProfileIdAndStatus`,
  `findByUserIdAndStatus` — "mənim workspace-lərim" sorğusu üçün).
- `BusinessProfileOwnershipService.assertOperator(Long userId, Long businessProfileId,
  BusinessProfileType expectedType, Set<BusinessProfileOperatorRole> allowedRoles)` —
  account-architecture §3-dəki `existsByUserIdAndStoreId` pattern-inin ümumiləşdirilmiş
  tətbiqi; 403 `AccessDeniedException` atır. Bütün sonrakı seller-facing endpoint-lər bunu
  çağırır.
- `com.cars.store.StoreProfile` (JPA entity, `store_profiles` sxeminə uyğun, `business_profile_id`
  üzərində `@MapsId` ilə `BusinessProfile`-a 1:1 bağlanır), `StoreType` enum — Store-a məxsus
  nazik qat, paylaşılan paketə qarışdırılmır.
- `GET /api/me/workspaces` endpoint-i (əgər hələ yoxdursa, bu tapşırıq onu yaradır —
  account-architecture sənədinin §3.4-dəki konseptini ilk dəfə burada implementasiya edir,
  çünki Store bu paternin ilk real istehlakçısıdır): cavab
  `[{type: "STORE", id, name, role}, ...]` (Dealer girişləri də eyni endpoint-ə əlavə olunur,
  əgər hələ yoxdursa).
Test: `BusinessProfileOwnershipServiceTest` (OWNER/MANAGER/STAFF icazəli, kənar istifadəçi
403, səhv `type` üçün 403), `BusinessProfileOperatorRepositoryTest` (unique
`(business_profile_id,user_id)` pozuntusu).

**Task 1.7 — Mağaza müraciəti axını (`BusinessProfileApplication`, `type=STORE`)**
Məqsəd: `BusinessApplicationService` pattern-inin paylaşılan, Store-ilk-istehlakçılı təkrarı.
Stack: Backend.
Qəbul meyarları:
- `BusinessProfileApplicationService`: `submit(userId, type, request)` — eyni `type`-da aktiv
  `PENDING` müraciət varsa və ya istifadəçinin artıq həmin `type`-da
  `BusinessProfileOperator(OWNER, ACTIVE)` qeydi varsa rədd edir (409,
  `APPLICATION_ALREADY_PENDING` / `USER_ALREADY_OWNS_PROFILE` kodları ilə — bax
  "Əlavə fərziyyələr").
- `approve(applicationId, adminId)`: `status=APPROVED` → **birbaşa** `business_profiles`
  sətri (`status=ACTIVE`) yaradır (bax "Store status" fərziyyəsi — aralıq statusu YOXDUR),
  Store-a məxsus isə `store_profiles(store_type=...)` sətri də eyni tranzaksiyada yaradılır →
  `business_profile_operators(role=OWNER, status=ACTIVE, user_id=applicant)` yaradır →
  `storeApplicationApproved` bildirişi göndərir.
- `reject(applicationId, adminId, reason)`: min 10 simvol səbəb məcburidir (mənbə sənəd
  §3.2 presedenti), `storeApplicationRejected` bildirişi.
- Seller-facing endpoint-lər (**"store" adlandırması saxlanılır** — bax "Public/mobil API
  adlandırması" fərziyyəsi): `POST /api/store-applications` (auth tələb edir,
  `type=STORE` daxildən bağlanır), `GET /api/store-applications/me` (öz müraciətinin
  statusu).
- Admin endpoint-ləri (**paylaşılan adlandırma**): `GET /api/admin/business-profile-applications?type=STORE`
  (`business_profiles.read`), `POST /api/admin/business-profile-applications/{id}/approve`
  (`business_profiles.create`), `POST /api/admin/business-profile-applications/{id}/reject`
  (`business_profiles.create`).
- Validasiya: `storeName` 2–200 simvol, `storeType` enum-dan (məcburi — tək seçimli düymə,
  sürtünmə yaratmır), `applicantName`/`phone` hesabdan avtomatik (istifadəçi əl ilə
  doldurmur), `voen` optional 10 rəqəm, `description` maks 500, `categoryIds` **optional**
  (bax "Qeydiyyat üçün məcburi sahələr" fərziyyəsi — əvvəlki versiyada minimum 1 tələb
  olunurdu, indi tamamilə optional).
Test: `BusinessProfileApplicationServiceTest` (submit/approve/reject/dublikat rədd/limit
rədd, `type=STORE` filtri), `StoreApplicationControllerTest` (MockMvc, hər endpoint üçün
200/400/403/409 halları), `AdminBusinessProfileApplicationControllerTest` (icazəsiz admin
→ 403, `type` filtrinin düzgün işləməsi).

**Task 1.8 — `PartCategory` idarəetmə + ictimai oxu**
Məqsəd: kateqoriya CRUD-u (admin) və ictimai ağac oxuma (public/mobile üçün).
Stack: Backend.
Qəbul meyarları:
- `PartCategoryService` + `PartCategoryRepository` (`findByParentIdIsNullOrderBySortOrder`,
  `findByParentId`).
- `GET /api/part-categories` (ictimai, tam ağac, keşlənə bilər — `Cache-Control` mövcud
  `VehicleCatalogController` pattern-i ilə eyni).
- `POST/PUT/DELETE /api/admin/part-categories` (`part_categories.manage` icazəsi) —
  silmə yalnız uşaq kateqoriya və bağlı `Part` yoxdursa icazəlidir (409 əks halda).
Test: `PartCategoryServiceTest` (ağac quruluşu, silmə qadağası bağlılıq olanda),
`PartCategoryControllerTest`.

**Task 1.9 — `Part` / `PartListing` / `PartFitment` CRUD (satıcı-tərəfi, minimal-sürtünmə)**
Məqsəd: mağaza operatorunun hissə elanını **mümkün qədər az sahə ilə** yaratması/redaktəsi
(owner-un "asan elan əlavəetmə" tələbi, §7 tasks sənədində).
Stack: Backend.
Qəbul meyarları:
- `PartListingService.create(businessProfileId, userId, request)`:
  `BusinessProfileOwnershipService` ilə OWNER/MANAGER/STAFF yoxlanışı (`type=STORE`) →
  `status=PENDING_REVIEW` ilə yaradır. **Məcburi sahələr yalnız: foto (min 1),
  `title`, `price`, `categoryId`.** Qalan hamısı optional: `description` (boş qala bilər),
  `oemNumber` (boş), `condition` (göndərilməzsə defolt `NEW`),
  `quantityAvailable` (göndərilməzsə defolt `1`), fitment (heç bir `PartFitment` göndərilmədən
  YARATMAQ mümkündür — bu halda `fitmentUniversal` sahəsi tətbiq-səviyyəli `false` qalır,
  elan axtarışda kateqoriya/OEM üzrə görünür, sadəcə marka/model filterinə düşmür; istəsə
  satıcı `fitmentUniversal=true` göndərə bilər — "universal akkumulyator kabeli" kimi bütün
  maşınlara uyğun hissələr üçün).
- `update`, `archive`, `markSoldOut` metodları — STAFF yalnız öz yaratdığı elanı redaktə
  edə bilər (`created_by_user_id` yoxlanışı, Faza 1-də əməli təsiri yoxdur çünki yalnız
  OWNER var, amma Faza 2 üçün indi qoyulur).
- Endpoint-lər (**"store" adlandırması saxlanılır**): `POST /api/stores/{storeId}/part-listings`,
  `PUT /api/stores/{storeId}/part-listings/{id}`,
  `DELETE /api/stores/{storeId}/part-listings/{id}` (soft-archive),
  `GET /api/stores/{storeId}/part-listings` (öz mağazasının siyahısı, status filteri ilə,
  **owner-a görə HAMISINI göstərir**, operator-a görə deyil — bax Task 2.9-dakı oversight
  tələbi, bu endpoint onun əsas mənbəyidir).
- Validasiya: `title` 5–200, `price > 0`, `categoryId` mövcud olmalı — bunlar məcburi. Qalan
  sahələr (yuxarıda) optional, göndərilərsə format yoxlanılır (`quantity_available >= 0`,
  `condition` enum-dan, OEM nömrəsi maks 80 simvol).
Test: `PartListingServiceTest` (yaratma minimal sahələrlə/tam sahələrlə/redaktə/icazə
xətaları/fitment-siz yaratma icazəlidir/`fitmentUniversal` bayrağı), `PartListingControllerTest`.

**Task 1.10 — Hissə fotosu media validasiyası**
Məqsəd: §7.5 defoltunu implementasiya etmək — avtomobil elanı validasiyasına TOXUNMADAN.
Stack: Backend.
Qəbul meyarları:
- Yeni fayl `com.cars.media.PartListingMediaLimits` (mövcud `ListingMediaLimits.java`-nın
  **kopyası deyil, tamamilə ayrı sinif**): `MIN_IMAGES=1`, `MAX_IMAGES=8`, `MAX_VIDEOS=0`,
  `MAX_IMAGE_BYTES=8*1024*1024`, `MIN_IMAGE_EDGE_PX=480`, `MAX_IMAGE_EDGE_PX=10_000`.
- Mövcud media upload/validasiya axınının (`MediaImageQualityProbe` və s.) bu limitlərlə
  parametrləşdirilə bilən şəkildə çağırılması — **mövcud avtomobil elanı kod yolu
  dəyişdirilmədən**, yeni bir overload/strategy əlavə olunur.
Test: `PartListingMediaLimitsTest` (sərhəd dəyərləri: 0 şəkil rədd, 9-cu şəkil rədd, 479px
kənar rədd), mövcud `ListingMediaLimits`-in TEST NƏTİCƏLƏRİNİN dəyişmədiyini təsdiqləyən
reqressiya testi (bu sinfin toxunulmadığını sübut etmək üçün).

**Task 1.11 — İctimai axtarış/filter endpoint-i**
Məqsəd: kateqoriya + marka/model/il + OEM nömrəsi ilə kaskad axtarış.
Stack: Backend.
Qəbul meyarları:
- `GET /api/part-listings/search?categoryId=&make=&model=&generationId=&year=&oemNumber=&storeId=&page=&size=`
  — yalnız `status=ACTIVE` elanlar, `PartFitment` join-u ilə marka/model/il filteri
  (`year BETWEEN year_from AND year_to` VƏ YA `fitment_universal=true`) — fitment sətri
  olmayan, `fitmentUniversal=false` elanlar marka/model filteri veriləndə nəticədən çıxır,
  amma marka/model filteri VERİLMƏYƏNDƏ (yalnız kateqoriya/OEM axtarışı) görünməyə davam
  edir.
- Cavab: səhifələnmiş `PartListingSummaryResponse[]` (id, title, price, currency, photos[0],
  storeId, storeName, storeSlug, condition, city).
- `GET /api/part-listings/{id}` — tam detal (`PartListingDetailResponse`: bütün sahələr +
  `fitments[]` + mağaza kartı sahələri).
Test: `PartListingSearchServiceTest` (hər filter kombinasiyası, boş nəticə, səhifələmə,
fitment-siz elanın marka/model filterinə düşməməsi amma kateqoriya axtarışında görünməsi),
`PartListingControllerTest` (public görünürlük — `PENDING_REVIEW` elan axtarışda
görünməməli).

**Task 1.12 — Admin moderasiya endpoint-ləri**
Məqsəd: hissə elanı moderasiya növbəsi backend-i.
Stack: Backend.
Qəbul meyarları:
- `GET /api/admin/part-listings?status=PENDING_REVIEW` (`part_listings.read`).
- `POST /api/admin/part-listings/{id}/approve` (`part_listings.moderate`) → `status=ACTIVE`.
- `POST /api/admin/part-listings/{id}/reject` (`part_listings.moderate`, səbəb məcburi
  min 10 simvol) → `status=REJECTED`, `partListingRejected` bildirişi satıcıya.
- `POST /api/admin/part-listings/bulk-archive` (id massivi) — toplu arxivləşdirmə (mənbə
  sənəd §5 cədvəlindəki "toplu arxivləşdir/sil" tələbi).
Test: `AdminPartListingControllerTest` (icazə matrisi, toplu əməliyyat sərhədləri).

**Task 1.13 — Profil doluluq indikatoru (`profileCompleteness`) — YENİ**
Məqsəd: account-architecture §7.4-ün ("LinkedIn-tipli profil gücü göstəricisi, məcburi
deyil, sadəcə maarifləndirir") `business_profiles(type=STORE)` üçün konkret backend
implementasiyası.
Stack: Backend.
Qəbul meyarları:
- `BusinessProfileCompletenessCalculator` — `business_profiles`-in optional sahələri
  (`logoUrl`, `coverPhotoUrls`, `tagline`, `description`, `establishedAt`, `address`, `city`,
  `phone`/`email`/`whatsapp` (ən azı biri), `workingHours`) + Store-a məxsus əlavə sahə
  (`storeProfile.storeType` — həmişə dolu olduğu üçün hesaba qatılmır) üzərindən
  `doldurulmuş sahə sayı / ümumi sahə sayı` faizini hesablayır. **Saxlanmır**, GET
  cavabında `computed` sahə kimi qaytarılır (§7.4-ün "server-side hesablanır, saxlanmır"
  qərarına uyğun).
- `GET /api/stores/{storeId}` (və `GET /api/stores/{slug}` public versiyası daxili istifadə
  üçün deyil, sadəcə owner-facing) cavabına `profileCompletenessPercent: number` sahəsi
  əlavə olunur.
- Bu kalkulyator `com.cars.businessprofile` paketində, **paylaşılan** kod kimi yazılır
  (Usta/İcarə öz sahə dəstini əlavə edərək təkrar istifadə edə bilsin) — Store-a məxsus
  hissə (`storeProfile` yoxlaması) strategiya/callback kimi ayrılır.
Test: `BusinessProfileCompletenessCalculatorTest` (0%/qismən/100% halları, `storeType`-ın
hesaba qatılmadığının təsdiqi).

### Admin panel (Vite)

**Task 1.14 — Paylaşılan "Biznes profili müraciətləri" növbəsi ekranı**
Məqsəd: `BusinessApplicationsView.tsx`-in (Dealer) **paylaşılan** analoqu — Store bunun ilk
istehlakçısıdır, Usta/İcarə gələndə öz `type` tab-ını əlavə edir. **Store-a məxsus ayrı
ekran YARADILMIR** (bax "Admin təsdiq/idarəetmə ekranlarının mülkiyyəti" fərziyyəsi).
Stack: Admin (Vite/React).
Qəbul meyarları: `apps/admin/src/modules/businessProfiles/views/BusinessProfileApplicationsView.tsx` —
üst tab-lar: `Mağaza` (aktiv, digərləri `Tezliklə` — Usta/İcarə gələnə qədər deaktiv),
siyahı (status filteri: Hamısı/Gözləyən/Təsdiqlənmiş/Rədd edilmiş, seçilmiş tab-a görə
`type` query parametri), hər sətirdə `BusinessProfileApplicationSummary` komponenti
(`BusinessApplicationSummary.tsx` klonu, tip-spesifik sahələr slot kimi render olunur — Store
üçün `storeType`+kateqoriyalar), Approve/Reject düymələri, reject üçün səbəb modalı (min 10
simvol frontend validasiyası). Route `/business-profiles/applications`, naviqasiya menyusuna
əlavə.
Test: `BusinessProfileApplicationsView.test.tsx` (`BusinessApplicationsView.test.tsx`
strukturuna paralel — render, tab keçidi, approve/reject axını, boş state, xəta state).

**Task 1.15 — Paylaşılan "Biznes profilləri" idarəetmə cədvəli**
Məqsəd: `DealersView.tsx`-in **paylaşılan** analoqu, `type=STORE` görünüşü ilə. **Store-a
məxsus ayrı cədvəl YARADILMIR.**
Stack: Admin.
Qəbul meyarları: `apps/admin/src/modules/businessProfiles/views/BusinessProfilesView.tsx` —
üst tab-lar (yenə Mağaza aktiv, digərləri Tezliklə), cədvəl (ad, tip-spesifik sütun (Store
üçün `storeType`), şəhər, status, əməliyyat sayı), axtarış (ad üzrə), status/tip filteri,
sətir kliki → redaktə modalı (ad, təsvir, əlaqə sahələri, `verified` bayrağı admin tərəfindən
manual təyin edilə bilən sadə checkbox — Faza 3-də bunun üzərinə "Etibarlı" ictimai nişanının
render-i əlavə olunur, bax Faza 3 Task 3.4, backend-dəki `boolean` sahə DƏYİŞMİR). Route
`/business-profiles`.
Test: `BusinessProfilesView.test.tsx`.

**Task 1.16 — Hissə elanı moderasiya növbəsi**
Məqsəd: `PENDING_REVIEW` elanların admin baxışı. (Bu ekran paylaşılmır — `PartListing`
Store-a məxsus domen entiteti, Usta/İcarə-nin ekvivalenti fərqli data modelinə malikdir
(`ServiceRequest`/`RentalListing`), ona görə moderasiya ekranı da fərqli qalır.)
Stack: Admin.
Qəbul meyarları: `apps/admin/src/modules/partListings/views/PartListingModerationView.tsx`
— mövcud `ModerationView.tsx` pattern-i (foto qalereya, başlıq/qiymət/OEM göstəricisi,
Approve/Reject + səbəb, checkbox ilə çoxlu seçim → toplu arxivləşdir). Route
`/part-listings/moderation`.
Test: `PartListingModerationView.test.tsx`.

**Task 1.17 — Hissə kateqoriyaları idarəsi**
Məqsəd: `PartCategory` ağac redaktoru.
Stack: Admin.
Qəbul meyarları: `apps/admin/src/modules/partCategories/views/PartCategoriesView.tsx` —
`VehicleCatalogView.tsx`-ə bənzər struktur, amma sadə 2-səviyyəli ağac (parent/child)
drag-yox, sadəcə əlavə et/redaktə et/deaktiv et (soft-delete, `active=false`), sıra
(`sort_order`) yuxarı/aşağı düymələri ilə dəyişdirilə bilər. Route `/part-categories`.
Test: `PartCategoriesView.test.tsx`.

### Seller/store müraciət forması (Public web — forma sahələri Task 1.7-nin frontend tərəfi)

**Task 1.18 — Avto xidmətlər hub-unda "Mağaza" giriş nöqtəsinin aktivləşdirilməsi**
Məqsəd: §7.7 defoltunun UI tərəfi.
Stack: Public web.
Qəbul meyarları: `AutoServicesBanner.tsx`-də "Mağaza" çipindən `Tezliklə` etiketi
götürülür, klik `/magazalar/muraciet` (müraciət forması) və ya birbaşa istifadəçi artıq
mağaza operatorudursa `/dashboard/store/{storeId}` səhifəsinə yönləndirir (workspace
seçimi ilə eyni məntiq). Servis/İcarə çipləri `Tezliklə` olaraq DƏYİŞMİR (bu tapşırığın
əhatəsi xaricindədir).
Test: `AutoServicesBanner.test.tsx`-ə yeni case-lər (Mağaza çipi aktiv, klik davranışı).

**Task 1.19 — Mağaza müraciəti forması (minimal-sürtünmə)**
Məqsəd: mənbə sənəd §3.1-dəki sahə siyahısının, **owner-un "asan qeydiyyat" tələbinə görə
yenidən işlənmiş** konkret form implementasiyası.
Stack: Public web.
Qəbul meyarları: `apps/public/src/modules/stores/views/StoreApplicationFormView.tsx`
(route `/magazalar/muraciet`, auth tələb edir — giriş etməyibsə login-ə yönləndirir,
qayıdış URL-i saxlanılır, mövcud dealer müraciəti axını ilə eyni pattern). Sahələr:

| Sahə | Tip | Validasiya |
|---|---|---|
| `storeType` | select (5 seçim) | **məcburi** (tək seçim, sürtünmə yaratmır) |
| `storeName` | mətn | **məcburi**, 2–200 simvol, canlı dublikat yoxlanışı (debounce API çağırışı) |
| `applicantName` | mətn | hesabdan avtomatik, göstərilir amma redaktə tələb olunmur |
| `phone` | telefon | hesabdan, read-only |
| `voen` | mətn | optional, 10 rəqəm formatı |
| `categoryIds` | çoxseçimli checkbox/chip | **optional** (əvvəlki versiyada məcburi idi — dəyişdirildi, sonra profildən doldurula bilər) |
| `city` | select (mövcud şəhər siyahısı) | optional |
| `address` | mətn | optional |
| `whatsapp` | telefon | optional |
| `logoUrl` | fayl upload | optional, `PartListingMediaLimits`-dən AYRI, sadə loqo limiti (`MIN_LOGO_EDGE_PX` mövcud sabiti təkrar istifadə oluna bilər) |
| `coverPhotoUrl` | fayl upload | optional |
| `description` | textarea | optional, maks 500 |

Yalnız 2 sahə (`storeType`, `storeName`) məcburidir — qalanların hamısı sonra mağaza
profili redaktəsindən (Task 1.20) doldurula bilər. Göndəriləndən sonra: statusu göstərən
"Müraciətiniz göndərildi" ekranı, `GET /store-applications/me` ilə status polling/refresh.
Form layout: `feedback-form-layout-density` qaydasına uyğun — sahələr cüt-cüt yan-yana
(masaüstündə), tək sütuna yayılmır.
Test: `StoreApplicationFormView.test.tsx` (yalnız 2 məcburi sahə ilə uğurlu submit, bütün
sahələrlə submit, dublikat müraciət xətası, server xətası göstərimi).

**Task 1.20 — Satıcı dashboard-u: hissə elanı yarat/idarə et + mağaza profili + profil
doluluq indikatoru**
Məqsəd: mağaza operatorunun öz elanlarını və profilini idarə etdiyi panel — profil
redaktəsi **Avtosalon profil redaktoru ilə eyni dizayn/UX** (owner-un birbaşa tələbi:
"Avtosalon profili ilə eyni konsept... eyni dizaynda").
Stack: Public web.
Qəbul meyarları: `/dashboard/store/{storeId}/part-listings` (mövcud `DashboardShell.tsx`
içində, `businessProfileId`-lə URL-scoped, account-architecture §3.2 mexanizmi). Ekranlar:
- Siyahı görünüşü: status filteri (Hamısı/Gözləyən/Aktiv/Rədd/Arxiv/Bitib), hər sətirdə
  başlıq, qiymət, status badge, "kim yaratdı" sütunu (owner-un oversight ehtiyacı, Task 2.9
  ilə tam genişlənir, amma bu sadə sütun Faza 1-də artıq mövcuddur), sürətli əməliyyatlar
  (redaktə/arxivləşdir/bitib elan et).
- Yaratma/redaktə formu: kateqoriya seçimi (Task 1.8 endpoint-i), başlıq, qiymət — **məcburi
  3 sahə + min 1 foto**; təsvir, vəziyyət (Yeni/İşlənmiş/Bərpa edilmiş, defolt Yeni), say
  (defolt 1), OEM nömrəsi, fitment əlavəetmə (marka→model→nəsil→il kaskadı,
  `VehicleCatalogService`-in mövcud frontend inteqrasiyası, `VehiclePickerSuggestions`
  komponentindən təkrar istifadə) VƏ YA "universal hissə" checkbox-u — **hamısı optional**,
  forma vizual olaraq "Əsas məlumatlar" (məcburi 3+foto) və "Əlavə məlumatlar" (optional,
  collapse/accordion arxasında, defolt bağlı) bölmələrinə ayrılır ki, sürtünmə hiss
  olunmasın.
- Mağaza profili redaktə tab-ı: ad, loqo, cover, tagline, təsvir, **fəaliyyət tarixi
  (`establishedAt`)**, ünvan, iş saatları, WhatsApp — **`Dealer`-in profil redaktə
  formu (`DealerProfileUpdateRequest`) ilə EYNİ komponent strukturu/dizaynı** (yeni vizual
  sistem icad edilmir, sahə adları Store-a uyğunlaşdırılır). Bu tab-ın başında **profil
  doluluq indikatoru** (Task 1.13-ün frontend tərəfi): rəngli progress bar (0-33%
  qırmızı/boz, 34-66% sarı, 67-99% açıq yaşıl, 100% tünd yaşıl — LinkedIn-in "profil gücü"
  göstəricisi ilə eyni UX pattern), altında "profili tamamlayın" qeydi, **məcburi deyil,
  sadəcə maarifləndirici** (§7.4).
Test: `PartListingFormView.test.tsx` (minimal sahələrlə submit, tam sahələrlə submit),
`StoreDashboardView.test.tsx`, `StoreProfileEditView.test.tsx` (completeness indikatorunun
faiz dəyişməsi) — icazə testi (başqa mağazanın URL-inə giriş cəhdi → 403 UI-da göstərilir,
`BusinessProfileOwnershipService` backend yoxlamasının frontend əks-effekti).

**Task 1.21 — `/magazalar` kataloq siyahısı və mağaza detal səhifəsi (Avtosalon
səhifəsinin bire-bir paraleli)**
Məqsəd: `/avtosalonlar` konvensiyasının mağaza paraleli — **Avtosalon/Dealer detal
səhifəsi pattern-ini bire-bir güzgüləyir, yalnız bu mağazanın öz `PartListing`-lərinə
filtrlənir** (owner-un birbaşa tələbi: "mağaza öz səhifəsi Avtosalon səhifəsi kimi işləsin").
Stack: Public web.
Qəbul meyarları:
- `apps/public/src/modules/stores/views/StoresListView.tsx` (route `/magazalar`) —
  `DealersListView.tsx` klonu: mağaza kartları (`StoreCard.tsx`, `DealerCard.tsx` pattern-i
  — loqo/fallback baş hərf, ad, şəhər, tip badge, `verified` nişanı varsa), şəhər/tip/kateqoriya
  filteri, səhifələmə. SEO: `generateMetadata`, sitemap-ə daxil edilmə
  (`apps/public/src/app/sitemaps/`-ə `stores.xml` əlavəsi — `user-seo-priority` qaydası).
- `apps/public/src/modules/stores/views/StoreDetailView.tsx` (route `/magazalar/[slug]`) —
  `DealerDetailView.tsx`-in **eyni struktur/layout/komponent iyerarxiyası** ilə klonu:
  mağaza header (loqo, cover slider — `DealerCoverSlider.tsx` təkrar istifadə oluna bilər),
  əlaqə detalları (`DealerContactDetails.tsx` pattern-i), **YALNIZ bu mağazanın aktiv
  `PartListing`-lərinin grid-i** (`DealerListingGrid.tsx`-in Car deyil `PartListing`
  versiyası — `StorePartListingGrid.tsx`, amma layout/kart ölçüsü/boşluqlar eynidir),
  kateqoriya daxili filter. Bir alıcı Avtosalon səhifəsindən mağaza səhifəsinə keçəndə
  naviqasiya/tanışlıq hissi eyni olmalıdır — fərq yalnız göstərilən elanın tipidir (Car
  vs PartListing).
Test: `StoresListView.test.tsx`, `StoreDetailView.test.tsx`, mövcud sitemap testlərinə
`stores.xml` case-i.

**Task 1.22 — Hissə elanı detal səhifəsi + axtarış/filter UI (avtomobil elanı kart/detal
ailəsinin təkrar istifadəsi)**
Məqsəd: alıcının hissəni tapıb baxa bildiyi son həlqə — **`PartListingCard`/
`PartListingDetailView` avtomobil elanının (`CarCard.tsx`/`CarDetailView.tsx`) eyni
dizayn dilini/komponent ailəsini istifadə edir, YENİ vizual sistem icad edilmir** (owner-un
birbaşa tələbi — parts-a xas sahələr əlavə olunur, komponent hərfi-hərfinə eyni deyil, amma
kart ölçüsü, tipoqrafiya, qiymət-sətri, boşluqlar, hover davranışı `CarCard.tsx`-dən
təkrar istifadə/uyğunlaşdırılır, Dealer kart ailəsindən DEYİL — çünki bu, elan, mağaza
deyil).
Stack: Public web.
Qəbul meyarları:
- `PartListingCard.tsx` (`apps/public/src/modules/parts/components/`) —
  `CarCard.tsx`/`ListingCardPriceRow.tsx` strukturunun uyğunlaşdırılması (foto, başlıq,
  qiymət sətri, vəziyyət badge-i, mağaza mini-etiket) — axtarış nəticə grid-ində (aşağıya
  bax) və mağaza detal səhifəsində (Task 1.21) istifadə olunur.
- `apps/public/src/modules/parts/views/PartListingDetailView.tsx`
  (route `/magazalar/[slug]/hisseler/[id]`) — `CarDetailView.tsx`-in layout ailəsi (foto
  qalereya, başlıq/qiymət bloku, `ListingDetailActions.tsx` pattern-i Call/WhatsApp üçün)
  üzərində qurulur, parts-a xas sahələr (OEM nömrəsi, vəziyyət, uyğun maşınlar siyahısı:
  "Toyota Camry 2015–2018") əlavə edilir, mağaza mini-kart (linklə `/magazalar/[slug]`-a).
  Call/WhatsApp düymələri mövcud `Car` elanı ilə eyni əlaqə pattern-i (`chat revival`
  deferred qaydasına görə on-platform mesajlaşma YOX).
- Axtarış/filter: `apps/public/src/modules/parts/views/PartsSearchView.tsx`
  (route `/hisseler` və ya mövcud `/search`-ə inteqrasiya) — kateqoriya ağacı (sol panel/
  accordion), marka→model→nəsil→il kaskad seçici (`VehiclePickerSuggestions` təkrar
  istifadəsi), OEM nömrəsi mətn axtarışı, nəticə grid-i `PartListingCard.tsx`-dən istifadə
  edir (mövcud avtomobil axtarışı nəticə grid-i ilə eyni responsive breakpoint-lər).
Test: `PartListingDetailView.test.tsx`, `PartsSearchView.test.tsx` (filter kombinasiyaları,
boş nəticə empty-state, `EmptyState` komponenti təkrar istifadəsi), `PartListingCard.test.tsx`.

### Mobile (Flutter)

**Task 1.23 — Mağaza kataloqu + detalı (yalnız oxu, alıcı-tərəfi)**
Məqsəd: `dealer_directory`/`dealer_detail` pattern-inin mağaza üçün klonu — mobil Faza 1
əhatəsi yalnız bunu daxil edir (bax "Mobil Faza 1/2 bölgüsü" fərziyyəsi).
Stack: Mobile.
Qəbul meyarları:
- `lib/src/features/store/data/store_remote_data_source.dart`,
  `store_repository_impl.dart` — `GET /api/stores`, `GET /api/stores/{slug}`,
  `GET /api/part-listings/search`, `GET /api/part-listings/{id}` endpoint-lərini çağırır
  (`dealer_remote_data_source.dart` strukturunun eyni forması — public API "store"
  adlandırmasını saxladığı üçün mobil tərəfdə heç bir "business profile" termini görünmür).
- `lib/src/features/store/domain/store_summary.dart`, `store_page.dart` (Freezed/eyni
  model konvensiyası `dealer_summary.dart`/`dealer_page.dart` ilə).
- `lib/src/features/store/presentation/store_directory_screen.dart` (mövcud
  `dealer_directory_screen.dart` klonu — şəhər/tip filteri), `store_detail_screen.dart`
  (`dealer_detail_screen.dart` klonu — mağaza profili + aktiv elan grid-i, **Avtosalon
  detal ekranı ilə eyni layout**), `part_listing_detail_screen.dart` (yeni,
  `PartListingDetailView` mobil qarşılığı, **avtomobil elanı detal ekranının komponent
  ailəsindən istifadə edir**).
- Router: mövcud `app/router`-ə `/magazalar`, `/magazalar/:slug`,
  `/magazalar/:slug/hisseler/:id` route-larının əlavəsi.
- Naviqasiya girişi: bottom nav/hamburger menyudakı Avto xidmətlər bölməsinə "Mağaza"
  girişi (mövcud `feature/mobile-home-catalog-merge` menyu strukturuna uyğun, son commit-lər
  bottom nav/menyunu yenidən dizayn edib — həmin strukturun içinə əlavə olunmalı, YENİ
  ayrı naviqasiya nümunəsi icad edilmir).
Test: `test/features/store/` altında widget testləri (`dealer_directory_screen_test.dart`,
`dealer_detail_screen_test.dart` strukturuna paralel) + repository/data-source unit testləri.

### Cross-cutting

**Task 1.24 — Bildiriş şablonları**
Məqsəd: yeni axının bildirişlərini mövcud `NotificationService` pattern-inə uyğun əlavə etmək.
Stack: Backend.
Qəbul meyarları: `storeApplicationApproved`, `storeApplicationRejected`,
`partListingApproved`, `partListingRejected` bildiriş metodları — hardcoded AZ mətn
(`notification-i18n-deferred` qaydasına uyğun, i18n refaktoru edilmir), mövcud
`importerApplicationApproved` və s. metodların yanına əlavə olunur, eyni imza forması
(`notify(userId, type, payload)`). Metod adları "store" prefiksini saxlayır (yuxarıdakı
"Public/mobil API adlandırması" prinsipi bildirişlərə də tətbiq olunur — istifadəçi-üzü
mətndə "biznes profili" görünməməlidir).
Test: `NotificationServiceTest`-ə yeni metodlar üçün case-lər (mətn məzmunu, hədəf
istifadəçi düzgünlüyü).

---

## Faza 2 — RFQ, rol-əsaslı dəvət və owner-un proses izləmə görünüşü

**Task 2.1 — `PartRequest`, `PartRequestOffer` miqrasiyaları**
Stack: Backend (Flyway). `V101__spare_parts_part_requests.sql`: `part_requests` —
`id`, `buyer_user_id FK`, `category_id FK NULL`, `make/model/generation_id/year NULL`,
`oem_number VARCHAR(80) NULL`, `description VARCHAR(1000) NOT NULL`,
`city VARCHAR(120) NULL` (§7.6 defoltu üçün — hədəfləmə sahəsi),
`status VARCHAR(20) DEFAULT 'OPEN'` (`OPEN|MATCHED|CLOSED`), `created_at`, `updated_at`.
`V102__spare_parts_part_request_offers.sql`: `part_request_offers` — `id`,
`part_request_id FK`, `business_profile_id FK` (**`store_id`-dən dəyişdirilib**),
`part_listing_id FK NULL`, `price NUMERIC(12,2) NULL`,
`message VARCHAR(1000)`, `created_at`. Unique `(part_request_id, business_profile_id)`.
Test: miqrasiya inteqrasiya testi.

**Task 2.2 — RFQ backend axını**
Stack: Backend. `PartRequestService.create/list/offer/close`. `POST /api/part-requests`
(buyer), `GET /api/part-requests?categoryId=&city=` (bütün aktiv mağazalara açıq siyahı —
§7.6 defoltunun "hamı görə bilər" hissəsi), `POST /api/part-requests/{id}/offers` (store
operator, `BusinessProfileOwnershipService` ilə yoxlanış). Bildiriş hədəfləmə: `category_id`
(və `city` uyğunsa) eyni olan aktiv mağaza operatorlarına push (§7.6 defoltunun "targeted
notification" hissəsi) — `NotificationTargetResolver` yeni sinif,
`BusinessProfileRepository.findByTypeAndStatusAndCityIn` + Store-a məxsus kateqoriya
uyğunluğu sorğusu.
Test: `PartRequestServiceTest` (hədəfləmə məntiqi — kateqoriya/şəhər uyğun olmayan mağaza
bildiriş ALMIR, amma siyahıda GÖRÜNÜR), `PartRequestControllerTest`.

**Task 2.3 — Rol-əsaslı dəvət axını (owner telefonla dəvət edir, OWNER/MANAGER/STAFF
təyin edir)**
Stack: Backend. `BusinessProfileOperatorService.invite(businessProfileId, inviterUserId,
phone, role)` — **paylaşılan servis** (`com.cars.businessprofile` paketində, Store bunun
ilk istehlakçısıdır). İcazə matrisi konkret:

| Əməliyyat | OWNER | MANAGER | STAFF |
|---|---|---|---|
| Yeni operator dəvət et | ✅ | ❌ | ❌ |
| Operatoru sil/ləğv et (`revoke`) | ✅ | ❌ | ❌ |
| Elan yarat/redaktə et (özününkü) | ✅ | ✅ | ✅ |
| Başqasının elanını redaktə et | ✅ | ✅ | ❌ |
| Mağaza profilini dəyişdir | ✅ | ✅ | ❌ |
| RFQ-ya cavab ver | ✅ | ✅ | ❌ (mənbə sənəd §4) |
| Mağazanı silə/arxivləşdirə bilər | ✅ | ❌ | ❌ |
| Owner-un proses izləmə görünüşünə (Task 2.9) giriş | ✅ | ❌ | ❌ |

Telefon nömrəsi ilə istifadəçi axtarışı (mövcud OTP/auth axtarışı ilə eyni, dəvət **OTP-only
auth-a uyğun**, ayrıca parol axını yoxdur), tapılmasa "istifadəçi qeydiyyatdan keçməyib"
xətası (mobil/web-də uyğun mesaj). Token-əsaslı dəvət, 7 gün etibarlılıq (mənbə sənəd §4-də
qeyd olunan müddət), `invite_token` unique. Qəbul: `POST /api/store-invites/{token}/accept`
→ `BusinessProfileOperator.status=ACTIVE`, `accepted_at=now()`. Rədd/ləğv:
`POST /api/stores/{storeId}/operators/{id}/revoke` (yalnız OWNER). Backend-də icazə matrisi
`BusinessProfileOwnershipService`-ə `allowedRoles` parametri kimi ötürülür — hər endpoint
yuxarıdakı cədvələ uyğun `Set<Role>` təyin edir (bu, "permission enforcement per role"
tələbinin konkret həyata keçirilməsidir).
Test: `BusinessProfileOperatorServiceTest` (dəvət yaratma/qəbul/vaxtı keçmiş token/OWNER-yalnız
qadağası/MANAGER dəvət edə bilməməsi/STAFF-ın başqasının elanını redaktə edə bilməməsi/
STAFF-ın RFQ-ya cavab verə bilməməsi — icazə matrisinin hər sətri ayrı test case-idir).

**Task 2.4 — Admin: RFQ monitorinqi**
Stack: Admin. `apps/admin/src/modules/partRequests/views/PartRequestsView.tsx` — açıq
sorğular siyahısı, hansı mağazaların cavab verdiyi, status filteri. Route `/part-requests`.
Test: `PartRequestsView.test.tsx`.

**Task 2.5 — Public web: RFQ göndər (alıcı) + cavabla (satıcı)**
Stack: Public web. Alıcı tərəfi: "Tapılmadı?" düyməsi axtarış boş nəticə verəndə
(`PartsSearchView`-in empty-state-inə əlavə, `EmptyState` komponenti + CTA) →
`PartRequestFormView.tsx` (kateqoriya/marka/model/il/OEM/təsvir/şəhər sahələri, hamısı
optional təsvirdən başqa). Satıcı tərəfi: `/dashboard/store/{storeId}/requests` —
gələn RFQ siyahısı (MANAGER+ görür, icazə matrisinə görə STAFF görmür), cavab forması
(qiymət+mesaj, mövcud `PartListing`-dən seç və ya sərbəst təklif).
Test: `PartRequestFormView.test.tsx`, `StoreRequestsView.test.tsx` (STAFF-a RFQ tab-ının
göstərilməməsi/backend 403-ə uyğun UI davranışı).

**Task 2.6 — Public web: operator dəvət/idarəetmə UI-si + workspace switcher**
Stack: Public web. `/dashboard/store/{storeId}/team` — operator siyahısı (rol, status),
"Dəvət et" formu (telefon+rol seçimi, yalnız OWNER görür — Task 2.3 icazə matrisinin
frontend əks-effekti), pending dəvətlərin ləğvi.
Workspace switcher-in `DashboardShell.tsx` header-inə inteqrasiyası da bu tapşırığa
daxildir (account-architecture §3.4, ilk real istehlakçı) — dropdown: `GET /me/workspaces`
nəticəsini göstərir, seçim yeni URL-ə naviqasiya edir.
Test: `StoreTeamView.test.tsx` (rol seçimi, yalnız OWNER-in "Dəvət et" düyməsini görməsi),
`WorkspaceSwitcher.test.tsx`.

**Task 2.7 — Mağaza analitikası**
Stack: Backend + Admin + Public web. Backend: `view_count` artımı (`PartListingDetailView`
açılanda), `GET /api/stores/{storeId}/analytics` (baxış sayı, RFQ cavab dərəcəsi, aktiv
elan sayı). Admin: mövcud `StatisticsView.tsx`-ə mağaza bölməsi əlavəsi. Public: satıcı
dashboard-unda sadə statistika kartları.
Test: `StoreAnalyticsServiceTest`, `StatisticsView.test.tsx` genişlənməsi.

**Task 2.8 — Mobil: mağaza müraciəti + satıcı dashboard-u paritetı**
Stack: Mobile. `business_application_screen.dart` pattern-i üzrə
`store_application_screen.dart`; `dashboard_screen.dart` + `managed_listings_screen.dart`
pattern-i üzrə mağaza operatoru üçün elan yaratma/idarəetmə ekranları
(`listing_form_screen.dart`-ın hissə-elanı versiyası, minimal-sahə forması Task 1.20-nin
mobil qarşılığı). Bu, Faza 1-dəki mobil qərarın ("əvvəlcə yalnız oxu") ikinci mərhələsidir.
Test: `test/features/store/` altında əlavə widget testləri (forma validasiyası, submit
axını).

**Task 2.9 — Owner-un proses izləmə/audit görünüşü — YENİ**
Məqsəd: owner-un tələbi — *"o istifadəçilərə rol ata bilər və hər prosesi görə/nəzarət edə
bilər"*. Owner mağazası altında BAŞ VERƏN HƏR ŞEYİ (hansı operator hansı elanı yaratdı/
dəyişdi, hansı RFQ-ya kim cavab verdi, kim dəvət qəbul etdi/rədd edildi) bir ekranda görməlidir.
Stack: Backend + Public web.
Qəbul meyarları:
- Backend: `GET /api/stores/{storeId}/activity` (yalnız OWNER, `BusinessProfileOwnershipService`
  ilə `allowedRoles={OWNER}`) — `PartListing` (`created_by_user_id`, `updated_at`),
  `PartRequestOffer` (`created_at`, hansı operator), `BusinessProfileOperator` status
  dəyişiklikləri (dəvət göndərildi/qəbul edildi/ləğv edildi) üzərindən aqreqasiya olunmuş,
  xronoloji sıralanmış fəaliyyət siyahısı (`ActivityEntry {type, actorUserId, actorName,
  targetId, summary, occurredAt}`). Faza 2-də **yeni audit-log cədvəli yaradılmır** —
  mövcud `created_by_user_id`/`updated_at`/`accepted_at` sahələrindən oxu-yönümlü aqreqasiya
  kifayətdir (yazma performansına təsir yoxdur); əgər gələcəkdə daha zəngin audit lazım
  olsa, ayrıca `business_profile_activity_log` cədvəli Faza 3-ə saxlanılır.
- Public web: `/dashboard/store/{storeId}/activity` — xronoloji lента (kim/nə/nə vaxt),
  operator üzrə filter (`?actorUserId=`), tip üzrə filter (elan/RFQ/komanda dəyişikliyi).
  Naviqasiyada yalnız OWNER-ə görünür (MANAGER/STAFF bu route-a girsə 403).
Test: `StoreActivityServiceTest` (aqreqasiya düzgünlüyü, MANAGER/STAFF-ın 403 alması),
`StoreActivityView.test.tsx` (filterlər, boş state).

---

## Faza 3 — Fərqləndirici xüsusiyyətlər

**Task 3.1 — VIN-əsaslı axtarış**
Stack: Backend + Public web. Xarici VIN-decode inteqrasiyası tələb edir — ayrıca
qiymətləndirmə/vendor seçimi mənbə sənəddə qeyd olunub, bu tapşırıq YALNIZ inteqrasiya
nöqtəsini planlaşdırır (konkret vendor seçimi bu sənədin əhatəsindən kənardır, ayrıca
ADR/araşdırma tələb edir). Qəbul meyarı: `Car.vin` sahəsinin `PartListing` axtarışına necə
bağlanacağının dizaynı (VIN → marka/model/il decode → mövcud fitment axtarışına ötürülür).

**Task 3.2 — Mağaza reytinq/rəy sistemi**
Stack: Backend + Public web + Mobile. Yeni `StoreReview` cədvəli (`business_profile_id`,
`reviewer_user_id`, `rating 1-5`, `comment`, moderasiya statusu — mövcud `report`
modulunun review-moderasiya pattern-i ilə).

**Task 3.3 — Toplu qiymət siyahısı yükləmə (CSV/Excel)**
Stack: Backend + Public web. `POST /api/stores/{storeId}/part-listings/bulk-import`
(CSV parse, sətir-səviyyəli validasiya xətaları, hamısı `PENDING_REVIEW` statusu ilə
yaranır — moderasiya axını dəyişmir).

**Task 3.4 — "Etibarlı" nişanı (admin-only, gələcək faza) — AYDINLAŞDIRILDI**
> Bu tapşırıq əvvəlki versiyada şərti dillə yazılmışdı ("əgər sahib bunu da istəmirsə...").
> Owner bunu 2026-09-29 tarixli tələblərdə **birbaşa təsdiqləyib**: *"gələcəkdə admin
> tərəfindən 'Etibarlı' işarəsi qoyula bilər"* — bu artıq şərti deyil, qəti gələcək-faza
> tapşırığıdır, İNDİ TİKİLMİR.

Stack: Backend + Admin + Public web.
Qəbul meyarları (yalnız Faza 3-də icra olunacaq):
- Backend sahəsi (`business_profiles.verified`) artıq Faza 1-də sxemdə mövcuddur (Task 1.1)
  və Faza 1-də admin sadə checkbox ilə dəyişə bilir (Task 1.15) — Faza 3-ün əlavə etdiyi
  YALNIZ: (a) ictimai tərəfdə "Etibarlı" nişanının/ikonasının `StoreCard.tsx`/
  `StoreDetailView.tsx`-də render edilməsi (Task 1.21/1.22-yə əlavə), (b) admin panelində
  `verified` dəyişikliyi üçün bir səbəb/qeyd sahəsi (audit üçün, `DealerVerificationRequest`-in
  tam təkrarı DEYİL — sadəcə "kim, nə vaxt, niyə" izi).
- **Bu, admin-only bayrağdır — istifadəçi özü tələb edə bilmir, "müraciət" axını yoxdur**
  (Emex/Exist-də olan tərəfdaş-müsabiqəsi modelindən fərqli, sadə admin qərarıdır).
- **Aydın fərq:** bu, `project-trusted-seller-badge.md` layihəsindən (2026-09-18 tarixdə
  CANCELLED edilmiş, ictimai/bütün-satıcılara-aid "trusted seller" nişanı) TAMAMILƏ
  fərqli, ayrıca konsepdir — o layihə hələ də ləğv olunmuş vəziyyətdə qalır, bu tapşırıq onu
  DİRÇƏLTMİR. Bu, yalnız Mağaza (business_profiles) vertikalına aid, admin-only, dar-əhatəli
  bir bayraqdır.
Test: `StoreCard.test.tsx`/`StoreDetailView.test.tsx` (`verified=true` üçün nişan render-i),
`BusinessProfilesView.test.tsx` genişlənməsi (səbəb sahəsi).

**Task 3.5 — Mobil: Faza 2/3 qalıqlarının tamamlanması**
Stack: Mobile. RFQ, analitika, komanda idarəetməsi VƏ owner-un proses izləmə görünüşünün
(Task 2.9) mobil paritetı (əgər Faza 2-də mobilə daxil edilməyibsə).

**Task 3.6 — Monetizasiya qiymətləndirməsi (bloklamır)**
Stack: Cross-cutting (məhsul qərarı). §7.3 defoltu "Faza 1-3 pulsuzdur" idi — bu tapşırıq
yalnız gələcək qiymətləndirmə üçün yer saxlayır (elan limiti/premium yerləşdirmə), Faza 1/2/3
implementasiyasını BLOKLAMIR, sahibin ayrıca "bəli, indi pullu edək" qərarı olmadan
başlanmır.

---

## Ümumi say

- **Faza 1:** 24 Task (əvvəlki versiya: 22), ~105 Subtask/qəbul-meyarı sətri (DB 5, Backend 8,
  Admin 4, Public web 5, Mobile 1, Cross-cutting 1).
- **Faza 2:** 9 Task (əvvəlki versiya: 8), ~42 Subtask/qəbul-meyarı sətri — YENİ: Task 2.9
  (owner-un proses izləmə/audit görünüşü), Task 2.3-ün icazə matrisi konkretləşdirildi.
- **Faza 3:** 6 Task (dəyişməyib — daha az qranulyar, fərqləndirici xüsusiyyətlər, hələ
  araşdırma səviyyəsində qalır), Task 3.4 (Etibarlı nişanı) məzmunca aydınlaşdırıldı.
- **Cəmi: 39 Task** (əvvəlki versiya: 36), ~145+ konkret qəbul-meyarı/subtask sətri.

Hər Task-ın test tələbi öz qəbul meyarları daxilində qeyd olunub (ayrıca "Testing" Faza-sı
yoxdur — `strict-test-coverage` qaydasına görə test yazmaq həmin PR-ın öz qəbul şərtidir,
sonradan əlavə edilən ayrı iş deyil).

**Data modeli təsdiqi:** bu sənədin bütün DB/Backend/Admin tapşırıqları indi
`multi-business-account-architecture-2026-09-28.md`-nin **§7**-də təsvir olunan paylaşılan
`business_profiles` (`type='STORE'`) + `business_profile_operators` modelinə uyğundur —
müstəqil `Store`/`StoreOperator` cədvəl cütü tapşırıq bölgüsündə artıq mövcud DEYİL.
