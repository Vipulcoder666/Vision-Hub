/** Explains which photos were used after an upload, and why the others were not. */
export default function PhotoReport({ rejected, similarTo }) {
  return (
    <>
      {similarTo && (
        <p className="mt-2 text-sm text-warning">
          This person looks very similar to {similarTo}. The camera may not tell them apart. Check
          that these are not the same person.
        </p>
      )}
      {rejected.length > 0 && (
        <div className="mt-2 text-sm text-muted">
          <p>Photos that were not used:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {rejected.map(({ fileName, reason }, index) => (
              <li key={`${fileName}-${index}`} className="break-words">
                {fileName}: {reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
