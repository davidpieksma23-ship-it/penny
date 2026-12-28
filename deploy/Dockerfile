FROM node:24-bookworm-slim
WORKDIR /srv/penny
RUN mkdir /data && chown node:node /data /srv/penny
USER node
COPY --chown=node:node deploy/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --chown=node:node cloud.js rateSource.mjs download.mjs templateResearch.mjs server.mjs database.mjs postgres.sql chat.js providers.mjs driveAccess.js chatImages.mjs whatsapp.mjs wallet.js data.js legal.js legalPage.mjs ./
COPY --chown=node:node store/ ./store/
ENV PENNY_DB=/data/penny.sqlite PENNY_BIND=0.0.0.0 PORT=3030
EXPOSE 3030
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:3030/health').then(res=>process.exit(res.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","server.mjs"]
