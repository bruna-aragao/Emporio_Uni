FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate && npm run build

EXPOSE 3000
# Ao subir, aplica as migrations pendentes (prisma/migrations) e inicia a API.
# Banco novo: cria todas as tabelas. Banco existente: só aplica o que ainda não foi aplicado.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
