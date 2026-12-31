import type { FancytubeApi } from '@shared/api'

declare global {
  interface Window {
    fancytube: FancytubeApi
  }
}

export {}
