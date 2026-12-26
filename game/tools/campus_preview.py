"""Share the standalone game on the current ZJU WLAN address only."""
import gzip
import ipaddress
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

GAME = Path(__file__).resolve().parents[2] / "求是之城-双击游玩.html"
NETWORK = ipaddress.ip_network("10.0.0.0/8")
HOST = ipaddress.IPv4Address(sys.argv[1])
PORT = 8765
if HOST not in NETWORK:
    raise SystemExit("Expected a 10.x campus address")


class Preview(ThreadingHTTPServer):
    request_queue_size = 32
    slots = threading.BoundedSemaphore(24)

    def verify_request(self, request, client):
        request.settimeout(20)
        return ipaddress.IPv4Address(client[0]) in NETWORK and self.slots.acquire(False)

    def process_request_thread(self, request, client):
        try:
            super().process_request_thread(request, client)
        finally:
            self.slots.release()


class Page(BaseHTTPRequestHandler):
    server_version = "Yuquan"
    sys_version = ""

    def log_message(self, *args):
        pass

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        if self.headers.get("Host") != f"{HOST}:{PORT}":
            self.send_error(403)
            return
        if self.path.split("?", 1)[0] not in ("/", "/index.html"):
            self.send_error(404)
            return
        refresh()
        compressed = "gzip" in self.headers.get("Accept-Encoding", "")
        body = snapshot[2 if compressed else 1]
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Vary", "Accept-Encoding")
        if compressed:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command == "GET":
            self.wfile.write(body)


lock = threading.Lock()
snapshot = (None, b"", b"")


def refresh():
    global snapshot
    with lock:
        try:
            stamp = GAME.stat().st_mtime_ns
            if stamp == snapshot[0]:
                return
            data = GAME.read_bytes()
            if stamp == GAME.stat().st_mtime_ns and data.rstrip().lower().endswith(b"</html>"):
                snapshot = (stamp, data, gzip.compress(data, compresslevel=3))
        except OSError:
            if not snapshot[0]:
                raise


refresh()
if not snapshot[0]:
    raise SystemExit("Missing complete game build")
with Preview((str(HOST), PORT), Page) as server:
    server.serve_forever()
