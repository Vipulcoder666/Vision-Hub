"""Runs any YOLO model exported to ONNX, using ONNX Runtime."""

import ast
import threading
from pathlib import Path
from typing import NamedTuple

import cv2
import numpy as np
import onnxruntime as ort

PAD_COLOUR = 114

Box = tuple[int, int, int, int]


class Detection(NamedTuple):
    box: Box
    label: str
    confidence: float


class YoloDetector:
    """The input size and class names are read from the model file."""

    def __init__(self, model_path: Path, threads: int, confidence: float, nms_threshold: float):
        options = ort.SessionOptions()
        options.intra_op_num_threads = threads
        options.inter_op_num_threads = 1
        # Without this, idle threads keep a CPU core busy between frames.
        options.add_session_config_entry("session.intra_op.allow_spinning", "0")
        options.add_session_config_entry("session.inter_op.allow_spinning", "0")

        self._session = ort.InferenceSession(
            str(model_path), options, providers=["CPUExecutionProvider"]
        )
        self._confidence = confidence
        self._nms_threshold = nms_threshold
        model_input = self._session.get_inputs()[0]
        self._input_name = model_input.name
        self._height, self._width = model_input.shape[2:4]
        names = self._session.get_modelmeta().custom_metadata_map["names"]
        self._names = {index: name.lower() for index, name in ast.literal_eval(names).items()}
        self._canvas = np.empty((self._height, self._width, 3), np.uint8)
        # A cancelled session can still be finishing its last frame when the next one starts.
        self._lock = threading.Lock()

    def detect(self, frame: np.ndarray) -> list[Detection]:
        with self._lock:
            return self._detect(frame)

    def _detect(self, frame: np.ndarray) -> list[Detection]:
        frame_height, frame_width = frame.shape[:2]
        scale = min(self._height / frame_height, self._width / frame_width)
        height = max(1, round(frame_height * scale))
        width = max(1, round(frame_width * scale))
        left, top = (self._width - width) // 2, (self._height - height) // 2

        self._canvas[:] = PAD_COLOUR
        self._canvas[top : top + height, left : left + width] = cv2.resize(frame, (width, height))
        # BGR to RGB, 0-1 range, and channels first.
        blob = self._canvas[..., ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255
        output = self._session.run(None, {self._input_name: blob})[0][0]

        # Each column is one candidate: centre x, centre y, width, height, then class scores.
        classes = output[4:].argmax(axis=0)
        scores = output[4:].max(axis=0)
        keep = scores >= self._confidence
        if not keep.any():
            return []

        classes, scores = classes[keep], scores[keep]
        centre_x, centre_y, box_width, box_height = output[:4, keep]
        x1 = (centre_x - box_width / 2 - left) / scale
        y1 = (centre_y - box_height / 2 - top) / scale
        sizes = np.stack([x1, y1, box_width / scale, box_height / scale], axis=1)
        chosen = cv2.dnn.NMSBoxesBatched(
            sizes.tolist(),
            scores.tolist(),
            classes.tolist(),
            self._confidence,
            self._nms_threshold,
        )

        limits = (frame_width, frame_height, frame_width, frame_height)
        detections = []
        for index in np.array(chosen, dtype=int).flatten():
            x, y, w, h = sizes[index]
            box = tuple(
                int(np.clip(value, 0, limit))
                for value, limit in zip((x, y, x + w, y + h), limits, strict=True)
            )
            if box[2] > box[0] and box[3] > box[1]:
                label = self._names[int(classes[index])]
                detections.append(Detection(box, label, float(scores[index])))
        return detections
