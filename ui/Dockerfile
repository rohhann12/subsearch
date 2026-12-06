FROM node:20-slim

WORKDIR /app

COPY package.json .
RUN npm install

COPY tsconfig.json next.config.ts postcss.config.mjs ./
COPY src/ src/

# NEXT_PUBLIC_* vars are inlined into the client bundle at build time.
ARG NEXT_PUBLIC_API_URL=http://localhost:3004
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
