import { create } from 'zustand'
import type {
  Act,
  ActRequest,
  Brief,
  Cast,
  Effect,
  Ending,
  EndingRequest,
  EndingSkeleton,
  Outline,
  PathEntry,
  StateMap,
  Story,
  TraceEntry,
} from '@shared/schema'
import { Story as StorySchema } from '@shared/schema'
import { INITIAL_STATE, PREMISE_MAX, SESSION_DEBOUNCE, TIMING, TONES, TRACE_EXCERPT_MAX, TRACE_MAX } from '@shared/constants'
import type { Tone } from '@shared/constants'
import { applyEffects, visibleChoices } from '@/engine/state'
import { resolveEnding } from '@/engine/endings'
import { buildFallbackEnding } from '@/engine/fallback'
import { DEFAULT_SEED_ID, isSeedId, loadSeed, matchSeedByGenre, matchSeedByPremise } from '@/lib/seed'
import type { SeedId } from '@/lib/seed'
import { COPY } from '@/lib/copy'
import { isStaticDemo } from '@/lib/static-mode'
import { readLaunchParams } from '@/lib/params'
import type { LaunchParams } from '@/lib/params'
import { buildSession, clearStoredSession, loadStoredSession, SESSION_PHASES, writeStoredSession } from '@/lib/session'
import type { SavedSession } from '@/lib/session'
import { applyTheme, isThemeId, readSettings, writeSettings } from '@/lib/settings'
import type { ThemeId } from '@/lib/settings'
import { readLocal, STORAGE_KEYS } from '@/lib/storage'
import { summarizeRawOutput } from '@/lib/trace'
import { ApiError, streamStage } from '@/net/client'
import type { StageBodies, StageData, StageMeta, StageName } from '@/net/client'
import { buildPreviousSummary } from '@/net/pipeline'

export type PlayerPhase = 'home' | 'rehearsal' | 'stage' | 'interlude' | 'ending'
export type RehearsalStageKey = 'brief' | 'cast' | 'outline' | 'act1'

export interface AppError {
  code: string
  message: string
  detail?: string[]
  retryAfterSeconds?: number
}

export interface RehearsalState {
  status: 'running' | 'error'
  stage: RehearsalStageKey
  brief: Brief | null
  cast: Cast | null
  outline: Outline | null
  error: AppError | null
}

export interface InterludeState {
  status: 'running' | 'error'
  error: AppError | null
  /** 模型原始输出末尾（截断保存），用于幕间实时轨迹 */
  draft: string
}

export interface StoryStore {
  phase: PlayerPhase
  premise: string
  tone: Tone
  /** 始终非空：首页时是种子占位，进入舞台后是当前剧目 */
  story: Story
  seedEndings: Ending[]
  actIndex: 1 | 2 | 3
  beatIndex: number
  state: StateMap
  path: PathEntry[]
  ending: Ending | null
  /** 已做出选择、等待结算动画（390ms）期间为 true，防止连点 */
  choosing: boolean
  /** 第三幕选择后正在请求结局（显示「落幕中」幕布） */
  endingPending: boolean
  rehearsal: RehearsalState | null
  interlude: InterludeState | null
  notice: string | null
  /** 本地存档（interlude.session.v1）中的上一场；首页据此显示「继续上一场 / 重看结局」 */
  saved: SavedSession | null
  /** 启动时读到旧版本或损坏的存档并已丢弃 */
  sessionDiscarded: boolean
  /** 导演视图（右侧抽屉）是否打开 */
  directorOpen: boolean
  /** 导演轨迹：每次生成的阶段、耗时、重试与原始输出摘要（按时间先后） */
  trace: TraceEntry[]
  /** 当前皮肤（本机偏好，不属于存档）：纸剧场 / 旧报纸 */
  theme: ThemeId

