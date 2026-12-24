# dsh-bill · 会话计费播报

DeepSeek Harness（DSH）的 Web 客户端插件：在输入框下方实时显示**当前计费时段**和**本会话累计花费**，并在每轮回复末尾显示**该轮开销**。点击 pill 可以查看按成本构成拆分的明细。

计价口径**按 provider 自动分流**：

- **DeepSeek 官方通道** —— 按官方的**峰谷价**（空闲 / 高峰分档，人民币）计价，pill 显示「高峰 / 低谷」与倒计时。
- **用户导入的其他 provider**（OpenRouter、OpenAI、Anthropic、自定义路由…）—— 按 **OpenRouter 公布的价目**估算（美元），pill 显示「标准价」。

> 当前版本 0.2.0，适配 DSH `0.2.2-rc.5` 及之后的 `0.3.0-rc.x`。

## 效果

输入框下方（`conversation.composer.dock`）：

```
[🧾] 低谷 · ¥1.96    26 轮 296 步 · 202 tok/s    78.9M tok · 缓存命中 99%    45%
```

每轮回复的操作行（`conversation.chat.assistant-actions`）：

```
[复制] [好的回答] [有问题的回答] [分支]  🧾 开销 ¥0.1282  用量 4.5M tok  11:01
```

点击 pill 弹出的明细（DeepSeek 官方通道）：

```
[🧾] 会话开销                      ¥1.9625
──────────────────────────────────────────
缓存命中                           ¥0.3412
缓存未命中                         ¥0.9800
输出                               ¥0.6400
搜索/抓取                        无
模型                        deepseek-v4-pro
计价口径            DeepSeek 官方价目（空闲 / 高峰）
时段                              高峰时段
距切换                    01:30:00（到低谷）
```

导入的模型（例如 OpenRouter 上的 `openai/gpt-4o`）：

```
[🧾] 标准价 · $0.42

[🧾] 会话开销                      $0.4213
──────────────────────────────────────────
缓存命中                           $0.1100
缓存未命中                         $0.2200
输出                               $0.0913
搜索/抓取                        无
模型                        openrouter/openai/gpt-4o
计价口径            OpenRouter 价目 · openai/gpt-4o
时段                    不适用（OpenRouter 统一价）
距切换                                  —
```

## 功能

- **峰谷判定**：北京时间**周一至周五（不含中国法定节假日）09:00–12:00、14:00–18:00** 为高峰；其余时间（夜间、周末、法定节假日全天）为低谷。按 UTC+8 手动换算，与浏览器时区无关。
- **会话花费**：按**每次调用发生的时间**维护流水，增量 token + 当时的模型与 provider + 时间戳，用**当时的单价**累加，跨峰谷边界不会一刀切。
- **子 agent 花费**：子 agent 是**独立会话**，它的用量落在自己的 `tokenUsage` 投影里，父会话的用量投影**不含**它。本插件会顺着父会话的 `subagentCatalog` 找到所有子会话（递归到孙 agent），按**各自模型各自的价目**计价后并入本会话合计，明细里逐个列出。
- **每轮开销**：用该轮的 `TurnTokenUsage`（含 `routes` 的 provider 与模型、`time`）精确计算，与内置「本轮用量」并排显示。
- **导入的模型**：接入其他 provider 后，计价口径自动切到 OpenRouter 价目（美元），pill 显示「标准价」，不需要逐个模型配置。
- **成本构成**：缓存命中 / 缓存未命中 / 输出 / 搜索·抓取分别列出金额；两种币种同时用到时并列显示，不做汇率换算。
- **法定节假日**：内置 2026、2027 两年表（见下文维护说明）；调休补班的周末按官方口径仍算低谷，因此不需要补班表。
- **样式**：全部走 DSH 主题 token（`--dsw-alias-*`），深色/浅色主题都正常；不引入独立样式体系。

## 安装

从 Git 仓库安装（推荐）：

```sh
dsh plugin --profile web add github:YumeAyai/dsh-bill
```

从本地目录安装：

```sh
dsh plugin --profile web add /path/to/dsh-bill
```

> `--profile web` 对应启动 Web 界面的那个 profile。安装/更新后**刷新页面**即可，客户端插件不需要重新构建 web app，也不用重启 DSH。
> 从源码运行 DSH 时命令前缀是 `pnpm dsh`。

卸载：

```sh
dsh plugin --profile web remove dsh-bill
```

## 计费口径

### 1. DeepSeek 官方通道（provider 以 `deepseek` 开头）

单价（元 / 百万 tokens，官方定价页）：

