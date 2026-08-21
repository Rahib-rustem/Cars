# SEO Deep Dive — Araşdırma Sənədi (2026)

> **Bu sənəd nədir:** Avtoline üçün planlaşdırılan böyük SEO icrasından əvvəl toplanan xarici
> araşdırma, mənbələr və nümunələr. **Hələ implementasiya planı deyil** — xam material + ilkin
> analiz. İcra planı hazır olanda ayrıca sənəddə (və ya bu sənədin sonrakı bölməsində) konkret
> Next.js kod strukturu, fayl siyahısı və tapşırıq sırası ilə yazılacaq.
>
> **Status:** davam edir — istifadəçi əlavə mənbə/nümunə göndərdikcə bu sənədə əlavə olunur.
>
> **Münasibət digər SEO sənədləri ilə:**
> - [`SEO.md`](./SEO.md) — **hazırkı, tətbiq olunmuş** SEO arxitekturası (nə var, necə işləyir).
> - [`SEO_TODO.md`](./SEO_TODO.md) — hazırkı arxitekturada **açıq qalan konkret tapşırıqlar**.
> - **Bu sənəd (`SEO_DEEP_DIVE.md`)** — gələcək böyük icra üçün **araşdırma/əsaslandırma** qatı.
>   Ziddiyyət yaranarsa, Google-un öz rəsmi sənədləri (Search Essentials, Spam Policies) həmişə
>   üçüncü-tərəf məqalələrindən üstündür — aşağıdakı material da bu prinsipi vurğulayır.

---

## 1. Toplanan mənbələr

İlk tur veb-axtarışından (ümumi "2026 Google ranking factors" araşdırması):

- Google Search Essentials (rəsmi)
- Google Spam Policies for Google Web Search (rəsmi)
- "SEO Ranking Factors: What Drives Google Rankings in 2026"
- "Google's Top 10 SEO Ranking Factors You Need to Know in 2026"
- "The Google Helpful Content Update And Its Relevance in 2026"
- "Google E-E-A-T in 2026: How Experience, Expertise, and Trust Drive SEO Success"
- "Content Strategy for AI Overviews: Post-I/O 2026 Guide"

Əlavə istinad edilən üçüncü-tərəf mənbələr (ikinci analiz turunda): CausalFunnel, OptinMonster,
Hobo, Heroic Rankings, DigitalApplied.

İkinci turda (§5–§6 üçün): istifadəçinin ChatGPT söhbətlərindən birbaşa yapışdırdığı material —
Avtoline `/elanlar` URL-ierarxiyası müzakirəsi və "Facebook SEO necə qurulub?" mövzusu. **Qeyd:**
paylaşılan üç ChatGPT link (`chatgpt.com/c/...` ×2 və `chatgpt.com/share/...`) açılmağa cəhd
edildi — ikisi `/c/` linki şəxsi/giriş tələb edən söhbətlərdir (403 qaytardı), `/share/` linki isə
yalnız səhifə başlığını ("Facebook SEO izahı") qaytardı, tam mətni JS render etdiyi üçün
əlçatan olmadı. Ona görə bu sənəddəki §5 və §6 istifadəçinin çat pəncərəsində birbaşa yapışdırdığı
tam mətnə əsaslanır, linklərin özünə deyil.

**Vacib qeyd (Google-un öz sənədləri ilə tutuşdurulduqdan sonra):** Google-un rəsmi, sabit
"200 ranking factor" siyahısı **yoxdur**. Üçüncü-tərəf "Top 10/Top 200 ranking factors"
yazıları istiqamətvericidir, amma əsas mənbə həmişə Google Search Essentials və Spam Policies
olmalıdır — aşağıdakı material bunu əsas götürür.

---

## 2. İlk xülasə — ümumi model

Google-un müasir alqoritmi onlarla siqnala baxır, amma bunlar bir neçə əsas istiqamətdə toplanır:

### 2.1 E-E-A-T
**Experience, Expertise, Authoritativeness, Trustworthiness** (Təcrübə, Peşəkarlıq, Nüfuz,
Etibarlılıq). Google xüsusilə **Experience** (real, birinci əldən təcrübə) tərəfini son illər
daha çox önə çəkir: kontenti kimin yazdığı, o şəxsin/saytın həmin mövzuda real bilik/təcrübəyə
malik olub-olmadığı, müəllif haqqında məlumat (bio, "haqqımızda" səhifəsi) və xarici mənbələrdən
gələn etibar (keyfiyyətli backlinklər, sitatlar) böyük rol oynayır. Xüsusilə sağlamlıq, maliyyə
kimi "YMYL" (Your Money or Your Life) mövzularında kritikdir.

### 2.2 Helpful, people-first content
Məzmun axtarış botları üçün deyil, real istifadəçinin problemini həll etmək üçün yazılmalıdır.
Google 2022-dən "Helpful Content" sistemini nüvə alqoritminə inteqrasiya edib — 2026-da bu meyar
daha da güclənib: səthi, "AI ilə kütləvi generasiya edilmiş amma dəyər verməyən" məzmunu
cəzalandırır, orijinal təhlil/unikal fikir/dərin cavab verən səhifələri önə çəkir. Axtarış
niyyətinə (search intent) tam uyğunluq da bura daxildir.

### 2.3 Texniki və səhifə təcrübəsi (Page Experience)
Sürətli yüklənmə, Core Web Vitals (LCP, INP, CLS), mobil-uyğunluq, HTTPS, aggressiv
reklam/pop-up olmaması, asan crawl/indeksləşdirmə (təmiz URL, robots.txt, sitemap, daxili
linkləmə). Bunlar sıralamanın özündən çox "əngəl olmamaq" funksiyasını daşıyır.

### 2.4 Struktur data və oxunaqlılıq
`schema.org` markup, aydın başlıq iyerarxiyası (H1-H2-H3), alt mətnlər — həm klassik "rich
snippet" üçün, həm 2026-da güclənən AI Overviews/AI Mode-da sitat gətirilmək üçün.

