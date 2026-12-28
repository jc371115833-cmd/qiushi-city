"""Share the standalone game on the current ZJU WLAN address only."""
import gzip
import ipaddress
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

GAME = Path(__file__).resolve().parents[2] / "release" / "求是之城-双击游玩.html"
NETWORK = ipaddress.ip_network("10.0.0.0/8")
PORT = 8765
MARKER = b"<!-- yuquan-after-class / self-contained -->"


class Preview(ThreadingHTTPServer):
    request_queue_size = 32
    allow_reuse_address = False

    def __init__(self, address, game=GAME):
        if ipaddress.IPv4Address(address[0]) not in NETWORK:
            raise ValueError("Expected a 10.x campus address")
        self.game = game
        self.lock = threading.Lock()
        self.slots = threading.BoundedSemaphore(24)
        self.snapshot = None
        self.read_game()
        super().__init__(address, Page)

    def read_game(self):
        with self.lock:
            stamp = self.game.stat().st_mtime_ns
            if self.snapshot and self.snapshot[0] == stamp:
                return self.snapshot
            data = self.game.read_bytes()
            if (stamp != self.game.stat().st_mtime_ns or MARKER not in data[:512]
                    or not data.rstrip().lower().endswith(b"</html>")):
                raise ValueError("Missing complete game build")
            self.snapshot = (stamp, data, gzip.compress(data, compresslevel=3))
            return self.snapshot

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
        host, port = self.server.server_address
        if self.headers.get_all("Host") != [f"{host}:{port}"]:
            self.send_error(403)
            return
        if self.path.split("?", 1)[0] not in ("/", "/index.html"):
            self.send_error(404)
            return
        try:
            _, raw, zipped = self.server.read_game()
        except (ValueError, OSError):
            self.send_error(503)
            return
        encodings = self.headers.get("Accept-Encoding", "").lower().split(",")
        compressed = any(token.strip() == "gzip" for token in encodings)
        body = zipped if compressed else raw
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


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: campus_preview.py 10.x.x.x")
    try:
        with Preview((sys.argv[1], PORT)) as server:
            print("http://%s:%d/" % server.server_address, flush=True)
            server.serve_forever()
    except KeyboardInterrupt:
        pass
    except (OSError, ValueError) as error:
        raise SystemExit(str(error)) from None
