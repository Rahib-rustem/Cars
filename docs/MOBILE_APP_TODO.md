# Mobile App — Planlaşdırma və TODO (Gələcək İş, Hələ Başlanmayıb)

> **Status: 📋 PLANLAŞDIRMA SƏNƏDİ.** Bu sənəd `docs/`-dakı digər sənədlərdən fərqli olaraq
> **mövcud kodu təsvir etmir** — heç bir `apps/mobile/` qovluğu, Flutter layihəsi və ya mobil
> kod hələ yaradılmayıb. Məqsəd — iş başlayanda addım-addım izlənə bilən bir yol xəritəsi
> qoymaq, ilkin qərarları qeydə almaq. **Nə vaxt başlanacağı hələ təyin edilməyib** (2026-08-09
> tarixli qərar: "hələ indi başlamırıq, gələcəkdə başlayacayıq").
>
> Kodla təsdiqlənmiş `docs/*.md` sənədlərinin əksinə, bu sənədin heç bir hissəsi "yoxlanılıb"
> statusunda deyil — hamısı qərar/plandır, dəyişə bilər.

---

## 0. İlkin qərarlar (2026-08-09 tarixli müzakirədən)

| Sual | Qərar | Status |
|---|---|---|
| Framework | **Flutter + Dart** | Seçilib (alternativ: React Native — trade-off §1-də) |
| Repo yerləşməsi | Eyni monorepo, `apps/mobile/` (tək Flutter layihəsi, `ios/`+`android/` Flutter-in öz daxili qovluqlarıdır) | Seçilib |
| Başlama tarixi | Hələ təyin edilməyib | Açıq |
| Minimum OS versiyaları (iOS/Android) | Hələ qərar verilməyib | Açıq |
| Bundle ID / package name (məs. `az.avtoline.app`) | Hələ qərar verilməyib | Açıq |
| MVP-də hansı flow-lar olacaq | Hələ dəqiqləşdirilməyib (təklif §3-də) | Açıq |

---

## 1. Flutter vs React Native — qeyd olunmuş trade-off

**Flutter (seçilmiş istiqamət):** tək Dart kod bazası, yüksək performans, native-yə yaxın hiss —
amma `packages/types`/`packages/shared`-dəki mövcud TypeScript kodu ilə **heç bir paylaşım
yoxdur** (Dart tamam ayrı runtime/dil). Tip uyğunluğu saxlamaq üçün backend DTO-larından
Dart model codegen (məs. OpenAPI spesifikasiyasından) ayrıca qurulmalı olacaq.

**React Native (baxılmayan alternativ):** komandanın hazırkı React/TypeScript təcrübəsinə daha
yaxındır, nəzəri olaraq `packages/shared`-dəki təmiz (React-siz) funksiyaları (format, validator)
paylaşmaq mümkün olardı — amma performans/native-hiss Flutter qədər deyil.

**Qərar Flutter-dədir — 2026-08-09-da performans/etibarlılıq baxımından yenidən müzakirə edilib
və TƏSDİQLƏNİB.** Əsas əsaslandırma: sadə marketplace tipli tətbiq (ağır qrafika/oyun deyil)
üçün yaxşı qurulmuş Flutter ilə RN "New Architecture" arasında son-istifadəçi səviyyəsində
performans fərqi əhəmiyyətsizdir; Flutter-in hər iki platformada eyni piksel-mükəmməl görünüşü
üstünlük kimi seçilib (komandanın RN-ə uyğun React/TS təcrübəsi olsa da). Bu bölmə arxiv üçün
saxlanılır — gələcəkdə yenidən baxılarsa buradan başlanmalıdır.

---

## 2. Mərhələ 0 — Texniki qərarlar (kod yazılmazdan əvvəl)

- [ ] Minimum dəstəklənən iOS/Android versiyaları təyin edilsin
- [ ] Bundle ID / package name seçilsin (domain-ə uyğun, məs. `az.avtoline.app` və ya
      `com.avtoline.app`)
- [ ] State management yanaşması seçilsin (Riverpod/Bloc/Provider — Flutter ekosistemində)
- [ ] Backend DTO-larından Dart model generasiyası üçün alət seçilsin (OpenAPI codegen və ya əl
      ilə saxlanılan paralel `models/` qovluğu)
- [ ] `apps/mobile/` adı kök `package.json`-un `workspaces` massivinə **əlavə edilməməlidir**
      (Flutter npm workspace deyil) — yalnız fiziki qovluq kimi əlavə olunacaq, sənədləşdirilsin
      ki, gələcək inkişafçı "niyə workspace-də deyil" sualı verməsin

---

## 3. Mərhələ 1 — Backend hazırlığı (mobil üçün uyğunlaşdırma)

Hazırkı backend veb-birinci dizayn edilib (`docs/AUTH.md`) — mobil üçün bir neçə nöqtə əvvəlcədən
düşünülməlidir:

- [ ] **Auth**: hazırkı sistem cookie-based JWT (`ACCESS_TOKEN` HttpOnly) + `XSRF-TOKEN`
      CSRF-dir (bax `MASTER.md` §5) — native mobil HTTP client-lər (Dart `http`/`dio`)
      cookie-ni avtomatik idarə etmir. Ya mobil üçün ayrıca **Bearer token** rejimi açılmalı
      (backend-də JWT infrastrukturu onsuz da var, sadəcə cookie-siz çıxış forması lazımdır),
      ya da Dart tərəfində cookie-jar inteqrasiyası qurulmalıdır. **Qərar tələb edir.**
