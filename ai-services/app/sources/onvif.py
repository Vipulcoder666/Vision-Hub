"""Finds ONVIF cameras on the local network and asks them for their RTSP addresses.

Only the standard library is used. Passwords are sent as digests, never as plain text.
"""

import base64
import hashlib
import ipaddress
import os
import select
import socket
import time
import urllib.error
import urllib.request
import uuid
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from urllib.parse import unquote, urlsplit, urlunsplit
from xml.sax.saxutils import escape

MULTICAST_ADDRESS = ("239.255.255.250", 3702)
DISCOVERY_SECONDS = 4.0
REQUEST_TIMEOUT_SECONDS = 5
MAX_RESPONSE_BYTES = 2 * 1024 * 1024
MAX_DEVICES = 64
WORKERS = 8
# Tried in this order when only an IP address is known.
COMMON_PORTS = (80, 8000, 8080, 2020, 8899)

DEVICE = "http://www.onvif.org/ver10/device/wsdl"
MEDIA = "http://www.onvif.org/ver10/media/wsdl"
SCHEMA = "http://www.onvif.org/ver10/schema"
WSSE = "http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd"
WSU = "http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd"
DIGEST = (
    "http://docs.oasis-open.org/wss/2004/01/"
    "oasis-200401-wss-username-token-profile-1.0#PasswordDigest"
)

PROBE = """<?xml version="1.0" encoding="UTF-8"?>
<e:Envelope xmlns:e="http://www.w3.org/2003/05/soap-envelope"
 xmlns:w="http://schemas.xmlsoap.org/ws/2004/08/addressing"
 xmlns:d="http://schemas.xmlsoap.org/ws/2005/04/discovery"
 xmlns:dn="http://www.onvif.org/ver10/network/wsdl">
<e:Header><w:MessageID>uuid:{id}</w:MessageID>
<w:To>urn:schemas-xmlsoap-org:ws:2005:04:discovery</w:To>
<w:Action>http://schemas.xmlsoap.org/ws/2005/04/discovery/Probe</w:Action></e:Header>
<e:Body><d:Probe>{types}</d:Probe></e:Body></e:Envelope>"""
# Some cameras answer only one of these.
PROBE_TYPES = ("<d:Types>dn:NetworkVideoTransmitter</d:Types>", "")


class OnvifError(Exception):
    pass


class LoginError(OnvifError):
    pass


@dataclass(frozen=True)
class Device:
    ip: str
    service_url: str
    name: str | None = None


# Discovery


def discover(interfaces: list[str] | None = None) -> list[Device]:
    """Asks every device on the connected networks to answer, and returns the ONVIF ones."""
    sockets = []
    for address in interfaces or _local_addresses():
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            sock.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_IF, socket.inet_aton(address))
            sock.bind((address, 0))
        except OSError:
            sock.close()
            continue
        sockets.append(sock)

    devices: dict[str, Device] = {}
    try:
        # Sent twice, because UDP messages can get lost.
        for wait in (DISCOVERY_SECONDS * 0.25, DISCOVERY_SECONDS * 0.75):
            for sock in sockets:
                _send_probes(sock)
            for device in _read_answers(sockets, time.monotonic() + wait):
                if len(devices) < MAX_DEVICES:
                    devices.setdefault(device.ip, device)
    finally:
        for sock in sockets:
            sock.close()
    return sorted(devices.values(), key=lambda device: ipaddress.ip_address(device.ip))


def _local_addresses() -> list[str]:
    addresses = set()
    try:
        addresses.update(socket.gethostbyname_ex(socket.gethostname())[2])
    except OSError:
        pass
    # Finds the main network on systems where the host name is only 127.0.1.1. Sends nothing.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        try:
            sock.connect(MULTICAST_ADDRESS)
            addresses.add(sock.getsockname()[0])
        except OSError:
            pass
    return [address for address in addresses if not address.startswith("127.")]


def _send_probes(sock: socket.socket) -> None:
    for types in PROBE_TYPES:
        try:
            message = PROBE.format(id=uuid.uuid4(), types=types).encode()
            sock.sendto(message, MULTICAST_ADDRESS)
        except OSError:
            pass  # This network does not allow it. Others may.


def _read_answers(sockets: list[socket.socket], deadline: float) -> list[Device]:
    devices = []
    while sockets and (remaining := deadline - time.monotonic()) > 0:
        for sock in select.select(sockets, [], [], remaining)[0]:
            try:
                data, (ip, _) = sock.recvfrom(65535)
            except OSError:
                continue
            device = parse_answer(data, ip)
            if device:
                devices.append(device)
    return devices


