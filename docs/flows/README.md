# Axın sənədləri və test case kataloqları

Hər domen agenti (`.claude/agents/<domen>-agent.md`) öz axınının **tam sənədinə** və **bütün test
hallarının kataloquna** cavabdehdir. Bu qovluq həmin iki faylın yeridir:

```
docs/flows/<domen>/FLOW.md    — axın necə işləyir (koddan yoxlanmış, aktual)
docs/flows/<domen>/CASES.md   — bütün hallar + hər birini hansı test yoxlayır
```

Köhnə `docs/<DOMEN>.md` faylları tarixçə və dizayn qeydi kimi qalır; **aktual həqiqət** `FLOW.md`-dədir.
İkisi ziddiyyət təşkil edərsə — `FLOW.md` düzdür, köhnə fayl düzəldilir və ya ona keçid verilir.

## Sahiblik qaydası (hər agent üçün)

1. Domendə **hər** kod dəyişikliyi eyni commit-də `FLOW.md` və `CASES.md`-ni yeniləyir:
   yeni/dəyişən hal → `CASES.md`-də sətir + test; davranış dəyişdisə → `FLOW.md`-də **əvvəl → indi**.
2. `CASES.md`-də `❌ yoxdur` olan hal **açıq borcdur** — gizlədilmir, silinmir; ya test yazılır,
   ya səbəbi ilə `🚫` (tətbiq olunmur) qeyd edilir.
3. İş **"bitdi"** sayılmır, əgər: sənəd koddan fərqlidirsə; yeni halın testi yoxdursa; test yalnız
   "yaşıl" görünür, amma kod söndürüləndə qırılmır (kritik hallar üçün mutasiya yoxlaması məcburidir);
   UI dəyişibsə və real brauzerdə (desktop + telefon eni) baxılmayıbsa.
4. Sənəd **koddan** yazılır: hər iddia `fayl:sətir` və ya testlə təsdiqlənməlidir. Təxmin yazılmır.
   Bilinməyən şey "yoxlanmayıb" kimi açıq yazılır.
5. Başqa domenə toxunan dəyişiklik `.claude/agents/CHANGELOG.md`-də qeyd olunur; zəif yer tapılarsa
   `.claude/agents/FLOW-HEALTH.md`-ə yazılır.

## `FLOW.md` strukturu (bu sıra ilə)

1. **Məqsəd və sərhədlər** — domen nəyə cavabdehdir, nə başqa agentindir (adı ilə).
2. **Giriş nöqtələri** — cədvəl: web marşrutları/komponentlər, mobil ekranlar, admin səhifələri,
   backend endpoint-ləri (metod, yol, auth tələbi, CSRF, rate limit).
3. **Axınlar addım-addım** — hər axın üçün web və mobil ayrıca; hər addımda nə göndərilir, nə
   qayıdır, hansı vəziyyətə keçir. Ardıcıllıq diaqramı lazım olduqda mətnlə.
4. **Məlumat və vəziyyət modeli** — cədvəllər/sütunlar, tokenlər, cookie-lər (ad, path, ömür,
   HttpOnly/Secure/SameSite), lokal yaddaş (web localStorage, mobil secure storage).
5. **Qaydalar və limitlər** — hər konfiqurasiya xassəsi: ad, env dəyişəni, defolt, nəyə təsir edir.
6. **Xətalar** — cədvəl: `ErrorCode` → HTTP status → nə vaxt → web-də nə görünür → mobildə nə görünür.
7. **Web ↔ mobil uyğunluğu** — hər funksiya üçün iki platformanın vəziyyəti; fərq varsa səbəbi.
8. **Təhlükəsizlik** — təhdidlər və hər birinə qarşı müdafiə (kodda harada), açıq risklər.
9. **Məlum boşluqlar və qərarlar** — tarixi ilə; sahibin qərarları (kimin, nə vaxt).
10. **Dəyişiklik tarixçəsi** — hər dəyişiklik üçün **əvvəl → indi**, commit.

## `CASES.md` strukturu

Hər hal bir sətir. Qruplar axına görə (məs. `OTP`, `SESSION`, `LOGOUT`).

| ID | Hal (verilib → edilir → gözlənilir) | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-OTP-001 | Düzgün nömrə → kod al → 200, kod 5 dəq etibarlı | müsbət | BE | inteqrasiya | `AuthFlowIntegrationTest#…` | ✅ |

- **ID**: `<DOMEN>-<QRUP>-NNN`, dəyişmir (silinən hal `🗑️` ilə qalır ki, ID təkrar istifadə olunmasın).
- **Növ**: `müsbət` · `mənfi` (validasiya, səhv giriş) · `kənar` (sərhəd dəyərləri, boş, çox uzun,
  unicode) · `təhlükəsizlik` (icazəsiz, başqasının resursu, saxtalaşdırma, təkrar) · `limit`
  (rate limit, kvota) · `paralellik` (yarış, təkrar klik) · `şəbəkə` (offline, timeout, 5xx) ·
  `UI-vəziyyət` (yüklənir, boş, xəta, uğur, deaktiv) · `vizual` · `a11y` · `i18n` (az/en/ru) ·
  `uyğunluq` (web = mobil).
- **Platforma**: `BE` · `WEB` · `MOB` · `ADMIN` · `E2E` (real stend, real brauzer).
- **Səviyyə**: `unit` · `inteqrasiya` (real DB/HTTP) · `komponent`/`widget` · `e2e` · `vizual`
  (ekran görüntüsü, desktop 1280 + telefon 390, mobil tətbiqdə açıq + qaranlıq tema).
- **Test**: `fayl#test adı` — tapıla bilən dəqiq istinad. Yoxdursa `—`.
- **Vəziyyət**: `✅` var və keçir · `🧪` var, mutasiya ilə yoxlanıb (kritik hallar üçün tələb) ·
  `⚠️` qismən (nəyi yoxlamadığı yazılır) · `❌` yoxdur (borc) · `🚫` tətbiq olunmur (səbəb) ·
  `🐞` test hal üzrə xəta tapıb (FLOW-HEALTH-də qeyd).

### Minimum əhatə — hər endpoint üçün

uğur · hər məcburi sahə boş/səhv format · auth yoxdur · səhv rol · başqasının resursu · tapılmadı ·
konflikt/təkrar · rate limit · CSRF (web) / Bearer (mobil) · server xətası zamanı istifadəçinin
gördüyü.

### Minimum əhatə — hər ekran/forma üçün

ilk vəziyyət · yüklənir · boş · xəta (real səbəb görünür) · uğur · düymə deaktiv/yüklənir ·
təkrar klik · ləğv · az/en/ru mətnləri · desktop + telefon eni · klaviatura/ekran oxuyucu
(etiketlər, fokus) · mobil: açıq/qaranlıq tema, böyük şrift.

### Kataloqun xülasəsi

Faylın başında: cəmi hal, ✅/🧪/⚠️/❌/🚫 sayı, son yoxlama tarixi və hansı test dəstləri
işə salınıb (komanda + nəticə).
