# AWS-dən çıxış — Mərhələ 2: Bir serverdə hosting (OVHcloud VPS)

> Status: **avtoline.az bu quruluşdan (Docker Compose + Caddy) cavab verir** (2026-12-10 yoxlanılıb). `main`-ə push-dan sonra
> Amplify və ya JAR yükləmək lazım deyil: «Avtomatik deploy» bölməsinə baxın.
> Media saxlama üçün əvvəlcə [`MIGRATION_R2.md`](./MIGRATION_R2.md) — R2 bu quruluşun bir hissəsidir.
> SMS hələlik AWS SNS-də qalır (yalnız SNS açarları lazımdır).

## Arxitektura

```
İstifadəçi ──► Cloudflare (DNS, SSL, CDN, DDoS, pulsuz)
                 │
                 ├─ media.avtoline.az ──► Cloudflare R2 (foto/video)
                 │
                 └─ avtoline.az, admin.avtoline.az ──► OVH VPS-2 (4 vCPU / 8 GB / 75 GB)
                        Caddy :443 (Cloudflare Origin Certificate)
                          ├─ /api/revalidate → public (Next.js :3000)
                          ├─ /api/*, /ws/*   → backend (Spring Boot :8080)
                          ├─ /*              → public (Next.js)
                          └─ admin.*         → admin SPA (statik) + /api, /ws → backend
                        postgres :5432 · redis :6379 (yalnız daxili şəbəkə)
```

| Konteyner | RAM limiti |
|---|---|
| backend (JVM heap 1.5 GB) | 2.5 GB |
| public (Next.js) | 1.5 GB |
| postgres | 1.5 GB |
| caddy + admin | 256 MB |
| redis | 192 MB |
| **Cəmi** | ~6 GB (8 GB-dan; qalanı OS + 4 GB swap ehtiyatı) |

4 GB-lıq serverdə (VPS-1): `.env`-də `JAVA_HEAP=768m`, compose-da limitləri yarıya endirin.

## Fayllar

| Fayl | Nə edir |
|---|---|
| `deploy/docker-compose.yml` | Bütün servislər |
| `deploy/backend.Dockerfile` | Java 21 + ffmpeg (video emalı) |
| `deploy/public.Dockerfile` | Next.js sayt |
| `deploy/caddy.Dockerfile` | Caddy + admin panel (statik) |
| `deploy/Caddyfile` | Marşrutlar, real istifadəçi IP-si (Cloudflare), SSL |
| `deploy/.env.example` | Bütün env dəyişənləri — serverdə `deploy/.env` olaraq doldurulur |
| `deploy/setup-server.sh` | Yeni Ubuntu serverin bir dəfəlik qurulumu |
| `deploy/backup.sh` | Gündəlik baza backup-ı → R2 |
| `deploy/auto-deploy.sh` | `main`-ə push → avtomatik yeni versiya, alınmasa əvvəlkinə qayıdış |

## Addımlar

### 1. Server (siz)
OVHcloud → **VPS-2**, aylıq ödəniş, **Ubuntu 24.04**, Avropa datacenter (Frankfurt / Varşava / Fransa).
Alarkən **SSH açarınızı** əlavə edin (şifrə ilə giriş əvəzinə).

### 2. Cloudflare (siz)
1. `avtoline.az` domenini Cloudflare-ə əlavə edin → Cloudflare-in verdiyi 2 nameserver-i domen qeydiyyatçısında yazın.
   Bu, DNS-i Route 53-dən Cloudflare-ə keçirir — **mövcud bütün DNS qeydlərinin** (MX/Zoho mail, TXT və s.)
   Cloudflare-ə köçdüyünü yoxlayın, yoxsa email dayanar.
2. **SSL/TLS → Overview:** *Full (strict)*.
3. **SSL/TLS → Origin Server → Create Certificate** (15 il) → `origin.pem` və `origin.key` saxlayın.
4. Hələlik DNS qeydlərini AWS-ə yönəlmiş saxlayın. Serverə keçid 5-ci addımdadır.

### 3. Serverin qurulumu
```bash
ssh root@<SERVER_IP>
git clone <repo-url> /opt/avtoline && cd /opt/avtoline
git checkout <branch>
bash deploy/setup-server.sh            # Docker, firewall, swap, avto-yeniləmə, backup cron
cp deploy/.env.example deploy/.env && chmod 600 deploy/.env
nano deploy/.env                        # sirləri doldurun (openssl rand -base64 48)
mkdir -p deploy/certs && nano deploy/certs/origin.pem && nano deploy/certs/origin.key
chmod 600 deploy/certs/*
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
docker compose -f deploy/docker-compose.yml --env-file deploy/.env ps
```
İlk build ~10–15 dəqiqə çəkir.

