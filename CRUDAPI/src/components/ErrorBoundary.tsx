'use client'

// If something on a page breaks while it renders, this shows a message with a
// "Try again" button instead of a blank screen. It has to be a class: React only
// has error boundaries as class components.
import { Component, type ErrorInfo, type ReactNode } from 'react'
import Alert from './Alert'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('Something on this page broke:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="page page-narrow">
        <Alert type="error" title="Something went wrong on this page">
          {this.state.error.message}
        </Alert>
        <button type="button" className="button" onClick={() => this.setState({ error: null })}>
          Try again
        </button>
      </div>
    )
  }
}
