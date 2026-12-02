'use client'

// The raw JSON body for a POST or PUT, like Postman's Body > raw > JSON.
// The text is sent just as it's typed. A warning shows when it isn't valid JSON,
// but it can still be sent, to see the server's 400.
import type { Ref } from 'react'
import type { JsonObject } from '../../types/api'

// What's wrong with the JSON, or '' when it's fine (or empty).
function jsonProblem(text: string): string {
  if (!text.trim()) return ''
  try {
    JSON.parse(text)
    return ''
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

interface BodyEditorProps {
  ref?: Ref<HTMLTextAreaElement>
  body: string
  onBodyChange: (body: string) => void
  example?: JsonObject
}

export default function BodyEditor({ ref, body, onBodyChange, example }: BodyEditorProps) {
  const problem = jsonProblem(body)

  // Tidy the JSON up with 2 spaces, when it's valid.
  function format() {
    if (body.trim() && !problem) onBodyChange(JSON.stringify(JSON.parse(body), null, 2))
  }

  return (
    <div className="body-editor">
      <div className="body-editor-bar">
        <label htmlFor="request-body">
          Body <span className="muted">raw JSON</span>
        </label>
        <div className="body-editor-buttons">
          {example && (
            <button type="button" className="link-button" onClick={() => onBodyChange(JSON.stringify(example, null, 2))}>
              Use an example
            </button>
          )}
          <button type="button" className="link-button" onClick={format} disabled={!body.trim() || Boolean(problem)}>
            Format
          </button>
        </div>
      </div>
      <textarea
        ref={ref}
        id="request-body"
        className="body-input"
        value={body}
        onChange={(event) => onBodyChange(event.target.value)}
        rows={8}
        spellCheck={false}
        placeholder={'{\n  "name": "Sunset"\n}'}
        aria-describedby={problem ? 'request-body-problem' : undefined}
      />
      {problem && (
        <p id="request-body-problem" className="field-hint field-warning">
          This isn&apos;t valid JSON yet ({problem}), so the server will answer 400.
        </p>
      )}
    </div>
  )
}
