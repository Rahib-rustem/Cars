# Ehtiyat hissələri mağazası — Araşdırma və Plan

> **Status:** erkən araşdırma + plan sənədi. **İmplementasiya YOXDUR.**
> **Tarix:** 2026-09-28
> **Scope:** yeni vertikal — Avtoline daxilində çoxsatıcılı (multi-vendor) ehtiyat
> hissələri mağazası. Bu sənəd `dev`-ə və mövcud koda toxunmadan, ayrıca
> `research/spare-parts-marketplace` branch-ində yazılıb.
> **Əlaqəli mövcud sənədlər:** [`BUSINESS_FLOW.md`](../BUSINESS_FLOW.md) (cari diler
> modeli — mənbə), [`DEALERS.md`](../DEALERS.md) (köhnəlmiş, tarixi),
> [`SHOWROOM_JOIN_FLOW.md`](../SHOWROOM_JOIN_FLOW.md) (Avto xidmətlər hub-u,
> "Mağaza" tab-ı artıq `Tezliklə` etiketi ilə UI-da mövcuddur), [`ADMIN.md`](../ADMIN.md)
> (icazə/moderasiya modeli), [`VEHICLE_CATALOG.md`](../VEHICLE_CATALOG.md) (marka/
> model/nəsil məlumat bazası).
> **İcra planı:** bu sənədin konkret, sual-yaranmayan Faza→Task→Subtask bölgüsü
> [`spare-parts-marketplace-tasks.md`](./spare-parts-marketplace-tasks.md)-dadır — §7-dəki
> hər açıq sual üçün seçilmiş defolt və səbəbi ilə birlikdə.

---

## 0. Niyə bu sənəd

Sahibkar Avtoline daxilində **ehtiyat hissələri mağazası** — sadə elan (classifieds)
deyil, çoxsatıcılı **mağaza/marketplace** modeli — qurmaq istəyir. Bu, artıq
`SHOWROOM_JOIN_FLOW.md`-də "Mağaza" tab-ı kimi gələcək kateqoriya olaraq
qeyd olunub (hazırda passiv, `Tezliklə` etiketli), amma funksional məzmun heç vaxt
dizayn edilməyib. Bu sənəd həmin boşluğu doldurur: rəqib araşdırması, data modeli,
satıcı axını, admin tələbləri və mərhələli plan.

**Bu mərhələdə kod yazılmır.** Məqsəd — sahibin qərar verə biləcəyi konkret
seçimlər dəsti təqdim etməkdir.

---

## 1. Rəqib araşdırması

### 1.1 Yerli — turbo.az

turbo.az-da **"Ehtiyat hissələr və aksesuarlar"** adlı tam kateqoriya mövcuddur,
alt-kateqoriyalarla: Aksesuarlar, Audio/video texnika, Avtokosmetika və
avtokimya, Ehtiyat hissələr, GPS naviqatorlar, Qeydiyyat nişanları,
Siqnalizasiyalar, Videoqeydiyyatçılar, Şinlər/disklər/təkərlər.

**Vacib tapıntı:** bu, **sadə elan modelidir, mağaza modeli deyil.** Hissə
satan istifadəçi avtomobil elanı yerləşdirdiyi eyni axından keçir ("Yeni elan" →
sahələri doldur → baxışa göndər), ödəniş fərdi üçün 8–30 AZN (qiymətə görə),
biznes hesabı üçün 30 AZN sabit. Ayrıca "mağaza profili", satıcı vitrin
səhifəsi, OEM nömrəsi ilə axtarış, marka/model-üzrə fitment (uyğunluq) filteri
**yoxdur**. Diler bölməsi (`/avtosalonlar`) yalnız avtomobil dilerləri üçündür,
ehtiyat hissəsi satıcılarına aid deyil.

**Nə etməli:** turbo.az-ın klassik elan modelini kopyalamaq strateji səhv olar —
bu, bizim mövcud `Car`/elan sisteminin təkrarı olardı, fərqləndirici dəyər
yaratmaz. Bizim üstünlüyümüz məhz **mağaza (vitrin) + struktur axtarış**
modelini qurmaqdır (bax §1.3).

### 1.2 Yerli — tunel.az

tunel.az-ın əsas səhifəsi tam avtomobil elanları siyahısıdır; JS-render olunan
naviqasiyada ehtiyat hissəsi/mağaza bölməsinə aid heç bir iz tapılmadı
(`/magazalar` yoxlanıldı — 404). Nəticə: tunel.az bu vertikalda fəal deyil,
birbaşa struktur nümunəsi vermir.

### 1.3 Yerli — ixtisaslaşmış mağaza-directory saytları (avtohisse.az)

