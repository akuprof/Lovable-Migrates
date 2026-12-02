FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN npm install --global pnpm@11.25.0
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @workspace/trichy-insight build && pnpm --filter @workspace/api-server build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080 PORTAL_PUBLIC_DIR=/app/public
COPY --from=build /app/artifacts/api-server/dist ./api
COPY --from=build /app/artifacts/trichy-insight/dist/public ./public
USER node
EXPOSE 8080
CMD ["node", "--enable-source-maps", "api/index.mjs"]
