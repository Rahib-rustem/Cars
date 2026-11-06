# İl → ban → nəsil: mənbənin dəqiq illəri kataloqa yazıldı — 2026-11-06

**Əvvəl → indi**

| Əvvəl | İndi |
|---|---|
| Kia, LADA, Changan, Land Rover-də il seçimi nəsilin istehsal aralığına (yearFrom–yearTo) görə idi; 11-03-də köhnə (xətalı, "o ildən sonrakı hamısı") `offeredYears` silinmişdi, düzgünü hələ yazılmamışdı | Hər nəsil üçün mənbənin göstərdiyi illər (`offeredYears`), hər (nəsil, ban) üçün o banın illəri modifikasiyalara yazılıb (`recheck-year-steps.py --offline --apply`) |
| `recheck-year-steps.py` yalnız nəsil səviyyəsində yazırdı — bir ildə hansı ban göstərildiyi düzəlmirdi (Forte 2019: mənbə yalnız Sedan, bizdə Hetçbek/Kupe də) | Skript (nəsil, ban) cütünün illərini o banın modifikasiyalarına yazır — kaskad banı il üzrə modifikasiyalardan seçir |
| İl sorğusu (`q[generation_years][]`) "o ildən sonra" oxunurdu | Qapalı il aralığı (`fetch-external-posting-catalog.py`) — bu düzəliş indiyə qədər `fix/catalog-year-range-request` worktree-də commit olunmamış qalmışdı |

**Mənbə:** `scripts/catalog-verify/year-steps/` — 2026-11-05 mənbədən qapalı il aralığı ilə alınmış cavablar (heç nə əl ilə yazılmayıb). Changan SC 6360A (7197) 2026-11-06 soruşuldu: mənbə formada heç bir il göstərmir.

**Yoxlama** (yalnız oxuyan, saytın il → ban → nəsil seçimi mənbənin cavabı ilə):

| Marka | Bu budaqdan stend | Dev (bu dəyişiklikdən əvvəl) |
|---|---|---|
| Kia | 74/74 eyni | 5 model fərqli (36 addım) |
| LADA | 54/54 eyni | 5 model fərqli (50 addım) |
| Land Rover | 11/11 eyni | 0 |
| Changan | 71/72 — SC 6360A yalnız bizdə | 2 model fərqli |

**Açıq qalan:** Changan SC 6360A — mənbə formada heç bir ildə təklif etmir, bizdə 2004–2010 Minivan; sahibin qərarı ilə hələlik saxlanılır (silinmir). Hyundai bu dəyişikliyə daxil deyil — dev-dəki 11-05 Hyundai artıq mənbə ilə eynidir (84/84).
