"""Serve the production UI and API together for an in-person demonstration."""

import ipaddress
import socket
import sys
from contextlib import asynccontextmanager
from pathlib import Path

import qrcode
import uvicorn
from fastapi import FastAPI
from fastapi.responses import HTMLResponse, Response
from fastapi.staticfiles import StaticFiles
from qrcode.image.svg import SvgPathImage

from app.main import app as api
from app.main import lifespan

DIST = Path(__file__).resolve().parents[1] / "frontend" / "dist"
PORT = 8787


def address() -> str:
    if len(sys.argv) > 1:
        return sys.argv[1]
    # UDP connect selects a route without sending any data.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        try:
            sock.connect(("192.0.2.1", 80))
            return sock.getsockname()[0]
        except OSError:
            return "127.0.0.1"


@asynccontextmanager
async def startup(app: FastAPI):
    async with lifespan(api):
        yield


def presentation(host: str, public_url=None) -> FastAPI:
    ip = ipaddress.IPv4Address(host)
    if not any(
        ip in ipaddress.ip_network(net)
        for net in ("127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")
    ):
        raise ValueError("Use a trusted private network or a hotspot.")
    url = f"http://{ip}:{PORT}"
    site = FastAPI(lifespan=startup, openapi_url=None)
    qr = qrcode.make(url, image_factory=SvgPathImage, border=4).to_string()
    page = Path(__file__).with_name("join.html").read_text(encoding="utf8")
    page = page.replace("{{URL}}", url)
    if ip.is_loopback:
        page = page.replace("Join the same Wi-Fi", "Laptop preview only")

    @site.get("/join", response_class=HTMLResponse)
    def join():
        content = page
        if public_url:
            content = page.replace(url, public_url()).replace(
                "Laptop preview only and scan the code.", "Scan the code or open the link."
            )
        return HTMLResponse(content, headers={"Cache-Control": "no-store"})

    @site.get("/join.svg")
    def code():
        image = qr
        if public_url:
            image = qrcode.make(public_url(), image_factory=SvgPathImage, border=4).to_string()
        return Response(image, media_type="image/svg+xml", headers={"Cache-Control": "no-store"})

    site.mount("/api", api)
    site.mount("/", StaticFiles(directory=DIST, html=True))
    return site


if __name__ == "__main__":
    host = address()
    server = presentation(host)
    print(f"\nShow judges this page: http://{host}:{PORT}/join")
    print(f"App: http://{host}:{PORT}   Keep this window open. Ctrl+C stops sharing.\n")
    uvicorn.run(server, host=host, port=PORT, proxy_headers=False, access_log=False)
