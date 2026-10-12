export function formatCurrency(value: number): string {
  return `$${value.toFixed(2)}`
}

export function formatMiles(value: number): string {
  return `${value.toFixed(1)} mi`
}

export function formatMinutes(value: number): string {
  return `${Math.round(value)} min`
}

export function formatRelativeUpdate(isoTimestamp: string, nowIso = new Date().toISOString()): string {
  const diffMs = new Date(nowIso).getTime() - new Date(isoTimestamp).getTime()
  const diffHours = diffMs / (1000 * 60 * 60)
  if (diffHours < 1) return 'updated <1h ago'
  if (diffHours < 24) return `updated ${Math.round(diffHours)}h ago`
  const diffDays = Math.round(diffHours / 24)
  return `updated ${diffDays}d ago${diffDays > 3 ? ' (stale)' : ''}`
}
