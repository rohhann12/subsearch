FROM node:20-slim

WORKDIR /app

COPY package.json .
# --include=dev: the build needs typescript/tailwind, which are devDependencies
RUN npm install --include=dev

# copy the whole context (see .dockerignore) rather than listing paths — new
# dirs like components/ or lib/ would otherwise be silently missing from the image
COPY . .

ARG NEXT_PUBLIC_API_URL=http://localhost:3004
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
