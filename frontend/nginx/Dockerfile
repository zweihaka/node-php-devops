FROM nginx:alpine

RUN rm -f /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh

COPY frontend/nginx/site.conf /etc/nginx/conf.d/default.conf

COPY frontend/. /var/www/html/

RUN chown -R nginx:nginx /var/www/html /etc/nginx/conf.d && \
    chmod -R 755 /var/www/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
