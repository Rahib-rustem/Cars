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
| **Store status state machine** (mənbə sənəd §2.2/§3.2-dəki köhnə `DRAFT→PENDING_REVIEW→ACTIVE` təklifini DƏYİŞİR, indi `business_profiles.status`-a aiddir) | `business_profiles` sətri yalnız admin təsdiqindən SONRA yaranır (birbaşa `ACTIVE`), profil hər zaman redaktə oluna bilər. Müraciətin öz statusu (`BusinessProfileApplication.status`: `PENDING/APPROVED/REJECTED`) ayrı, paylaşılan cədvəldə saxlanılır. **Tam vəziyyət qrafı (DÜZƏLİŞ, 2026-09-29 audit — əvvəlki versiyada yalnız keçidlər yazılmışdı, "kim tetikləyir"/"rədd sonrası nə olur" boşluğu var idi):** `business_profile_applications.status`: `PENDING --[admin approve]--> APPROVED` (yalnız `business_profiles.*` icazəsi olan admin), `PENDING --[admin reject + səbəb min 10 simvol]--> REJECTED` (eyni admin), `APPROVED`/`REJECTED` **son (terminal) statuslardır** — geri `PENDING`-ə qayıtma yoxdur. **Rədd sonrası təkrar müraciət: COOLDOWN YOXDUR** — istifadəçi `REJECTED` müraciətindən dərhal sonra yeni `POST /api/store-applications` göndərə bilər (partial unique index yalnız `PENDING` statusa aiddir, `REJECTED` sətri bloklamır) — bu, mövcud `BusinessApplicationService.submit()`-in də cooldown mexanizmi olmayan davranışı ilə **paritetdir** (kod oxundu, təsdiqləndi: `Dealer` axınında da cooldown yoxdur). `business_profiles.status`: `ACTIVE --[admin suspend + səbəb]--> SUSPENDED --[admin reactivate]--> ACTIVE`, `ACTIVE/SUSPENDED --[admin archive]--> ARCHIVED` (**terminal**, bax Task 1.7-yə əlavə olunan `suspend`/`reactivate`/`archive` endpoint-ləri) — bu keçidlər YALNIZ admin tərəfindən (`business_profiles.update`/`.delete`), operator/OWNER tərəfindən DEYİL (OWNER öz mağazasını "deaktiv edə" bilmir, bu, admin-only nəzarətdir — mövcud `Dealer.verified`/`DEALER_DISABLED` presedenti ilə eyni). | V89 miqrasiyası (`V89__salon_single_stage_activate.sql`) artıq Dealer axınını İKİ-mərhələdən BİR-mərhələyə keçirib. account-architecture §7.2 bunu bütün yeni vertikallara ümumiləşdirir — köhnə pattern-i kopyalamamaq üçün saxlanılır |
| **1 istifadəçi = 1 aktiv mağaza (Faza 1)** — **DÜZƏLDİLDİ (2026-09-29 audit, TƏSDİQLƏNDİ paralel audit ilə commit `61d0d26a`-da): DB-səviyyəli, tətbiq-səviyyəli DEYİL** | `multi-business-account-architecture-2026-09-28.md` §7.7-nin **canonical** qərarına uyğunlaşdırıldı (əvvəlki versiya bunu səhvən "tətbiq-səviyyəli" adlandırmışdı — canonical sənədin özü bu ziddiyyəti `61d0d26a`-da açıq şəkildə qeyd edib: "spare-parts branch-i... bu qaydanı yalnız tətbiq-səviyyəli yoxlama kimi planlaşdırıb... Həll: bu sənəd qalib gəlir" — indi düzəldilir, canonical mətnlə HƏRFİ eynidir). Bunun üçün `business_profile_operators`-a **denormallaşdırılmış** `business_profile_type VARCHAR(20) NOT NULL` sütunu əlavə olunur (Task 1.1/`V95` miqrasiyasında, bax aşağıda düzəliş), sətir yaradılanda `business_profiles.type`-dan surətlənir (dəyişməz — profil tipi heç vaxt dəyişmir, sinxron itkisi riski yoxdur, `UPDATE` edilmir). DB-səviyyəli qismən unique indeks (**canonical DDL-lə HƏRFİ eyni**, `AND status = 'ACTIVE'` daxil — REVOKED olmuş keçmiş OWNER limitə daxil edilmir, offboard olub yeni profil aça bilməlidir):
```sql
CREATE UNIQUE INDEX idx_bp_operators_one_owner_per_type
    ON business_profile_operators (user_id, business_profile_type)
    WHERE role = 'OWNER' AND status = 'ACTIVE';
```
Tətbiq qatında (`BusinessProfileApplicationService.submit`) **əlavə olaraq** dost-istifadəçi mesajı üçün eyni yoxlama əvvəlcədən aparılır (409 `USER_ALREADY_OWNS_PROFILE`, DB constraint-ə çatmadan) — bu, UX üçündür, DB indeksi əsl məcburi sərhəddir (backstop). | account-architecture §7.7-nin hərfi tələbidir — sxem-səviyyəli məhdudiyyət olmadan iki paralel admin-approve sorğusu race condition ilə eyni istifadəçiyə 2 mağaza OWNER-liyi verə bilər (tətbiq-səviyyəli yoxlama tək-instance deyil, produksiyada bir neçə backend instansı paralel işləyə bilər) |
| **`PartListing.category_id`** (mənbə sənədin sxemində YOX idi) | `PartListing`-ə birbaşa, MƏCBURİ `category_id` FK əlavə olunur — `part_id` (sərbəst hissə üçün) `NULL` olsa belə kateqoriya həmişə var | Mənbə sənəddə kateqoriya yalnız `Part` üzərindən gəlirdi, amma `PartListing.part_id` nullable-dır ("sərbəst hissə") — bu halda kateqoriya filteri işləməzdi. MVP-nin əsas tələbi olan "kateqoriya + marka/model/il" axtarışı bunsuz mümkün deyil. **Dəyişməyib** |
| **Public/mobil API adlandırması "Store"da qalır** (YENİ qeyd — bu revizyada aydınlaşdırıldı) | Backend persistensiya qatı (`business_profiles`) paylaşılsa da, ictimai/seller-facing endpoint-lər (`POST /api/store-applications`, `GET /api/stores`, `GET /api/stores/{slug}`, `/dashboard/store/{storeId}/...`) öz "store" adlandırmasını SAXLAYIR — daxildə `type='STORE'` filterli `business_profiles` sorğulayan nazik fasad (facade) servisdir. Admin tərəfdə isə (əvvəlki sətrə bax) paylaşılan adlandırma (`business-profile-applications?type=STORE`) istifadə olunur | İctimai kontrakt (SEO URL-ləri, mobil API, `/magazalar`) təmiz "mağaza" konsepti kimi qalmalıdır — istifadəçiyə "biznes profili" termini göstərmək lazım deyil, bu, daxili memarlıq detalıdır; admin isə birdən çox vertikalı idarə etdiyi üçün paylaşılan terminologiya onun üçün faydalıdır |
| **Mobil Faza 1/2 bölgüsü** | Faza 1 mobil: yalnız **oxu-yönümlü** `/magazalar` analoqu (mağaza kataloqu + detal, `dealer_directory`/`dealer_detail` pattern-inin klonu). Mağaza müraciəti forması + satıcı dashboard-u (elan yarat/idarə et) mobildə **Faza 2**-yə saxlanılır | Mobil app-da `dealer/`, `business/`, `dashboard/`, `salon/`, `listings/` feature-ləri artıq TAM mövcuddur — texniki maneə yoxdur, amma iş yükünü Faza 1-də minimuma endirmək üçün alıcı-tərəfi əvvəlcə, satıcı-tərəfi bir faza sonra veriləcək. **Dəyişməyib** |
| **Admin icazə açarları** | Paylaşılan qat üçün `business_profiles.read/create/update/delete` (Store/Usta/İcarə hamısı üçün ortaq, `type` parametri ilə scope olunur), Store-a məxsus domen üçün `part_listings.read/moderate`, `part_categories.manage`, `part_requests.read` — mövcud `module.action` konvensiyası (`V7__admin_permissions.sql`) təkrarlanır | Paylaşılan cədvəl paylaşılan icazə açarı deməkdir — əks halda hər vertikal öz `stores.*`/`mechanics.*`/`rentals.*` açarını yaradıb eyni CRUD-u 3 dəfə modelləşdirərdi |
| **Miqrasiya nömrələnməsi (2026-09-29 YENİDƏN YOXLANDI, bu audit zamanı; sıra `research/account-architecture`-ın canonical DDL-i ilə (commit `61d0d26a`) UYĞUNLAŞDIRILDI)** | `dev`-in son miqrasiyası artıq `V93__search_pg_trgm.sql`-dir (`V91` DEYİL — `dev` bu sənədin əvvəlki versiyası yazılandan bəri 2 miqrasiya irəliləyib: `V92__listing_report_reason_and_dedup.sql`, `V93__search_pg_trgm.sql`). Aşağıdakı bütün tapşırıqlar buna görə **`V94`-dən başlayaraq yenidən nömrələnib**: `V94` `business_profiles`, `V95` `business_profile_operators`, `V96` `business_profile_applications` — **bu 3 nömrə canonical sənədin öz DDL nümunələri ilə HƏRFİ eynidir** (canonical da paralel olaraq eyni `dev`-tip drift-ini tapıb V94-dən başlamışdır) —, `V97` `store_profiles` (Store-a məxsus genişləndirmə, canonical-ın 3 paylaşılan cədvəlindən SONRA, canonical-ın "core 3 cədvəl ardıcıl, vertikal-spesifik genişləndirmə sonra" sırasına uyğun — əvvəlki audit keçidində səhvən `V96`-da, `business_profile_applications`-dan ƏVVƏL yerləşdirilmişdi, indi düzəldilib), `V98`(+`V98b`) `part_categories`, `V99` `parts`, `V100` `part_listings`, `V101` `part_fitments`, `V102` `admin_permissions` (Faza 1); `V103` `part_requests`, `V104` `part_request_offers` (Faza 2). İcraya başlamazdan əvvəl `ls backend/src/main/resources/db/migration \| sort -V \| tail` ilə **yenə yenidən yoxlanmalı** (bu, hər audit dövründə təkrarlanan addımdır, birdəfəlik deyil) və irəliləmişsə ardıcıllıqla sürüşdürülməlidir. | `dev` fasiləsiz irəliləyir — nömrə konflikti Flyway-i sındırar. |
| **⚠️ Cross-branch miqrasiya nömrəsi toqquşması (2026-09-29 audit tapıntısı)** | Bu sənədlə **paralel yazılan 2 digər tədqiqat sənədi eyni V-nömrə aralığını iddia edir**: `research/car-rental-marketplace` branch-i `docs/planning/car-rental-marketplace-tasks.md`-də `V92__rental_listings.sql`, `V93__business_profiles.sql`, `V94__rental_applications.sql`, `V95__rental_inquiries.sql` iddia edir; `research/mechanics-marketplace` branch-i `docs/research/mechanics-marketplace-tasks-2026-09-28.md`-də `V92`–`V99` aralığını (bu sənədin əvvəlki `V92`-dən başlayan nömrələməsi ilə demək olar bir-birinin **eyni**) iddia edir. **Hər üç sənəd də öz daxilində "icra zamanı `dev`-i yenidən yoxla" xəbərdarlığı yazıb, amma heç biri digər İKİ sənədin də eyni aralığı iddia etdiyini bilmir** — bu, tək bir audit keçidində görünən məlumatdır. **Nəticə:** bu üç vertikaldan hansı birinci `dev`-ə birləşərsə (bax aşağıdakı "Paylaşılan infrastruktur mülkiyyəti" sətri və `multi-business-account-architecture-2026-09-28.md` §7.8 — sahibin qərarı ilə Mağaza (bu sənəd) BİRİNCİ icra olunacaq), **öz V-nömrələrini `dev`-in O ANKI son nömrəsinə görə tapşırıq mətnini YENİDƏN YAZMADAN, sadəcə fayl adında düzəldərək** commit etməlidir; sonra icra olunan hər növbəti vertikal sənədi öz V-nömrələrini YENİDƏN sürüşdürməlidir (rental və mechanics sənədləri bu audit-in əhatəsində deyil, buradan YALNIZ xəbərdarlıq kimi qeyd olunur — həmin sənədlərin özləri bu auditdə düzəldilmir). Bu, 3 paralel `research/*` branch planlaşdırma sənədinin strukturel riskidir, bu tapşırığa məxsus bir səhv deyil. | Growth: sənədlər müstəqil yazılıb, `dev`-in canlı vəziyyətini paylaşmır — yalnız kod-səviyyəli inteqrasiya zamanı (Flyway `checksum`/`version` toqquşması) üzə çıxardı, indi sənəd-səviyyəsində qabaqcadan flaglanır. |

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
- `V94__business_profiles.sql`: cədvəl `business_profiles` — `id BIGSERIAL PK`,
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
- `V95__business_profile_operators.sql`: cədvəl `business_profile_operators` —
  `id BIGSERIAL PK`, `business_profile_id BIGINT NOT NULL REFERENCES business_profiles(id) ON DELETE CASCADE`,
  `business_profile_type VARCHAR(20) NOT NULL` (**DÜZƏLİŞ, 2026-09-29 audit** —
  `business_profiles.type`-dan tətbiq qatında yazma zamanı denormallaşdırılır, heç vaxt ayrıca
  UPDATE edilmir: profil tipi yaradıldıqdan sonra dəyişməz olduğu üçün sinxron itkisi riski
  yoxdur; bu sütun OLMADAN "1 istifadəçi = 1 mağaza (type-a görə)" qaydası DB-səviyyəli unique
  indekslə ifadə edilə bilməzdi, çünki `business_profile_operators`-ın özündə `type` yoxdur,
  yalnız `business_profiles` join-u ilə əlçatandır — Postgres unique index join üzərində işləmir),
  `user_id BIGINT NOT NULL REFERENCES users(id)`, `role VARCHAR(20) NOT NULL`
  (`OWNER|MANAGER|STAFF`), `status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'`
  (`ACTIVE|INVITED|REVOKED`), `invited_by BIGINT REFERENCES users(id)`,
  `invite_token VARCHAR(100) UNIQUE`, `invited_at TIMESTAMP`, `invite_expires_at TIMESTAMP`,
  `accepted_at TIMESTAMP`, `created_at`, `updated_at`. Unique `(business_profile_id, user_id)`.
  **Yeni, DÜZƏLİŞ (canonical `multi-business-account-architecture-2026-09-28.md` §7.7-yə
  uyğunlaşdırma):** qismən unique indeks
  `CREATE UNIQUE INDEX idx_bp_operators_one_owner_per_type ON business_profile_operators(user_id, business_profile_type) WHERE role = 'OWNER' AND status = 'ACTIVE'`
  (`status = 'ACTIVE'` şərti canonical DDL-in hərfi hissəsidir — REVOKED olmuş keçmiş OWNER
  limitə daxil edilmir, offboard olub yeni profil aça bilməlidir)
  — bir istifadəçi eyni `type`-dan ən çox 1 mağazada (Usta/İcarə gələndə: ən çox 1 profil hər
  `type`-dan) OWNER ola bilər, DB bunu məcbur edir (yalnız tətbiq-səviyyəli yoxlama deyil — bax
  "Əlavə fərziyyələr" cədvəlindəki düzəliş). MANAGER/STAFF rollarına bu indeks tətbiq olunmur
  (eyni istifadəçi çoxlu mağazada MANAGER/STAFF ola bilər, məhdudiyyətsiz). İndeks
  `idx_bp_operators_user_id` (workspace siyahısı sorğusu üçün),
  `idx_bp_operators_business_profile_id`. Faza 1-də yalnız `role='OWNER'` sətirləri yazılır
  (`invite_*` sahələri Faza 2-yə qədər NULL qalır, amma sxem indi qurulur ki, Faza 2-də yeni
  miqrasiya lazım olmasın).
