# Frontend Dockerfile
FROM node:18-alpine AS frontend-build

WORKDIR /app/frontend
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

# Backend Dockerfile
FROM node:18-alpine AS backend

WORKDIR /app
COPY server/package*.json ./
RUN npm ci --only=production

COPY server/ .

# Copiar frontend build
COPY --from=frontend-build /app/dist /app/public

EXPOSE 3001
CMD ["npm", "start"]
