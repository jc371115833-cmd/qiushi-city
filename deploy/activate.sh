#!/usr/bin/env bash
# Only run from a verified release installed by the operator.
set -Eeuo pipefail
umask 022
cd "$(dirname "$(realpath "$0")")"
here=$PWD
id=${here##*/}
base=${here%/releases/*}
site=/etc/nginx/sites-available/qiushi-city.conf
link=/etc/nginx/sites-enabled/qiushi-city.conf
mode=${1:-deploy}

fail() { echo "$*" >&2; exit 1; }
[[ $mode == deploy || $mode == rollback ]] || fail 'Expected deploy or rollback'
[[ $EUID == 0 && $(stat -c %u .) == 0 ]] || fail 'Expected a root-owned release'
[[ $here == "$base/releases/$id" && $base == */qiushi-city ]] || fail 'Unexpected release directory'
[[ $id =~ ^[a-zA-Z0-9][a-zA-Z0-9._-]{0,126}$ ]] || fail 'Invalid release ID'
exec 9>/run/lock/qiushi-city-deploy.lock
flock -n 9 || fail 'Another deployment holds the lock'

sha256sum --quiet -c SHA256SUMS
[[ $(cat RELEASE) == "$id" ]] || fail 'Release directory and metadata differ'
domain=$(cat DOMAIN)
expected=$(cat IMAGE_ID)
image=qiushi-city-web:$id
[[ $domain =~ ^[a-z0-9.-]+$ && $expected =~ ^sha256:[0-9a-f]{64}$ ]] || fail 'Invalid metadata'
# The local upstream in the reviewed site is the sole source for the host port.
port=$(sed -nE 's@^[[:space:]]*proxy_pass http://127\.0\.0\.1:([0-9]+);[[:space:]]*$@\1@p' origin.conf)
[[ $port =~ ^[1-9][0-9]{3,4}$ && $port -ge 1024 && $port -le 65535 ]] || fail 'Invalid loopback upstream'
local_url="http://127.0.0.1:$port"

compose() {
    local release=$1
    shift
    RELEASE_ID="${release##*/}" WEB_PORT="$port" docker compose -p qiushi-city -f "$release/compose.yaml" "$@"
}

ready() {
    local name=$1 url=$2 body
    body=$(curl -fsS --max-time 6 -H "Host: $name" "$url/healthz") || return 1
    [[ $body == ok ]] || return 1
    body=$(curl -fsS --max-time 6 -H "Host: $name" "$url/") || return 1
    [[ $body == *'<title>GTA：求是之城</title>'* ]]
}

start_release() {
    local release=$1 running
    compose "$release" up -d --pull never --wait --wait-timeout 75 || return 1
    running=$(docker inspect --format '{{.Image}}' qiushi-city-web-1) || return 1
    [[ $running == "$(cat "$release/IMAGE_ID")" ]] || return 1
    ready "$domain" "$local_url"
}

current=''
if [[ -L $base/current ]]; then
    current=$(realpath -e "$base/current")
    [[ ${current%/*} == "$base/releases" && -f $current/IMAGE_ID ]] || fail 'Unexpected current release'
    [[ $(realpath -e "$link") == "$site" ]] && cmp -s origin.conf "$site" || fail 'Review origin config changes separately'
    # Recovery must still work when the active image or site is unavailable.
    if [[ $mode == deploy ]]; then
        [[ $(docker image inspect "qiushi-city-web:${current##*/}" --format '{{.Id}}') == "$(cat "$current/IMAGE_ID")" ]] || fail 'Check the previous image'
        ready "$domain" http://127.0.0.1 || fail 'Active site unhealthy, use a verified rollback'
    fi
else
    [[ $mode == deploy ]] || fail 'No current release to roll back'
    for path in "$base/current" "$link" "$site"; do
        [[ ! -e $path && ! -L $path ]] || fail 'An installation path is occupied'
    done
    containers=$(docker ps -aq --filter label=com.docker.compose.project=qiushi-city)
    networks=$(docker network ls -q --filter name='^qiushi-city_default$')
    listeners=$(ss -H -lnt "( sport = :$port )")
    [[ -z $containers$networks$listeners ]] || fail 'Project or port is already in use'
fi

nginx -t
compose "$here" config --quiet
if ! docker image inspect "$image" >/dev/null 2>&1; then
    sha256sum --quiet -c IMAGE_SHA256
    docker load -i image.tar
fi
[[ $(docker image inspect "$image" --format '{{.Id}}') == "$expected" ]] || fail 'Image ID mismatch'

created=0
on_failure() {
    local rc=$?
    trap - EXIT
    set +e
    echo 'Activation failed. Restoring the previous game state.' >&2
    if [[ -n $current ]]; then
        if ! start_release "$current" || ! ready "$domain" http://127.0.0.1; then
            echo 'Automatic recovery failed. Check the game service manually.' >&2
        fi
    else
        if [[ $created == 1 ]]; then
            [[ $(readlink "$link") == "$site" ]] && unlink "$link"
            cmp -s "$site" origin.conf && mv "$site" "$here/origin.failed"
            nginx -t && systemctl reload nginx
        fi
        compose "$here" down
    fi
    exit "$rc"
}

trap on_failure EXIT
start_release "$here"
if [[ -z $current ]]; then
    install -m 0644 origin.conf "$site"
    created=1
    ln -s "$site" "$link"
    nginx -t
    systemctl reload nginx
fi
for n in 1 2 3 4 5; do
    if ready "$domain" http://127.0.0.1 2>/dev/null; then break; fi
    sleep 1
done
ready "$domain" http://127.0.0.1
ln -s "$here" "$base/.next-$$"
mv -Tf "$base/.next-$$" "$base/current"
trap - EXIT
echo "Active: $id"
