# Avto xidmətlər — məhsul axını və kateqoriya modeli

> **Status:** gələcək genişlənmə araşdırması — cari implementasiya scope-u deyil  
> **Tarix:** 2026-09-02  
> **Branch:** `codex/auto-services-flow` (`dev`-dən açılıb)  
> **Cari qərar:** servis, mağaza, İcarə (Rent a Car) və Usta hələlik hazırlanmayacaq.
> Mövcud Avtosalonlar səhifəsi və sadə qoşulma axını üçün əsas sənəd:
> [`SHOWROOM_JOIN_FLOW.md`](./SHOWROOM_JOIN_FLOW.md). İcra task-ı:
> [`tasks/phase-4-public-app/07-auto-services-hub.md`](../tasks/phase-4-public-app/07-auto-services-hub.md).

## 0. Qərar jurnalı — 2026-09-03 (before → after)

| # | Mövzu | Əvvəl (v1) | İndi (2026-09-03) |
|---|---|---|---|
| 1 | İlkin kateqoriyalar | 5 növ: Avtosalon, Avtoservis, Ehtiyat hissələri, Rent a Car, **Usta** | **4 növ**: Avtosalon · Mağaza · Servis · **İcarə** (Rent a Car). **Usta MVP-dən çıxarıldı** — bu sənəddə gələcək kateqoriya kimi qalır (§4.5), amma ilk buraxılışda tab/forma yaradılmır. |
| 2 | Kateqoriya adları (public) | "Avtoservis", "Ehtiyat hissələri mağazası", "Rent a Car" | Qısa çip adları: **Servis**, **Mağaza**, **İcarə** |
| 3 | Tab görünüşü | Yalnız aktiv kateqoriya, "Tezliklə" yoxdur (§3.3, `SHOWROOM_JOIN_FLOW` §3.1) | 4 tab da görünür; Avtosalon aktiv, qalan 3 passiv + **"Tezliklə"** nişanı |
| 4 | Banner copy | "Xidmətinizi Avtoline-da təqdim edin" | Peşəkar/biznes copy: **"Avtomobil biznesinizi Avtoline-da böyüdün"** + "…pulsuz yaradın — minlərlə alıcıya çatın." + çiplər + CTA "Səhifə yarat" |
| 5 | Ödəniş | MVP-yə daxil deyil (§12) | Açıq qərar: **xidmətlər tam pulsuzdur**; banner-də "pulsuz" yazılır, heç bir səthdə tarif copy-si yoxdur |
| 6 | Kart statistikası | "İzləyici/paylaşım sayını ilk versiyaya salmamaq" (§10) | **Təsdiqləndi** — tunel.az-ın İzləyici/Paylaşım kartı kopyalanmır |
| 7 | Kabinet girişi | — | Köhnə `/account/business` kabinet girişi **silinir** (redirect yox); giriş nöqtəsi yalnız Avto xidmətlər banneri |
| 8 | Təsdiq mərhələləri | İki admin təsdiqi (müraciət + salon profili) — §6.1 | **Bir mərhələ:** tək müraciət → tək approve → salon dərhal `ACTIVE`. `verified` etimad nişanı ayrı/sonra. Detal: `SHOWROOM_JOIN_FLOW.md` §6, task §6.1. |
| 9 | Müraciət forması | ad/VÖEN/WhatsApp/checkbox (4 sahə) | **Yenidən işlənir:** məcburi = fəaliyyət növü (select), müraciət edən şəxsin adı, mobil, Avtosalon adı; qalanı optional. Dublikat ad yoxlanışı + logo/cover fallback. Detal: task §6.2–§6.4. |
| 10 | "Rəsmi nümayəndə" marka seçimi | Bizim son edit-də silinmişdi | **Əvvəlki məntiqə qayıdır:** checkbox → tam marka multi-select → admin `OFFICIAL_REPRESENTATIVE` qrantı. `businessType` həmişə `SHOWROOM`. Task §6.5. |
| 11 | §15 qərarları | 5 açıq qərar | 1 → "Avto xidmətlər" (bəli). 2 → yalnız Avtosalon aktiv, qalan 3 passiv, Usta yox. 3 → **VÖEN optional oldu** (task §6.6-Q1). 4 → digər profillər hələ yoxdur, sonra. 5 → Avtoyuma/detailing və Evakuator ayrıca profil deyil (bəli). |
| 12 | Admin biznes müraciətləri (§11) | Ayrı-ayrı, yoxsa vahid? | **Vahid "Səhifə müraciətləri" növbəsi + tip/status çipləri** (task §15). Gələcək tiplər (Mağaza, Servis, İcarə) eyni növbəyə düşür — yeni view/route yox. Tipə görə detal bloku. |
| 13 | Model: Avtosalon vs İmporter | İki ayrı biznes tipi | **"İmporter" ləğv.** Bir tip — Avtosalon; içində **Diler** və **Distributor** rolları. Mövcud IMPORTER dealer-lər Flyway ilə `SHOWROOM`-a (qrantlar qalır). `/idxalcilar`, `help/importer`, importer i18n, footer `İdxalçı üçün`, mobil seller-type IMPORTER — silinir. `DealerBusinessType` enum + `ImporterApplication*` adları saxlanılır (task §15A). |
| 14 | Subtitle sahəsi | Yalnız salon profilində | Müraciətdə **optional subtitle** (`tagline`). "İdxal edirəm" fəaliyyəti burada mətn kimi (§4.1). |