- `V97__store_profiles.sql`: cədvəl `store_profiles` — `business_profile_id BIGINT PRIMARY KEY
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
- `V96__business_profile_applications.sql`: cədvəl `business_profile_applications` —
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
- `V98__spare_parts_categories.sql`: cədvəl `part_categories` —
  `id BIGSERIAL PK`, `parent_id BIGINT REFERENCES part_categories(id)`,
  `name_az VARCHAR(150) NOT NULL`, `name_en VARCHAR(150)`, `name_ru VARCHAR(150)`,
  `slug VARCHAR(170) NOT NULL UNIQUE`, `icon VARCHAR(60)`,
  `sort_order INTEGER NOT NULL DEFAULT 0`, `active BOOLEAN NOT NULL DEFAULT true`,
  `created_at`, `updated_at`. İndeks `idx_part_categories_parent_id`.
- Eyni miqrasiyada (və ya `V98b`) turbo.az-ın alt-kateqoriya siyahısından (mənbə sənəd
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
- `V99__spare_parts_parts.sql`: cədvəl `parts` — `id BIGSERIAL PK`,
  `category_id BIGINT NOT NULL REFERENCES part_categories(id)`,
  `name VARCHAR(200) NOT NULL`, `oem_number VARCHAR(80)`, `brand VARCHAR(120)`,
  `description VARCHAR(2000)`, `created_at`, `updated_at`.
  İndekslər: `idx_parts_oem_number`, `idx_parts_category_id`.
- `V100__spare_parts_part_listings.sql`: cədvəl `part_listings` — `id BIGSERIAL PK`,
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
- `V101__spare_parts_part_fitments.sql`: cədvəl `part_fitments` — `id BIGSERIAL PK`,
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
Qəbul meyarları: `V102__business_profiles_admin_permissions.sql` — `admin_permissions`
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
- `com.cars.businessprofile.BusinessProfileOperator` (**`businessProfileType` sahəsi daxildir**
  — bax Task 1.1-ə DÜZƏLİŞ, `@PrePersist`-də `businessProfile.getType()`-dan avtomatik
  doldurulur, entity səviyyəsində `@Column(updatable = false)` — heç vaxt dəyişmir),
  `BusinessProfileType`, `BusinessProfileStatus`, `BusinessProfileOperatorRole`,
  `BusinessProfileOperatorStatus` enum-ları.
- `BusinessProfileRepository` (`findByIdAndType`, `findByType`),
  `BusinessProfileOperatorRepository` (`existsByUserIdAndBusinessProfileIdAndStatus`,
  `existsByUserIdAndBusinessProfileTypeAndRoleAndStatus` — `idx_bp_operators_one_owner_per_type`
  DB indeksinin tətbiq-qatı ilkin yoxlaması üçün istifadə olunur,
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
  `business_profile_operators(role=OWNER, status=ACTIVE, user_id=applicant,
  business_profile_type=type)` yaradır (**`business_profile_type` sahəsi məcburi doldurulur** —
  bax Task 1.1-dəki denormalizasiya düzəlişi, DB unique indeksi bunsuz işləməz) →
  `storeApplicationApproved` bildirişi göndərir. Əgər DB unique indeksi (`idx_bp_operators_one_owner_per_type`)
  bu insert-i rədd edərsə (nadir race-condition halı — tətbiq-səviyyəli ilkin yoxlama keçib, amma
  paralel sorğu araya girib), `approve()` 409 `USER_ALREADY_OWNS_PROFILE` ilə transaction-u geri
  qaytarır, müraciət `PENDING` qalır, admin təkrar cəhd edə bilər (əl ilə həll — bu, saniyələr
  səviyyəsində, çox nadir bir race-window-dur, avtomatik retry tələb etmir).
- `reject(applicationId, adminId, reason)`: min 10 simvol səbəb məcburidir (mənbə sənəd
  §3.2 presedenti), `storeApplicationRejected` bildirişi.
- Seller-facing endpoint-lər (**"store" adlandırması saxlanılır** — bax "Public/mobil API
  adlandırması" fərziyyəsi), **dəqiq status kodları (DÜZƏLİŞ, 2026-09-29 audit — əvvəlki
  versiyada yalnız endpoint adı var idi, nəticə kodları yox idi):**
  - `POST /api/store-applications` — body `{storeName: string, storeType: enum, voen?: string,
    categoryIds?: number[], city?: string, address?: string, whatsapp?: string, logoUrl?: string,
    coverPhotoUrl?: string, description?: string}`. **201** (body: `BusinessProfileApplicationResponse`
    — `{id, status: "PENDING", storeName, storeType, createdAt}`) uğurda; **400** `VALIDATION_ERROR`
    (sahə formatı səhvdirsə, bax aşağıdakı validasiya); **401** auth yoxdursa; **409**
    `APPLICATION_ALREADY_PENDING` (eyni istifadəçinin artıq `PENDING` müraciəti varsa) və ya
    **409** `USER_ALREADY_OWNS_PROFILE` (istifadəçi artıq bu `type`-da OWNER-dirsə).
  - `GET /api/store-applications/me` — **200** (body: `BusinessProfileApplicationResponse` və ya
    `null` — heç vaxt müraciət etməyibsə boş body, `200` qalır, admin panel-dəki "boş state"
    pattern-i ilə eyni, 404 ATILMIR); **401** auth yoxdursa.
- Admin endpoint-ləri (**paylaşılan adlandırma**), **dəqiq status kodları:**
  - `GET /api/admin/business-profile-applications?type=STORE&status=&page=&size=` — **200**
    (səhifələnmiş `BusinessProfileApplicationSummaryResponse[]`); **403** `business_profiles.read`
    icazəsi yoxdursa.
  - `POST /api/admin/business-profile-applications/{id}/approve` (`business_profiles.create`)
    — **200** (`BusinessProfileResponse` — yeni yaradılan `business_profiles` sətri); **404**
    `id` tapılmasa; **403** icazə yoxdursa; **409** `APPLICATION_NOT_PENDING` (artıq
    APPROVED/REJECTED statusdadırsa — idempotent deyil, təkrar approve xəta atır).
  - `POST /api/admin/business-profile-applications/{id}/reject` (`business_profiles.create`)
    — body `{reason: string}` (min 10 simvol, `VALIDATION_ERROR` 400 əks halda) — **200**;
    **404**; **403**; **409** `APPLICATION_NOT_PENDING`.
  - **YENİ (2026-09-29 audit — əvvəlki versiyada bu endpoint-lər YOX idi, halbuki Task 1.5
    `business_profiles.update`/`.delete` icazələrini seed edir, bu icazələrin istifadə
    ediləcəyi heç bir endpoint yox idi — real "boş icazə" boşluğu):** admin status idarəetməsi
    — `POST /api/admin/business-profiles/{id}/suspend` (`business_profiles.update`, body
    `{reason: string}` min 10 simvol) → `status=SUSPENDED`, elanları axtarışdan gizlədir (bax
    Task 1.11-ə əlavə edilmiş join-filter düzəlişi) amma DB-də saxlanılır, **200**/**404**/**403**/
    **409** (`status` artıq `SUSPENDED`/`ARCHIVED`-dırsa); `POST /api/admin/business-profiles/{id}/reactivate`
    (`business_profiles.update`) → `status=ACTIVE`, eyni kod dəsti; `POST /api/admin/business-profiles/{id}/archive`
    (`business_profiles.delete` — bu, "delete" adlandırılsa da HƏMİŞƏ **soft-delete**dir, sətir
    DB-dən silinmir, `status=ARCHIVED` olur — Faza 1-də HEÇ bir hard-delete endpoint-i YOXDUR,
    çünki `part_listings`/`part_fitments` FK cascade-i geri dönməzdir və bu, "asan səhv" riski
    yaradar) → eyni kod dəsti, əlavə olaraq bütün bu mağazanın `ACTIVE` `part_listings`-lərini
    `ARCHIVED`-a keçirir (bulk UPDATE, eyni tranzaksiyada — arxivlənmiş mağazanın "asılı" aktiv
    elanı qalmır).
- Validasiya: `storeName` 2–200 simvol, `storeType` enum-dan (məcburi — tək seçimli düymə,
  sürtünmə yaratmır), `applicantName`/`phone` hesabdan avtomatik (istifadəçi əl ilə
  doldurmur), `voen` optional 10 rəqəm, `description` maks 500, `categoryIds` **optional**
  (bax "Qeydiyyat üçün məcburi sahələr" fərziyyəsi — əvvəlki versiyada minimum 1 tələb
  olunurdu, indi tamamilə optional).
Test: `BusinessProfileApplicationServiceTest` (submit/approve/reject/dublikat rədd/limit
rədd, `type=STORE` filtri, təkrar approve 409), `StoreApplicationControllerTest` (MockMvc, hər
endpoint üçün 200/400/401/403/409 halları), `AdminBusinessProfileApplicationControllerTest`
(icazəsiz admin → 403, `type` filtrinin düzgün işləməsi), `AdminBusinessProfileStatusControllerTest`
(suspend/reactivate/archive → 200/404/403/409, archive-in `part_listings`-i kaskad
arxivləşdirdiyinin təsdiqi, suspend-in axtarışdan gizlətdiyinin inteqrasiya testi).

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
- **Qəbul edilən format (DÜZƏLİŞ, 2026-09-29 audit — əvvəlki versiyada göstərilməmişdi):**
  `ListingMediaLimits` ilə **eyni** 3 format, dəyişməz — `image/jpeg`, `image/png`, `image/webp`
  (mövcud `com.cars.media.MediaMagicBytes` ilə magic-byte sniffing, uzantıya etibar edilmir,
  eyni mexanizm hissə fotosuna da tətbiq olunur — ayrıca format siyahısı icad edilmir, çünki
  bu, fayl-təhlükəsizliyi qatıdır, domen-spesifik deyil).
- Mövcud media upload/validasiya axınının (`MediaImageQualityProbe`, `MediaImageProbe`,
  `MediaMagicBytes` və s.) bu limitlərlə parametrləşdirilə bilən şəkildə çağırılması —
  **mövcud avtomobil elanı kod yolu dəyişdirilmədən**, yeni bir overload/strategy əlavə
  olunur (konkret imza: `MediaImageQualityProbe.validate(MultipartFile file, MediaLimitsProfile limits)`
  kimi bir `MediaLimitsProfile` interfeys/record-u — `ListingMediaLimits`-in statik sahələrini
  və `PartListingMediaLimits`-in statik sahələrini eyni şəkildə təmsil edir, mövcud çağırış
  yerləri `MediaLimitsProfile.LISTING` defolt dəyərini alır, dəyişməz qalır).
- Validasiya xəta kodları (mövcud `ErrorCode` konvensiyasına uyğun, elan validasiyası ilə eyni
  HTTP 400 şablonu): `PART_LISTING_PHOTO_REQUIRED` (0 şəkil), `PART_LISTING_TOO_MANY_PHOTOS`
  (9+ şəkil), `PART_LISTING_PHOTO_TOO_SMALL` (kənar < 480px), `PART_LISTING_PHOTO_TOO_LARGE_FILE`
  (> 8MB), `PART_LISTING_PHOTO_UNSUPPORTED_FORMAT` (JPEG/PNG/WebP xaricində).
Test: `PartListingMediaLimitsTest` (sərhəd dəyərləri: 0 şəkil rədd, 9-cu şəkil rədd, 479px
kənar rədd, 480px kənar qəbul, dəstəklənməyən format (məs. GIF/SVG) rədd), mövcud
`ListingMediaLimits`-in TEST NƏTİCƏLƏRİNİN dəyişmədiyini təsdiqləyən reqressiya testi (bu
sinfin toxunulmadığını sübut etmək üçün).

**Task 1.11 — İctimai axtarış/filter endpoint-i**
Məqsəd: kateqoriya + marka/model/il + OEM nömrəsi ilə kaskad axtarış.
Stack: Backend.
Qəbul meyarları:
- `GET /api/part-listings/search?categoryId=&make=&model=&generationId=&year=&oemNumber=&storeId=&page=&size=`
  — yalnız `part_listings.status='ACTIVE'` **VƏ `business_profiles.status='ACTIVE'`** (join
  filteri — **DÜZƏLİŞ, 2026-09-29 audit**: əvvəlki versiyada yalnız `part_listings.status`
  yoxlanılırdı, bu, `business_profiles.status` `SUSPENDED`/`ARCHIVED`-a keçəndə (bax aşağıdakı
  Task 1.15-ə əlavə) həmin mağazanın elanlarının axtarışda görünməyə davam etməsi kimi
  correctness bug-ı yaradardı) elanlar, `PartFitment` join-u ilə marka/model/il filteri
  (`year BETWEEN year_from AND year_to` VƏ YA `fitment_universal=true`) — fitment sətri
  olmayan, `fitmentUniversal=false` elanlar marka/model filteri veriləndə nəticədən çıxır,
  amma marka/model filteri VERİLMƏYƏNDƏ (yalnız kateqoriya/OEM axtarışı) görünməyə davam
  edir. `page` defolt `0`, `size` defolt `24`, maks `size=100` (100-dən böyük sorğu 400
  `INVALID_PAGE_SIZE` qaytarır — mövcud `Car` axtarışı ilə eyni səhifələmə konvensiyası).
  Sıralama defolt `bumped_at DESC NULLS LAST, created_at DESC` (mövcud `Car` axtarışının
  "bump" sıralama konvensiyası ilə eyni).
- Cavab: səhifələnmiş `PartListingSummaryResponse[]` (id, title, price, currency, photos[0],
  storeId, storeName, storeSlug, condition, city) `Page<T>` zərfində (`content`, `totalElements`,
  `totalPages`, `number`, `size` — Spring `Page` defolt JSON serializasiyası, mövcud `Car`
  siyahı endpoint-ləri ilə eyni format).
- `GET /api/part-listings/{id}` — tam detal (`PartListingDetailResponse`: bütün sahələr +
  `fitments[]` + mağaza kartı sahələri). `status != ACTIVE` olan elana anonim/başqa istifadəçi
  müraciət etsə **404** `PART_LISTING_NOT_FOUND` (403 yox — mövcud "gizli elan → 404" konvensiyası,
  elanın mövcudluğunu sızdırmır); elanın öz OWNER/MANAGER/STAFF-ı isə statusundan asılı olmayaraq
  görə bilir (`Authorization` başlığı ilə, `BusinessProfileOwnershipService` yoxlaması) — bu, öz
  `PENDING_REVIEW`/`REJECTED` elanını dashboard-da önizləmək üçün lazımdır.
Test: `PartListingSearchServiceTest` (hər filter kombinasiyası, boş nəticə, səhifələmə,
fitment-siz elanın marka/model filterinə düşməməsi amma kateqoriya axtarışında görünməsi,
`SUSPENDED`/`ARCHIVED` mağazanın elanlarının axtarışdan tamamilə çıxması), `PartListingControllerTest`
(public görünürlük — `PENDING_REVIEW` elan axtarışda görünməməli, öz sahibinə 200 amma kənar
istifadəçiyə 404 qaytarması).

**Task 1.12 — Admin moderasiya endpoint-ləri**
Məqsəd: hissə elanı moderasiya növbəsi backend-i.
Stack: Backend.
Qəbul meyarları:
- `GET /api/admin/part-listings?status=PENDING_REVIEW` (`part_listings.read`).
- `POST /api/admin/part-listings/{id}/approve` (`part_listings.moderate`) → `status=ACTIVE`,
  `partListingApproved(userId, partListingId, title, storeId)` bildirişi elanı yaradan
  istifadəçiyə (bax Task 1.24).
- `POST /api/admin/part-listings/{id}/reject` (`part_listings.moderate`, səbəb məcburi
  min 10 simvol) → `status=REJECTED`, `partListingRejected(userId, partListingId, title, storeId, reason)`
  bildirişi elanı yaradan istifadəçiyə (`created_by_user_id`, bax Task 1.24-ün dəqiq imzası).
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
üçün `storeType`), şəhər, status badge (`ACTIVE`=yaşıl, `SUSPENDED`=narıncı, `ARCHIVED`=boz),
əməliyyat sayı), axtarış (ad üzrə, debounce 300ms), filtrlər: status (Hamısı/Aktiv/Dayandırılmış/
Arxivlənmiş) + şəhər (mövcud şəhər siyahısından select) + `storeType` (5 seçim), sıralama
(ad A-Z/Z-A, yaradılma tarixi yeni-köhnə/köhnə-yeni — mövcud `DealersView.tsx` sıralama
kontrolları ilə eyni), sətir kliki → redaktə modalı (ad, təsvir, əlaqə sahələri, `verified`
bayrağı admin tərəfindən manual təyin edilə bilən sadə checkbox — Faza 3-də bunun üzərinə
"Etibarlı" ictimai nişanının render-i əlavə olunur, bax Faza 3 Task 3.4, backend-dəki `boolean`
sahə DƏYİŞMİR). **YENİ (2026-09-29 audit):** cədvəl sətirində əməliyyat menyusu (üç nöqtə) —
"Dayandır" (`SUSPENDED`, səbəb modalı, Task 1.7-nin `POST .../suspend` endpoint-i), "Aktivləşdir"
(`ACTIVE`, yalnız `SUSPENDED` statusda görünür), "Arxivləşdir" (`ARCHIVED`, təsdiq dialoqu:
"Bu mağazanın bütün aktiv elanları arxivlənəcək, əminsiniz?", `POST .../archive`) — toplu
(bulk) əməliyyat bu cədvəldə YOXDUR (mağaza sayı çox olmayacağı üçün sətir-səviyyəli əməliyyat
kifayətdir, `PartListingModerationView`-dan (Task 1.16) fərqli olaraq). Route `/business-profiles`.
**UI state-lər (bütün admin ekranlarına ümumi tətbiq olunan qayda, DÜZƏLİŞ 2026-09-29 audit —
əvvəlki versiyada heç bir Admin task-da açıq yazılmamışdı):** loading = skeleton cədvəl sətirləri
(mövcud `DealersView.tsx` skeleton pattern-i); empty = "Hələ heç bir mağaza yoxdur" mətni +
mövcud `EmptyState` komponenti (filtr aktivdirsə "Bu filtrə uyğun mağaza tapılmadı" + "Filtri
sıfırla" düyməsi); error = mövcud admin `ErrorBanner`/toast pattern-i, "Yenidən yüklə" düyməsi
ilə. **Bu UI-state qaydası aşağıdakı bütün admin tapşırıqlarına (1.14, 1.16, 1.17, 2.4) da eyni
şəkildə tətbiq olunur — hər birinin öz test faylında ayrıca test case kimi yoxlanılmalıdır,
bir daha təkrarlanmır.**
Test: `BusinessProfilesView.test.tsx` (cədvəl render, axtarış/filtr/sıralama, redaktə modalı,
suspend/reactivate/archive axını + təsdiq dialoqu, loading/empty/error state-lər).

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
  (defolt 1), OEM nömrəsi, fitment əlavəetmə **(DÜZƏLDİLDİ, 2026-09-29 audit — əvvəlki versiyada
  istinad edilən `VehiclePickerSuggestions` komponenti kodda MÖVCUD DEYİL; real presedent
  `apps/public/src/modules/dashboard/components/create-listing/Step2Specs.tsx` +
  `useVehicleCascadeProfile.ts` hook-udur, `vehicleCatalogApi.makes()/models(makeId)` və
  `modelProfile(makeId, modelId, {...})` çağırışları ilə nəsil siyahısını doldurur)**: yeni
  `FitmentEntryForm.tsx` komponenti bu hook-un marka→model→nəsil kaskad məntiqini təkrarlayır,
  fərqlə ki, `Step2Specs` TƏK il seçir (nöqtə), fitment isə il ARALIĞI seçir (`year_from`/`year_to`
  iki rəqəm inputu, `year_to >= year_from` frontend validasiyası). "+ Uyğun maşın əlavə et"
  düyməsi hər klikdə bir fitment sətri (marka+model+nəsil(optional)+il aralığı) siyahıya əlavə
  edir (silinə bilər), sıfır sətir buraxıla bilər (optional) VƏ YA "universal hissə" checkbox-u
  seçilə bilər — checkbox seçiləndə fitment sətirləri bölməsi vizual deaktiv olur (qarşılıqlı-inhisar,
  ikisi eyni anda mənasızdır; backend `fitmentUniversal=true` gələndə göndərilən `fitments[]`-i
  sadəcə iqnor edir, xəta atmır) — **hamısı optional**,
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
  filteri, səhifələmə. Boş nəticə: mövcud `EmptyState` komponenti ("Bu filtrə uyğun mağaza
  tapılmadı" + "Filtri sıfırla"); loading: mövcud kart-skeleton grid pattern-i (`CarCard`
  siyahısının loading state-i ilə eyni); server xətası: mövcud `ErrorState`/retry pattern-i.
- `apps/public/src/modules/stores/views/StoreDetailView.tsx` (route `/magazalar/[slug]`) —
  `DealerDetailView.tsx`-in **eyni struktur/layout/komponent iyerarxiyası** ilə klonu:
  mağaza header (loqo, cover slider — `DealerCoverSlider.tsx` təkrar istifadə oluna bilər),
  əlaqə detalları (`DealerContactDetails.tsx` pattern-i), **YALNIZ bu mağazanın aktiv
  `PartListing`-lərinin grid-i** (`DealerListingGrid.tsx`-in Car deyil `PartListing`
  versiyası — `StorePartListingGrid.tsx`, amma layout/kart ölçüsü/boşluqlar eynidir),
  kateqoriya daxili filter. Bir alıcı Avtosalon səhifəsindən mağaza səhifəsinə keçəndə
  naviqasiya/tanışlıq hissi eyni olmalıdır — fərq yalnız göstərilən elanın tipidir (Car
  vs PartListing). Elanı olmayan mağaza: boş grid + "Bu mağazada hələ aktiv elan yoxdur"
  (`EmptyState`, xəta deyil); mövcud olmayan/`ARCHIVED` slug: **404** səhifəsi
  (`robots: {index: false}`, `DealerDetailView`-in eyni "not found" davranışı, bax §2/Task 1.11-in
  `generateMetadata`-dakı `noResults` presedenti).
- **SEO — konkret kontrakt (DÜZƏLİŞ, 2026-09-29 audit: əvvəlki versiyada yalnız "`generateMetadata`,
  sitemap-ə daxil edilmə" prosa cümləsi var idi, `docs/SEO_TODO.md`-nin "artıq peşəkar
  səviyyədədir" siyahısındakı konkret standart (canonical, hreflang, JSON-LD: `Car`+`Offer`,
  `BreadcrumbList`, `Organization`, `WebSite`, `ItemList`, `CollectionPage`) YENİ səhifələrə
  tətbiq edilməmişdi — indi mövcud `packages/shared/src/seo/metadata.ts`/`structured-data.ts`
  presedentinə uyğun dəqiqləşdirilir):**
  - `packages/shared/src/seo/metadata.ts`-ə **2 yeni funksiya** (`buildCarPageMeta`/
    `buildDealerPageMeta`-nın **eyni** `PageMeta` interfeysini qaytarır, `toNextMetadata`-ya
    ötürülür):
    - `buildStorePageMeta(store: StorePublic, locale)`: `title = "${store.name} — ${store.city ?? 'Azərbaycan'}"`
      (`buildDealerPageMeta`-nın hərfi eyni şablonu), `description = store.description?.slice(0,155)
      ?? "${store.name} · ${store.activePartListingCount} elan · ${store.city ?? 'Azərbaycan'}"`,
      `canonical = /magazalar/${store.slug}`, `ogImage = store.logoUrl` (400×400, `buildDealerPageMeta`
      ilə eyni).
    - `buildPartListingPageMeta(listing: PartListingDetail, locale)`: `title = "${listing.title} — ${formatPrice(listing.price, listing.priceCurrency)}"`
      (`buildCarPageMeta` şablonu), `description = listing.description?.slice(0,155) ??
      "${listing.title} · ${conditionLabel(listing.condition)} · ${listing.storeName} · ${listing.city ?? 'Azərbaycan'}"`,
      `canonical = /magazalar/${listing.storeSlug}/hisseler/${listing.id}`, `ogImage = listing.photos[0]`
      (1200×630, `buildCarPageMeta` ilə eyni).
    - `/magazalar` (siyahı) və `/hisseler` (axtarış) səhifələri üçün ayrıca funksiya YOXDUR —
      mövcud `buildHubPageMeta` birbaşa yenidən istifadə olunur (hub səhifəsi pattern-i, mövcud
      `/avtosalonlar` siyahı səhifəsi ilə eyni).
  - `packages/shared/src/seo/structured-data.ts`-ə **2 yeni funksiya**:
    - `storeSchema(store)`: schema.org **`AutoPartsStore`** tipi (`dealerSchema`-nın `AutoDealer`
      tipinin hissə-mağazası analoqu — schema.org-un öz taksonomiyasında mövcud tip), `name`,
      `address` (`PostalAddress`), `telephone`, `image` (loqo) sahələri `dealerSchema` ilə eyni
      struktur.
    - `partListingSchema(listing)`: schema.org **`Product`** + **`Offer`** tipi (`carListingSchema`-nın
      `Car`+`Offer` cütünün analoqu, `Car` YOX — hissə avtomobil deyil, fiziki məhsuldur):
      `name`, `image`, `brand` (`Part.brand` varsa), `offers: {'@type': 'Offer', price, priceCurrency,
      availability: listing.quantityAvailable > 0 ? 'InStock' : 'OutOfStock', seller: {'@type':
      'AutoPartsStore', name: listing.storeName}}`.
    - Hər iki detal səhifəsində mövcud `breadcrumbSchema` (Ana səhifə → Mağazalar → [Mağaza adı]
      → [Elan başlığı]) və `organizationSchema`/`websiteSchema` (layout-da bir dəfə, mövcud
      pattern) tətbiq olunur.
    - `/magazalar` (siyahı) səhifəsi mövcud `collectionPageSchema(name, path, description)` +
      mağaza siyahısı üçün `ItemList` (mövcud `carItemListSchema`-nın analoji funksiyası,
      `storeItemListSchema`) istifadə edir.
  - Sitemap: `apps/public/src/app/sitemaps/`-ə **2 yeni şərd** — `stores.xml` (bütün `ACTIVE`
    mağazalar, mövcud `pages.xml`/`hubs.xml` formatı) və `part-listings/` altında elan-şərdləri
    (mövcud `listings/0` şərd pattern-inin analoqu, `ACTIVE` `PartListing`-lər, hər birinin əsas
    fotosu ilə, 3 dildə) — `sitemap.xml` index-ə əlavə olunur.
  - `robots.txt`: dəyişiklik tələb olunmur (mövcud `Allow: /` qaydası yeni path-ları da əhatə
    edir), amma `PENDING_REVIEW`/`REJECTED`/`ARCHIVED` statuslu part-listing detal səhifələri
    `generateMetadata`-da `robots: {index: false, follow: false}` qaytarmalıdır (mövcud
    `CarDetailPage`-in eyni davranışı).
Test: `StoresListView.test.tsx`, `StoreDetailView.test.tsx` (boş state, 404 state), mövcud
sitemap testlərinə `stores.xml` + part-listing şərd case-i, `buildStorePageMeta`/
`storeSchema` unit testləri (`buildDealerPageMeta.test.ts` strukturuna paralel).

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
  deferred qaydasına görə on-platform mesajlaşma YOX). **SEO:** `generateMetadata` →
  `buildPartListingPageMeta` (Task 1.21-də təsvir olunub) + `partListingSchema`/
  `breadcrumbSchema` JSON-LD. Mövcud olmayan/`status != ACTIVE` (kənar istifadəçiyə) elan
  → **404** (`robots: {index:false}`, Task 1.11-in eyni 404 davranışı).
- Axtarış/filter: `apps/public/src/modules/parts/views/PartsSearchView.tsx`
  (route `/hisseler` və ya mövcud `/search`-ə inteqrasiya) — kateqoriya ağacı (sol panel/
  accordion), marka→model→nəsil→il kaskad seçici (**DÜZƏLDİLDİ, 2026-09-29 audit** — Task 1.20-də
  təsvir olunan `Step2Specs.tsx`/`useVehicleCascadeProfile` əsaslı seçicinin AXTARIŞ-rejimli
  versiyası: fərq ondadır ki, burada seçim TƏK maşın deyil, filter kriteriyasıdır — `year`
  seçiləndə backend `PartFitment.year_from <= year <= year_to` filterini tətbiq edir, bax Task
  1.11), OEM nömrəsi mətn axtarışı, nəticə grid-i `PartListingCard.tsx`-dən istifadə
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
Qəbul meyarları — **DÜZƏLDİLDİ (2026-09-29 audit): əvvəlki versiyada iddia edilən
`notify(userId, type, payload)` ümumi imzası kodda MÖVCUD DEYİL, real konvensiya faydalanıcı-spesifik
"convenience method" + ortaq `send(...)` çağırışıdır (bax `com.cars.notification.NotificationService`,
məs. `businessApplicationApproved`/`dealerVerified`), aşağıda dəqiq imzalarla düzəldilib:**
- `com.cars.notification.NotificationCategory` enum-una 4 yeni sabit əlavə olunur (sadə Java enum
  dəyəri, `@Enumerated(EnumType.STRING)` ilə saxlanıldığı üçün **heç bir Flyway miqrasiyası tələb
  etmir**): `STORE_APPLICATION_APPROVED`, `STORE_APPLICATION_REJECTED`, `PART_LISTING_APPROVED`,
  `PART_LISTING_REJECTED`.
- `NotificationService`-ə 4 yeni convenience metod (mövcud `businessApplicationApproved`/
  `businessApplicationRejected` metodlarının forması ilə **eyni**, ortaq `send(Long userId,
  NotificationType type, NotificationCategory category, String title, String message, String link,
  Map<String,Object> metadata)`-i çağırır):
  - `public void storeApplicationApproved(Long userId, String storeName)` — `NotificationType.SUCCESS`,
    `NotificationCategory.STORE_APPLICATION_APPROVED`, title `"Mağaza müraciətiniz təsdiqləndi"`,
    message `"\"" + storeName + "\" mağazası təsdiqləndi. İdarəetmə panelindən elan əlavə edə
    bilərsiniz."`, link `"/dashboard/store"` (dashboard-un öz redirect məntiqi `businessProfileId`-ni
    həll edir — bax Task 1.18), metadata `Map.of("storeName", storeName)`.
  - `public void storeApplicationRejected(Long userId, String storeName, String reason)` —
    `NotificationType.ERROR`, `NotificationCategory.STORE_APPLICATION_REJECTED`, title
    `"Mağaza müraciətiniz imtina edildi"`, message `"\"" + storeName + "\" müraciəti təsdiqlənmədi.
    Səbəb: " + reason`, link `"/magazalar/muraciet"`, metadata `Map.of("storeName", storeName,
    "reason", reason)`.
  - `public void partListingApproved(Long userId, Long partListingId, String listingTitle, Long storeId)`
    — `NotificationType.SUCCESS`, `NotificationCategory.PART_LISTING_APPROVED`, title
    `"Elanınız təsdiqləndi"`, message `"\"" + listingTitle + "\" elanı aktiv oldu."`, link
    `"/dashboard/store/" + storeId + "/part-listings"`, metadata `Map.of("partListingId", partListingId)`.
  - `public void partListingRejected(Long userId, Long partListingId, String listingTitle, Long storeId, String reason)`
    — `NotificationType.ERROR`, `NotificationCategory.PART_LISTING_REJECTED`, title
    `"Elanınız imtina edildi"`, message `"\"" + listingTitle + "\" yoxlamadan keçmədi. Səbəb: " + reason`,
    link `"/dashboard/store/" + storeId + "/part-listings"`, metadata
    `Map.of("partListingId", partListingId, "reason", reason)`.