`avtohisse.az/auto-stores` — bizim planlaşdırdığımız modelə ən yaxın yerli
nümunə. Hər mağaza kart kimi göstərilir: ad, loqo, şəhər, təklif etdiyi
kateqoriyalar (yağ/maye, akkumulyator, aksesuar, ehtiyat hissə, şin/disk, şüşə/
kip, işlənmiş hissə, boya), mağaza tipi (pərakəndə, servis, işlənmiş hissə
diler, rəsmi nümayəndə, topdansatış). Axtarış həm nəqliyyat vasitəsi
(marka/il/model/mühərrik) üzrə, həm kod (OEM) üzrə, həm kateqoriya üzrə mümkündür.
Görünən satıcı qeydiyyat/müraciət axını yoxdur (yalnız Login/Register).

**Nə köçürməli:** mağaza tipi təsnifatı (pərakəndə/servis/işlənmiş/rəsmi/
topdan) və kombinə axtarış modeli faydalı referansdır.

### 1.4 Qlobal — RockAuto / PartsGeek

Hər ikisi **il+marka+model (+mühərriк)** kaskad axtarışı ilə hissə kataloqu
göstərir; VIN axtarışı RockAuto-da yoxdur (PartsGeek-də var). Naviqasiya
iyerarxik kateqoriyalarla (Mühərrik, Transmissiya, Asma, Əyləc, Elektrik…).
Hər hissənin altında **fitment qeydi** (hansı trim/mühərrikə uyğun deyil)
göstərilir. Bunlar tək-satıcılı (RockAuto özü topdansatıcıdır) böyük kataloq
modelləridir — çoxsatıcılı deyil, amma **kaskad fitment axtarışı** bizim üçün
birbaşa tətbiq oluna bilər, çünki artıq `VEHICLE_CATALOG.md`-də eyni marka/
model/nəsil/modifikasiya iyerarxiyası mövcuddur (bax §3.1).

### 1.5 Qlobal — Amayama

Yapon idxal avtomobilləri üçün orijinal hissə kataloqu. Axtarış **VIN və ya
şassi nömrəsi** ilə başlayır → uyğun kataloq səhifəsinə keçir → hissə qrupları
göstərilir. Alternativ: birbaşa hissə nömrəsi ilə axtarış. CIS bazarına ən
yaxın idxal-yönümlü model, amma tək-təchizatçı (marketplace deyil).

**Nə köçürməli:** VIN/şassi-ilə-başlayan axtarış təcrübəsi — uzunmüddətli
"nice-to-have", MVP-də yox (aşağıda §5-də qeyd olunur).

### 1.6 Qlobal — Exist.ru / Emex.ru (CIS çoxsatıcılı analoqlar — ən relevantlar)

Bunlar bizim planlaşdırdığımız modelə **ən yaxın biznes modelidir**:

- **Exist.ru**: 26 milyon+ orijinal/qeyri-orijinal hissə, 1200+ istehsalçı.
  Axtarış VIN, hissə nömrəsi və illüstrasiyalı kataloqla. Tapılmayan hissə üçün
  **"menecerdən seçim tələb et"** funksiyası var — sorğu tarixçəsi ilə (bizim
  RFQ konsepsiyamızın birbaşa analoqu). Tərəfdaş (regional distribütor)
  şəbəkəsi müsabiqə əsasında seçilir — açıq özünə-qeydiyyat yoxdur, əl ilə
  təsdiq mərhələsi var.
- **Emex.ru**: təchizatçı ilə topdan/pərakəndə alıcını birləşdirən
  marketplace. Satıcı **qiymət siyahısı yükləyir**, mağaza kartı yaradır
  (ünvan, iş saatları, foto), sonra sifariş bildirişləri alır, sifarişi
  təsdiqləyəndən sonra alıcı həmin ünvandan alır. Bu, bizim "mağaza →
  müraciət → admin təsdiq → aktiv mağaza → sifariş/sorğu axını" modelimizin
  demək olar ki, eyni struktur analoqudur.

**Nə köçürməli:** mağaza kartı + qiymət siyahısı yükləmə + sifariş/sorğu
bildirişi axını. **Nə fərqli etməli:** Exist/Emex-in tərəfdaş seçimi çox
bürokratikdir (müsabiqə əsaslı) — bizim mövcud diler müraciəti modelimiz
(sadə forma → admin bir mərhələli təsdiq) daha yüngüldür və bunu saxlamaq
lazımdır (bax §3.3).

### 1.7 Qlobal — eBay Motors (Parts & Accessories) fitment modeli

eBay-in **"Fitment"** funksiyası hər elana bir və ya bir neçə (il, marka,
model, trim, mühərrik) kombinasiyası əlavə etməyə imkan verir (kateqoriyaya
görə 1000–3000 kombinasiyaya qədər) — beləliklə **bir elan** bir çox
avtomobilə uyğun ola bilər, satıcı eyni hissəni onlarla dəfə təkrar
yerləşdirmək məcburiyyətində qalmır. Bu, klassik "bir elan = bir maşın"
modelindən fərqlənən, **çox-çoxa uyğunluq (many-to-many fitment)** modelidir.

