// A spinner with a message, for while something loads.
export default function LoadingScreen({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}
