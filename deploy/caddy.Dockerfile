# Caddy reverse proxy + the admin Vite SPA as static files — build context: repo root
FROM node:20-bookworm-slim AS admin
WORKDIR /app
ENV HUSKY=0
COPY . .
RUN npm ci --no-audit --no-fund
# VITE_* are compile-time
ARG VITE_API_URL
ARG VITE_PUBLIC_SITE_URL
ENV VITE_API_URL=$VITE_API_URL VITE_PUBLIC_SITE_URL=$VITE_PUBLIC_SITE_URL
RUN npm run build --workspace=@cars/admin

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=admin /app/apps/admin/dist /srv/admin
