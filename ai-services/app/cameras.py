"""Camera discovery and live view, without any detection."""

import re

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.sources import onvif

IP_AND_PORT = re.compile(r"([0-9.]{7,15})(?::([0-9]{1,5}))?")

router = APIRouter(prefix="/cameras")


class ScanRequest(BaseModel):
    username: str = Field("", max_length=64)
    password: str = Field("", max_length=128)
    # Checks only this camera, for networks that block discovery.
    address: str = Field("", max_length=32)


@router.post("/scan")
def scan(request: ScanRequest) -> list[dict]:
    """The login is used for this scan only. It is not saved or written to the log."""
    address = request.address.strip()
    devices = [_find_device(address)] if address else onvif.discover()
    return onvif.read_devices(devices, request.username, request.password)


def _find_device(address: str) -> onvif.Device:
    match = IP_AND_PORT.fullmatch(address)
    port = int(match[2]) if match and match[2] else None
    if not match or not onvif.is_local_ip(match[1]) or (port is not None and not 0 < port < 65536):
        raise HTTPException(
            422, {"message": "Enter a local IP address, such as 192.168.1.20 or 192.168.1.20:8000."}
        )
    device = onvif.find_by_address(match[1], port)
    if device is None:
        raise HTTPException(
            404,
            {
                "message": f"No ONVIF camera answered at {address}. Check the address, and that "
                "ONVIF is turned on in the camera's settings."
            },
        )
    return device
