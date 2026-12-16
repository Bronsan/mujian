import { memo } from 'react'
import type { Prop } from '@shared/schema'

/**
 * 道具符号库：统一 64×64 视框、1.6px 线宽、纸片填充。
 * 颜色全部走 CSS 变量（由 Scene 根节点注入），同一符号可随 palette 换色。
 * 只渲染当前场景用到的符号，控制 SVG 节点数；多段几何尽量合并进单条 path。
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
  strokeWidth: 1.6,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
}

function PianoSymbol() {
  return (
    <g {...STROKE_PROPS}>
      {/* 琴身与顶盖 */}
      <path d="M6 12Q32 4 58 12V56H6Z" fill="var(--sp-shade)" />
      <path d="M10 15Q32 9 54 15V34H10Z" fill="var(--sp-fill)" />
      <path d="M22 18Q32 12 42 18V30H22Z" fill="var(--sp-accent)" opacity=".9" />
      <path d="M27 20v6M32 19v7M37 20v6" strokeWidth="0.68" opacity=".65" />
      {/* 键盘、黑键与琴腿 */}
      <rect x="10" y="36" width="44" height="10" rx="1" fill="var(--sp-key)" />
      <path
        d="M15 36h2.6v5.6H15zM21.5 36H24v5.6h-2.5zM28 36h2.6v5.6H28zM34.5 36H37v5.6h-2.5zM41 36h2.6v5.6H41zM47.5 36H50v5.6h-2.5z"
        fill="var(--sp-ink)"
        stroke="none"
      />
      <path d="M12 56V62M52 56V62M24 49H40M29 52V58M35 52V58" />
      <path d="M10 50H54" stroke="var(--sp-shade)" strokeWidth="0.74" opacity=".8" />
    </g>
  )
}

function DeskSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="3" y="14" width="58" height="7" rx="1" fill="var(--sp-fill)" />
      <path d="M3 14H61V17H3Z" fill="var(--sp-key)" opacity=".55" stroke="none" />
      <rect x="8" y="21" width="48" height="19" fill="var(--sp-shade)" />
      <path d="M8 21H56V27H8Z" fill="var(--sp-fill)" opacity=".45" stroke="none" />
      <path d="M12 30h16M36 30h16M12 35h16M36 35h16" strokeWidth="0.74" opacity=".6" />
      <circle cx="32" cy="26" r="1.8" fill="var(--sp-accent)" stroke="none" />
      <path d="M11 21V60H15V21ZM49 21V60H53V21Z" fill="var(--sp-fill)" strokeWidth="0.87" />
      <path d="M15 56H49" strokeWidth="0.74" opacity=".35" />
    </g>
  )
}

function ChairSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <path d="M20 6Q32 4 44 6V33H20Z" fill="var(--sp-fill)" />
      <path d="M24 11Q32 10 40 11M24 17Q32 16 40 17M24 23Q32 22 40 23" stroke="var(--sp-shade)" strokeWidth="0.81" />
      <rect x="12" y="33" width="40" height="7" rx="1.5" fill="var(--sp-fill)" />
      <path d="M12 33H52V36H12Z" fill="var(--sp-key)" opacity=".5" stroke="none" />
      <path d="M16 40V62H19.8V40ZM44.2 40V62H48V40ZM21.5 40V54H24.2V40ZM39.8 40V54H42.5V40Z" fill="var(--sp-fill)" strokeWidth="0.87" />
    </g>
  )
}

function WindowSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="6" y="3" width="52" height="58" rx="1.5" fill="var(--sp-shade)" />
      <path d="M11 8h19v23H11zM34 8h19v23H34zM11 35h19v21H11zM34 35h19v21H34z" fill="var(--sp-glow)" opacity=".55" />
      <path d="M11 8h19v23H11zM34 8h19v23H34z" fill="var(--sp-glow)" opacity=".25" />
      <path d="M15 10l11 19H15zM38 10l11 19H38z" fill="var(--sp-key)" opacity=".38" stroke="none" />
      <path d="M10 8Q14 28 10 44M54 8Q50 28 54 44" stroke="var(--sp-fill)" strokeWidth="1.36" opacity=".65" />
      <rect x="4" y="59" width="56" height="4" rx="1" fill="var(--sp-fill)" strokeWidth="0.74" />
    </g>
  )
}

function LampSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <path d="M22 22H42L58 60H6Z" fill="var(--sp-glow)" opacity=".22" stroke="none" />
      <path d="M21 7H43L50 23H14Z" fill="var(--sp-accent)" />
      <path d="M23 10H41" stroke="var(--sp-key)" strokeWidth="0.93" opacity=".55" />
      <path d="M31 23V56H33V23Z" fill="var(--sp-ink)" stroke="none" />
      <rect x="20" y="56" width="24" height="5" rx="2" fill="var(--sp-fill)" strokeWidth="0.87" />
      <path d="M26 54Q32 60 38 54" strokeWidth="0.74" opacity=".45" />
    </g>
  )
}

function LetterSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="6" y="17" width="52" height="33" rx="1.5" fill="var(--sp-fill)" />
      <path d="M7 18L32 36L57 18" fill="none" strokeWidth="0.99" />
      <path d="M7 49L23 37M57 49L41 37" stroke="var(--sp-shade)" strokeWidth="0.74" />
      <path d="M40 17H58V27Z" fill="var(--sp-shade)" opacity=".55" />
      <circle cx="47" cy="42" r="4.6" fill="var(--sp-accent)" strokeWidth="0.74" />
      <path d="M45 42h4M47 40v4" stroke="var(--sp-key)" strokeWidth="0.62" opacity=".7" />
    </g>
  )
}

function PhoneSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="19" y="3" width="26" height="58" rx="4.5" fill="var(--sp-fill)" />
      <rect x="22" y="10" width="20" height="40" rx="1.5" fill="var(--sp-glow)" opacity=".6" />
      <rect x="22" y="10" width="20" height="40" rx="1.5" fill="none" strokeWidth="0.62" opacity=".5" />
      <path d="M29 6H35" strokeWidth="0.99" opacity=".6" />
      <path d="M26 17h9M26 23h12M26 29h7M26 36h11" strokeWidth="0.74" opacity=".55" />
      <circle cx="39" cy="15" r="2.4" fill="var(--sp-accent)" stroke="none" />
      <path d="M30 54H34" strokeWidth="1.12" opacity=".7" />
    </g>
  )
}

function BooksSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="8" y="43" width="48" height="11" rx="1.2" fill="var(--sp-accent)" />
      <rect x="11" y="32" width="44" height="11" rx="1.2" fill="var(--sp-shade)" />
      <rect x="7" y="21" width="46" height="11" rx="1.2" fill="var(--sp-fill)" />
      <path d="M13 48h34M16 37h30M13 26h24" strokeWidth="0.74" opacity=".6" />
      <path d="M42 21v8l3-2.5l3 2.5v-8" fill="var(--sp-fill)" strokeWidth="0.68" />
      <path d="M8 43H56V45H8ZM11 32H55V34H11Z" fill="var(--sp-key)" opacity=".35" stroke="none" />
    </g>
  )
}

function PosterSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="14" y="4" width="36" height="56" rx="1" fill="var(--sp-fill)" />
      <path d="M14 12H50V13.5H14Z" fill="var(--sp-shade)" stroke="none" opacity=".7" />
      <circle cx="32" cy="9" r="2.4" fill="var(--sp-accent)" stroke="none" />
      <path d="M20 20H44V30H20Z" fill="var(--sp-shade)" opacity=".85" />
      <path d="M24 25l5-4l4 3l3-2l4 4" strokeWidth="0.74" opacity=".75" />
      <path d="M20 36h24M20 41h17M20 51h24M20 55h13" strokeWidth="0.87" opacity=".55" />
      <path d="M14 4L22 4L14 12Z" fill="var(--sp-shade)" stroke="none" opacity=".5" />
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
      <path d="M32 6Q20 18 18.5 30M32 6Q44 18 45.5 30M32 6V31" stroke="var(--sp-shade)" strokeWidth="0.74" opacity=".7" />
      <path d="M32 31v20q0 7-7 6" fill="none" strokeWidth="1.36" />
      <path d="M10 44l-3 6M19 53l-2 4" stroke="var(--sp-accent)" strokeWidth="0.93" opacity=".8" />
    </g>
  )
}

function RailingSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <rect x="0" y="16" width="64" height="6" fill="var(--sp-fill)" />
      <path d="M0 16H64V18.5H0Z" fill="var(--sp-key)" opacity=".4" stroke="none" />
      <rect x="0" y="55" width="64" height="5" fill="var(--sp-shade)" strokeWidth="0.81" />
      <path
        d="M6 22v33h3.2V22zM16.4 22v33h3.2V22zM26.8 22v33h3.2V22zM37.2 22v33h3.2V22zM47.6 22v33h3.2V22zM58 22v33h3.2V22z"
        fill="var(--sp-fill)"
        strokeWidth="0.74"
      />
      <path d="M6 26h52" strokeWidth="0.87" opacity=".5" />
    </g>
  )
}

function MoonSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <circle cx="32" cy="32" r="30" fill="var(--sp-glow)" opacity=".14" stroke="none" />
      <path d="M32 13a19 19 0 1 0 0 38a19 19 0 1 0 0-38Z" fill="var(--sp-key)" strokeWidth="0.87" />
      <path d="M37 13a19 19 0 0 1 0 38a23 23 0 0 0 0-38Z" fill="var(--sp-shade)" opacity=".45" stroke="none" />
      <path d="M24 25a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4ZM29 37a2.2 2.2 0 1 0 0 4.4a2.2 2.2 0 1 0 0-4.4Z" fill="var(--sp-shade)" opacity=".55" stroke="none" />
    </g>
  )
}

function ClockSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <circle cx="32" cy="32" r="26" fill="var(--sp-fill)" />
      <circle cx="32" cy="32" r="21" fill="none" stroke="var(--sp-shade)" strokeWidth="0.74" />
      <path d="M32 11v4M32 49v4M11 32h4M49 32h4M17 17l3 3M47 17l-3 3M17 47l3-3M47 47l-3-3" strokeWidth="1.12" />
      <path d="M32 32V19M32 32l10 6" strokeWidth="1.49" />
      <circle cx="32" cy="32" r="2.4" fill="var(--sp-accent)" stroke="none" />
    </g>
  )
}

function GenericSymbol() {
  return (
    <g {...STROKE_PROPS}>
      <path d="M12 8h30l10 10v38H12z" fill="var(--sp-fill)" />
      <path d="M42 8v10h10" fill="var(--sp-shade)" strokeWidth="0.87" />
      <path d="M20 28h24M20 35h24M20 42h16" strokeWidth="0.87" opacity=".5" />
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