> **Biznes müraciəti (task §6.6):** Q1–Q8 həll olundu. **Admin (§15) və IMPORTER
> silinməsi (§15A):** bütün qərarlar qapalıdır. Yalnız footer sonraya saxlanılıb.

## 1. Məqsəd

Avtoline-da mövcud **Avtosalonlar** təcrübəsini aşağıdakı peşəkar profil növlərinə
genişləndirmək:

1. Avtosalon — **ilk buraxılışda aktiv**
2. Mağaza (ehtiyat hissələri) — sonra
3. Servis (avtoservis) — sonra
4. İcarə (Rent a Car) — sonra
5. Usta — **MVP-dən sonraya təxirə salınıb** (bu sənəddə araşdırma kimi qalır, §4.5)

İlk buraxılışda yalnız Avtosalon funksionaldır; qalan 3 kateqoriya tab-ı "Tezliklə"
nişanı ilə passiv göstərilir. Usta üçün tab da yaradılmır.

Əsas tələb: səhifə yaratmaq qısa və aydın olmalıdır. Bununla yanaşı mövcud
avtosalon/diler, elan yerləşdirmə və **Rəsmi nümayəndə** səlahiyyətləri dəyişməməlidir.

## 2. Araşdırmadan çıxan qərarlar

Yerli kataloqlarda eyni xidmət üçün çoxlu xırda və təkrarlanan adlar var. Məsələn,
ayrı-ayrı “kondisioner kompressor təmiri”, “freon vurulması” və “kondisioner
yuyulması” seçimlərini ilkin formaya çıxarmaq istifadəçini yükləyir. Avtoloq əsas
xidmətləri 8 aydın qrupa yığır; Radar və Vasitə isə real bazardakı uzun quyruğu
göstərir. Google-un biznes kateqoriyası qaydası da biznesin **bir əsas kateqoriya**
seçməsini, əlavə xidmətlərin isə ayrıca göstərilməsini tövsiyə edir.

Bu səbəbdən:

- profil yaradılarkən yalnız **bir əsas profil növü** seçilir;
- xidmətlər idarə olunan, çoxseçimli alt kateqoriyalardır;
- “Rəsmi nümayəndə” profil növü və ya xidmət deyil, yalnız mövcud admin qrantıdır;
- avtomobil markası seçimi yaradılma və müraciət formasında yoxdur;
- istifadəçiyə yüzlərlə xırda seçim göstərilmir;
- yeni xidmət adı tələb olunarsa əvvəlcə “Digər” + sərbəst qeyd kimi qəbul edilir,
  sonra real tələbə əsasən kataloqa əlavə olunur.

### İstinadlar

