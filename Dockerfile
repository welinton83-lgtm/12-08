# Dashboard AVENIDA 105 V2.0 — imagem estática (Nginx)
# Não há build step: é HTML/CSS/JS puro, servido diretamente.

FROM nginx:1.27-alpine

COPY . /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
