/**
 * Smoke test for the shipped browser bundle (lib/client.js).
 *
 * Simulates the Web shell's client-module loader: stubs
 * `window.__ModuleLoader__`, evaluates the bundle, materializes the lazy
 * factory with a `require` that answers only platform modules, then asserts
 * the exported API, the two slot registrations, the peak/valley calendar
 * (weekday + statutory holidays) and the cost math.
 *
 * The platform-module stub intentionally exposes only what DSH 0.2.2-rc.5
 * provides (`useDismissOnOutsidePointer`; `useAnchoredPosition` is gone), so a
 * regression to the removed API fails here instead of silently crashing the
 * composer dock at runtime.
 */
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const code = await readFile(new URL('../lib/client.js', import.meta.url), 'utf8')

let registered = null
globalThis.window = {
  __ModuleLoader__: {
    load(entry) {
      registered = entry
    },
  },
  setInterval: () => 0,
  clearInterval: () => {},
  localStorage: { getItem: () => null, setItem: () => {} },
}
globalThis.document = {
  createElement(tag) {
    return {
      tag,
      dataset: {},
      className: '',
      textContent: '',
      children: [],
      appendChild(child) {
        this.children.push(child)
      },
      remove() {},
    }
  },
  createElementNS(ns, tag) {
    return {
      tag,
      ns,
      attrs: {},
      children: [],
      setAttribute(key, value) {
        this.attrs[key] = value
      },
      appendChild(child) {
        this.children.push(child)
      },
    }
  },
  createTextNode(text) {
    return { text }
  },
  head: { appendChild() {} },
  body: {},
  addEventListener() {},
  removeEventListener() {},
}

const reactStub = {
  createElement: (...args) => ({ args }),
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useEffect() {},
  useRef: () => ({ current: null }),
  useId: () => ':r0:',
  useMemo: (fn) => fn(),
}

const requireStub = (id) => {
  if (id === 'react') return reactStub
  if (id === 'react-dom') return { createPortal: (node) => node }
  if (id === '@deepseek-ai/dsh-client-ui-primitives') {
    // DSH 0.2.2-rc.5 surface: no useAnchoredPosition.
    return { useDismissOnOutsidePointer() {} }
  }
  throw new Error(`unexpected require: ${id}`)
}

new Function('require', code)(requireStub)
assert.ok(registered, 'bundle did not register with __ModuleLoader__')
assert.equal(registered.id, 'dsh-bill', 'bundle id mismatch')

const api = registered.factory(requireStub)
for (const name of [
  'apply',
  'computeState',
  'costOf',
  'formatHms',
  'formatMoney',
  'formatTotals',
  'formatBucket',
  'resolveRate',
  'priceUsage',
  'openRouterCandidates',
  'lookupOpenRouterRate',
  'isDeepSeekProvider',
  'usesDeepSeekPricing',
  'needsOpenRouterPricing',
  'collectChildAgents',
  'inject',
]) {
  assert.equal(typeof api[name], name === 'inject' ? 'object' : 'function', `missing export: ${name}`)
}
assert.deepEqual(api.inject, ['slots', 'sessions'], 'client plugin must require slots + sessions')

// --- apply(): both seats register, composer pill sits between activity and usage
const registrations = []
api.apply({
  get: (name) =>
    name === 'slots'
      ? {
          inject: (_slot, callback) => callback(),
          register: (options, component) => {
            registrations.push({ options, component })
            return {}
          },
        }
      : undefined,
  effect: (fn) => {
    fn()
    return () => {}
  },
  sessions: {
    binding: () => ({
      session: { projections: { faceOf: () => ({ getSnapshot: () => undefined, subscribe: () => () => {} }) } },
    }),
  },
})
assert.deepEqual(
  registrations.map((entry) => entry.options.name).sort(),
  ['conversation.chat.assistant-actions', 'conversation.composer.dock'],
  'expected composer pill + per-turn label',
)
const composer = registrations.find((entry) => entry.options.name === 'conversation.composer.dock')
assert.equal(composer.options.order, 0.5, 'composer pill must sit after activity (0) and before usage (1)')

// --- peak/valley calendar: Beijing wall clock, weekday + statutory holidays
const bj = (year, month, day, hour, minute) => Date.UTC(year, month - 1, day, hour, minute, 0) - 8 * 3600 * 1000

let state = api.computeState(bj(2026, 11, 20, 10, 30)) // Friday
assert.equal(state.isValley, false, 'Friday 10:30 must be peak')
assert.equal(state.remainingSec, 1.5 * 3600, 'peak ends at 12:00')

state = api.computeState(bj(2026, 11, 20, 19, 0)) // Friday after work
assert.equal(state.isValley, true, 'Friday 19:00 must be valley')
assert.equal(state.remainingSec, 62 * 3600, 'next peak is Monday 09:00 (62h)')

state = api.computeState(bj(2026, 11, 21, 10, 30)) // Saturday
assert.equal(state.isValley, true, 'Saturday 10:30 must be valley regardless of the hour')
assert.equal(state.remainingSec, 46.5 * 3600, 'next peak is Monday 09:00')

