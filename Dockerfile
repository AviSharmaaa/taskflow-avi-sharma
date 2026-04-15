# syntax=docker/dockerfile:1.6

FROM node:24-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
# Strip broken empty-version entries that npm writes for optional platform
# binaries (e.g. lightningcss-linux-arm64-musl when resolved on macOS).
RUN node -e "const fs=require('fs');const p='package-lock.json';const l=JSON.parse(fs.readFileSync(p,'utf8'));for(const [k,v] of Object.entries(l.packages||{})){if(v&&!v.version&&k!==''&&v.optional){delete l.packages[k];}}fs.writeFileSync(p,JSON.stringify(l,null,2));"
RUN npm install --no-audit --no-fund

COPY tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY vite.config.ts components.json index.html ./
COPY public ./public
COPY src ./src

ARG VITE_API_BASE_URL=http://localhost:4000
ARG VITE_MOCK_JWT_SECRET=taskflow-mock-dev-secret
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_MOCK_JWT_SECRET=$VITE_MOCK_JWT_SECRET

RUN npm run build

FROM nginx:1.27-alpine AS runtime
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
