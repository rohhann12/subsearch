FROM node:20-slim

WORKDIR /app

COPY package.json .
RUN npm install

COPY next.config.ts tsconfig.json postcss.config.mjs ./
COPY app/ app/
COPY public/ public/

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
