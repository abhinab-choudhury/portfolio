import type { CliRenderer } from '@opentui/core'
import { createRoot } from '@opentui/react'
import type { PortfolioContent } from '../content/types.js'
import { App } from './App.js'

export function mountApp(renderer: CliRenderer, content: PortfolioContent, onQuit: () => void) {
  const root = createRoot(renderer)
  root.render(<App content={content} onQuit={onQuit} />)
  return root
}
