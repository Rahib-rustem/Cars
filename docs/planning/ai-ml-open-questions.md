# AI/ML — açıq suallar

> **Status:** qərar gözləyir. Kod yoxdur. Bu sənəd AI/ML spesifikasiyasını yazmağa başlamazdan
> əvvəl cavablanmalı olan sualları toplayır.
> **Tarix:** 2026-12-08.
> **Əlaqəli:** [`ai-features-roadmap.md`](./ai-features-roadmap.md) (funksiya siyahısı),
> [`docs/AI.md`](../AI.md) (indiki moderasiya).

## Qərarlar (2026-12-08, sahibkar)

1. **Hədəf öz modelimizdir.** Training və fine-tuning olacaq. Öz modelimizi tədricən, istifadəçilərin
   yüklədiyi real maşın məlumatları əsasında yaradırıq.
2. **Sistem nəyi tanımalıdır:** marka, model, nəsil və restaylinq, il, rəng, ban növü və şəkildən
   görünən digər xüsusiyyətlər.
3. **Avtomatlaşdırılacaq proseslər:**
   - qiymət analizi və bazar qiymətinin təklifi;
   - marka və modelə uyğun elan təsviri;
   - şəkil yüklənən kimi formun avtomatik doldurulması. Model əmindirsə, marka, model, restaylinq və
     digər sahələr özü dolur.
4. **Mərhələlər:**
   - **Mərhələ 1 (indi):** elan yaratma axını dəyişmir. Datanın yığılmasına və modelin öyrədilməsinə
     başlanır.
   - **Mərhələ 2 (sonra):** model kifayət qədər dəqiq olanda elan yaratma axını dəyişdirilir:
     şəkildən avtomatik doldurma, qiymət təklifi, təsvir.
5. **LLM hələ söndürülmür.** İndiki LLM moderasiyası (Gemini) işləməyə davam edir. Öz modellərimiz
   paralel inkişaf etdirilir. LLM yalnız öz model kifayət qədər dəqiq olanda söndürüləcək. Yeni AI
   funksiyaları (şəkildən tanıma, qiymət, təsvir) LLM üzərində qurulmur, birbaşa öz modellər üzərində
   qurulur.
   - **İzləmə:** öz modelin hər qərarı LLM-in və adminin qərarı ilə yanaşı loglanır. Dəqiqlik statistikası
     (üst-üstə düşmə faizi, səhv rədd, səhv dərc) mütəmadi izlənir. LLM-in söndürülməsi bu statistikaya
     baxılaraq qərarlaşdırılır.
6. **Əsas məqsəd admin moderasiyasını minimuma endirməkdir.** Sistem elanın özündən "dərc etmək olar" və ya
   "olmaz" qərarını verməlidir. Bunun üçün aşağıdakıları tanımalıdır:
   - **şəkil və video:** maşındırmı, yoxsa maşın deyil;
   - **mətn:** avtomobillə bağlıdırmı;
   - **18+ və zorakılıq:** mətndə, şəkildə və videoda.

   Belə məzmunun yüklənməsinin qarşısı alınmalıdır.

### Bu qərarların nəticəsi — moderasiya ilk öz model olur

| Yoxlama | Nəyi tanıyır | Başlanğıc nöqtəsi (LLM yox) |
|---|---|---|
| Şəkil: maşındırmı | "maşın / maşın deyil" | Açıq vision modeli (CLIP və ya ConvNeXt ailəsi), bizim şəkillərlə fine-tune |
| Şəkil və video: 18+ / zorakılıq | NSFW, qan, silah | Açıq NSFW təsnifatçısı (videoda kadrlar çıxarılıb eyni modelə verilir), fine-tune |
| Mətn: avtomobilə aiddirmi | mövzu | Çoxdilli kiçik mətn modeli (XLM-R ailəsi), AZ/RU/EN üzrə fine-tune |
| Mətn: 18+ / təhqir / zorakılıq | toksiklik | Eyni çoxdilli model, ayrıca baş (head) ilə |
| Qərar | dərc et / rədd et / adminə göndər | Yuxarıdakı balların cəmi və həddlər. Admin yalnız qeyri-müəyyən halları görür |

