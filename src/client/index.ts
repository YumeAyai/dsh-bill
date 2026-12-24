/**
 * dsh-bill — 浏览器半边。
 *
 * 输入框下方常驻一枚「计费 pill」：显示当前 DeepSeek 峰谷档位（高峰/低谷）与本会话
 * 累计花费；点击展开明细（四个 token 桶、搜索/抓取次数、模型与计价口径）。
 * 另外在每一轮回复的「用量 + 时间」之前插入一个本轮开销标签。
 *
 * 两套计价口径：
 *  1. DeepSeek 官方通道（provider 以 deepseek 开头）：官方峰谷价目，单位人民币，
 *     按调用发生的那一刻落在高峰还是低谷取价。
 *  2. 用户导入的其他 provider / 模型：OpenRouter 公布的价目估算，单位美元，
 *     OpenRouter 统一价，没有峰谷分档。
 *  3. 两边都查不到：记为「未知价目」，不显示金额 —— 不拿 Flash 的价硬套。
 *
 * 北京时间由纪元毫秒 +8h 后读 UTC 部分得到，与浏览器时区无关。
 */
import type { Context } from '@deepseek-ai/cordis'
import * as React from 'react'
import { createPortal } from 'react-dom'
import { useDismissOnOutsidePointer } from '@deepseek-ai/dsh-client-ui-primitives'
import { badgeCss } from './badge-css'

export const inject = ['slots', 'sessions']

const PLUGIN_ID = 'dsh-bill'
const BEIJING_OFFSET_MS = 8 * 3600 * 1000
const DAY_MS = 24 * 3600 * 1000
const DAY_SEC = 24 * 3600

/** 高峰时段：北京时间 09:00–12:00、14:00–18:00（仅工作日）。 */
const PEAK_WINDOWS = [
  { start: 9 * 3600, end: 12 * 3600 },
  { start: 14 * 3600, end: 18 * 3600 },
] as const

/**
 * 中国法定节假日放假区间。
 * 只列“放假”区间；调休上班的周末按 DeepSeek 公告仍按空闲时段计费，
 * 因此无需维护补班表。每年国务院公布新年份安排后在这里追加。
 * 2026：国办发明电〔2025〕7号；2027：国办发明电〔2026〕10号。
 */
const HOLIDAY_RANGES: ReadonlyArray<readonly [string, string]> = [
  // 2026
  ['2026-01-01', '2026-01-03'], // 元旦
  ['2026-02-15', '2026-02-23'], // 春节
  ['2026-04-04', '2026-04-06'], // 清明节
  ['2026-05-01', '2026-05-05'], // 劳动节
  ['2026-06-19', '2026-06-21'], // 端午节
  ['2026-09-25', '2026-09-27'], // 中秋节
  ['2026-10-01', '2026-10-07'], // 国庆节
  // 2027
  ['2027-01-01', '2027-01-03'], // 元旦
  ['2027-02-05', '2027-02-13'], // 春节
  ['2027-04-03', '2027-04-05'], // 清明节
  ['2027-05-01', '2027-05-05'], // 劳动节
  ['2027-06-09', '2027-06-09'], // 端午节（1 天）
  ['2027-09-15', '2027-09-15'], // 中秋节（1 天）
  ['2027-10-01', '2027-10-07'], // 国庆节
]

/** YYYY-MM-DD → 该日 00:00（北京时间）的纪元毫秒，便于区间比较。 */
const dayKeyToMs = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y, m - 1, d) - BEIJING_OFFSET_MS
}

const HOLIDAY_MS = HOLIDAY_RANGES.map(([from, to]) => [dayKeyToMs(from), dayKeyToMs(to)] as const)

const pad = (n: number): string => String(n).padStart(2, '0')

