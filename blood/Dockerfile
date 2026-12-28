FROM node:24-trixie AS build
RUN apt-get update && apt-get install -y --no-install-recommends clang lld ca-certificates curl && rm -rf /var/lib/apt/lists/*
# The pinned, verified upstream experimental release. Currently linux/amd64 only.
RUN mkdir /opt/blood && curl -fsSL https://github.com/anomalyco/blood/releases/download/v0.0.25/blood-0.0.25-linux-x86_64.tar.gz -o /tmp/blood.tar.gz \
 && echo '0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84  /tmp/blood.tar.gz' | sha256sum -c - \
 && tar -xzf /tmp/blood.tar.gz -C /opt/blood && rm /tmp/blood.tar.gz
ENV PATH="/opt/blood:$PATH"
WORKDIR /app
COPY frontend/package*.json frontend/
COPY frontend/vendor frontend/vendor
RUN npm ci --prefix frontend
COPY frontend/src frontend/src
COPY blood blood
WORKDIR /app/blood
RUN mkdir -p build && node scripts/templates.mjs && blood check && blood test --engine vm && blood build -o build/renderer && bash scripts/assets.sh
FROM node:24-trixie-slim
WORKDIR /app/blood
COPY --from=build /app/blood/build ./build
COPY --from=build /app/blood/web/server.mjs ./web/server.mjs
ENV HOST=0.0.0.0 PORT=8081
USER node
EXPOSE 8081
CMD ["node", "web/server.mjs"]
