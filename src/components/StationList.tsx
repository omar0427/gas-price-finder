import { useState } from 'react'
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
  cheapestId?: string | null
  closestId?: string | null
  onSetAlternative: (id: string) => void
  onSetCheaper: (id: string) => void
  onEnterPrice: (stationId: string, price: number) => void
}

function ManualPriceEntry({ onSubmit }: { onSubmit: (price: number) => void }) {
  const [value, setValue] = useState('')
  return (
    <form
      className="manual-price-form"
      onSubmit={(e) => {
        e.preventDefault()
        const price = Number(value)
        if (Number.isFinite(price) && price > 0) onSubmit(price)
      }}
    >
      <input
        type="number"
        step="0.01"
        min="0"
        placeholder="0.00"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="Enter price you observed at this station"
      />
      <button type="submit" className="btn btn-small">
        Save
      </button>
    </form>
  )
}

export function StationList({
  stations,
  userLocation,
  fuelType,
  sortMode,
  alternativeId,
  cheaperId,
  cheapestId = null,
  closestId = null,
  onSetAlternative,
  onSetCheaper,
  onEnterPrice,
}: StationListProps) {
  const rows = stations
    .map((station) => ({
      station,
      distance: haversineDistanceMiles(userLocation, station),
      price: station.prices[fuelType],
    }))
    .sort((a, b) => {
      // Stations showing only an area-average estimate (no real price of their own) always
      // go after stations with a real price, in either sort mode.
      const aEstimate = a.price?.source === 'area-average' ? 1 : 0
      const bEstimate = b.price?.source === 'area-average' ? 1 : 0
      if (aEstimate !== bEstimate) return aEstimate - bEstimate
      if (sortMode === 'distance') return a.distance - b.distance
      // price sort: stations with no price for this fuel type sort last
      if (!a.price && !b.price) return a.distance - b.distance
      if (!a.price) return 1
      if (!b.price) return -1
      return a.price.pricePerGallon - b.price.pricePerGallon
    })

  if (rows.length === 0) {
    return <p className="list-empty">No stations to show yet.</p>
  }

  return (
    <ol className="station-list" aria-label="Gas stations">
      {rows.map(({ station, distance, price }, index) => {
        const isA = alternativeId === station.id
        const isB = cheaperId === station.id
        return (
          <li key={station.id} className={`station-row ${isA ? 'is-a' : ''} ${isB ? 'is-b' : ''}`}>
            <span className="station-rank" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <div className="station-main">
              <div className="station-name">
                {station.name}
                {station.id === cheapestId && <span className="tag tag-good">Cheapest</span>}
                {station.id === closestId && <span className="tag tag-near">Closest</span>}
                {isA && <span className="tag tag-a">A</span>}
                {isB && <span className="tag tag-b">B</span>}
              </div>
              <div className="station-address">{station.address}</div>
              <div className="station-meta">
                <span>{formatMiles(distance)} away</span>
                {price && (
                  <span className={price.source === 'area-average' ? 'meta-warn' : undefined}>
                    {price.source === 'user-entered'
                      ? 'user-entered price'
                      : price.source === 'gasbuddy'
                        ? `GasBuddy, ${formatRelativeUpdate(price.updatedAt)}`
                        : price.source === 'area-average'
                          ? 'area average estimate, not this station’s real price'
                          : formatRelativeUpdate(price.updatedAt)}
                  </span>
                )}
              </div>
            </div>
            <div className="station-price">
              {price ? (
                <span key={fuelType} className={price.source === 'area-average' ? 'price-value price-estimate' : 'price-value'}>
                  {formatCurrency(price.pricePerGallon)}
                  <small>/gal</small>
                </span>
              ) : (
                <span className="price-missing">Price unavailable</span>
              )}
              {(!price || price.source === 'area-average') && <ManualPriceEntry onSubmit={(p) => onEnterPrice(station.id, p)} />}
            </div>
            <div className="station-actions">
              <button
                type="button"
                className={`btn btn-small btn-slot-a ${isA ? 'is-active' : ''}`}
                aria-pressed={isA}
                onClick={() => onSetAlternative(station.id)}
              >
                Set as A (nearby)
              </button>
              <button
                type="button"
                className={`btn btn-small btn-slot-b ${isB ? 'is-active' : ''}`}
                aria-pressed={isB}
                onClick={() => onSetCheaper(station.id)}
                disabled={!price}
                title={!price ? 'Enter a price for this station first' : undefined}
              >
                Set as B (cheaper)
              </button>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
