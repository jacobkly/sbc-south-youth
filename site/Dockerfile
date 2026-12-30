# syntax=docker/dockerfile:1

# The public site and the leader portal as one standalone Next.js server.
# Build it from this folder:
#   docker build -t sbc-youth-site \
#     --build-arg NEXT_PUBLIC_SUPABASE_URL=... \
#     --build-arg NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=... .
# The image holds no secrets. The build args all end up in pages anyone can
# open. Secrets are set where the container runs.

# ---------- dependencies ----------
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- settings ----------
# Pages are written during the build and again while the site runs, so both
# need these.
FROM node:24-alpine AS settings
WORKDIR /app
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ARG NEXT_PUBLIC_AUTH_COOKIE_NAME
ARG NEXT_PUBLIC_AUTH_COOKIE_DOMAIN
ARG SITE_INDEXED
ARG GIVE_CASHTAG
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY \
    NEXT_PUBLIC_AUTH_COOKIE_NAME=$NEXT_PUBLIC_AUTH_COOKIE_NAME \
    NEXT_PUBLIC_AUTH_COOKIE_DOMAIN=$NEXT_PUBLIC_AUTH_COOKIE_DOMAIN \
    SITE_INDEXED=$SITE_INDEXED \
    GIVE_CASHTAG=$GIVE_CASHTAG \
    NEXT_TELEMETRY_DISABLED=1

# ---------- build ----------
FROM settings AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- runtime ----------
FROM settings AS run
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# server.js and the traced node_modules, then the static files it serves.
# Owned by the unprivileged node user so Next can write its .next/cache.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public

USER node
EXPOSE 3000
# Next finishes in-flight requests and after() work on SIGTERM, so compose
# gives it a stop grace period.
CMD ["node", "server.js"]
