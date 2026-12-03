FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --chmod=644 package.json package-lock.json ./
RUN npm ci --include=dev
COPY app ./app
COPY components ./components
COPY lib ./lib
COPY next.config.ts postcss.config.mjs tsconfig.json ./
ARG NEXT_PUBLIC_APP_EDITION=phase1
RUN NEXT_PUBLIC_APP_EDITION="$NEXT_PUBLIC_APP_EDITION" npm run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=8086
COPY --chmod=644 package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/next.config.ts ./next.config.ts
USER node
EXPOSE 8086
CMD ["node", "node_modules/next/dist/bin/next", "start", "--hostname", "0.0.0.0"]
