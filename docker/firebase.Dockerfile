FROM node:22-bookworm-slim AS node

FROM eclipse-temurin:25-jre
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && npm install -g firebase-tools@16.0.1 \
 && firebase setup:emulators:firestore \
 && firebase setup:emulators:ui
WORKDIR /srv
CMD ["firebase", "emulators:start", "--project", "demo-calzone", "--import", "/datos/estado", "--export-on-exit", "/datos/estado"]