**Nə köçürməli:** birbaşa bizim `PartListing ↔ Fitment` many-to-many modelinin
əsas ilhamı (bax §2.3) — RockAuto/PartsGeek-in tək-kaskad axtarışından fərqli
olaraq, satıcı bir hissəni bir dəfə yerləşdirir, çoxlu uyğun modelə bağlayır.

### 1.8 Etsy (yalnız UX referansı — fərdi vitrin mexanikası)

Hər satıcının öz brendlənmiş "shop" səhifəsi var (ad, loqo, banner, "haqqında",
bütün məhsulların siyahısı, rəylər). Bizim mağaza detalı səhifəsi üçün vizual
struktur nümunəsi kimi faydalıdır — amma Etsy-nin fitment/uyğunluq anlayışı
yoxdur, birbaşa məhsul modeli köçürülmür.

### 1.9 Xülasə — nə kopyalanır, nə fərqli edilir

| Mənbə | Kopyalanan | Fərqli ediləcək |
|---|---|---|
| turbo.az | Elan-daxili kateqoriya adları (Aksesuarlar, Avtokimya və s. — istinad siyahısı) | Klassik elan modelini **yox** — mağaza/vitrin modeli seçilir |
| avtohisse.az | Mağaza tipi təsnifatı, kombinə axtarış | Açıq müraciət/təsdiq axını **əlavə edilir** (onlarda yoxdur) |
| RockAuto/PartsGeek | Marka→Model→İl kaskad axtarışı (mövcud `VEHICLE_CATALOG.md`-dən) | Tək-satıcılı kataloq deyil — çoxsatıcılı struktur üzərinə qurulur |
| Amayama | VIN-əsaslı axtarış konsepsiyası | MVP-də yox, Faza 3-ə saxlanılır |
| Exist.ru | "Tapılmadı → sorğu göndər" (RFQ) konsepsiyası | Bürokratik tərəfdaş müsabiqəsi **yox** — mövcud yüngül diler-müraciəti modeli istifadə olunur |
| Emex.ru | Mağaza kartı + qiymət siyahısı + sifariş bildirişi axını | Ayrıca "pickup point" biznes modeli **yox** (bizim ölçəkdə lazımsız mürəkkəblik) |
| eBay Motors | Bir elan → çoxlu fitment (many-to-many) data modeli | — |
| Etsy | Fərdi mağaza vitrini UX-i (yalnız vizual referans) | Rəy/reytinq sistemi MVP-də yox |

---

## 2. Data modeli

