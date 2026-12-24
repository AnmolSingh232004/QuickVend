import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: false };

  static getDerivedStateFromError() {
    return { error: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="card max-w-md p-8 text-center">
          <h1 className="text-xl font-bold">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            An unexpected error occurred. Reloading usually fixes it.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              Reload
            </button>
            <a href="/" className="btn btn-secondary">Go home</a>
          </div>
        </div>
      </div>
    );
  }
}
