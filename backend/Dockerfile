# MediCare API (Express + Mongoose)
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install only production dependencies, exactly as locked
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY --chown=node:node . .

# Security: do not run the app as root inside the container
USER node

EXPOSE 5001

HEALTHCHECK --interval=15s --timeout=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1:5001/api/health || exit 1

CMD ["node", "server.js"]