### 2.5 Keyfiyyətli backlinklər və marka nüfuzu
Başqa etibarlı saytların istinadı, sosial/"brand mention" siqnalları hələ əsas amillərdəndir —
köhnə "keyfiyyətsiz link kütləsi" strategiyaları artıq işləmir və spam siyasətlərinə görə
cəzalandırılır (link sxemləri, "site reputation abuse").

**Qısa düstur:** real təcrübəyə/ekspertizaya əsaslanan, istifadəçi niyyətinə tam cavab verən
orijinal məzmun + sürətli/texniki qüsursuz sayt + struktur data + təbii qazanılmış nüfuzlu
linklər.

---

## 3. Dərin analiz — Google Search Essentials-lə tutuşdurma və Avtoline-a tətbiq

> Bu bölmə birinci xülasəni Google-un öz sənədləri ilə yoxlayır və Avtoline-un konkret arxitekturasına
> (marka/model/elan səhifələri, filter URL-ləri, minlərlə dinamik səhifə) tətbiq edir.

### 3.1 Ümumi model

```
Google ranking ≈
Crawlability + Indexability + Relevance + Content Quality
  + Authority + Trust + UX + Freshness + Search Intent
```

Google Search Essentials üç əsas kateqoriya göstərir: **Technical requirements**, **Spam
policies**, **Key best practices** — və xüsusilə vurğulayır: insan üçün faydalı/etibarlı content
yaratmaq, istifadəçinin axtardığı sözləri title/H1/alt/link text kimi düzgün yerlərdə istifadə
etmək, linkləri crawlable etmək, image/video/structured data/JavaScript-i Google-un anlaya
biləcəyi şəkildə təqdim etmək.

### 3.2 Crawling — Google səhifəni tapa bilməlidir

Ranking-dən əvvəlki mərhələ. Googlebot linkləri izləyərək səhifələri tapmalıdır:

```
avtoline.az/
avtoline.az/cars/
avtoline.az/cars/hyundai/
avtoline.az/cars/hyundai/terracan/
avtoline.az/cars/hyundai/terracan/12345
```

Normal (crawlable) naviqasiya:

```html
<a href="/cars/hyundai/terracan">Hyundai Terracan</a>
```

SEO baxımından pis naviqasiya (yalnız JS click handler, crawlable link yoxdur):

```jsx
<div onClick={() => router.push('/cars/hyundai/terracan')}>
  Hyundai Terracan
</div>
```

Google Search Essentials linklərin crawlable olmasını ayrıca vurğulayır.

**Sitemap:** mütləq `/sitemap.xml`. Böyük platformada bölünmüş struktur:

```
/sitemap-index.xml
  /sitemap-pages.xml
  /sitemap-brands.xml
  /sitemap-models.xml
  /sitemap-listings-1.xml
  /sitemap-listings-2.xml
```

Google bir sitemap üçün **50,000 URL / 50 MB uncompressed** limit qoyur. Sitemap güclü discovery
vasitəsidir, amma sitemap-a URL əlavə etmək onun mütləq crawl/index olunacağı demək deyil.

### 3.3 Indexing — Google səhifəni öz bazasına əlavə etməlidir

```
Crawled ≠ Indexed
Indexed ≠ Ranked highly
```

Səhifə 200 OK qaytarmalı, əlçatan olmalı, index-i bloklanmamalıdır. Səhv nümunə:

```html
<meta name="robots" content="noindex">
```

Maraqlı detal: `noindex` olan səhifəni **eyni zamanda** `robots.txt` ilə bloklamaq düzgün
deyil — bot səhifəyə daxil olub `noindex` göstərişini görə bilməlidir, əks halda heç vaxt
`noindex`-i "oxumur" və köhnə indeks qeydi qala bilər.

### 3.4 Canonical — elan saytlarında kritik məsələ

Avtomobil platformasında ən böyük problem **filter URL-ləri**:

```
/cars/hyundai
/cars/hyundai?sort=price
/cars/hyundai?sort=date
/cars/hyundai?fuel=diesel
/cars/hyundai?page=2
/cars/hyundai?sort=price&fuel=diesel
```

Minlərlə kombinasiya → Google bunları duplicate/near-duplicate kimi görə bilər, crawl resursu
lazımsız URL-lərə gedər. Həll:

```html
<link rel="canonical" href="https://avtoline.az/cars/hyundai" />
```

Google canonical seçimində **redirects** və **`rel="canonical"`**-ı güclü siqnal, **sitemap
inclusion**-u isə daha zəif siqnal hesab edir. Google göstərdiyin canonical-dan fərqli URL də
seçə bilər — "faceted navigation SEO" ayrıca böyük mövzudur, marketplace-lər üçün xüsusilə.

### 3.5 Search Intent

Sadə keyword-təkrarı (köhnə üsul: `hyundai terracan hyundai terracan hyundai terracan`) artıq
işləmir. Google istifadəçinin axtaracağı sözləri **title, main heading, alt text, link text**
kimi təsviri yerlərdə istifadə etməyi tövsiyə edir — semantik uyğunluq, keyword stuffing yox.

Nümunə: axtarış "Hyundai Terracan 2005 qiyməti" üçün səhifə başlığı və strukturlaşdırılmış
məzmun (il, mühərrik, yanacaq, ötürücü, məsafə, qiymət, şəhər) güclü semantik uyğunluq yaradır.

### 3.6 Title

```html
<!-- Pis -->
<title>Car details</title>

<!-- Yaxşı: elan səhifəsi -->
<title>Hyundai Terracan 2.9 Diesel 2005 — 14,500 AZN | Avtoline</title>

<!-- Kateqoriya səhifəsi -->
<title>Hyundai Terracan Satışı — Qiymətlər və Elanlar | Avtoline</title>

<!-- Marka səhifəsi -->
<title>Hyundai Avtomobilləri — Yeni və İşlənmiş Hyundai Elanları | Avtoline</title>
```

Məqsəd keyword stuffing deyil, query intent + səhifənin real məzmununu düzgün ifadə etmək.

### 3.7 H1 və content hierarchy

