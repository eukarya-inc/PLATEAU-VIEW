FROM node:22.23.4-slim AS builder

WORKDIR /app

COPY package.json ./
COPY yarn.lock ./

RUN yarn install

COPY . ./

ENV NODE_ENV=production

RUN yarn run build

# Drop devDependencies so build tooling does not ship to the runtime image.
RUN yarn install --production --ignore-scripts \
  && yarn cache clean


FROM node:22.23.4-slim

WORKDIR /app

ENV NODE_ENV=production

# Built app plus production-only node_modules. The whole tree is copied because
# the GraphQL module writes its generated schema under src/ at runtime.
COPY --from=builder /app ./

CMD [ "node", "./dist/main.js" ]