- Bütün mətn hardcoded AZ (`notification-i18n-deferred` qaydasına uyğun, i18n refaktoru edilmir).
  Metod adları "store"/"partListing" prefiksini saxlayır (yuxarıdakı "Public/mobil API
  adlandırması" prinsipi bildirişlərə də tətbiq olunur — istifadəçi-üzü mətndə "biznes profili"
  görünməməlidir).
- RFQ bildirişi (`partRequestReceived` — mənbə sənəd §3.2-də qeyd olunub) bu tapşırığın
  əhatəsində DEYİL, Faza 2 Task 2.2-də (`NotificationTargetResolver` ilə birlikdə) əlavə olunur
  — mənbə sənədin §3.2-dəki siyahı bunu Faza 1-ə aid göstərir, bu, həmin sənədin özündə
  düzəldilməli olan kiçik uyğunsuzluqdur (bax bu sənədin sonundakı "mənbə sənədə düzəliş" qeydi).
Test: `NotificationServiceTest`-ə yeni 4 metod üçün case-lər (title/message mətn məzmununun dəqiq
uyğunluğu, `link` sahəsinin düzgünlüyü, hədəf istifadəçi ID-sinin düzgünlüyü, `metadata` map
məzmunu) — mövcud `businessApplicationApproved`/`dealerVerified` testlərinin strukturuna paralel.

