# catalog-make-ford — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — ilk tam audit (yalnız lokal: data, git, DB, localhost API; mənbəyə sorğu YOX — koordinator qadağası, mənbə 403 verir)

**Nə edildi**
- `KNOWLEDGE.md` yaradıldı: model dəsti, adlandırma (regional "(North America)"/"(US)"/"(China Market)", ST/RS ayrıca model), populyar sıra (Fusion, Focus, Mustang, Escape), 106 modelin bütün nəsilləri (il, kuzov, yanacaq, ötürücü, qutu, mod sayı, mühərriklər), elan sayları, quirk-lər.
- Import diff-ə baxış: `2.json` HEAD ilə eynidir (media miqrasiyasından sonra da). `vehicle-catalog.json` Ford: adCount 1958→1781, `Gran Torino` (9564) əlavə, populyar qruplarda yalnız JSON açar sırası dəyişib (semantik eyni).
- API vs JSON müqayisəsi: picker-dəki 103 modelin 376 nəslinin hər birində `profile?year=<yearFrom|yearTo>&generationId=` → kuzov/yanacaq/qutu/ötürücü/mod dəstləri JSON ilə eynidir, **dublikat nəsil id-li 6 model istisna** (18 fərq sətri).
- Mənbə checker-i Ford-u hələ yoxlamayıb (`NOTES.md` boş, `state.json`-da `2:*` yoxdur).

**Tapıntılar**
1. B1 / KOD BAĞI: mənbənin nəsil id-ləri şablondur (32=I, 45=II, 17=III …), bir modeldə təkrarlanır. `VehicleCatalogBackfillRunner` (~357–376) + DB `uq_vehicle_generations_model_legacy` ikinci nəsli atır, modlarını birincisinə yazır. Ford: Escort III(US), Escape IV(China Market), F-150 IX(4), Fairlane VI(Argentina), Granada I(US)/II(US), Territory CX — 7 nəsil, 15 mod itib (shard 376/1033 vs DB 369/1018). Repro: `/api/vehicle/makes/2/models/83/profile?year=1983&generationId=17` Sedan/Universal 2.0 göstərir. Bütün markalarda: 26 marka, 40 model, 46 nəsil.
2. B2: API DB-dən oxuyur, backfill yalnız insert edir → shard düzəlişi DB resync-siz sayta çatmır.
3. B5: Mustang 2017 elanımız (#78, AT 2.3/317) — API 2017 üçün yalnız MT verir. Focus/Escape/Fusion-da elanlardakı bir neçə mühərrik/qutu variantı kataloqda yoxdur (KNOWLEDGE §5.3b).
4. Country Squire V `1690–1694`, VI `1695–1968` — bütün git versiyalarında belədir (mənbədən), picker 1690…1968 il verir.
5. `Gran Torino` picker-də var, shard-da nəsil yoxdur → boş profil.
6. `Transit` (91), `Econoline`, `Transit Connect`, `Transit Custom` shard-da var, picker/DB-də yox; 7 aktiv Transit elanımız var (hub `/elanlar/marka/ford/transit` işləyir, `cars`-dan qurulur).
7. Fusion (populyar #1) Avropa hetçbekidir 2002–2012; ABŞ sedanı `Fusion (North America)` populyar deyil.

**Nə dəyişdi (data)**: heç nə. `2.json`-a toxunulmadı — mənbə ilə təsdiqlənmiş fərq yoxdur (NOTES boş), dublikat-id problemi kod bağıdır (id dəyişmək mənbə id-lərindən ayrılmaq olardı və növbəti import geri yazardı), Country Squire illəri mənbədən gəlir. Data dəyişmədiyi üçün `VehicleCatalogServiceTest` işə salınmadı.

**Canlı yoxlama lazımdır (mərkəzi checker üçün)**: 2:8047 (Country Squire illəri), 2:9564 (Gran Torino nəsilləri), 2:83, 2:637, 2:874, 2:5275, 2:1293, 2:5301 (dublikat id-li nəsillər mənbədə necə ayrılır), 2:88, 2:85, 2:637, 2:640 (çatışmayan mod variantları), 2:91 (Transit minik elan formasında varmı), 2:640/2:637/2:88 (üst-üstə düşən nəsil illəri).

**Növbəti dəfə üçün**: NOTES.md dolduqdan sonra populyar modellərdən başla; hər düzəlişdən sonra DB resync və API ilə yoxla (B2); apicheck skriptinin məntiqi: hər nəsil üçün profile(year, generationId) dəstlərini JSON-un öz modları ilə müqayisə et.
