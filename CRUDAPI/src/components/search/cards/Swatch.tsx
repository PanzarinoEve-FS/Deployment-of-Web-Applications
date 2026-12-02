// A square of color. The opacity (0 to 100) shows over a checkerboard, so
// see-through colors look see-through. A value that isn't a hex code shows striped.
import { toHex, toText } from '../../../utils/format'

interface SwatchProps {
  hexcode: unknown
  opacity?: unknown
  size?: 'small' | 'medium' | 'large'
}

export default function Swatch({ hexcode, opacity = 100, size = 'small' }: SwatchProps) {
  const hex = toHex(hexcode)
  const amount = Number(opacity)
  const alpha = Number.isFinite(amount) ? Math.min(Math.max(amount, 0), 100) / 100 : 1
  const label = hex ? `${hex.toUpperCase()}${alpha < 1 ? ` at ${Math.round(alpha * 100)}%` : ''}` : `${toText(hexcode)} isn't a hex code`

  return (
    <span className={`swatch swatch-${size}${hex ? '' : ' swatch-invalid'}`} title={label}>
      {hex && <span className="swatch-color" style={{ backgroundColor: hex, opacity: alpha }} />}
    </span>
  )
}

// A row of small swatches for a pallette's hex codes. A very long list stops at 30.
export function SwatchStrip({ hexcodes, max = 30 }: { hexcodes: unknown[]; max?: number }) {
  const shown = hexcodes.slice(0, max)
  return (
    <div className="swatch-strip" role="img" aria-label={`Hex codes: ${hexcodes.map(toText).join(', ')}`}>
      {shown.map((code, index) => (
        <Swatch key={`${toText(code)}-${index}`} hexcode={code} />
      ))}
      {hexcodes.length > max && <span className="muted">+{hexcodes.length - max}</span>}
    </div>
  )
}
