# API image for the Advanced Contact Manager.
# Build context is the repository root so we can also copy index.html.
FROM node:20-alpine

WORKDIR /app

# Install dependencies first for better layer caching.
COPY server/package.json ./
RUN npm install --omit=dev

# Application code + the static frontend (served same-origin).
COPY server/ ./
COPY index.html ./public/index.html

ENV NODE_ENV=production
ENV INDEX_HTML=/app/public/index.html
EXPOSE 3000

CMD ["node", "server.js"]