| 模型 | 缓存命中 空闲/高峰 | 缓存未命中 空闲/高峰 | 输出 空闲/高峰 |
|---|---|---|---|
| `deepseek-flash` | 0.02 / 0.04 | 1 / 2 | 4 / 8 |
| `deepseek-v4-pro` | 0.15 / 0.30 | 4.5 / 9 | 13.5 / 27 |

```
花费 = 未命中输入 × 未命中单价
     + 缓存写入   × 未命中单价
     + 缓存命中   × 命中单价
     + 输出       × 输出单价
     + 搜索/抓取次数 × 5 元/千次（2026-11-18 12:00 起服务端搜索/抓取不再单独计费，记 0）
```

单价按**该次调用发生时刻**的峰谷档位选取；模型与 provider 取自 `modelSelection` projection，每轮明细取自该轮 `routes[0]`。缓存写入按未命中价计费。

### 2. 其他 provider（用户导入的模型）

用 [OpenRouter 模型目录](https://openrouter.ai/api/v1/models) 公布的价目估算：

```
花费 = 未命中输入 × prompt 单价
     + 缓存写入   × input_cache_write 单价（缺省按 prompt）
     + 缓存命中   × input_cache_read  单价（缺省按 prompt）
     + 输出       × completion 单价
```

- 单位是**美元 / 百万 tokens**（目录里是 USD / token，插件换算过来）。
- OpenRouter 是统一价，**没有峰谷分档**，pill 上显示「标准价」而不是「高峰 / 低谷」。
- 目录按 `provider + model` 匹配：`openrouter` 的 `openai/gpt-4o` 直接命中；
  裸模型名（provider `openai` + `gpt-4o`）按厂商前缀补全后命中；
  大小写与分隔符差异会被归一化（DSH 里的 `MiniMax-M2.7` 能对上目录里的 `minimax/minimax-m2.7`）。
- 目录里只有更细版本时（`gemini-2.5-pro` → `gemini-2.5-pro-preview`）取最新的一个近似估价，
  明细里标注「近似匹配」。
- 目录按需拉取，结果缓存 24 小时（`localStorage` 的 `dsh-bill:openrouter-pricing`）；
  **只用 DeepSeek 官方模型时不会发起任何网络请求**。
- 两边都查不到的模型**不计价**：pill 只显示「未知价目」而没有金额、每轮不插「开销」标签，
  明细里写「未知模型（没有价目，不计价）」。不拿 DeepSeek 的价硬套，也不显示 ¥0。
- 连模型 id 都还不知道时（模型 projection 还没到），pill 整个不出现。

## 实现说明

| 关注点 | 做法 |
|---|---|
| 输入框下方 pill | `conversation.composer.dock`，`order: 0.5`（介于内置 activity 与 usage 之间） |
| 每轮开销 | `conversation.chat.assistant-actions`；该座位固定渲染在复制之后、分支之前，因此渲染隐藏锚点后把真实节点插入 `endInfo`（用量+时间）之前 |
| 会话流水 | `tokenUsage` projection 变化时取增量，写入 `localStorage` 的 `dsh-bill:ledger:<sessionId>` |
| 子 agent 用量 | 读父会话的 `subagentCatalog` 投影拿到子会话 id，再读各子会话自己的 `tokenUsage` / `modelSelection` 投影；每个子会话一条独立流水（`dsh-bill:ledger:<childId>`），子会话也可能跑在别的模型上 |
| 每轮精度 | 读取聊天快照里该轮 `turn-tail` 的 `tokenUsage` / `time`，按 `routes[0].provider` / `.model` 与当时档位计算 |
| 其他模型的价目 | 客户端按需拉取 OpenRouter 模型目录（带 24 小时本地缓存），按 `provider` + `model` 匹配单价 |
| 搜索/抓取 | 统计会话节点里 `tool-result.name` 命中 `web_search` / `web_fetch` 的次数 |
| 弹层定位 | DSH 0.2.2-rc.5 的 CSS Anchor Positioning：锚点挂 `anchor-name`，面板挂 `position-anchor`，偏移写在 `.bill-panel` 的 `anchor()` 规则里 |
| 字体对齐 | 运行时从 `endInfo` 探测宿主的 `_timeEnd` / `_label` class 复用，不硬编码构建哈希 |

## 已知边界

- **历史近似**：插件装好之前的会话用量没有时间戳，首次落账会按当时档位补记一条；之后的调用逐次精确。
- **本地存储**：流水存在 `localStorage`，清缓存、换设备会丢失。
- **多标签页**：同一会话开两个标签页会各自记账，可能重复累加。
- **节假日表**：2027 年之后的安排需按国务院公告追加（每年 11 月左右发布）。
- **依赖宿主结构**：每轮开销通过与宿主 `endInfo` / `timeEnd` class 关键字配合定位；DSH 大版本改聊天行结构时需要同步调整。
- **OpenRouter 只是估算**：导入的模型按 OpenRouter 的公开价目折算，与实际账单可能有出入（阶梯价、BYOK、路由模型都按目录价走；国内通道的厂商按人民币结算，目录价是美元）。
- **未知价目不显示**：目录里查不到的模型不计入金额、不显示金额，明细里会列出未计价的调用次数。
- **子 agent 的边界**：跑在 DSH 之外的子 agent（`subagentCatalog` 里 `mode: "external"`）没有本地会话，用量拿不到，**不计入**；递归深度上限 4 层（父 → 子 → 孙 → 曾孙）；子 agent 模型的价目查不到时也不计价，只在明细里列为「子 agent 未计价」。

## 配置与维护

需要改的口径都在 [src/client/index.ts](src/client/index.ts) 顶部：

| 常量 | 作用 |
|---|---|
| `PEAK_WINDOWS` | 高峰时段（北京时间当天的秒数） |
| `HOLIDAY_RANGES` | 法定节假日放假区间，按 `["YYYY-MM-DD", "YYYY-MM-DD"]` 追加 |
| `PRICES` | 各模型空闲/高峰单价（元 / 百万 tokens） |
| `SEARCH_UNIT_COST` / `SEARCH_FREE_SINCE` | 搜索/抓取单价与免费生效时间 |
| `OPENROUTER_MODELS_URL` / `OPENROUTER_CACHE_KEY` / `OPENROUTER_TTL_MS` | OpenRouter 目录地址、本地缓存 key、缓存有效期 |
| `OPENROUTER_PREFIX` | provider id → OpenRouter 厂商前缀的映射（给裸模型名补前缀） |

每年维护：把国务院办公厅当年的《部分节假日安排的通知》里的放假区间追加到 `HOLIDAY_RANGES`。只列放假区间，调休上班的周末不需要列（官方按空闲时段计费）。

## 开发

```
dsh-bill/
├── cordis.patch.yml      # bundle 层：把插件插进 Loader
├── lib/
│   ├── index.js          # node 半（Loader 行的载体，空 apply）
│   └── client.js         # 浏览器半：构建产物
├── scripts/smoke.mjs     # 无浏览器冒烟测试
└── src/
    ├── index.ts          # node 半的源
    └── client/           # 浏览器半的源
```

```sh
pnpm install
pnpm typecheck    # tsc --noEmit
pnpm build        # tsdown：src/ → lib/
pnpm test         # 冒烟测试（等价于 node scripts/smoke.mjs）
```

冒烟测试会模拟 DSH 的客户端模块加载器，断言：两个座位注册、`order`、峰谷日历（2026 周五/周六/国庆、2027 春节/国庆后工作日）、按模型与档位的金额计算，以及导入模型的 OpenRouter 计价（provider 前缀补全、大小写归一化匹配、未知模型不计价、两种币种并列显示）。

改完 `pnpm build` 后把 `lib/` 同步到 profile（`dsh plugin --profile web add` 或直接覆盖 profile 里的 `node_modules/dsh-bill/lib/client.js`），**刷新页面**即可看到效果，不需要重启 DSH。

## 定价依据

- [DeepSeek 官方定价页](https://api-docs.deepseek.com/zh-cn/quick_start/pricing)：北京时间**周一至周五（不含中国法定节假日）** 09:00–12:00、14:00–18:00 为高峰；其余时段含周末及法定节假日全天为空闲时段；空闲价为高峰价的一半。
- [2026-08-23 起周末全天按低谷计费](https://www.stcn.com/article/detail/4103775.html)
- [2026-09-19 说明：调休上班的周末、法定节假日全天均按空闲时段计费](https://www.bianews.com/news/details?id=245778)
- 节假日表：[2026 年放假安排（国办发明电〔2025〕7号）](https://www.gov.cn/zhengce/content/202511/content_7047090.htm)、[2027 年放假安排（国办发明电〔2026〕10号）](https://www.gov.cn/zhengce/zhengceku/202611/content_7085102.htm)
- 其他 provider 的价目来源：[OpenRouter 模型目录 API](https://openrouter.ai/api/v1/models)

## License

MIT © 2026 YumeAyai
