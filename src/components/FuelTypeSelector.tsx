import { useLayoutEffect, useRef, useState } from 'react'
import type { FuelType } from '../lib/detour'
import { FUEL_OPTIONS, fuelColor } from '../lib/fuelOptions'

interface FuelTypeSelectorProps {
  value: FuelType
  onChange: (fuel: FuelType) => void
}

/** Segmented fuel picker with a colored indicator that slides to the selected grade.
 * The indicator is positioned from the real button geometry, so it still lines up when
 * the control wraps or stretches on small screens. */
export function FuelTypeSelector({ value, onChange }: FuelTypeSelectorProps) {
  const groupRef = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState<{ left: number; top: number; width: number; height: number } | null>(null)

  useLayoutEffect(() => {
    const group = groupRef.current
    if (!group) return
    const measure = () => {
      const active = group.querySelector<HTMLButtonElement>(`[data-fuel="${value}"]`)
      if (!active) return
      setIndicator({ left: active.offsetLeft, top: active.offsetTop, width: active.offsetWidth, height: active.offsetHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(group)
    return () => observer.disconnect()
  }, [value])

  const color = fuelColor(value)

  return (
    <div className="fuel-selector" role="radiogroup" aria-labelledby="fuel-type-label" ref={groupRef} style={{ '--fuel': color } as React.CSSProperties}>
      {indicator && (
        <span
          className="fuel-indicator"
          aria-hidden="true"
          style={{
            transform: `translate(${indicator.left}px, ${indicator.top}px)`,
            width: indicator.width,
            height: indicator.height,
          }}
        />
      )}
      {FUEL_OPTIONS.map((f) => {
        const active = f.value === value
        return (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={active}
            data-fuel={f.value}
            className={`fuel-option ${active ? 'is-active' : ''}`}
            style={{ '--opt': f.color } as React.CSSProperties}
            onClick={() => onChange(f.value)}
          >
            <span className="fuel-grade">{f.grade}</span>
            <span className="fuel-name">{f.label}</span>
          </button>
        )
      })}
    </div>
  )
}
