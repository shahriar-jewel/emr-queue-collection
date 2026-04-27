FROM node:20.17.0-alpine

WORKDIR /usr/src/app

# Copy package.json and install dependencies
COPY frontend-service/package*.json ./
RUN npm install --legacy-peer-deps

# Copy all source files
COPY frontend-service/. ./
# RUN npm run build

EXPOSE 3001

CMD ["npm", "run", "dev"]