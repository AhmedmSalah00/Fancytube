import { useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Film, ListVideo, Music2, UserRound } from 'lucide-react'
import type { MediaCard as MediaCardModel } from '@shared/providers/types'

interface MediaCardProps {
  card: MediaCardModel
  onOpen: (card: MediaCardModel) => void
  onDownload: (card: MediaCardModel) => void
}

function fallbackIcon(card: MediaCardModel): JSX.Element {
  if (card.kind === 'channel') return <UserRound size={34} aria-hidden="true" />
  if (card.kind === 'playlist') return <ListVideo size={34} aria-hidden="true" />
  return card.provider === 'youtube-music' ? (
    <Music2 size={34} aria-hidden="true" />
  ) : (
    <Film size={34} aria-hidden="true" />
  )
}

/**
 * One native search result. Clicking the card opens it in the built-in
 * browser; video cards also carry a download button beside the thumbnail.
 */
export function MediaCard({ card, onOpen, onDownload }: MediaCardProps): JSX.Element {
  const { t } = useTranslation()
  const [imageFailed, setImageFailed] = useState(false)
  const showImage = Boolean(card.thumbnail) && !imageFailed
  const isMusic = card.provider === 'youtube-music'

  return (
    <article className={`media-card media-card--${card.kind}`}>
      <button
        type="button"
        className="media-card__main"
        onClick={() => onOpen(card)}
        title={card.title}
      >
        <span className="media-card__media">
          <span className="media-card__thumb">
            {showImage ? (
              <img
                src={card.thumbnail ?? undefined}
                alt=""
                loading="lazy"
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <span className="media-card__fallback" aria-hidden="true">
                {fallbackIcon(card)}
              </span>
            )}
          </span>

          {card.badge ? (
            <span className="media-card__badge">{card.badge}</span>
          ) : card.kind === 'playlist' ? (
            <span className="media-card__badge media-card__badge--kind">
              {t('search.kindPlaylist')}
            </span>
          ) : null}
        </span>

        <span className="media-card__body">
          <span className="media-card__title">{card.title}</span>
          {card.author ? <span className="media-card__author">{card.author}</span> : null}
          {card.meta ? <span className="media-card__meta">{card.meta}</span> : null}

          <span className="media-card__chips">
            <span className={`media-card__chip ${isMusic ? 'media-card__chip--music' : ''}`}>
              {isMusic ? t('search.providerMusic') : t('search.providerYoutube')}
            </span>
            {card.kind === 'playlist' ? (
              <span className="media-card__chip media-card__chip--kind">
                {t('search.kindPlaylist')}
              </span>
            ) : null}
            {card.kind === 'channel' ? (
              <span className="media-card__chip media-card__chip--kind">
                {t('search.kindChannel')}
              </span>
            ) : null}
          </span>
        </span>
      </button>

      {card.kind === 'video' ? (
        <button
          type="button"
          className="media-card__download"
          onClick={() => onDownload(card)}
          aria-label={t('search.downloadAria', { title: card.title })}
          title={t('search.downloadAria', { title: card.title })}
        >
          <Download size={17} strokeWidth={2.4} aria-hidden="true" />
        </button>
      ) : null}
    </article>
  )
}