---

## Faza 2 — RFQ, rol-əsaslı dəvət və owner-un proses izləmə görünüşü

**Task 2.1 — `PartRequest`, `PartRequestOffer` miqrasiyaları**
Stack: Backend (Flyway). `V103__spare_parts_part_requests.sql`: `part_requests` —
`id`, `buyer_user_id FK`, `category_id FK NULL`, `make/model/generation_id/year NULL`,
`oem_number VARCHAR(80) NULL`, `description VARCHAR(1000) NOT NULL`,
`city VARCHAR(120) NULL` (§7.6 defoltu üçün — hədəfləmə sahəsi),
`status VARCHAR(20) DEFAULT 'OPEN'` (`OPEN|MATCHED|CLOSED`), `created_at`, `updated_at`.
`V104__spare_parts_part_request_offers.sql`: `part_request_offers` — `id`,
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

**Kənar hallar (DÜZƏLİŞ, 2026-09-29 audit — əvvəlki versiyada bu 5 sual cavabsız idi, audit
bunları "implementer stops and guesses" siyahısında tapdı):**
1. **OWNER özünü silə bilərmi?** **Xeyr.** `revoke` endpoint-i `operatorId == requesterId AND
   role == OWNER` olduqda **409** `CANNOT_REMOVE_SELF_AS_OWNER` qaytarır (kod-səviyyəli, cədvəl
   sətrinə əlavə edilmir — sadəcə bu 1 kombinasiya bloklanır). Səbəb: OWNER-siz mağaza (orphan)
   yaranmasının qarşısını alır. **Mülkiyyət transferi (bir MANAGER-i yeni OWNER etmək)
   Faza 1/2-də YOXDUR** — bu, Faza 3-ə saxlanılan ayrı, kiçik bir tapşırıqdır (bloklamır, çünki
   Faza 1/2-nin heç bir tələbi buna asılı deyil); əgər sahib mağazasını tərk etmək istəsə, hazırkı
   yol admin-ə müraciətdir (mövcud dəstək kanalı, yeni funksiya tələb etmir).
