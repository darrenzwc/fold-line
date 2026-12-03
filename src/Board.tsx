import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import { boardLandmarks } from './landmarks'

const Atlas = lazy(() => import('./atlas/Atlas'))
const compactScreen = window.matchMedia('(max-width: 640px)')
function subscribeToWidth(notify: () => void) {
  compactScreen.addEventListener('change', notify)
  return () => compactScreen.removeEventListener('change', notify)
}

function Equation() {
  const [word, setWord] = useState('wax')
  const [showOpeningCaret, setShowOpeningCaret] = useState(true)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (window.matchMedia('(pointer: fine) and (hover: hover)').matches) {
      const field = input.current!
      field.focus({ preventScroll: true })
      field.setSelectionRange(field.value.length, field.value.length)
    }
  }, [])

  return (
    <section className="editor" aria-label="First move">
      <p className="destination">Target <span aria-hidden="true">/</span> lantern</p>
      <div className="equation">
        <span>candle</span>
        <span className="operator" aria-hidden="true">−</span>
        <label className="draft" data-opening-caret={showOpeningCaret}>
          <span className="measure" aria-hidden="true">{word || '\u00a0'}</span>
          <input
            ref={input}
            aria-label="Word to subtract from candle"
            type="text"
            value={word}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            onChange={event => {
              setShowOpeningCaret(false)
              setWord(event.target.value)
            }}
            onPointerDown={() => setShowOpeningCaret(false)}
            onKeyDown={() => setShowOpeningCaret(false)}
            onBlur={() => setShowOpeningCaret(false)}
          />
        </label>
      </div>
      <p className="submit-hint">Enter to submit</p>
    </section>
  )
}

export function Board() {
  const compact = useSyncExternalStore(subscribeToWidth, () => compactScreen.matches)
  const landmarks = useMemo(() => boardLandmarks(compact), [compact])
  const [atlasReady, setAtlasReady] = useState(false)

  return (
    <main className="board" aria-label="Foldline word board">
      <div className="map" aria-hidden="true" data-ready={atlasReady}>
        <Suspense fallback={null}>
          <Atlas landmarks={landmarks} onReadyChange={setAtlasReady} />
        </Suspense>
      </div>

      <header className="board-header">
        <h1>Foldline</h1>
        <button className="quiet-action" type="button" disabled>New pair</button>
      </header>

      <ul className="landmarks" aria-label="Atlas landmarks">
        {landmarks.map(({ name, kind, u, v, diameter }) => (
          <li key={name} className={`landmark landmark--${kind}`} style={{
            left: `${u * 100}%`, top: `${v * 100}%`, '--diameter': `${diameter}px`,
          } as CSSProperties}>
            {!atlasReady && <i className="fallback-mark" aria-hidden="true" />}
            <span>{name}</span>
          </li>
        ))}
      </ul>

      <Equation />

      <footer className="board-footer">
        <button className="quiet-action" type="button" disabled>Undo</button>
        <p className="move">Move <span>01</span></p>
      </footer>
    </main>
  )
}
