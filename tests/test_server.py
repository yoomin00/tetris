from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.request import urlopen

from tetris.server import StaticRequestHandler


def test_server_serves_spa_and_static_assets():
    handler = partial(StaticRequestHandler, directory="src/tetris/static")
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        base = f"http://127.0.0.1:{server.server_port}"
        with urlopen(base) as response:
            assert response.status == 200
            assert "text/html" in response.headers["Content-Type"]
            assert b"STACK" in response.read()
        with urlopen(f"{base}/client-route") as response:
            assert response.status == 200
            assert b"STACK" in response.read()
        with urlopen(f"{base}/engine.mjs") as response:
            assert response.status == 200
            assert "javascript" in response.headers["Content-Type"]
    finally:
        server.shutdown()
        thread.join()
        server.server_close()
