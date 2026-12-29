"""Downloads the model files into ai-services/models and checks that they are intact."""

import hashlib
import sys
import urllib.request
from pathlib import Path

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
# Pinned to a commit, so the files cannot change without this script changing.
BASE_URL = (
    "https://raw.githubusercontent.com/Vipulcoder666/Computer_Vison_Models/"
    "bf582c08847d829c3dea1e3354eaa9cc0905e598"
)

# File name: (path in the model repository, SHA-256)
MODELS = {
    "yolo11s_rect.onnx": (
        "Human_Detection/yolo11s_rect.onnx",
        "11d28dd034c70179afc1285b938ba14b2126ee3db6e02273b655b7d2274f28c5",
    ),
    "yunet.onnx": (
        "Attendence_FaceRecogn/yunet.onnx",
        "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4",
    ),
    "sface.onnx": (
        "Attendence_FaceRecogn/sface.onnx",
        "0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79",
    ),
}


def sha256(path: Path) -> str:
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def download(name: str, remote_path: str, expected_hash: str) -> None:
    target = MODELS_DIR / name
    if target.exists() and sha256(target) == expected_hash:
        print(f"{name}: already downloaded")
        return

    print(f"{name}: downloading...")
    partial = target.with_suffix(".part")
    urllib.request.urlretrieve(f"{BASE_URL}/{remote_path}", partial)
    if sha256(partial) != expected_hash:
        partial.unlink()
        raise ValueError(f"{name} did not download correctly. Try again.")
    partial.replace(target)
    print(f"{name}: done")


def main() -> None:
    MODELS_DIR.mkdir(exist_ok=True)
    for name, (remote_path, expected_hash) in MODELS.items():
        try:
            download(name, remote_path, expected_hash)
        except (OSError, ValueError) as error:
            sys.exit(f"Error: {error}")


if __name__ == "__main__":
    main()