2. **Sıfır operatorlu mağaza mümkündürmü?** Yuxarıdakı qayda sayəsində **Faza 1/2-də yox** —
   yeganə yol OWNER-in hesabının silinməsi/deaktiv edilməsidir, bu da mövcud `User` silmə axınının
   məhdudiyyətindədir (`Dealer`-in də eyni açıq məhdudiyyəti var — paritet, yeni risk deyil, bu
   sənədin əhatəsində düzəldilmir).
3. **MANAGER başqa MANAGER dəvət edə bilərmi?** **Xeyr** — matrisin "Yeni operator dəvət et"
   sətri yalnız OWNER-ə ✅ verir, rol fərqi olmadan (MANAGER dəvət etmək istəsə də 403).
4. **Eyni telefon nömrəsi artıq operatordursa (ACTIVE və ya INVITED) yenidən dəvət edilsə?**
   `invite()` **409** `OPERATOR_ALREADY_EXISTS` qaytarır (unique `(business_profile_id, user_id)`
   DB constraint-i bunu təsdiqləyir) — istisna: əvvəlki dəvət `REVOKED` statusdaydısa, yeni dəvət
   **icazəlidir** (yeni sətir yaradılmır, mövcud sətir `status=INVITED`, yeni `invite_token`/
   `invited_at`/`invite_expires_at` ilə **yenilənir** — "revoke edilmiş adamı yenidən dəvət et"
   ssenarisi).
