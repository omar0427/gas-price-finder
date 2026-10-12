export function DemoBanner() {
  return (
    <div className="demo-banner" role="status">
      <strong>Demo mode:</strong> station locations are real, but prices and timestamps are
      fabricated sample data, not live Google Maps Platform data. Distance is a straight-line
      estimate, not a real driving route.
    </div>
  )
}
