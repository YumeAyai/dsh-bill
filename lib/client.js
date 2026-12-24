window.__ModuleLoader__.load({
	id: "dsh-bill",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		//#region \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		//#endregion
		let react = require("react");
		react = __toESM(react, 1);
		let react_dom = require("react-dom");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		//#region src/client/badge-css.ts
		/**
		* dsh-bill — 浏览器半边的样式表。
		*
		* 只用宿主已有的 CSS 变量（--dsw-* / --dsh-*），不覆盖宿主的排版；
		* 面板用 CSS 锚点定位（position-anchor / anchor()），不依赖 JS 计算坐标。
		*/
		const badgeCss = `
.bill-anchor {
  display: inline-flex;
  flex: 0 0 auto;
  min-width: 0;
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
}
.bill-pill {
  display: inline-flex;
  box-sizing: border-box;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 1px 8px;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: 0 0;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-variant-numeric: tabular-nums;
  line-height: inherit;
  white-space: nowrap;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
}
.bill-pill svg { flex: none; width: 14px; height: 14px; }
.bill-pill:hover,
.bill-pill[aria-expanded='true'] {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}
.bill-pill:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.bill-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bill-peak { color: var(--dsw-alias-label-warning, #c9801a); }
.bill-sep { color: var(--dsw-alias-separator-primary); margin: 0 6px; }
.bill-panel {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  width: max-content;
  min-width: min(300px, calc(100vw - 24px));
  max-width: min(440px, calc(100vw - 24px));
  max-height: calc(100dvh - 12px - max(12px, var(--dsh-frame-overlay-top, 12px)));
  overflow: hidden auto;
  padding: 16px;
  border: 0;
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-specific-menu);
  backdrop-filter: var(--dsw-menu-backdrop-filter);
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  cursor: default;
  position-area: none;
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  bottom: max(12px, calc(anchor(top) + 8px));
  left: max(12px, anchor(left));
  right: 12px;
  place-self: end start;
  height: fit-content;
  min-height: 0;
  margin: 0;
  position-try-fallbacks: --dsh-stat-window, --dsh-stat-opposite, --dsh-stat-wide-opposite, --dsh-stat-tall, --dsh-stat-viewport;
}
.bill-title {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.bill-title-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.bill-title-label svg { flex: none; width: 14px; height: 14px; }
.bill-title-value { font-variant-numeric: tabular-nums; }
.bill-rule { border-top: 0.5px solid var(--dsw-alias-border-l2); margin-bottom: 10px; }
.bill-details {
  display: grid;
  grid-template-columns: minmax(76px, auto) minmax(0, 1fr);
  gap: 6px 16px;
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
}
.bill-details dt,
.bill-details dd { min-width: 0; margin: 0; }
.bill-details dd {
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.bill-turn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  font-variant-numeric: tabular-nums;
  line-height: calc(24px + var(--dsh-content-font-delta, 0px));
  color: inherit;
  white-space: nowrap;
}
.bill-turn-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bill-turn svg {
  flex: none;
  width: calc(15px + var(--dsh-content-font-delta, 0px));
  height: calc(15px + var(--dsh-content-font-delta, 0px));
}

`;
		//#endregion
		//#region src/client/index.ts
		const inject = ["slots", "sessions"];
		const PLUGIN_ID = "dsh-bill";
		const BEIJING_OFFSET_MS = 288e5;
		const DAY_MS = 864e5;
		/** 高峰时段：北京时间 09:00–12:00、14:00–18:00（仅工作日）。 */
		const PEAK_WINDOWS = [{
			start: 32400,
			end: 43200
		}, {
			start: 50400,
			end: 64800
		}];
		/**
		* 中国法定节假日放假区间。
		* 只列“放假”区间；调休上班的周末按 DeepSeek 公告仍按空闲时段计费，
		* 因此无需维护补班表。每年国务院公布新年份安排后在这里追加。
		* 2026：国办发明电〔2025〕7号；2027：国办发明电〔2026〕10号。
		*/
		const HOLIDAY_RANGES = [
			["2026-01-01", "2026-01-03"],
			["2026-02-15", "2026-02-23"],
			["2026-04-04", "2026-04-06"],
			["2026-05-01", "2026-05-05"],
			["2026-06-19", "2026-06-21"],
			["2026-09-25", "2026-09-27"],
			["2026-10-01", "2026-10-07"],
			["2027-01-01", "2027-01-03"],
			["2027-02-05", "2027-02-13"],
			["2027-04-03", "2027-04-05"],
			["2027-05-01", "2027-05-05"],
			["2027-06-09", "2027-06-09"],
			["2027-09-15", "2027-09-15"],
			["2027-10-01", "2027-10-07"]
		];
		/** YYYY-MM-DD → 该日 00:00（北京时间）的纪元毫秒，便于区间比较。 */
		const dayKeyToMs = (key) => {
			const [y, m, d] = key.split("-").map(Number);
			return Date.UTC(y, m - 1, d) - BEIJING_OFFSET_MS;
		};
		const HOLIDAY_MS = HOLIDAY_RANGES.map(([from, to]) => [dayKeyToMs(from), dayKeyToMs(to)]);
		const pad = (n) => String(n).padStart(2, "0");
		/** 该时刻是否是北京的周一至周五且不在法定节假日区间内。 */
		function isWorkday(now) {
			const d = new Date(now + BEIJING_OFFSET_MS);
			const weekday = d.getUTCDay();
			if (weekday === 0 || weekday === 6) return false;
			const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - BEIJING_OFFSET_MS;
			for (const [from, to] of HOLIDAY_MS) if (midnight >= from && midnight <= to) return false;
			return true;
		}
		/** 该时刻所在北京日期的 00:00（纪元毫秒）。 */
		function beijingMidnight(now) {
			const shifted = now + BEIJING_OFFSET_MS;
			return Math.floor(shifted / DAY_MS) * DAY_MS - BEIJING_OFFSET_MS;
		}
		/** 下一段真正的高峰起点（跳过周末与节假日）；找不到时回退到 7 天后。 */
		function nextPeakStart(now) {
			const midnight = beijingMidnight(now);
			for (let offset = 0; offset <= 32; offset += 1) {
				const dayMs = midnight + offset * DAY_MS;
				if (!isWorkday(dayMs + 1e3)) continue;
				for (const window of PEAK_WINDOWS) {
					const startMs = dayMs + window.start * 1e3;
					if (startMs > now) return startMs;
				}
			}
			return now + 7 * DAY_MS;
		}
		/** Format a seconds count as HH:MM:SS. */
		function formatHms(total) {
			const clamped = Math.max(0, Math.floor(total));
			const h = Math.floor(clamped / 3600);
			const m = Math.floor(clamped % 3600 / 60);
			const s = clamped % 60;
			return `${pad(h)}:${pad(m)}:${pad(s)}`;
		}
		/**
		* 计算某一时刻的峰谷状态。
		* 高峰 = 周一至周五（不含中国法定节假日）且落在 09:00–12:00 / 14:00–18:00；
		* 其余（夜间、周末、法定节假日全天）为低谷。
		*/
		function computeState(now) {
			const d = new Date(now + BEIJING_OFFSET_MS);
			const h = d.getUTCHours();
			const m = d.getUTCMinutes();
			const s = d.getUTCSeconds();
			const secOfDay = h * 3600 + m * 60 + s;
			const workday = isWorkday(now);
			const peak = workday ? PEAK_WINDOWS.find((w) => secOfDay >= w.start && secOfDay < w.end) : void 0;
			const isValley = peak === void 0;
			let remainingSec;
			if (peak !== void 0) remainingSec = peak.end - secOfDay;
			else remainingSec = Math.max(0, Math.round((nextPeakStart(now) - now) / 1e3));
			return {
				isValley,
				remainingSec,
				beijing: `${pad(h)}:${pad(m)}:${pad(s)}`,
				dayKey: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
				isWorkday: workday
			};
		}
		const PRICES = {
			flash: {
				cacheHit: [.02, .04],
				cacheMiss: [1, 2],
				output: [4, 8]
			},
			pro: {
				cacheHit: [.15, .3],
				cacheMiss: [4.5, 9],
				output: [13.5, 27]
			}
		};
		/** 模型 id → 价目表；旧名 deepseek-v4-flash 等仍按 flash 计。 */
		function priceOf(modelId) {
			return String(modelId || "").toLowerCase().includes("pro") ? {
				key: "pro",
				table: PRICES.pro
			} : {
				key: "flash",
				table: PRICES.flash
			};
		}
		const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models";
		const OPENROUTER_CACHE_KEY = "dsh-bill:openrouter-pricing";
		const OPENROUTER_TTL_MS = 864e5;
		/** provider id → OpenRouter 上的厂商前缀；给裸模型名补前缀用。 */
		const OPENROUTER_PREFIX = {
			openai: "openai",
			"openai-codex": "openai",
			anthropic: "anthropic",
			google: "google",
			"google-vertex": "google",
			"google-ai-ultra": "google",
			deepseek: "deepseek",
			xai: "x-ai",
			moonshotai: "moonshotai",
			"moonshotai-cn": "moonshotai",
			"kimi-coding": "moonshotai",
			mistral: "mistralai",
			zai: "z-ai",
			"zai-coding-cn": "z-ai",
			"qwen-token-plan": "qwen",
			"qwen-token-plan-cn": "qwen",
			"qwen-token-plan-individual": "qwen",
			"qwen-token-plan-individual-cn": "qwen",
			minimax: "minimax",
			"minimax-cn": "minimax",
			xiaomi: "xiaomi",
			"xiaomi-token-plan-cn": "xiaomi",
			"xiaomi-token-plan-sgp": "xiaomi",
			"xiaomi-token-plan-ams": "xiaomi",
			perplexity: "perplexity",
			openrouter: "openrouter"
		};
		/** OpenRouter 价目缓存：id → 每百万 token 的单价（USD）。 */
		const pricingState = {
			rates: /* @__PURE__ */ new Map(),
			loadedAt: 0,
			loading: false,
			failed: false,
			listeners: /* @__PURE__ */ new Set()
		};
		function notifyPricingListeners() {
			for (const listener of Array.from(pricingState.listeners)) listener();
		}
		/** 解析单价；负数（路由器模型的 -1 占位）视为没有价目。 */
		function priceNumber(value) {
			if (value === null || value === void 0) return null;
			const n = typeof value === "number" ? value : Number(value);
			if (!Number.isFinite(n) || n < 0) return null;
			return n;
		}
		/** 读本地缓存的价目（24 小时内直接复用，避免每次开面板都联网）。 */
		function readCachedPricing() {
			try {
				const raw = window.localStorage.getItem(OPENROUTER_CACHE_KEY);
				if (!raw) return null;
				const parsed = JSON.parse(raw);
				if (!parsed || typeof parsed.loadedAt !== "number") return null;
				if (Date.now() - parsed.loadedAt > OPENROUTER_TTL_MS) return null;
				const rates = /* @__PURE__ */ new Map();
				for (const entry of Object.entries(parsed.rates || {})) {
					const value = entry[1];
					if (!value) continue;
					rates.set(entry[0], {
						cacheHit: Number(value.cacheHit) || 0,
						cacheMiss: Number(value.cacheMiss) || 0,
						cacheWrite: Number(value.cacheWrite) || 0,
						output: Number(value.output) || 0,
						webSearch: Number(value.webSearch) || 0,
						created: Number(value.created) || 0
					});
				}
				return {
					loadedAt: parsed.loadedAt,
					rates
				};
			} catch {
				return null;
			}
		}
		/** 把价目写进本地缓存；写不下就算了。 */
		function saveCachedPricing(rates, loadedAt) {
			try {
				const plain = {};
				for (const entry of rates) plain[entry[0]] = entry[1];
				window.localStorage.setItem(OPENROUTER_CACHE_KEY, JSON.stringify({
					loadedAt,
					rates: plain
				}));
			} catch {}
		}
		/**
		* 拉取 OpenRouter 的模型目录并换成每百万 token 的单价。
		* 只在真的用到非 DeepSeek 模型时才触发；失败时静默降级为「未知价目」。
		*/
		function loadOpenRouterPricing(force) {
			if (!force && pricingState.rates.size > 0 && Date.now() - pricingState.loadedAt < OPENROUTER_TTL_MS) return;
			if (pricingState.loading) return;
			if (!force) {
				const cached = readCachedPricing();
				if (cached) {
					pricingState.rates = cached.rates;
					pricingState.loadedAt = cached.loadedAt;
					notifyPricingListeners();
					return;
				}
			}
			pricingState.loading = true;
			fetch(OPENROUTER_MODELS_URL, { headers: { accept: "application/json" } }).then((response) => {
				if (!response || !response.ok) throw new Error("openrouter models: " + (response && response.status));
				return response.json();
			}).then((body) => {
				const rates = /* @__PURE__ */ new Map();
				const list = body && Array.isArray(body.data) ? body.data : [];
				for (const entry of list) {
					if (!entry || typeof entry.id !== "string") continue;
					const pricing = entry.pricing || {};
					const prompt = priceNumber(pricing.prompt);
					const completion = priceNumber(pricing.completion);
					if (prompt === null || completion === null) continue;
					const cacheRead = priceNumber(pricing.input_cache_read) ?? priceNumber(pricing.cache_read) ?? prompt;
					const cacheWrite = priceNumber(pricing.input_cache_write) ?? priceNumber(pricing.cache_write) ?? prompt;
					const webSearch = priceNumber(pricing.web_search) ?? 0;
					rates.set(entry.id, {
						cacheHit: cacheRead * 1e6,
						cacheMiss: prompt * 1e6,
						cacheWrite: cacheWrite * 1e6,
						output: completion * 1e6,
						webSearch,
						created: typeof entry.created === "number" ? entry.created : 0
					});
				}
				pricingState.rates = rates;
				pricingState.loadedAt = Date.now();
				pricingState.failed = rates.size === 0;
				saveCachedPricing(rates, pricingState.loadedAt);
				notifyPricingListeners();
			}).catch(() => {
				pricingState.failed = true;
			}).finally(() => {
				pricingState.loading = false;
				notifyPricingListeners();
			});
		}
		/** 订阅价目变化；价目到位后重算一次金额。 */
		function usePricingCatalog() {
			const [, bump] = react.useState(0);
			react.useEffect(() => {
				const listener = () => bump((value) => value + 1);
				pricingState.listeners.add(listener);
				return () => {
					pricingState.listeners.delete(listener);
				};
			}, []);
			return pricingState;
		}
		/** 该 provider 是否走 DeepSeek 官方通道（自有峰谷价目、人民币计价）。 */
		function isDeepSeekProvider(providerId) {
			return /^deepseek/i.test(String(providerId || ""));
		}
		/**
		* 这个模型是否按 DeepSeek 官方峰谷价计价。
		* provider 以 deepseek 开头算官方通道；没有 provider 时，模型名以 deepseek
		* 开头（且不是「厂商/模型」形式）也算。
		* 模型 id 为空（还不知道用的哪个模型）时不算 —— 没有模型就没有价目，
		* 不拿 Flash 的价去凑。
		*/
		function usesDeepSeekPricing(modelId, providerId) {
			const model = String(modelId || "");
			if (model === "") return false;
			if (isDeepSeekProvider(providerId)) return true;
			if (providerId) return false;
			return /^deepseek/i.test(model) && model.indexOf("/") === -1;
		}
		/**
		* 这个模型要不要用 OpenRouter 的价目：
		* DeepSeek 官方通道不用；其余（用户导入的 provider / 模型）都要。
		*/
		function needsOpenRouterPricing(modelId, providerId) {
			if (String(modelId || "") === "") return false;
			return !usesDeepSeekPricing(modelId, providerId);
		}
		/** 某个模型在 OpenRouter 目录里的候选 id（按命中概率排序）。 */
		function openRouterCandidates(modelId, providerId) {
			const out = [];
			const push = (id) => {
				if (!id) return;
				const lower = id.toLowerCase();
				if (out.indexOf(id) === -1) out.push(id);
				if (out.indexOf(lower) === -1) out.push(lower);
			};
			const raw = String(modelId || "").replace(/^~/, "").trim();
			push(raw);
			const base = raw.split(":")[0];
			push(base);
			const provider = String(providerId || "").toLowerCase();
			const prefix = OPENROUTER_PREFIX[provider] || provider;
			if (prefix) {
				push(`${prefix}/${base}`);
				push(`${prefix}/${raw}`);
			}
			return out;
		}
		/** 归一化模型名：去掉分隔符与大小写差异，只留字母数字。 */
		function compactModelId(value) {
			return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
		}
		/** 目录 id 的厂商段（第一个 / 之前）。 */
		function vendorOf(catalogId) {
			const index = String(catalogId || "").indexOf("/");
			return index === -1 ? "" : String(catalogId).slice(0, index).toLowerCase();
		}
		/**
		* 在已加载的目录里查价目。
		* 依次尝试：精确 id → 厂商前缀补全 → 忽略大小写与分隔符的后缀匹配 →
		* 前缀近似（目录里只有更细的版本）。命中后一律带 approximate 标记。
		*/
		function lookupOpenRouterRate(modelId, providerId, rates) {
			if (!rates || rates.size === 0) return null;
			for (const id of openRouterCandidates(modelId, providerId)) {
				const hit = rates.get(id);
				if (hit) return {
					id,
					approximate: false,
					cacheHit: hit.cacheHit,
					cacheMiss: hit.cacheMiss,
					cacheWrite: hit.cacheWrite,
					output: hit.output,
					webSearch: hit.webSearch
				};
			}
			const base = String(modelId || "").replace(/^~/, "").trim().split(":")[0];
			const compact = compactModelId(base);
			const provider = String(providerId || "").toLowerCase();
			const prefix = OPENROUTER_PREFIX[provider] || provider;
			if (compact.length >= 3) {
				let best = null;
				let bestScore = -1;
				for (const entry of rates) {
					const catalogId = entry[0];
					if (!compactModelId(catalogId).endsWith(compact)) continue;
					const score = prefix && vendorOf(catalogId) === prefix ? 2 : 1;
					if (score > bestScore || score === bestScore && best !== null && (entry[1].created || 0) > (best[1].created || 0)) {
						best = entry;
						bestScore = score;
					}
				}
				if (best) {
					const hit = best[1];
					return {
						id: best[0],
						approximate: true,
						cacheHit: hit.cacheHit,
						cacheMiss: hit.cacheMiss,
						cacheWrite: hit.cacheWrite,
						output: hit.output,
						webSearch: hit.webSearch
					};
				}
			}
			for (const id of openRouterCandidates(modelId, providerId)) for (const separator of ["-", "."]) {
				const prefix2 = id + separator;
				let best = null;
				for (const entry of rates) {
					if (!entry[0].startsWith(prefix2)) continue;
					if (!best || (entry[1].created || 0) > (best[1].created || 0)) best = entry;
				}
				if (best) {
					const hit = best[1];
					return {
						id: best[0],
						approximate: true,
						cacheHit: hit.cacheHit,
						cacheMiss: hit.cacheMiss,
						cacheWrite: hit.cacheWrite,
						output: hit.output,
						webSearch: hit.webSearch
					};
				}
			}
			return null;
		}
		/**
		* 解析计价口径。
		* @returns null 表示没有价目（未知模型），不该计价。
		*/
		function resolveRate(modelId, providerId, rates) {
			const model = String(modelId || "");
			const provider = String(providerId || "");
			if (usesDeepSeekPricing(model, provider)) {
				const table = priceOf(model).table;
				return {
					kind: "deepseek",
					currency: "CNY",
					tiered: true,
					cacheHit: table.cacheHit,
					cacheMiss: table.cacheMiss,
					cacheWrite: table.cacheMiss,
					output: table.output,
					webSearch: 0,
					label: "DeepSeek 峰谷价",
					source: "DeepSeek 官方价目（空闲 / 高峰）"
				};
			}
			const hit = lookupOpenRouterRate(model, provider, rates);
			if (hit) return {
				kind: "openrouter",
				currency: "USD",
				tiered: false,
				cacheHit: [hit.cacheHit, hit.cacheHit],
				cacheMiss: [hit.cacheMiss, hit.cacheMiss],
				cacheWrite: [hit.cacheWrite, hit.cacheWrite],
				output: [hit.output, hit.output],
				webSearch: hit.webSearch,
				label: "OpenRouter 估价",
				source: "OpenRouter 价目 · " + hit.id + (hit.approximate ? `（近似匹配 ${model}）` : "")
			};
			return null;
		}
		/** 一次调用的用量 → 金额（带币种）。价目未知时 known = false。 */
		function priceUsage(usage, modelId, providerId, isValley, rates) {
			if (!usage) return {
				amount: 0,
				currency: null,
				known: false,
				rate: null
			};
			const rate = resolveRate(modelId, providerId, rates);
			if (!rate) return {
				amount: 0,
				currency: null,
				known: false,
				rate: null
			};
			const tier = rate.tiered ? isValley ? 0 : 1 : 0;
			const miss = usage.uncachedInputTokens || 0;
			const write = usage.cacheWriteTokens || 0;
			const read = usage.cacheReadTokens || 0;
			const out = usage.outputTokens || 0;
			return {
				amount: (miss * rate.cacheMiss[tier] + write * rate.cacheWrite[tier] + read * rate.cacheHit[tier] + out * rate.output[tier]) / 1e6,
				currency: rate.currency,
				known: true,
				rate
			};
		}
		/** 会话累计四个 token 桶 → 元。cacheWrite 按未命中价计。 */
		function costOf(usage, modelId, isValley) {
			if (!usage) return 0;
			const tier = isValley ? 0 : 1;
			const { table } = priceOf(modelId);
			return (((usage.uncachedInputTokens || 0) + (usage.cacheWriteTokens || 0)) * table.cacheMiss[tier] + (usage.cacheReadTokens || 0) * table.cacheHit[tier] + (usage.outputTokens || 0) * table.output[tier]) / 1e6;
		}
		/**
		* 金额格式化：小钱多留几位，避免显示成 ¥0 / $0。
		* 人民币走原来的位数；美元更小，多留两位（$0.000037 这类单价要看得见）。
		*/
		function formatMoney(cost, currency = "CNY") {
			const symbol = currency === "USD" ? "$" : "¥";
			if (!Number.isFinite(cost) || cost <= 0) return symbol + "0";
			if (cost < .01) return symbol + cost.toFixed(currency === "USD" ? 6 : 5).replace(/0+$/, "").replace(/\.$/, "");
			if (cost < 1) return symbol + cost.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
			if (cost < 100) return symbol + cost.toFixed(2);
			return symbol + cost.toFixed(1);
		}
		/** 多币种合计的展示：只有一种币种时直接给数字，两种都用到就都写出来。 */
		function formatTotals(totals, fallbackCurrency) {
			const parts = [];
			for (const currency of ["CNY", "USD"]) {
				const bucket = totals && totals[currency];
				if (bucket && bucket.total > 0) parts.push(formatMoney(bucket.total, currency));
			}
			if (parts.length === 0) return formatMoney(0, fallbackCurrency);
			return parts.join(" · ");
		}
		/** 单个成本桶的多币种展示。 */
		function formatBucket(cny, usd, fallbackCurrency) {
			const parts = [];
			if (cny > 0) parts.push(formatMoney(cny, "CNY"));
			if (usd > 0) parts.push(formatMoney(usd, "USD"));
			if (parts.length === 0) return formatMoney(0, fallbackCurrency);
			return parts.join(" · ");
		}
		function useNow() {
			const [now, setNow] = react.useState(() => Date.now());
			react.useEffect(() => {
				const id = window.setInterval(() => setNow(Date.now()), 1e3);
				return () => window.clearInterval(id);
			}, []);
			return now;
		}
		/** 拿不到注入 hook 时的空读，保证 hook 调用次数恒定。 */
		const useNoProjection = () => void 0;
		/** 从 modelSelection 的客户端视图取当前模型（next 是 pending ?? lastUsed，优先它）。 */
		function modelOf(selectionView) {
			const view = selectionView;
			const used = view && (view.next || view.lastUsed);
			return used ? {
				model: used.model || "",
				provider: used.provider || ""
			} : {
				model: "",
				provider: ""
			};
		}
		/** IconPark Bill 的描边路径（48 网格、4 描边），React 与原生 DOM 共用。 */
		const BILL_PATHS = [
			"M4 14C4 12.8954 4.89543 12 6 12H42C43.1046 12 44 12.8954 44 14V40C44 41.1046 43.1046 42 42 42H6C4.89543 42 4 41.1046 4 40V14Z",
			"M19 19L24 24L29 19",
			"M18 25H30",
			"M18 31H30",
			"M24 25V35",
			"M8 6H40"
		];
		const SVG_NS = "http://www.w3.org/2000/svg";
		/** React 版账单图标（输入框下方的 pill 用）。 */
		function BillIcon() {
			const paths = BILL_PATHS.map((d, index) => react.createElement("path", {
				key: index,
				d,
				stroke: "currentColor",
				strokeWidth: 4,
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}));
			return react.createElement("svg", {
				viewBox: "0 0 48 48",
				fill: "none",
				"aria-hidden": true,
				focusable: "false"
			}, ...paths);
		}
		/** 原生 DOM 版账单图标（每轮末尾的「开销」标签是命令式插入的）。 */
		function createBillIconNode() {
			const svg = document.createElementNS(SVG_NS, "svg");
			svg.setAttribute("viewBox", "0 0 48 48");
			svg.setAttribute("fill", "none");
			svg.setAttribute("aria-hidden", "true");
			svg.setAttribute("focusable", "false");
			for (const d of BILL_PATHS) {
				const path = document.createElementNS(SVG_NS, "path");
				path.setAttribute("d", d);
				path.setAttribute("stroke", "currentColor");
				path.setAttribute("stroke-width", "4");
				path.setAttribute("stroke-linecap", "round");
				path.setAttribute("stroke-linejoin", "round");
				svg.appendChild(path);
			}
			return svg;
		}
		/** Search / Fetch API 单价：5 元 / 千次（元/次）。 */
		const SEARCH_UNIT_COST = .005;
		/** 2026-11-18 12:00（北京）起，模型调用触发的服务端搜索/抓取不再单独计费。 */
		const SEARCH_FREE_SINCE = Date.UTC(2026, 10, 18, 4, 0, 0);
		const selectLegacyNodes = (snapshot) => snapshot?.legacy?.nodes;
		/**
		* 从会话节点里统计 web_search / web_fetch 调用次数。
		* 只回次数与「DeepSeek 口径下仍计费的次数」，单价由调用方按计价口径决定
		* （DeepSeek 是元/次，OpenRouter 用目录里的 web_search 价）。
		*/
		function useSearchCost(useChat) {
			const nodes = typeof useChat === "function" ? useChat(selectLegacyNodes) : void 0;
			let count = 0;
			let billed = 0;
			if (Array.isArray(nodes)) for (const node of nodes) {
				if (node === null || node === void 0 || node.kind !== "tool-result") continue;
				const name = String(node.name || "");
				if (!/search|fetch/i.test(name)) continue;
				count += 1;
				if (!(typeof node.time === "number" && node.time >= SEARCH_FREE_SINCE)) billed += 1;
			}
			return {
				count,
				billed
			};
		}
		/** 从聊天快照里取出全部节点。 */
		const selectChatNodes = (snapshot) => {
			try {
				const nodes = snapshot?.nodes;
				return nodes && typeof nodes.values === "function" ? nodes.values() : void 0;
			} catch {
				return;
			}
		};
		/** 按 assistant messageId 找到辖有该消息的那一轮 turn-tail 数据。 */
		function useTurnTailForMessage(useChat, messageId) {
			const nodes = (typeof useChat === "function" ? useChat : useNoProjection)(selectChatNodes);
			if (!Array.isArray(nodes) || messageId === void 0) return null;
			for (const node of nodes) {
				if (node === null || node === void 0 || node.kind !== "turn-tail") continue;
				const data = node.data;
				const closing = data && data.closing;
				if ((closing && closing.finalNode ? closing.finalNode.messageId : void 0) === messageId) return data ?? null;
			}
			return null;
		}
		/** 只打一次的诊断日志，方便确认注入是否生效。 */
		let warnedMissingHooks = false;
		/** 每次调用一条流水：时间 + 该次增量 token + 当时的模型，用于按当时单价精确计费。 */
		const LEDGER_PREFIX = "dsh-bill:ledger:";
		const zeroBuckets = () => ({
			uncachedInputTokens: 0,
			cacheReadTokens: 0,
			cacheWriteTokens: 0,
			outputTokens: 0
		});
		function normalizeBuckets(value) {
			return {
				uncachedInputTokens: value && value.uncachedInputTokens || 0,
				cacheReadTokens: value && value.cacheReadTokens || 0,
				cacheWriteTokens: value && value.cacheWriteTokens || 0,
				outputTokens: value && value.outputTokens || 0
			};
		}
		function diffBuckets(current, previous) {
			const out = {};
			for (const key of Object.keys(zeroBuckets())) out[key] = Math.max(0, current[key] - previous[key]);
			return out;
		}
		const hasTokens = (buckets) => buckets.uncachedInputTokens + buckets.cacheReadTokens + buckets.cacheWriteTokens + buckets.outputTokens > 0;
		/**
		* 一个会话的调用流水。
		*
		* 同一个标签页里同一个 session 共用一个实例：父会话汇总子 agent 的开销时
		* 与子会话自己那颗 pill 用的是同一条流水，不会重复记账。
		*/
		var UsageLedger = class {
			key = null;
			last = null;
			entries = [];
			/** 切换到某个 session：读回本地流水。 */
			bind(sessionId) {
				const key = LEDGER_PREFIX + String(sessionId || "session");
				if (this.key === key) return false;
				let stored = null;
				try {
					stored = JSON.parse(window.localStorage.getItem(key) || "null");
				} catch {
					stored = null;
				}
				this.key = key;
				this.last = stored && stored.last ? normalizeBuckets(stored.last) : null;
				this.entries = stored && Array.isArray(stored.entries) ? stored.entries : [];
				return true;
			}
			/**
			* 用新的累计用量推进流水，按那一刻的计价口径记一条。
			* @returns 是否有变化（新增一条流水，或刚读回本地流水）。
			*/
			advance(usage, model, provider, sessionId) {
				if (!usage) return false;
				const bound = this.bind(String(sessionId || "session"));
				const current = normalizeBuckets(usage);
				const delta = diffBuckets(current, this.last || zeroBuckets());
				this.last = current;
				if (!hasTokens(delta)) return bound;
				this.entries.push({
					t: Date.now(),
					m: model,
					p: provider,
					u: delta
				});
				try {
					window.localStorage.setItem(this.key, JSON.stringify({
						last: this.last,
						entries: this.entries
					}));
				} catch {}
				return true;
			}
			/** 把流水按当前价目折成金额（按币种分开）。 */
			totals(rates) {
				const totals = {
					CNY: {
						hit: 0,
						miss: 0,
						out: 0,
						total: 0
					},
					USD: {
						hit: 0,
						miss: 0,
						out: 0,
						total: 0
					},
					unpriced: 0
				};
				for (const entry of this.entries) {
					const rate = resolveRate(entry.m, entry.p, rates);
					if (!rate) {
						totals.unpriced += 1;
						continue;
					}
					const tier = rate.tiered ? computeState(entry.t).isValley ? 0 : 1 : 0;
					const bucket = totals[rate.currency];
					const hit = entry.u.cacheReadTokens * rate.cacheHit[tier] / 1e6;
					const miss = entry.u.uncachedInputTokens * rate.cacheMiss[tier] / 1e6;
					const write = entry.u.cacheWriteTokens * rate.cacheWrite[tier] / 1e6;
					const out = entry.u.outputTokens * rate.output[tier] / 1e6;
					bucket.hit += hit;
					bucket.miss += miss + write;
					bucket.out += out;
					bucket.total += hit + miss + write + out;
				}
				return totals;
			}
		};
		/** 本标签页里每个 session 一条流水。 */
		const ledgers = /* @__PURE__ */ new Map();
		/** 取某个 session 的流水（同一个 session 共用一个实例）。 */
		function ledgerFor(sessionId) {
			const key = String(sessionId || "session");
			let ledger = ledgers.get(key);
			if (ledger === void 0) {
				ledger = new UsageLedger();
				ledgers.set(key, ledger);
			}
			return ledger;
		}
		/**
		* 维护本次会话的调用流水并按“每次调用时的计价口径”累加金额。
		* DeepSeek 模型按那一刻的峰谷档位取价；其他模型按 OpenRouter 价目估算。
		* 首次挂载时若已有历史用量（插件装上之前产生的），只能按当前档位补一条，之后逐次精确。
		*/
		function useLedgerCost(usage, model, provider, sessionId, rates) {
			const [, bump] = react.useState(0);
			const ledger = ledgerFor(sessionId);
			react.useEffect(() => {
				if (ledger.advance(usage, model, provider, sessionId)) bump((value) => value + 1);
			}, [
				usage,
				model,
				provider,
				sessionId
			]);
			return ledger.totals(rates);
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
		function collectChildAgents(projections, parentSessionId, maxDepth = 4) {
			const out = [];
			if (!projections || !parentSessionId) return out;
			const visited = /* @__PURE__ */ new Set([parentSessionId]);
			const visit = (sessionId, depth) => {
				if (depth > maxDepth) return;
				const catalog = projections[sessionId]?.values?.subagentCatalog;
				if (!Array.isArray(catalog)) return;
				for (const entry of catalog) {
					const id = entry && entry.id;
					if (!id || visited.has(id)) continue;
					visited.add(id);
					if (entry.mode === "external") continue;
					const values = projections[id]?.values;
					const selection = modelOf(values?.modelSelection);
					out.push({
						id,
						label: entry.label || entry.name || id,
						model: selection.model,
						provider: selection.provider,
						usage: values?.tokenUsage
					});
					visit(id, depth + 1);
				}
			};
			visit(parentSessionId, 0);
			return out;
		}
		/** 用量的指纹：用来判断子 agent 的用量有没有变。 */
		function usageKey(usage) {
			if (!usage) return "-";
			return [
				usage.uncachedInputTokens || 0,
				usage.cacheReadTokens || 0,
				usage.cacheWriteTokens || 0,
				usage.outputTokens || 0
			].join("/");
		}
		/** 空的累计金额。 */
		function emptyTotals() {
			return {
				CNY: {
					hit: 0,
					miss: 0,
					out: 0,
					total: 0
				},
				USD: {
					hit: 0,
					miss: 0,
					out: 0,
					total: 0
				},
				unpriced: 0
			};
		}
		/** 把一个累计金额并进另一个。 */
		function mergeTotals(into, from) {
			into.CNY.hit += from.CNY.hit;
			into.CNY.miss += from.CNY.miss;
			into.CNY.out += from.CNY.out;
			into.CNY.total += from.CNY.total;
			into.USD.hit += from.USD.hit;
			into.USD.miss += from.USD.miss;
			into.USD.out += from.USD.out;
			into.USD.total += from.USD.total;
			into.unpriced += from.unpriced;
		}
		/**
		* 子 agent 的开销合计。
		*
		* 每个子会话一条独立流水（沿用子会话自己的模型计价），子会话的累计用量
		* 每次增长就记一条增量，按那一刻的峰谷档位取价。
		* 模型还不知道的子 agent 先不记账 —— 等价于「未知价目」，不猜金额。
		*/
		function useChildCosts(children, rates) {
			const [, bump] = react.useState(0);
			const signature = children.map((child) => `${child.id}:${child.model}:${child.provider}:${usageKey(child.usage)}`).join("|");
			react.useEffect(() => {
				let changed = false;
				for (const child of children) {
					if (!child.model) continue;
					if (ledgerFor(child.id).advance(child.usage, child.model, child.provider, child.id)) changed = true;
				}
				if (changed) bump((value) => value + 1);
			}, [
				signature,
				rates,
				children
			]);
			const totals = emptyTotals();
			return {
				items: children.map((child) => {
					const childTotals = ledgerFor(child.id).totals(rates);
					mergeTotals(totals, childTotals);
					return {
						id: child.id,
						label: child.label,
						totals: childTotals
					};
				}),
				totals
			};
		}
		/**
		* 本轮费用：注册在 conversation.chat.assistant-actions，但该座位渲染在
		* 「复制之后、分支之前」。要落在「分支之后、本轮用量之前」，就渲染一个
		* 隐藏锚点，挂载后在父级里把真实元素插到 endInfo（用量+时间）之前。
		* 不挂 title，避免出现悬浮说明。
		*/
		function TurnCostLabel(props) {
			const tail = useTurnTailForMessage(props.useChat, props.messageId);
			const usage = tail && tail.tokenUsage;
			const pricing = usePricingCatalog();
			const anchorRef = react.useRef(null);
			let label = null;
			if (usage) {
				const route = usage.routes && usage.routes.length > 0 ? usage.routes[0] : void 0;
				const when = typeof tail?.time === "number" ? tail.time : Date.now();
				const priced = priceUsage({
					uncachedInputTokens: usage.uncachedInputTokens || 0,
					cacheReadTokens: usage.cacheReadTokens || 0,
					cacheWriteTokens: usage.cacheWriteTokens || 0,
					outputTokens: usage.outputTokens || 0
				}, route ? route.model || "" : "", route ? route.provider || "" : "", computeState(when).isValley, pricing.rates);
				label = priced.known ? "开销 " + formatMoney(priced.amount, priced.currency || "CNY") : null;
			}
			react.useEffect(() => {
				const route = usage && usage.routes && usage.routes.length > 0 ? usage.routes[0] : void 0;
				if (!route) return;
				if (needsOpenRouterPricing(route.model || "", route.provider || "")) loadOpenRouterPricing(false);
			}, [usage, pricing.loadedAt]);
			react.useEffect(() => {
				const anchor = anchorRef.current;
				if (!anchor || label === null) return void 0;
				let row = anchor.parentElement;
				let endInfo;
				while (row !== null && row !== void 0 && row !== document.body) {
					endInfo = Array.prototype.find.call(row.children, (child) => /endInfo/.test(String(child.className || "")));
					if (endInfo !== void 0 && endInfo !== null) break;
					row = row.parentElement;
				}
				if (!endInfo) return void 0;
				const hostTime = endInfo.querySelector("[class*=\"_timeEnd\"]");
				const el = document.createElement("span");
				el.className = "bill-turn" + (hostTime ? " " + hostTime.className : "");
				const text = document.createElement("span");
				text.className = "bill-turn-text";
				text.textContent = label;
				el.appendChild(createBillIconNode());
				el.appendChild(text);
				endInfo.insertBefore(el, endInfo.firstChild);
				return () => {
					el.remove();
				};
			}, [label]);
			return react.createElement("span", {
				ref: anchorRef,
				style: { display: "none" }
			});
		}
		function BillPill(props) {
			props.side;
			const now = useNow();
			const state = react.useMemo(() => computeState(now), [now]);
			const pricing = usePricingCatalog();
			const useTokenUsage = props.useTokenUsage || useNoProjection;
			const useModelSelection = props.useModelSelection || useNoProjection;
			const usage = useTokenUsage((value) => value);
			const selection = modelOf(useModelSelection((value) => value));
			const listState = (props.useSessionList || useNoProjection)((value) => value);
			const children = react.useMemo(() => collectChildAgents(listState?.projectionsBySession, props.sessionId), [listState, props.sessionId]);
			if (!warnedMissingHooks && props.useModelSelection === void 0) {
				warnedMissingHooks = true;
				console.warn("[dsh-bill] projection hooks missing; props =", Object.keys(props));
			}
			const rate = resolveRate(selection.model, selection.provider, pricing.rates);
			const ledger = useLedgerCost(usage, selection.model, selection.provider, props.sessionId, pricing.rates);
			const childCosts = useChildCosts(children, pricing.rates);
			const search = useSearchCost(props.useChat);
			let searchUnit = null;
			if (rate && rate.kind === "deepseek") searchUnit = {
				currency: "CNY",
				amount: SEARCH_UNIT_COST
			};
			else if (rate && rate.kind === "openrouter" && rate.webSearch > 0) searchUnit = {
				currency: "USD",
				amount: rate.webSearch
			};
			const searchAmount = searchUnit ? searchUnit.amount * (searchUnit.currency === "CNY" ? search.billed : search.count) : 0;
			const totals = {
				CNY: {
					hit: ledger.CNY.hit + childCosts.totals.CNY.hit,
					miss: ledger.CNY.miss + childCosts.totals.CNY.miss,
					out: ledger.CNY.out + childCosts.totals.CNY.out,
					total: ledger.CNY.total + childCosts.totals.CNY.total
				},
				USD: {
					hit: ledger.USD.hit + childCosts.totals.USD.hit,
					miss: ledger.USD.miss + childCosts.totals.USD.miss,
					out: ledger.USD.out + childCosts.totals.USD.out,
					total: ledger.USD.total + childCosts.totals.USD.total
				}
			};
			if (searchUnit) {
				const bucket = totals[searchUnit.currency];
				if (bucket) bucket.total += searchAmount;
			}
			const fallbackCurrency = rate ? rate.currency : "CNY";
			const hasCost = (totals.CNY?.total || 0) > 0 || (totals.USD?.total || 0) > 0;
			const cost = rate !== null ? formatTotals(totals, rate.currency) : hasCost ? formatTotals(totals, fallbackCurrency) : null;
			const name = rate && rate.kind === "deepseek" ? state.isValley ? "低谷" : "高峰" : rate && rate.kind === "openrouter" ? "标准价" : selection.model ? "未知价目" : null;
			const isPeak = !!rate && rate.kind === "deepseek" && !state.isValley;
			const [open, setOpen] = react.useState(false);
			const rootRef = react.useRef(null);
			const panelRef = react.useRef(null);
			const detailsId = react.useId();
			const anchorName = "--dsh-bill-" + String(detailsId).replaceAll(":", "");
			(0, _deepseek_ai_dsh_client_ui_primitives.useDismissOnOutsidePointer)(rootRef, open, setOpen, panelRef);
			react.useEffect(() => {
				if (!open) return;
				const onKeyDown = (event) => {
					if (event.key === "Escape") setOpen(false);
				};
				document.addEventListener("keydown", onKeyDown);
				return () => document.removeEventListener("keydown", onKeyDown);
			}, [open]);
			react.useEffect(() => {
				if (needsOpenRouterPricing(selection.model, selection.provider)) loadOpenRouterPricing(false);
			}, [
				selection.model,
				selection.provider,
				pricing.loadedAt
			]);
			react.useEffect(() => {
				for (const child of children) if (needsOpenRouterPricing(child.model, child.provider)) {
					loadOpenRouterPricing(false);
					return;
				}
			}, [children, pricing.loadedAt]);
			const requestedRef = react.useRef(/* @__PURE__ */ new Set());
			react.useEffect(() => {
				const refresh = props.refreshChildProjections;
				if (!refresh) return;
				for (const child of children) {
					if (requestedRef.current.has(child.id)) continue;
					requestedRef.current.add(child.id);
					try {
						refresh(child.id);
					} catch {}
				}
			}, [children, props.refreshChildProjections]);
			const rows = [];
			const bucket = (cny, usd) => cny > 0 || usd > 0 ? formatBucket(cny, usd, fallbackCurrency) : "—";
			rows.push(["缓存命中", bucket(ledger.CNY.hit, ledger.USD.hit)]);
			rows.push(["缓存未命中", bucket(ledger.CNY.miss, ledger.USD.miss)]);
			rows.push(["输出", bucket(ledger.CNY.out, ledger.USD.out)]);
			rows.push(["搜索/抓取", search.count === 0 ? "无" : `${search.count} 次` + (searchAmount > 0 && searchUnit ? ` · ${formatMoney(searchAmount, searchUnit.currency)}` : "")]);
			rows.push(["模型", selection.model ? `${selection.provider ? selection.provider + "/" : ""}${selection.model}` : "未知"]);
			rows.push(["计价口径", rate ? rate.source : "未知模型（没有价目，不计价）"]);
			if (ledger.unpriced > 0) rows.push(["未计价调用", `${ledger.unpriced} 次（未找到价目）`]);
			if (children.length > 0) {
				const childTotals = {
					CNY: childCosts.totals.CNY,
					USD: childCosts.totals.USD
				};
				rows.push(["子 agent", `${children.length} 个 · ${formatTotals(childTotals, fallbackCurrency)}`]);
				for (const item of childCosts.items) {
					if (item.totals.CNY.total <= 0 && item.totals.USD.total <= 0) continue;
					rows.push([`子 agent · ${item.label}`, formatTotals({
						CNY: item.totals.CNY,
						USD: item.totals.USD
					}, fallbackCurrency)]);
				}
				if (childCosts.totals.unpriced > 0) rows.push(["子 agent 未计价", `${childCosts.totals.unpriced} 次（未找到价目）`]);
			}
			if (rate && rate.kind === "deepseek") {
				rows.push(["时段", state.isValley ? state.isWorkday ? "空闲时段（夜间/午休）" : "空闲时段（周末/节假日）" : "高峰时段"]);
				rows.push(["距切换", formatHms(state.remainingSec) + (state.isValley ? "（到下次高峰）" : "（到低谷）")]);
			} else {
				rows.push(["时段", rate && rate.kind === "openrouter" ? "不适用（OpenRouter 统一价）" : "—"]);
				rows.push(["距切换", "—"]);
			}
			if (name === null && cost === null) return null;
			return react.createElement("span", {
				className: "bill-anchor",
				ref: rootRef,
				style: { anchorName }
			}, react.createElement("button", {
				className: "bill-pill",
				type: "button",
				onClick: () => setOpen((v) => !v),
				"aria-expanded": open,
				"aria-haspopup": "dialog",
				"aria-controls": detailsId
			}, react.createElement(BillIcon, null), react.createElement("span", { className: "bill-label" }, name === null ? null : react.createElement("span", { className: isPeak ? "bill-peak" : "" }, name), name === null || cost === null ? null : react.createElement("span", {
				className: "bill-sep",
				"aria-hidden": true
			}, "·"), cost === null ? null : react.createElement("span", { className: "bill-cost" }, cost))), open ? (0, react_dom.createPortal)(react.createElement("div", {
				id: detailsId,
				ref: panelRef,
				className: "bill-panel",
				role: "dialog",
				"aria-label": "DeepSeek 峰谷计费详情",
				style: { positionAnchor: anchorName }
			}, react.createElement("div", { className: "bill-title" }, react.createElement("span", { className: "bill-title-label" }, react.createElement(BillIcon, null), "会话开销"), react.createElement("span", { className: "bill-title-value" }, cost ?? "—")), react.createElement("div", { className: "bill-rule" }), react.createElement("dl", { className: "bill-details" }, ...rows.map(([label, value]) => [react.createElement("dt", { key: "dt-" + label }, label), react.createElement("dd", { key: "dd-" + label }, value)]).reduce((all, pair) => all.concat(pair), []))), document.body) : null);
		}
		/** 座位注册时直接用组件本身：slot 注入的 hooks 是作为 props 传进来的，
		* 任何包装层都必须原样透传，否则 useTokenUsage / useModelSelection 会丢。 */
		const ComposerPill = BillPill;
		/** Client plugin body: owns the label's style tag and both conversation seats. */
		function apply(ctx) {
			const slots = ctx.get("slots");
			if (slots === void 0) return;
			const sessions = ctx.sessions;
			ctx.effect(() => {
				const tag = document.createElement("style");
				tag.dataset.plugin = PLUGIN_ID;
				tag.textContent = badgeCss;
				document.head.appendChild(tag);
				return () => {
					tag.remove();
				};
			}, "dsh-bill: styles");
			slots.inject("conversation.composer.dock", () => slots.register({
				name: "conversation.composer.dock",
				id: "bill-cost",
				order: .5,
				inject: (sessionId) => {
					const binding = sessions?.binding(sessionId);
					const session = binding && binding.session;
					const projections = session && session.projections;
					const list = sessions?.list;
					const hooks = projections ? {
						modelSelection: projections.faceOf("modelSelection"),
						tokenUsage: projections.faceOf("tokenUsage")
					} : {};
					if (list) hooks.sessionList = list;
					return {
						hooks,
						refreshChildProjections: (childId) => {
							sessions?.refreshProjections?.(childId);
						}
					};
				}
			}, ComposerPill));
			try {
				slots.inject("conversation.chat.assistant-actions", () => slots.register({
					name: "conversation.chat.assistant-actions",
					id: "bill-turn-cost",
					order: 0
				}, TurnCostLabel));
			} catch {}
		}
		//#endregion
		exports.apply = apply;
		exports.collectChildAgents = collectChildAgents;
		exports.computeState = computeState;
		exports.costOf = costOf;
		exports.formatBucket = formatBucket;
		exports.formatHms = formatHms;
		exports.formatMoney = formatMoney;
		exports.formatTotals = formatTotals;
		exports.inject = inject;
		exports.isDeepSeekProvider = isDeepSeekProvider;
		exports.ledgerFor = ledgerFor;
		exports.lookupOpenRouterRate = lookupOpenRouterRate;
		exports.needsOpenRouterPricing = needsOpenRouterPricing;
		exports.openRouterCandidates = openRouterCandidates;
		exports.priceUsage = priceUsage;
		exports.resolveRate = resolveRate;
		exports.usesDeepSeekPricing = usesDeepSeekPricing;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map