5. **Vaxtı keçmiş dəvət qəbul edilsə nə baş verir?** `accept()` **410** `INVITE_EXPIRED`
   qaytarır (üzv statusu `INVITED` olaraq qalır, sətir silinmir) — OWNER dashboard-dan "yenidən
   dəvət et" düyməsi ilə eyni telefon nömrəsinə yeni token göndərə bilər (yuxarıdakı 4-cü
   qaydanın eyni "revoke edilmiş kimi yenilə" yolu istifadə olunur).

Telefon nömrəsi ilə istifadəçi axtarışı (mövcud OTP/auth axtarışı ilə eyni, dəvət **OTP-only
auth-a uyğun**, ayrıca parol axını yoxdur), tapılmasa "istifadəçi qeydiyyatdan keçməyib"
xətası (mobil/web-də uyğun mesaj, **404** `USER_NOT_REGISTERED`). Token-əsaslı dəvət, 7 gün
etibarlılıq (mənbə sənəd §4-də qeyd olunan müddət), `invite_token` unique (UUID, criptографически
təsadüfi — `java.security.SecureRandom`, mövcud `password_reset_tokens.token` generasiya
mexanizmi ilə eyni). Qəbul: `POST /api/store-invites/{token}/accept` → **200** (
`BusinessProfileOperator.status=ACTIVE`, `accepted_at=now()`), **404** token tapılmasa, **410**
`INVITE_EXPIRED` vaxtı keçibsə. Rədd/ləğv: `POST /api/stores/{storeId}/operators/{id}/revoke`
(yalnız OWNER, **allowedRoles={OWNER}**) — **200**, **403** OWNER deyilsə, **409**
`CANNOT_REMOVE_SELF_AS_OWNER` yuxarıdakı 1-ci qaydaya görə. Backend-də icazə matrisi
`BusinessProfileOwnershipService`-ə `allowedRoles` parametri kimi ötürülür — hər endpoint
yuxarıdakı cədvələ uyğun `Set<Role>` təyin edir (bu, "permission enforcement per role"
tələbinin konkret həyata keçirilməsidir).
Test: `BusinessProfileOperatorServiceTest` (dəvət yaratma/qəbul/vaxtı keçmiş token/OWNER-yalnız
qadağası/MANAGER dəvət edə bilməməsi/STAFF-ın başqasının elanını redaktə edə bilməməsi/
STAFF-ın RFQ-ya cavab verə bilməməsi/OWNER özünü silə bilməməsi/REVOKED-dan sonra yenidən
dəvətin icazəli olması/artıq-ACTIVE operatora təkrar dəvətin 409 qaytarması — icazə matrisinin
hər sətri VƏ yuxarıdakı 5 kənar hal ayrı test case-idir).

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
daxildir (account-architecture §3.4/§7.7, ilk real istehlakçı) — dropdown: `GET /api/me/workspaces`
nəticəsini göstərir, seçim yeni URL-ə naviqasiya edir. **DÜZƏLİŞ (2026-09-29 audit —
account-architecture §7.7-nin dəqiq davranışı əvvəlki versiyada YOX idi):** `workspaces.length < 2`
olanda **dropdown ÜMUMİYYƏTLƏ RENDER OLUNMUR** — istifadəçi `/dashboard`-a girəndə (ümumi giriş
nöqtəsi) avtomatik yeganə workspace-in öz URL-inə (`/dashboard/store/{id}/...` və ya
`/dashboard/dealer/{id}/...`) redirect olunur, seçim ekranı göstərilmir (§7.7-nin "asan olsun,
adamı yormayaq" qaydası — Task 1.18-dəki "Mağaza" giriş nöqtəsi bu redirect məntiqini artıq
nəzərdə tuturdu, bu tapşırıq onu ümumiləşdirir). `workspaces.length >= 2` olanda dropdown
görünür, defolt seçim sonuncu istifadə olunan workspace (localStorage, per-browser convenience
— server-side saxlanmır).
Test: `StoreTeamView.test.tsx` (rol seçimi, yalnız OWNER-in "Dəvət et" düyməsini görməsi),
`WorkspaceSwitcher.test.tsx` (1 workspace → dropdown gizli + avtomatik redirect, 2+ workspace
→ dropdown görünür + seçim naviqasiyası).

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

