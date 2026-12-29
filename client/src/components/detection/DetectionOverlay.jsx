import { DETECTION_KINDS } from '@/constants/detectionKinds'
import { formatPercent } from '@/utils/format'

/** Boxes over the preview. The viewBox scales them exactly like the `object-contain` picture. */
export default function DetectionOverlay({ result }) {
  const { boxes, frameWidth, frameHeight } = result
  const fontSize = frameWidth / 40

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${frameWidth} ${frameHeight}`}
      className="pointer-events-none absolute inset-0 size-full"
    >
      {boxes.map((box) => (
        <DetectionBox key={`${box.x1}-${box.y1}-${box.x2}-${box.y2}`} box={box} fontSize={fontSize} />
      ))}
    </svg>
  )
}

function DetectionBox({ box, fontSize }) {
  const { x1, y1, x2, y2, kind, confidence } = box
  const { stroke, fill, label: kindLabel } = DETECTION_KINDS[kind]
  const label = [box.label ?? kindLabel, confidence !== null && formatPercent(confidence)]
    .filter(Boolean)
    .join(' ')
  const labelHeight = fontSize * 1.4
  // Above the box, or below it when there is no space, so a face is never covered.
  const labelTop = y1 >= labelHeight ? y1 - labelHeight : y2

  return (
    <g>
      <rect
        x={x1}
        y={y1}
        width={x2 - x1}
        height={y2 - y1}
        className={`fill-none stroke-2 [vector-effect:non-scaling-stroke] ${stroke}`}
      />
      <rect
        x={x1}
        y={labelTop}
        width={fontSize * (label.length * 0.62 + 0.6)}
        height={labelHeight}
        className={fill}
      />
      <text
        x={x1 + fontSize * 0.3}
        y={labelTop + fontSize * 1.05}
        fontSize={fontSize}
        className="fill-on-accent font-mono font-medium"
      >
        {label}
      </text>
    </g>
  )
}
