# syntax=docker/dockerfile:1

# The finances app as a standalone Next.js server. Build it from this folder:
#   docker build -t sbc-finances \
#     --build-arg NEXT_PUBLIC_SUPABASE_URL=... \
#     --build-arg NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=... .
# The image holds no secrets. Its only settings are the NEXT_PUBLIC_ values,
# which Next writes into the browser bundle anyway.

# ---------- dependencies ----------
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- build ----------
FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next inlines NEXT_PUBLIC_ values at build time, so they're build args. The
# cookie ones stay empty until one sign-in is turned on.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_AUTH_COOKIE_NAME
ARG NEXT_PUBLIC_AUTH_COOKIE_DOMAIN
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- runtime ----------
FROM node:24-alpine AS run
WORKDIR /app
# The server also reads the cookie settings while it runs, to know whether to
# send people to the portal to sign in, so the image keeps the build's values.
ARG NEXT_PUBLIC_AUTH_COOKIE_NAME
ARG NEXT_PUBLIC_AUTH_COOKIE_DOMAIN
ENV NODE_ENV=production \
    NEXT_PUBLIC_AUTH_COOKIE_NAME=$NEXT_PUBLIC_AUTH_COOKIE_NAME \
    NEXT_PUBLIC_AUTH_COOKIE_DOMAIN=$NEXT_PUBLIC_AUTH_COOKIE_DOMAIN \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# server.js and the traced node_modules, then the static assets it serves.
# Owned by the unprivileged node user so Next can write its .next/cache.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000
# Next finishes in-flight requests and after() work on SIGTERM, so compose
# gives it a stop grace period.
CMD ["node", "server.js"]