### 4. Test (AWS hələ canlıdır)
Öz kompüterinizin `/etc/hosts` faylında `avtoline.az` və `admin.avtoline.az`-ı server IP-sinə yönəldin
(Cloudflare sertifikatı yalnız Cloudflare arxasında etibarlıdır — brauzer xəbərdarlığını qəbul edin),
və ya Cloudflare-də `test.avtoline.az` qurun. Yoxlayın: ana səhifə, axtarış, elan, login (SMS),
elan yaratma + foto/video, admin panel, bildirişlər (WebSocket).

### 5. Keçid (gecə, ~1 saat)
1. AWS-də yeni elan qəbulunu dayandırın (və ya qısa texniki fasilə).
2. Baza: RDS-dən dump → serverə bərpa:
   ```bash
   pg_dump -h <RDS_HOST> -U <user> -d carsdb -Fc > rds.dump          # RDS-ə çıxışı olan yerdən
   docker compose -f deploy/docker-compose.yml --env-file deploy/.env exec -T postgres \
     pg_restore -U "$DB_USERNAME" -d "$DB_NAME" --clean --if-exists --no-owner < rds.dump
   docker compose -f deploy/docker-compose.yml --env-file deploy/.env restart backend
   ```
3. Media: son `rclone sync` S3 → R2 (`MIGRATION_R2.md` §3).
4. Cloudflare DNS: `avtoline.az`, `www`, `admin` → server IP (**Proxied**, narıncı bulud);
   `media` → R2 custom domain.
5. Yoxlama siyahısı (4-cü addım) yenidən.
6. 1–2 həftə AWS-i silmədən saxlayın (geri qayıtmaq = DNS-i AWS-ə qaytarmaq).
   Sonra: EB, RDS (son snapshot ilə), Amplify, S3, CloudFront silinir. SNS qalır.

## Gündəlik iş

| Nə | Əmr |
|---|---|
| Yeni versiya | `main`-ə push (aşağıda «Avtomatik deploy») |
| Yeni versiya, əl ilə (avtomatik deploy qurulmayıbsa) | `git pull && docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build` |
| Loglar | `docker compose -f deploy/docker-compose.yml logs -f backend` |
| Vəziyyət | `docker compose -f deploy/docker-compose.yml ps` |
| Əl ilə backup | `deploy/backup.sh` |
| Backup-dan bərpa | `pg_restore --clean --if-exists --no-owner` (yuxarıdakı kimi) |

## Avtomatik deploy

**Əvvəl:** push yalnız GitHub-a gedirdi, serverdə `git pull` + `up -d --build` əl ilə işlədilirdi.
**İndi:** server hər 2 dəqiqədən bir `origin/main`-ə baxır və yeni commit-i özü qaldırır. Serverə kənardan
qoşulan yoxdur, GitHub-da server açarı saxlanmır.

Bir dəfəlik qurulum (serverdə, root):
```bash
cd /opt/avtoline && git pull --ff-only && bash deploy/auto-deploy.sh --install
```
Qurulumdan sonrakı ilk yoxlama `main`-in son halını qaldırır.

Ardıcıllıq: baza backup-ı → işləyən image-lərin saxlanması → build (sayt işləyir) → yeni konteynerlər →
health check + ana səhifə və `/api/cities` yoxlaması. Konteynerlər dəyişəndə sayt qısa müddət cavab verməyə bilər.

| Hal | Nə baş verir |
|---|---|
| Build alınmır | Sayta toxunulmur, əvvəlki versiya işləyir |
| Yeni versiya açılmır və ya cavab vermir | Əvvəlki image-lər və kod qaytarılır |
| Diskdə 8 GB-dan az yer var | Əvvəl Docker build keşi təmizlənir (image və bazaya toxunulmur). Yenə azdırsa, deploy başlamır |
| Backup alınmır, serverdə fayl əl ilə dəyişdirilib, `main` tarixçəsi dəyişib | Deploy başlamır |
| GitHub cavab vermir | 2 dəqiqə sonra yenidən yoxlayır |
| Yalnız sənəd, ML, mobil və ya skript dəyişib | Kod yenilənir, sayt yenidən başlamır |

