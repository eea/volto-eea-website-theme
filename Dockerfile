# syntax=docker/dockerfile:1
# Add-on overlay onto eeacms/frontend-builder (Volto + Chromium base).
ARG VOLTO_VERSION
FROM eeacms/frontend-builder:${VOLTO_VERSION}

ARG ADDON_PATH

# Overlay the add-on onto the base; rm -rf /app/cypress so the add-on's EEA
# cypress replaces the base's upstream Volto one.
# CI=true lets pnpm recreate the base's node_modules without a TTY prompt when
# the base was installed with another pnpm version or settings;
# --no-frozen-lockfile keeps the lockfile updatable as CI=true would freeze it.
COPY --chown=node:node ./ /app/src/addons/${ADDON_PATH}/
RUN rm -rf /app/cypress \
    && cp -r /app/src/addons/${ADDON_PATH}/. /app/ \
    && CI=true pnpm install --no-frozen-lockfile \
    && make build-deps