Bu modellər CPU-da işləyə bilər. Ayrıca Python servisi kimi qurulur (öyrətmə PyTorch, işlətmə ONNX/CPU).
Mövcud yerli qaydalar (`ListingRuleChecker`: telefon, link, şəkil sayı, bulanıqlıq) qalır.

### Bu qərarların açdığı yeni suallar

1. **Keçid vaxtı:** ~~LLM nə vaxt söndürülür?~~ Cavablanıb (qərar 5): LLM hələ işləyir. Öz model kölgə
   rejimində LLM ilə yanaşı işləyir, nəticələri müqayisə olunur. Açıq qalan sual: LLM-i söndürmək üçün
   hansı göstərici kifayətdir (məsələn, son N elanda LLM ilə 95%+ üst-üstə düşmə)?
2. **Yükləmə anında bloklama:** "yüklənməsinin qarşısı alınsın" deməkdir ki, şəkil və video yükləmə anında
   yoxlanır, elan göndərilmədən əvvəl. Bu gün AI yalnız elan göndəriləndən sonra işləyir. Yükləmə anında
   rədd edilən fayl istifadəçiyə səbəblə göstərilsinmi ("şəkildə maşın tapılmadı")?
3. **Avtomatik rədd həddi:** model hansı əminlikdə özü rədd etsin? Səhv rədd real satıcını itirir, səhv
   dərc isə pis məzmunu saytda göstərir. Hansı səhv daha ağırdır?
4. **AZ dilində data:** azərbaycanca toksiklik və mövzu üzrə hazır data çox azdır. İlk etiketləri kim
   hazırlayır? Adminlərin rədd və təsdiq qərarları bu datanın əsas mənbəyi olsunmu?
5. **Fırıldaq və saxta elan:** fırıldaq (yalnız beh tələbi, şübhəli qiymət, başqa saytdan oğurlanmış şəkil)
   indi LLM ilə tutulur (bu davam edir). Öz modelə keçəndə bu qaydalar + qiymət statistikası + şəkil dublikatı yoxlaması ilə
   əvəz olunsunmu? Yoxsa fırıldaq ayrıca model olacaq?
6. **Su nişanı və başqa saytın ekran görüntüsü:** bunlar da ayrıca sinif kimi öyrədilsinmi?

Bu qərarlarla aşağıdakı suallardan bəziləri cavablanıb: §1.2, §2.8 (yeni funksiyalar üçün yeni LLM provayderi yox), §3.1, §3.5
(yeni vision LLM mərhələsi yox, birbaşa öz model) və §4.1 (ilk model moderasiyadır). Qalan suallar
mərhələ 1-in spesifikasiyası üçün lazımdır. Ən vacibləri §6-dadır.

## 0. Bu gün nə var

| Sahə | Vəziyyət |
|---|---|
| Elan moderasiyası | Var. Ardıcıllıq: yerli qaydalar → OpenAI Moderation (pulsuz) → Gemini 2.5 Flash (mətn + 6 şəkilə qədər) → etibar yoxlaması. Gemini işləməsə gpt-4o-mini-yə keçir (yalnız mətn) |
| Video moderasiyası | Planda var, prod-da işləmir |
| Öz modelimiz | Yoxdur. Hamısı hazır modellərin API-si ilə işləyir |
| Şəkildən maşın tanıma | Yoxdur |
| Data | Prod-da indi 0 real elan və 159 moderasiya qeydi var (test datası silinib). Öz modeli öyrətmək üçün data hələ yoxdur |
| İnfrastruktur | Vatan VDS (GPU yoxdur), R2, Docker Compose, backend Java/Spring |

## 1. Ümumi suallar (hər şeyə aiddir)

1. **Məqsəd:** AI/ML-dən əsas gözlənti nədir: moderasiya xərcini azaltmaq, admin işini azaltmaq,
   elan verməyi sürətləndirmək, yoxsa saxtakarlığı tutmaq? Prioritet sırası necədir?
