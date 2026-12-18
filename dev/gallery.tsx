import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { Scene } from '../src/render/Scene'
import type { Cast, Location, Mood, Palette, Prop, SceneSpec, Silhouette, Time } from '../shared/schema'
import { LOCATIONS, MOODS, PALETTES, PROPS, SILHOUETTES, TIMES } from '../shared/schema'
import { SILHOUETTE_FACES, PLAYER_PATH, PLAYER_SHADOW, PLAYER_HIGHLIGHT, PLAYER_DETAILS } from '../src/render/silhouettes'
import { PropSymbolDefs, symbolFor } from '../src/render/props/symbols'
import { figureFor } from '../src/render/silhouettes'
import type { Costume } from '../src/render/silhouettes'
import '../src/styles/tokens.css'
document.documentElement.dataset.theme = 'theatre'
import '../src/styles/fonts.css'

const CAST: Cast = [
  { id: 'a', name: '周野', role: '对手', identity: '', desire: '', secret: '', voice: '', silhouette: 'tall', color: '#7f8f7a' },
  { id: 'b', name: '陈望', role: '镜像', identity: '', desire: '', secret: '', voice: '', silhouette: 'sharp', color: '#a8764f' },
  { id: 'c', name: '秦姨', role: '见证者', identity: '', desire: '', secret: '', voice: '', silhouette: 'soft', color: '#a08a84' },
]

const INK = '#05090f'

function Figure({ s, facing, color, costume = 'modern' }: { s: Silhouette; facing: 'front' | 'back'; color: string; costume?: Costume }) {
  const f = figureFor(costume, s, facing)
  return (
    <svg viewBox="0 0 160 320" style={{ width: '100%', height: '100%', background: '#2a2622' }}>
      <g transform="translate(10 10)">
        <path d={f.path} fill={color} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        {f.accent !== '' && <path d={f.accent} fill="#d9b16e" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />}
        <path d={f.shadows} fill={INK} opacity=".26" />
        <path d={f.highlights} fill="#fff" opacity=".15" />
        <path d={f.details} fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity=".6" />
        {facing === 'front' && <path d={SILHOUETTE_FACES[s]} fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" opacity=".82" />}
      </g>
    </svg>
  )
}

function Player() {
  return (
    <svg viewBox="0 0 220 280" style={{ width: '100%', height: '100%', background: '#2a2622' }}>
      <g transform="translate(10 10)">
        <path d={PLAYER_PATH} fill="#1a2433" stroke="#8fb1c2" strokeWidth="3.4" strokeLinejoin="round" />
        <path d={PLAYER_SHADOW} fill={INK} opacity=".34" />
        <path d={PLAYER_HIGHLIGHT} fill="#8fb1c2" opacity=".2" />
        <path d={PLAYER_DETAILS} fill="none" stroke="#8fb1c2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity=".5" />
      </g>
    </svg>
  )
}

function Props() {
  return (
    <svg viewBox="0 0 800 340" style={{ width: '100%', background: '#2a2622', ['--sp-fill' as string]: '#e6e8df', ['--sp-shade' as string]: '#8fa7ae', ['--sp-ink' as string]: '#05090f', ['--sp-accent' as string]: '#d9b16e', ['--sp-key' as string]: '#f5f1e4', ['--sp-glow' as string]: '#ffd8a6' }}>
      <defs><PropSymbolDefs symbols={PROPS.map(symbolFor)} /></defs>
      {PROPS.map((p, i) => {
        const x = 50 + (i % 10) * 78
        const y = 80 + Math.floor(i / 10) * 150
        return (
          <g key={p}>
            <use href={`#prop-${symbolFor(p)}`} x={x - 40} y={y - 40} width={80} height={80} />
            <text x={x} y={y + 58} textAnchor="middle" fontSize="11" fill="#f2efe6">{p}</text>
          </g>
        )
      })}
    </svg>
  )
}

function spec(location: Location, palette: Palette, time: Time, mood: Mood, props: Prop[]): SceneSpec {
  return { theme: 'theatre', palette, location, time, props, mood, focus: '预览' }
}

function Gallery() {
  const [mode, setMode] = useState<'all' | 'figs' | 'presets' | 'palettes' | 'props'>('all')
  const q = new URLSearchParams(location.search)
  const only = q.get('only')
  const show = (k: string) => (only ? only === k : mode === 'all' || mode === k)
  return (
    <div>
      <div style={{ padding: '10px 12px', display: 'flex', gap: 8 }}>
        {(['all', 'figs', 'presets', 'palettes', 'props'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} style={{ background: mode === m ? '#c86a2b' : '#2a2622', color: '#f2efe6', border: 0, padding: '4px 10px', cursor: 'pointer' }}>{m}</button>
        ))}
      </div>
      {show('figs') && (<>
        <h2>剪影 · 正面</h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {SILHOUETTES.map((s, i) => <div key={s} style={{ height: 420 }}><Figure s={s} facing="front" color={CAST[i % 3].color} /></div>)}
        </div>
        <h2>剪影 · 背面</h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
          {SILHOUETTES.map((s, i) => <div key={s} style={{ height: 420 }}><Figure s={s} facing="back" color={CAST[i % 3].color} /></div>)}
          <div style={{ height: 420 }}><Player /></div>
        </div>
        <h2>剪影 · 古装正面</h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {SILHOUETTES.map((s, i) => <div key={s} style={{ height: 420 }}><Figure s={s} facing="front" color={CAST[i % 3].color} costume="ancient" /></div>)}
        </div>
        <h2>剪影 · 古装背面</h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {SILHOUETTES.map((s, i) => <div key={s} style={{ height: 420 }}><Figure s={s} facing="back" color={CAST[i % 3].color} costume="ancient" /></div>)}
        </div>
      </>)}
      {show('props') && (<><h2>道具 20</h2><Props /></>)}
      {show('presets') && (<>
        <h2>地点 14 · cold / night / calm · 有说话人</h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          {LOCATIONS.map((loc, i) => (
            <div className="cell" key={loc}>
              <span className="label">{loc}</span>
              <Scene spec={spec(loc, (['cold', 'warm', 'noir', 'pastel', 'neon'] as const)[i % 5], (['night', 'dusk', 'day', 'rain', 'dawn'] as const)[i % 5], 'calm', [])} cast={CAST} speakerId={i % 3 === 0 ? null : CAST[i % 3].id} playerPresent={i % 3 === 0} variantSeed={1000 + i * 77} />
            </div>
          ))}
        </div>
      </>)}
      {show('palettes') && (<>
        <h2>调色 × 时间（classroom）</h2>
        {PALETTES.map((pal) => (
          <div className="grid" key={pal} style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: 10 }}>
            {TIMES.map((t, i) => (
              <div className="cell" key={t}>
                <span className="label">{pal} / {t}</span>
                <Scene spec={spec('classroom', pal, t, MOODS[i % 5], ['desk', 'clock'])} cast={CAST} speakerId={CAST[1].id} variantSeed={42 + i} />
              </div>
            ))}
          </div>
        ))}
      </>)}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Gallery />)
