// The Color Pallettes logo: four colored corners around a sky blue square, drawn on
// a 5 by 5 grid (each square is 10 units) inside a black rounded square.
// public/favicon.svg is the same drawing, for the browser tab.
export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg className="logo" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="7" fill="#000000" />
      {/* top left */}
      <path d="M17 7h10v20H7V17h10z" fill="#f65d1a" />
      {/* top right */}
      <path d="M37 7h10v10h10v10H37z" fill="#f0af15" />
      {/* middle */}
      <path d="M27 27h10v10H27z" fill="#66cdec" />
      {/* bottom left */}
      <path d="M7 37h20v20H17V47H7z" fill="#6126a0" />
      {/* bottom right */}
      <path d="M37 37h20v10H47v10H37z" fill="#99d537" />
    </svg>
  )
}
