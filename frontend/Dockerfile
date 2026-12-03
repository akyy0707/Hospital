# syntax=docker/dockerfile:1
# Frontend HealHub (React + Vite) phục vụ bằng nginx. Build context: thư mục frontend/.

FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . ./
# Mặc định gọi API cùng domain qua nginx (/api). Có thể đổi khi build:
#   docker build --build-arg VITE_API_URL=https://api.example.com/api ./frontend
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:1.27-alpine AS final
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
