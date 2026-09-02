FROM node:20-slim

WORKDIR /app

COPY package.json .
RUN npm install --include=dev

COPY tsconfig.json .
COPY next.config.ts .
COPY postcss.config.mjs .
COPY app/ app/
COPY lib/ lib/

# NEXT_PUBLIC_API_URL is deliberately NOT set at build time: Next would inline
# it into the bundle and the value docker-compose sets on the container would be
# ignored. layout.tsx reads it per-request instead.
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
