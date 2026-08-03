# ==========================================
# STAGE 1: Dependency Resolver & Builder
# ==========================================
FROM node:18-alpine AS builder

WORKDIR /app

# Install system utilities needed for building node-gyp packages if any
RUN apk add --no-cache libc6-compat python3 make g++

# Copy dependency manifests
COPY package*.json ./

# Install dependencies (including devDependencies for bundling)
RUN npm ci

# Copy full application source code
COPY . .

# Compile application assets (Vite frontend + esbuild server bundle to dist/)
RUN npm run build

# ==========================================
# STAGE 2: Secure Production Runner
# ==========================================
FROM node:18-alpine AS runner

WORKDIR /app

# Ensure correct permissions & set production environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Create non-privileged system group & user for container isolation
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 expressjs

# Copy compiled production bundles and runner files from builder
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/dist ./dist

# Install production-only dependencies
RUN npm ci --omit=dev

# Pre-create and permission local data storage directories for database persistence
RUN mkdir -p /app/uploads && \
    chown -R expressjs:nodejs /app

# Switch runtime context to non-root user for security hardening
USER expressjs

# Expose enterprise application service port
EXPOSE 3000

# Docker Healthcheck executing liveness probe against our native HTTP server
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/live', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

# Start optimized bundled commonjs Express server
CMD ["npm", "run", "start"]
