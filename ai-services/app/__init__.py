import os

# Must be set before OpenCV loads. Refuses pictures that would unpack to a huge size.
os.environ.setdefault("OPENCV_IO_MAX_IMAGE_PIXELS", "60000000")
