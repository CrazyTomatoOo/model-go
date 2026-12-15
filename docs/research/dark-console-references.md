# 暗色科技风控制台设计参照与 token 数值（issue #42）

调研日期：2026-12-15。结论均附来源链接与具体数值；标注「第三方测量」的为工具抓取值，落地前建议对照线上产品复核。项目锁定约束：蓝调暗色基底、克制分隔（无重玻璃拟态）、双冷色体系（indigo `#2F54EB` 主色保留 + 青色辅助）。

## 1. 背景亮度层级（shell / content / card 三级）

| 产品 | Shell（画布层） | Content（页面层） | Card/Raised（卡片层） | 来源 |
|---|---|---|---|---|
| Grafana 11.6 dark | `background.canvas` `#111217` | `background.primary` `#181B1F` | `background.secondary`/`elevated` `#22252B` | [palette.mjs / createColors.mjs（@grafana/data 11.6.0）](https://cdn.jsdelivr.net/npm/@grafana/data@11.6.0/dist/esm/themes/palette.mjs) |
| Linear | `bg-base` `#08090A` | `bg-surface` `#101213` | hover 态 `rgba(255,255,255,0.08)` 抬升 | [sitepeel.dev/design-md/linear.app（第三方测量）](https://sitepeel.dev/design-md/linear.app/) |
| Vercel Geist dark | `background-200` `#000000` | `background-100` `#0A0A0A` (hsl 0 0% 4%) | `gray-100` `#1A1A1A` → `gray-300` `#292929` | [vercel.com/geist/colors 站点 CSS 变量](https://vercel.com/geist/colors) |
| Railway | `surface-base` `#0F0E14` | — | `surface-raised` `#1E1C25` | [ragspaces railway-ui-skills（第三方测量）](https://ragspaces.com/skills/ihlamury/railway-ui-skills) |

共性规律：三级间亮度差约 **+4%~8% lightness**，越上层越亮；底层普遍压到 L≤6%（`#0A0A0A`–`#111217`），卡片层 L≈10%~16%（`#1A1A1A`–`#22252B`）。Grafana 的三级 `#111217 → #181B1F → #22252B` 自带轻微蓝灰倾向（其暗色墨色基底为 `rgb(204,204,220)`，即偏蓝的"白"），与项目"蓝调深灰蓝"方向一致。

**建议取值（推导，非引用）**：Shell `#0D1117`、Content `#151A23`、Card `#1D2432`——保持 Grafana 式阶梯，整体色相压向 220°~225° 蓝。

## 2. 区域分隔（hairline / 边框 / 卡片阴影）

| 产品 | 边框颜色 / 透明度 | 阴影 | 圆角 | 来源 |
|---|---|---|---|---|
| Grafana | `border.weak` `rgba(204,204,220,0.12)`；medium `0.20`；strong `0.30` | `shadows.z1` = `0px 1px 2px rgba(1,4,9,0.75)` | `radius.default` 6px | 同上 Grafana 源 |
| Linear | `rgba(255,255,255,0.05)` | 未公开参数 | — | sitepeel 测量 |
| Vercel Geist dark | 实色 `gray-400` `#2E2E2E`；alpha 版 `gray-alpha-400` = `#FFFFFF24`（约 14% 白） | `--ds-shadow-small`（暗色下以 1px 边框为主，阴影极弱） | — | vercel.com CSS |

共性规律：**1px hairline + 5%~14% 白色 alpha 边框是主流**；阴影普遍弱而小（Grafana 全产品主力阴影仅 `0 1px 2px`、75% 黑），靠"亮度阶梯 + hairline"而非投影区分层级——正好符合"克制分隔、无玻璃拟态"约束。

**建议取值**：边框 `rgba(148,163,184,0.12)`（蓝灰白 12%，贴近 Grafana）；卡片阴影 `0 1px 2px rgba(0,0,0,0.6)`；圆角 6~8px。

## 3. 冷色双主色分工（indigo 主 + cyan 辅）

| 产品 | 主色（填充动作） | 文字/链接强调色 | 分工规则 | 来源 |
|---|---|---|---|---|
| Vercel Geist dark | `blue-700` `#0072F5`（实心按钮底） | `blue-900` `#52A8FF`（链接、文字态强调）；cyan 系 `teal-900` `#0AC7B4` | 暗色下**填充用深档、文字用亮档**（同一色相两个亮度） | vercel.com CSS（hsl→hex 换算） |
| Grafana | `primary.main` `#3D71D9` | `primary.text`/`border` `#6E9FFF`；`info` 直接等于 primary | info 语义与主色合并，不另设青色 | Grafana 源 |
| Linear | `accent` `#5E6AD2`（indigo，品牌主动作色） | 文本主 `#F7F8F8` / 次 `#D0D6E0` / 弱 `#8A8F98` | 单主色走到底，辅助强调靠灰阶 | sitepeel 测量 |

状态规则（暗色通用）：hover = **变亮**（Vercel 按钮 hover 从 `blue-700` 48%L → `blue-600` 50%L，即 `#0072F5 → #0090FF`）；Grafana 叠加 `action.hover` `rgba(204,204,220,0.10)` 白色遮罩。active/pressed 反向压暗或加深遮罩。

**分工建议（推导）**：indigo `#2F54EB` 负责实心主按钮、导航选中态、选中行/标签底色；cyan（建议 `#13C2C2` 系，antd cyan 或 Vercel `#0AC7B4` 档）负责链接、focus ring、info 提示、图表高亮序列、"运行中"类状态。hover 提亮 4~6% lightness，active 压暗 4~6%。

## 4. 暗色状态色板（含在线状态点）

| 语义 | Grafana 11.6 dark（main / text） | Vercel Geist dark | 备注 |
|---|---|---|---|
| Success | `#1A7F4B` / `#6CCF8E` | `green-900` `#62C073` | Grafana 文档示例 "Healthy" 徽章用 `success.text` 做状态点/徽章文字 |
| Warning | `#FF9900` / `#FBAD37` | `amber-900` `#F2A20D` | — |
| Error | `#D10E5C` / `#FF5286` | `red-900` `#FF6166` | Grafana error 偏品红（raspberry）是其特色 |
| Info | = primary：`#3D71D9` / `#6E9FFF` | `blue-900` `#52A8FF` | 两家都把 info 收敛到主蓝色 |

来源：Grafana 值出自上述 palette.mjs/createColors.mjs 与 [Grafana $__theme 文档](https://grafana.com/docs/grafana/latest/visualizations/dashboards/variables/built-in-variables/)（文档确认 `success.text #6CCF8E`）；Vercel 值由 vercel.com 站点 CSS hsl 换算。Linear 状态绿 `#4CB782`（sitepeel 测量）。

**在线状态点建议**：圆点用亮色档（`#6CCF8E` / `#62C073` 级），不用 main 深档——深绿 `#1A7F4B` 在 `#1D2432` 卡片上对比不足。

## 5. 字体（中西文混排 + tabular-nums）

| 项 | 取值 | 来源 |
|---|---|---|
| Linear | Inter Variable | sitepeel |
| Vercel | Geist Sans + Geist Mono | vercel.com/geist |
| Grafana | 等宽 `'Roboto Mono', monospace`；小号文字 `size.sm` 12px；正文字重 medium=500 | Grafana $__theme 文档 |
| antd 5 默认西文栈 | `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif, …emoji` | [antd 5.22 seed token 源](https://cdn.jsdelivr.net/npm/antd@5.22.0/es/theme/themes/seed.js) |
| antd 5 等宽栈 | `'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace` | 同上 |

中西文混排惯例：antd 默认栈不含具名中文字体（靠系统回退）。中文产品通用做法是在 `sans-serif` 前补 `'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei'`，西文优先命中 `-apple-system/Segoe UI/Roboto`，中文落到 PingFang/雅黑。

tabular-nums 应用位置（行业惯例，参考 [Tailwind font-variant-numeric 文档](https://tailwindcss.com/docs/font-variant-numeric)）：`font-variant-numeric: tabular-nums` 用于**指标数值、表格数字列、时间戳、时长、分页、ID/序列号**——等宽数字防止数据刷新时列宽抖动。不要全局开启，正文与中文不需要。

## 来源可靠性说明

- Grafana、Vercel：一手来源（npm 包源文件 / 官网 CSS 变量），数值可直接信任。
- Linear、Railway：第三方工具测量值（sitepeel / ragspaces），方向可靠、单值建议复核。
- Datadog：品牌主紫 `#632CA6`（[sitepeel 测量](https://sitepeel.dev/design-md/datadoghq.com/)），其控制台深色 token 无公开文档，未采信任何推测值。
- CoreWeave：官网 style-guide 页被 Cloudflare 拦截（403），未取得一手数值，本报告不含其数据。
