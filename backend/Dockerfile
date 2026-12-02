FROM node:20-alpine

WORKDIR /app

# Salin manifest dependensi terlebih dahulu agar cache layer Docker optimal
COPY package*.json ./

# Install dependensi produksi saja (ringan untuk container VPS)
RUN npm ci --omit=dev

# Salin source code backend
COPY . .

# Pastikan direktori uploads tersedia
RUN mkdir -p uploads/transaksi uploads/profil uploads/ktp uploads/kurir

# Environment default
ENV PORT=5001

# Port yang dibuka container (sesuai port server.js)
EXPOSE 5001

# Perintah menjalankan server
CMD ["node", "server.js"]