- [Google Business Profile — əsas və əlavə kateqoriya qaydaları](https://support.google.com/business/answer/7249669)
- [Google — avtomobil salonu, servis və hissə şöbələrinin ayrılması nümunəsi](https://support.google.com/business/answer/3038177)
- [Google Places — automotive place types](https://developers.google.com/maps/documentation/placesinsights/place-types)
- [Avtoloq — yerli əsas xidmət qrupları](https://avtolog.az/)
- [Radar.az — yerli avtomobil xidmətlərinin geniş siyahısı](https://radar.az/)
- [Vasitə.az — Azərbaycan bazarındakı uzun-quyruq usta xidmətləri](https://vasite.az/az/kateqoriyalar/masin-ustasi)
- [Peşə Təhsili üzrə Dövlət Agentliyi — avtomobil təmiri ixtisasları](https://vet.edu.gov.az/files/NewFolder/Pe%C5%9F%C9%99%20istiqam%C9%99tl%C9%99ri.pdf)

## 3. İnformasiya arxitekturası

### 3.1 İctimai adlandırma

Ümumi hub adı: **Avto xidmətlər**

Əsas CTA: **Səhifə yarat**

Alt CTA mətni: **Xidmətinizi Avtoline-da təqdim edin**

`Biznes müraciəti`, `idxalçı müraciəti` və `business application` kimi texniki
ifadələr ictimai naviqasiyada göstərilmir.

### 3.2 URL-lər

Tövsiyə olunan yeni URL-lər:

- `/xidmetler` — ümumi kataloq;
- `/xidmetler/yeni` — vahid yaratma/müraciət forması;
- `/xidmetler/{slug}` — servis, mağaza, Rent a Car və usta profili.

Mövcud SEO və paylaşılmış linkləri pozmamaq üçün:

- `/avtosalonlar` saxlanılır və yalnız avtosalonları göstərir;
- `/avtosalonlar/{slug}` saxlanılır;
- avtosalon profilinin canonical URL-i ilk mərhələdə dəyişdirilmir;
- ümumi hub avtosalon məlumatını da eyni axtarışda göstərə bilər.

### 3.3 Kataloq ekranı

> **Dəyişiklik 2026-09-03:** çip/tab sırası tunel.az referansına uyğunlaşdırıldı —
> banner axtarışdan sonra, kateqoriya tab-larından əvvəl gəlir; tab-lar 4 kateqoriya
> göstərir (Avtosalon aktiv, qalanları "Tezliklə").

Sıralama (ilk buraxılış):

1. Başlıq və ümumi axtarış
2. **Banner** (peşəkar copy + kateqoriya çipləri + "Səhifə yarat")
3. **Kateqoriya tab-ları**: `Avtosalon` (aktiv) · `Mağaza` · `Servis` · `İcarə` (passiv, "Tezliklə")
4. Profil kartları

Gələcək buraxılışlarda əlavə olunur: `Hamısı` çipi, şəhər/xidmət filtrləri, `Usta`
kateqoriyası. Axtarış eyni anda profil adı, şəhər və xidmət adında işləməlidir.

## 4. Kateqoriya və alt kateqoriyalar

### 4.1 Avtosalon

> **Dəyişiklik 2026-09-03:** köhnə "Avtosalon vs İmporter" bölgüsü ləğv. Bir tip —
> **Avtosalon** (`businessType = SHOWROOM`), içində iki rol: **Diler** (adi) və
> **Distributor** (rəsmi nümayəndə). Detal: [`SHOWROOM_JOIN_FLOW.md`](./SHOWROOM_JOIN_FLOW.md) §5,
> task §6.5 / §15A.

**Diler** — "Rəsmi nümayəndəyik" işarələnmir. **Distributor** — işarələnir +
tam marka multi-select; admin approve → `OFFICIAL_REPRESENTATIVE` qrantı.

**Qısa təsvir (subtitle)** — müraciətdə optional sahə. "Avtomobillərin xaricdən
gətirilməsi" kimi fəaliyyət ayrıca tip deyil, burada mətn kimi yazılır; avtosalon
səhifəsi və elan detalı göstərir.

"Əlavə xidmətlər" (müraciətdə açılan bölmə və ya sonrakı profil editi):

- Yeni avtomobil satışı
- İşlənmiş avtomobil satışı
- Sifarişlə avtomobil
- Avtomobil alışı
- Trade-in / barter
- Kredit və lizinq dəstəyi
- Test-drive
- Zəmanət

Qeyd:

- bunlar profil xidmətləridir, elan səlahiyyəti deyil;
- `Rəsmi nümayəndə` (`Rəsmi` nişanı) yalnız admin marka qrantından gəlir;
- elan nişanları: Diler → `Salon`; Distributor + qrant markası → `Rəsmi`;
  by-order seçiləndə həmişə `Sifarişlə` (prioritetli). Mövcud məntiq, dəyişmir.

### 4.2 Avtoservis

İlk səviyyə xidmət qrupları:

- Diaqnostika və texniki baxış
- Yağ və periodik qulluq
- Mühərrik
- Sürətlər qutusu
- Elektrik və elektronika
- Elektrik və hibrid avtomobillər
- Asqı və sükan sistemi
- Əyləc sistemi
- Yanacaq sistemi və dizel avadanlığı
- Kondisioner və istilik sistemi
- Kuzov, dəmirçi və rəngsaz
- Şüşə, fara və optika
- Təkər, disk, balans və razval
- Egzoz, katalizator və turbo
- Avtoyuma, detailing və salon işləri
- Tyuninq, multimedia və aksesuar quraşdırılması
- Evakuator və yolüstü yardım
- Digər

İkinci səviyyə terminlər axtarış sinonimi kimi saxlanmalıdır. Məsələn:

- `Sürətlər qutusu` → avtomat, mexaniki, robot, variator;
- `Elektrik və elektronika` → avtoelektrik, starter, dinamo, kompüter diaqnostikası;
- `Kondisioner` → freon, kompressor, radiator, peç;
- `Təkər və disk` → təkər təmiri, balans, disk bərpası, 3D razval;
- `Kuzov` → dəmirçi, rəngsaz, qaynaq, rəngsiz əzik təmiri.

Bu alt terminlər ilk müraciətdə ayrıca checkbox olmur.

### 4.3 Ehtiyat hissələri mağazası

- Mühərrik hissələri
- Sürətlər qutusu hissələri
- Asqı və sükan hissələri
- Əyləc sistemi
- Elektrik və elektronika
- Kuzov hissələri
- Fara, optika və şüşələr
- Kondisioner və soyutma sistemi
- Filtrlər, yağlar və texniki mayelər
- Akkumulyator
- Təkər və disklər
- Aksesuar və multimedia
- Elektrik/hibrid avtomobil hissələri
- Digər

Aşağıdakılar kateqoriya yox, məhsul atributudur və sonrakı mərhələyə saxlanılır:

- original / alternativ;
- yeni / işlənmiş;
- stokda / sifarişlə;
- çatdırılma var / yoxdur.

### 4.4 Rent a Car

Avtomobil sinifləri:

- Ekonom
- Sedan
- SUV / krossover
- Premium
- Minivan
- Kommersiya avtomobili
- Toy və tədbir avtomobili

Xidmət atributları:

- Günlük icarə
- Aylıq / uzunmüddətli icarə
- Sürücü ilə
- Sürücüsüz
- Hava limanı transferi
- Korporativ icarə
- Çatdırılma

İlk versiyada ayrıca kirayə avtomobili inventarı qurulmur. Profil xidmətləri və
WhatsApp/zəng əlaqəsi kifayətdir; inventar real tələb təsdiqləndikdən sonra ayrıca
məhsul kimi planlanır.

### 4.5 Usta

> **Dəyişiklik 2026-09-03:** Usta ilk buraxılışdan çıxarıldı. Nə tab, nə forma, nə
> data modeli yaradılır. Aşağıdakı material MVP-dən sonrakı mərhələ üçün araşdırma
> kimi saxlanılır.

`Usta` fərdi mütəxəssis profilidir. Avtoservislə eyni xidmət kataloqundan istifadə
edir; ayrıca, təkrarlanan xidmət siyahısı yaradılmır.

Əlavə profil atributları:

- Sabit ünvanda işləyir
- Səyyar xidmət göstərir
- Hər ikisi

Populyar seçimlər yuxarıda göstərilə bilər:

- Avtoelektrik
- Mühərrik ustası
- Sürətlər qutusu ustası
- Diaqnostika
- Kondisioner ustası
- Dəmirçi
- Rəngsaz
- Təkər ustası
- Elektrik/hibrid avtomobil ustası

Bu adlar ümumi servis kataloqundakı qruplara map olunur. Məsələn,
`Avtoelektrik` ayrıca paralel data modeli deyil, `ELECTRICAL_ELECTRONICS` xidmətinin
usta üçün istifadəçi-dostu etiketidir.

## 5. Sadə yaradılma axını

### 5.1 Giriş nöqtələri

Web və mobil üçün eyni girişlər:

- `Avto xidmətlər` kataloqundakı banner;
- kataloq başlığındakı `Səhifə yarat` düyməsi;
- Avtosalonlar səhifəsində `Avtosalon kimi qoşul`;
- hesab daxilində `Səhifələrim`.

İstifadəçi giriş etməyibsə forma birbaşa açılır (login-ə yönləndirmə yoxdur);
mobil nömrə və OTP "Müraciəti göndər" addımında toplanır, müraciət eyni axında
göndərilir. Giriş etmiş istifadəçidə mobil nömrə hesabdan gəlir (read-only).

### 5.2 İlkin forma — bir ekran

#### Hamı üçün məcburi

1. Profil növü
2. Səhifənin adı
3. Şəhər
4. İctimai WhatsApp / telefon

#### Şərti

- `Avtosalon`, `Avtoservis`, `Mağaza`, `Rent a Car`: ünvan
- `Usta`: ünvan və ya xidmət ərazisi + iş forması
- `Avtosalon`: VÖEN (mövcud hüquqi yoxlama qorunursa)
- `Avtosalon`: “Rəsmi nümayəndəyik” məlumatı, yalnız mövcud admin yoxlamasını
  başlatmaq üçün; heç vaxt avtomatik badge vermir

#### İlkin formadan çıxarılır

- marka seçimi;
- ad, soyad və e-poçtun təkrar yazılması — hesabdan götürülür;
- website;
- uzun “şirkət haqqında” mətni;
- iş saatları;
- logo və cover məcburiyyəti;
- bütün xidmət alt kateqoriyalarının seçilməsi;
- sənəd yükləmə (məhsul/hüquqi qərar ayrıca verilməyənədək).

#### İstəyə bağlı

- qısa qeyd, maksimum 300 simvol;
- bir logo/profil şəkli.

Əsas CTA: **Göndər**

Formanın məqsədi 30–60 saniyədə tamamlanmaqdır.

### 5.3 Göndərdikdən sonra

Ümumi status dili:

- `Yoxlanılır`
- `Təsdiqləndi`
- `Düzəliş tələb olunur`

Texniki `PENDING`, `REJECTED`, `dealer`, `importer application` terminləri UI-da
göstərilmir.

## 6. Təsdiq və profil həyat dövrü

### 6.1 Avtosalon — iki mərhələ → bir mərhələ (2026-09-03 dəyişikliyi)

> **Dəyişiklik:** əvvəl iki admin təsdiqi vardı (müraciət + salon profili). İndi
> tək müraciət, tək təsdiq. Detal: [`SHOWROOM_JOIN_FLOW.md`](./SHOWROOM_JOIN_FLOW.md)
> §6 və [`tasks/phase-4-public-app/07-auto-services-hub.md`](../tasks/phase-4-public-app/07-auto-services-hub.md) §6.1.

**Əvvəl (v1):**
```text
Sadə müraciət → admin təsdiqi → diler profili DRAFT → profil tamamlanır
  → İKİNCİ profil yoxlaması → READY → istifadəçi aktivləşdirir → ACTIVE
```

**İndi (v2):**
```text
Müraciət (əsas + istəyə bağlı sahələr birlikdə) → admin təsdiqi (BİR dəfə)
  → salon dərhal ACTIVE / Avtosalonlar kataloqu
  → sahib profili istənilən vaxt edit edir (admin təkrar baxışı yoxdur)
```

Dəyişməyənlər:

- `DEALER` rolu, elan yaratma səlahiyyətləri, stok və `Sifarişlə` məntiqi;
- `Rəsmi nümayəndə` admin marka qrantı (`OFFICIAL_REPRESENTATIVE`);
- elan kartı nişanları (Rəsmi / Salon / Sifarişlə — Sifarişlə prioritetli);
- mövcud `/avtosalonlar` profili və URL-ləri.

Dəyişənlər:

- ikinci salon-profili yoxlama mərhələsi ləğv (`salonStatus` DRAFT→READY axını,
  `/dashboard/verification` submit gate);
- `verified` etimad nişanı ayrı, sonrakı, istəyə bağlı proses kimi qalır;
- müraciət forması sahələri (task §6.2), dublikat ad yoxlanışı, logo/cover fallback.

### 6.2 Digər profillər — qısa yol

```text
Sadə müraciət
  → admin yoxlaması
  → profil ACTIVE
  → sahib profili istənilən vaxt zənginləşdirir
```

Servis, mağaza, Rent a Car və usta üçün ikinci “profil təsdiqi” mərhələsi olmur.
İlkin məlumatlar public kart üçün kifayət edir. Sonradan əlavə edilən şəkil, iş
saatı, təsvir və xidmətlər ayrıca qaralama məcburiyyəti yaratmır; təhlükəli mətn
və media ümumi moderasiya ilə yoxlanır.

### 6.3 İmtina əvəzinə düzəliş

Normal natamamlıq üçün `İmtina edildi` əvəzinə:

- status: `Düzəliş tələb olunur`;
- admin bir konkret səbəb yazır;
- mövcud müraciət açılıb yenilənir;
- təkrar müraciət yeni dublikat sətir yaratmır.

Spam, saxta biznes və qayda pozuntusu üçün ayrıca `Bloklandı` statusu olmalıdır.

## 7. Web UX

### Kataloq

- desktop: banner axtarışın altında üfüqi;
- mobil web: banner kateqoriya çiplərinin altında kompakt;
- CTA istifadəçini `/xidmetler/yeni` ünvanına aparır;
- avtosalon filtrində CTA mətni `Avtosalon kimi qoşul` ola bilər.

### Forma

- desktop-da maksimum 640–720 px en;
- bir card, bir əsas CTA;
- profil növləri ikonlu kartlar;
- növ seçildikcə yalnız zəruri şərti sahələr açılır;
- mobil nömrə mövcud hesab nömrəsi ilə avtomatik doldurula bilər, amma “ictimai
  göstəriləcək” qeydi açıq yazılır.

## 8. Mobil UX

- `Avto xidmətlər` kataloqunda eyni kateqoriya sırası;
- əsas növlər horizontal chip deyil, ilk seçimdə 2 sütunlu iri kartlar;
- forma bir səhifədir, ayrıca wizard deyil;
- klaviatura açıq ikən CTA safe-area üzərində görünür;
- uğurlu göndərişdən sonra status ekranı və `Səhifələrimə keç` düyməsi;
- push bildiriş: təsdiq və ya tələb olunan düzəliş.

## 9. Data model tövsiyəsi

### 9.1 Kritik sərhəd

`DealerBusinessType` enumuna `SERVICE`, `STORE`, `RENTAL`, `MASTER` əlavə etmək
olmaz. Cari `DEALER` rolu elan yaratma, diler dashboard-u və `Sifarişlə` qaydalarına
bağlıdır. Bu genişləndirmə servis və ustaya səhvən avtomobil satıcısı səlahiyyəti
verə bilər.

### 9.2 Yeni ümumi model

Tövsiyə olunan cədvəllər:

#### `business_profiles`

- `id`
- `owner_user_id`
- `primary_type`: `DEALER`, `SERVICE_CENTER`, `PARTS_STORE`, `RENTAL`, `MASTER`
- `status`: `PENDING`, `CHANGES_REQUIRED`, `ACTIVE`, `SUSPENDED`
- `name`, `slug`
- `city`, `address`, `service_area`
- `phone`, `whatsapp`
- `description`, `logo_url`, `cover_url`, `working_hours`
- `work_mode`: `FIXED`, `MOBILE`, `BOTH` — əsasən usta üçün
- audit/moderasiya sahələri

#### `service_categories`

- stabil `code`
- əsas qrup
- AZ/EN/RU adları
- profil növlərinə uyğunluq
- sıralama və aktivlik

#### `business_profile_services`

- `business_profile_id`
- `service_category_id`

#### `business_profile_applications`

- ilkin qısa müraciət snapshot-u
- status və admin qeydi
- bir istifadəçi + profil növü üzrə bir aktiv müraciət

### 9.3 Mövcud dilerlə əlaqə

Mərhələli və aşağı riskli seçim:

1. Mövcud `dealers` və bütün diler axınına toxunmamaq.
2. Yeni profil növlərini `business_profiles` daxilində qurmaq.
3. `/xidmetler` API-sində avtosalonları mövcud dealer read-model-dən, digərlərini
   `business_profiles`-dan birləşdirmək.
4. Real istifadə sübut olunduqdan sonra dealer üçün optional
   `business_profile_id` əlaqəsi ilə vahid modelə keçidi ayrıca migrasiya etmək.

Bu yanaşma böyük və geri dönüşü çətin dealer migrasiyasını MVP-nin qarşısından
çıxarır.

## 10. Profil kartı və detalı

### Kataloq kartında

- logo və ya profil şəkli;
- ad;
- əsas profil növü;
- şəhər / qısa ünvan;
- 2–3 əsas xidmət;
- `Təsdiqlənmiş` və ya `Rəsmi nümayəndə` badge-i yalnız real statusdan;
- `Zəng et` və `WhatsApp`.

İzləyici/paylaşım sayını ilk versiyaya salmamaq tövsiyə olunur; bunlar əsas qərar
məlumatı deyil və boş profilləri zəif göstərə bilər.

### Detal səhifəsində

- cover + logo + ad;
- kateqoriya və status;
- ünvan/xidmət ərazisi;
- əlaqə CTA-ları;
- xidmətlər;
- haqqında, iş saatları, foto qalereya;
- xəritə sonrakı mərhələ;
- rəy/reytinq ayrıca məhsul mərhələsi — saxta rəy müdafiəsi olmadan MVP-yə daxil
  edilmir.

## 11. Admin axını

> **Qərar (2026-09-03):** ayrı-ayrı bölmələr YOX — **bir vahid növbə + tip filtri**.
> Detallı: [`tasks/phase-4-public-app/07-auto-services-hub.md`](../tasks/phase-4-public-app/07-auto-services-hub.md) §15.
> IMPORTER biznes tipi silinir — §15A.

Vahid növbə: **Səhifə müraciətləri** (route `/business-applications` qalır).

Çiplər:

- **Tip:** `Hamısı · Avtosalon` (hələlik). Mağaza / Servis / İcarə tip qurulanda
  çip əlavə olunur. Usta yoxdur.
- **Status:** `Gözləyir · Təsdiqləndi · Düzəliş tələb olunub · İmtina · Bloklu`.

Cədvəl: Ad · Tip (badge) · Müraciətçi · Tarix · əməliyyatlar. Detal modalı ümumi
blok + `primaryType`-a görə tip-fərqli blok göstərir.

Admin əməliyyatları: **Təsdiqlə · Düzəliş tələb et · Blokla**.

Avtosalon approve → tək mərhələli axın (§6.1): salon dərhal `ACTIVE`. Köhnə
"salon profili yoxlaması" admin ekranı silinir; `verified` etimad axını ayrı qalır.
Gələcək tiplər üçün approve → ümumi profil aktivləşir. `Rəsmi nümayəndə` marka
qrantı məntiqi saxlanılır.

## 12. MVP sərhədi

### MVP-yə daxildir

- 5 əsas profil növü;
- bu sənəddəki idarə olunan xidmət kataloqu;
- ümumi axtarış və şəhər/kateqoriya filtri;
- qısa yaratma forması;
- admin təsdiqi/düzəliş tələbi;
- public kart və profil;
- zəng və WhatsApp;
- web + mobil parity;
- mövcud Avtosalonlar/dealer məntiqinin qorunması.

### MVP-yə daxil deyil

- onlayn rezervasiya;
- qiymət siyahısı və ödəniş;
- ehtiyat hissəsi inventarı;
- Rent a Car inventarı;
- çat və daxili mesajlaşma;
- rəy/reytinq;
- xəritədə radius axtarışı;
- kampaniya və ödənişli irəli çəkmə;
- filialların kompleks idarəsi.

## 13. Mərhələli icra

### Mərhələ 0 — qərar

- bölmə adı;
- 5 profil növünün təsdiqi;
- xidmət qruplarının son siyahısı;
- avtosalon üçün VÖEN-in ilkin formada qalıb-qalmaması;
- digər profillərin admin təsdiqindən dərhal sonra aktivləşməsi.

### Mərhələ 1 — foundation

- DB migration və domain modeli;
- xidmət kataloqu seed;
- müraciət və admin API-ləri;
- icazə testləri (service owner heç vaxt dealer listing hüququ almır).

### Mərhələ 2 — web

- `/xidmetler` kataloqu;
- sadə yaratma forması;
- status və profil idarəsi;
- public detail;
- admin növbəsi.

### Mərhələ 3 — mobil

- web ilə eyni contract;
- kataloq, forma, status və detail;
- deep link və push bildirişləri.

### Mərhələ 4 — ölçmə və genişlənmə

- ən çox axtarılan xidmətlər;
- “Digər” daxilində yazılan yeni ehtiyaclar;
- formadan çıxma faizi;
- müraciət → təsdiq müddəti;
- zəng/WhatsApp conversion-u;
- dataya əsasən yeni kateqoriyalar və inventar məhsulları.

## 14. Qəbul meyarları

- Yeni istifadəçi 60 saniyə daxilində müraciət göndərə bilir.
- İlkin ekranda maksimum 4 məcburi ümumi sahə görünür.
- Marka seçimi heç bir yeni müraciətdə yoxdur.
- Usta sabit ünvan olmadan xidmət ərazisi ilə müraciət edə bilir.
- Servis və usta eyni xidmət kataloqundan istifadə edir.
- Servis/mağaza/usta/Rent a Car sahibi `DEALER` elan səlahiyyəti qazanmır.
- Mövcud avtosalon URL-ləri, statusları, elanları və rəsmi nümayəndə qrantları
  dəyişmir.
- Web və mobil eyni API contract və status dilindən istifadə edir.
- İctimai telefonun yayımlanacağı göndərmədən əvvəl açıq göstərilir.

## 15. Qərarlar — həll olunmuş (2026-09-03)

1. ✅ Ümumi bölmənin adı **`Avto xidmətlər`** olur.
2. ✅ İlk buraxılışda **yalnız Avtosalon aktiv**; Mağaza / Servis / İcarə tab-ları
   passiv ("Tezliklə"); **Usta yoxdur** (MVP-dən sonraya).
3. ✅ Avtosalon üçün **VÖEN müraciətdə optional** (task §6.6-Q1). `verified`
   etimad nişanı üçün sonra toplanır. Məcburi sahələr: fəaliyyət növü, müraciət
   edən şəxsin adı, mobil, Avtosalon adı.
4. ⏸ Servis, mağaza, İcarə hələ hazırlanmır — public-olma qaydası həmin
   kateqoriyalar qurulanda müəyyənləşir. İlk buraxılış üçün aktual deyil.
5. ✅ `Avtoyuma/detailing` və `Evakuator` **ayrıca profil deyil**, Avtoservis xidməti
   alt kateqoriyası kimi qalır.

### İlk buraxılış üçün açıq qalan (footer — təsdiq gözləyir)

- `footer.businessApply` linki silinən `/account/business` route-una bağlıdır —
  meyl **Avto xidmətlər hub-una (`/avtosalonlar`)** yönləndirməkdir, amma yekun
  qərar hələ verilməyib (düşünülür).
- Köhnə guide (`footer.dealersHelp` → `/komek/avtosalonlar`) **Avto xidmətlər guide-i**
  olur, yeni marşrut **`/komek/avto-xidmetler`**. Marşrut qərarı verilib; məzmun,
  köhnə route redirect/silinmə və `PATH_DEALERS_HELP` sabitinin yenilənməsi **sonraya
  saxlanılıb**.
