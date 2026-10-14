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
        placeholder="Enter price"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="Enter price you observed at this station"
      />
      <button type="submit" className="btn">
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
              {price
                ? ` · ${
                    price.source === 'user-entered'
                      ? 'user-entered price'
                      : price.source === 'gasbuddy'
                        ? `GasBuddy, ${formatRelativeUpdate(price.updatedAt)}`
                        : price.source === 'area-average'
                          ? 'area average estimate, not this station’s real price'
                          : formatRelativeUpdate(price.updatedAt)
                  }`
                : ''}
            </div>
          </div>
          <div className="station-price">
            {price && <span className={price.source === 'area-average' ? 'price-estimate' : undefined}>{formatCurrency(price.pricePerGallon)}</span>}
            {(!price || price.source === 'area-average') && (
              <ManualPriceEntry onSubmit={(p) => onEnterPrice(station.id, p)} />
            )}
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
              title={!price ? 'Enter a price for this station first' : undefined}
            >
              Set as cheaper option
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
