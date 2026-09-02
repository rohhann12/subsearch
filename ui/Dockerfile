FROM node:20-slim

WORKDIR /app

COPY package.json .
RUN npm install

COPY tsconfig.json next.config.ts postcss.config.mjs ./
COPY app/ app/

# NEXT_PUBLIC_* values are inlined at build time, so the API URL has to be
# present during `npm run build`, not just at container start.
ARG NEXT_PUBLIC_API_URL=http://localhost:3004
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
