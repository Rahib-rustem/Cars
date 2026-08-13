# Mobile privacy disclosure matrisi

Bu sənəd release build-də olan real SDK və server davranışına əsaslanır. Hər SDK
dəyişikliyində App Store Privacy və Play Data Safety cavabları yenidən yoxlanır.

| Məlumat | Məqsəd | Emal edən | Hesabla əlaqəli | Default |
|---|---|---|---|---|
| Telefon nömrəsi | OTP auth, hesab | Avtoline backend/SMS provider | Bəli | Auth zamanı |
| Refresh token | Sessiya təhlükəsizliyi | Avtoline backend, cihaz Keychain/Keystore | Bəli | Auth zamanı |
| Installation ID və push token | Bildiriş çatdırılması | Avtoline backend, Firebase Cloud Messaging | Bəli | İcazədən sonra |
| Elan və media | Marketplace funksiyası | Avtoline backend/object storage | Bəli | İstifadəçi göndərəndə |
| Inquiry mesajları | Alıcı-satıcı əlaqəsi | Avtoline backend | Bəli | İstifadəçi göndərəndə |
| Crash diagnostics | Sabitlik | Firebase Crashlytics | Xeyr; user ID verilmir | Razılığa qədər söndürülüb |
| Performance traces | Performans | Firebase Performance | Xeyr | Razılığa qədər söndürülüb |
| Allowlist analytics eventləri | Məhsul keyfiyyəti | Firebase Analytics | Xeyr; advertising ID istifadə edilmir | Razılığa qədər söndürülüb |

## Store form cavabları

- Data sale: `No`.
- Cross-app tracking/advertising: `No`.
- Analytics, Crashlytics və Performance: optional, consent-gated.
- Push token: app functionality; authenticated device registration-a bağlıdır.
- Account deletion: app daxilində re-auth ilə mümkündür; backend user cascade və
  lokal secure/cache cleanup ilə tamamlanır.
- Data encrypted in transit: `Yes` production HTTPS üçün.
- User deletion request URL: `https://avtoline.az/mexfilik` və tətbiqdaxili profil.

## Release yoxlaması

1. `pubspec.lock` və native dependency report matrisi ilə müqayisə edilir.
2. Native auto-collection flag-larının `false` olduğu yoxlanır.
3. Consent söndürülmüş clean install-da analytics/crash/performance request-i
   göndərilmədiyi proxy ilə təsdiqlənir.
4. PII/token redaction testləri CI-də keçir.
5. Məxfilik səhifəsinin AZ/RU/EN mətni SDK davranışı ilə eyni olmalıdır.

