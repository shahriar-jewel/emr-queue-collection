FROM node:20.17.0-alpine

# Set working directory
WORKDIR /usr/src/app

# Copy the package files
COPY api-service/package*.json ./

# Install dependencies
RUN npm install

# Copy the source files
COPY api-service/src ./src
COPY api-service/config.json ./
COPY api-service/tsconfig.json ./

RUN npm run build

# Expose the port
EXPOSE 5000

# Run the app
# CMD ["node", "build/app.js"]
CMD ["npm", "run", "watch"]