2. **Hazır model, yoxsa öz modelimiz:**
   - Başlanğıcda hazır model API-ləri (Gemini, Claude, OpenAI) kifayətdirmi?
   - Öz modelə keçmək üçün meyar nədir? Məsələn: aylıq API xərci X ₼-dan çox olanda, və ya N real elan yığılanda.
3. **Komanda:** ML işini kim aparacaq: daxili Python/ML mühəndisi, freelancer, yoxsa yalnız API inteqrasiyası? Python servisini kim saxlayacaq?
4. **Python servisi:** ML ayrıca Python (FastAPI) servisi kimi qurulsunmu? Yoxsa API çağırışları Java-da qalsın, Python yalnız öz model lazım olanda gəlsin?
5. **Büdcə:**
   - AI üçün aylıq limit nə qədərdir? İndiki təxmin: gündə 100 elanda ayda ~$3–30.
   - GPU üçün pul ayrılırmı? GPU-lu server və ya bulud GPU (öyrətmə üçün saatlıq).
6. **Data və hüquq:**
   - İstifadəçi şəkilləri və elan mətnləri modeli öyrətmək üçün işlədilə bilərmi?
   - İstifadə şərtlərinə və məxfilik siyasətinə bu barədə bənd lazımdırmı? Azərbaycanın fərdi məlumatlar qanunu necə tətbiq olunur?
7. **Kənar mənbə datası:** mənbə saytın (turbo.az) şəkil və elanları öyrətmə üçün **istifadə olunmamalıdır**. Bu, hüquqi risk yaradır və bizim "mənbə datası prod-a çıxmır" qaydamıza ziddir. Bunu qəti qayda kimi təsdiqləyirikmi?
8. **Şəkillərin xaricə göndərilməsi:** elan şəkilləri xarici AI provayderinə (Google, OpenAI) göndərilir. Bu qəbul olunurmu, yoxsa bəzi hallarda şəkillər serverdən çıxmamalıdır?
9. **Dil:** AZ, RU, EN. Model cavabları və rədd səbəbləri hansı dillərdə olmalıdır?
10. **Keyfiyyətin ölçülməsi:**
    - Hər funksiya üçün test dəsti (eval) kim hazırlayır?
    - Qəbul həddi nədir? Məsələn: moderasiyada yanlış rədd ≤ 2%, qaçırılan qadağan elan ≤ 1%.

## 2. Elan moderasiyası

1. **Avtomatik dərc:** etibarlı satıcı və AI `APPROVE` olanda elan dərhal aktiv olsunmu?
   - Etibarlı satıcının meyarları nədir: dealer statusu, N təsdiqlənmiş elan, hesabın yaşı?
   - Yeni istifadəçinin hər elanı adminə getsinmi?
2. **Rədd, yoxsa adminə:** AI `REJECT` deyəndə elan avtomatik rədd olunsun, yoxsa admin təsdiqləsin? Hansı qayda pozuntularında avtomatik rədd qəbul edilir: porno, fırıldaq, kontakt məlumatı?
3. **Qaydalar siyahısı:** [`AI.md`](../AI.md)-dəki siyahı tamdırmı? Əlavə ediləsi:
   - nömrə nişanı görünən şəkil;
   - içində insan olan şəkil;
   - başqa saytın loqosu;
   - stok şəkil;
   - qəzalı maşının gizlədilməsi;
   - qiymət uyğunsuzluğu;
   - eyni maşının təkrar elanı.