state = api.computeState(bj(2026, 10, 2, 10, 30)) // 国庆
assert.equal(state.isValley, true, 'statutory holiday all day is valley')
assert.equal(state.remainingSec, 142.5 * 3600, 'next peak after the October holiday')

state = api.computeState(bj(2027, 2, 8, 10, 30)) // 春节
assert.equal(state.isValley, true, '2027 Spring Festival weekday is valley')

state = api.computeState(bj(2027, 10, 8, 10, 30)) // Friday after 国庆
assert.equal(state.isValley, false, '2027-10-08 Friday 10:30 must be peak')

assert.equal(api.formatHms(0), '00:00:00')
assert.equal(api.formatHms(3661), '01:01:01')
assert.equal(api.formatHms(62 * 3600), '62:00:00')

// --- cost math: per-million prices, peak = 2x valley, pro = 6x flash
const usage = {
  uncachedInputTokens: 40_000,
  cacheReadTokens: 1_560_000,
  cacheWriteTokens: 0,
  outputTokens: 25_000,
}
const flashValley = api.costOf(usage, 'deepseek-flash', true)
const flashPeak = api.costOf(usage, 'deepseek-flash', false)
const proPeak = api.costOf(usage, 'deepseek-v4-pro', false)
assert.ok(Math.abs(flashValley - 0.1712) < 1e-9, `flash valley = ${flashValley}`)
assert.ok(Math.abs(flashPeak - flashValley * 2) < 1e-9, 'peak must be exactly twice valley')
assert.ok(Math.abs(proPeak - 1.503) < 1e-9, `pro peak = ${proPeak}`)
assert.equal(api.formatMoney(0), '¥0')
assert.equal(api.formatMoney(0.1712), '¥0.1712')
assert.equal(api.formatMoney(1.5), '¥1.50')
assert.equal(api.formatMoney(1234.5), '¥1234.5')

// --- 导入的其他模型：改用 OpenRouter 价目估价（美元）
// 假目录：只放两个模型，单位是「美元 / 百万 token」。
const rates = new Map([
  ['openai/gpt-4o', { cacheHit: 1.25, cacheMiss: 2.5, cacheWrite: 2.5, output: 10, webSearch: 0 }],
  ['deepseek/deepseek-v4-pro', { cacheHit: 0.28, cacheMiss: 0.27, cacheWrite: 0.27, output: 1.1, webSearch: 0 }],
])

// DeepSeek 官方通道：人民币 + 峰谷分档。
const deepSeekRate = api.resolveRate('deepseek-v4-pro', 'deepseek-official', rates)
assert.equal(deepSeekRate.kind, 'deepseek', 'deepseek provider must use the official price table')
assert.equal(deepSeekRate.currency, 'CNY')
assert.equal(deepSeekRate.tiered, true)
assert.ok(Math.abs(deepSeekRate.cacheMiss[1] - 9) < 1e-9, 'peak miss price = 9 元/百万')

// OpenRouter 通道：美元、统一价、没有峰谷分档。
const openRouterRate = api.resolveRate('openai/gpt-4o', 'openrouter', rates)
assert.equal(openRouterRate.kind, 'openrouter', 'openrouter provider must use the OpenRouter price list')
assert.equal(openRouterRate.currency, 'USD')
assert.equal(openRouterRate.tiered, false)
assert.ok(Math.abs(openRouterRate.cacheMiss[0] - openRouterRate.cacheMiss[1]) < 1e-9, 'OpenRouter has no peak/valley tier')

// 裸模型名 + 已知 provider：按厂商前缀补全后能命中。
const bareRate = api.resolveRate('gpt-4o', 'openai', rates)
assert.equal(bareRate.kind, 'openrouter', 'bare model id must resolve through the provider prefix')
assert.equal(bareRate.source, 'OpenRouter 价目 · openai/gpt-4o')

// 大小写与分隔符不同也要命中（DSH 里的模型 id 常见 MiniMax-M2.7 这种写法）。
const minimaxRates = new Map([
  ['minimax/minimax-m2.7', { cacheHit: 0.6, cacheMiss: 0.6, cacheWrite: 0.6, output: 1.8, webSearch: 0 }],
])
const minimaxRate = api.resolveRate('MiniMax-M2.7', 'minimax-cn', minimaxRates)
assert.ok(minimaxRate, 'model id casing must not break the lookup')
assert.equal(minimaxRate.kind, 'openrouter')
assert.equal(minimaxRate.source, 'OpenRouter 价目 · minimax/minimax-m2.7')

// 经 OpenRouter 走的 DeepSeek 模型也按 OpenRouter 价目，不套官方峰谷表。
const routedDeepSeek = api.resolveRate('deepseek/deepseek-v4-pro', 'openrouter', rates)
assert.equal(routedDeepSeek.kind, 'openrouter')
assert.equal(routedDeepSeek.currency, 'USD')

