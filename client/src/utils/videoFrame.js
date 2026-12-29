// The model reads 640 px wide pictures, so sending more would only cost time.
const FRAME_WIDTH = 640
const JPEG_QUALITY = 0.8

let captureCanvas = null

/** Resolves to the video's current picture as a JPEG, or null when there is none yet. */
export function captureFrame(video) {
  if (!video?.videoWidth || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    return Promise.resolve(null)
  }

  captureCanvas ??= document.createElement('canvas')
  const scale = Math.min(1, FRAME_WIDTH / video.videoWidth)
  captureCanvas.width = Math.round(video.videoWidth * scale)
  captureCanvas.height = Math.round(video.videoHeight * scale)
  captureCanvas
    .getContext('2d')
    .drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height)

  return new Promise((resolve) => {
    captureCanvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
  })
}

/** Draws a JPEG from the detection service. Skips it if the canvas has been removed. */
export async function drawFrame(canvasRef, blob) {
  const picture = await createImageBitmap(blob)
  const canvas = canvasRef.current

  if (canvas instanceof HTMLCanvasElement) {
    if (canvas.width !== picture.width || canvas.height !== picture.height) {
      canvas.width = picture.width
      canvas.height = picture.height
    }
    canvas.getContext('2d').drawImage(picture, 0, 0)
  }
  picture.close()
}