```html
<h1>Hyundai Terracan 2.9 CRDi 2005</h1>

<h2>Avtomobil haqqında</h2>
<h2>Texniki göstəricilər</h2>
  <h3>Mühərrik</h3>
  <h3>Transmissiya</h3>
<h2>Satıcı haqqında</h2>
<h2>Oxşar avtomobillər</h2>
```

Hər şeyi `<div>` ilə qurmaq əvəzinə semantik HTML — həm accessibility, həm crawler
comprehension üçün faydalıdır.

### 3.8 Meta description

```html
<meta name="description" content="2005 Hyundai Terracan 2.9 CRDi Diesel, avtomat, 4WD. Qiymət 14,500 AZN. Bakı. Şəkillər, texniki məlumatlar və satıcı ilə əlaqə." />
```

**Vacib nüans:** meta description birbaşa ranking factor deyil — rolu SERP snippet/təqdimatdır.
Google həmişə verilən description-u göstərmir, query-ə görə səhifənin öz mətnindən snippet
yarada bilər. Yaxşı snippet → daha cəlbedici nəticə → potensial daha çox click (dolayı təsir).

### 3.9 Content Quality (2026-da çox vacib)

Google-un öz ifadəsi: **"helpful, reliable, people-first content"**. Self-assessment sualları:
orijinal məlumat/araşdırma/analiz varmı, mövzu kifayət qədər tam izah olunubmu, real
təcrübə/nəzəri bilik dərinliyi varmı.

Dəyərsiz nümunə:
```
Hyundai Terracan
Buy Hyundai Terracan.
Best Hyundai Terracan cars.
```

Dəyərli nümunə (real, proprietary data):
```
Hyundai Terracan
Available: 37 cars
Price range: 11,500 – 19,800 AZN
Most common year: 2004–2006
Popular engines: 2.9 CRDi Diesel, 3.5 V6 Petrol
Typical mileage: 180,000–300,000 km
```

**Marketplace-in böyük üstünlüyü:** öz proprietary data-sı var — başqa saytlarda olmayan
məlumat yaratmaq mümkündür (məs. real bazar statistikası elan bazasından).

### 3.10 E-E-A-T — yanlış anlaşılmadan çəkinmək

E-E-A-T-i **konkret ölçülə bilən Google metrikası** kimi düşünməmək lazımdır (`E-E-A-T score = 82`
kimi bir şey yoxdur). Google "people-first content" sənədində Who/How/Why yanaşmasını izah edir;
**Trust** mərkəzi anlayışdır.

Marketplace üçün trust yaradan elementlər: About Us, Contact, Terms, Privacy Policy, Seller
information, Listing dates, Report listing, Verified seller, Company information, Clear
ownership.

### 3.11 Backlinks

Nümunə: `news.az` → `avtoline.az/research/car-prices-azerbaijan-2026` kimi reputable saytların
istinadı authority artırır. Amma "10000 backlinks = $20" paketlərdən uzaq durmaq lazımdır —
Google Spam Policies link manipulation ilə mübarizə aparır, pozuntular ranking itkisinə və hətta
Search-dən çıxarılmaya səbəb ola bilər.

### 3.12 Internal linking

```
Home → Cars → Hyundai → Terracan → Terracan 2005 listing
```

Listing səhifəsindən: "Other Hyundai Terracan cars", "Diesel SUVs", "Hyundai SUVs", "Cars under
15,000 AZN". Google bu linklərdən sayt strukturunu və səhifələrin əlaqəsini anlayır — ecommerce/
marketplace saytlarında site structure-un hansı content-in daha vacib olduğunu göstərdiyini
ayrıca qeyd edir.

### 3.13 URL structure

```
Pis:     /product?id=938293&category=29
Yaxşı:   /cars/hyundai/terracan/2005-29-crdi-938293
Kateqoriya: /cars/hyundai, /cars/hyundai/terracan
```

Google URL-lərin məntiqli və insanlar tərəfindən başa düşülən formada olmasını tövsiyə edir.

### 3.14 Core Web Vitals (2026)

| Metric | Good |
|---|---|
| LCP (Largest Contentful Paint) | ≤ 2.5 san |
| INP (Interaction to Next Paint) | < 200 ms |
| CLS (Cumulative Layout Shift) | < 0.1 |

LCP — əsas content nə qədər tez görünür; INP — klik/toxunuşa UI reaksiya sürəti; CLS — yüklənmə
zamanı elementlərin yerindən oynaması. Nümunə (image dimensions əvvəlcədən bəlli olmalıdır):

```html
<img src="terracan.webp" width="1200" height="800" alt="2005 Hyundai Terracan 2.9 CRDi" />
```

### 3.15 Sürət vacibdir, amma tək amil deyil

`Lighthouse = 100` alan sayt zəif content/authority ilə aşağı qala bilər; `Lighthouse = 80` amma
əla content+authority+intent-match olan sayt #1 ola bilər. Google tək bir page-experience
aspektinə fokuslanmaq əvəzinə **overall good page experience** tövsiyə edir.

### 3.16 Mobile-first

Desktop əla, mobile "slow / broken layout / hidden content" olmamalıdır. Responsive dizayn,
eyni əsas content həm desktop, həm mobile üçün əlçatan olmalıdır.

### 3.17 Images SEO — Avtoline üçün böyük fürsət

Car marketplace üçün Google Images ayrıca traffic mənbəyi ola bilər.

```
Pis fayl adı:   IMG_827361.jpg
Yaxşı fayl adı: hyundai-terracan-2005-front.jpg
```

```html
<img src="..." alt="2005 Hyundai Terracan 2.9 CRDi front view" />
```

Vacib: şəkillərin keyfiyyətli, crawlable, düzgün context-də, dimensions ilə, mənalı alt-text ilə
və performans üçün optimizasiya olunmuş olması. Google ecommerce content-in Google Search,
Google Images, Google Lens kimi bir neçə səthdə görünə biləcəyini qeyd edir.

