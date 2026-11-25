FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate && npm run build

EXPOSE 3000
# Desenvolvimento: "db push" cria/atualiza as tabelas a partir do schema.prisma.
# Quando o modelo estabilizar: gerar a migration (npx prisma migrate dev --name init)
# e trocar por "npx prisma migrate deploy".
CMD ["sh", "-c", "npx prisma db push --skip-generate && node dist/main.js"]
