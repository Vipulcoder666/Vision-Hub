export default function TextField({ label, hint, onChange, ...props }) {
  return (
    <label className="block text-sm text-muted">
      {label}
      <input
        type="text"
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-9 w-full rounded border border-line-strong bg-canvas px-3 text-sm text-ink placeholder:text-subtle disabled:opacity-50"
        {...props}
      />
      {hint && <span className="mt-1.5 block text-xs text-subtle">{hint}</span>}
    </label>
  )
}