### 3.18 Structured Data / Schema.org

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Vehicle",
  "name": "Hyundai Terracan 2.9 CRDi",
  "vehicleModelDate": "2005",
  "mileageFromOdometer": {
    "@type": "QuantitativeValue",
    "value": "215000",
    "unitCode": "KMT"
  },
  "offers": {
    "@type": "Offer",
    "price": "14500",
    "priceCurrency": "AZN"
  }
}
</script>
```

**Vacib fərq:** schema.org-da bir type-ın mövcud olması Google-un onun üçün xüsusi rich result
göstərməsinə zəmanət vermir — Google-un dəstəklədiyi structured-data features ayrıca, məhdud
siyahıdır. Marketplace üçün nəzərdən keçirilməli tiplər: `BreadcrumbList`, `Organization`,
`WebSite`, uyğun hallarda `Product`/`Offer` (price/availability üçün daha zəngin görünüş).

### 3.19 Breadcrumb

```
Home › Cars › Hyundai › Terracan › 2005 2.9 CRDi
```

```html
<nav>Home → Hyundai → Terracan</nav>
```

+ uyğun `BreadcrumbList` JSON-LD (Google bunu dəstəkləyir).

### 3.20 Duplicate content

Təhlükəli sahə: minlərlə user eyni ümumi cümləni yazır ("Maşın ideal vəziyyətdədir") — az dəyər
yaradır. Platformanın avtomatik strukturlaşdırılmış content-i (il, mühərrik, yanacaq, məsafə,
ötürücü, ban növü, rəng, yer, qiymət, xüsusiyyətlər, tarixçə, satıcı tipi) hər elanın
fərqliliyini/faydasını artırır.

### 3.21 AI-generated content

Yanlış fikir: "AI content avtomatik cəzalandırılır" — belə ümumi qayda yoxdur. Google-un cari
guidance-ı generative AI-nin research və original content strukturlaşdırılmasında faydalı ola
biləcəyini deyir. Problem — AI ilə çoxlu, əlavə dəyər verməyən səhifə yaradıb ranking
manipulyasiyası ("scaled content abuse") cəhdidir.

```
AI + original value           → problem deyil
AI → 100,000 generic pages → zero original value → riskli
```

### 3.22 Spam policies — uzaq durulmalı istiqamətlər

Keyword stuffing, link manipulation, cloaking, doorway pages, hidden text/link, scraped content,
scaled low-value content, expired-domain abuse, site reputation abuse. Pozuntular ranking
itkisinə və Search nəticələrindən çıxarılmağa səbəb ola bilər (Google Spam Policies əsas
mənbədir).

### 3.23 Freshness

Marketplace-in üstünlüyü — real tarix məlumatları:

```
Published: 18 August 2026
Updated: 18 August 2026
Price updated: 17 August 2026
```

Köhnə/satılmış elanların idarəsi vacib — bütün expired listing-ləri dərhal silmək əvəzinə
vəziyyətdən asılı olaraq "Sold" / "Expired" / "Similar vehicles" göstərmək mümkündür. Amma
olmayan səhifəni saxta şəkildə "active" saxlamaq düzgün deyil.

### 3.24 Google Search Console

İzlənməli: Indexing, Sitemaps, Queries, Clicks, Impressions, CTR, Average position, Core Web
Vitals, Crawl/index errors. Yeni böyük sayt üçün tövsiyə olunan ardıcıllıq: ownership
verification → sitemap/indexing → Page Indexing report monitoring.

### 3.25 2026: AI Overviews və AI Mode

Google klassik 10-link nəticə əvəzinə bəzi query-lərdə AI cavabı yaradıb müxtəlif mənbələrə link
verə bilər. **Maraqlı məqam:** Google AI Overview üçün ayrıca gizli "AI SEO" standartı **tələb
etmir** — rəsmi guidance-a görə supporting link olmaq üçün səhifə index-lənmiş olmalı, Search
technical requirements-a cavab verməli və normal Search snippet üçün uyğun olmalıdır. Əlavə xüsusi
texniki tələb yoxdur. (Google 2026-cı ilin iyununda Search Console-da generative-AI visibility
üçün ayrıca performance reporting elan edib.)

Gələcək SEO strategiyası əhatə dairəsi:
```
Traditional Search + AI Overview + AI Mode + Google Images + Google Lens
```

---

## 4. Avtoline üçün təklif olunan SEO arxitekturası (ilkin eskiz)

> Bu, hələ qərarlaşdırılmış plan deyil — ilkin fikir. Konkret Next.js fayl strukturu icra
> mərhələsində yazılacaq.

```
/
├── cars
│   ├── hyundai
│   │   ├── terracan
│   │   │   ├── 2004
│   │   │   ├── 2005
│   │   │   └── listings
│   │   ├── santa-fe
│   │   └── elantra
│   ├── toyota
│   ├── mercedes-benz
│   └── bmw
├── body
│   ├── suv
│   ├── sedan
│   └── hatchback
└── guides
    ├── car-prices-azerbaijan
    ├── buying-used-car
    └── ...
```

**Kritik xəbərdarlıq:** hər filter kombinasiyasını indexable SEO landing page etmək olmaz.

```
İndexable ola bilər:     /cars/hyundai/terracan
İndexable OLMAMALIDIR:   /cars?brand=hyundai&model=terracan&color=black
                          &engine=2.9&sort=price&page=3
```

Sonsuz faceted URL-lərin hamısını Google index-inə vermək pis architecture-dır. Google ecommerce
saytları üçün URL structure, site hierarchy, pagination və crawlable navigation mövzularına
ayrıca guidance verir.

### Prioritet cədvəli (Avtoline üçün implementasiya prioriteti — Google-un rəsmi çəkiləri deyil)

| Prioritet | Faktor | Əhəmiyyət |
|---|---|---|
| 🔴 | Crawl + Index architecture | 10/10 |
| 🔴 | Search intent | 10/10 |
| 🔴 | Unique/useful content | 10/10 |
| 🔴 | Internal linking | 9/10 |
| 🔴 | Title/H1/on-page relevance | 9/10 |
| 🔴 | Canonical/filter architecture | 9/10 |
| 🟠 | Authority/backlinks | 9/10 |
| 🟠 | Mobile UX | 9/10 |
| 🟠 | Images/Image Search | 8/10 |
| 🟠 | Core Web Vitals | 8/10 |
| 🟠 | Structured data | 8/10 |
| 🟡 | Meta descriptions | 7/10 |
| 🟡 | Freshness | query-dependent |
| 🟡 | AI Overview optimization | artan əhəmiyyət |

### Mental model

```
                GOOGLE
                   │
        ┌──────────┴──────────┐
        │                     │
    Can understand?       Is it useful?
        │                     │
 Crawl / Index           Search Intent
 Architecture            Content Quality
 Canonical               Original Value
 Structured Data         E-E-A-T / Trust
        │                     │
        └──────────┬──────────┘
                   │
             Is it credible?
                   │
              Backlinks
              Brand
              Reputation
                   │
                   ▼
            Good experience?
                   │
            Mobile / Speed
              CWV / UX
                   │
                   ▼
               RANKING