- [ ] **Push bildirişlər**: hazırkı in-app bildiriş sistemi WebSocket-based-dir (`REALTIME.md`)
      — tətbiq arxa planda/bağlı olanda işləməyəcək. Real push (FCM — Android, APNs — iOS)
      inteqrasiyası lazımdır: `users` cədvəlinə push-token sahəsi (`DATABASE.md`-ə uyğun formada),
      `NotificationService`-ə yeni kanal əlavə olunmalı (bax `NOTIFICATIONS.md`-in kanal-seçimi
      pattern-i — eyni prinsiplə).
- [ ] **API versiyalaşdırma**: mobil app store review-dan keçdikdən sonra backend-i dərhal
      dəyişmək riskli ola bilər (köhnə app versiyaları bir müddət canlıda qalır) — breaking
      change-lərə qarşı strategiya (API versiyalama və ya geriyə-uyğun dizayn) qərarlaşdırılmalı.
- [ ] **Media upload**: mobil kamera/qalereya-dan foto/video yükləmə axını (`MEDIA.md`-in real,
      sadə presigned-S3-PUT modelinə uyğun ola bilər — `LISTINGS.md` §12-dəki yaratma axınının
      Dart qarşılığı).

---

## 4. Mərhələ 2 — MVP əhatəsi (təklif, dəqiqləşdirilməli)

Backend-in artıq mövcud olduğu flow-lardan (bax `docs/MASTER.md` §3-dəki modul cədvəli) MVP
üçün prioritet sırası təklifi:

1. [ ] Auth (SMS OTP login — `AUTH.md`)
2. [ ] Elan siyahısı/axtarış/filtr (`LISTINGS.md` §10)
3. [ ] Elan detalı + telefon reveal (`LISTINGS.md` §7)
4. [ ] Favorites (`FAVORITES.md`)
5. [ ] Inquiry/mesajlaşma (`INQUIRY.md`)
6. [ ] Elan yaratma (foto/video daxil, `LISTINGS.md` §3)
7. [ ] Hesab/profil (`ACCOUNT.md`)

Dealer/Salon/İdxalçı (`DEALERS.md`), admin panel (`ADMIN.md`), CMS səhifələri (`CONTENT.md`) —
MVP-dən sonrakı mərhələ üçün namizəd, ilkin buraxılışda tələb olunmaya bilər (qərar tələb edir).

---

## 5. Mərhələ 3 — Platform-spesifik hazırlıq

- [ ] Apple Developer Program hesabı (App Store Connect üçün)
- [ ] Google Play Console hesabı
- [ ] iOS sertifikatları/provisioning profile-ları
- [ ] Android keystore (imzalama açarı) — **təhlükəsiz saxlanılmalıdır, itirilməsi tətbiqin
      yenilənə bilməməsinə səbəb olar**
- [ ] Store metadata: Azərbaycan dilində təsvir, skrinşotlar, ikon, gizlilik siyasəti səhifəsi
      (mövcud `docs/CONTENT.md`-dəki `privacy`/`terms` CMS səhifələrinə keçid ola bilər)

---

## 6. Mərhələ 4 — CI/CD

- [ ] Flutter üçün build/test job-u (`.github/workflows/`-ə yeni fayl, ya da mövcud
      `ci.yml`-ə əlavə — Node/Java job-larından tam asılı olmayan, ayrı runner tələb edir)
- [ ] Store submission avtomatlaşdırması üçün alət seçimi (Fastlane / Codemagic / GitHub
      Actions native)
- [ ] Test strategiyası: Flutter-in öz `flutter test` (widget/unit) + inteqrasiya testləri —
      bu layihənin `TESTING.md`-dəki JUnit/Vitest/Playwright üç-qatlı modelinə paralel, dördüncü
      bir qat kimi düşünülməlidir

---

## 7. Mərhələ 5 — Buraxılış

- [ ] TestFlight (iOS) / Internal Testing (Android) daxili sınaq
- [ ] Store review prosesi (hər ikisinin öz gözləmə müddəti/qaydaları var)
- [ ] Production buraxılış
- [ ] Buraxılışdan sonra: bu sənəd "planlaşdırma" statusundan çıxıb, real
      `docs/MOBILE.md`/`docs/MOBILE_ARCHITECTURE.md` kimi **kodla doğrulanmış** sənədə
      çevrilməlidir — məhz bu sessiyanın kəşf etdiyi "sənəd plan olaraq qalıb, kod dəyişib,
      sənəd köhnəlib" probleminin təkrarlanmaması üçün (bax memory `feedback-docs-code-sync`).

---

*Bu sənəd `docs/MASTER.md` §17 indeksinə əlavə olunub. İş başlayanda hər mərhələ öz alt-tapşırıqları
ilə genişləndirilməli, tamamlanan maddələr `[x]`-ə çevrilməlidir — `tasks/README.md`-dəki
faza-əsaslı format nümunə ola bilər.*
