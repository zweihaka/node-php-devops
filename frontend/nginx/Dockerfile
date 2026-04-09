FROM nginx:alpine

RUN mkdir -p /var/www/html

RUN rm /etc/nginx/conf.d/default.conf

COPY frontend/nginx/site.conf /etc/nginx/conf.d/default.conf

COPY frontend/. /var/www/html/

RUN chown -R nginx:nginx /var/www/html && \
    chmod -R 755 /var/www/html

RUN ls -la /var/www/html
