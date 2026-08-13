FROM node:20-slim

WORKDIR /app

COPY package.json .
# --include=dev: the build needs typescript, which is a devDependency
RUN npm install --include=dev

COPY tsconfig.json .
COPY src/ src/

RUN npm run build

EXPOSE 3004

CMD ["npm", "start"]