4. **Video:** video moderasiyası nə vaxt lazımdır? Neçə kadr yoxlansın? Xərc limiti nədir?
5. **Şəkil ilə form uyğunluğu:** form "Toyota Camry", şəkil isə BMW göstərirsə nə edilsin: rədd, adminə göndərmək, yoxsa satıcıya xəbərdarlıq?
6. **İtiraz (apelyasiya):** satıcı AI-ın rəddinə itiraz edə bilsinmi? İtirazı kim, neçə saata baxır?
7. **Admin qərarı ilə öyrənmə:** admin AI-ın qərarını dəyişəndə bu qeyd edilsin və gələcəkdə öyrətmə datası kimi işlədilsinmi? Bu, öz modelə keçidin əsas datası olacaq.
8. **Provayder:**
   - Gemini əsas qalsın, yoxsa başqa model (Claude və s.) ilə müqayisə edilsin?
   - Ehtiyat provayder lazımdırmı və yalnız mətnlə kifayətlənirikmi?
9. **Gözləmə müddəti:** satıcı moderasiya nəticəsini nə qədər gözləyə bilər? Bu gün AI elan göndəriləndən sonra işləyir.

## 3. Şəkildən maşın tanıma (marka / model / nəsil)

1. **Məqsəd:** tanıma nə üçün istifadə olunur? Variantlar:
   - (a) elan formasını avtomatik doldurmaq;
   - (b) moderasiyada form ilə şəkli tutuşdurmaq;
   - (c) şəkillə axtarış;
   - (d) hamısı.
2. **Dəqiqlik səviyyəsi:** marka kifayətdirmi, yoxsa model, nəsil, hətta ban növü də lazımdır? Nəsil səviyyəsi xeyli çətindir (restaylinq fərqləri).
3. **Kataloqa bağlanma:** nəticə mütləq bizim kataloqun id-lərinə (marka → model → nəsil) çevrilməlidir. Model kataloqda olmayan maşını tanıyanda nə edilsin?
4. **Etibar həddi:** hansı əminlik səviyyəsində form avtomatik doldurulsun? Hansı səviyyədə yalnız təklif olunsun? Hansında heç nə göstərilməsin? Son qərar həmişə istifadəçidədirmi?
5. **Yol:**
   - ~~Mərhələ 1: vision LLM (Gemini və ya Claude) şəkli görür və kataloq siyahısından seçir.~~ Qərar 5 ilə ləğv olunub: yeni funksiyalar LLM üzərində qurulmur.
   - Mərhələ 2: öz təsnifat modeli (PyTorch, hazır modelin üzərində fine-tune). Data və GPU tələb edir.
   - Mərhələ 1 ilə başlamaq qəbul olunurmu?
6. **Öyrətmə datası:**
   - Öz modelə keçəndə şəkillər haradan gələcək: yalnız öz elanlarımızdan, yoxsa lisenziyalı açıq datasetlərdən (məsələn, Stanford Cars və oxşarları)? Bu datasetlərin lisenziyası kommersiya istifadəsinə icazə verirmi?
   - Etiketləri kim yoxlayacaq?
7. **Hansı markalar:** bütün kataloq (364 marka), yoxsa yerli bazarda populyar 20–30 marka?
8. **Harada işləyir:** server (CPU-da kiçik model), API, yoxsa telefonda (mobil tətbiqdə)?

## 4. Öz modelin yaradılması (ümumi ML prosesi)

1. **İlk model hansı olsun:** moderasiya, maşın tanıma, qiymət təxmini, yoxsa dublikat aşkarlama?
2. **Datanın yığılması:**
   - Admin qərarları, rədd səbəbləri və düzəldilmiş form sahələri sistemli yığılmağa indidən başlasınmı?
   - Bunun üçün baza sxemi lazımdır.
3. **Etiketləmə:**
   - Kim etiketləyəcək: adminlər, xarici xidmət, yoxsa AI ilkin etiket qoyub insan yoxlayacaq?
   - Etiketləmə üçün admin panelində ekran lazımdırmı?
4. **Öyrətmə infrastrukturu:**
   - Öyrətmə harada aparılacaq: bulud GPU (saatlıq), yoxsa lokal kompüter?
   - Model faylları harada saxlanacaq (R2) və versiyalaşdırılacaq?
5. **İşə salma:** model Python servisində işləsin, yoxsa ONNX formatında Java-dan? Server CPU-su kifayət edirmi, yoxsa GPU lazımdır?
6. **Yeniləmə:**
   - Model nə qədər tez-tez yenidən öyrədilsin?
   - Köhnə ilə yeni model necə müqayisə edilsin (A/B, kölgə rejimi)?