> **Yenilənib (2026-09-29).** Bu bölmənin əvvəlki versiyası müstəqil `Store`/`StoreOperator`
> cədvəl cütünü təklif edirdi. Sahibin eyni tarixli məhsul qərarı (*"Eyni avtosalon profilini
> core saxlayıb Ehtiyat hissələrini, icarə və sair istifadə edə bilərik... oxşar xüsusiyyətlər
> eyni məntiqdə eyni dizaynda qalır"*) və bunun formallaşdığı
> [`multi-business-account-architecture-2026-09-28.md`](../research/multi-business-account-architecture-2026-09-28.md)
> sənədinin **§7** yenilənməsi bunu əvəz edir. Konkret icra tapşırıqları üçün
> [`spare-parts-marketplace-tasks.md`](./spare-parts-marketplace-tasks.md)-a baxın (indi əsas
> mənbə); aşağıdakı mətn arxitektura qərarını və onun səbəbini əks etdirəcək şəkildə
> yenilənib, §0/§1/§3–§7 toxunulmayıb.

### 2.1 Mövcud koddan nə var, nə yenidən istifadə olunur

Kod oxundu (`backend/src/main/java/com/cars/car/Car.java`,
`backend/src/main/java/com/cars/dealer/Dealer.java`, `docs/BUSINESS_FLOW.md`,
`docs/ADMIN.md`, `docs/VEHICLE_CATALOG.md`):

| Mövcud aktiv | Nə üçün yenidən istifadə oluna bilər |
|---|---|
| `Dealer` cədvəli + `SalonStatus`/`ProfileChangeStatus` state machine (`salon_status`, `pending_profile`, `profile_change_status`, `verified`, `slug`, `logoUrl`, `coverPhotoUrls`, `whatsapp`, `workingHours`) | Mağaza (Store) entiteti — aşağıda §2.2-də qərar |
| `BusinessApplicationService` + `business_applications` cədvəli (bir-mərhələli müraciət → admin təsdiq → rol yüksəlişi) — **DÜZƏLİŞ, 2026-09-29 audit: `ImporterApplicationService`/`importer_applications` köhnəlmiş adlandırma idi, `V87__rename_importer_applications_and_add_tagline.sql` ilə bu adlara köçürülüb, kod bunu təsdiqləyir** | Mağaza müraciəti axını üçün **eyni pattern** təkrarlanır (yeni cədvəl, eyni state machine forması) |
| `AdminPermission` / `AdminRole` (module.action açar modeli: `cars.create/read/update/delete`, `dealers.*`, `moderation.read/update`) | Yeni `parts.*`, `part_listings.*`, `stores.*` açarları eyni konvensiya ilə əlavə olunur |
| Moderasiya növbəsi pattern-i (`ai_moderation_events`, `PENDING_REVIEW → ACTIVE/REJECTED`, admin approve/reject + səbəb) | Hissə elanı moderasiyasına **eyni struktur** tətbiq olunur (AI moderasiyası ilkin mərhələdə YOX — bax §5) |
| `VehicleCatalogService` + `vehicle-generations/{makeId}.json` (marka/model/il/nəsil/modifikasiya iyerarxiyası, 364 marka, 5,761 model, 9,748 nəsil) | **Birbaşa** fitment mənbəyi kimi istifadə olunur — yeni marka/model referans data seti yaratmağa ehtiyac yoxdur |
| `Car.make`/`model`/`year`/`generationId`/`modificationId` sahələri | Fitment sahələrinin adlandırma konvensiyası bunlardan götürülür (uyğunluq üçün) |
| Media validasiya sistemi (`ListingMediaLimits`, `MediaImageQualityProbe`) | **Toxunulmur** (`never-touch-listing-media-validation` qaydası) — hissə şəkli üçün **ayrıca, daha yüngül** limit dəsti əlavə edilir (LOGO media tipi kimi additiv, bax `DEALERS.md` §5.3 presedenti) |
| `business_profiles` / `business_profile_operators` (yeni, paylaşılan — `multi-business-account-architecture-2026-09-28.md` §7) | Mağaza (Store) profili və operator/RBAC əlaqəsi indi **bu paylaşılan cədvəllərdə** yaşayır, aşağıda §2.2-də qərar |

### 2.2 Əsas qərar — Store mövcud `Dealer`-in genişlənməsimi, ayrı entitimi, yoxsa paylaşılan `business_profiles`-dəmi?

> **KÖHNƏ (əvəz olundu):** bu bölmə əvvəllər müstəqil, öz-özünə kifayət edən
> `Store` + `StoreOperator` cədvəl cütünü tövsiyə edirdi (aşağıda §2.2-nin sonunda
> tarixi arayış üçün saxlanılıb). Bu, artıq **qüvvədə deyil**.

**Yeni qərar: `Store` nə `Dealer`-in genişlənməsidir, nə də tam müstəqil öz
cədvəlidir — paylaşılan `business_profiles` (`type='STORE'`) cədvəlinin üzərində
qurulur, eyni `business_profile_operators` RBAC cədvəli ilə.**

Səbəb (account-architecture §7.1-dən miras alınıb, bu sənədə tətbiq edilib):

1. **Dealer toxunulmaz qalır.** `Dealer` cədvəlinə, onun state machine-inə
   (`V89__salon_single_stage_activate.sql`) heç bir sütun/miqrasiya əlavə
   edilmir — §2.2-nin köhnə versiyasındakı "izolyasiya" arqumenti hələ də
   doğrudur, sadəcə həlli fərqlidir: yeni cədvəl `Dealer`-ə yox, digər iki
   gələcək vertikala (Usta, İcarə) **paylaşılır**.
2. **Profil konsepsiyası demək olar eynidir.** Mağaza/Usta/İcarə-nin "profil"
   sahə dəsti (ad, loqo, örtük şəkli, təsvir, tagline, ünvan, iş saatları,
   fəaliyyət tarixi) — sahibin öz sözü ilə "eyni məntiqdə eyni dizaynda qalır".
   Üç ayrı cədvəl (Store/MechanicProfile/RentalFleet) bu təkrarı bir-birindən
   asılı olmayan miqrasiyalarla saxlayardı; paylaşılan cədvəl bunu bir dəfə
   həll edir.
3. **Eyni istifadəçi həm Dealer, həm Store ola bilməlidir** — bu, əvvəlki
   versiyada olduğu kimi hələ də doğrudur və dəyişməyib: `business_profile_operators`
   `Dealer.user_id`-dən tamamilə asılı olmayan öz `user_id`-sinə malikdir.
4. **Admin təsdiq axını Dealer-in eynisidir.** `business_profiles` sətri
   yalnız admin müraciəti təsdiqləyəndən SONRA yaranır, birbaşa `ACTIVE`
   statusda (Dealer-in `V89`-dan sonrakı bir-mərhələli modeli) — aşağıda §2.2
   strukturunda əks olunub.

Struktur (yeni, paylaşılan cədvəllər, `Dealer`-ə TOXUNULMUR):

```
business_profiles            (paylaşılan — STORE, gələcəkdə MECHANIC, RENTAL_FLEET)
  id, type ('STORE' bu vertikal üçün)
  name (məcburi), logo_url, cover_photo_urls (jsonb), tagline, description,
  established_at ("fəaliyyət tarixi"), address, city, country,
  phone, email, whatsapp, working_hours
  status: (Dealer-in bir-mərhələli modeli — sətir yalnız təsdiqdən SONRA
           yaranır, birbaşa ACTIVE; sonra ACTIVE | SUSPENDED | ARCHIVED)
  verified: boolean (admin-only, default false — gələcək "Etibarlı" nişanı, Faza 3)
  created_at, updated_at
  — YALNIZ `name` + `type` məcburi, qalan HAMISI optional (sahibin "asan
    qeydiyyat, adamı yormamalıyıq" tələbi)

store_profiles                (Store-a məxsus əlavə təsnifat — business_profiles-in
                                 paylaşılan "core" sahə dəstinə daxil edilmir, çünki
                                 Usta/İcarə-yə aid deyil)
  business_profile_id (PK, FK -> business_profiles.id)
  store_type: RETAIL | SERVICE_CENTER | USED_PARTS | OFFICIAL_REPRESENTATIVE | WHOLESALE

business_profile_operators    (paylaşılan RBAC — Store/Usta/İcarə arasında ortaq)
  id, business_profile_id (FK), user_id (FK -> users), role: OWNER | MANAGER | STAFF
  status: ACTIVE | INVITED | REVOKED
  invited_by, invite_token, invited_at, invite_expires_at, accepted_at

PartCategory
  id, parent_id (nullable, self-FK — iyerarxik: Əyləc sistemi > Əyləc diskləri)
  name_az, name_en, name_ru, slug, icon

Part                      (məhsul/model səviyyəsi — mücərrəd hissə tipi)
  id, category_id (FK)
  name, oem_number, brand (aftermarket istehsalçı, nullable)
  description

PartListing               (konkret satıcının konkret elanı — Car-a paralel)
  id, business_profile_id (FK -> business_profiles, tətbiq-səviyyəli `type='STORE'`
      yoxlaması), part_id (FK, nullable — sərbəst hissə də ola bilər)
  title, description, condition: NEW | USED | REFURBISHED (optional, bax §7-nin
      "asan elan" qərarı — tasks sənədində)
  price, price_currency, quantity_available
  photos (jsonb, listing media limitindən AYRI, daha yüngül limit)
  status: PENDING_REVIEW -> ACTIVE | REJECTED | ARCHIVED | SOLD_OUT
  oem_number (override, part_id boşdursa optional)
  created_at, bumped_at, view_count

PartFitment                (many-to-many — eBay Fitment modelindən ilhamlanıb, §1.7)
  id, part_listing_id (FK)
  make, model, generation_id, year_from, year_to   (VEHICLE_CATALOG.md iyerarxiyasından)

PartRequest                 (RFQ — Exist.ru "menecerdən seçim" analoqu, §1.6)
  id, buyer_user_id (FK), category_id (FK, nullable)
  make, model, generation_id, year, oem_number (hamısı optional axtarış köməyi)
  description (tələb olunan hissənin təsviri)
  status: OPEN -> MATCHED (satıcı cavab verib) -> CLOSED
  created_at

PartRequestOffer             (satıcının RFQ-ya cavabı)
  id, part_request_id (FK), business_profile_id (FK), part_listing_id (FK, nullable)
  price, message, created_at
```

`business_profiles` və `Dealer` arasında rəsmi FK əlaqəsi **yoxdur** — eyni
`User` hər ikisinə sahib ola bilər, amma sistemlər müstəqildir (bu, köhnə §2.2
versiyasındakı prinsiplə eynidir). Fərq: Store artıq öz tək-başına cədvəlində
deyil, `business_profiles`/`business_profile_operators`-ın `type='STORE'`
görünüşündədir — bu cədvəllər **Store, gələcək Usta və gələcək İcarə arasında
paylaşılır.** Mülkiyyət qeydi: hansı vertikal branch-i `dev`-ə əvvəl birləşərsə,
paylaşılan miqrasiya/entity qatını O yaradır, digərləri üzərinə əlavə edir
(konkret task-səviyyəli qeyd üçün bax `spare-parts-marketplace-tasks.md`-dəki
"Paylaşılan infrastruktur mülkiyyəti" sətri).

### 2.3 Fitment (uyğunluq) — niyə many-to-many, niyə kaskad axtarışdan fərqlidir

RockAuto/PartsGeek modelində istifadəçi əvvəlcə maşınını seçir, sonra kataloqa
baxır (tək-kaskad). eBay modelində satıcı bir elana çoxlu uyğun maşın
əlavə edir, axtarış həm "maşınım üçün axtar" (buyer-first), həm "OEM nömrəsi
ilə axtar" (part-first) working olur. Bizim üçün ikinci model doğrudur, çünki:

- Mövcud `VEHICLE_CATALOG.md` strukturu (marka→model→il→nəsil→modifikasiya)
  artıq mövcuddur — `PartFitment` sadəcə bu iyerarxiyaya işarə edən əlavə
  cədvəldir, yeni referans data tələb etmir.
- Bir hissə (məs. "Toyota Camry əyləc diski") onlarla il/nəsil kombinasiyasına
  uyğun ola bilər — satıcı bunu bir dəfə yazır, sistem bütün kombinasiyaları
  axtarışda göstərir.

---

## 3. Satıcı/mağaza müraciət forması ("müraciyət forması")

Mövcud `BUSINESS_FLOW.md` §3 modelindən **birbaşa təkrarlanan pattern**
(eyni state machine forması, yeni cədvəllərdə):

### 3.1 Sahələr

| Sahə | Məcburi | Qeyd |
|---|---|---|
| Mağaza tipi (`store_type`) | Bəli | select: Pərakəndə / Servis mərkəzi / İşlənmiş hissə / Rəsmi nümayəndə / Topdansatış (avtohisse.az təsnifatından, §1.3) |
| Mağaza adı | Bəli | dublikat yoxlanışı (canlı + PENDING, `BUSINESS_FLOW.md` A9 presedentinə uyğun) |
| Müraciət edən şəxsin adı | Bəli | hesaba yazılır (mövcud dealer pattern) |
| Mobil nömrə | Bəli | hesabdan, read-only |
| VÖEN | Xeyr | diler modelində olduğu kimi optional |
| Əsas kateqoriyalar (çoxseçimli) | Bəli | `PartCategory` referans siyahısından — hansı hissə növlərini satacağını əvvəlcədən bildirir |
| Şəhər, ünvan | Xeyr | mağaza profili addımında da düzəldilə bilər |
| WhatsApp | Xeyr | |
| Loqo, cover | Xeyr | yoxdursa fallback (ad baş hərfi / mətn) — `DEALERS.md` §5.3 presedenti |
| Qısa təsvir | Xeyr | max 500 |

### 3.2 Təsdiq axını

```
Müraciət → PENDING
  → Admin baxışı (yeni "Mağaza müraciətləri" növbəsi, Business Applications
    ilə eyni UI pattern-i, amma ayrıca cədvəl/endpoint)
  ├─ REJECTED → səbəb (min 10 simvol) → yenidən müraciət
  └─ APPROVED → Store yaradılır (DRAFT), StoreOperator(OWNER) yaradılır,
       User rolu BUYER→SELLER_PART (yeni rol, aşağı bax) və ya mövcud DEALER
       roluna əlavə permission-flag (qərar tələb olunur — §7 açıq sual)
        → mağaza sahibi profili tamamlayır (loqo, cover, ilk hissə elanları)
        → "Aktiv et" → ACTIVE → ictimai görünür
```

Bildirişlər mövcud `NotificationService` pattern-i ilə (hardcoded AZ mətn,
`memory: notification-i18n-deferred` qaydasına uyğun): `storeApplicationApproved`,
`storeApplicationRejected`, `partListingApproved`, `partListingRejected` (Faza 1, konkret
imzalar `spare-parts-marketplace-tasks.md` Task 1.24-də) və `partRequestReceived` (**Faza 2**,
RFQ `PartRequest` ilə birlikdə gəlir — bax tasks sənədinin Task 2.2-si, DÜZƏLİŞ 2026-09-29 audit:
əvvəlki versiya bunu Faza 1 siyahısının içində göstərirdi, RFQ isə §6-da açıq şəkildə Faza 2-yə
saxlanılıb, bu, sadə bir səhliyə görə uyğunsuzluq idi).

---

## 4. Satıcı təyin edilməsi (Store-a operator əlavə etmə)

`StoreOperator` cədvəli ilə **çox-operatorlu** model (Exist/Emex-dən fərqli —
onlar tək-satıcı fərziyyəsi ilə işləyir, amma real mağazalarda bir neçə
işçi bir hesabı idarə edir, buna görə çox-operatorlu düzgün seçimdir):

- **OWNER** — müraciəti təqdim edən istifadəçi, avtomatik yaranır. Yalnız bir
  OWNER ola bilər; mağazanı silə bilər, digər operatorları idarə edə bilər.
- **MANAGER** — hissə elanı yarada/redaktə edə bilər, RFQ-lara cavab verə
  bilər, mağaza profilini dəyişə bilər. Mağazanı silə bilməz, digər
  operatorları idarə edə bilməz.
- **STAFF** — yalnız hissə elanı yarada/redaktə edə bilər (öz yaratdıqları).

**Təyinat axını:** OWNER mağaza panelindən mobil nömrə ilə istifadəçi
axtarır → dəvət göndərir (bildiriş) → dəvət alan istifadəçi qəbul edir →
`StoreOperator(status=ACTIVE)` yaranır. Dəvət 7 gün etibarlıdır (analoji
pattern mövcud invite/OTP axınlarına uyğun tapılmalıdır — kодda hazır
presedent yoxdursa, sadə token-əsaslı dəvət yetərlidir).

**Açıq sual (sahibin qərarına ehtiyac var):** dəvət alan istifadəçi artıq
`DEALER` roluna sahibdirsə, eyni hesabla həm diler, həm mağaza operatoru ola
bilməlidirmi? Texniki maneə yoxdur (Store `Dealer`-dən asılı deyil), amma
rol/UI görünüşü (hansı dashboard default açılır) qərar tələb edir.

---

## 5. Admin idarəetmə paneli tələbləri

Mövcud `ADMIN.md` icazə modelinə (`module.action` açar konvensiyası) uyğun
yeni açarlar: `stores.create/read/update/delete`, `part_listings.moderate`,
`part_categories.manage`, `part_requests.read`.

| Ekran | Funksiya | Presedent |
|---|---|---|
| Mağaza müraciətləri növbəsi | Approve/Reject + səbəb, mövcud "Biznes müraciətləri" UI-ın klonu | `BusinessApplicationsView.tsx` |
| Mağazalar cədvəli | Siyahı, axtarış, status/tip filteri, mağaza redaktə modalı | `DealersView.tsx` |
| Hissə elanı moderasiya növbəsi | Approve/Reject (səbəb məcburi), toplu arxivləşdir/sil | Mövcud `admin/moderation/queue` pattern-i (§2 ADMIN.md) |
| Hissə kateqoriyaları idarəsi | `PartCategory` CRUD (iyerarxik ağac redaktoru) | Yeni, `VehicleCatalog` admin idarəsi ilə oxşar struktur |
| RFQ (PartRequest) baxışı | Açıq sorğuları gör, hansı mağazalar cavab verib | Yeni |
| Analitika | Mağaza sayı (status üzrə), hissə elanı sayı, ən çox axtarılan OEM/kateqoriya, RFQ cavab dərəcəsi | Mövcud admin statistika modulu genişləndirilir |

**Moderasiya qeydi:** MVP-də AI moderasiyası (`LISTINGS.md` §4-dəki avtomobil
elanı AI pipeline-ı) hissə elanlarına **tətbiq edilmir** — fərqli domen (marka
uyğunluğu, watermark yoxlaması avtomobil şəklinə xasdır, hissə fotosuna uyğun
deyil). MVP-də **bütün hissə elanları admin növbəsindən keçir** (sadə əl ilə
approve/reject), Faza 2-də lazım olsa yüngül qayda-əsaslı yoxlama (məs.
qara siyahı söz filteri) əlavə oluna bilər.

---

## 6. Mərhələli plan

### Faza 1 — MVP (əsas dəyər, minimum mürəkkəblik)

- `Store`, `StoreOperator` (yalnız OWNER, çox-operator YOX), `PartCategory`
  (əvvəlcədən doldurulmuş sabit siyahı — avtohisse.az/turbo.az
  alt-kateqoriyalarından uyğunlaşdırılmış), `PartListing`, `PartFitment`.
- Müraciət → admin təsdiq → mağaza profili → aktivləşdirmə (mövcud diler
  pattern-inin klonu).
- Hissə elanı yaratma (marka/model/il kaskadı `VEHICLE_CATALOG.md`-dən,
  OEM nömrəsi sərbəst mətn, vəziyyət Yeni/İşlənmiş/Bərpa edilmiş).
- Admin: mağaza müraciətləri növbəsi + hissə elanı moderasiya növbəsi.
- Public: `/magazalar` siyahısı, mağaza detalı səhifəsi, hissə axtarışı
  (kateqoriya + marka/model/il + OEM nömrəsi filtrləri).
- **RFQ (`PartRequest`) daxil deyil** — Faza 2-yə saxlanılır, çünki tələb
  edən istifadəçi axını + satıcı bildiriş axını əlavə mürəkkəblikdir və
  MVP-nin "elan yerləşdir, tap" nüvəsi ondan asılı deyil.

### Faza 2 — RFQ və çoxoperatorlu mağazalar

- `PartRequest` / `PartRequestOffer` (Exist.ru-analoqu "tapılmadı, soruş").
- `StoreOperator` MANAGER/STAFF rolları + dəvət axını.
- Mağaza analitikası (baxış sayı, RFQ cavab dərəcəsi).

### Faza 3 — Fərqləndirici xüsusiyyətlər

- VIN-əsaslı axtarış (Amayama modeli) — `Car.vin` sahəsi artıq mövcuddur,
  konseptual olaraq genişləndirilə bilər, amma VIN-decode xarici servisi
  tələb edir (yeni inteqrasiya, ayrıca qiymətləndirmə lazımdır).
  Mağaza reytinq/rəy sistemi (Etsy-analoqu).
  Toplu qiymət siyahısı yükləmə (CSV/Excel import, Emex.ru modeli) —
  böyük mağazalar üçün.
- `verified`/etimad nişanı mağaza üçün (mövcud `DealerVerificationRequest`
  konsepsiyasının analoqu).

---

## 7. Açıq suallar (sahibin qərarı lazımdır)

> **Sual 1 və 2 həll edildi** — bax
> [`multi-business-account-architecture-2026-09-28.md`](../research/multi-business-account-architecture-2026-09-28.md)
> (branch `research/account-architecture`): `User.role` exclusive qalır, dəyişmir;
> Store `Dealer`-dən tam ayrı, öz `StoreOperator` cədvəli ilə idarə olunur (bu sənədin
> §2.2-də artıq təklif edildiyi kimi); eyni istifadəçi həm Dealer, həm Store operator ola
> bilər, sessiyalar URL-scoped "aktiv workspace" + hər sorğuda server-side sahiblik
> yoxlaması ilə qarışmır (ayrıca `SELLER_PART` rolu YARADILMIR).

1. **Rol modeli:** yeni mağaza sahibi üçün ayrıca `User.role = SELLER_PART`
   yaradılsınmı, yoxsa mövcud `DEALER` roluna əlavə flag/permission
   əlavə edilsin? (Bu sənəd §3.2-də ayrıca rol təklif edir, amma bu, `User`
   entity-sinə toxunmaq deməkdir — mövcud rol enum-una təsiri qiymətləndirilməlidir.)
2. **Eyni hesab həm Dealer, həm Store ola bilsin mi?** Texniki maneə yoxdur
   (§2.2), amma UI/dashboard təcrübəsi (hansı panel default açılır, naviqasiya
   necə birləşir) dizayn qərarı tələb edir.
3. **Ödəniş modeli:** mövcud diler axını tam pulsuzdur (`BUSINESS_FLOW.md`
   "Pulsuzdur" qeydi). Mağaza/hissə elanı da pulsuz olacaq, yoxsa bu,
   monetizasiya üçün ilk namizəd vertikaldır? Bu, elan limitləri (saatda/
   gündə say) və "premium" mağaza yerləşdirilməsi kimi məsələlərə təsir edir.
4. **Kateqoriya siyahısının mənbəyi:** turbo.az-ın 8 alt-kateqoriyası ilə
   avtohisse.az-ın 8 mağaza-tipi fərqli təsnifatlardır (biri MƏHSUL
   kateqoriyası, digəri MAĞAZA tipidir). Bu sənəd hər ikisini ayrı saxlayır
   (`PartCategory` = məhsul, `store_type` = mağaza) — sahib bu ayrımı
   təsdiqləməlidir, yoxsa sadələşdirmək istəyirmi?
5. **Media limitləri:** hissə fotoları üçün ayrıca, avtomobil elanından
   asılı olmayan limit dəsti lazımdır (min/max say, ölçü) — konkret ədədlər
   məhsul qərarı tələb edir, bu sənəd yalnız "ayrıca olmalıdır" prinsipini
   qeyd edir (`never-touch-listing-media-validation` qaydasına görə).
6. **RFQ-nun ictimai görünürlüyü:** açıq `PartRequest`-lər bütün mağazalara
   görünsün, yoxsa yalnız uyğun kateqoriyalı mağazalara bildiriş getsin?
   (Emex.ru şəhər-əsaslı hədəfləmə edir — bizdə bu, şəhər + kateqoriya
   kombinasiyası ola bilər.)
7. **"Mağaza" tab-ının UI presedenti:** `SHOWROOM_JOIN_FLOW.md`-də "Mağaza"
   artıq Avto xidmətlər hub-unda passiv tab kimi göstərilir (`Tezliklə`
   etiketi ilə). Bu vertikal aktivləşəndə, giriş nöqtəsi elə həmin hub
   olacaqmı, yoxsa ayrıca `/magazalar` müstəqil bölmə kimi marketinq
   ediləcək?
