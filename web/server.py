#!/usr/bin/env python3
"""Serve StevsMedia browser platform from ./web/ with HTTP Byte-Range seeking."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import re

WEB_DIR = Path(__file__).resolve().parent
RANGE_EXTENSIONS = {".aac", ".dmg", ".exe", ".flac", ".m4a", ".mp3", ".ogg", ".wav", ".zip"}
RANGE_PATTERN = re.compile(r"^bytes=(\d*)-(\d*)$")


class StevsWebHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def _range_target(self):
        path = Path(self.translate_path(self.path))
        if path.suffix.lower() in RANGE_EXTENSIONS and path.is_file():
            return path
        return None

    def _parse_range(self, size):
        header = self.headers.get("Range")
        if not header:
            return 200, 0, size - 1
        match = RANGE_PATTERN.fullmatch(header.strip())
        if not match or size == 0:
            return None
        first, last = match.groups()
        if not first:
            suffix = int(last or 0)
            if suffix <= 0:
                return None
            start, end = max(0, size - suffix), size - 1
        else:
            start = int(first)
            end = min(int(last), size - 1) if last else size - 1
        if start >= size or start > end:
            return None
        return 206, start, end

    def _send_ranged(self, head_only=False):
        path = self._range_target()
        if path is None:
            return False
        size = path.stat().st_size
        parsed = self._parse_range(size)
        if parsed is None:
            self.send_response(416)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return True
        status, start, end = parsed
        length = max(0, end - start + 1)
        self.send_response(status)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(length))
        self.send_header("Last-Modified", self.date_time_string(path.stat().st_mtime))
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        if not head_only and length:
            with path.open("rb") as src:
                src.seek(start)
                remaining = length
                while remaining:
                    chunk = src.read(min(64 * 1024, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
        return True

    def do_GET(self):
        if not self._send_ranged(head_only=False):
            super().do_GET()

    def do_HEAD(self):
        if not self._send_ranged(head_only=True):
            super().do_HEAD()


def main():
    port = int(os.environ.get("PORT", "4173"))
    server = ThreadingHTTPServer(("0.0.0.0", port), StevsWebHandler)
    print(f"StevsMedia Web is running at http://127.0.0.1:{port}", flush=True)
    print(f"Download page: http://127.0.0.1:{port}/download.html", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
