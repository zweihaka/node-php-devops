FROM nginx:alpine

RUN rm /etc/nginx/conf.d/default.conf

COPY site.conf /etc/nginx/conf.d/default.conf

COPY ../.. /var/www/html

RUN chown -R nginx:nginx /var/www/html && \
    chmod -R 755 /var/www/html
