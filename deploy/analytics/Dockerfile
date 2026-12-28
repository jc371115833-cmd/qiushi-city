FROM node:24-bookworm-slim
RUN mkdir /data && chown node:node /data
WORKDIR /app
COPY server.mjs activity.mjs dashboard.html labels.json ./
USER node
CMD ["node","server.mjs"]