/** 某时刻在北京时间的日期键 YYYY-MM-DD。 */
function beijingDayKey(now: number): string {
  const d = new Date(now + BEIJING_OFFSET_MS)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** 该时刻是否是北京的周一至周五且不在法定节假日区间内。 */
function isWorkday(now: number): boolean {
  const d = new Date(now + BEIJING_OFFSET_MS)
  const weekday = d.getUTCDay()
  if (weekday === 0 || weekday === 6) return false
  const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - BEIJING_OFFSET_MS
  for (const [from, to] of HOLIDAY_MS) {
    if (midnight >= from && midnight <= to) return false
  }
  return true
}

/** 该时刻所在北京日期的 00:00（纪元毫秒）。 */
function beijingMidnight(now: number): number {
  const shifted = now + BEIJING_OFFSET_MS
  return Math.floor(shifted / DAY_MS) * DAY_MS - BEIJING_OFFSET_MS
}

/** 下一段真正的高峰起点（跳过周末与节假日）；找不到时回退到 7 天后。 */
function nextPeakStart(now: number): number {
  const midnight = beijingMidnight(now)
  for (let offset = 0; offset <= 32; offset += 1) {
    const dayMs = midnight + offset * DAY_MS
    if (!isWorkday(dayMs + 1000)) continue
    for (const window of PEAK_WINDOWS) {
      const startMs = dayMs + window.start * 1000
      if (startMs > now) return startMs
    }
  }
  return now + 7 * DAY_MS
}

/** Format a seconds count as HH:MM:SS. */
export function formatHms(total: number): string {
  const clamped = Math.max(0, Math.floor(total))
  const h = Math.floor(clamped / 3600)
  const m = Math.floor((clamped % 3600) / 60)
  const s = clamped % 60
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

/** 峰谷状态。 */
export interface BillState {
  /** True while Beijing time is inside an idle (valley) window. */
  isValley: boolean
  /** Seconds until the next peak/valley switch. */
  remainingSec: number
  /** Current Beijing time, HH:MM:SS. */
  beijing: string
  /** 当前北京日期 YYYY-MM-DD。 */
  dayKey: string
  /** 是否工作日（不含法定节假日）。 */
  isWorkday: boolean
}

/**
 * 计算某一时刻的峰谷状态。
 * 高峰 = 周一至周五（不含中国法定节假日）且落在 09:00–12:00 / 14:00–18:00；
 * 其余（夜间、周末、法定节假日全天）为低谷。
 */
export function computeState(now: number): BillState {
  const d = new Date(now + BEIJING_OFFSET_MS)
  const h = d.getUTCHours()
  const m = d.getUTCMinutes()
  const s = d.getUTCSeconds()
  const secOfDay = h * 3600 + m * 60 + s

  const workday = isWorkday(now)
  const peak = workday ? PEAK_WINDOWS.find((w) => secOfDay >= w.start && secOfDay < w.end) : undefined
  const isValley = peak === undefined

  let remainingSec: number
  if (peak !== undefined) {
    remainingSec = peak.end - secOfDay
  } else {
    remainingSec = Math.max(0, Math.round((nextPeakStart(now) - now) / 1000))
  }

  return {
    isValley,
    remainingSec,
    beijing: `${pad(h)}:${pad(m)}:${pad(s)}`,
    dayKey: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    isWorkday: workday,
  }
}

/**
 * 官方单价（元 / 百万 tokens），下标 0 = 空闲时段，1 = 高峰时段。
 * 来源：https://api-docs.deepseek.com/zh-cn/quick_start/pricing
 */
interface PriceTable {
  cacheHit: number[]
  cacheMiss: number[]
  output: number[]
}

const PRICES: Record<string, PriceTable> = {
  flash: { cacheHit: [0.02, 0.04], cacheMiss: [1, 2], output: [4, 8] },
  pro: { cacheHit: [0.15, 0.3], cacheMiss: [4.5, 9], output: [13.5, 27] },
}

/** 模型 id → 价目表；旧名 deepseek-v4-flash 等仍按 flash 计。 */
function priceOf(modelId: string): { key: string; table: PriceTable } {
  const id = String(modelId || '').toLowerCase()
  return id.includes('pro') ? { key: 'pro', table: PRICES.pro } : { key: 'flash', table: PRICES.flash }
}

/* ------------------------------------------------------------------
 * 计价口径
 *
 * 1. DeepSeek 官方通道（provider 以 deepseek 开头）：用上面的峰谷价目，
 *    按调用发生时刻落在高峰还是低谷取价，单位是元（¥）。
 * 2. 用户导入的其他 provider / 模型：用 OpenRouter 公布的价目估算，
 *    单位是美元（$）；OpenRouter 的 pricing 是 USD / token，这里换算成
 *    每百万 token 与上面的表对齐。OpenRouter 统一价，没有峰谷分档。
 * 3. 两边都查不到：记为「未知价目」，不计入金额 —— 不拿 Flash 的价硬套。
 * ------------------------------------------------------------------ */

const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models'
const OPENROUTER_CACHE_KEY = 'dsh-bill:openrouter-pricing'
const OPENROUTER_TTL_MS = 24 * 3600 * 1000

/** provider id → OpenRouter 上的厂商前缀；给裸模型名补前缀用。 */
const OPENROUTER_PREFIX: Record<string, string> = {
  openai: 'openai',
  'openai-codex': 'openai',
  anthropic: 'anthropic',
  google: 'google',
  'google-vertex': 'google',
  'google-ai-ultra': 'google',
  deepseek: 'deepseek',
  xai: 'x-ai',
  moonshotai: 'moonshotai',
  'moonshotai-cn': 'moonshotai',
  'kimi-coding': 'moonshotai',
  mistral: 'mistralai',
  zai: 'z-ai',
  'zai-coding-cn': 'z-ai',
  'qwen-token-plan': 'qwen',
  'qwen-token-plan-cn': 'qwen',
  'qwen-token-plan-individual': 'qwen',
  'qwen-token-plan-individual-cn': 'qwen',
  minimax: 'minimax',
  'minimax-cn': 'minimax',
  xiaomi: 'xiaomi',
  'xiaomi-token-plan-cn': 'xiaomi',
  'xiaomi-token-plan-sgp': 'xiaomi',
  'xiaomi-token-plan-ams': 'xiaomi',
  perplexity: 'perplexity',
  openrouter: 'openrouter',
}

/** 单价（每百万 token）。 */
export interface RateEntry {
  cacheHit: number
  cacheMiss: number
  cacheWrite: number
  output: number
  webSearch: number
  created: number
}

/** OpenRouter 价目缓存：id → 每百万 token 的单价（USD）。 */
const pricingState = {
  rates: new Map<string, RateEntry>(),
  loadedAt: 0,
  loading: false,
  failed: false,
  listeners: new Set<() => void>(),
}

function notifyPricingListeners(): void {
  for (const listener of Array.from(pricingState.listeners)) listener()
}

/** 解析单价；负数（路由器模型的 -1 占位）视为没有价目。 */
function priceNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

/** 读本地缓存的价目（24 小时内直接复用，避免每次开面板都联网）。 */
function readCachedPricing(): { loadedAt: number; rates: Map<string, RateEntry> } | null {
  try {
    const raw = window.localStorage.getItem(OPENROUTER_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { loadedAt?: number; rates?: Record<string, RateEntry> }
    if (!parsed || typeof parsed.loadedAt !== 'number') return null
    if (Date.now() - parsed.loadedAt > OPENROUTER_TTL_MS) return null
    const rates = new Map<string, RateEntry>()
    for (const entry of Object.entries(parsed.rates || {})) {
      const value = entry[1]
      if (!value) continue
      rates.set(entry[0], {
        cacheHit: Number(value.cacheHit) || 0,
        cacheMiss: Number(value.cacheMiss) || 0,
        cacheWrite: Number(value.cacheWrite) || 0,
        output: Number(value.output) || 0,
        webSearch: Number(value.webSearch) || 0,
        created: Number(value.created) || 0,
      })
    }
    return { loadedAt: parsed.loadedAt, rates }
  } catch {
    return null
  }
}

/** 把价目写进本地缓存；写不下就算了。 */
function saveCachedPricing(rates: Map<string, RateEntry>, loadedAt: number): void {
  try {
    const plain: Record<string, RateEntry> = {}
    for (const entry of rates) plain[entry[0]] = entry[1]
    window.localStorage.setItem(
      OPENROUTER_CACHE_KEY,
      JSON.stringify({ loadedAt, rates: plain }),
    )
  } catch {
    /* 存不下就只留内存缓存 */
  }
}

/**
 * 拉取 OpenRouter 的模型目录并换成每百万 token 的单价。
 * 只在真的用到非 DeepSeek 模型时才触发；失败时静默降级为「未知价目」。
 */
function loadOpenRouterPricing(force: boolean): void {
  if (!force && pricingState.rates.size > 0 && Date.now() - pricingState.loadedAt < OPENROUTER_TTL_MS) return
  if (pricingState.loading) return
  if (!force) {
    const cached = readCachedPricing()
    if (cached) {
      pricingState.rates = cached.rates
      pricingState.loadedAt = cached.loadedAt
      notifyPricingListeners()
      return
    }
  }
  pricingState.loading = true
  fetch(OPENROUTER_MODELS_URL, { headers: { accept: 'application/json' } })
    .then((response) => {
      if (!response || !response.ok) throw new Error('openrouter models: ' + (response && response.status))
      return response.json()
    })
    .then((body) => {
      const rates = new Map<string, RateEntry>()
      const list = body && Array.isArray(body.data) ? (body.data as Array<Record<string, any>>) : []
      for (const entry of list) {
        if (!entry || typeof entry.id !== 'string') continue
        const pricing = (entry.pricing || {}) as Record<string, unknown>
        const prompt = priceNumber(pricing.prompt)
        const completion = priceNumber(pricing.completion)
        if (prompt === null || completion === null) continue
        // 缓存价缺失时按输入价算，避免低估。
        const cacheRead = priceNumber(pricing.input_cache_read) ?? priceNumber(pricing.cache_read) ?? prompt
        const cacheWrite = priceNumber(pricing.input_cache_write) ?? priceNumber(pricing.cache_write) ?? prompt
        const webSearch = priceNumber(pricing.web_search) ?? 0
        rates.set(entry.id, {
          cacheHit: cacheRead * 1e6,
          cacheMiss: prompt * 1e6,
          cacheWrite: cacheWrite * 1e6,
          output: completion * 1e6,
          webSearch,
          created: typeof entry.created === 'number' ? entry.created : 0,
        })
      }
      pricingState.rates = rates
      pricingState.loadedAt = Date.now()
      pricingState.failed = rates.size === 0
      saveCachedPricing(rates, pricingState.loadedAt)
      notifyPricingListeners()
    })
    .catch(() => {
      pricingState.failed = true
    })
    .finally(() => {
      pricingState.loading = false
      notifyPricingListeners()
    })
}

/** 订阅价目变化；价目到位后重算一次金额。 */
function usePricingCatalog(): { rates: Map<string, RateEntry>; loadedAt: number } {
  const [, bump] = React.useState(0)
  React.useEffect(() => {
    const listener = (): void => bump((value) => value + 1)
    pricingState.listeners.add(listener)
    return () => {
      pricingState.listeners.delete(listener)
    }
  }, [])
  return pricingState
}

/** 该 provider 是否走 DeepSeek 官方通道（自有峰谷价目、人民币计价）。 */
export function isDeepSeekProvider(providerId: string): boolean {
  return /^deepseek/i.test(String(providerId || ''))
}

/**
 * 这个模型是否按 DeepSeek 官方峰谷价计价。
 * provider 以 deepseek 开头算官方通道；没有 provider 时，模型名以 deepseek
 * 开头（且不是「厂商/模型」形式）也算。
 * 模型 id 为空（还不知道用的哪个模型）时不算 —— 没有模型就没有价目，
 * 不拿 Flash 的价去凑。
 */
export function usesDeepSeekPricing(modelId: string, providerId: string): boolean {
  const model = String(modelId || '')
  if (model === '') return false
  if (isDeepSeekProvider(providerId)) return true
  if (providerId) return false
  return /^deepseek/i.test(model) && model.indexOf('/') === -1
}

/**
 * 这个模型要不要用 OpenRouter 的价目：
 * DeepSeek 官方通道不用；其余（用户导入的 provider / 模型）都要。
 */
export function needsOpenRouterPricing(modelId: string, providerId: string): boolean {
  if (String(modelId || '') === '') return false
  return !usesDeepSeekPricing(modelId, providerId)
}

/** 某个模型在 OpenRouter 目录里的候选 id（按命中概率排序）。 */
export function openRouterCandidates(modelId: string, providerId: string): string[] {
  const out: string[] = []
  const push = (id: string): void => {
    if (!id) return
    const lower = id.toLowerCase()
    if (out.indexOf(id) === -1) out.push(id)
    if (out.indexOf(lower) === -1) out.push(lower)
  }
  const raw = String(modelId || '').replace(/^~/, '').trim()
  push(raw)
  const base = raw.split(':')[0]
  push(base)
  const provider = String(providerId || '').toLowerCase()
  const prefix = OPENROUTER_PREFIX[provider] || provider
  if (prefix) {
    push(`${prefix}/${base}`)
    push(`${prefix}/${raw}`)
  }
  return out
}

/** 归一化模型名：去掉分隔符与大小写差异，只留字母数字。 */
function compactModelId(value: string): string {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** 目录 id 的厂商段（第一个 / 之前）。 */
function vendorOf(catalogId: string): string {
  const index = String(catalogId || '').indexOf('/')
  return index === -1 ? '' : String(catalogId).slice(0, index).toLowerCase()
}

/** 命中的价目。 */
export interface RateHit {
  id: string
  approximate: boolean
  cacheHit: number
  cacheMiss: number
  cacheWrite: number
  output: number
  webSearch: number
}

/**
 * 在已加载的目录里查价目。
 * 依次尝试：精确 id → 厂商前缀补全 → 忽略大小写与分隔符的后缀匹配 →
 * 前缀近似（目录里只有更细的版本）。命中后一律带 approximate 标记。
 */
export function lookupOpenRouterRate(
  modelId: string,
  providerId: string,
  rates: Map<string, RateEntry>,
): RateHit | null {
  if (!rates || rates.size === 0) return null
  for (const id of openRouterCandidates(modelId, providerId)) {
    const hit = rates.get(id)
    if (hit) {
      return {
        id,
        approximate: false,
        cacheHit: hit.cacheHit,
        cacheMiss: hit.cacheMiss,
        cacheWrite: hit.cacheWrite,
        output: hit.output,
        webSearch: hit.webSearch,
      }
    }
  }
  const raw = String(modelId || '').replace(/^~/, '').trim()
  const base = raw.split(':')[0]
  const compact = compactModelId(base)
  const provider = String(providerId || '').toLowerCase()
  const prefix = OPENROUTER_PREFIX[provider] || provider
  if (compact.length >= 3) {
    // 归一化后缀匹配：MiniMax-M2.7 → minimax/minimax-m2.7。
    let best: [string, RateEntry] | null = null
    let bestScore = -1
    for (const entry of rates) {
      const catalogId = entry[0]
      const catalogCompact = compactModelId(catalogId)
      if (!catalogCompact.endsWith(compact)) continue
      // 厂商段与 provider 对得上时优先，避免跨厂商误配。
      const score = prefix && vendorOf(catalogId) === prefix ? 2 : 1
      if (score > bestScore || (score === bestScore && best !== null && (entry[1].created || 0) > (best[1].created || 0))) {
        best = entry
        bestScore = score
      }
    }
    if (best) {
      const hit = best[1]
      return {
        id: best[0],
        approximate: true,
        cacheHit: hit.cacheHit,
        cacheMiss: hit.cacheMiss,
        cacheWrite: hit.cacheWrite,
        output: hit.output,
        webSearch: hit.webSearch,
      }
    }
  }
  // 前缀近似：目录里只有更细的版本（如 gemini-2.5-pro 只有 -preview），
  // 取最新的一个作为估价，并在明细里标明是近似匹配。
  for (const id of openRouterCandidates(modelId, providerId)) {
    for (const separator of ['-', '.']) {
      const prefix2 = id + separator
      let best: [string, RateEntry] | null = null
      for (const entry of rates) {
        if (!entry[0].startsWith(prefix2)) continue
        if (!best || (entry[1].created || 0) > (best[1].created || 0)) best = entry
      }
      if (best) {
        const hit = best[1]
        return {
          id: best[0],
          approximate: true,
          cacheHit: hit.cacheHit,
          cacheMiss: hit.cacheMiss,
          cacheWrite: hit.cacheWrite,
          output: hit.output,
          webSearch: hit.webSearch,
        }
      }
    }
  }
  return null
}

/** 计价口径。 */
export interface Rate {
  kind: 'deepseek' | 'openrouter'
  currency: 'CNY' | 'USD'
  tiered: boolean
  cacheHit: number[]
  cacheMiss: number[]
  cacheWrite: number[]
  output: number[]
  label: string
  source: string
  webSearch: number
}

/**
 * 解析计价口径。
 * @returns null 表示没有价目（未知模型），不该计价。
 */
export function resolveRate(modelId: string, providerId: string, rates: Map<string, RateEntry>): Rate | null {
  const model = String(modelId || '')
  const provider = String(providerId || '')
  if (usesDeepSeekPricing(model, provider)) {
    const table = priceOf(model).table
    return {
      kind: 'deepseek',
      currency: 'CNY',
      tiered: true,
      cacheHit: table.cacheHit,
      cacheMiss: table.cacheMiss,
      cacheWrite: table.cacheMiss, // 官方口径：缓存写入按未命中价计
      output: table.output,
      webSearch: 0,
      label: 'DeepSeek 峰谷价',
      source: 'DeepSeek 官方价目（空闲 / 高峰）',
    }
  }
  const hit = lookupOpenRouterRate(model, provider, rates)
  if (hit) {
    return {
      kind: 'openrouter',
      currency: 'USD',
      tiered: false,
      cacheHit: [hit.cacheHit, hit.cacheHit],
      cacheMiss: [hit.cacheMiss, hit.cacheMiss],
      cacheWrite: [hit.cacheWrite, hit.cacheWrite],
      output: [hit.output, hit.output],
      webSearch: hit.webSearch,
      label: 'OpenRouter 估价',
      source: 'OpenRouter 价目 · ' + hit.id + (hit.approximate ? `（近似匹配 ${model}）` : ''),
    }
  }
  return null
}

/** 一次调用的用量。 */
export interface Usage {
  uncachedInputTokens?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  outputTokens?: number
}

/** 计价结果。 */
export interface PricedUsage {
  amount: number
  currency: string | null
  known: boolean
  rate: Rate | null
}

/** 一次调用的用量 → 金额（带币种）。价目未知时 known = false。 */
export function priceUsage(
  usage: Usage | null | undefined,
  modelId: string,
  providerId: string,
  isValley: boolean,
  rates: Map<string, RateEntry>,
): PricedUsage {
  if (!usage) return { amount: 0, currency: null, known: false, rate: null }
  const rate = resolveRate(modelId, providerId, rates)
  if (!rate) return { amount: 0, currency: null, known: false, rate: null }
  const tier = rate.tiered ? (isValley ? 0 : 1) : 0
  const miss = usage.uncachedInputTokens || 0
  const write = usage.cacheWriteTokens || 0
  const read = usage.cacheReadTokens || 0
  const out = usage.outputTokens || 0
  const amount =
    (miss * rate.cacheMiss[tier] +
      write * rate.cacheWrite[tier] +
      read * rate.cacheHit[tier] +
      out * rate.output[tier]) / 1e6
  return { amount, currency: rate.currency, known: true, rate }
}

/** 会话累计四个 token 桶 → 元。cacheWrite 按未命中价计。 */
export function costOf(usage: Usage | null | undefined, modelId: string, isValley: boolean): number {
  if (!usage) return 0
  const tier = isValley ? 0 : 1
  const { table } = priceOf(modelId)
  const perMillion = 1e6
  const miss = (usage.uncachedInputTokens || 0) + (usage.cacheWriteTokens || 0)
  return (
    (miss * table.cacheMiss[tier] +
      (usage.cacheReadTokens || 0) * table.cacheHit[tier] +
      (usage.outputTokens || 0) * table.output[tier]) /
    perMillion
  )
}

/**
 * 金额格式化：小钱多留几位，避免显示成 ¥0 / $0。
 * 人民币走原来的位数；美元更小，多留两位（$0.000037 这类单价要看得见）。
 */
export function formatMoney(cost: number, currency = 'CNY'): string {
  const symbol = currency === 'USD' ? '$' : '¥'
  if (!Number.isFinite(cost) || cost <= 0) return symbol + '0'
  if (cost < 0.01) {
    // 美元的单价更小（$0.000037 这种），多留一位才看得出差别。
    return symbol + cost.toFixed(currency === 'USD' ? 6 : 5).replace(/0+$/, '').replace(/\.$/, '')
  }
  if (cost < 1) return symbol + cost.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')
  if (cost < 100) return symbol + cost.toFixed(2)
  return symbol + cost.toFixed(1)
}

/** 单个币种的累计。 */
export interface CurrencyBucket {
  hit: number
  miss: number
  out: number
  total: number
}

/** 多币种合计。 */
export interface CurrencyTotals {
  CNY?: CurrencyBucket
  USD?: CurrencyBucket
  [currency: string]: CurrencyBucket | undefined
}

/** 多币种合计的展示：只有一种币种时直接给数字，两种都用到就都写出来。 */
export function formatTotals(totals: CurrencyTotals, fallbackCurrency: string): string {
  const parts: string[] = []
  for (const currency of ['CNY', 'USD']) {
    const bucket = totals && totals[currency]
    if (bucket && bucket.total > 0) parts.push(formatMoney(bucket.total, currency))
  }
  if (parts.length === 0) return formatMoney(0, fallbackCurrency)
  return parts.join(' · ')
}

/** 单个成本桶的多币种展示。 */
export function formatBucket(cny: number, usd: number, fallbackCurrency: string): string {
  const parts: string[] = []
  if (cny > 0) parts.push(formatMoney(cny, 'CNY'))
  if (usd > 0) parts.push(formatMoney(usd, 'USD'))
  if (parts.length === 0) return formatMoney(0, fallbackCurrency)
  return parts.join(' · ')
}

/* ------------------------------------------------------------------
 * React 侧
 * ------------------------------------------------------------------ */

/** 宿主注入的投影 hook：由 session.projections.faceOf(...) 提供。 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ProjectionHook = (selector: (value: any) => any) => any

/** pill 组件收到的 props。 */
interface PillProps {
  useTokenUsage?: ProjectionHook
  useModelSelection?: ProjectionHook
  useChat?: ProjectionHook
  useSessionList?: ProjectionHook
  sessionId?: string
  side?: string
  refreshChildProjections?: (sessionId: string) => void
}

function useNow(): number {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

/** 拿不到注入 hook 时的空读，保证 hook 调用次数恒定。 */
const useNoProjection: ProjectionHook = () => undefined

/** 从 modelSelection 的客户端视图取当前模型（next 是 pending ?? lastUsed，优先它）。 */
function modelOf(selectionView: unknown): { model: string; provider: string } {
  const view = selectionView as { next?: { model?: string; provider?: string }; lastUsed?: { model?: string; provider?: string } } | undefined
  const used = view && (view.next || view.lastUsed)
  return used
    ? { model: used.model || '', provider: used.provider || '' }
    : { model: '', provider: '' }
}

/** IconPark Bill 的描边路径（48 网格、4 描边），React 与原生 DOM 共用。 */
const BILL_PATHS = [
  'M4 14C4 12.8954 4.89543 12 6 12H42C43.1046 12 44 12.8954 44 14V40C44 41.1046 43.1046 42 42 42H6C4.89543 42 4 41.1046 4 40V14Z',
  'M19 19L24 24L29 19',
  'M18 25H30',
  'M18 31H30',
  'M24 25V35',
  'M8 6H40',
]
const SVG_NS = 'http://www.w3.org/2000/svg'

/** React 版账单图标（输入框下方的 pill 用）。 */
function BillIcon(): React.ReactElement {
  const paths = BILL_PATHS.map((d, index) =>
    React.createElement('path', {
      key: index,
      d,
      stroke: 'currentColor',
      strokeWidth: 4,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  )
  return React.createElement(
    'svg',
    { viewBox: '0 0 48 48', fill: 'none', 'aria-hidden': true, focusable: 'false' },
    ...paths,
  )
}

/** 原生 DOM 版账单图标（每轮末尾的「开销」标签是命令式插入的）。 */
function createBillIconNode(): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 48 48')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  for (const d of BILL_PATHS) {
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', d)
    path.setAttribute('stroke', 'currentColor')
    path.setAttribute('stroke-width', '4')
    path.setAttribute('stroke-linecap', 'round')
    path.setAttribute('stroke-linejoin', 'round')
    svg.appendChild(path)
  }
  return svg
}

/** Search / Fetch API 单价：5 元 / 千次（元/次）。 */
const SEARCH_UNIT_COST = 0.005
/** 2026-11-18 12:00（北京）起，模型调用触发的服务端搜索/抓取不再单独计费。 */
const SEARCH_FREE_SINCE = Date.UTC(2026, 10, 18, 4, 0, 0)

const selectLegacyNodes = (snapshot: unknown): unknown =>
  (snapshot as { legacy?: { nodes?: unknown } } | undefined)?.legacy?.nodes

/**
 * 从会话节点里统计 web_search / web_fetch 调用次数。
 * 只回次数与「DeepSeek 口径下仍计费的次数」，单价由调用方按计价口径决定
 * （DeepSeek 是元/次，OpenRouter 用目录里的 web_search 价）。
 */
function useSearchCost(useChat: ProjectionHook | undefined): { count: number; billed: number } {
  const nodes = typeof useChat === 'function' ? useChat(selectLegacyNodes) : undefined
  let count = 0
  let billed = 0
  if (Array.isArray(nodes)) {
    for (const node of nodes as Array<{ kind?: string; name?: string; time?: number }>) {
      if (node === null || node === undefined || node.kind !== 'tool-result') continue
      const name = String(node.name || '')
      if (!/search|fetch/i.test(name)) continue
      count += 1
      if (!(typeof node.time === 'number' && node.time >= SEARCH_FREE_SINCE)) billed += 1
    }
  }
  return { count, billed }
}

/** 从聊天快照里取出全部节点。 */
const selectChatNodes = (snapshot: unknown): unknown => {
  try {
    const nodes = (snapshot as { nodes?: { values?: () => unknown } } | undefined)?.nodes
    return nodes && typeof nodes.values === 'function' ? nodes.values() : undefined
  } catch {
    return undefined
  }
}

/** 一轮的尾巴数据（tokenUsage 等）。 */
interface TurnTail {
  tokenUsage?: {
    uncachedInputTokens?: number
    cacheReadTokens?: number
    cacheWriteTokens?: number
    outputTokens?: number
    routes?: Array<{ model?: string; provider?: string }>
  }
  time?: number
  closing?: { finalNode?: { messageId?: string } }
}

/** 按 assistant messageId 找到辖有该消息的那一轮 turn-tail 数据。 */
function useTurnTailForMessage(useChat: ProjectionHook | undefined, messageId: string | undefined): TurnTail | null {
  const readChat = typeof useChat === 'function' ? useChat : useNoProjection
  const nodes = readChat(selectChatNodes)
  if (!Array.isArray(nodes) || messageId === undefined) return null
  for (const node of nodes as Array<{ kind?: string; data?: TurnTail }>) {
    if (node === null || node === undefined || node.kind !== 'turn-tail') continue
    const data = node.data
    const closing = data && data.closing
    const id = closing && closing.finalNode ? closing.finalNode.messageId : undefined
    if (id === messageId) return data ?? null
  }
  return null
}

/** 只打一次的诊断日志，方便确认注入是否生效。 */
let warnedMissingHooks = false

/** 每次调用一条流水：时间 + 该次增量 token + 当时的模型，用于按当时单价精确计费。 */
const LEDGER_PREFIX = 'dsh-bill:ledger:'

/** 四个 token 桶。 */
interface Buckets {
  uncachedInputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  outputTokens: number
}

const zeroBuckets = (): Buckets => ({
  uncachedInputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  outputTokens: 0,
})

function normalizeBuckets(value: Partial<Buckets> | undefined | null): Buckets {
  return {
    uncachedInputTokens: (value && value.uncachedInputTokens) || 0,
    cacheReadTokens: (value && value.cacheReadTokens) || 0,
    cacheWriteTokens: (value && value.cacheWriteTokens) || 0,
    outputTokens: (value && value.outputTokens) || 0,
  }
}

function diffBuckets(current: Buckets, previous: Buckets): Buckets {
  const out = {} as Buckets
  for (const key of Object.keys(zeroBuckets()) as Array<keyof Buckets>) {
    out[key] = Math.max(0, current[key] - previous[key])
  }
  return out
}

const hasTokens = (buckets: Buckets): boolean =>
  buckets.uncachedInputTokens + buckets.cacheReadTokens + buckets.cacheWriteTokens + buckets.outputTokens > 0

/** 流水里的一条记录。 */
interface LedgerEntry {
  t: number
  m: string
  p: string
  u: Buckets
}

/** 累计金额（按币种分开）。 */
interface LedgerTotals {
  CNY: CurrencyBucket
  USD: CurrencyBucket
  unpriced: number
}

/**
 * 一个会话的调用流水。
 *
 * 同一个标签页里同一个 session 共用一个实例：父会话汇总子 agent 的开销时
 * 与子会话自己那颗 pill 用的是同一条流水，不会重复记账。
 */
class UsageLedger {
  private key: string | null = null
  private last: Buckets | null = null
  private entries: LedgerEntry[] = []

  /** 切换到某个 session：读回本地流水。 */
  private bind(sessionId: string): boolean {
    const key = LEDGER_PREFIX + String(sessionId || 'session')
    if (this.key === key) return false
    let stored: { last?: Partial<Buckets>; entries?: LedgerEntry[] } | null = null
    try {
      stored = JSON.parse(window.localStorage.getItem(key) || 'null')
    } catch {
      stored = null
    }
    this.key = key
    this.last = stored && stored.last ? normalizeBuckets(stored.last) : null
    this.entries = stored && Array.isArray(stored.entries) ? stored.entries : []
    return true
  }

  /**
   * 用新的累计用量推进流水，按那一刻的计价口径记一条。
   * @returns 是否有变化（新增一条流水，或刚读回本地流水）。
   */
  advance(
    usage: Usage | null | undefined,
    model: string,
    provider: string,
    sessionId: string | undefined,
  ): boolean {
    if (!usage) return false
    const bound = this.bind(String(sessionId || 'session'))
    const current = normalizeBuckets(usage)
    const delta = diffBuckets(current, this.last || zeroBuckets())
    this.last = current
    if (!hasTokens(delta)) return bound
    this.entries.push({ t: Date.now(), m: model, p: provider, u: delta })
    try {
      window.localStorage.setItem(this.key as string, JSON.stringify({ last: this.last, entries: this.entries }))
    } catch {
      /* 存不下就只在内存里记 */
    }
    return true
  }

  /** 把流水按当前价目折成金额（按币种分开）。 */
  totals(rates: Map<string, RateEntry>): LedgerTotals {
    // 金额按币种分开累计：人民币（DeepSeek 峰谷价）与美元（OpenRouter 估价）
    // 不能直接相加，两种都用到时并列显示。
    const totals: LedgerTotals = {
      CNY: { hit: 0, miss: 0, out: 0, total: 0 },
      USD: { hit: 0, miss: 0, out: 0, total: 0 },
      unpriced: 0,
    }
    for (const entry of this.entries) {
      const rate = resolveRate(entry.m, entry.p, rates)
      if (!rate) {
        totals.unpriced += 1
        continue
      }
      const tier = rate.tiered ? (computeState(entry.t).isValley ? 0 : 1) : 0
      const bucket = totals[rate.currency]
      const hit = (entry.u.cacheReadTokens * rate.cacheHit[tier]) / 1e6
      const miss = (entry.u.uncachedInputTokens * rate.cacheMiss[tier]) / 1e6
      const write = (entry.u.cacheWriteTokens * rate.cacheWrite[tier]) / 1e6
      const out = (entry.u.outputTokens * rate.output[tier]) / 1e6
      bucket.hit += hit
      bucket.miss += miss + write
      bucket.out += out
      bucket.total += hit + miss + write + out
    }
    return totals
  }
}

/** 本标签页里每个 session 一条流水。 */
const ledgers = new Map<string, UsageLedger>()

/** 取某个 session 的流水（同一个 session 共用一个实例）。 */
export function ledgerFor(sessionId: string | undefined): UsageLedger {
  const key = String(sessionId || 'session')
  let ledger = ledgers.get(key)
  if (ledger === undefined) {
    ledger = new UsageLedger()
    ledgers.set(key, ledger)
  }
  return ledger
}

/**
 * 维护本次会话的调用流水并按“每次调用时的计价口径”累加金额。
 * DeepSeek 模型按那一刻的峰谷档位取价；其他模型按 OpenRouter 价目估算。
 * 首次挂载时若已有历史用量（插件装上之前产生的），只能按当前档位补一条，之后逐次精确。
 */
function useLedgerCost(
  usage: Usage | null | undefined,
  model: string,
  provider: string,
  sessionId: string | undefined,
  rates: Map<string, RateEntry>,
): LedgerTotals {
  const [, bump] = React.useState(0)
  const ledger = ledgerFor(sessionId)
  React.useEffect(() => {
    if (ledger.advance(usage, model, provider, sessionId)) bump((value) => value + 1)
  }, [usage, model, provider, sessionId])
  return ledger.totals(rates)
}

/* ------------------------------------------------------------------
 * 子 agent 的开销
 *
 * 子 agent 是独立的会话：它的用量落在子会话自己的 tokenUsage 投影里，
 * 父会话的 tokenUsage 不含它 —— 所以「求和」必须自己把子会话的用量加进来。
 *
 * 子会话清单来自父会话的 subagentCatalog 投影（父会话日志里的
 * subagent/catalog 事件），每个子会话再按它自己的 modelSelection 投影
 * 计价：子 agent 可能跑在别的模型上，不能沿用父会话的价目。
 * ------------------------------------------------------------------ */

/** 一个子 agent：会话 id、名字、模型与累计用量。 */
export interface ChildAgentInfo {
  /** 子会话 id。 */
  id: string
  /** 展示用的名字（创建标签或 agent 名）。 */
  label: string
  /** 子会话自己用的模型。 */
  model: string
  /** 子会话自己用的 provider。 */
  provider: string
  /** 子会话累计的四个 token 桶。 */
  usage: Usage | undefined
}

/** 会话投影快照里我们用到的一小块。 */
interface ProjectionValuesLike {
  values?: Record<string, unknown>
}

/**
 * 收集一个会话的所有子 agent（递归到孙 agent）。
 *
 * 目录来自父会话的 subagentCatalog 投影；`external` 模式的子 agent 没有
 * 本地会话（跑在 DSH 之外），用量拿不到，不计入。
 * @param projections - 客户端持有的各会话投影值。
 * @param parentSessionId - 起始会话。
 * @returns 子 agent 列表（按目录顺序，深度优先）。
 */
export function collectChildAgents(
  projections: Record<string, ProjectionValuesLike> | undefined,
  parentSessionId: string | undefined,
  maxDepth = 4,
): ChildAgentInfo[] {
  const out: ChildAgentInfo[] = []
  if (!projections || !parentSessionId) return out
  const visited = new Set<string>([parentSessionId])
  const visit = (sessionId: string, depth: number): void => {
    if (depth > maxDepth) return
    const catalog = projections[sessionId]?.values?.subagentCatalog
    if (!Array.isArray(catalog)) return
    for (const entry of catalog as Array<{ id?: string; mode?: string; label?: string; name?: string }>) {
      const id = entry && entry.id
      if (!id || visited.has(id)) continue
      visited.add(id)
      if (entry.mode === 'external') continue
      const values = projections[id]?.values
      const selection = modelOf(values?.modelSelection)
      out.push({
        id,
        label: entry.label || entry.name || id,
        model: selection.model,
        provider: selection.provider,
        usage: values?.tokenUsage as Usage | undefined,
      })
      visit(id, depth + 1)
    }
  }
  visit(parentSessionId, 0)
  return out
}

/** 用量的指纹：用来判断子 agent 的用量有没有变。 */
function usageKey(usage: Usage | undefined): string {
  if (!usage) return '-'
  return [
    usage.uncachedInputTokens || 0,
    usage.cacheReadTokens || 0,
    usage.cacheWriteTokens || 0,
    usage.outputTokens || 0,
  ].join('/')
}

/** 子 agent 的开销：每个子 agent 一条明细，再加一个合计。 */
export interface ChildCostReport {
  /** 每个子 agent 的开销。 */
  items: Array<{ id: string; label: string; totals: LedgerTotals }>
  /** 所有子 agent 的合计。 */
  totals: LedgerTotals
}

/** 空的累计金额。 */
function emptyTotals(): LedgerTotals {
  return {
    CNY: { hit: 0, miss: 0, out: 0, total: 0 },
    USD: { hit: 0, miss: 0, out: 0, total: 0 },
    unpriced: 0,
  }
}

/** 把一个累计金额并进另一个。 */
function mergeTotals(into: LedgerTotals, from: LedgerTotals): void {
  into.CNY.hit += from.CNY.hit
  into.CNY.miss += from.CNY.miss
  into.CNY.out += from.CNY.out
  into.CNY.total += from.CNY.total
  into.USD.hit += from.USD.hit
  into.USD.miss += from.USD.miss
  into.USD.out += from.USD.out
  into.USD.total += from.USD.total
  into.unpriced += from.unpriced
}

/**
 * 子 agent 的开销合计。
 *
 * 每个子会话一条独立流水（沿用子会话自己的模型计价），子会话的累计用量
 * 每次增长就记一条增量，按那一刻的峰谷档位取价。
 * 模型还不知道的子 agent 先不记账 —— 等价于「未知价目」，不猜金额。
 */
function useChildCosts(children: ChildAgentInfo[], rates: Map<string, RateEntry>): ChildCostReport {
  const [, bump] = React.useState(0)
  const signature = children
    .map((child) => `${child.id}:${child.model}:${child.provider}:${usageKey(child.usage)}`)
    .join('|')
  React.useEffect(() => {
    let changed = false
    for (const child of children) {
      // 不知道用哪个模型就不计价：等模型投影到了再补记。
      if (!child.model) continue
      if (ledgerFor(child.id).advance(child.usage, child.model, child.provider, child.id)) changed = true
    }
    if (changed) bump((value) => value + 1)
  }, [signature, rates, children])

  const totals = emptyTotals()
  const items = children.map((child) => {
    const childTotals = ledgerFor(child.id).totals(rates)
    mergeTotals(totals, childTotals)
    return { id: child.id, label: child.label, totals: childTotals }
  })
  return { items, totals }
}

/**
 * 本轮费用：注册在 conversation.chat.assistant-actions，但该座位渲染在
 * 「复制之后、分支之前」。要落在「分支之后、本轮用量之前」，就渲染一个
 * 隐藏锚点，挂载后在父级里把真实元素插到 endInfo（用量+时间）之前。
 * 不挂 title，避免出现悬浮说明。
 */
function TurnCostLabel(props: { useChat?: ProjectionHook; messageId?: string }): React.ReactElement {
  const tail = useTurnTailForMessage(props.useChat, props.messageId)
  const usage = tail && tail.tokenUsage
  const pricing = usePricingCatalog()
  const anchorRef = React.useRef<HTMLSpanElement | null>(null)
  let label: string | null = null
  if (usage) {
    const route = usage.routes && usage.routes.length > 0 ? usage.routes[0] : undefined
    const when = typeof tail?.time === 'number' ? tail.time : Date.now()
    const priced = priceUsage(
      {
        uncachedInputTokens: usage.uncachedInputTokens || 0,
        cacheReadTokens: usage.cacheReadTokens || 0,
        cacheWriteTokens: usage.cacheWriteTokens || 0,
        outputTokens: usage.outputTokens || 0,
      },
      route ? route.model || '' : '',
      route ? route.provider || '' : '',
      computeState(when).isValley,
      pricing.rates,
    )
    // 价目未知就不显示这一轮的标签 —— 不猜金额。
    label = priced.known ? '开销 ' + formatMoney(priced.amount, priced.currency || 'CNY') : null
  }
  // 价目是异步拿到的：到了之后要重算一次标签。
  React.useEffect(() => {
    const route = usage && usage.routes && usage.routes.length > 0 ? usage.routes[0] : undefined
    if (!route) return
    if (needsOpenRouterPricing(route.model || '', route.provider || '')) loadOpenRouterPricing(false)
  }, [usage, pricing.loadedAt])
  React.useEffect(() => {
    const anchor = anchorRef.current
    if (!anchor || label === null) return undefined
    // list 座位会给每个条目套一层 wrapper，锚点的直接父级不一定是动作行，
    // 所以逐层向上找真正包含 endInfo（用量+时间）的那一行。
    let row = anchor.parentElement
    let endInfo: Element | undefined
    while (row !== null && row !== undefined && row !== document.body) {
      endInfo = Array.prototype.find.call(row.children, (child: Element) =>
        /endInfo/.test(String(child.className || '')),
      ) as Element | undefined
      if (endInfo !== undefined && endInfo !== null) break
      row = row.parentElement
    }
    if (!endInfo) return undefined
    // 复用宿主 timeEnd 的 class（就是时间「10:36」那个纯文本样式）：
    // 同一套字号/行高/颜色，且没有 hover 与 padding。
    const hostTime = endInfo.querySelector('[class*="_timeEnd"]')
    const el = document.createElement('span')
    el.className = 'bill-turn' + (hostTime ? ' ' + hostTime.className : '')
    const text = document.createElement('span')
    text.className = 'bill-turn-text'
    text.textContent = label
    el.appendChild(createBillIconNode())
    el.appendChild(text)
    // 放进 endInfo 内部、用量之前：与外层动作行的 gap/margin 无关，
    // 间距完全由 endInfo 自己的 gap 控制，不再多出一层外边距。
    endInfo.insertBefore(el, endInfo.firstChild)
    return () => {
      el.remove()
    }
  }, [label])
  return React.createElement('span', { ref: anchorRef, style: { display: 'none' } })
}

function BillPill(props: PillProps): React.ReactElement | null {
  const side = props.side || 'top'
  const now = useNow()
  const state = React.useMemo(() => computeState(now), [now])
  const pricing = usePricingCatalog()
  // 两个读取器由注册时的 inject(sessionId) 注入（session.projections.faceOf），
  // 组件里必须每帧直接调用，订阅才能触发重渲染。
  const useTokenUsage = props.useTokenUsage || useNoProjection
  const useModelSelection = props.useModelSelection || useNoProjection
  const usage = useTokenUsage((value) => value) as Usage | undefined
  const selection = modelOf(useModelSelection((value) => value))
  // 会话列表快照：子 agent 的用量与目录都在里面。
  const useSessionList = props.useSessionList || useNoProjection
  const listState = useSessionList((value) => value) as {
    projectionsBySession?: Record<string, ProjectionValuesLike>
  } | undefined
  const children = React.useMemo(
    () => collectChildAgents(listState?.projectionsBySession, props.sessionId),
    [listState, props.sessionId],
  )
  if (!warnedMissingHooks && props.useModelSelection === undefined) {
    warnedMissingHooks = true
    console.warn('[dsh-bill] projection hooks missing; props =', Object.keys(props))
  }
  // 计价口径：DeepSeek 官方通道走峰谷价（¥），其余导入的模型走 OpenRouter 价目（$）。
  const rate = resolveRate(selection.model, selection.provider, pricing.rates)
  const ledger = useLedgerCost(usage, selection.model, selection.provider, props.sessionId, pricing.rates)
  const childCosts = useChildCosts(children, pricing.rates)
  const search = useSearchCost(props.useChat)
  // 搜索/抓取费：DeepSeek 官方单价（5 元/千次）；OpenRouter 用目录里的 web_search 价；其余不计。
  let searchUnit: { currency: string; amount: number } | null = null
  if (rate && rate.kind === 'deepseek') searchUnit = { currency: 'CNY', amount: SEARCH_UNIT_COST }
  else if (rate && rate.kind === 'openrouter' && rate.webSearch > 0) {
    searchUnit = { currency: 'USD', amount: rate.webSearch }
  }
  const searchAmount = searchUnit
    ? searchUnit.amount * (searchUnit.currency === 'CNY' ? search.billed : search.count)
    : 0
  const totals: CurrencyTotals = {
    CNY: {
      hit: ledger.CNY.hit + childCosts.totals.CNY.hit,
      miss: ledger.CNY.miss + childCosts.totals.CNY.miss,
      out: ledger.CNY.out + childCosts.totals.CNY.out,
      total: ledger.CNY.total + childCosts.totals.CNY.total,
    },
    USD: {
      hit: ledger.USD.hit + childCosts.totals.USD.hit,
      miss: ledger.USD.miss + childCosts.totals.USD.miss,
      out: ledger.USD.out + childCosts.totals.USD.out,
      total: ledger.USD.total + childCosts.totals.USD.total,
    },
  }
  if (searchUnit) {
    const bucket = totals[searchUnit.currency]
    if (bucket) bucket.total += searchAmount
  }
  const fallbackCurrency = rate ? rate.currency : 'CNY'
  // 没有价目的模型不显示金额：既不猜 DeepSeek 的价，也不显示 ¥0。
  // （有价目时照旧显示金额，哪怕还是 0。）
  const hasCost = (totals.CNY?.total || 0) > 0 || (totals.USD?.total || 0) > 0
  const cost = rate !== null
    ? formatTotals(totals, rate.currency)
    : hasCost ? formatTotals(totals, fallbackCurrency) : null
  const name = rate && rate.kind === 'deepseek'
    ? (state.isValley ? '低谷' : '高峰')
    : rate && rate.kind === 'openrouter' ? '标准价'
      : selection.model ? '未知价目' : null
  const isPeak = !!rate && rate.kind === 'deepseek' && !state.isValley

  const [open, setOpen] = React.useState(false)
  const rootRef = React.useRef<HTMLSpanElement | null>(null)
  const panelRef = React.useRef<HTMLDivElement | null>(null)
  const detailsId = React.useId()
  // DSH 0.2.2-rc.5 起 primitives 不再导出 useAnchoredPosition，改为 CSS 锚点定位：
  // 锚点元素挂 anchor-name，面板挂 position-anchor，偏移由 .bill-panel 的 CSS 承担。
  const anchorName = '--dsh-bill-' + String(detailsId).replaceAll(':', '')
  useDismissOnOutsidePointer(rootRef, open, setOpen, panelRef)

  React.useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  // 用到非 DeepSeek 模型时才去取 OpenRouter 价目；DeepSeek 用户完全不联网。
  React.useEffect(() => {
    if (needsOpenRouterPricing(selection.model, selection.provider)) loadOpenRouterPricing(false)
  }, [selection.model, selection.provider, pricing.loadedAt])

  // 子 agent 可能跑在别的 provider 上：它们也要 OpenRouter 价目才能估价。
  React.useEffect(() => {
    for (const child of children) {
      if (needsOpenRouterPricing(child.model, child.provider)) {
        loadOpenRouterPricing(false)
        return
      }
    }
  }, [children, pricing.loadedAt])

  // 子会话的投影不一定已经在客户端手里（子 agent 可能在连接之前就跑了）：
  // 显式读一次，之后由 Host 的投影推送保持更新。
  const requestedRef = React.useRef<Set<string>>(new Set())
  React.useEffect(() => {
    const refresh = props.refreshChildProjections
    if (!refresh) return
    for (const child of children) {
      if (requestedRef.current.has(child.id)) continue
      requestedRef.current.add(child.id)
      try {
        refresh(child.id)
      } catch {
        /* 读不到就跳过：这个子 agent 不计入 */
      }
    }
  }, [children, props.refreshChildProjections])

  const rows: Array<[string, string]> = []
  const bucket = (cny: number, usd: number): string =>
    cny > 0 || usd > 0 ? formatBucket(cny, usd, fallbackCurrency) : '—'
  rows.push(['缓存命中', bucket(ledger.CNY.hit, ledger.USD.hit)])
  rows.push(['缓存未命中', bucket(ledger.CNY.miss, ledger.USD.miss)])
  rows.push(['输出', bucket(ledger.CNY.out, ledger.USD.out)])
  rows.push([
    '搜索/抓取',
    search.count === 0
      ? '无'
      : `${search.count} 次` + (searchAmount > 0 && searchUnit ? ` · ${formatMoney(searchAmount, searchUnit.currency)}` : ''),
  ])
  rows.push(['模型', selection.model ? `${selection.provider ? selection.provider + '/' : ''}${selection.model}` : '未知'])
  rows.push(['计价口径', rate ? rate.source : '未知模型（没有价目，不计价）'])
  if (ledger.unpriced > 0) rows.push(['未计价调用', `${ledger.unpriced} 次（未找到价目）`])
  if (children.length > 0) {
    const childTotals: CurrencyTotals = {
      CNY: childCosts.totals.CNY,
      USD: childCosts.totals.USD,
    }
    rows.push([
      '子 agent',
      `${children.length} 个 · ${formatTotals(childTotals, fallbackCurrency)}`,
    ])
    for (const item of childCosts.items) {
      if (item.totals.CNY.total <= 0 && item.totals.USD.total <= 0) continue
      rows.push([
        `子 agent · ${item.label}`,
        formatTotals({ CNY: item.totals.CNY, USD: item.totals.USD }, fallbackCurrency),
      ])
    }
    if (childCosts.totals.unpriced > 0) {
      rows.push(['子 agent 未计价', `${childCosts.totals.unpriced} 次（未找到价目）`])
    }
  }
  if (rate && rate.kind === 'deepseek') {
    rows.push(['时段', state.isValley ? (state.isWorkday ? '空闲时段（夜间/午休）' : '空闲时段（周末/节假日）') : '高峰时段'])
    rows.push(['距切换', formatHms(state.remainingSec) + (state.isValley ? '（到下次高峰）' : '（到低谷）')])
  } else {
    rows.push(['时段', rate && rate.kind === 'openrouter' ? '不适用（OpenRouter 统一价）' : '—'])
    rows.push(['距切换', '—'])
  }

  // 连模型都还不知道（还没选模型）时整个 pill 不出现；
  // 选了模型但查不到价目时，只显示「未知价目」，不显示金额。
  if (name === null && cost === null) return null

  return React.createElement(
    'span',
    { className: 'bill-anchor', ref: rootRef, style: { anchorName } as React.CSSProperties },
    React.createElement(
      'button',
      {
        className: 'bill-pill',
        type: 'button',
        onClick: () => setOpen((v) => !v),
        'aria-expanded': open,
        'aria-haspopup': 'dialog',
        'aria-controls': detailsId,
      },
      React.createElement(BillIcon, null),
      React.createElement(
        'span',
        { className: 'bill-label' },
        name === null ? null : React.createElement('span', { className: isPeak ? 'bill-peak' : '' }, name),
        name === null || cost === null ? null : React.createElement('span', { className: 'bill-sep', 'aria-hidden': true }, '·'),
        cost === null ? null : React.createElement('span', { className: 'bill-cost' }, cost),
      ),
    ),
    open
      ? createPortal(
          React.createElement(
            'div',
            {
              id: detailsId,
              ref: panelRef,
              className: 'bill-panel',
              role: 'dialog',
              'aria-label': 'DeepSeek 峰谷计费详情',
              style: { positionAnchor: anchorName } as React.CSSProperties,
            },
            React.createElement(
              'div',
              { className: 'bill-title' },
              React.createElement(
                'span',
                { className: 'bill-title-label' },
                React.createElement(BillIcon, null),
                '会话开销',
              ),
              React.createElement('span', { className: 'bill-title-value' }, cost ?? '—'),
            ),
            React.createElement('div', { className: 'bill-rule' }),
            React.createElement(
              'dl',
              { className: 'bill-details' },
              ...rows
                .map(([label, value]) => [
                  React.createElement('dt', { key: 'dt-' + label }, label),
                  React.createElement('dd', { key: 'dd-' + label }, value),
                ])
                .reduce((all: React.ReactElement[], pair) => all.concat(pair), []),
            ),
          ),
          document.body,
        )
      : null,
  )
}

/** 座位注册时直接用组件本身：slot 注入的 hooks 是作为 props 传进来的，
 * 任何包装层都必须原样透传，否则 useTokenUsage / useModelSelection 会丢。 */
const ComposerPill = BillPill

/* ------------------------------------------------------------------
 * 宿主接口（最小局部类型，完整类型在宿主应用里）
 * ------------------------------------------------------------------ */

/** 座位注册项。 */
interface SlotRegistration {
  name: string
  id: string
  order?: number
  inject?: (sessionId: string) => {
    hooks?: Record<string, unknown>
    refreshChildProjections?: (sessionId: string) => void
  }
}

/** 最小局部 slots 服务。 */
interface SlotsService {
  inject(key: string, callback: () => unknown): () => void
  register(options: SlotRegistration, component: React.ComponentType<any>): unknown
}

/** 最小局部 sessions 服务。 */
interface SessionsService {
  binding(sessionId: string): {
    session?: { projections?: { faceOf(name: string): unknown } }
  } | undefined
  /** 会话列表快照（含各会话的投影值）。 */
  list?: { getSnapshot(): unknown; subscribe(listener: () => void): () => void }
  /** 显式读一次某个会话的投影。 */
  refreshProjections?(sessionId: string): Promise<void>
}

/** Client plugin body: owns the label's style tag and both conversation seats. */
export function apply(ctx: Context): void {
  const slots = ctx.get('slots') as SlotsService | undefined
  if (slots === undefined) return
  const sessions = (ctx as unknown as { sessions?: SessionsService }).sessions

  ctx.effect(() => {
    const tag = document.createElement('style')
    tag.dataset.plugin = PLUGIN_ID
    tag.textContent = badgeCss
    document.head.appendChild(tag)
    return () => {
      tag.remove()
    }
  }, 'dsh-bill: styles')

  slots.inject('conversation.composer.dock', () =>
    slots.register(
      {
        name: 'conversation.composer.dock',
        id: 'bill-cost',
        order: 0.5,
        inject: (sessionId: string) => {
          const binding = sessions?.binding(sessionId)
          const session = binding && binding.session
          const projections = session && session.projections
          const list = sessions?.list
          const hooks: Record<string, unknown> = projections
            ? {
              modelSelection: projections.faceOf('modelSelection'),
              tokenUsage: projections.faceOf('tokenUsage'),
            }
            : {}
          // 会话列表：子 agent 的目录与用量都在里面。
          if (list) hooks.sessionList = list
          return {
            hooks,
            // 子 agent 的会话可能在客户端连上之前就跑了：显式补读一次投影。
            refreshChildProjections: (childId: string) => {
              void sessions?.refreshProjections?.(childId)
            },
          }
        },
      },
      ComposerPill,
    ),
  )
  try {
    slots.inject('conversation.chat.assistant-actions', () =>
      slots.register(
        { name: 'conversation.chat.assistant-actions', id: 'bill-turn-cost', order: 0 },
        TurnCostLabel,
      ),
    )
  } catch {
    /* 宿主没有这个座位时忽略 */
  }
}
