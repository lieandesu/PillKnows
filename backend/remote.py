"""One session of public HTTPS judge access. Expose only the built app and its API."""

import os
import re
import subprocess
import threading
from pathlib import Path

import uvicorn
from fastapi import Request
from fastapi.responses import Response

os.environ["PHOTO_READER"] = "windows"

from present import presentation  # noqa: E402

PORT = 8790


def run():
    client = Path(__file__).parent / ".venv" / "cloudflared.exe"
    site = presentation("127.0.0.1", lambda: url)
    url = ""

    @site.middleware("http")
    async def limit(request: Request, call_next):
        path = request.url.path
        if path.startswith("/api/") and path not in {
            "/api/reader",
            "/api/health",
            "/api/scan",
            "/api/resolve",
        }:
            return Response(status_code=404)
        if request.method == "POST":
            size = request.headers.get("content-length", "")
            maximum = 11 * 1024 * 1024 if path == "/api/scan" else 65536
            if not size.isdecimal() or len(size) > 9 or int(size) > maximum:
                return Response(status_code=413)
        result = await call_next(request)
        result.headers["X-Robots-Tag"] = "noindex, nofollow"
        result.headers["Referrer-Policy"] = "no-referrer"
        result.headers["X-Content-Type-Options"] = "nosniff"
        return result

    config = uvicorn.Config(
        site,
        host="127.0.0.1",
        port=PORT,
        access_log=False,
        proxy_headers=False,
        limit_concurrency=40,
    )
    server = uvicorn.Server(config)
    # Bind before opening a tunnel so a port conflict cannot expose a different service.
    sock = config.bind_socket()
    with subprocess.Popen(
        [
            str(client),
            "tunnel",
            "--no-autoupdate",
            "--protocol",
            "http2",
            "--url",
            f"http://127.0.0.1:{PORT}",
        ],
        stderr=subprocess.STDOUT,
        stdout=subprocess.PIPE,
        text=True,
        errors="replace",
    ) as tunnel:

        def watch():
            nonlocal url
            for line in tunnel.stdout:
                if match := re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", line):
                    url = match[0]
                    print(f"\nJudge link: {url}\nQR screen: {url}/join")
                    print("Keep the laptop awake. Ctrl+C ends the public demo.\n")
                elif " ERR " in line or "Registered tunnel connection" in line:
                    print(line.strip())
            print("Tunnel closed. Restart Start-Remote.cmd to request a new URL.")
            server.should_exit = True

        threading.Thread(target=watch, daemon=True).start()
        try:
            server.run(sockets=[sock])
        finally:
            if tunnel.poll() is None:
                tunnel.terminate()


if __name__ == "__main__":
    run()
