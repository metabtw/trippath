FROM node:24-bookworm-slim AS build
WORKDIR /repo
RUN npm install --global pnpm@11.25.0
COPY . .
RUN pnpm --filter trippath --filter @trippath/api... install --frozen-lockfile
RUN pnpm --filter @trippath/api... build
RUN pnpm --filter @trippath/api --prod deploy --legacy /output

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV API_HOST=0.0.0.0
ENV API_PORT=4000
COPY --from=build --chown=node:node /output ./
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]
