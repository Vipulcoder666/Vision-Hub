import { Link } from 'react-router-dom'

export default function Brand({ onNavigate }) {
  return (
    <Link to="/" onClick={onNavigate} className="flex items-center gap-2.5 font-semibold">
      <span aria-hidden="true" className="corner-frame grid size-6 place-items-center">
        <span className="size-2 bg-accent" />
      </span>
      VisionHub
    </Link>
  )
}