7. **Uğursuzluq:** model işləməyəndə və ya zəif cavab verəndə nə olur? İndiki qayda: AI işləmirsə, elan adminə gedir, sayt dayanmır. Bu qayda bütün ML üçün də keçərlidirmi?

## 5. Digər mümkün istiqamətlər — lazımdırmı?

| # | İstiqamət | Sual |
|---|---|---|
| 1 | Nömrə nişanını avtomatik gizlətmək (blur) | Məcburi olsun, yoxsa satıcı seçsin? |
| 2 | Şəkil keyfiyyəti (bulanıq, qaranlıq, kadr) | Bu gün qayda ilə yoxlanılır (ölçü, bulanıqlıq). AI ilə gücləndirilsinmi? |
| 3 | Zədə aşkarlama | Elanda "qəzalı" qeydi ilə uyğunluq yoxlansınmı? |
| 4 | Dublikat və oğurlanmış şəkil aşkarlama | Eyni şəkil başqa elanda varsa nə edilsin? |
| 5 | Qiymət təxmini | Real satış datası olmadan mənası yoxdur. Nə vaxt başlayaq? |
| 6 | AI ilə elan təsviri, təbii dildə axtarış | [`ai-features-roadmap.md`](./ai-features-roadmap.md)-də var. Bu sənədə daxil edilsinmi? |

## 6. Mərhələ 1 üçün ən vacib suallar

Mərhələ 1-də elan axını dəyişmir. Bu mərhələdə görülən iş: data toplanır, model öyrədilir və kölgə
rejimində yoxlanılır. Kölgə rejimi o deməkdir ki, model işləyir, amma istifadəçi onun cavabını görmür.
Biz nəticəni istifadəçinin seçdiyi ilə müqayisə edirik.

1. **Öyrətmə üçün razılıq:** istifadə şərtlərinə "yüklənən şəkil və elan məlumatları xidməti yaxşılaşdırmaq
   üçün, o cümlədən model öyrətmək üçün istifadə oluna bilər" bəndi əlavə edilsinmi? Hüquqi baxış lazımdırmı?
2. **Pulsuz etiket:** hər elanda satıcı marka, model, nəsil, il, rəng və bəni özü seçir. Bu, şəkillər üçün
   hazır etiketdir. Bu cütlər ("şəkil → satıcının seçimi + admin təsdiqi") indidən ayrıca öyrətmə dəsti kimi
   saxlansınmı? Yalnız admin təsdiqindən keçən elanlar götürülsünmü?
3. **Silinən elan:** elan silinəndə onun şəkilləri öyrətmə dəstində qalsınmı, yoxsa dəstdən də silinsin?
4. **Data həddi:** model, məsələn, marka və model üzrə hər sinifdə ən azı 50–100 şəkil yığılanda öyrədilsin.
   Prod-da indi real elan yoxdur. Bu hədd qəbul olunurmu?
5. **Başlanğıc nöqtəsi:** sıfırdan model öyrədilmir. Açıq və kommersiya istifadəsinə icazə verən hazır vision
   modeli (məsələn, ConvNeXt, ViT, CLIP ailəsi) bizim data ilə fine-tune edilir. Bu yanaşma qəbuldurmu?
6. **Data azdırsa nə edək:** data az olanda ilk etiketləri indiki LLM moderasiyasının qərarları və hazır
   açıq model (məsələn, CLIP ilə "maşın / maşın deyil") qoysun, admin yoxlasın. Öz modelimiz sonra həmin etiketlərlə
   öyrədilsin. Razısınızmı?
7. **İnfrastruktur:** öyrətmə bulud GPU-da, saatlıq ödənişlə aparılsın. Model R2-də saxlanılsın. İşə salma
   ayrıca Python (FastAPI) servisində, əvvəlcə CPU-da olsun. Bu plan qəbuldurmu?
