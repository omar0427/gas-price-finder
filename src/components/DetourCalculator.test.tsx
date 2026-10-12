import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { DetourCalculator } from './DetourCalculator'
import type { Station } from '../lib/detour'

vi.mock('../lib/routeMatrixClient', () => ({
  getDrivingDistances: vi.fn().mockResolvedValue({ ok: false, reason: 'no Routes API key configured' }),
}))

const userLocation = { lat: 43.019, lng: -83.689 }

const alternative: Station = {
  id: 'alt-1',
  name: 'Convenient Station',
  address: '1 Main St',
  lat: 43.02,
  lng: -83.69,
  prices: { regular: { type: 'regular', pricePerGallon: 4.5, updatedAt: '2026-10-01T00:00:00Z' } },
}

const cheaper: Station = {
  id: 'cheap-1',
  name: 'Cheaper Station',
  address: '2 Main St',
  lat: 43.05,
  lng: -83.72,
  prices: { regular: { type: 'regular', pricePerGallon: 4.0, updatedAt: '2026-10-01T00:00:00Z' } },
}

describe('DetourCalculator', () => {
  it('prompts for station selection when neither is chosen', () => {
    render(
      <DetourCalculator userLocation={userLocation} fuelType="regular" alternativeStation={null} cheaperStation={null} />,
    )
    expect(screen.getByText(/pick a convenient alternative/i)).toBeInTheDocument()
  })

  it('shows a loading state, then falls back to the estimated distance source when live routing is unavailable', async () => {
    render(
      <DetourCalculator
        userLocation={userLocation}
        fuelType="regular"
        alternativeStation={alternative}
        cheaperStation={cheaper}
      />,
    )

    expect(screen.getByText(/checking real driving distance/i)).toBeInTheDocument()

    await waitFor(() => expect(screen.getByText('Straight-line estimate')).toBeInTheDocument())
  })
})
