#!/bin/bash
# Run in the private staging directory. First install only. Never print secrets.
set -euo pipefail
umask 077
fail() { echo "$1" >&2; exit 1; }
[[ ! -e .env && ! -L .env ]] || fail 'Existing .env. Use the upgrade procedure.'
[[ -s owner.hash ]] || fail 'Missing owner.hash'
owner=$(cat owner.hash)
[[ $owner =~ ^\$2[ab]\$12\$[a-zA-Z0-9./]{53}$ ]] || fail 'Expected a bcrypt hash with cost 12'
[[ ${GAME_ORIGIN:-} =~ ^https://[a-z0-9][a-z0-9.-]*(:[0-9]{1,5})?$ ||
   ${GAME_ORIGIN:-} =~ ^http://(127\.0\.0\.1|localhost)(:[0-9]{1,5})?$ ]] || fail 'Expected an HTTPS origin or loopback test origin'
[[ ${ADMIN_HOST:-} =~ ^(127\.0\.0\.1|localhost):[0-9]{1,5}$ ]] || fail 'Expected a loopback ADMIN_HOST and port'
[[ ${METRICS_TAG:-} =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$ ]] || fail 'Invalid METRICS_TAG'
# Fail before writing .env if random generation fails. Keep the same secrets on upgrades.
DB_PASS=$(openssl rand -hex 32)
APP_KEY=$(openssl rand -hex 32)
TWOFA_KEY=$(openssl rand -hex 32)
SITE_ID=$(cat /proc/sys/kernel/random/uuid)
(
  set -o noclobber
  printf '%s\n' "DB_PASS=$DB_PASS" "APP_KEY=$APP_KEY" "TWOFA_KEY=$TWOFA_KEY" "SITE_ID=$SITE_ID" \
    "GAME_ORIGIN=$GAME_ORIGIN" "ADMIN_HOST=$ADMIN_HOST" "METRICS_TAG=$METRICS_TAG" >.env
)
# No published ports before the initial owner and website exist.
docker compose up -d --wait --wait-timeout 180 db umami
docker compose exec -T db psql -X -q -v ON_ERROR_STOP=1 -U umami -d umami <<SQL
BEGIN;
DO \$\$ BEGIN
  IF EXISTS (SELECT 1 FROM website) OR (SELECT count(*) FROM "user") <> 1
     OR NOT EXISTS (SELECT 1 FROM "user" WHERE role='admin' AND username='admin') THEN
    RAISE EXCEPTION 'Not a new database';
  END IF;
END \$\$;
UPDATE "user" SET username='owner',password='$owner',updated_at=now() WHERE role='admin';
INSERT INTO website(website_id,name,domain,user_id,created_by,created_at,updated_at)
 SELECT '$SITE_ID','求是之城','${GAME_ORIGIN#*://}',user_id,user_id,now(),now() FROM "user" WHERE username='owner';
COMMIT;
SQL
echo 'Private owner and website initialized.'
