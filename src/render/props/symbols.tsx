import { memo } from 'react'
import type { Prop } from '@shared/schema'

/**
 * 道具符号库：统一 64×64 视框、2px 线宽、纸片填充。
 * 颜色全部走 CSS 变量（由 Scene 根节点注入），同一符号可随 palette 换色。
 * 只渲染当前场景用到的符号，控制 SVG 节点数。
 */

export type SymbolId = Prop | 'generic'

/** 有专属符号的道具；其余枚举值退回 generic 纸片。 */
export const SYMBOL_PROPS: readonly Prop[] = [
  'piano',
  'desk',
  'chair',
  'window',
  'lamp',
  'letter',
  'phone',
  'books',
  'poster',
  'umbrella',
  'railing',
  'moon',
  'clock',
]

export function symbolFor(prop: Prop): SymbolId {
  return prop === 'rain' ? 'generic' : SYMBOL_PROPS.includes(prop) ? prop : 'generic'
}

const STROKE_PROPS = {
  fill: 'none',
  stroke: 'var(--sp-ink)',
  strokeWidth: 2,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
}

function PianoSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="5" y="6" width="54" height="56" rx="1.5" fill="var(--sp-fill)" />
      <rect x="10" y="11" width="44" height="22" fill="var(--sp-shade)" strokeWidth="1.5" />
      <path d="M23 14h18v12H23z" fill="var(--sp-accent)" strokeWidth="1.5" />
      <path d="M28 17v6M33 17v6M38 17v6" strokeWidth="1.2" opacity=".7" />
      <rect x="10" y="37" width="44" height="10" fill="var(--sp-key)" strokeWidth="1.5" />
      <path
        d="M15 37h2.8v6H15zM22 37h2.8v6H22zM29 37h2.8v6H29zM36 37h2.8v6H36zM43 37h2.8v6H43zM50 37h2.8v6H50z"
        fill="var(--sp-ink)"
        stroke="none"
      />
      <path d="M10 54h44" stroke="var(--sp-shade)" strokeWidth="1.5" />
      <path d="M8 62h48M8 62v-4M56 62v-4" />
    </g>
  )
}

function DeskSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="3" y="16" width="58" height="7" rx="1" fill="var(--sp-fill)" />
      <rect x="8" y="23" width="48" height="19" fill="var(--sp-shade)" strokeWidth="1.5" />
      <path d="M12 30h40M12 36h40" strokeWidth="1.2" opacity=".7" />
      <circle cx="32" cy="27" r="1.8" fill="var(--sp-accent)" stroke="none" />
      <path d="M11 23v37h4V23zM49 23v37h4V23z" fill="var(--sp-fill)" strokeWidth="1.6" />
    </g>
  )
}

function ChairSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="19" y="6" width="26" height="26" rx="2" fill="var(--sp-fill)" />
      <path d="M24 12h16M24 18h16" stroke="var(--sp-shade)" strokeWidth="1.5" />
      <rect x="13" y="32" width="38" height="7" rx="1.5" fill="var(--sp-fill)" />
      <path
        d="M16 39v22h3.6V39zM44.4 39v22H48V39zM21 39v15h2.6V39zM40.4 39v15H43V39z"
        fill="var(--sp-fill)"
        strokeWidth="1.5"
      />
    </g>
  )
}

function WindowSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="7" y="3" width="50" height="58" rx="1.5" fill="var(--sp-shade)" />
      <rect x="12" y="8" width="18" height="22" fill="var(--sp-glow)" strokeWidth="1.5" opacity=".85" />
      <rect x="34" y="8" width="18" height="22" fill="var(--sp-glow)" strokeWidth="1.5" opacity=".85" />
      <rect x="12" y="34" width="18" height="22" fill="var(--sp-glow)" strokeWidth="1.5" opacity=".85" />
      <rect x="34" y="34" width="18" height="22" fill="var(--sp-glow)" strokeWidth="1.5" opacity=".85" />
      <path d="M14 10h10l-6 12h-4z" fill="var(--sp-key)" stroke="none" opacity=".55" />
      <rect x="5" y="60" width="54" height="3.5" rx="1" fill="var(--sp-fill)" strokeWidth="1.2" />
    </g>
  )
}

function LampSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <path d="M22 24h20l14 38H8z" fill="var(--sp-glow)" opacity=".24" stroke="none" />
      <path d="M22 8h20l6 16H16z" fill="var(--sp-accent)" />
      <path d="M31 24v33h2V24z" fill="var(--sp-ink)" stroke="none" />
      <rect x="21" y="56" width="22" height="5" rx="2" fill="var(--sp-fill)" strokeWidth="1.6" />
      <path d="M23 12h18" stroke="var(--sp-key)" strokeWidth="1.5" opacity=".6" />
    </g>
  )
}

function LetterSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="7" y="18" width="50" height="32" rx="1.5" fill="var(--sp-fill)" />
      <path d="M7 18l25 17l25-17" fill="none" strokeWidth="1.8" />
      <path d="M7 50l16-12M57 50L41 38" stroke="var(--sp-shade)" strokeWidth="1.2" />
      <circle cx="47" cy="43" r="4.6" fill="var(--sp-accent)" strokeWidth="1.2" />
    </g>
  )
}

function PhoneSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="19" y="4" width="26" height="56" rx="4.5" fill="var(--sp-fill)" />
      <rect x="22.5" y="11" width="19" height="39" rx="1" fill="var(--sp-glow)" strokeWidth="1.2" opacity=".9" />
      <circle cx="39.5" cy="16" r="3" fill="var(--sp-accent)" stroke="none" />
      <path d="M27.5 21h7M27.5 27h9M27.5 33h5" strokeWidth="1.3" opacity=".55" />
      <path d="M29 54h6" strokeWidth="2" />
    </g>
  )
}

function BooksSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="9" y="44" width="46" height="10" rx="1" fill="var(--sp-accent)" />
      <rect x="12" y="33" width="43" height="10" rx="1" fill="var(--sp-shade)" />
      <rect x="8" y="22" width="44" height="10" rx="1" fill="var(--sp-fill)" />
      <path d="M14 49h30M17 38h30M14 27h24" strokeWidth="1.2" opacity=".6" />
      <path d="M40 22v8l3-2.5l3 2.5v-8" fill="var(--sp-fill)" strokeWidth="1.2" />
    </g>
  )
}

function PosterSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="15" y="5" width="34" height="54" rx="1" fill="var(--sp-fill)" />
      <circle cx="32" cy="10.5" r="2.4" fill="var(--sp-accent)" stroke="none" />
      <path d="M21 20h22M21 26h16" strokeWidth="2.2" opacity=".75" />
      <rect x="21" y="32" width="22" height="14" fill="var(--sp-shade)" strokeWidth="1.2" />
      <path d="M21 51h22M21 55h12" strokeWidth="1.2" opacity=".45" />
    </g>
  )
}

function UmbrellaSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <path
        d="M5 31Q18 7 32 6Q46 7 59 31Q52 25 45.5 30Q39 25 32 31Q25 25 18.5 30Q12 25 5 31Z"
        fill="var(--sp-fill)"
      />
      <path d="M22 12l4 17M42 12l-4 17M12 21l8 9M52 21l-8 9" stroke="var(--sp-shade)" strokeWidth="1.3" opacity=".8" />
      <path d="M32 31v20q0 7-7 6" fill="none" strokeWidth="2.6" />
      <path d="M10 44l-3 6M19 53l-2 4" stroke="var(--sp-accent)" strokeWidth="1.6" opacity=".8" />
    </g>
  )
}

function RailingSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="0" y="18" width="64" height="6" fill="var(--sp-fill)" />
      <rect x="0" y="56" width="64" height="5" fill="var(--sp-shade)" strokeWidth="1.5" />
      <path
        d="M6 24v32h3.2V24zM16.4 24v32h3.2V24zM26.8 24v32h3.2V24zM37.2 24v32h3.2V24zM47.6 24v32h3.2V24zM58 24v32h3.2V24z"
        fill="var(--sp-fill)"
        strokeWidth="1.4"
      />
    </g>
  )
}

function MoonSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <circle cx="32" cy="32" r="29" fill="var(--sp-glow)" opacity=".16" stroke="none" />
      <circle cx="32" cy="32" r="18" fill="var(--sp-key)" strokeWidth="1.6" />
      <circle cx="25" cy="26" r="3.4" fill="var(--sp-shade)" stroke="none" opacity=".65" />
      <circle cx="38" cy="36" r="2.4" fill="var(--sp-shade)" stroke="none" opacity=".5" />
      <circle cx="34" cy="21" r="1.6" fill="var(--sp-shade)" stroke="none" opacity=".5" />
    </g>
  )
}

function ClockSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <circle cx="32" cy="32" r="25" fill="var(--sp-fill)" />
      <circle cx="32" cy="32" r="20" fill="none" stroke="var(--sp-shade)" strokeWidth="1.2" />
      <path d="M32 12v4M32 48v4M12 32h4M48 32h4" strokeWidth="2" />
      <path d="M32 32V19M32 32l10 6" strokeWidth="2.6" />
      <circle cx="32" cy="32" r="2.4" fill="var(--sp-accent)" stroke="none" />
    </g>
  )
}

function GenericSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <path d="M12 8h30l10 10v38H12z" fill="var(--sp-fill)" />
      <path d="M42 8v10h10" fill="var(--sp-shade)" strokeWidth="1.6" />
      <path d="M20 28h24M20 35h24M20 42h16" strokeWidth="1.5" opacity=".5" />
    </g>
  )
}

const SYMBOLS: Partial<Record<SymbolId, () => JSX.Element>> = {
  piano: PianoSymbol,
  desk: DeskSymbol,
  chair: ChairSymbol,
  window: WindowSymbol,
  lamp: LampSymbol,
  letter: LetterSymbol,
  phone: PhoneSymbol,
  books: BooksSymbol,
  poster: PosterSymbol,
  umbrella: UmbrellaSymbol,
  railing: RailingSymbol,
  moon: MoonSymbol,
  clock: ClockSymbol,
  generic: GenericSymbol,
  rain: GenericSymbol,
}

export const PROP_SYMBOL_PREFIX = 'prop-'

interface PropSymbolDefsProps {
  symbols: readonly SymbolId[]
}

/** 把本场景用到的符号放进 <defs>；未用到的道具不占节点。 */
export const PropSymbolDefs = memo(function PropSymbolDefs({ symbols }: PropSymbolDefsProps) {
  return (
    <>
      {symbols.map((id) => {
        const Symbol = SYMBOLS[id] ?? GenericSymbol
        return (
          <symbol key={id} id={`${PROP_SYMBOL_PREFIX}${id}`} viewBox="0 0 64 64">
            <Symbol />
          </symbol>
        )
      })}
    </>
  )
})
