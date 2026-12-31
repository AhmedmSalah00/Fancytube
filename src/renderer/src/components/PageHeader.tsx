import type { JSX } from 'react'

interface PageHeaderProps {
  icon: string
  title: string
  subtitle?: string
  badge?: string
}

export function PageHeader({ icon, title, subtitle, badge }: PageHeaderProps): JSX.Element {
  return (
    <header className="page-header">
      <span className="page-header__icon" aria-hidden="true">
        <img src={icon} alt="" draggable={false} />
      </span>
      <div className="page-header__copy">
        <div className="page-header__title-row">
          <h1>{title}</h1>
          {badge ? <span className="pill pill--amber">{badge}</span> : null}
        </div>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
    </header>
  )
}
