FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --chown=node:node . .

ENV HOST=0.0.0.0 \
    PORT=3000 \
    MOCK_MODE=true

USER node
EXPOSE 3000

CMD ["npm", "start"]

