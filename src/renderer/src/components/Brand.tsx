import type { JSX } from 'react'
import iconUrl from '@assets/fancytube.png'

export type BrandSize = 'sm' | 'md' | 'lg' | 'hero'

interface BrandProps {
  size?: BrandSize
  className?: string
  decorative?: boolean
}

/** The Fancytube lockup: italic serif "Fancy" + play mark + bold "tube". Always LTR. */
export function Brand({ size = 'md', className, decorative = false }: BrandProps): JSX.Element {
  const classes = ['brand', `brand--${size}`, className].filter(Boolean).join(' ')

  return (
    <div
      className={classes}
      dir="ltr"
      aria-label={decorative ? undefined : 'Fancytube'}
      aria-hidden={decorative || undefined}
    >
      <span className="brand__fancy">Fancy</span>
      <img className="brand__icon" src={iconUrl} alt="" draggable={false} />
      <span className="brand__tube">tube</span>
    </div>
  )
}
