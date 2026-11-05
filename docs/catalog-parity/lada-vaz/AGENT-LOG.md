# catalog-make-lada-vaz — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — ilk tam sessiya (bilik bazası, import-diff rəyi, shard düzəlişi)

**Məhdudiyyət:** koordinator qaydası ilə mənbəyə heç bir sorğu göndərilmədi (mənbə 403 verir, circuit breaker). `NOTES.md` hələ 0 model yoxlanılıb göstərir — mərkəzi yoxlayıcı LADA-ya çatmayıb. İş yalnız lokal data, git, DB və `localhost:8080` API ilə görüldü.

**Edildi**
- `KNOWLEDGE.md` yaradıldı (54 model, qruplar, populyar sıra, nəsil×il×kuzov×yanacaq×qutu, elan sayları, xüsusiyyətlər).
- Import diff (HEAD → işçi ağac) rəyi:
  - `5.json`: +Vesta Sport (4691, 2 nəsil), +Vesta SW Cross (3515, 2 nəsil, 8 mod, CVT daxil); `modelCount` 47→53 — **təhlükəsiz (addımlarla)**: 0 elan istifadə edir, populyar sıraya toxunmur, hər ikisi Vesta qrupundadır. Addımlar: (1) `yearFrom/yearTo` əlavə et (edildi), (2) DB backfill olmadan API-də görünmür.
  - `vehicle-catalog.json` LADA girişi: HEAD ilə eynidir (models, modelGroups, popular/sortOrder) — dəyişiklik yoxdur, **təhlükəsiz**.
- Impact review (5.json düzəlişi): yalnız 4691 və 3515 modelləri; elan 0, saxlanmış filtr cədvəli yoxdur, SEO hub yoxdur; picker sırası dəyişmir; API hazırda DB-dən oxuduğu üçün dərhal effekt yoxdur. Qərar: **təhlükəsiz**.
- `5.json` düzəlişi (əvvəl → sonra):
  - 4 yeni nəsildə `yearFrom/yearTo` yox idi → əlavə edildi (`yearsLabel`-dan: 2022/2026 və 2015/2022). Səbəb: `VehicleCatalogService.yearInRange` null il aralığını "hər il uyğundur" sayır — backfill-dən sonra Vesta SW Cross Restaylinq 2016-da da görünərdi.
  - Kateqoriya `icon` və mod `categoryIcon` yox idi → shard-dakı eyni kateqoriyanın lokal ikonları (Sedan id 1, Universal id 4).
  - Mənbə sahələrinə (id, ad, illər, cc, hp, qutu) toxunulmadı. Ehtiyat nüsxə: scratchpad `5.before.json`.
- Test: `mvn -q -Dcars.build.dir=target-verify-lada test -Dtest=VehicleCatalogServiceTest` — keçdi (paralel agentlərlə toqquşmamaq üçün ayrıca build qovluğu).

**Tapılan, düzəldilməyən**
1. Modifikasiyalar natamamdır: 94 kuzov-kateqoriyasından 81-də 1 mod (default-only shard). Elan-spesifikasiyası Granta/Kalina AT, Vesta Robot/CVT, Vesta Cross/SW/XRAY/XRAY Cross CVT göstərir; bizdə yalnız MT. Canlı tam-kəşfli refetch lazımdır.
2. Niva Pickup (5660) gen id 32 iki dəfə (1995–2019 bir yarım kabin / 1995–1997 tək kabin). DB `uq_vehicle_generations_model_legacy` ikincini atır; API `/models/5660/profile?year=2010` "Pikap, tək kabin" (mod 25547) təklif edir — mənbədə yalnız 1995–1997. Kod/sxem problemi (backfill runner + unikal açar), Kia K4 ilə eyni.
3. 21103 (1824): catalog-da var, shard-da yox; profil yalnız spesifikasiyadan.
4. Vesta Sport/SW Cross DB-də 0 nəsil → `group-109` profilində yoxdur (2020: yalnız Vesta, Vesta Cross, Vesta SW modları).

**Növbəti dəfə üçün ipucu:** NOTES.md dolanda əvvəl popular (2107, 2106, Niva, 2115, Priora), sonra Vesta/XRAY qruplarını yoxla; qrup modelləri yoxlayıcıda atlanır — onlar üçün ayrıca `--model-id` lazımdır.
