# catalog-make-changan — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — ilk tam sessiya: bilik bazası, import-diff icmalı, il düzəlişi
Məhdudiyyət: koordinator mənbəyə hər sorğunu qadağan etdi (403 + circuit breaker). Mənbə ilə canlı müqayisə edilmədi; `NOTES.md` hələ 0 model yoxlanıb göstərir (`state.json`-da `163:*` qeydi yoxdur). İstinad kimi 2026-10-18 importu (iş ağacındakı shard) istifadə olundu.

### Yaradıldı
- `KNOWLEDGE.md` — 71 model, 100 nəsil, qruplar, populyar sıra, alt-brendlər, tələlər.

### Import diff (HEAD → iş ağacı, 163.json) — hökmlər
| # | Dəyişiklik | Hökm |
|---|---|---|
| 1 | Eado III Restaylinq (281): + mod 83968 Hibrid/Reduktor 1497/218 | safe |
| 2 | CS 55 Plus II (45): mod 81018 217 → 215 a.g. | safe |
| 3 | CS 75 Plus: + nəsil 281 "III Restaylinq" 2025–2026, Hibrid/Reduktor 1497/245 | safe |
| 4 | Deepal S07 I Restaylinq (44): mod 83166 Variator → Reduktor | safe |
| 5 | Oshan X5 Plus (populyar #3) gen 32: "I (China Market)" → "I" | safe (id eyni, elan yox) |
| 6 | UNI-L gen 32: "I (China Market)" → "I" | safe |
| 7 | Qiyuan A07 I: − mod 71162 (Elektro 258) və 71163 (PHEV 1500/218) | safe with steps — natamam kəşf ola bilər, canlı yoxlama lazımdır; DB-də qalacaq (B2) |
| 8 | Qiyuan Q05: − nəsil 32 "I" 2023–2025 (mod 80944 PHEV 1493/190) | safe with steps — Nevo Q05 I-ə köçmüş görünür; canlı yoxlama; DB-də qalır |
| 9 | K50 (Hunter): təkrar gen id 32 ayrıldı → "I" 2020–2026 Dizel/MT + yeni gen 10730 "I (China Market)" 2024–2026 PHEV Reduktor 1998/**177** (əvvəl AT/367) | JSON üçün safe (B1 düzəlişi); DB resync-də NOT safe avtomatik — 75031 gen 32-də qalacaq, 10730 boş yaranacaq → əl ilə köçürmə lazımdır |
| 10 | Nevo Q05 I: illər null → 2023–2025; mod 80448 1500 → 1493 cc; − mod 80449 (215 a.g.) | safe with steps — silinmə canlı yoxlansın |
| 11 | + model Nevo Q06 (9547) I 2026: Elektro 306, PHEV 1497/367 | safe; DB-də model var, nəsil yoxdur → resync lazımdır |
| 12 | Media miqrasiyası: foto URL-lər öz CDN açarlarına | safe (bizim işimiz deyil) |
| vehicle-catalog.json | adCount 1380 → 1512; + Nevo Q06 qrupsuz siyahıya; populyar qruplar eynidir (11 qrup) | safe |

### Dəyişdim (163.json)
- CS 95 Plus (7190) I (32): yearFrom/yearTo null/null → 2023/2026 (yearsLabel "2023 – 2026").
- Qiyuan A06R (9244) I (32): null/null → 2025/2026 (yearsLabel "2025 – 2026").
- Səbəb: API `years: []` qaytarırdı, diler il seçə bilmirdi. **Saytda hələ həll olunmayıb** — DB-də də null (B2), resync lazımdır.
- Test: `mvn -q -Dcars.build.dir=target-verify-changan test -Dtest=VehicleCatalogServiceTest` → 30 test, 0 failure.

### API vs shard (localhost:8080, 71 model): 57 uyğun, 14 fərqli
CS 55 Plus, CS 75 Plus, Deepal S07, Eado, K50, Nevo Q05, Nevo Q06, Oshan X5 Plus, Qiyuan A07, Qiyuan Q05, UNI-L — hamısı importun DB-yə çatmaması (B2). SC 6360A — kataloqda olmadığı üçün DB-də yoxdur. CS 95 Plus, Qiyuan A06R — ilsiz.

### Həll olunmayanlar / növbəti dəfə
- Canlı yoxlama: 163:5181, 163:5182, 163:8359, 163:7193, 163:8579 (EV versiyası?), 163:8336 (Peak View RV nəsilləri), 163:7197 (SC 6360A model siyahısında varmı).
- DB resync (update/delete dəstəkli) olmadan heç bir shard düzəlişi saytda görünmür.
