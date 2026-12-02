import type { FuelType } from './detour'

/** Display metadata per fuel grade: octane label and the accent color used by the fuel
 * selector, background glow and price animations. */
export const FUEL_OPTIONS: { value: FuelType; label: string; grade: string; color: string }[] = [
  { value: 'regular', label: 'Regular', grade: '87', color: '#f5b041' },
  { value: 'midgrade', label: 'Midgrade', grade: '89', color: '#ff7a59' },
  { value: 'premium', label: 'Premium', grade: '91+', color: '#b48cff' },
  { value: 'diesel', label: 'Diesel', grade: 'DSL', color: '#2fd6b5' },
]

export function fuelColor(fuel: FuelType): string {
  return FUEL_OPTIONS.find((f) => f.value === fuel)?.color ?? '#f5b041'
}
