FROM node:20-slim

WORKDIR /app

COPY package.json .
RUN npm install

# copy the rest of the app (see .dockerignore); a full copy keeps new
# directories working without editing this file
COPY . .

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
