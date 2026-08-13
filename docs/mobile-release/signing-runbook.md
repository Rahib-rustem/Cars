# Signing materiallarının backup və rotation proseduru

## Saxlanma

- Android upload keystore və Play App Signing recovery materialı yalnız təşkilatın
  şifrələnmiş secret manager-ində saxlanılır.
- Apple Distribution certificate, APNs key və App Store Connect API key eyni
  vault-da ayrı access policy ilə saxlanılır.
- CI yalnız environment-scoped, audit olunan short-lived access ilə materialı alır.
- Repo, artifact, log, chat və developer `.env` fayllarında raw material saxlanmır.

## Backup yoxlaması

Rübdə bir dəfə iki səlahiyyətli şəxs izolyasiya olunmuş runner-də backup-dan:

1. Android signing identity-ni bərpa edir və SHA-256 fingerprint-i müqayisə edir.
2. iOS temporary keychain yaradır, certificate/profile uyğunluğunu yoxlayır.
3. Staging artifact imzalayır; production store-a göndərmir.
4. Audit tarixini, operatorları və nəticəni secret manager audit qeydində saxlayır.

## Rotation

- Şübhəli sızma zamanı rollout dayandırılır, token/key revoke olunur və security
  incident açılır.
- APNs/App Store Connect key overlap dövrü ilə dəyişdirilir, yeni key təsdiqləndikdən
  sonra köhnə key revoke edilir.
- Android upload key itərsə Play Console upload-key reset proseduru işlədilir;
  app-signing key lokal olaraq dəyişdirilmir.
- Rotation-dan sonra CI staging build, push delivery və store upload smoke test keçir.

