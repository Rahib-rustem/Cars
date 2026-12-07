# Public Next.js site — build context: repo root (see deploy/docker-compose.yml)
FROM node:20-bookworm-slim AS build
WORKDIR /app
ENV HUSKY=0 NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN npm ci --no-audit --no-fund

# NEXT_PUBLIC_* are inlined at build time; the CSP in next.config.ts is also computed at build
# time from the media/storage vars — so all of them are build args, passed from deploy/.env.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID
ARG NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
ARG NEXT_PUBLIC_TELEGRAM_BOT_USERNAME
ARG NEXT_PUBLIC_CATALOG_ICON_BASE_URL
ARG MEDIA_CDN_BASE_URL
ARG CATALOG_MEDIA_PUBLIC_BASE_URL
ARG S3_ENDPOINT
ARG AWS_S3_BUCKET
ARG AWS_REGION
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_GA_MEASUREMENT_ID=$NEXT_PUBLIC_GA_MEASUREMENT_ID \
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=$NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION \
    NEXT_PUBLIC_TELEGRAM_BOT_USERNAME=$NEXT_PUBLIC_TELEGRAM_BOT_USERNAME \
    NEXT_PUBLIC_CATALOG_ICON_BASE_URL=$NEXT_PUBLIC_CATALOG_ICON_BASE_URL \
    MEDIA_CDN_BASE_URL=$MEDIA_CDN_BASE_URL \
    CATALOG_MEDIA_PUBLIC_BASE_URL=$CATALOG_MEDIA_PUBLIC_BASE_URL \
    S3_ENDPOINT=$S3_ENDPOINT \
    AWS_S3_BUCKET=$AWS_S3_BUCKET \
    AWS_REGION=$AWS_REGION \
    NODE_OPTIONS=--max-old-space-size=3072
# No `npm prune --omit=dev`: `next start` loads next.config.ts at runtime and needs typescript.
RUN npm run build --workspace=@cars/public

FROM node:20-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
COPY --from=build --chown=node:node /app /app
USER node
WORKDIR /app/apps/public
EXPOSE 3000
CMD ["node", "../../node_modules/next/dist/bin/next", "start", "-p", "3000", "-H", "0.0.0.0"]