  setPremise: (value: string) => void
  setTone: (tone: Tone) => void
  setTheme: (theme: ThemeId) => void
  start: (premise: string, tone: Tone) => Promise<void>
  retryStage: () => Promise<void>
  cancelRehearsal: () => void
  /** 直接进入种子剧目（缺省《夜半琴声》） */
  useSeed: (seedId?: SeedId) => void
  /** 生成失败后的降级出口：按 genre（或前提关键词）挑种子，切过去并轻提示 */
  useSeedFallback: (seedId?: SeedId) => void
  advanceBeat: () => void
  choose: (choiceId: string) => void
  retryAct: () => Promise<void>
  resume: () => void
  restart: () => void
  reset: () => void
  notify: (text: string) => void
  clearNotice: () => void
  toggleDirector: (open?: boolean) => void
}

const initialLaunch: LaunchParams =
  typeof window !== 'undefined' ? readLaunchParams(window.location.search) : { demo: false }
const initialSeed = loadSeed(initialLaunch.demo && initialLaunch.seed ? initialLaunch.seed : DEFAULT_SEED_ID)
const initialSession =
  typeof window !== 'undefined' ? loadStoredSession() : { session: null, discarded: false }
const initialTheme: ThemeId = typeof window !== 'undefined' ? readSettings().theme : 'theatre'

export const REHEARSAL_STAGE_ORDER: readonly RehearsalStageKey[] = ['brief', 'cast', 'outline', 'act1']

/** 当前运行代次：任何取消/重开都会递增，迟到的异步结果据此丢弃 */
let epoch = 0
let interludeSeq = 0
let activeAbort: AbortController | null = null
let noticeTimer: ReturnType<typeof setTimeout> | null = null
let settleTimer: ReturnType<typeof setTimeout> | null = null
/** 排练当前这一轮连续失败次数：错误态里「重试」再失败一次（共 2 次）即自动切种子 */
let rehearsalFailures = 0
/** 幕间失败次数：错误态里「重试」再失败（或断网）即自动切种子，从第一幕重演 */
let interludeFailures = 0

/** 浏览器明确报告离线（navigator.onLine === false）时视为断网 → 演示模式 / 自动切种子。 */
function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

function freshState(): StateMap {
  return { ...INITIAL_STATE }
}

function effectsToRecord(effects: readonly Effect[]): PathEntry['effects'] {
  const record: PathEntry['effects'] = {}
  for (const effect of effects) {
    record[effect.key] = (record[effect.key] ?? 0) + effect.delta
  }
  return record
}

