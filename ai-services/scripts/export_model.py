"""Converts a trained YOLO model (.pt) to the ONNX file this service uses.

Needs the "ultralytics" package, which is not required to run the service:
    python scripts/export_model.py path/to/model.pt fire_smoke
"""

import argparse
import shutil
import tempfile
from pathlib import Path

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
# Height and width. Widescreen, like most cameras.
INPUT_SIZES = {"fire_smoke": (544, 960), "safety_cap": (384, 640)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("weights", type=Path)
    parser.add_argument("name", choices=INPUT_SIZES)
    arguments = parser.parse_args()

    from ultralytics import YOLO

    MODELS_DIR.mkdir(exist_ok=True)
    # Exported from a copy, because the ONNX file is written next to the weights.
    with tempfile.TemporaryDirectory() as folder:
        weights = shutil.copy(arguments.weights, Path(folder) / "model.pt")
        exported = YOLO(weights).export(format="onnx", imgsz=INPUT_SIZES[arguments.name])
        target = MODELS_DIR / f"{arguments.name}.onnx"
        shutil.copy(exported, target)
    print(f"Saved {target}")


if __name__ == "__main__":
    main()
