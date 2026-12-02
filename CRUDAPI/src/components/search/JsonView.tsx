// The whole response body, pretty printed, like Postman's Pretty view.
export default function JsonView({ value }: { value: unknown }) {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2)

  return (
    <pre className="json-view" tabIndex={0} aria-label="Response body">
      <code>{text || '(empty body)'}</code>
    </pre>
  )
}