function newStoryId(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return `story-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, ms))
  })
}

function beginRun(): { token: number; controller: AbortController } {
  epoch += 1
  if (activeAbort) activeAbort.abort()
  const controller = new AbortController()
  activeAbort = controller
  return { token: epoch, controller }
}

/** 取消一切在途请求与延时回调 */
function cancelPending(): void {
  epoch += 1
  interludeSeq += 1
  if (activeAbort) {
    activeAbort.abort()
    activeAbort = null
  }
  if (settleTimer !== null) {
    clearTimeout(settleTimer)
    settleTimer = null
  }
  if (noticeTimer !== null) {
    clearTimeout(noticeTimer)
    noticeTimer = null
  }
}

function authHeaders(): Record<string, string> | undefined {
  const key = readLocal(STORAGE_KEYS.llmKey)?.trim()
  return key ? { 'x-llm-key': key } : undefined
}

function toAppError(error: unknown): AppError {
  if (error instanceof ApiError) {
    return {
      code: error.code,
      message: error.message,
      ...(error.detail.length > 0 ? { detail: error.detail } : {}),
      ...(error.retryAfterSeconds !== undefined ? { retryAfterSeconds: error.retryAfterSeconds } : {}),
    }
  }
  if (error instanceof Error) return { code: 'UNKNOWN', message: error.message || COPY.errors.unknown }
  return { code: 'UNKNOWN', message: COPY.errors.unknown }
}

interface StageResult<S extends StageName> {
  data: StageData[S]
  meta: StageMeta
  /** 模型原始流式输出的开头（清洗截断后的摘要，写入导演轨迹） */
  excerpt: string
}

/** 原始输出最多采集的字符数（留出空白折叠的余量） */
const RAW_CAPTURE_MAX = TRACE_EXCERPT_MAX * 2

/** 调用单个故事端点；429 时轻提示并在等待后自动重试一次。同时截取原始流式输出用于导演轨迹。 */
async function callStage<S extends StageName>(
  stage: S,
  body: StageBodies[S],
  options: { signal: AbortSignal; onDelta?: (text: string) => void },
): Promise<StageResult<S>> {
  let raw = ''
  const run = () =>
    streamStage(stage, body, {
      headers: authHeaders(),
      signal: options.signal,
      onDelta: (text) => {
        if (raw.length < RAW_CAPTURE_MAX) raw += text.slice(0, RAW_CAPTURE_MAX - raw.length)
        options.onDelta?.(text)
      },
    })
  const finish = (result: { data: StageData[S]; meta: StageMeta }): StageResult<S> => ({
    data: result.data,
    meta: result.meta,
    excerpt: summarizeRawOutput(raw),
  })
  try {
    return finish(await run())
  } catch (error) {
    if (error instanceof ApiError && error.code === 'RATE_LIMITED' && !options.signal.aborted) {
      useStoryStore.getState().notify(COPY.notices.rateLimited)
      const waitMs = error.retryAfterSeconds !== undefined ? error.retryAfterSeconds * 1000 : TIMING.rateLimitRetry
      await delay(waitMs)
      if (options.signal.aborted) throw error
      raw = ''
      return finish(await run())
    }
    throw error
  }
}

let traceSeq = 0

/** 追加一条导演轨迹（最多保留 TRACE_MAX 条）。 */
function pushTrace(entry: Omit<TraceEntry, 'id' | 'at'>): void {
  traceSeq += 1
  const full: TraceEntry = { ...entry, id: `t${traceSeq}`, at: Date.now() }
  useStoryStore.setState((state) => ({ trace: [...state.trace, full].slice(-TRACE_MAX) }))
}

/**
 * 带轨迹的生成调用：成功记录 meta（耗时、尝试次数、模型、提示词版本、原始输出摘要）；
 * 失败（取消除外）记录一条 error；调用方已失效（alive() 为 false）时不记账。
 */
async function traced<S extends StageName>(
  alive: () => boolean,
  stage: S,
  actIndex: 1 | 2 | 3 | undefined,
  body: StageBodies[S],
  options: { signal: AbortSignal; onDelta?: (text: string) => void },
): Promise<StageResult<S>> {
  const startedAt = Date.now()
  const where = actIndex !== undefined ? { actIndex } : {}
  try {
    const result = await callStage(stage, body, options)
    if (alive()) {
      pushTrace({
        stage,
        ...where,
        outcome: 'ok',
        ms: result.meta.ms,
        attempts: result.meta.attempts,
        model: result.meta.model,
        promptVersion: result.meta.promptVersion,
        excerpt: result.excerpt,
      })
    }
    return result
  } catch (error) {
    const aborted = error instanceof ApiError && error.code === 'ABORTED'
    if (!aborted && alive()) {
      pushTrace({
        stage,
        ...where,
        outcome: 'error',
        ms: Math.max(0, Date.now() - startedAt),
        attempts: 1,
        excerpt: '',
        error: toAppError(error).message,
      })
    }
    throw error
  }
}

function findAct(story: Story, index: 1 | 2 | 3): Act | undefined {
  return story.acts.find((item) => item.index === index)
}

/** 预写结局：种子按原型取；生成剧目复用已写过且原型一致的结局（重演时）。 */
function findPrewrittenEnding(story: Story, seedEndings: readonly Ending[], skeleton: EndingSkeleton): Ending | undefined {
  if (story.fallback) return seedEndings.find((item) => item.archetype === skeleton.archetype)
  if (story.ending && story.ending.archetype === skeleton.archetype && story.ending.id === skeleton.id) {
    return story.ending
  }
  return undefined
}

export const useStoryStore = create<StoryStore>()((set, get) => {
  const patchRehearsal = (patch: Partial<RehearsalState>): void => {
    const current = get().rehearsal
    if (!current) return
    set({ rehearsal: { ...current, ...patch } })
  }

  /** 排练：brief → cast → outline → act1，按已有数据从失败处续跑。 */
  const runRehearsal = async (token: number, signal: AbortSignal): Promise<void> => {
    const alive = () => epoch === token && get().phase === 'rehearsal'
    try {
      const start = get().rehearsal
      if (!start) return
      const { premise, tone } = get()
      const opts = { signal }
      let brief = start.brief
      if (!brief) {
        patchRehearsal({ status: 'running', stage: 'brief', error: null })
        brief = (await traced(alive, 'brief', undefined, { premise, tone }, opts)).data
        if (!alive()) return
        patchRehearsal({ brief, stage: 'cast' })
      }
      let cast = get().rehearsal?.cast ?? null
      if (!cast) {
        patchRehearsal({ status: 'running', stage: 'cast', error: null })
        cast = (await traced(alive, 'cast', undefined, { brief }, opts)).data
        if (!alive()) return
        patchRehearsal({ cast, stage: 'outline' })
      }
      let outline = get().rehearsal?.outline ?? null
      if (!outline) {
        patchRehearsal({ status: 'running', stage: 'outline', error: null })
        outline = (await traced(alive, 'outline', undefined, { brief, cast }, opts)).data
        if (!alive()) return
        patchRehearsal({ outline, stage: 'act1' })
      }
      patchRehearsal({ status: 'running', stage: 'act1', error: null })
      const actBody: ActRequest = {
        brief,
        cast,
        outline,
        index: 1,
        state: freshState(),
        path: [],
        previousSummary: '',
      }
      const act = (await traced(alive, 'act', 1, actBody, opts)).data
      if (!alive()) return
      const story = StorySchema.parse({
        id: newStoryId(),
        createdAt: Date.now(),
        premise,
        brief,
        cast,
        outline,
        acts: [act],
        fallback: false,
      })
      rehearsalFailures = 0
      set({
        story,
        phase: 'stage',
        actIndex: 1,
        beatIndex: 0,
        state: freshState(),
        path: [],
        ending: null,
        choosing: false,
        endingPending: false,
        rehearsal: null,
        interlude: null,
        notice: null,
      })
    } catch (error) {
      if (!alive()) return
      if (error instanceof ApiError && error.code === 'ABORTED' && signal.aborted) return
      // 断网 → 演示模式：直接切到最贴近的种子，从第一幕演起
      if (isOffline()) {
        rehearsalFailures = 0
        get().useSeedFallback()
        return
      }
      // 「重试（1 次）→ 种子剧目」：错误态里再失败一次就自动切种子
      rehearsalFailures += 1
      if (rehearsalFailures >= 2) {
        rehearsalFailures = 0
        get().useSeedFallback()
        return
      }
      patchRehearsal({ status: 'error', error: toAppError(error) })
    }
  }

  /** 幕间：请求下一幕。失败自动重试一次；最短展示 1.8s（与请求并行）。 */
  const runInterlude = async (token: number, target: 1 | 2 | 3, controller: AbortController): Promise<void> => {
    interludeSeq += 1
    const seq = interludeSeq
    const alive = () => epoch === token && interludeSeq === seq && get().phase === 'interlude'
    const startedAt = Date.now()
    const current = get()
    const prevAct = findAct(current.story, (target - 1) as 1 | 2)
    const lastChoice = current.path[current.path.length - 1]
    const previousSummary = prevAct && lastChoice ? buildPreviousSummary(prevAct, lastChoice.text) : ''
    const body: ActRequest = {
      brief: current.story.brief,
      cast: current.story.cast,
      outline: current.story.outline,
      index: target,
      state: current.state,
      path: [...current.path],
      previousSummary,
    }
    set({ interlude: { status: 'running', error: null, draft: '' } })

    const onDelta = (text: string): void => {
      if (!alive()) return
      const draft = `${get().interlude?.draft ?? ''}${text}`.slice(-240)
      set({ interlude: { status: 'running', error: null, draft } })
    }

    let act: Act | null = null
    let lastError: AppError | null = null
    for (let attempt = 1; attempt <= 2 && act === null; attempt += 1) {
      try {
        act = (await traced(alive, 'act', target, body, { signal: controller.signal, onDelta })).data
      } catch (error) {
        if (!alive()) return
        if (error instanceof ApiError && error.code === 'ABORTED' && controller.signal.aborted) return
        lastError = toAppError(error)
      }
    }

    const elapsed = Date.now() - startedAt
    if (elapsed < TIMING.interludeMin) await delay(TIMING.interludeMin - elapsed)
    if (!alive()) return

    const nextAct = act
    if (nextAct) {
      interludeFailures = 0
      const story = get().story
      const nextIndex = nextAct.index
      const acts = [...story.acts.filter((item) => item.index !== nextIndex), nextAct].sort(
        (a, b) => a.index - b.index,
      )
      set({
        story: { ...story, acts },
        phase: 'stage',
        beatIndex: 0,
        choosing: false,
        interlude: null,
      })
      return
    }
    // 断网 → 演示模式；或错误态里重试后再失败 → 种子整场，从第一幕重演
    if (isOffline() || interludeFailures >= 1) {
      interludeFailures = 0
      get().useSeedFallback()
      return
    }
    interludeFailures += 1
    set({ interlude: { status: 'error', error: lastError ?? { code: 'UNKNOWN', message: COPY.errors.unknown }, draft: '' } })
  }

  const startInterlude = (target: 1 | 2 | 3): void => {
    interludeFailures = 0
    const { token, controller } = beginRun()
    set({
      phase: 'interlude',
      actIndex: target,
      beatIndex: 0,
      choosing: false,
      interlude: { status: 'running', error: null, draft: '' },
    })
    void runInterlude(token, target, controller)
  }

  /** 结局：请求结局；失败重试一次后改用内置结局模板；幕布等待上限 5s。 */
  const runEnding = async (token: number, skeleton: EndingSkeleton, controller: AbortController): Promise<void> => {
    const alive = () => epoch === token && get().phase === 'ending' && get().endingPending
    const startedAt = Date.now()
    const current = get()
    const body: EndingRequest = {
      brief: current.story.brief,
      cast: current.story.cast,
      outline: current.story.outline,
      state: current.state,
      path: [...current.path],
      archetype: skeleton.archetype,
      endingId: skeleton.id,
    }

    const request = async (): Promise<{ kind: 'ok'; ending: Ending } | { kind: 'error'; error: unknown }> => {
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        try {
          const ending = (await traced(alive, 'ending', undefined, body, { signal: controller.signal })).data
          return { kind: 'ok', ending }
        } catch (error) {
          if (!alive()) return { kind: 'error', error }
          if (error instanceof ApiError && error.code === 'ABORTED' && controller.signal.aborted) {
            return { kind: 'error', error }
          }
          if (attempt === 2) return { kind: 'error', error }
        }
      }
      return { kind: 'error', error: new Error(COPY.errors.unknown) }
    }

    let timeoutId: ReturnType<typeof setTimeout> | null = null
    const timeout = new Promise<{ kind: 'timeout' }>((resolve) => {
      timeoutId = setTimeout(() => resolve({ kind: 'timeout' }), TIMING.endingWait)
    })
    const outcome = await Promise.race([request(), timeout])
    if (timeoutId !== null) clearTimeout(timeoutId)
    if (!alive()) return

    if (outcome.kind === 'ok') {
      const latest = get()
      set({
        ending: outcome.ending,
        endingPending: false,
        choosing: false,
        story: { ...latest.story, ending: outcome.ending },
      })
      return
    }

    controller.abort()
    const latest = get()
    const fallback = buildFallbackEnding(skeleton, latest.story)
    const timedOut = outcome.kind === 'timeout'
    pushTrace({
      stage: 'ending',
      outcome: 'fallback',
      ms: Math.max(0, Date.now() - startedAt),
      attempts: timedOut ? 1 : 2,
      excerpt: '',
      error: timedOut ? COPY.director.endingTimeout : COPY.director.endingFallbackReason,
    })
    set({
      ending: fallback,
      endingPending: false,
      choosing: false,
      story: { ...latest.story, ending: fallback },
    })
    get().notify(COPY.notices.endingFallback)
  }

  return {
    phase: initialLaunch.demo ? 'stage' : 'home',
    premise: initialLaunch.premise ?? '',
    tone: initialLaunch.tone ?? '克制',
    story: initialSeed.story,
    seedEndings: initialSeed.endings,
    actIndex: 1,
    beatIndex: 0,
    state: freshState(),
    path: [],
    ending: null,
    choosing: false,
    endingPending: false,
    rehearsal: null,
    interlude: null,
    notice: null,
    saved: initialSession.session,
    sessionDiscarded: initialSession.discarded,
    directorOpen: false,
    trace: [],
    theme: initialTheme,

    setPremise: (value) => {
      set({ premise: value })
    },

    setTone: (tone) => {
      if ((TONES as readonly string[]).includes(tone)) set({ tone })
    },

    setTheme: (theme) => {
      if (!isThemeId(theme)) return
      writeSettings({ ...readSettings(), theme })
      applyTheme(theme)
      set({ theme })
    },

    start: async (premiseInput, toneInput) => {
      if (typeof premiseInput !== 'string' || typeof toneInput !== 'string') return
      const premise = premiseInput.trim()
      if (premise.length < 1 || premise.length > PREMISE_MAX) return
      if (!(TONES as readonly string[]).includes(toneInput)) return
      // 静态演示站（VITE_STATIC_DEMO=1，如 GitHub Pages）或断网 → 不请求模型，按前提挑一部种子直接开演
      if (isStaticDemo() || isOffline()) {
        get().useSeed(matchSeedByPremise(premise))
        set({ premise, tone: toneInput, trace: [] })
        get().notify(isStaticDemo() ? COPY.notices.staticDemo : COPY.notices.demoMode)
        return
      }
      const { token, controller } = beginRun()
      rehearsalFailures = 0
      interludeFailures = 0
      set({
        phase: 'rehearsal',
        premise,
        tone: toneInput,
        rehearsal: { status: 'running', stage: 'brief', brief: null, cast: null, outline: null, error: null },
        interlude: null,
        ending: null,
        endingPending: false,
        choosing: false,
        notice: null,
        trace: [],
      })
      await runRehearsal(token, controller.signal)
    },

    retryStage: async () => {
      const current = get()
      if (current.phase !== 'rehearsal' || !current.rehearsal || current.rehearsal.status !== 'error') return
      const { token, controller } = beginRun()
      set({ rehearsal: { ...current.rehearsal, status: 'running', error: null } })
      await runRehearsal(token, controller.signal)
    },

    cancelRehearsal: () => {
      if (get().phase !== 'rehearsal') return
      cancelPending()
      rehearsalFailures = 0
      set({ phase: 'home', rehearsal: null, notice: null })
    },

    useSeed: (seedId) => {
      cancelPending()
      rehearsalFailures = 0
      interludeFailures = 0
      const seed = loadSeed(seedId && isSeedId(seedId) ? seedId : DEFAULT_SEED_ID)
      set({
        phase: 'stage',
        story: seed.story,
        seedEndings: seed.endings,
        actIndex: 1,
        beatIndex: 0,
        state: freshState(),
        path: [],
        ending: null,
        choosing: false,
        endingPending: false,
        rehearsal: null,
        interlude: null,
        notice: null,
      })
    },

    useSeedFallback: (seedId) => {
      const state = get()
      let target: SeedId | undefined = seedId && isSeedId(seedId) ? seedId : undefined
      if (!target) {
        // 按 brief.genre 匹配（排练里看读本结果，其余看当前剧目）；还没有读本时按前提关键词猜
        const genre = state.phase === 'rehearsal' ? state.rehearsal?.brief?.genre : state.story.brief.genre
        target = genre ? matchSeedByGenre(genre) : matchSeedByPremise(state.premise)
      }
      get().useSeed(target)
      get().notify(COPY.notices.seedFallback)
    },

    advanceBeat: () => {
      const { story, phase, actIndex, beatIndex, choosing } = get()
      if (phase !== 'stage' || choosing) return
      const act = findAct(story, actIndex)
      if (!act) return
      if (beatIndex < act.beats.length - 1) {
        set({ beatIndex: beatIndex + 1 })
      }
    },

    choose: (choiceId) => {
      const current = get()
      if (current.phase !== 'stage' || current.choosing) return
      const act = findAct(current.story, current.actIndex)
      if (!act) return
      const choice = visibleChoices(act.choices, current.state).find((item) => item.id === choiceId)
      if (!choice) return

      const nextState = applyEffects(current.state, choice.effects)
      const entry: PathEntry = {
        actIndex: current.actIndex,
        choiceId: choice.id,
        text: choice.text,
        effects: effectsToRecord(choice.effects),
        stateAfter: nextState,
      }
      const nextPath = [...current.path, entry]

      if (current.actIndex < 3) {
        const nextAct = findAct(current.story, (current.actIndex + 1) as 2 | 3)
        if (nextAct) {
          // 下一幕已就绪（种子 / 重演）：直接换幕
          set({ state: nextState, path: nextPath, actIndex: nextAct.index, beatIndex: 0 })
          return
        }
        // 需要现场写下一幕：先停 390ms 让 HUD 结算，再拉幕进入幕间
        const token = epoch
        const target = (current.actIndex + 1) as 2 | 3
        set({ state: nextState, path: nextPath, choosing: true })
        if (settleTimer !== null) clearTimeout(settleTimer)
        settleTimer = setTimeout(() => {
          settleTimer = null
          if (epoch !== token || get().phase !== 'stage') return
          startInterlude(target)
        }, TIMING.choiceSettle)
        return
      }

      // 第三幕末：判定结局
      const skeleton = resolveEnding(nextState, current.story.outline.endings)
      const prewritten = findPrewrittenEnding(current.story, current.seedEndings, skeleton)
      if (prewritten) {
        set({
          state: nextState,
          path: nextPath,
          phase: 'ending',
          ending: prewritten,
          choosing: false,
          endingPending: false,
        })
        return
      }
      const token = epoch
      set({ state: nextState, path: nextPath, choosing: true })
      if (settleTimer !== null) clearTimeout(settleTimer)
      settleTimer = setTimeout(() => {
        settleTimer = null
        if (epoch !== token || get().phase !== 'stage') return
        const { token: endToken, controller } = beginRun()
        set({ phase: 'ending', ending: null, endingPending: true, choosing: false })
        void runEnding(endToken, skeleton, controller)
      }, TIMING.choiceSettle)
    },

    retryAct: async () => {
      const current = get()
      if (current.phase !== 'interlude' || !current.interlude || current.interlude.status !== 'error') return
      const target = current.actIndex
      const { token, controller } = beginRun()
      set({ interlude: { status: 'running', error: null, draft: '' } })
      await runInterlude(token, target, controller)
    },

    resume: () => {
      const saved = get().saved
      if (!saved) return
      cancelPending()
      const { story, seedEndings, premise, tone, runtime, ending } = saved
      const actIndex = runtime.actIndex as 1 | 2 | 3
      const base = {
        premise,
        tone,
        story,
        seedEndings,
        actIndex,
        state: runtime.state,
        path: runtime.path,
        choosing: false,
        rehearsal: null,
        notice: null,
        sessionDiscarded: false,
        trace: [...(saved.trace ?? [])],
      }
      if (runtime.phase === 'stage') {
        set({ ...base, phase: 'stage', beatIndex: runtime.beatIndex, ending: null, endingPending: false, interlude: null })
        return
      }
      if (runtime.phase === 'interlude') {
        // 幕间恢复：不缓存半成品，重新请求当前幕（不重复扣状态；state / path 已是选择后的值）
        set({
          ...base,
          phase: 'interlude',
          beatIndex: 0,
          ending: null,
          endingPending: false,
          interlude: { status: 'running', error: null, draft: '' },
        })
        startInterlude(actIndex)
        return
      }
      if (ending) {
        set({
          ...base,
          phase: 'ending',
          beatIndex: runtime.beatIndex,
          ending,
          endingPending: false,
          interlude: null,
        })
        return
      }
      // 结局保存时还在请求中：重新判定并请求结局
      const skeleton = resolveEnding(runtime.state, story.outline.endings)
      const prewritten = findPrewrittenEnding(story, seedEndings, skeleton)
      if (prewritten) {
        set({
          ...base,
          phase: 'ending',
          beatIndex: runtime.beatIndex,
          ending: prewritten,
          endingPending: false,
          interlude: null,
        })
        return
      }
      const { token, controller } = beginRun()
      set({
        ...base,
        phase: 'ending',
        beatIndex: runtime.beatIndex,
        ending: null,
        endingPending: true,
        interlude: null,
      })
      void runEnding(token, skeleton, controller)
    },

    restart: () => {
      cancelPending()
      rehearsalFailures = 0
      interludeFailures = 0
      set({
        phase: 'stage',
        actIndex: 1,
        beatIndex: 0,
        state: freshState(),
        path: [],
        ending: null,
        choosing: false,
        endingPending: false,
        rehearsal: null,
        interlude: null,
        notice: null,
      })
    },

    reset: () => {
      cancelPending()
      cancelScheduledSave()
      clearStoredSession()
      storageWarned = false
      rehearsalFailures = 0
      interludeFailures = 0
      const seed = loadSeed(DEFAULT_SEED_ID)
      set({
        phase: 'home',
        premise: '',
        tone: '克制',
        story: seed.story,
        seedEndings: seed.endings,
        actIndex: 1,
        beatIndex: 0,
        state: freshState(),
        path: [],
        ending: null,
        choosing: false,
        endingPending: false,
        rehearsal: null,
        interlude: null,
        notice: null,
        saved: null,
        sessionDiscarded: false,
        directorOpen: false,
        trace: [],
      })
    },

    notify: (text) => {
      set({ notice: text })
      if (noticeTimer !== null) clearTimeout(noticeTimer)
      noticeTimer = setTimeout(() => {
        noticeTimer = null
        if (get().notice === text) set({ notice: null })
      }, TIMING.notice)
    },

    clearNotice: () => {
      if (noticeTimer !== null) {
        clearTimeout(noticeTimer)
        noticeTimer = null
      }
      set({ notice: null })
    },

    toggleDirector: (open) => {
      const next = typeof open === 'boolean' ? open : !get().directorOpen
      if (next === get().directorOpen) return
      set({ directorOpen: next })
    },
  }
})

/* ------------------------------------------------------------------ */
/* 持久化：订阅 story + runtime + premise + tone，debounce 500ms 写盘     */
/* ------------------------------------------------------------------ */

const PERSIST_FIELDS = [
  'phase',
  'premise',
  'tone',
  'story',
  'seedEndings',
  'actIndex',
  'beatIndex',
  'state',
  'path',
  'ending',
  'endingPending',
  'choosing',
  'trace',
] as const

let saveTimer: ReturnType<typeof setTimeout> | null = null
let storageWarned = false
let persistenceInstalled = false

function cancelScheduledSave(): void {
  if (saveTimer !== null) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
}

function flushSessionSave(): void {
  const state = useStoryStore.getState()
  const session = buildSession(state, Date.now())
  if (!session) return
  if (writeStoredSession(session)) {
    storageWarned = false
    useStoryStore.setState({ saved: session })
    return
  }
  if (!storageWarned) {
    storageWarned = true
    state.notify(COPY.notices.storageFailed)
  }
}

function handleStoreChange(state: StoryStore, prev: StoryStore): void {
  if (!PERSIST_FIELDS.some((key) => state[key] !== prev[key])) return
  cancelScheduledSave()
  if (state.choosing) return
  if (!(SESSION_PHASES as readonly string[]).includes(state.phase)) return
  saveTimer = setTimeout(() => {
    saveTimer = null
    flushSessionSave()
  }, SESSION_DEBOUNCE)
}

/** 订阅 store 变化并写本地存档；浏览器环境在模块加载时自动安装一次。返回取消订阅函数。 */
export function installSessionPersistence(): () => void {
  if (persistenceInstalled) return () => undefined
  persistenceInstalled = true
  return useStoryStore.subscribe(handleStoreChange)
}

if (typeof window !== 'undefined') installSessionPersistence()
