FROM node:20.17.0-alpine

# Set working directory
WORKDIR /usr/src/app

# Copy the package files
COPY backend-service/package*.json ./

# Install dependencies
RUN npm install

# Copy the source files
# COPY backend-service/src ./src
# COPY backend-service/views ./views
# COPY backend-service/build ./build
# COPY backend-service/config.json ./
# COPY backend-service/tsconfig.json ./
# COPY backend-service/tslint.json ./
# COPY backend-service/copyStaticAssets.ts ./
COPY backend-service/. ./

RUN npm run build

# Expose the port
EXPOSE 3000

# Run the app
# CMD ["node", "build/app.js"]
CMD ["npm", "run", "watch"]
