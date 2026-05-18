export default function SeverityBadge({ severity, size = 'sm' }) {
  const pad = size === 'lg' ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs'
  return (
    <span className={`inline-block rounded-full font-medium mono ${pad} severity-${severity}`}>
      {severity.toUpperCase()}
    </span>
  )
}
