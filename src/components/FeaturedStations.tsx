import type { FuelType } from '../lib/detour'
import type { FeaturedStation, FeaturedStations as Featured } from '../lib/featuredStations'
import { formatCurrency, formatMiles, formatRelativeUpdate } from '../lib/format'

interface FeaturedStationsProps {
  featured: Featured
  fuelType: FuelType
  onUseAsAlternative: (id: string) => void
  onUseAsCheaper: (id: string) => void
}

function priceNote(item: FeaturedStation): string {
  const p = item.price
  if (!p) return 'No price reported'
  if (p.source === 'area-average') return 'Area-average estimate'
  if (p.source === 'user-entered') return 'Price you entered'
  if (p.source === 'gasbuddy') return `GasBuddy · ${formatRelativeUpdate(p.updatedAt)}`
  return `Demo price · ${formatRelativeUpdate(p.updatedAt)}`
}

export function FeaturedStations({ featured, fuelType, onUseAsAlternative, onUseAsCheaper }: FeaturedStationsProps) {
  const { cheapest, closest } = featured
  const same = cheapest && closest && cheapest.station.id === closest.station.id

  return (
    <section className="featured" aria-label="Featured stations">
      <article className="feature-card feature-cheapest">
        <div className="feature-top">
          <span className="feature-badge">Best price</span>
          <span className="feature-fuel" key={fuelType}>{fuelType}</span>
        </div>
        {cheapest ? (
          <>
            <div className="feature-hero">
              <span className="feature-hero-value" key={`${fuelType}-${cheapest.station.id}`}>{formatCurrency(cheapest.price!.pricePerGallon)}</span>
              <span className="feature-hero-unit">per gallon</span>
            </div>
            <h3 className="feature-name">{cheapest.station.name}</h3>
            <p className="feature-address">{cheapest.station.address}</p>
            <div className="feature-meta">
              <span>{formatMiles(cheapest.distanceMiles)} away</span>
              <span>{priceNote(cheapest)}</span>
              {same && <span>Also the closest</span>}
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => onUseAsCheaper(cheapest.station.id)}>
              Compare as B (cheaper stop)
            </button>
          </>
        ) : (
          <p className="feature-empty">No station has a reported price for {fuelType} yet.</p>
        )}
      </article>

      <article className="feature-card feature-closest">
        <div className="feature-top">
          <span className="feature-badge">Closest</span>
          <span className="feature-fuel">straight-line</span>
        </div>
        {closest ? (
          <>
            <div className="feature-hero">
              <span className="feature-hero-value">{formatMiles(closest.distanceMiles)}</span>
              <span className="feature-hero-unit">from you</span>
            </div>
            <h3 className="feature-name">{closest.station.name}</h3>
            <p className="feature-address">{closest.station.address}</p>
            <div className="feature-meta">
              <span className={closest.price?.source === 'area-average' ? 'is-estimate' : undefined}>
                {closest.price ? `${formatCurrency(closest.price.pricePerGallon)}/gal` : 'Price unavailable'}
              </span>
              <span>{priceNote(closest)}</span>
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => onUseAsAlternative(closest.station.id)}>
              Compare as A (nearby stop)
            </button>
          </>
        ) : (
          <p className="feature-empty">No stations found yet.</p>
        )}
      </article>
    </section>
  )
}
