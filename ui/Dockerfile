FROM node:20-slim

WORKDIR /app

COPY package.json .
# --include=dev: tailwind/typescript are devDependencies but are required at
# build time, and npm skips them when NODE_ENV=production.
RUN npm install --include=dev

COPY tsconfig.json next.config.mjs postcss.config.mjs ./
COPY app/ app/

# NEXT_PUBLIC_* vars are inlined into the client bundle at build time, so this
# has to arrive as a build arg — a runtime `environment:` entry is too late.
ARG NEXT_PUBLIC_API_URL=http://localhost:3004
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