---

## Audit qeydi (2026-09-29, üçüncü keçid) — "sual qalmamalıdır" tələbinin yoxlanışı

Bu sənəd "skeptik full-stack developer, bu spesifikasiyanı sual vermədən implementasiya etməli"
perspektivi ilə yenidən oxundu (backend+admin+web+mobile). **Task sayı dəyişmədi (39 Task,
Faza 1: 24 / Faza 2: 9 / Faza 3: 6)** — bütün düzəlişlər mövcud Task-ların qəbul meyarlarına
əlavə edildi (yeni Task açılmadı), aşağıdakı konkret boşluqlar bağlandı:

1. **Miqrasiya nömrələnməsi yenidən yoxlanıldı və `dev`-in real vəziyyətinə uyğunlaşdırıldı**
   (`V91` deyil, `V93` idi — bütün nömrələr `V94`-dən başlayaraq sürüşdürüldü) VƏ paralel 3
   `research/*` branch-inin (bu sənəd, `car-rental-marketplace`, `mechanics-marketplace`) eyni
   V-nömrə aralığını iddia etdiyi aşkarlandı, açıq şəkildə flagland (bax yuxarıdakı "⚠️
   Cross-branch miqrasiya nömrəsi toqquşması" sətri).
2. **`business_profile_operators`-ın "1 OWNER/type/user" qaydası tətbiq-səviyyəlidən
   DB-səviyyəli partial unique index-ə düzəldildi** — `multi-business-account-architecture-2026-09-28.md`
   (commit `61d0d26a`) ilə HƏRFİ uyğunlaşdırıldı (`business_profile_type` denormalizasiya
   sütunu + `idx_bp_operators_one_owner_per_type ... WHERE role='OWNER' AND status='ACTIVE'`);
   canonical sənədin özü də bu ziddiyyəti müstəqil tapıb eyni həll istiqamətində qeyd edib.
3. **`NotificationService` inteqrasiyası real kod-bazası ilə uyğunlaşdırıldı** — iddia edilən
   `notify(userId, type, payload)` ümumi imzası mövcud deyildi, real konvensiya (convenience
   method + ortaq `send(...)`) əsasında 4 dəqiq metod imzası yazıldı.
4. **Fitment (uyğunluq) kaskad seçicisi real koda bağlandı** — iddia edilən
   `VehiclePickerSuggestions` komponenti mövcud deyildi, real presedent (`Step2Specs.tsx` +
   `useVehicleCascadeProfile`) əsasında UX yenidən yazıldı (il ARALIĞI fərqi ilə).
5. **Media format ağ siyahısı** (JPEG/PNG/WebP, `MediaMagicBytes` ilə) və xəta kodları əlavə
   olundu.
6. **`business_profiles.status` (`SUSPENDED`/`ARCHIVED`) üçün admin endpoint-ləri (`suspend`/
   `reactivate`/`archive`) tamamilə YOX idi**, halbuki Task 1.5 bu icazələri seed edirdi —
   endpoint-lər + kaskad elan-arxivləşdirmə + axtarış join-filter düzəlişi əlavə olundu.
7. **Rol-əsaslı icazə matrisinin 5 kənar halı** (OWNER özünü silə bilməzmi, sıfır-operatorlu
   mağaza, MANAGER-in MANAGER dəvət etməsi, təkrar dəvət, vaxtı keçmiş dəvət) açıq şəkildə
   cavablandırıldı.
8. **State machine tam vəziyyət qrafı ilə yazıldı** (cooldown yoxluğu kod-səviyyəsində
   təsdiqləndi, admin-only status keçidləri aydınlaşdırıldı).
9. **SEO kontraktı konkretləşdirildi** (`buildStorePageMeta`/`buildPartListingPageMeta`,
   `AutoPartsStore`/`Product`+`Offer` JSON-LD, sitemap şərdləri) — `docs/SEO_TODO.md`-nin
   "peşəkar səviyyə" siyahısındakı standarta uyğunlaşdırıldı.
10. **Admin UI state-ləri** (loading/empty/error) bütün admin tapşırıqlarına ümumi qayda kimi
    əlavə olundu, bulk-action əhatəsi dəqiqləşdirildi (moderasiya növbəsində var, mağaza
    cədvəlində yoxdur — səbəbi ilə).
11. **Workspace switcher-in tək-profil davranışı** (`< 2` profil → dropdown gizlənir, avtomatik
    redirect) canonical §7.7-yə uyğun əlavə olundu.
12. Əsas tədqiqat sənədində (`spare-parts-marketplace.md`) 2 kiçik stale istinad düzəldildi:
    köhnəlmiş `ImporterApplicationService`/`importer_applications` adı → real
    `BusinessApplicationService`/`business_applications`; `partRequestReceived`
    bildirişinin Faza 2-yə aid olduğu aydınlaşdırıldı (əvvəlki mətn onu Faza 1 siyahısında
    göstərirdi).

**Qalan həqiqi açıq suallar (yalnız sahibin qərar verə biləcəyi, DB/kod detalı ilə bağlanmayan):**
mənbə sənədin §7-də artıq sadalanan 5 defolt (ödəniş modeli, kateqoriya mənbəyi, media
limitləri, RFQ görünürlüyü, giriş nöqtəsi) — bunların hamısı üçün bu sənəd artıq konkret defolt
seçib və əsaslandırıb, sahib istəsə override edə bilər, amma implementasiyanı BLOKLAMIR. Bu audit
keçidində YENİ, bloklayıcı açıq sual TAPILMADI — mülkiyyət transferi (Faza 3-ə saxlanılan, kiçik,
bloklamayan bir tapşırıq) istisna olmaqla.