8. **Rəng və il:** rəngi model şəkildən tanıya bilər. İli isə adətən yalnız nəsil aralığı qədər dəqiq
   tanımaq olur (məsələn, 2018–2021). İl üçün aralıq kifayətdirmi?
9. **Qiymət təklifi:** satış datası yoxdur, yalnız elan qiyməti var. Bazar qiyməti əvvəlcə elan qiymətlərindən
   hesablansın (indiki `MarketPriceService` kimi), ML modeli isə data yığılandan sonra gəlsin. Belə olsunmu?
10. **Təsvir:** LLM olmadan təsviri iki yolla yazmaq olar:
    - (a) şablon: tanınan sahələr və kataloq məlumatından AZ/RU/EN mətn yığılır. Sadədir, data tələb etmir;
    - (b) kiçik açıq mətn modeli, bizim elan mətnləri ilə fine-tune edilir.

    Əvvəlcə (a) ilə başlanılsınmı?

## 7. Növbəti addım

Bu suallar cavablanandan sonra hər istiqamət üçün ayrıca spesifikasiya yazılacaq. Hər spesifikasiyada bunlar olacaq:
- məqsəd;
- axın;
- data;
- xərc;
- test dəsti;
- qəbul həddi;
- uğursuzluq halları.

## 8. Texnologiya yığını (qərar: AI/ML işləri Python ilə aparılır)

Mövcud Spring Boot backend qalır. AI/ML işləri ayrıca Python servisində aparılır. Backend bu servisi
HTTP ilə çağırır.

| Sahə | Texnologiya |
|---|---|
| Dil və mühit | Python 3.12, `uv` (paket və mühit idarəsi), `ruff` (lint və format), `mypy`, `pytest` |
| API servisi | FastAPI + Uvicorn, Pydantic v2 |
| Baza | Postgres (mövcud), SQLAlchemy 2 + Alembic (yalnız ML cədvəlləri), `psycopg` |
| Növbə və fon işləri | Redis (mövcud) + Celery və ya RQ: ağır yoxlamalar və video kadrları |
| Fayllar | R2, `boto3` ilə: `ml-dataset/` və `ml-models/` prefiksləri |
| Şəkil və video | Pillow, OpenCV, ffmpeg |
| Öyrətmə | PyTorch, `timm` (şəkil), Hugging Face `transformers` və `datasets` (mətn), `open_clip` |
| Cədvəl modelləri | scikit-learn, LightGBM (qiymət) |
| İşlətmə | ONNX Runtime, CPU-da; GPU lazım olsa sonra əlavə olunur |
| Təcrübə və model qeydiyyatı | MLflow (öz serverimizdə) |
| Etiketləmə | Label Studio (öz serverimizdə): admin etiketləri yoxlayır |
| Monitorinq | Prometheus metrikaları + strukturlaşdırılmış loglar; dəqiqlik paneli admin panelində |
| Deploy | Docker, mövcud `deploy/docker-compose.yml`-a yeni `ml` servisi |
| Öyrətmə üçün GPU | Bulud GPU, saatlıq ödənişlə (RunPod, Lambda və ya Vast) |

### Başlanğıc ardıcıllığı
1. Data yığılması: hər elanın şəkli, mətni, satıcı seçimləri, Gemini qərarı və admin qərarı.
2. Python `ml` servisinin skeleti: FastAPI, sağlamlıq yoxlaması, R2 və Postgres bağlantısı, Docker.
3. Kölgə rejimi: backend hər elanı həm Gemini-yə, həm `ml` servisinə göndərir. `ml` cavabı yalnız loglanır.
4. Birinci model: şəkil "maşındırmı" (CLIP) və 18+ (açıq NSFW təsnifatçısı).
5. Dəqiqlik paneli: öz model ilə Gemini və admin qərarlarının müqayisəsi.

> Texnologiya yığını və tam layihə sənədləri: [`docs/ml/`](../ml/README.md) (ingiliscə). Bu bölmə oradakı qərarlarla əvəz olunub.
