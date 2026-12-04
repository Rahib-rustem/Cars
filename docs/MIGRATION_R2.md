# AWS-dən çıxış — Mərhələ 1: Media saxlama S3 → Cloudflare R2

> Status: **kod hazırdır, keçid edilməyib.** AWS (S3, SNS, EB, RDS, Amplify) olduğu kimi işləyir.
> Bu sənəd yalnız foto/video saxlamanın R2-yə köçürülməsini əhatə edir. Server (EB), baza (RDS),
> sayt (Amplify) və SMS (SNS) sonrakı mərhələlərdir.
> Kataloq yoxlaması/sinxronizasiyası (`catalog:*` skriptləri, `VehicleCatalogService`) bu işə daxil deyil və dəyişdirilməyib.

## Niyə R2

| | AWS S3 + CloudFront | Cloudflare R2 |
|---|---|---|
| Durability | 99.999999999% | 99.999999999% |
| Availability SLA | 99.9% | 99.9% |
| Saxlama | ~$0.023/GB | $0.015/GB (ilk 10 GB pulsuz) |
| Trafik (egress) | ~$0.09/GB | **$0** |
| API | S3 | S3-uyğun — eyni AWS SDK işləyir |

## Kodda nə dəyişdi

- `S3Config`: S3Client və S3Presigner yeni `app.storage.s3.*` parametrlərini oxuyur. Boşdursa — köhnə
  davranış (AWS S3). SNS həmişə `app.aws.*` ilə AWS-də qalır.
- `ProdLaunchGuard`: `S3_ENDPOINT` verilib, `MEDIA_CDN_BASE_URL` boşdursa, prod açılmır.
- Test: `S3ConfigTest` (AWS default, R2 endpoint + öz açarlar, SNS AWS-də qalır).
- `apps/public/next.config.ts` CSP: `S3_ENDPOINT` (və ya `NEXT_PUBLIC_S3_ENDPOINT`) verilibsə, onun origin-i
  `connect-src`-ə əlavə olunur — brauzer fotonu presigned URL ilə birbaşa R2-yə PUT edir. Bu dəyişən
  **saytın build mühitində də** olmalıdır (CSP build zamanı hesablanır), yoxsa yükləmə brauzerdə bloklanır.

### Yeni env dəyişənləri (backend)

| Dəyişən | R2 üçün dəyər |
|---|---|
| `S3_ENDPOINT` | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` |
| `S3_REGION` | `auto` |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | R2 API token açarları |
| `AWS_S3_BUCKET` | R2 bucket adı (dəyişməyə bilər) |
| `MEDIA_CDN_BASE_URL` | `https://media.avtoline.az` (indiki kimi) |
| `CATALOG_MEDIA_PUBLIC_BASE_URL` | `https://media.avtoline.az/uploads` — boş qalsa kataloq şəkilləri amazonaws ünvanına baxar |

`AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` SNS üçün qalır.

## Addımlar

### 1. Cloudflare (siz)
1. Cloudflare hesabı → **R2** → bucket yaradın (location hint: *Eastern Europe*).
2. **R2 → Manage API tokens** → *Object Read & Write*, yalnız bu bucket üçün. Access Key + Secret saxlayın.
3. Bucket → **Settings → CORS**: `https://avtoline.az`, `https://www.avtoline.az`, `https://admin.avtoline.az`
   üçün `PUT`, `GET`, `HEAD` icazəsi (brauzer presigned URL ilə birbaşa yükləyir).
4. **Bucket lock / versioning** yoxdur — təsadüfi silinmədən qorunmaq üçün tokeni yalnız bu bucket-la məhdudlaşdırın.

### 2. Test bucket ilə yoxlama (AWS-ə toxunmadan)
Lokal `.env.local`-da: `AWS_ENABLED=true`, R2 test bucket dəyişənləri, `MEDIA_CDN_BASE_URL=<bucket r2.dev URL>`.
Elan yaradın → foto + video yükləyin → elan səhifəsində açılır? Silmə işləyir?

### 3. Mövcud faylların köçürülməsi
`rclone` ilə (S3 → R2, fayl yolları eyni qalır):
```bash
rclone sync aws:<s3-bucket> r2:<r2-bucket> --progress --checksum
rclone check aws:<s3-bucket> r2:<r2-bucket>
```
Keçid gününə qədər bir neçə dəfə təkrarlana bilər — yalnız yeni fayllar kopyalanır.

### 4. Bazada köhnə amazonaws linkləri
Prod bazada yoxlayın (yalnız oxuma):
```sql
select 'car_media', count(*) from car_media where url like '%amazonaws.com%'
union all select 'dealers.logo', count(*) from dealers where logo_url like '%amazonaws.com%'
union all select 'dealers.cover', count(*) from dealers where cover_photo_url like '%amazonaws.com%'
union all select 'business_applications', count(*) from business_applications where logo_url like '%amazonaws.com%';
```
0 deyilsə — S3 bağlanmadan əvvəl bu linklər `media.avtoline.az`-a çevrilməlidir (ayrıca migration, təsdiqlə).
Kataloq cədvəlləri (`vehicle_*`) bu iş çərçivəsində dəyişdirilmir.

### 5. Keçid (cutover)
1. Son `rclone sync`.
2. `media.avtoline.az` → R2 bucket-ın **custom domain**-ı (Cloudflare DNS tələb edir; domen hələ Route 53-dədirsə,
   əvvəlcə `avtoline.az` zonası Cloudflare-ə köçürülməlidir).
3. EB env-ə R2 dəyişənlərini əlavə edin → deploy.
4. Son `rclone sync` (keçid anında yüklənənlər üçün).
5. 1–2 həftə izləyin. S3 bucket silinmir — yalnız sonra.

### Geri qaytarma
EB env-dən `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` silinir → deploy.
`media.avtoline.az` yenidən CloudFront-a yönləndirilir. Keçiddən sonra R2-yə yüklənən fayllar `rclone`
ilə S3-ə geri kopyalanır.

## Sonrakı mərhələlər (hələ başlanmayıb)
- DNS: Route 53 → Cloudflare
- Sayt: Amplify → ?
- Backend: Elastic Beanstalk → ?
- Baza: RDS → ?
- SMS: SNS → yerli provayder / Telegram OTP
- Hosting seçimi aktual qiymətlər yoxlanılaraq ediləcək (Hetzner 2026-da bahalaşıb).
