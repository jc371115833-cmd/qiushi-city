# Build from a clean context containing the verified web ZIP extracted to site/.
# Official nginx:stable-alpine, linux/amd64. Override only with a verified image.
ARG NGINX_IMAGE=nginx:stable-alpine@sha256:e34b30a4e3653605a212b827a52133b54fb40b187547e5899ecd5f0cbe5f9e90
FROM ${NGINX_IMAGE}

COPY --chown=nginx:nginx nginx.conf /etc/nginx/nginx.conf
COPY --chown=nginx:nginx site/ /srv/qiushi/
USER nginx
# Recompute the inventory instead of trusting paths from a supplied manifest.
# A missing asset, stray page or stale file must prevent image creation.
RUN set -eu; cd /srv/qiushi; \
    test -s index.html; test -s YUQUAN.txt; test -s SITE-SHA256.txt; \
    test -z "$(find . -type l -print)"; \
    find . -type f ! -path './SITE-SHA256.txt' | sed 's|^\./||' | LC_ALL=C sort \
    | while IFS= read -r name; do sha256sum "$name"; done > /tmp/site-sums; \
    cmp SITE-SHA256.txt /tmp/site-sums; rm /tmp/site-sums; nginx -t

EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=4s --start-period=5s --retries=3 \
    CMD wget -q -T 3 -O /dev/null http://127.0.0.1:8080/healthz

# The stock entrypoint edits configuration files. The running image is read-only.
ENTRYPOINT []
CMD ["nginx", "-g", "daemon off;"]
