# Stage 1: Build static SPA React + Vite
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Terima URL API saat build time (Coolify Build Variable)
ARG VITE_API_URL=https://api-sdu.roihantauhid.web.id/
ENV VITE_API_URL=$VITE_API_URL

# Batasi memori Node.js agar build aman di VPS
ENV NODE_OPTIONS="--max-old-space-size=1024"

RUN npm run build

# Stage 2: Sajikan hasil build dengan Nginx Alpine (~10 MB RAM)
FROM nginx:alpine

# Salin hasil build statis (dist/) ke direktori web Nginx
COPY --from=builder /app/dist /usr/share/nginx/html

# Salin konfigurasi Nginx khusus React Router (SPA)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Port Nginx standar
EXPOSE 80

# Jalankan Nginx di foreground
CMD ["nginx", "-g", "daemon off;"]
