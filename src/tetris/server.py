from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


STATIC_DIR = Path(__file__).with_name("static")


class StaticRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, directory=None, **kwargs):
        super().__init__(*args, directory=directory or str(STATIC_DIR), **kwargs)

    def do_GET(self):
        requested_path = urlsplit(self.path).path
        file_path = Path(self.translate_path(requested_path))
        if not file_path.is_file() and not Path(requested_path).suffix:
            self.path = "/index.html"
        super().do_GET()


def main():
    host = "127.0.0.1"
    port = 8000
    server = ThreadingHTTPServer((host, port), StaticRequestHandler)
    print(f"Tetris is running at http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Tetris server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
