# catalog-make-mercedes — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — Planned: 4.json-da iki dəqiq düzəliş
Status: Planned
- `Metris` (3861) shard-dan silinəcək: kataloqdan artıq çıxarılıb (mənbədə yoxdur), `cars`-da 0 elan.
- `AMG GT 63` (gen 45) içindəki mod `75698` (Kupe/Benzin/1991cc/421hp, optionName mənbədə "AMG GT 43") silinəcək:
  yeni idxal onu `AMG GT 43` (3677) modelinə verib; GT 63-dəki nüsxə HEAD-dən merge-back qalığıdır (eyni mod id iki modeldə).

## 2026-10-19 — Done: bilik bazası, idxal diff rəyi, 2 data düzəlişi, kod bugları
Status: Done (mənbəyə sorğu atılmadı — koordinator qaydası; mənbə 403 verir)
- KNOWLEDGE.md yaradıldı: 726 model / 69 qrup + 43 qrupsuz, populyar sıra, hər qrup üzrə nəsil cədvəli, elan sayları.
- Düzəliş 1: `Metris` (3861) shard-dan silindi. Əvvəl 199 model → sonra 198. 0 elan.
- Düzəliş 2: `AMG GT 63` gen 45 → mod 75698 (GT 43-ün 2.0/421hp modu, dublikat) silindi. GT 63 gen 45: 2 mod → 1 (Hibrid 816hp).
  Shard: 505 → 504 mod; dublikat mod id: 1 → 0.
- İdxal diff rəyi (HEAD → iş ağacı): 7 yeni model shard-a (V 300 d 4MATIC, Vito 124, Vito 113, Vito 126, AMG GT 43,
  AMG GT 55 Coupe, CLE 180) — təhlükəsiz; Viano 3 nəsil → 1 nəsil (mərkəzi yoxlayıcı 2026-10-18 canlı təsdiqlədi, JSON hissəsi uyğun) — təhlükəsiz;
  C 43 AMG 4MATIC W206 nəsli itdi, C 63 AMG 4MATIC W206-ya 2 mod əlavə — canlı yoxlama lazımdır, elan yoxdur;
  S 320 + W221 restyle, V 250 + W447 restyle, 7 moda `seats` doldu — təhlükəsiz.
- Kod bugları (düzəldilmədi, mənim faylım deyil): B1 qrup profilində nəsil id toqquşması (`VehicleCatalogService.mergeGenerationsById`),
  B2 DB köhnədir/backfill yalnız əlavə edir (`VehicleCatalogBackfillRunner`), B3 yoxlayıcı qrup üzvlərini ötürür — təfsilat KNOWLEDGE.md §5.
- Kia tapıntısı (model daxilində dublikat nəsil id-si): Mercedes-də 0 hal.
- Test: `mvn -q -Dcars.build.dir=target-verify-mercedes test -Dtest=VehicleCatalogServiceTest` → exit 0 (keçdi).
- API spot-check (DB-dən verilir, JSON düzəlişlərini hələ əks etdirmir): group-6 2012, group-7 2018, group-106 2010, group-21 2015, group-19 2010.
- Növbəti dəfə: DB sinxronundan sonra Viano/V 300 d 4MATIC SAYT sətirlərini təkrar yoxla; canlı yoxlama siyahısı yekun hesabatdadır.