// 查不到的模型不硬套 Flash 的价。
assert.equal(api.resolveRate('my-private-model', 'my-proxy', rates), null, 'unknown model must stay unpriced')
assert.equal(api.resolveRate('', '', rates), null, 'a missing model id must stay unpriced')
assert.equal(
  api.resolveRate('', 'deepseek-official', rates),
  null,
  'a missing model id must not fall back to the DeepSeek flash table',
)
assert.equal(api.needsOpenRouterPricing('deepseek-v4-pro', 'deepseek-official'), false)
assert.equal(api.needsOpenRouterPricing('gpt-4o', 'openai'), true)
assert.equal(api.needsOpenRouterPricing('', ''), false, 'no model id means nothing to look up')

// 金额：OpenRouter 用美元，DeepSeek 用人民币。
const openRouterCost = api.priceUsage(
  { uncachedInputTokens: 1_000_000, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 1_000_000 },
  'openai/gpt-4o',
  'openrouter',
  true,
  rates,
)
assert.equal(openRouterCost.known, true)
assert.equal(openRouterCost.currency, 'USD')
assert.ok(Math.abs(openRouterCost.amount - 12.5) < 1e-9, `openrouter cost = ${openRouterCost.amount}`)
assert.equal(api.formatMoney(openRouterCost.amount, 'USD'), '$12.50')

const deepSeekCost = api.priceUsage(
  { uncachedInputTokens: 1_000_000, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 },
  'deepseek-flash',
  'deepseek-official',
  false,
  rates,
)
assert.equal(deepSeekCost.currency, 'CNY')
assert.ok(Math.abs(deepSeekCost.amount - 2) < 1e-9, `deepseek peak cost = ${deepSeekCost.amount}`)

// 两种币种同时出现时并列显示，不做汇率换算。
assert.equal(api.formatTotals({ CNY: { total: 1.5 }, USD: { total: 0.25 } }, 'CNY'), '¥1.50 · $0.25')
assert.equal(api.formatTotals({ CNY: { total: 0 }, USD: { total: 0 } }, 'USD'), '$0')

// --- 子 agent 的开销：目录 → 各自的用量 → 按各自的模型计价
// 父会话的 subagentCatalog 投影列出直接子会话；每个子会话有自己的
// tokenUsage 与 modelSelection 投影。
const projections = {
  'parent-1': {
    values: {
      subagentCatalog: [
        { id: 'child-a', mode: 'one-shot', label: 'worker' },
        { id: 'child-ext', mode: 'external', label: 'outside' },
        { id: 'child-b', mode: 'continuable', name: 'helper' },
      ],
    },
  },
  'child-a': {
    values: {
      tokenUsage: { uncachedInputTokens: 1000, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 500 },
      modelSelection: {
        lastUsed: { provider: 'deepseek-account', model: 'deepseek-flash' },
        next: { provider: 'deepseek-account', model: 'deepseek-flash' },
      },
      subagentCatalog: [{ id: 'grand-a', mode: 'one-shot', label: 'nested' }],
    },
  },
  'grand-a': {
    values: {
      tokenUsage: { uncachedInputTokens: 10, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 5 },
      modelSelection: {
        lastUsed: { provider: 'openrouter', model: 'openai/gpt-4o' },
        next: { provider: 'openrouter', model: 'openai/gpt-4o' },
      },
    },
  },
  'child-b': {
    values: {
      tokenUsage: { uncachedInputTokens: 7, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 3 },
    },
  },
}
const children = api.collectChildAgents(projections, 'parent-1')
assert.equal(children.length, 3, 'external children have no local session and must be skipped')
assert.deepEqual(children.map((child) => child.id), ['child-a', 'grand-a', 'child-b'], 'children are collected depth-first')
assert.equal(children[0].label, 'worker')
assert.equal(children[0].model, 'deepseek-flash', 'a child is priced with its own model')
assert.equal(children[0].provider, 'deepseek-account')
assert.equal(children[0].usage.outputTokens, 500)
assert.equal(children[1].model, 'openai/gpt-4o', 'grandchildren are counted too')
assert.equal(children[2].model, '', 'a child without a model projection stays unpriced')

// 子 agent 走自己的 provider：deepseek-account 仍是官方峰谷价（人民币）。
const childRate = api.resolveRate(children[0].model, children[0].provider, rates)
assert.equal(childRate.kind, 'deepseek', 'a child on the DeepSeek account is priced with the official table')
assert.equal(childRate.currency, 'CNY')
// 子 agent 走 OpenRouter：美元估价。
const childRouterRate = api.resolveRate(children[1].model, children[1].provider, rates)
assert.equal(childRouterRate.kind, 'openrouter')
assert.equal(childRouterRate.currency, 'USD')

// 没有父会话就没有子 agent；环状的目录也不会把遍历带进死循环。
assert.deepEqual(api.collectChildAgents(projections, undefined), [])
assert.deepEqual(
  api.collectChildAgents({ p: { values: { subagentCatalog: [{ id: 'p', mode: 'one-shot' }] } } }, 'p'),
  [],
  'a catalog cycle must not loop forever',
)

console.log('smoke ok: bundle loads, both seats register, calendar + cost math correct, subagent usage collected')
