"""A small ONVIF device for tests. Run it directly to try the page without a real camera:

    python tests/fake_camera.py 8089 rtsp://127.0.0.1:8554/office
"""

import base64
import hashlib
import re
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

USERNAME, PASSWORD = "admin", "p@ss#1"


def profile(token: str, source: str, width: int, height: int) -> str:
    return (
        f'<trt:Profiles token="{token}"><tt:Name>{token}</tt:Name>'
        f"<tt:VideoSourceConfiguration><tt:SourceToken>{source}</tt:SourceToken>"
        "</tt:VideoSourceConfiguration><tt:VideoEncoderConfiguration>"
        f"<tt:Encoding>H264</tt:Encoding><tt:Resolution><tt:Width>{width}</tt:Width>"
        f"<tt:Height>{height}</tt:Height></tt:Resolution></tt:VideoEncoderConfiguration>"
        "</trt:Profiles>"
    )


class FakeCamera:
    """A recorder with two channels. The first has a main and a sub stream."""

    def __init__(self, port: int = 0, stream_url: str = "rtsp://user:old@10.9.9.9:554/live") -> None:
        self.calls: list[str] = []
        self.stream_url = stream_url
        camera = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self) -> None:
                status, body = camera.answer(
                    self.rfile.read(int(self.headers["Content-Length"])).decode()
                )
                data = (
                    '<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope" '
                    'xmlns:trt="http://www.onvif.org/ver10/media/wsdl" '
                    'xmlns:tt="http://www.onvif.org/ver10/schema">'
                    f"<s:Body>{body}</s:Body></s:Envelope>"
                ).encode()
                self.send_response(status)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def log_message(self, *_) -> None:
                pass

        self.server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def answer(self, request: str) -> tuple[int, str]:
        action = re.search(r"<x:(\w+)", request)[1]
        self.calls.append(action)
        if action == "GetSystemDateAndTime":
            # This camera's clock is years behind.
            return 200, (
                "<tt:UTCDateTime><tt:Time><tt:Hour>1</tt:Hour><tt:Minute>2</tt:Minute>"
                "<tt:Second>3</tt:Second></tt:Time><tt:Date><tt:Year>2020</tt:Year>"
                "<tt:Month>1</tt:Month><tt:Day>1</tt:Day></tt:Date></tt:UTCDateTime>"
            )
        if not self.is_logged_in(request):
            return 400, "<s:Fault><s:Value>ter:NotAuthorized</s:Value></s:Fault>"
        if action == "GetDeviceInformation":
            return 200, "<Manufacturer>Test</Manufacturer><Model>NVR-2</Model>"
        if action == "GetCapabilities":
            address = f"http://10.9.9.9:{self.port}/onvif/media"
            return 200, f"<tt:Media><tt:XAddr>{address}</tt:XAddr></tt:Media>"
        if action == "GetProfiles":
            return 200, (
                profile("sub", "v1", 640, 360)
                + profile("main", "v1", 1920, 1080)
                + profile("door", "v2", 1280, 720)
                + profile("broken", "v2", 640, 360)
            )
        token = re.search(r"ProfileToken>(\w+)<", request)[1]
        if token == "broken":
            return 500, "<s:Fault/>"
        return 200, f"<tt:Uri>{self.stream_url}?profile={token}&amp;x=1</tt:Uri>"

    @staticmethod
    def is_logged_in(request: str) -> bool:
        def value(name: str) -> str:
            match = re.search(rf"<\w:{name}(?: [^>]*)?>([^<]*)<", request)
            return match[1] if match else ""

        created = value("Created")
        digest = hashlib.sha1(
            base64.b64decode(value("Nonce")) + created.encode() + PASSWORD.encode()
        ).digest()
        return (
            created.startswith("2020-01-01")
            and value("Username") == USERNAME
            and value("Password") == base64.b64encode(digest).decode()
        )

    def close(self) -> None:
        self.server.shutdown()
        self.server.server_close()


if __name__ == "__main__":
    FakeCamera(int(sys.argv[1]), sys.argv[2])
    threading.Event().wait()