def parse_answer(data: bytes, ip: str) -> Device | None:
    """Returns None for printers, computers and other devices that are not cameras."""
    try:
        root = _parse(data)
    except OnvifError:
        return None
    types, scopes = _text(root, "Types") or "", (_text(root, "Scopes") or "").split()
    is_onvif = "NetworkVideoTransmitter" in types or any("onvif.org" in s for s in scopes)
    addresses = (_text(root, "XAddrs") or "").split()
    if not is_onvif or not addresses or not is_local_ip(ip):
        return None

    name = next((s.split("/name/", 1)[1] for s in scopes if "/name/" in s), None)
    preferred = next((a for a in addresses if urlsplit(a).hostname == ip), addresses[0])
    service_url = _on_host(preferred, ip)
    if service_url is None:
        return None
    return Device(ip, service_url, unquote(name or "").strip() or None)


def is_local_ip(value: str) -> bool:
    try:
        address = ipaddress.ip_address(value)
    except ValueError:
        return False
    return address.version == 4 and address.is_private


def find_by_address(ip: str, port: int | None) -> Device | None:
    """For networks that block discovery. Checks one IP address directly."""
    urls = [f"http://{ip}:{p}/onvif/device_service" for p in ([port] if port else COMMON_PORTS)]

    def answers(url: str) -> bool:
        try:
            OnvifClient(url).read_clock()
            return True
        except OnvifError:
            return False

    with ThreadPoolExecutor(len(urls)) as pool:
        for url, found in zip(urls, pool.map(answers, urls), strict=True):
            if found:
                return Device(ip, url)
    return None


# Cameras


def read_devices(devices: list[Device], username: str, password: str) -> list[dict]:
    with ThreadPoolExecutor(WORKERS) as pool:
        return list(pool.map(lambda device: read_device(device, username, password), devices))


def read_device(device: Device, username: str, password: str) -> dict:
    """The device with its cameras. A recorder (NVR) has one camera for each channel."""
    result = {
        "id": device.ip,
        "ipAddress": device.ip,
        "name": device.name or device.ip,
        "manufacturer": None,
        "model": None,
        "status": "available",
        "cameras": [],
    }
    client = OnvifClient(device.service_url, username, password)
    try:
        client.read_clock()
        # The first call that needs the login. Stopping here if it fails avoids locking the account.
        info = client.call(DEVICE, "GetDeviceInformation")
        result["manufacturer"], result["model"] = _text(info, "Manufacturer"), _text(info, "Model")
        if not device.name and result["model"]:
            result["name"] = " ".join(filter(None, (result["manufacturer"], result["model"])))
        result["cameras"] = _read_cameras(client, device, result["name"])
    except LoginError:
        result["status"] = "loginRequired"
    except OnvifError:
        result["status"] = "unreachable"
    return result


def _read_cameras(client: "OnvifClient", device: Device, name: str) -> list[dict]:
    capabilities = client.call(DEVICE, "GetCapabilities", "<x:Category>Media</x:Category>")
    media = _find(capabilities, "Media")
    media_url = _on_host(_text(media, "XAddr") or "", device.ip) if media is not None else None
    media_url = media_url or client.url

    # Profiles that share a video source are different streams of the same camera.
    channels: dict[str, list[dict]] = {}
    for profile in client.call(MEDIA, "GetProfiles", url=media_url).iter():
        if _tag(profile) != "Profiles":
            continue
        source = _text(_find(profile, "VideoSourceConfiguration"), "SourceToken")
        stream_url = _read_stream_url(client, media_url, profile.get("token", ""), device.ip)
        if not source or not stream_url:
            continue
        encoder = _find(profile, "VideoEncoderConfiguration")
        channels.setdefault(source, []).append(
            {
                "url": stream_url,
                "encoding": _text(encoder, "Encoding"),
                "width": int(_text(encoder, "Width") or 0),
                "height": int(_text(encoder, "Height") or 0),
            }
        )

    cameras = []
    for number, streams in enumerate(channels.values(), start=1):
        # Several profiles often point to the same address.
        unique = list({stream["url"]: stream for stream in reversed(streams)}.values())
        unique.sort(key=lambda stream: stream["width"] * stream["height"], reverse=True)
        cameras.append(
            {
                "id": f"{device.ip}-{number}",
                "name": name if len(channels) == 1 else f"{name}, channel {number}",
                "streams": unique,
            }
        )
    return cameras


def _read_stream_url(client: "OnvifClient", media_url: str, token: str, ip: str) -> str | None:
    body = (
        f'<x:StreamSetup><t:Stream xmlns:t="{SCHEMA}">RTP-Unicast</t:Stream>'
        f'<t:Transport xmlns:t="{SCHEMA}"><t:Protocol>RTSP</t:Protocol></t:Transport>'
        f"</x:StreamSetup><x:ProfileToken>{escape(token)}</x:ProfileToken>"
    )
    try:
        url = _text(client.call(MEDIA, "GetStreamUri", body, media_url), "Uri")
    except LoginError:
        raise
    except OnvifError:
        return None  # One broken profile should not hide the others.
    return _on_host(url or "", ip, schemes=("rtsp", "rtsps"))


