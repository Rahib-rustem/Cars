# Bir mənbə id-si, iki nəsil — Kia Sportage, K4, Forte bölündü (2026-11-06)

**Əvvəl → indi**

| Model | Əvvəl (bir nəsil) | İndi (mənbə kimi iki nəsil) |
|---|---|---|
| Sportage | "III (China Market) 2018 – 2021", 37 mod, 2010–2014 və 2018–2021 illərində | "III (SL) 2010 – 2014" (34 mod) + "III (China Market) 2018 – 2021" (3 mod) |
| K4 | "I 2024 – 2026", 6 mod, 2014–2018 və 2024–2026 | "I (China Market) 2014 – 2018" (4 mod) + "I 2024 – 2026" (2 mod) |
| Forte | "I (China Market) 2017 – 2022", 37 mod, 2008–2013 və 2017–2022 | "I 2008 – 2013" (35 mod; Hetçbek, Kupe, Sedan) + "I (China Market) 2017 – 2022" (2 mod; Sedan) |

Səbəb: mənbə bu modellərdə eyni nəsil id-sini iki fərqli nəsil üçün işlədir və onları yalnız seçilən ilə görə ad + illərlə ayırır. Bizdə birləşmişdi — məs. 2011 Sportage seçəndə "III (China Market) 2018 – 2021" və hər iki nəslin mühərrikləri çıxırdı.

**Mənbə:** `scripts/catalog-verify/gen-variants/` — 2026-11-06 mənbədən, yalnız bu nəsillərin təklif olunduğu (il, ban) üçün yanacaq → ötürücü → qutu → modifikasiya (`scripts/recheck-generation-variants.py`). Heç nə əl ilə yazılmayıb; hər modifikasiya mənbənin göstərdiyi nəslə, mənbənin illəri ilə köçürüldü. Eyni id ilə ikinci nəsil kataloqda öz public id-sini alır (`VehicleCatalogService`, mövcud mexanizm).

**Yoxlama** (yalnız oxuyan):

| | Stend (bu budaq) | Dev (əvvəl) |
|---|---|---|
| İl → ban → nəsil adı, Kia 74 model | 73 eyni, 1 fərqli (K3 — aşağıda) | 70 eyni, 4 fərqli |
| (il, ban) üzrə modifikasiyalar — Sportage / K4 / Forte | 9/9 · 8/8 · 24/24 eyni | 0/9 · 0/8 · 12/24 |

**Açıq:** K3 (id 45) — mənbə "II (BD) 2018 – 2021" və "II (China Market)" (yalnız 2022) göstərir, amma 3 modifikasiyanı (75538, 75539, 75540) **hər iki** nəsildə. Bizdə modifikasiya id-si yeganədir — hansı nəslə qoyulsa, o biri tərəfdə 3 mod itir. Sahibin qərarına saxlanılıb, toxunulmayıb.
