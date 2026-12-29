"""Finds people with a YOLO11 model running on ONNX Runtime."""

import threading
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort

CONFIDENCE = 0.40
NMS_THRESHOLD = 0.20
PERSON_CLASS = 0
PAD_COLOUR = 114

Box = tuple[int, int, int, int]


class PersonDetector:
    """The input size is read from the model, so 640x640 and 384x640 exports both work."""

    def __init__(self, model_path: Path, threads: int):
        options = ort.SessionOptions()
        options.intra_op_num_threads = threads
        options.inter_op_num_threads = 1
        # Without this, idle threads keep a CPU core busy between frames.
        options.add_session_config_entry("session.intra_op.allow_spinning", "0")
        options.add_session_config_entry("session.inter_op.allow_spinning", "0")

        self._session = ort.InferenceSession(
            str(model_path), options, providers=["CPUExecutionProvider"]
        )
        model_input = self._session.get_inputs()[0]
        self._input_name = model_input.name
        self._height, self._width = model_input.shape[2:4]
        self._canvas = np.empty((self._height, self._width, 3), np.uint8)
        # A cancelled session can still be finishing its last frame when the next one starts.
        self._lock = threading.Lock()

    def detect(self, frame: np.ndarray) -> list[tuple[Box, float]]:
        with self._lock:
            return self._detect(frame)

    def _detect(self, frame: np.ndarray) -> list[tuple[Box, float]]:
        frame_height, frame_width = frame.shape[:2]
        scale = min(self._height / frame_height, self._width / frame_width)
        height = max(1, int(frame_height * scale))
        width = max(1, int(frame_width * scale))
        left, top = (self._width - width) // 2, (self._height - height) // 2

        self._canvas[:] = PAD_COLOUR
        self._canvas[top : top + height, left : left + width] = cv2.resize(frame, (width, height))
        # BGR to RGB, 0-1 range, and channels first.
        blob = self._canvas[..., ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255
        output = self._session.run(None, {self._input_name: blob})[0][0]

        # Each column is one candidate: centre x, centre y, width, height, then 80 class scores.
        candidates = output[:, output[4 + PERSON_CLASS] >= CONFIDENCE]
        candidates = candidates[:, candidates[4:].argmax(axis=0) == PERSON_CLASS]
        if candidates.shape[1] == 0:
            return []

        centre_x, centre_y, box_width, box_height, scores = candidates[:5]
        x1 = np.clip((centre_x - box_width / 2 - left) / scale, 0, frame_width).astype(int)
        y1 = np.clip((centre_y - box_height / 2 - top) / scale, 0, frame_height).astype(int)
        x2 = np.clip((centre_x + box_width / 2 - left) / scale, 0, frame_width).astype(int)
        y2 = np.clip((centre_y + box_height / 2 - top) / scale, 0, frame_height).astype(int)

        # Very thin boxes are usually poles or door frames.
        keep = (y2 > y1) & (x2 - x1 >= 0.25 * (y2 - y1))
        if not keep.any():
            return []

        boxes = np.stack([x1, y1, x2, y2], axis=1)[keep]
        scores = scores[keep]
        sizes = np.concatenate([boxes[:, :2], boxes[:, 2:] - boxes[:, :2]], axis=1)
        chosen = cv2.dnn.NMSBoxes(sizes.tolist(), scores.tolist(), CONFIDENCE, NMS_THRESHOLD)
        return [
            (tuple(int(value) for value in boxes[index]), float(scores[index]))
            for index in np.array(chosen).flatten()
        ]
