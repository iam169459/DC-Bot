# syntax = docker/dockerfile:1

# Adjust NODE_VERSION as desired
ARG NODE_VERSION=22.21.1
FROM node:${NODE_VERSION}-slim AS base

LABEL fly_launch_runtime="Node.js"

# Node.js app lives here
WORKDIR /app

# Set production environment
ENV NODE_ENV="production"

# Install packages needed to build node modules (for better-sqlite3) and TTS (espeak-ng)
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential node-gyp pkg-config python-is-python3 espeak-ng espeak-ng-data && \
    rm -rf /var/lib/apt/lists/*

# Throw-away build stage to reduce size of final image
FROM base AS build

# Install node modules
COPY package-lock.json package.json ./
RUN npm ci --include=dev

# Copy application code
COPY . .

# Build application
RUN npm run build

# Remove development dependencies
RUN npm prune --omit=dev

# Final stage for app image
FROM base

# Install espeak-ng runtime (needed for voice channel TTS)
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y espeak-ng espeak-ng-data && \
    rm -rf /var/lib/apt/lists/*

# Create non-root user for security
RUN groupadd -r nexus && useradd -r -g nexus -s /bin/false nexus

# Setup data directory on a separate volume
RUN mkdir -p /data /app/logs && chown -R nexus:nexus /data /app/logs
VOLUME /data

# Copy built application from build stage
COPY --from=build --chown=nexus:nexus /app /app

USER nexus

# Start the server by default, this can be overwritten at runtime
EXPOSE 3000
ENV DATABASE_PATH="/data/nexus.db"
CMD ["node", "dist/index.js"]
