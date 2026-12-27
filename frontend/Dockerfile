FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci && npm cache clean --force
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf.template
COPY proxy-headers.conf /etc/nginx/proxy-headers.conf
COPY docker-entrypoint.sh /usr/local/bin/food-delivery-entrypoint
RUN chmod +x /usr/local/bin/food-delivery-entrypoint
EXPOSE 10000
ENTRYPOINT ["/usr/local/bin/food-delivery-entrypoint"]