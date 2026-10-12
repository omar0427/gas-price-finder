import type { FuelType, Station } from '../lib/detour'
import { haversineDistanceMiles } from '../lib/detour'
import { formatCurrency, formatMiles, formatRelativeUpdate } from '../lib/format'

export type SortMode = 'price' | 'distance'

interface StationListProps {
  stations: Station[]
  userLocation: { lat: number; lng: number }
  fuelType: FuelType
  sortMode: SortMode
  alternativeId: string | null
  cheaperId: string | null
  onSetAlternative: (id: string) => void
  onSetCheaper: (id: string) => void
}

export function StationList({
  stations,
  userLocation,
  fuelType,
  sortMode,
  alternativeId,
  cheaperId,
  onSetAlternative,
  onSetCheaper,
}: StationListProps) {
  const rows = stations
    .map((station) => ({
      station,
      distance: haversineDistanceMiles(userLocation, station),
      price: station.prices[fuelType],
    }))
    .sort((a, b) => {
      if (sortMode === 'distance') return a.distance - b.distance
      // price sort: stations with no price for this fuel type sort last
      if (!a.price && !b.price) return a.distance - b.distance
      if (!a.price) return 1
      if (!b.price) return -1
      return a.price.pricePerGallon - b.price.pricePerGallon
    })

  return (
    <ul className="station-list" aria-label="Gas stations">
      {rows.map(({ station, distance, price }) => (
        <li key={station.id} className="station-row">
          <div className="station-main">
            <div className="station-name">{station.name}</div>
            <div className="station-address">{station.address}</div>
            <div className="station-meta">
              {formatMiles(distance)} away
              {price ? ` · ${formatRelativeUpdate(price.updatedAt)}` : ''}
            </div>
          </div>
          <div className="station-price">
            {price ? formatCurrency(price.pricePerGallon) : 'Price unavailable'}
          </div>
          <div className="station-actions">
            <button
              type="button"
              className={alternativeId === station.id ? 'btn-selected' : 'btn'}
              onClick={() => onSetAlternative(station.id)}
            >
              Set as alternative
            </button>
            <button
              type="button"
              className={cheaperId === station.id ? 'btn-selected' : 'btn'}
              onClick={() => onSetCheaper(station.id)}
              disabled={!price}
              title={!price ? 'No price available for this fuel type' : undefined}
            >
              Set as cheaper option
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
