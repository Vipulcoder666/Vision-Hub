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
      {boxes.map(({ x1, y1, x2, y2, confidence }) => {
        const label = formatPercent(confidence)
        const labelY = Math.max(y1, fontSize * 1.4)
        return (
          <g key={`${x1}-${y1}-${x2}-${y2}`}>
            <rect
              x={x1}
              y={y1}
              width={x2 - x1}
              height={y2 - y1}
              className="fill-none stroke-accent stroke-2 [vector-effect:non-scaling-stroke]"
            />
            <rect
              x={x1}
              y={labelY - fontSize * 1.4}
              width={fontSize * (label.length * 0.62 + 0.6)}
              height={fontSize * 1.4}
              className="fill-accent"
            />
            <text
              x={x1 + fontSize * 0.3}
              y={labelY - fontSize * 0.35}
              fontSize={fontSize}
              className="fill-on-accent font-mono font-medium"
            >
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
