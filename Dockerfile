# Use Node 24 on Alpine for a small, fast image
FROM node:24-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install

# Copy source and build
COPY . .
RUN npm run build

# --- Production Image ---
FROM node:24-alpine

WORKDIR /app

# Copy only production artifacts
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/build ./build
RUN npm install --omit=dev

# Environment Variables
ENV PORT=8000
ENV NODE_ENV=production

EXPOSE 8000

# Run the server
CMD ["node", "build/index.js"]