```

Və bunun üzərinə 2026-da AI Overviews / AI Mode visibility gəlir.

**Əsas nəticə:** SEO-nu `keywords + backlinks + meta tags = ranking` kimi düşünməmək lazımdır.
Düzgün mental model — Google-un səhifəni **anlaya bilməsi** (crawl/index/canonical/structured
data) + **faydalı olması** (search intent/content quality/E-E-A-T) + **etibarlı olması**
(backlinks/brand/reputation) + **yaxşı təcrübə vermsi** (mobile/speed/CWV) kombinasiyasıdır.

**Əsas istinad sənədləri:** Google Search Essentials, Google Spam Policies, Google Ecommerce SEO
guidance — ziddiyyət yarandıqda bunlar üçüncü-tərəf məqalələrindən üstündür.

---

## 5. Avtoline URL ierarxiyası — praktiki tətbiq (`/elanlar`)

> Bu bölmə istifadəçinin konkret sualına cavab olaraq yaranıb: hazırkı elan URL-i
> `avtoline.az/elanlar/4319-bmw-320-2009` formatındadır — bunu SEO üçün necə sistemli hala
> gətirmək olar?

### 5.1 İnventory-driven indexing prinsipi

Kateqoriya/hub səhifələri (marka, model, il) yalnız **real elan sayı kifayət olduqda** aktiv
şəkildə Google-a təqdim olunmalıdır. Saxta/boş "landing page" yaratmaq (məs. "Toyota Prius 2012
— 0 elan" səhifəsini index-ə vermək) helpful-content prinsipini pozur.

```
0 elan     → route mövcud ola bilər (user filterlə çıxa bilər), amma noindex
1 elan     → hələ noindex (qərara bağlıdır)
3+ elan    → index, sitemap-a əlavə et, internal linklərdə göstər
```

("3" Google qaydası deyil — başlanğıc üçün məntiqli business rule nümunəsidir, elan sayı
artdıqca bu həddi dəqiqləşdirmək olar.)

Bunun üstünlüyü: SEO inventory real marketplace inventory ilə birlikdə **avtomatik böyüyür** —
kateqoriya səhifələrini əl ilə "uydurmaq" əvəzinə, real elanlar yarandıqca həmin səhifə dəyər
qazanır və yalnız uyğun olduqda index üçün açılır.

### 5.2 Mövcud struktura nə etmək lazımdır

Hazırkı fərdi elan URL-i:

```
/elanlar/4319-bmw-320-2009
```

**pis deyil** — ID var, brand/model/year oxunaqlıdır, insan başa düşür. Bunu dəyişdirmək
məcburi deyil. Çatışmayan şey fərdi URL yox, **onun üstündəki kateqoriya ierarxiyasıdır**:

```
/elanlar
/elanlar/bmw
/elanlar/bmw/320
/elanlar/bmw/320/2009

