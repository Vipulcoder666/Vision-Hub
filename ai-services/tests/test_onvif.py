import socket
import struct
import threading

import pytest
from fake_camera import PASSWORD, USERNAME, FakeCamera

from app.sources import onvif

ORIGIN = {"origin": "http://localhost:5173"}
ANSWER = """<e:Envelope xmlns:e="http://www.w3.org/2003/05/soap-envelope"
 xmlns:d="http://schemas.xmlsoap.org/ws/2005/04/discovery"><e:Body><d:ProbeMatches><d:ProbeMatch>
<d:Types>{types}</d:Types><d:Scopes>{scopes}</d:Scopes><d:XAddrs>{addresses}</d:XAddrs>
</d:ProbeMatch></d:ProbeMatches></e:Body></e:Envelope>"""


def answer(types="dn:NetworkVideoTransmitter", scopes="", addresses="http://192.168.1.20/onvif"):
    return ANSWER.format(types=types, scopes=scopes, addresses=addresses).encode()


@pytest.fixture
def camera():
    fake = FakeCamera()
    yield fake
    fake.close()


def scan(client, camera, **login):
    body = {"username": USERNAME, "password": PASSWORD, "address": f"127.0.0.1:{camera.port}"}
    return client.post("/cameras/scan", json=body | login, headers=ORIGIN)


def test_scan_lists_every_channel_and_stream(client, camera):
    [device] = scan(client, camera).json()
    assert (device["status"], device["name"]) == ("available", "Test NVR-2")
    assert [item["name"] for item in device["cameras"]] == [
        "Test NVR-2, channel 1",
        "Test NVR-2, channel 2",
    ]
    # Largest first, on the address that answered, and without the login the camera reported.
    assert [(s["width"], s["url"]) for s in device["cameras"][0]["streams"]] == [
        (1920, "rtsp://127.0.0.1:554/live?profile=main&x=1"),
        (640, "rtsp://127.0.0.1:554/live?profile=sub&x=1"),
    ]
    assert len(device["cameras"][1]["streams"]) == 1


@pytest.mark.parametrize("login", [{"password": "wrong"}, {"username": ""}])
def test_wrong_login_is_tried_only_once(client, camera, login):
    [device] = scan(client, camera, **login).json()
    assert (device["status"], device["cameras"]) == ("loginRequired", [])
    assert camera.calls.count("GetDeviceInformation") == 1
    assert "GetProfiles" not in camera.calls


@pytest.mark.parametrize(
    "address", ["8.8.8.8", "camera.example", "192.168.1.20/x", "999.1.1.1", "192.168.1.2:99999"]
)
def test_only_local_addresses_can_be_scanned(client, address):
    response = client.post("/cameras/scan", json={"address": address}, headers=ORIGIN)
    assert response.status_code == 422


def test_silent_address_is_explained(client, camera):
    camera.close()
    response = scan(client, camera)
    assert response.status_code == 404
    assert "No ONVIF camera" in response.json()["detail"]["message"]


def test_other_websites_cannot_scan(client):
    headers = {"origin": "https://example.com"}
    assert client.post("/cameras/scan", json={}, headers=headers).status_code == 403


def test_answer_is_read():
    scopes = "onvif://www.onvif.org/type/video onvif://www.onvif.org/name/Front%20Door"
    device = onvif.parse_answer(
        answer(scopes=scopes, addresses="http://10.0.0.9/onvif http://192.168.1.20:8000/onvif"),
        "192.168.1.20",
    )
    assert device == onvif.Device("192.168.1.20", "http://192.168.1.20:8000/onvif", "Front Door")


@pytest.mark.parametrize(
    ("data", "ip"),
    [
        (answer(types="wsdp:Device"), "192.168.1.30"),  # a printer
        (answer(), "8.8.8.8"),
        (answer(addresses="file:///etc/passwd"), "192.168.1.20"),
        (b"<!DOCTYPE x>" + answer(), "192.168.1.20"),
        (b"\xff not xml", "192.168.1.20"),
    ],
)
def test_other_answers_are_ignored(data, ip):
    assert onvif.parse_answer(data, ip) is None


def test_login_never_goes_to_another_host():
    device = onvif.parse_answer(answer(addresses="http://10.0.0.9:81/onvif"), "192.168.1.20")
    assert device.service_url == "http://192.168.1.20:81/onvif"


def test_discovery_finds_a_camera_on_the_network(monkeypatch):
    """Uses only the loopback network, so real devices never see it."""
    monkeypatch.setattr(onvif, "DISCOVERY_SECONDS", 1.0)
    listener = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    listener.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    listener.settimeout(3)
    try:
        listener.bind(("", onvif.MULTICAST_ADDRESS[1]))
        group = struct.pack(
            "4s4s", socket.inet_aton(onvif.MULTICAST_ADDRESS[0]), socket.inet_aton("127.0.0.1")
        )
        listener.setsockopt(socket.IPPROTO_IP, socket.IP_ADD_MEMBERSHIP, group)
    except OSError:
        listener.close()
        pytest.skip("This computer does not allow multicast on loopback")

    def respond():
        _, sender = listener.recvfrom(65535)
        listener.sendto(answer(), sender)

    thread = threading.Thread(target=respond)
    thread.start()
    devices = onvif.discover(["127.0.0.1"])
    thread.join()
    listener.close()
    assert [device.ip for device in devices] == ["127.0.0.1"]
