export function DemoBanner({ loading = false }: { loading?: boolean }) {
  return (
    <div className="alert alert-demo" role="status">
      <strong>{loading ? 'Loading real stations near you…' : 'Demo data:'}</strong>{' '}
      {loading ? 'Showing sample data until Google Places and GasBuddy respond (usually a few seconds). ' : ''}
      Station locations are real, but these prices and timestamps are sample data, not live prices. Distance is a
      straight-line estimate, not a real driving route.
    </div>
  )
}