# SOAP


class _NoRedirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *_):
        return None


class OnvifClient:
    def __init__(self, url: str, username: str = "", password: str = "") -> None:
        self.url = url
        self._username, self._password = username, password
        self._clock_offset = timedelta()
        # Some cameras want HTTP digest login instead of the ONVIF one.
        passwords = urllib.request.HTTPPasswordMgrWithDefaultRealm()
        if username:
            passwords.add_password(None, url, username, password)
        self._opener = urllib.request.build_opener(
            urllib.request.ProxyHandler({}),
            _NoRedirects(),
            urllib.request.HTTPDigestAuthHandler(passwords),
        )

    def read_clock(self) -> None:
        """Cameras refuse a login whose time differs from theirs, so their clock is used."""
        try:
            utc = _find(self._send(self.url, DEVICE, "GetSystemDateAndTime", ""), "UTCDateTime")
        except LoginError:
            return
        try:
            parts = ("Year", "Month", "Day", "Hour", "Minute", "Second")
            values = [int(_text(utc, part)) for part in parts]
            self._clock_offset = datetime(*values, tzinfo=UTC) - datetime.now(UTC)
        except (TypeError, ValueError):
            pass

    def call(
        self, namespace: str, action: str, body: str = "", url: str | None = None
    ) -> ET.Element:
        return self._send(url or self.url, namespace, action, body, self._login_header())

    def _login_header(self) -> str:
        if not self._username:
            return ""
        nonce = os.urandom(16)
        created = (datetime.now(UTC) + self._clock_offset).strftime("%Y-%m-%dT%H:%M:%SZ")
        digest = hashlib.sha1(nonce + created.encode() + self._password.encode()).digest()
        return (
            f'<s:Header><o:Security s:mustUnderstand="1" xmlns:o="{WSSE}" xmlns:u="{WSU}">'
            f"<o:UsernameToken><o:Username>{escape(self._username)}</o:Username>"
            f'<o:Password Type="{DIGEST}">{base64.b64encode(digest).decode()}</o:Password>'
            f"<o:Nonce>{base64.b64encode(nonce).decode()}</o:Nonce>"
            f"<u:Created>{created}</u:Created></o:UsernameToken></o:Security></s:Header>"
        )

    def _send(
        self, url: str, namespace: str, action: str, body: str, header: str = ""
    ) -> ET.Element:
        envelope = (
            '<?xml version="1.0" encoding="UTF-8"?>'
            f'<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope">{header}'
            f'<s:Body><x:{action} xmlns:x="{namespace}">{body}</x:{action}></s:Body></s:Envelope>'
        )
        content_type = f'application/soap+xml; charset=utf-8; action="{namespace}/{action}"'
        request = urllib.request.Request(url, envelope.encode(), {"Content-Type": content_type})
        try:
            with self._opener.open(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
                return _parse(response.read(MAX_RESPONSE_BYTES))
        except urllib.error.HTTPError as error:
            details = error.read(MAX_RESPONSE_BYTES).lower()
            is_refused = b"notauthorized" in details or b"not authorized" in details
            if error.code in (401, 403) or is_refused:
                raise LoginError from None
            raise OnvifError from None
        except ValueError:
            # Raised by urllib when the digest login is refused or not supported.
            raise LoginError from None
        except OSError:
            raise OnvifError from None


def _on_host(url: str, ip: str, schemes: tuple[str, ...] = ("http", "https")) -> str | None:
    """The same address on the device that answered, without a user name or password.

    Cameras behind a recorder or with an old IP address often report a host that cannot be reached.
    It also keeps a device from sending the login to somewhere else.
    """
    try:
        parts = urlsplit(url.strip())
        port = parts.port
    except ValueError:
        return None
    if parts.scheme not in schemes:
        return None
    return urlunsplit(parts._replace(netloc=f"{ip}:{port}" if port else ip))


def _parse(data: bytes) -> ET.Element:
    if b"<!DOCTYPE" in data or b"<!ENTITY" in data:
        raise OnvifError
    try:
        return ET.fromstring(data)
    except (ET.ParseError, ValueError, LookupError):
        raise OnvifError from None


def _tag(element: ET.Element) -> str:
    return element.tag.rsplit("}", 1)[-1]


def _find(element: ET.Element | None, name: str) -> ET.Element | None:
    """First element with this name, whichever namespace prefix the camera uses."""
    if element is None:
        return None
    return next((item for item in element.iter() if _tag(item) == name), None)


def _text(element: ET.Element | None, name: str) -> str | None:
    found = _find(element, name)
    return found.text.strip() if found is not None and found.text else None
