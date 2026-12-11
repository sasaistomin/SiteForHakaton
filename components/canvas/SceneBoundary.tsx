'use client';

import { Component, type ReactNode } from 'react';

/** Если модель или WebGL не загрузились, ломается только 3D-блок, а не вся страница. */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="pointer-events-auto flex h-full flex-col items-center justify-center gap-4 px-5 text-center">
        <p className="text-ink-soft">3D-модель не завантажилася</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-full border border-ink/20 px-4 py-2 text-sm transition-colors hover:border-ink"
        >
          Оновити сторінку
        </button>
      </div>
    );
  }
}
