# ── Stage 1: Builder ─────────────────────────────────────────────────────────
# Compiles frontend (Vite) and backend (tsc).
FROM node:22-alpine AS builder

# bcrypt requires native compilation
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Install root dependencies first (cached layer when only source changes)
COPY package.json package-lock.json* ./
RUN npm ci

# Install frontend dependencies.
# The frontend references the root package via "file:.." – copying package.json
# first and installing before copying all sources maximises cache hits.
# The lockfile is required: without it npm re-resolves the whole tree on every
# build (non-reproducible) and currently crashes in its peer resolution.
COPY frontend/package.json frontend/package-lock.json frontend/
RUN npm --prefix frontend ci

# Copy remaining sources
COPY . .

# VITE_BASE controls the public base path of the frontend.
# Default to / for standalone containers; override with
#   docker build --build-arg VITE_BASE=/hivecards-manager/
# when deploying behind a reverse proxy.
ARG VITE_BASE=/
ENV VITE_BASE=${VITE_BASE}

# Generate OpenAPI client → Vite build → tsc
RUN npm run build:frontend && npm run build


# ── Stage 2: Production dependencies ─────────────────────────────────────────
# Install only prod deps with native compilation tools available.
FROM node:22-alpine AS prod-deps

RUN apk add --no-cache python3 make g++

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev


# ── Stage 3: Runtime image ────────────────────────────────────────────────────
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

# Copy production node_modules (with compiled native addons)
COPY --from=prod-deps /app/node_modules ./node_modules
COPY package.json ./

# Copy compiled backend
COPY --from=builder /app/dist ./dist

# Copy Handlebars mail templates (not compiled by tsc, referenced via process.cwd())
COPY --from=builder /app/src/mail/templates ./src/mail/templates

# API contract (served by Swagger UI when ENABLE_SWAGGER=true)
COPY --from=builder /app/doc/openapi.yaml ./doc/openapi.yaml

# Copy built frontend (served as static files by the NestJS app)
COPY --from=builder /app/frontend/dist ./frontend/dist

# run as the unprivileged "node" user that ships with the official image
USER node

EXPOSE 3000
CMD ["node", "dist/main.js"]
