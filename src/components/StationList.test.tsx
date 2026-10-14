import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StationList } from './StationList'
import type { Station } from '../lib/detour'

const userLocation = { lat: 43.019, lng: -83.689 }

function baseProps(stations: Station[]) {
  return {
    stations,
    userLocation,
    fuelType: 'regular' as const,
    sortMode: 'price' as const,
    alternativeId: null,
    cheaperId: null,
    onSetAlternative: vi.fn(),
    onSetCheaper: vi.fn(),
    onEnterPrice: vi.fn(),
  }
}

describe('StationList price display', () => {
  it('shows a real price with no manual-entry form', () => {
    const stations: Station[] = [
      {
        id: 's1',
        name: 'Real Price Station',
        address: '1 Main St',
        lat: 43.02,
        lng: -83.69,
        prices: { regular: { type: 'regular', pricePerGallon: 4.5, updatedAt: '2026-10-01T00:00:00Z' } },
      },
    ]
    render(<StationList {...baseProps(stations)} />)
    expect(screen.getByText('$4.50')).toBeInTheDocument()
    expect(screen.queryByLabelText(/enter price you observed/i)).not.toBeInTheDocument()
  })

  it('shows an area-average price AND still offers manual-entry override', () => {
    const stations: Station[] = [
      {
        id: 's1',
        name: 'Estimated Station',
        address: '1 Main St',
        lat: 43.02,
        lng: -83.69,
        prices: { regular: { type: 'regular', pricePerGallon: 4.5, updatedAt: '2026-10-01T00:00:00Z', source: 'area-average' } },
      },
    ]
    render(<StationList {...baseProps(stations)} />)
    expect(screen.getByText('$4.50')).toBeInTheDocument()
    expect(screen.getByText(/area average estimate/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/enter price you observed/i)).toBeInTheDocument()
  })

  it('shows only the manual-entry form when there is no price at all', () => {
    const stations: Station[] = [
      { id: 's1', name: 'No Price Station', address: '1 Main St', lat: 43.02, lng: -83.69, prices: {} },
    ]
    render(<StationList {...baseProps(stations)} />)
    expect(screen.getByLabelText(/enter price you observed/i)).toBeInTheDocument()
    expect(screen.queryByText(/^\$/)).not.toBeInTheDocument()
  })

  it('disables "Set as cheaper option" only when there is truly no price', () => {
    const stations: Station[] = [
      { id: 's1', name: 'No Price Station', address: '1 Main St', lat: 43.02, lng: -83.69, prices: {} },
    ]
    render(<StationList {...baseProps(stations)} />)
    expect(screen.getByText('Set as cheaper option')).toBeDisabled()
  })
})