Uğursuz commit bir dəfə bildirilir və yeni commit gələnə qədər təkrar edilmir.
**Düzəliş (2026-12-20):** əvvəl çox fayllı push bəzən «heç nə dəyişməyib» sayılırdı və sayt yenilənmirdi
(`pipefail` + `grep -q`; 7bff64ff belə ötürüldü). İndi siyahı tam oxunur, testi var.

**Geri qayıdış bazanı qaytarmır:** köhnə sütunu silən miqrasiyadan sonra köhnə versiya işləməyə bilər, onda
`/var/backups/avtoline`-dakı deploydan əvvəlki backup lazımdır.

| Nə | Əmr |
|---|---|
| Vəziyyət | `deploy/auto-deploy.sh --status` |
| Log | `tail -f /var/log/avtoline-deploy.log` |
| Dayandırmaq / davam | `deploy/auto-deploy.sh --pause` / `--resume` |
| Uğursuz commit-i təkrar | `deploy/auto-deploy.sh --retry` |

Bildirişlər autoheal ilə eyni Telegram botuna gedir. Testlər: `deploy/tests/auto-deploy.test.sh` (CI-da işləyir).
Server GitHub testlərini gözləmir: qoruma push öncəsi yoxlamalardır (`.husky/pre-push`). Yeni worktree-də
`npm ci` işlədilməyibsə, bu yoxlamalar səssizcə ötürülür.

## Sıradan çıxma və monitorinq

| Hal | Nə baş verir |
|---|---|
| Konteyner çökür (xəta, yaddaş bitməsi) | `restart: unless-stopped` → Docker dərhal yenidən başladır (backend: `ExitOnOutOfMemoryError`) |
| Konteyner donur, cavab vermir | Health check (backend `/actuator/health`, public `favicon.ico`, postgres `pg_isready`) → `deploy/autoheal.sh` (cron, hər dəqiqə) restart edir |
| Konteyner dayanmadan çökür | autoheal 30 dəqiqədə bir xəbərdarlıq göndərir |
| Server yenidən başlayır | Docker avtomatik açılır, konteynerlər özü qalxır (2–5 dəq.) |
| Server tam sıradan çıxır | Sayt dayanır → yeni server + `setup-server.sh` + R2-dəki son backup (~1 saat). Media R2-də, itmir |

**Telegram xəbərdarlığı (autoheal):** `deploy/.env`-də `AUTOHEAL_TELEGRAM_BOT_TOKEN` və `AUTOHEAL_TELEGRAM_CHAT_ID`.
Log: `/var/log/avtoline-autoheal.log`.

**Xarici monitorinq (mütləq):** server özü tam dayansa, onu yalnız kənardan görmək olar.
[UptimeRobot](https://uptimerobot.com) (pulsuz, 5 dəq.) və ya Better Stack (pulsuz, 3 dəq.):

| Monitor | URL | Nəyi yoxlayır |
|---|---|---|
| Sayt | `https://avtoline.az/` | Cloudflare → Caddy → Next.js |
| API + baza | `https://avtoline.az/api/cities` | Backend + PostgreSQL |
| Admin | `https://admin.avtoline.az/` | Admin panel |

Alert kanalı: email + Telegram. `/actuator/*` Caddy tərəfindən xaricə açılmır (yalnız daxili health check).

## Təhlükəsizlik qeydləri
- Postgres və Redis xaricə açıq deyil (port publish edilmir).
- Real istifadəçi IP-si: Caddy yalnız Cloudflare IP-lərindən gələn `CF-Connecting-IP`-yə etibar edir
  və backend-ə `X-Forwarded-For` olaraq ötürür — login/OTP limitləri düzgün işləyir.
  Cloudflare IP siyahısı Caddyfile-dadır; nadir hallarda yenilənməlidir (cloudflare.com/ips).
- SSH: şifrə ilə girişi söndürün (`PasswordAuthentication no`) — yalnız SSH açarı işlədiyini yoxladıqdan sonra.
- Docker 80/443 portlarını özü açır; `ufw` qaydaları konteyner portlarına tətbiq olunmur.

## Aylıq xərc
OVH VPS-2 $10 (aylıq) / $8.50 (12 ay) + R2 ~$0–2 + Cloudflare $0 + SNS (SMS sayına görə) + Gemini (istifadəyə görə).
