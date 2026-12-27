"""Exercise the opt-in preview on loopback only, with a synthetic game."""
import gzip
import ipaddress
import os
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from pathlib import Path
from unittest.mock import patch

import campus_preview as preview


class PreviewTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "test.html"
        self.page = preview.MARKER + b"<html>game</html>"
        self.path.write_bytes(self.page)

    def listen(self):
        network = patch.object(preview, "NETWORK", ipaddress.ip_network("127.0.0.0/8"))
        network.start()
        self.addCleanup(network.stop)
        server = preview.Preview(("127.0.0.1", 0), self.path)
        self.addCleanup(server.server_close)
        worker = threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True)
        worker.start()
        self.addCleanup(worker.join, 2)
        self.addCleanup(server.shutdown)
        self.address = server.server_address

    def request(self, path="/", method="GET", **headers):
        conn = HTTPConnection(*self.address, timeout=3)
        try:
            conn.request(method, path, headers=headers)
            response = conn.getresponse()
            return response.status, response.headers, response.read()
        finally:
            conn.close()

    def test_requires_campus_address(self):
        for address in ["127.0.0.1", "0.0.0.0", "192.168.0.1"]:
            with self.assertRaises(ValueError):
                preview.Preview((address, 0), self.path)

    def test_only_serves_game(self):
        self.listen()
        self.assertEqual(self.request("/index.html?test")[2], self.page)
        status, headers, body = self.request(method="HEAD")
        self.assertEqual((status, body), (200, b""))
        self.assertEqual(int(headers["Content-Length"]), len(self.page))
        self.assertEqual(self.request("/game/src/main.ts")[0], 404)
        self.assertEqual(self.request("/.git/config")[0], 404)
        self.assertEqual(self.request(Host="example.org")[0], 403)
        self.assertEqual(self.request(method="POST")[0], 501)

    def test_encoding_and_rebuild(self):
        self.listen()
        _, headers, data = self.request(**{"Accept-Encoding": "br, gzip"})
        self.assertEqual(headers["Content-Encoding"], "gzip")
        self.assertEqual(gzip.decompress(data), self.page)
        self.assertEqual(self.request(**{"Accept-Encoding": "gzip;q=0"})[2], self.page)
        stamp = self.path.stat().st_mtime
        for i, body in enumerate([b"<html>other</html>", self.page[:-8], self.page.replace(b"game", b"new")], 1):
            self.path.write_bytes(body)
            os.utime(self.path, (stamp, stamp + 2 * i))
            status, _, data = self.request()
            if i < 3:
                self.assertEqual(status, 503)
            else:
                self.assertEqual((status, data), (200, body))
        self.path.unlink()
        self.assertEqual(self.request()[0], 503)


if __name__ == "__main__":
    unittest.main()
