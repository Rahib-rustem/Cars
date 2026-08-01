# AWS Setup & Configuration Guide

> Complete professional guide for setting up all AWS services needed for the Cars Sale Platform.

---

## Table of Contents

1. [Account Setup](#1-account-setup)
2. [IAM — Security & Permissions](#2-iam--security--permissions)
3. [VPC — Network Setup](#3-vpc--network-setup)
4. [RDS — PostgreSQL Database](#4-rds--postgresql-database)
5. [S3 — Image & Video Storage](#5-s3--image--video-storage)
6. [CloudFront — CDN for Fast Delivery](#6-cloudfront--cdn-for-fast-delivery)
7. [EC2 — Application Server](#7-ec2--application-server)
8. [Elastic Beanstalk — Backend Deployment](#8-elastic-beanstalk--backend-deployment)
9. [Route 53 — Custom Domain](#9-route-53--custom-domain)
10. [ACM — SSL Certificate (HTTPS)](#10-acm--ssl-certificate-https)
11. [Email — Zoho ZeptoMail (not AWS)](#11-email--zoho-zeptomail-not-aws)
12. [Secrets Manager — Secure Config](#12-secrets-manager--secure-config)
13. [CloudWatch — Monitoring & Alerts](#13-cloudwatch--monitoring--alerts)
14. [Cost Management](#14-cost-management)
15. [Security Best Practices](#15-security-best-practices)
16. [TODO Tasks](#16-todo-tasks)

---

## 1. Account Setup

### Steps
- [ ] Create AWS account at [aws.amazon.com](https://aws.amazon.com)
- [ ] Add a credit card (you will NOT be charged in Free Tier if limits respected)
- [ ] Enable MFA (Multi-Factor Authentication) on root account — **critical security step**
- [ ] Never use the root account for daily work — create IAM users instead
- [ ] Choose a primary region (recommended: `eu-central-1` Frankfurt or `us-east-1` Virginia)
- [ ] Set your region in the top-right dropdown of AWS Console and **stick to one region**

### Why MFA Matters
If someone gets your root password without MFA, they can delete everything and run up thousands in charges. MFA adds a phone code step that prevents this.

---

## 2. IAM — Security & Permissions

IAM (Identity and Access Management) controls who can do what on AWS. **Never put root credentials in your code.**

### Create an Admin IAM User (for you)
- [ ] Go to IAM → Users → Create User
- [ ] Name: `cars-admin`
- [ ] Attach policy: `AdministratorAccess`
- [ ] Enable Console Access with a strong password
- [ ] Enable MFA on this user too
- [ ] Use this user for all AWS Console work (not root)

### Create a Programmatic IAM User (for the application)
This user's credentials go into your Spring Boot application.

- [ ] Go to IAM → Users → Create User
- [ ] Name: `cars-app-user`
- [ ] **Do NOT enable Console Access** — programmatic only
- [ ] Attach a custom policy (see below) — **never give full admin to the app**
- [ ] Generate Access Key → download the CSV and store safely

### Application IAM Policy (Least Privilege)
Only give the app what it needs — S3 access to your specific bucket:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "S3CarsBucketAccess",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::your-cars-bucket-name",
        "arn:aws:s3:::your-cars-bucket-name/*"
      ]
    }
  ]
}
```

### IAM Roles (Preferred over Access Keys on EC2)
When your backend runs on EC2 or Elastic Beanstalk, use **IAM Roles** instead of hardcoded keys:
- [ ] Go to IAM → Roles → Create Role
- [ ] Select: AWS Service → EC2
- [ ] Attach the same S3 policy above
- [ ] Name: `cars-ec2-role`
- [ ] Attach this role to your EC2 instance — no keys needed in the app

> **Best Practice:** IAM Roles > Access Keys. Roles are more secure, auto-rotate credentials.

---

## 3. VPC — Network Setup

A VPC (Virtual Private Cloud) is your private network on AWS. Best practice is to keep your database private (not accessible from the internet).

### Architecture
```
Internet
    │
    ▼
[Internet Gateway]
    │
    ▼
[Public Subnet]          ← EC2 / Elastic Beanstalk (your backend)
    │
    ▼
[Private Subnet]         ← RDS PostgreSQL (database, NO internet access)
    │
[Security Groups]        ← Firewall rules
```

### Setup Steps
- [ ] Use the **default VPC** for simplicity when starting out
- [ ] Later: create a custom VPC with public + private subnets for production
- [ ] Create 2 subnets in different Availability Zones (required for RDS)
- [ ] RDS goes in private subnets — it should never be directly exposed to internet

---

## 4. RDS — PostgreSQL Database

RDS is a fully managed PostgreSQL database. AWS handles backups, patches, and failover.

### Create RDS Instance
- [ ] Go to RDS → Create Database
- [ ] Engine: **PostgreSQL 16**
- [ ] Template: **Free Tier** (for development)
- [ ] DB Instance Identifier: `cars-db`
- [ ] Master Username: `carsadmin`
- [ ] Master Password: generate a strong password (save it!)
- [ ] Instance: `db.t3.micro` (Free Tier) → upgrade to `db.t3.small` for production
- [ ] Storage: 20GB gp3 (can auto-scale)
- [ ] **Connectivity:** Do NOT enable public access — keep it private
- [ ] VPC: choose your VPC
- [ ] Create a new security group: `cars-db-sg`

### Security Group for RDS (`cars-db-sg`)
- [ ] Inbound rule: PostgreSQL (port 5432) from **EC2 security group only**
- [ ] No inbound from `0.0.0.0/0` (the whole internet) — ever

### Enable Automated Backups
- [ ] Backup retention: 7 days (minimum for production)
- [ ] Backup window: set to off-peak hours (e.g. 3:00 AM)
- [ ] Enable Multi-AZ for production (costs more but gives failover)

### Create the Database
After RDS is running, connect via your EC2 instance or a bastion host:
```sql
CREATE DATABASE carsdb;
```
Flyway will handle all table creation automatically when Spring Boot starts.

### Connection String Format
```
jdbc:postgresql://<rds-endpoint>:5432/carsdb
```

---

## 5. S3 — Image & Video Storage

S3 stores all car images and videos. Files are stored with unique keys and served via URLs.

### Create S3 Bucket
- [ ] Go to S3 → Create Bucket
- [ ] Bucket name: `cars-media-prod` (must be globally unique)
- [ ] Region: same as your other services
- [ ] **Block all public access: ON** — files will be served through CloudFront, not directly
- [ ] Versioning: OFF (not needed for media)
- [ ] Encryption: Server-side encryption with S3 keys (SSE-S3) — enable this

### S3 Folder Structure
```
cars-media-prod/
├── cars/
│   ├── {carId}/
│   │   ├── {uuid}.jpg     ← car images
│   │   ├── {uuid}.jpg
│   │   └── {uuid}.mp4     ← car videos
├── dealers/
│   └── {dealerId}/
│       └── logo.jpg       ← dealer logos
└── users/
    └── {userId}/
        └── avatar.jpg
```

### CORS Configuration for S3
Needed if your frontend uploads directly to S3:
```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["PUT", "POST", "DELETE", "GET"],
    "AllowedOrigins": ["https://yourdomain.com", "http://localhost:3000"],
    "ExposeHeaders": ["ETag"]
  }
]
```

### S3 Lifecycle Rules (Cost Optimization)
- [ ] Go to bucket → Management → Lifecycle rules
- [ ] Rule: Move files not accessed in 90 days to S3 Glacier Instant Retrieval (cheaper storage)
- [ ] Rule: Delete incomplete multipart uploads after 7 days

### Pre-signed URLs (For Secure Direct Upload)
Instead of sending files through your server, the frontend gets a temporary URL to upload directly to S3:
```
Frontend → asks backend for pre-signed URL
Backend  → generates URL valid for 15 minutes
Frontend → uploads directly to S3 using that URL
S3       → file stored, backend saves URL to database
```
This is faster, cheaper, and does not overload your server.

---

## 6. CloudFront — CDN for Fast Delivery

CloudFront caches and delivers your S3 images/videos from servers close to the user worldwide.

### Create CloudFront Distribution
- [ ] Go to CloudFront → Create Distribution
- [ ] Origin: your S3 bucket (`cars-media-prod.s3.amazonaws.com`)
- [ ] Origin Access Control (OAC): create new — this keeps S3 private and only CloudFront can access it
- [ ] Allowed HTTP methods: `GET, HEAD`
- [ ] Compress objects automatically: YES
- [ ] Price Class: Use All Edge Locations (best performance) or just US/EU (cheaper)
- [ ] Add your domain as alternate domain name (CNAME) when ready
- [ ] SSL Certificate: use ACM certificate (see section 10)

### CloudFront Cache Behaviors
| Path | Cache TTL | Use Case |
|---|---|---|
| `/elanlar/*` | 7 days | Car images (rarely change) |
| `/dealers/*` | 1 day | Dealer logos |
| `/users/*` | 1 hour | User avatars |

### After Creating Distribution
- [ ] Update S3 bucket policy to allow CloudFront OAC access only
- [ ] Image URLs in your app will be: `https://d1234567.cloudfront.net/cars/123/image.jpg`
- [ ] Note down the CloudFront domain — set this as `CDN_URL` env variable in backend

---

## 7. EC2 — Application Server

EC2 is the virtual server that runs your Spring Boot backend.

### For Development / Testing
Use Elastic Beanstalk instead (section 8) — it manages EC2 for you.

### For Direct EC2 Setup (Production Control)
- [ ] Go to EC2 → Launch Instance
- [ ] Name: `cars-backend`
- [ ] AMI: **Amazon Linux 2023** (recommended) or Ubuntu 22.04
- [ ] Instance type: `t3.micro` (Free Tier) → `t3.small` for production
- [ ] Key pair: create a new key pair, download `.pem` file, **store it safely — you cannot recover it**
- [ ] Security group: create `cars-ec2-sg`
  - Inbound: SSH (port 22) from your IP only
  - Inbound: HTTP (port 80) from anywhere
  - Inbound: HTTPS (port 443) from anywhere
  - Inbound: Port 8080 from Load Balancer security group
- [ ] IAM Instance Profile: attach `cars-ec2-role` (your S3 access role)
- [ ] Storage: 20GB gp3

### Install Java on EC2
```bash
sudo dnf install java-21-amazon-corretto -y
java -version
```

### Run Spring Boot as a Service (systemd)
```ini
# /etc/systemd/system/cars-backend.service
[Unit]
Description=Cars Backend
After=network.target

[Service]
User=ec2-user
ExecStart=/usr/bin/java -jar /opt/cars/cars-backend.jar
EnvironmentFile=/opt/cars/.env
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

---

## 8. Elastic Beanstalk — Backend Deployment

Elastic Beanstalk is the easiest way to deploy Spring Boot. It automatically manages EC2, load balancing, auto-scaling, and deployments.

### Create Elastic Beanstalk Application
- [ ] Go to Elastic Beanstalk → Create Application
- [ ] Application name: `cars-backend`
- [ ] Platform: **Java** → Java 21
- [ ] Application code: Upload your `.jar` file
- [ ] Preset: Single instance (Free Tier) → High availability (production)

### Environment Configuration
- [ ] Set environment variables in EB console:
  - `DB_USERNAME`, `DB_PASSWORD`
  - `JWT_SECRET`
  - `AWS_REGION`, `AWS_S3_BUCKET`
  - `CORS_ORIGINS`
  - `SPRING_PROFILES_ACTIVE=prod`
- [ ] Attach IAM Role `cars-ec2-role` to the environment

### Deployment Process
```bash
# Build the jar locally
mvn clean package -DskipTests

# Upload to Elastic Beanstalk via console OR use EB CLI
eb deploy
```

### Health Checks
- [ ] Set health check path to: `/actuator/health`
- [ ] Add Spring Boot Actuator dependency for health endpoints

### Auto-scaling (Production)
- [ ] Min instances: 1, Max instances: 4
- [ ] Scale up when CPU > 70% for 5 minutes
- [ ] Scale down when CPU < 30% for 10 minutes

---

## 9. Route 53 — Custom Domain

Route 53 manages your domain DNS.

- [ ] Register domain OR transfer existing domain to Route 53
- [ ] Create a Hosted Zone for your domain
- [ ] Create records:
  - `A` record: `api.yourdomain.com` → Elastic Beanstalk URL (or EC2 IP)
  - `A` record: `yourdomain.com` → Vercel/Amplify (frontend)
  - `CNAME` record: `media.yourdomain.com` → CloudFront domain
- [ ] TTL: 300 seconds (5 min) while setting up, increase to 3600 after stable

---

## 10. ACM — SSL Certificate (HTTPS)

Free SSL certificates from AWS — never use HTTP in production.

- [ ] Go to ACM (Certificate Manager) → Request Certificate
- [ ] Domain names: `yourdomain.com`, `*.yourdomain.com` (covers all subdomains)
- [ ] Validation method: DNS validation (easier — add CNAME to Route 53)
- [ ] Once issued, attach to:
  - Elastic Beanstalk load balancer
  - CloudFront distribution

---

## 11. Email — Zoho ZeptoMail (not AWS)

Email is **not** sent via AWS — decided against SES in favor of Zoho ZeptoMail (see
`docs/NOTIFICATIONS.md` for the full reasoning: cost, deliverability, and that Zoho Mail
the mailbox product and ZeptoMail the transactional-send product are separate things).

- [ ] Create a ZeptoMail Mail Agent, verify the sending domain (DNS TXT/DKIM records)
- [ ] Generate a send-mail token → set `ZEPTOMAIL_TOKEN` (backend `EmailService` uses it directly,
  no AWS SDK involved)
- [ ] Confirm `EMAIL_FROM` / `EMAIL_FROM_NAME` match the verified domain/sender identity
- [ ] See `docs/NOTIFICATIONS.md` for which events actually send email (listing approved/rejected)
  vs. in-app only

---

## 12. Secrets Manager — Secure Config

Never hardcode passwords or API keys in your code or environment files.

- [ ] Go to Secrets Manager → Store a new secret
- [ ] Secret type: Other type of secret (key/value)
- [ ] Add all sensitive values:
  - `db_password`
  - `jwt_secret`
  - `aws_access_key` (if not using IAM Roles)
- [ ] Secret name: `cars/prod/secrets`
- [ ] Enable automatic rotation (optional but professional)
- [ ] In Spring Boot, use AWS SDK to fetch secrets at startup instead of env variables

---

## 13. CloudWatch — Monitoring & Alerts

CloudWatch collects logs and metrics so you know when something goes wrong.

### Log Groups
- [ ] Create log group: `/elanlar/backend/application`
- [ ] Configure Spring Boot to ship logs to CloudWatch (via CloudWatch agent)
- [ ] Retention: 30 days (reduce cost)

### Alarms (Set These Up Before Launch)
| Alarm | Condition | Action |
|---|---|---|
| High CPU | EC2 CPU > 80% for 5 min | Email alert |
| High Memory | Memory > 85% | Email alert |
| RDS CPU | DB CPU > 75% | Email alert |
| 5XX Errors | > 10 errors in 5 min | Email alert |
| S3 4XX Errors | > 50 errors in 5 min | Email alert |

### Billing Alarm (Most Important for Beginners)
- [ ] Go to CloudWatch → Alarms → Billing
- [ ] Set alarm: estimated charges > $10 → email you
- [ ] Set alarm: estimated charges > $50 → email you
- [ ] This protects you from surprise bills

---

## 14. Cost Management

### Monthly Budget Alert
- [ ] Go to AWS Budgets → Create Budget
- [ ] Budget type: Cost budget
- [ ] Amount: $20/month (alert you at 80% = $16)
- [ ] Email notifications when threshold reached

### Cost Optimization Tips
| Tip | Monthly Savings |
|---|---|
| Use CloudFront for images (reduce S3 GET requests) | $5–20 |
| Use S3 Lifecycle rules (move old files to Glacier) | $3–10 |
| Stop EC2/RDS when not needed (dev environment) | $20–30 |
| Use t3 instance family (burstable, good for variable traffic) | vs t3a savings |
| Reserve EC2 instances after 6 months (1-year reserved = 40% off) | $15–20 |
| Delete unused snapshots, old S3 objects | varies |

### Free Tier Limits (Do Not Exceed)
| Service | Free Tier Limit |
|---|---|
| EC2 | 750 hrs t3.micro / month |
| RDS | 750 hrs db.t3.micro / month |
| S3 | 5GB storage, 20K GET requests, 2K PUT requests |
| CloudFront | 1TB data transfer, 10M requests |

---

## 15. Security Best Practices

- [ ] **Never** commit AWS credentials to Git — use `.gitignore` and env variables
- [ ] **Never** use root account for application or daily work
- [ ] **Always** use IAM Roles on EC2 instead of hardcoded access keys
- [ ] Enable **CloudTrail** — logs every API call on your account (free for management events)
- [ ] Enable **AWS Config** — tracks configuration changes
- [ ] Enable **GuardDuty** — threat detection (30-day free trial)
- [ ] S3 bucket: **Block all public access** — serve via CloudFront only
- [ ] RDS: **No public access** — accessible only from within VPC
- [ ] Security groups: follow **least privilege** — only open ports that are needed
- [ ] Rotate access keys every 90 days
- [ ] Use **HTTPS everywhere** — never HTTP in production
- [ ] Enable **S3 versioning** for critical data (optional for media)
- [ ] Enable **RDS deletion protection** in production

---

## 16. TODO Tasks

### Phase 1 — Initial Setup
- [ ] Create AWS account
- [ ] Enable MFA on root account
- [ ] Create IAM admin user (`cars-admin`) with MFA
- [ ] Create IAM app user (`cars-app-user`) with S3-only policy
- [ ] Set billing alarm at $10
- [ ] Set AWS Budget at $20/month
- [ ] Choose and stick to one AWS region

### Phase 2 — Core Services
- [ ] Create RDS PostgreSQL instance (`db.t3.micro`, Free Tier)
- [ ] Configure RDS security group (only EC2 access on port 5432)
- [ ] Enable RDS automated backups (7-day retention)
- [ ] Create S3 bucket (`cars-media-prod`) with private access
- [ ] Configure S3 CORS policy
- [ ] Set up S3 Lifecycle rules
- [ ] Create CloudFront distribution pointing to S3
- [ ] Configure CloudFront Origin Access Control

### Phase 3 — Compute & Deployment
- [ ] Create Elastic Beanstalk application (`cars-backend`)
- [ ] Create IAM Role for EC2 (`cars-ec2-role`) with S3 access
- [ ] Configure EB environment variables
- [ ] Set up EB health check path (`/actuator/health`)
- [ ] Configure auto-scaling rules

### Phase 4 — Domain & Security
- [ ] Register domain or configure existing domain in Route 53
- [ ] Request SSL certificate via ACM
- [ ] Attach SSL to EB load balancer
- [ ] Attach SSL to CloudFront
- [ ] Set up DNS records (api, media subdomains)

### Phase 5 — Monitoring & Production
- [ ] Create CloudWatch log group for backend
- [ ] Set up CloudWatch alarms (CPU, memory, errors)
- [ ] Enable CloudTrail
- [ ] Store secrets in Secrets Manager
- [ ] Configure ZeptoMail (`ZEPTOMAIL_TOKEN`) — see §11, not AWS
- [ ] Run security checklist before go-live

---

## Reference Links

- [AWS Free Tier Details](https://aws.amazon.com/free/)
- [S3 Pricing](https://aws.amazon.com/s3/pricing/)
- [RDS Pricing](https://aws.amazon.com/rds/postgresql/pricing/)
- [CloudFront Pricing](https://aws.amazon.com/cloudfront/pricing/)
- [EC2 Pricing](https://aws.amazon.com/ec2/pricing/)
- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)
