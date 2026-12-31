import { useEffect, useRef, useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, SkipForward } from 'lucide-react'
import { usePrefersReducedMotion } from '@renderer/hooks/useSystemTheme'
import { useAppStore } from '@renderer/store/appStore'
import { Brand } from './Brand'

type WelcomePhase = 0 | 1 | 2 | 3 | 4

const CHAR_INTERVAL_MS = 34
const PHRASE_HOLD_MS = 920
const STACK_REVEAL_MS = [560, 1060, 1560] as const
const BRAND_HOLD_AFTER_STACK_MS = 3360
const LETS_GO_DELAY_MS = 620

const STACK = [
  { key: 'welcome.stack.fan', tone: 'brand' },
  { key: 'welcome.stack.cy', tone: 'brand' },
  { key: 'welcome.stack.tube', tone: 'plain' }
] as const

export function WelcomeScreen(): JSX.Element {
  const { t } = useTranslation()
  const completeOnboarding = useAppStore((state) => state.completeOnboarding)
  const reducedMotion = usePrefersReducedMotion()

  const [phase, setPhase] = useState<WelcomePhase>(() => (reducedMotion ? 4 : 0))
  const [typed, setTyped] = useState(0)
  const [visibleStack, setVisibleStack] = useState(reducedMotion ? 3 : 0)
  const [showButton, setShowButton] = useState(reducedMotion)
  const [finishing, setFinishing] = useState(false)
  const [failed, setFailed] = useState(false)
  const skippedRef = useRef(false)

  const phrase =
    phase === 0
      ? t('welcome.phrase1')
      : phase === 1
        ? t('welcome.phrase2')
        : phase === 2
          ? t('welcome.phrase3')
          : ''

  // Type each phrase letter by letter, then hold and move to the next phase.
  useEffect(() => {
    if (phase > 2 || phrase.length === 0 || reducedMotion) return

    let index = 0
    let holdTimer: number | undefined

    const interval = window.setInterval(() => {
      index += 1
      setTyped(index)

      if (index >= phrase.length) {
        window.clearInterval(interval)
        holdTimer = window.setTimeout(() => {
          setTyped(0)
          setPhase((previous) => (previous < 3 ? ((previous + 1) as WelcomePhase) : previous))
        }, PHRASE_HOLD_MS)
      }
    }, CHAR_INTERVAL_MS)

    return () => {
      window.clearInterval(interval)
      if (holdTimer !== undefined) window.clearTimeout(holdTimer)
    }
  }, [phase, phrase, reducedMotion])

  // Stacked words rise one at a time when the intro line is reached.
  useEffect(() => {
    if (phase !== 3) return

    const timers: number[] = []

    if (reducedMotion) {
      timers.push(
        window.setTimeout(() => {
          setVisibleStack(3)
          setPhase(4)
        }, 0)
      )
    } else {
      for (const [index, delay] of STACK_REVEAL_MS.entries()) {
        timers.push(window.setTimeout(() => setVisibleStack(index + 1), delay))
      }
      timers.push(window.setTimeout(() => setPhase(4), BRAND_HOLD_AFTER_STACK_MS))
    }

    return () => {
      for (const timer of timers) window.clearTimeout(timer)
    }
  }, [phase, reducedMotion])

  // Final brand reveal, then the call to action fades in.
  useEffect(() => {
    if (phase !== 4) return

    const delay = reducedMotion || skippedRef.current ? 0 : LETS_GO_DELAY_MS
    const timer = window.setTimeout(() => setShowButton(true), delay)
    return () => window.clearTimeout(timer)
  }, [phase, reducedMotion])

  const skip = (): void => {
    skippedRef.current = true
    setPhase(4)
    setShowButton(true)
  }

  const finish = async (): Promise<void> => {
    if (finishing) return
    setFinishing(true)
    setFailed(false)

    try {
      await completeOnboarding()
    } catch {
      setFailed(true)
      setFinishing(false)
    }
  }

  const shownText = phrase.slice(0, Math.min(typed, phrase.length))

  return (
    <div className="welcome">
      <div className="welcome__glow welcome__glow--one" aria-hidden="true" />
      <div className="welcome__glow welcome__glow--two" aria-hidden="true" />

      {phase < 4 ? (
        <button type="button" className="welcome__skip" onClick={skip}>
          <SkipForward size={15} className="rtl-flip" aria-hidden="true" />
          <span>{t('welcome.skip')}</span>
        </button>
      ) : null}

      <section className="welcome__stage" aria-label={t('welcome.stageAria')} aria-live="polite">
        {phase <= 2 ? (
          <p className="welcome__type">
            <span>{shownText}</span>
            <span className="welcome__caret" aria-hidden="true" />
          </p>
        ) : null}

        {phase === 3 ? (
          <div className="welcome__intro">
            <span className="welcome__intro-line">{t('welcome.intro')}</span>
            <div className="welcome__stack" dir="ltr">
              {STACK.map((word, index) => (
                <span
                  key={word.key}
                  className={[
                    'welcome__stack-word',
                    word.tone === 'brand' ? 'welcome__stack-word--brand' : '',
                    index < visibleStack ? 'is-visible' : ''
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {t(word.key)}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {phase === 4 ? (
          <div className="welcome__final">
            <div className="welcome__brand">
              <Brand size="hero" />
            </div>
            {showButton ? (
              <button
                type="button"
                className="welcome__cta"
                onClick={() => void finish()}
                disabled={finishing}
                autoFocus
              >
                <span>{finishing ? t('welcome.finishing') : t('welcome.letsGo')}</span>
                <ArrowRight size={20} className="rtl-flip" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      {failed ? (
        <p className="welcome__error" role="alert">
          {t('welcome.error')}
        </p>
      ) : null}
    </div>
  )
}
