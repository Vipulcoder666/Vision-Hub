/** How each kind of box is named and coloured. Class names are complete so Tailwind finds them. */
export const DETECTION_KINDS = {
  person: { stroke: 'stroke-accent', fill: 'fill-accent' },
  fire: { label: 'Fire', stroke: 'stroke-danger', fill: 'fill-danger' },
  smoke: { label: 'Smoke', stroke: 'stroke-warning', fill: 'fill-warning' },
  helmet: { label: 'Helmet', stroke: 'stroke-success', fill: 'fill-success' },
  noHelmet: { label: 'No helmet', stroke: 'stroke-danger', fill: 'fill-danger' },
  recognised: { stroke: 'stroke-success', fill: 'fill-success' },
  unknown: { label: 'Unknown', stroke: 'stroke-warning', fill: 'fill-warning' },
  checking: { label: 'Checking', stroke: 'stroke-muted', fill: 'fill-muted' },
}