/elanlar/4319-bmw-320-2009   ← real elan (dəyişmir)
```

**Texniki risk:** Next.js-də `/elanlar/[slug]` (fərdi elan) ilə `/elanlar/[brand]` (kateqoriya)
eyni dərinlikdə route conflict yarada bilər. İki yol var:

1. Conflict-i backend/routing səviyyəsində həll etmək (slug pattern-ə görə ayırd etmək) və vahid
   `/elanlar/*` ierarxiyasını saxlamaq.
2. Fərdi elanları və kateqoriya səhifələrini ayrı prefiks altına bölmək:
   ```
   /elanlar/*        → yalnız fərdi elanlar (dəyişmir)
   /avtomobiller/*   → SEO/kateqoriya/axtarış landing səhifələri
   ```

Semantik olaraq ikinci variant daha təmizdir (`/elanlar/...` = konkret elan,
`/avtomobiller/...` = kataloq/axtarış), amma routing conflict-siz həll olunursa, vahid
`/elanlar/bmw/320/2009` ierarxiyası də tamamilə məqbuldur — SEO baxımından əsas məsələ prefiksin
`/elanlar` yoxsa `/avtomobiller` olması deyil, **real faydalı səhifələr + crawlable internal
links + düzgün canonical/indexation** olmasıdır.

`/cars`-a keçmək **tövsiyə olunmur** — sayt Azərbaycan dilində auditoriyaya xidmət edirsə,
Google auditoriyanın dilinə uyğun URL sözlərini tövsiyə edir; `/elanlar` bunun üçün doğru
seçimdir.

### 5.3 Filter URL-ləri ilə SEO URL-lərini qarışdırma

```
UI filter (query string, indexlənmir):
/elanlar?brand=bmw&model=320&year=2009&city=baki&color=qara&priceTo=20000

SEO hub səhifəsi (canonical, indexlənir):
/elanlar/bmw/320/2009
```

```html
<link rel="canonical" href="https://avtoline.az/elanlar/bmw/320/2009" />
```

**Kritik xəbərdarlıq:** hər filter kombinasiyasını (şəhər, rəng, mühərrik, qiymət aralığı) öz
SEO URL-inə çevirmək **böyük səhv olar**:

```
YOX:  /elanlar/bmw/320/2009/baki/qara/2.0/automatic/15000-20000
```

SEO ierarxiyasını sadə saxla:

```
/elanlar
/elanlar/{brand}
/elanlar/{brand}/{model}
/elanlar/{brand}/{model}/{year}
```

Əlavə filterlər yalnız query string kimi qalsın, canonical həmişə hub səhifəsinə işarə etsin.

### 5.4 Slug dəyişəndə — 301 redirect

Elanın datası düzələ bilər (məs. il səhv yazılıb, admin düzəldir):

```
Əvvəl:  /elanlar/4319-bmw-320-2009
Sonra:  /elanlar/4319-bmw-320-2010
```

Resurs kimlik (`4319`) sabit qalır, slug dəyişir. Köhnə URL-dən yenisinə **301 permanent
redirect** olmalıdır — Google iki fərqli URL-i eyni resurs kimi tanımalıdır, əks halda
duplicate/broken-link riski yaranır.

### 5.5 Breadcrumb — crawlable link kimi göstərilmə yeri

İstifadəçinin sualı: bu hierarchy-ni haradasa real `<a href>` linki kimi göstərmək lazımdırmı?
**Bəli, mütləq** — amma hamısını menyu/footer-ə doldurmadan, təbii yerlərdə:

**1) Elan səhifəsinin başında breadcrumb:**

```html
<nav aria-label="Breadcrumb">
  <a href="/">Ana səhifə</a>
  <a href="/elanlar">Elanlar</a>
  <a href="/elanlar/bmw">BMW</a>
  <a href="/elanlar/bmw/320">BMW 320</a>
  <a href="/elanlar/bmw/320/2009">2009</a>
</nav>
```

Sonuncu addım cari səhifə deyil, kateqoriya landing-inə keçiddir (elan öz adı ilə yekunlaşır).

**2) Kateqoriya səhifələrinin özündə alt-kateqoriya linkləri** — məs. `/elanlar/bmw`
səhifəsində real model siyahısı, hər biri linkli:

```html
<a href="/elanlar/bmw/320">BMW 320 — 143 elan</a>
<a href="/elanlar/bmw/520">BMW 520 — 186 elan</a>
<a href="/elanlar/bmw/x5">BMW X5 — 112 elan</a>
```

`/elanlar/bmw/320`-də isə il siyahısı, hər biri linkli:

```html
<a href="/elanlar/bmw/320/2009">BMW 320 2009 — 17 elan</a>
```

**3) Fərdi elan səhifəsində "oxşar elanlar" bloku**, kateqoriya səhifəsinə geri keçidlə:

```html
<a href="/elanlar/bmw/320/2009">Bütün BMW 320 2009 elanlarına bax →</a>
```

**Nəyə görə vacib:** Google yeni səhifələri əsasən crawlable `<a href>` linkləri vasitəsilə
tapır və bu linklərdən səhifələr arasındakı əlaqəni/vacibliyini anlayır. Kateqoriya səhifələrini
sadəcə sitemap-a atıb gizli saxlamaq əvəzinə, onları **UI-nin real, istifadəçiyə faydalı
hissəsinə** çevirmək lazımdır (breadcrumb, model/il siyahıları, "oxşar elanlar") — bu həm user
naviqasiyasına, həm Google-un sayt strukturunu anlamasına xidmət edir.

**Qaçınılmalı:** footer-də minlərlə birbaşa link (`BMW 320 2008`, `BMW 320 2009`, ... `Toyota
Prius 2008`, ...) — bunun əvəzinə footer/`/elanlar`-da yalnız əsas girişlər (populyar markalar)
kifayətdir, qalan ierarxiyanı breadcrumb + kateqoriya səhifələri özü aparır.

### 5.6 Hub səhifəsinin məzmunu — real data

```
BMW 320 2009 elanları
12 aktiv elan

Orta qiymət: 16,700 AZN
Qiymət aralığı: 12,800 – 21,500 AZN

[Qiymət] [Şəhər] [Yanacaq] [Sürətlər qutusu]  ← UI filterlər (query string)

[ŞƏKİL] BMW 320 2009 — 16,500 AZN — 210,000 km — Bakı → /elanlar/4319-bmw-320-2009
[ŞƏKİL] BMW 320 2009 — 18,900 AZN — 172,000 km — Bakı → /elanlar/5121-bmw-320-2009
```

Statistika (orta qiymət, aralıq, orta yürüş) real elan bazasından hesablanmalıdır — uydurma
rəqəm yazılmamalıdır (bax §3.9, §3.21 — scaled/fake content riski).

---

## 6. Facebook SEO — Google SEO-dan fərqi

> İstifadəçinin sualı: "facebook SEO necə qurulub?" Aşağıda Google SEO ilə müqayisə və
> Avtoline-a konkret tətbiq.

### 6.1 Fərq nöqtəsi

Facebook-da Google mənasında klassik "SEO engine" yoxdur — **Search + Recommendation/Ranking
sistemi** var. Sadə keyword-dan çox, istifadəçinin kontentlə necə əlaqə qurduğu (engagement)
həlledicidir.

| Google | Facebook |
|---|---|
| Search intent | User interest + search intent |
| Keywords | Keywords + entity/context |
| Backlinks | Engagement / relationships |
| Domain authority | Page/account/content signals |
| CTR | CTR + reactions + comments + shares |
| Dwell time | Watch/view/engagement signals |
| Freshness | Freshness çox önəmlidir |
| Technical SEO | Page/profile/content optimization |
| Spam detection | Spam + engagement manipulation detection |

```
Facebook Ranking ≈ Relevance + Engagement + User Interest
                  + Content Quality + Freshness + Trust
```

Meta öz sistemlərini istifadəçiyə daha relevant/keyfiyyətli təcrübə vermək istiqamətində
optimallaşdırır, eyni zamanda aldadıcı/spam davranışlara (süni engagement, manipulyasiya) qarşı
siyasətlər tətbiq edir — süni engagement yaratmaq strategiya kimi yanlışdır.

Avtoline üçün bunu 3 hissəyə bölmək olar:

### 6.2 Facebook Search SEO — struktur mətn

Post/elan mətnində real axtarılan məlumatları strukturlaşdırmaq vacibdir.

Zəif (axtarış baxımından):
```
Maşın ideal vəziyyətdədir. Ətraflı məlumat üçün əlaqə saxlayın.
```

Güclü (semantik məlumat verir):
```
Hyundai Santa Fe 2019 2.0 Diesel 4WD avtomat satılır. Avtomobil Bakı şəhərindədir.
Yürüş 94,000 km. Qiymət 42,500 AZN.
```

Bu, entity-lər yaradır (Brand/Model/Year/Engine/Fuel/Transmission/Drive/Location/Price) —
həm istifadəçi dərhal anlayır, həm platforma kontentin mövzusunu müəyyən edir.

### 6.3 Recommendation / Feed optimization — engagement siqnalları

Eyni keyword-larla yazılmış iki post fərqli performans göstərə bilər:

```
Post A: 10,000 impressions, 50 clicks, 5 comments, 1 share
Post B: 10,000 impressions, 900 clicks, 80 comments, 40 shares
```

Siqnal zənciri: `click → view → reaction → comment → share → follow → subsequent interaction`.
Süni/manipulyativ engagement (bot, satın alınmış reaksiya) Meta-nın spam siyasətlərinə görə
riskli və faydasızdır — hədəf real, keyfiyyətli qarşılıqlı əlaqədir.

### 6.4 Page/Profile optimization

Brand identity elementləri bir-biri ilə uyğun olmalıdır: Name, Username, Category
(Automotive/Cars), Description, Website — hamısı postların mövzusu ilə tutarlı olmalıdır.

### 6.5 Google + Facebook-u eyni URL-də birləşdirmək — Open Graph

Eyni elan səhifəsi (`avtoline.az/elanlar/4319-bmw-320-2009`) həm Google, həm Facebook üçün
optimallaşdırıla bilər — Google `<title>`/`<meta description>`/JSON-LD oxuyur, Facebook/
Messenger paylaşımı isə Open Graph tag-larını oxuyur:

```html
<!-- Google üçün -->
<title>Hyundai Santa Fe 2019 2.0 Diesel Satılır | Avtoline</title>
<meta name="description" content="Hyundai Santa Fe 2019, 2.0 Diesel, avtomat, 4WD..." />

<!-- Facebook/Messenger paylaşımı üçün (Open Graph) -->
<meta property="og:title" content="Hyundai Santa Fe 2019 — 42,500 AZN" />
<meta property="og:description" content="2.0 Diesel • Automatic • 4WD • 94,000 km" />
<meta property="og:image" content="https://media.avtoline.az/cars/12345/main.jpg" />
<meta property="og:url" content="https://avtoline.az/cars/hyundai/santa-fe/2019/12345" />
<meta property="og:type" content="website" />
```

Bu xüsusilə vacibdir: istifadəçi elan linkini Facebook/Messenger-də paylaşanda, sayt
title+description+image təqdimatını idarə edə bilir (əks halda platforma öz təxminini göstərir).

```
                    ELAN SƏHİFƏSİ
                          │
          ┌───────────────┼───────────────┐
          │                                │
       Google                          Facebook
          │                                │
   Schema.org/Vehicle                  og:title
   <title>/<meta description>          og:description
   canonical                           og:image
   sitemap                             og:url
          │                                │
          └───────────────┬───────────────┘
                          │
                 Eyni elan content-i
           (brand/model/il/mühərrik/yürüş/şəhər/qiymət)
```

**Fərq xülasəsi:** Google tərəfdə backlink + technical crawling önəmlidir; Facebook tərəfdə
structured content, Open Graph, page identity, engagement və recommendation signals önəmlidir.

---

## 7. Nəticə — toplanan materialdan nə çıxarıla bilər

> ⚠️ **DÜZƏLİŞ (2026-08-19):** Bu bölmənin ilk versiyası (§7.1–§7.4, aşağıda) **kod bazası
> yoxlanılmadan**, sırf §1–§6-dakı nəzəri materialdan yazılmışdı — yəni "hub səhifələri yoxdur"
> fərziyyəsi əslində yoxlanılmamış təxmin idi. İstifadəçi "ini nə edək?" deyəndə kodu yoxladım və
> aşkar oldu ki, §7.2-də "ən böyük boşluq" adlandırılan hər şey **artıq mövcuddur**:
>
> - `/elanlar/marka/{make}`, `/elanlar/marka/{make}/{model}`, `/elanlar/sheher/{city}` hub
>   səhifələri artıq var (`apps/public/src/app/(main)/(catalog)/cars/make/[make]/[model]/page.tsx`
>   və s.), breadcrumb (görünən nav + `BreadcrumbList` JSON-LD) ilə birlikdə.
> - İnventory-gated indexing artıq var: `hub.count < 1` olduqda səhifə `notFound()` edir, thin
>   hub-lar üçün real dinamik statistika mətni var (`CatalogHubView.tsx`).
> - hreflang (`alternates.languages`, az/en/ru/x-default) artıq işləyir.
> - Open Graph + Twitter card artıq hər indekslənən səhifə üçün tələb olunan pattern-in
>   hissəsidir (bax `docs/SEO.md` §2 "Required metadata pattern").
> - JSON-LD (`Car`, `BreadcrumbList`, `Organization`, `WebSite`, `FAQPage`, `ItemList`,
>   `CollectionPage`, `Article`), sitemap (index+shard-lar, 3 dil), robots.txt, canonical
>   (query→hub və ya noindex) — hamısı tətbiq olunub.
>
> Doğru mənbə koda uyğun olan `docs/SEO.md` (arxitektura) və `docs/SEO_TODO.md` (real açıq
> tapşırıqlar) idi — bunlara §7 yazılmazdan əvvəl baxılmalıydı. Əsl nəticə budur: **planlaşdırılan
> "böyük SEO icrası" əslində artıq baş verib** və peşəkar səviyyədədir. §7.1–§7.4 tarixi qeyd kimi
> aşağıda saxlanılır (nə səhv gedib göstərmək üçün), amma **hərəkət planı kimi etibarsızdır** —
> əvəzinə §7.5-ə bax.

### 7.5 Əsl vəziyyət və real açıq maddələr (kod + `docs/SEO_TODO.md`-ə əsasən)

`docs/SEO_TODO.md`-in öz xülasəsi: *"əsas SEO infrastrukturu (sitemap, robots.txt, JSON-LD,
canonical, hreflang, şəkil optimizasiyası, analytics, hub-page məzmunu, blog) artıq peşəkar
səviyyədədir. Qalan maddələr ya xarici proseslərdir (Google-un öz crawl/index tempi), ya da aşağı
prioritetli təkmilləşdirmələrdir."*

Real açıq maddələr (prioritet sırası ilə, 2026-08-07 statusuna görə):

| Prioritet | Maddə | Status |
|---|---|---|
| 🔴 | Web Vitals/RUM ölçülmür | Trafik azlığı ucbatından aşağı prioritetə salınıb (GSC: "Not enough usage data") |
| 🔴 | TTFB qeyri-sabit (`cookies()` bütün saytı dynamic render edir) | Həll (CDN seqmentasiya/PPR) araşdırılıb, şüurlu şəkildə təxirə salınıb — real trafik yığılana qədər |
| 🟡 | Elan yaradarkən min. description tələbi yoxdur (near-duplicate risk) | Açıq — kiçik, aşağı-səyli düzəliş |
| 🟡 | Google Business Profile doğrulanması | Google-un öz prosesini gözləyir |
| 🟡 | Backlink strategiyası | Davam edir, dilerlə tərəfdaşlıq bilərəkdən qurulmayıb |
| 🟡 | Blog məzmunu | Davam etdirilməli (4 məqalə var) |
| 🟢 | `page=2` canonical/`index` uyğunsuzluğu, `robots.ts` host: təmizliyi, native `sitemap.ts`-ə keçid, CSP nonce, istifadəsiz `WhyUs.tsx` | Kosmetik, funksional təsiri yoxdur |

**Nəticə olaraq "ini nə edək" sualının düzgün cavabı:** yeni arxitektur tikmək yox, yuxarıdakı
siyahıdan bir maddə seçib bitirmək. Ən mənalı, bloklanmamış namizəd — **minimum description
tələbi** (🟡): bu, məhz bu sənədin §3.9/§3.20-də toxunduğu near-duplicate/thin-content riskini
real, ölçülə bilən şəkildə azaldır və başqa heç nəyi gözləmir (Google trafiki, dış proses və s.).
Digərləri (Web Vitals, TTFB) şüurlu şəkildə trafik yığılana qədər təxirə salınıb, dəyişməyə
ehtiyac yoxdur.

### 7.1 (tarixi, yoxlanılmamış) Bir cümlədə model

Google **anlaya bilməli** (crawl/index/canonical/structured data) + **faydalı tapmalı**
(search intent/content quality/E-E-A-T) + **etibar etməli** (backlinklər/brend) +
**yaxşı təcrübə görməlidir** (mobil/sürət/CWV). Facebook isə eyni content üzərində
**engagement + structured data (Open Graph)** axtarır. Nəticə: **eyni keyfiyyətli, strukturlaşdırılmış
elan content-i hər iki platformaya xidmət edir** — ayrı-ayrı strategiya qurmağa ehtiyac yoxdur.
*(Bu cümlə özü hələ də doğrudur — problem yalnız §7.2-nin "boşluq" iddiasında idi.)*

### 7.2 (tarixi, YANLIŞ ÇIXDI) "Avtoline üçün ən böyük 3 nəticə"

**1) ~~Ən böyük boşluq — kateqoriya/hub qatının yoxluğu~~ — YANLIŞ, hub qatı artıq var (bax
yuxarı DÜZƏLİŞ).**

**2) İnventory-driven indexing** — fikir özü doğrudur, amma artıq tətbiq olunub
(`hub.count < 1 → notFound()`).

**3) ~~Facebook/Open Graph ehtimal ki yoxdur~~ — YANLIŞ, `docs/SEO.md`-ə görə hər indekslənən
səhifədə tələb olunan pattern-in hissəsidir.**

### 7.3 (tarixi) Nəyə TOXUNMAĞA EHTİYAC YOXDUR

Bu hissə düzgün qaldı — fərdi elan URL formatı, `/elanlar` prefiksi, filter-lərin query-string
qalması ilə bağlı heç nə dəyişmədi.

### 7.4 (tarixi, ARTIQ TƏTBİQ OLUNUB) Təklif olunan icra sırası

Aşağıdakı sıra "tikilməli" kimi yazılmışdı, faktiki olaraq artıq mövcuddur — saxlanılır ki, nə
qədər addımın artıq bitmiş olduğu görünsün:

```
1. Route strukturu:  /elanlar/marka/{make}/{model} hub-ları — ✅ VAR
2. Breadcrumb:        hər səhifədə crawlable <a href> zənciri — ✅ VAR
3. Hub content:       real DB-statistika + kart siyahısı — ✅ VAR (CatalogHubView.tsx)
4. Indexing qapısı:   inventory-gated noindex/index + canonical — ✅ VAR
5. Open Graph:        elan template-ində og:* tag-ları — ✅ VAR (required metadata pattern)
6. Sitemap/robots:    index-olunan hub-lar sitemap-a — ✅ VAR (3 dil, shard-lı)
```

---

## 8. Növbəti addım (icra mərhələsi üçün, hələ başlanmayıb)

Sonrakı mərhələdə praktik, production-level SEO architecture üçün konkret işlənəcək mövzular:

- Next.js 15 metadata API (`generateMetadata`), dynamic title/description
- `canonical`, `robots.ts`, `sitemap.ts`
- JSON-LD: `Vehicle`/listing schema, `BreadcrumbList`, `Organization`, `WebSite`
- Marka/model SEO hub səhifələri
- Filter URL strategiyası (hansı kombinasiyalar indexable, hansılar `noindex`/canonical)
- Pagination strategiyası
- Expired/sold elan strategiyası (soft-hide vs hard-delete, "Sold"/"Similar" göstərimi)
- Image SEO (fayl adlandırma, alt-text konvensiyası, dimensions)
- Google Search Console setup və monitorinq axını

**Bu sənəd davam edir — istifadəçi əlavə mənbə/nümunə göndərdikcə yeni bölmələr əlavə olunacaq.**
