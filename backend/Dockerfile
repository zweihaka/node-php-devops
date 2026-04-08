FROM node:18-alpine AS base
FROM base AS builder

WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package*.json ./

RUN npm ci --omit=dev


FROM base

WORKDIR /app

COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node package*.json ./

COPY --chown=node:node src/ ./src/

USER node

EXPOSE 4000

CMD ["node", "src/index.js"]
