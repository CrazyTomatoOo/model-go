# Console 视觉设计规范（旗舰暗色双主题）

日期：2026-12-26 · 状态：定稿 · 关联：[wayfinder 地图：UI 视觉优化：暗色旗舰双主题设计规范](https://github.com/CrazyTomatoOo/model-go/issues/41)、[原型：暗色旗舰视觉（壳层 + 概览 + 登录）代码原型与评审](https://github.com/CrazyTomatoOo/model-go/issues/44)、[拷问：设计规范文档的结构与组件规则覆盖范围](https://github.com/CrazyTomatoOo/model-go/issues/45)、[拷问结果：文档结构与覆盖清单](https://github.com/CrazyTomatoOo/model-go/issues/45#issuecomment-8083488908)、[原型 Resolution](https://github.com/CrazyTomatoOo/model-go/issues/44#issuecomment-8082915280)

> 本文是「设计规范 (design spec)」的终点产物，供实现期直接照表施工。本文**不包含视觉代码实现**，也不改变 `main` 上的前端行为。
> 术语遵循 [`docs/glossary/platform.md`](../glossary/platform.md) 与根 [`GLOSSARY-MAP.md`](../../GLOSSARY-MAP.md)：旗舰暗色主题 (flagship dark theme)、动能色 (energy accent)、明度阶梯 (luminance tiers)、标志性视觉时刻 (signature moment)、设计规范 (design spec)。

---

## 1. 原则与范围

### 1.1 六条不可违背的视觉原则

1. **双主题定位**：暗色是「旗舰暗色主题」，设计以它为旗舰；亮色主题只承担「保持可用基线」，采用同一套 token 规则映射，不做与暗色对等的独立美术设计。
2. **保留 antd 5 底座**：视觉层建立在 antd 5（当前仓库实测版本 `5.29.3`）的 `ConfigProvider` + `darkAlgorithm` / `defaultAlgorithm` + `cssVar` 之上，不迁移组件库、不引入自定义 algorithm、不维护双套样式表。主题切换一律通过更换 `ConfigProvider` 的 `theme` prop（即调用 `brandThemeFor(scheme)`）完成。
3. **明度阶梯优先的区域分隔**：壳层 / 内容区 / 卡片三级背景以明度递进分隔（暗色严格满足「壳层最暗 < 内容区居中 < 卡片最亮」），配合 1px 发线；卡片本身不依赖投影分层，工作区无大面积玻璃拟态、无装饰性模糊光效。
4. **一个标志性视觉时刻**：全站唯一装饰性渐变只允许出现在**登录页品牌标题**与**壳层 Header 品牌标题**这两处文字上（同一款「靛蓝 → 青」渐变字）。工作区（Sider 菜单面、卡片、按钮、标签、背景块）一律不使用渐变或光晕。
5. **双冷色职责清晰**：
   - **靛蓝主色**负责品牌、主操作（实心主按钮）与**导航选中态**；
   - **动能色（青色）**负责链接强调、「活」的数据/图形强调（数据图标 chip、focus 强调）与信息色；**动能色不进入导航菜单选中态**。
6. **克制的状态与动效语义**：在线状态点用绿、离线状态点用中性灰，不把「离线」画成故障红；故障红 / 警告琥珀留给未来的故障、降级状态。动效只服务于功能反馈，遵循第 4.17 节「克制动效基线」。

### 1.2 范围内与范围外

**范围内**：

- 双主题通用设计 token（表面明度阶梯、发线/控件描边、填充阶梯、双冷色与链接色、墨色阶梯、状态色板、阴影、圆角、字体与数字对齐）及与 `brand.ts` / `chromeTokens.ts` 的代码落点映射；
- 壳层区域分隔（Sider / Header / Content / Drawer）与 `chromeInk`、`chromeMenuTokens` 的双主题映射；
- 本文第 4 章列出的现有全部 antd 组件与自绘视觉模式的规则；
- 现有 5 个页面（`/login` 登录、`/` 概览、`/change-password` 改密、`/403`、`/404`）作为验证样本的应用检查清单；
- 双主题 WCAG 对比度验收口径与亮色「可用」基线口径。

**范围外（不在本文或本期立规）**：

- 新视觉的代码实现与合入前端生产代码：实现另起工程 effort 执行；
- 组件库迁移；
- 未来页面（集群、训练任务、推理服务、数据集、模型管理等）的**具体页面设计**；
- 未出现的复杂组件细则：`Table`、`Pagination`、`Tabs`、`Select`、`DatePicker`、`Tree`、`Progress` 等，留到引入对应页面的 effort 中再立（准入底线见第 6.2 节）；
- 多系列图表色板的**具体色值表**：概览页本期无图表模块，只在第 2.4.4 节留下扩展约束，待引入图表组件时以代码原型票定色。

### 1.3 对比度验收口径（WCAG 2.2 AA 基准）

| 对象 | 阈值 | 说明 |
|---|---|---|
| 正文、标题、副标题、按钮文字、菜单文字、链接文字 | 对比度 **≥ 4.5:1** | 本期所有正文字号均为 14px（非大字号），统一按 4.5 验收，不套用 3:1 大字号宽限 |
| 非文字交互控件边界（输入框/按钮常态边框）、focus 指示、状态点、装饰线外的状态图标 | **≥ 3:1** | WCAG 1.4.11 非文字对比度 |
| 纯装饰性分隔线（卡片 1px 边框、Header 底边、Sider 右边、菜单/下拉分割线） | 无 3:1 强制要求，但仍须肉眼可辨 | 这些区域的层级由「明度阶梯」承担，发线只是辅助界定；不要把装饰发线提到 3:1 导致界面变成框线盒子 |
| 禁用态文字与控件、空态占位短横 `—` | WCAG 豁免 | 仅限明确的禁用/非活跃占位元素；可用性提示文字不得借用禁用色 |

本文所有标注的对比度数值均来自两条渠道之一，并已交叉核对：
1. 原型（throwaway 分支 `prototype/dark-flagship`，最终 commit `32f95e7`）在 Chrome 中真实渲染后读取 `getComputedStyle` 颜色并按背景 alpha 合成后计算；
2. 对规范新增的 AA 修正 token（如按钮 hover 文字/填充色），用仓库内 antd `5.29.3` `theme.getDesignToken` 计算精确解析值后按 WCAG 相对亮度公式计算。

---

## 2. Token 体系与代码落点

### 2.1 三层 token 模型与文件职责边界

antd 5 主题解析管道（已在本仓库 `antd@5.29.3` 与 `@ant-design/cssinjs@1.24.0` 源码中核实）顺序为：

```
seed token + 用户传入 token
  → algorithm（darkAlgorithm / defaultAlgorithm）派生 map/alias token
  → override 合并（用户 theme.token 中的非 seed map 键在此处覆盖生效）
  → formatToken（alias 格式化）
  → components.<Component> 组件级 token 覆盖组件内部消费值
```

由此得到四条硬性落地规则（修正早期调研中与实测不符的假设）：

1. **seed 色与 map 覆盖色分开写**：
   - `colorPrimary`、`colorInfo`、`colorSuccess`、`colorError`、`colorWarning` 等属于 **seed 输入**，传进 `token` 后会经算法重算色阶，最终生效值 ≠ 输入 hex（例如暗色下 `colorPrimary` 输入 `#2F54EB`，解析出的按钮填充色是 `#2b4acb`）。表格中凡写「派生值」的，均指算法解析后的结果。
   - 表面底色（`colorBgLayout` / `colorBgContainer` / `colorBgElevated`）与链接 hover/active（`colorLinkHover` / `colorLinkActive`）属于 **map/alias 覆盖**，直接写在 `theme.token` 中即可稳定覆盖算法派生值（已在浏览器验证生效）。
2. **全局 CSS 变量必须挂到 `<html>`（关键）**：antd 5.29 的 `cssVar: true` 若使用默认 key，生成的类（如 `.css-var-r1`）只挂在 antd 组件根节点上，**普通 `<div>`、`body` 和 portal 外层读不到 `--ant-*`**，会静默回退到 CSS 里的亮色 fallback（实测 `.login-card` 会退回白底 `#fff`）。实现必须做到：
   - `ThemeConfig.cssVar` 写固定对象 `{ key: 'modelgo-css-vars' }`（不要使用裸 `true`）；
   - 挂载时执行 `document.documentElement.classList.add('modelgo-css-vars')`（类名必须与 `key` 完全一致），切主题不删该类；
   - 在 `document.documentElement` 上同步 `dataset.colorScheme = scheme` 与 `style.colorScheme = scheme`（内联 `style.colorScheme` 优先级高于 `global.css` 中 `:root { color-scheme: light dark; }`，原生滚动条与表单控件跟随激活主题）。
3. **文件职责边界**（实现时按此表归位代码，禁止交叉乱放）：

| 文件 / 位置 | 负责内容 | 不负责内容 |
|---|---|---|
| `src/theme/brand.ts` | `brandSeeds`、`consoleFontFamily`、`brandThemeFor(scheme: ColorScheme): ThemeConfig`（含 algorithm、seed、`token` map 覆盖、`components` 覆盖、`cssVar.key`）；保留 `brandTheme` 兼容导出指向 `brandThemeFor('light')`（若全部调用点已改为 `brandThemeFor` 可移除） | 壳层墨色与菜单选中样式（归 `chromeTokens.ts`）；签名渐变等纯装饰 CSS |
| `src/shell/chromeTokens.ts` | 导出 `chromeInkFor(scheme)`（返回墨色常量对象）与 `chromeMenuTokensFor(scheme)`（返回 antd `Menu` 组件 token 对象），把当前模块级静态 `chromeInk` / `chromeInkVars` / `chromeMenuTokens` 改造成按 scheme 取值（可保留 `chromeInk` 作为亮色默认值的别名以免漏改测试引用） | 决定页面内容区颜色（内容区只吃 `--ant-color-bg-*`） |
| `src/shell/AppShell.tsx`（及 `src/App.tsx` / 主题 state） | 按当前 scheme 调用 `brandThemeFor(scheme)` 传给根 `ConfigProvider`；壳层 Sider/Header/Drawer 上 `style` 注入 `chromeInkFor(scheme)` 对应的 CSS 变量（`--shell-ink` 等 5 个变量），Menu 外层嵌套 `ConfigProvider` 传 `chromeMenuTokensFor(scheme)` | 在 CSS 里用 `!important` 覆盖自己注入的内联变量（直接把对应 scheme 的对象传进去即可） |
| 应用外壳入口（`src/App.tsx` 或专门 `ThemeProvider`） | 持有 `scheme` 状态（`localStorage` 持久化 + `matchMedia('(prefers-color-scheme: dark)')` 初始值，本期默认旗舰暗色 `dark`），驱动根 `ConfigProvider` 与 `<html>` 属性 | 在组件内部各自 `useState` 存 scheme |
| 并置 CSS（`AppShell.css` / `LoginPage.css` / `OverviewPage.css` / `ChangePasswordPage.css` / `global.css`） | 引用 `var(--ant-color-*)` / `var(--ant-box-shadow*)` 的表面与墨色；签名渐变字；自绘状态点颜色；图标 chip 色；表单错误提示文字 AA 修正色（第 4.8 节）；卡片发线与近零阴影微调 | 给卡片/输入框写死 hex 背景色（避免与 antd token 脱钩）；写无 fallback 裸 `var(--ant-*)` 时忘记确保全局类已挂 `<html>` |

> **依赖**：字体包使用 `@fontsource-variable/inter`（dev/prod dependencies 中的运行时依赖，Vite 自动指纹打包，**不要放 `public/`**），在入口或 `brand.ts` 被引用的入口模块中 `import '@fontsource-variable/inter';`。

### 2.2 表面三级明度与浮层、输入底色 token 表

| 语义 token（CSS 变量） | antd token 键（类型） | 暗色旗舰值 | 亮色基线值 | 消费落点与说明 |
|---|---|---|---|---|
| 壳层一级底色 | `.shell-chrome` 背景（消费内联变量 `--shell-bg`）/ `colorBgBase`（seed 输入） | 壳面 `#0D1117`（`--shell-bg`） | 壳面 `#FFFFFF`（`--shell-bg`） | 暗色 `colorBgBase: '#0D1117'` 同时传给算法作输入；`.shell-chrome` 背景与 Drawer 内容面 `.shell-drawer div.ant-drawer-content` 在 `AppShell.css` 改为 `var(--shell-bg)`，由 `AppShell` 按 scheme 内联注入 `#0D1117` / `#FFFFFF` |
| 内容区二级底色（`--ant-color-bg-layout`） | `colorBgLayout`（map 覆盖） | `#151A23` | `#F3F5F9` | `.ant-layout` 内层 Layout、`body`、`.login-page`、`.change-password-page` 背景；同时被 antd `Segmented` 轨道默认引用 |
| 卡片三级底色（`--ant-color-bg-container`） | `colorBgContainer`（map 覆盖） | `#1D2432` | `#FFFFFF` | antd `Card` 自动消费；`.login-card` 与普通 div 在全局 cssVar 类挂 `<html>` 后同样解析到此值 |
| 浮层抬升色（`--ant-color-bg-elevated`） | `colorBgElevated`（map 覆盖） | `#252E40` | `#FFFFFF` | `Modal`、`Dropdown` 菜单面、`Popover` 等浮层底色（antd 组件自动消费） |
| 输入框内嵌底色 | `components.Input.colorBgContainer`（components 覆盖） | `#151A23` | `#FFFFFF` | 输入框比卡片低一档（亮色调回白底），写入 `brandThemeFor` 的 `components.Input` |

### 2.3 描边与填充 token 表

| 语义 token（CSS 变量） | antd token 键（类型） | 暗色旗舰值 | 亮色基线值 | 用途与实测非文字对比度 |
|---|---|---|---|---|
| 装饰一级发线（`--ant-color-border-secondary`） | `colorBorderSecondary`（map 覆盖） | `rgba(148,163,184,0.12)` | `#E6EAF2` | 卡片边框、Header 底边、Sider 右边、Modal/Dropdown 细发线、分隔线（装饰线，不承担明度分层职责） |
| 全局控件默认描边（`--ant-color-border`） | `colorBorder`（map 覆盖） | `rgba(148,163,184,0.22)` | `#D5DCE8` | 供 Tag 等小型非主输入边框默认引用；交互输入框与默认按钮用下方组件级覆盖以达 3:1 |
| 输入框常态边框 | `components.Input.colorBorder`（components 覆盖） | `rgba(148,163,184,0.66)` | `#D5DCE8`（吃 `colorBorder`） | 暗色对输入内嵌底 `#151A23` 为 **3.70:1**、对卡片底为 **3.46:1**（过 WCAG 1.4.11 非文字 3:1）。亮色为可用基线 |
| 默认按钮常态边框 | `components.Button.defaultBorderColor`（components 覆盖） | `rgba(148,163,184,0.66)` | `#D5DCE8`（吃 `colorBorder`） | 同上与暗色卡片拉开边界（按钮文字本身为 `colorText`，对比度充足） |
| 输入框 hover 边框 | `components.Input.hoverBorderColor`（components 覆盖） | `#8FA8FF` | `#2F54EB` | 暗色对内嵌底 **7.65:1**；亮色对白底 **5.85:1** |
| 输入框 focus 边框与外环 | `components.Input.activeBorderColor` / `activeShadow`（components 覆盖） | 边框 `#2DD4BF`；外环 `0 0 0 2px rgba(45,212,191,0.20)` | 边框 `#0B7A72`；外环 `0 0 0 2px rgba(13,148,136,0.14)` | 动能色 focus 环：暗色边框对内嵌底 **9.37:1**，亮色边框对白底 **5.20:1**；显式设置 `:focus-visible` 可见焦点，禁止去 outline 而不替代 |
| 填充阶梯（`--ant-color-fill-quaternary` 等） | `colorFillQuaternary` / `Tertiary` / `Secondary` / `Fill`（算法派生，不手改） | `rgba(255,255,255,0.04)` / `0.08` / `0.12` / `0.18` | `rgba(0,0,0,0.02)` / `0.04` / `0.06` / `0.15` | 统计小格底（`.overview-stats-tile`）用 `--ant-color-fill-quaternary`（全局 cssVar 挂上后暗色才能拿到 0.04 而非 fallback 0.02 黑）；Dropdown item hover 底用 `colorFillTertiary` 派生表现 |

### 2.4 双冷色分工与链接色

#### 2.4.1 靛蓝主色（品牌、主操作、导航选中）

| 语义 | token 键与类型 | 暗色解析值 | 亮色解析值 | 对比度与说明 |
|---|---|---|---|---|
| 主色 seed | `colorPrimary: '#2F54EB'`（seed） | 输入 `#2F54EB` | `#2F54EB` | 双主题共用品牌种子 |
| 主按钮实心填充（`--ant-color-primary`） | `colorPrimary`（算法派生 map） | `#2b4acb` | `#2f54eb` | 白字对比度：暗 **7.13:1**、亮 **5.85:1**。**导航菜单选中底色也必须取同一个主色**（见下） |
| 主按钮 hover 填充（`--ant-color-primary-hover`） | `colorPrimaryHover`（**map 显式覆盖**） | `#3D5AF1` | `#3B5BDB` | 不覆盖时默认派生值白字不达标（暗 `#5273e0` 白字仅 **4.30:1**，亮 `#597ef7` 白字仅 **3.65:1**）。覆盖后白字对比度：暗 **5.34:1**、亮 **5.67:1** |
| 主按钮 active 填充 | `colorPrimaryActive`（算法派生） | `#263ea0` | `#1d39c4` | 白字对比度：暗 **9.21:1**、亮 **8.63:1**，保持算法派生即可 |
| 主色浅底 / 浅边 | `colorPrimaryBg` / `colorPrimaryBgHover`（算法派生） | `#1c2755` / `#203175` | `#f0f5ff` / `#d6e4ff` | 用于非实心选中背景、Tag 色底等；暗色下不要把它们误当文本色 |
| 文字链接常态 | `colorLink`（随 `colorInfo` 派生 / 亮色主色） | `#13a8a8` | `#2f54eb` | 暗色 `colorLink` 继承青色动能色；对卡片 `#1D2432` **5.33:1**、对内容底 `#151A23` **5.98:1**。亮色为 **5.85:1** |
| 文字链接 hover（`--ant-color-link-hover`） | `colorLinkHover`（**map 显式覆盖**） | `#2DD4BF` | `#1D39C4` | **必须覆盖**：暗色默认 `#146262` 对卡片仅 **2.19:1**；亮色默认 `#85a5ff` 对白底仅 **2.38:1**。覆盖后暗色对卡片 **8.35:1**、亮色对白底 **8.63:1** |
| 文字链接 active | `colorLinkActive`（**暗色 map 显式覆盖**） | `#5EEAD4` | `#1d39c4`（派生） | 暗色覆盖后对卡片 **10.51:1**；亮色派生值对白底 **8.63:1** |

> 规则：文本链接一律用 `colorLink`（`--ant-color-link`），不要用 `colorPrimaryText`（暗色为 `#2b4acb`，偏深不适合暗底正文级链接文字）。

#### 2.4.2 动能色（青色）应用白名单

| 用途 | 暗色取值 | 亮色取值 | 实测/计算对比度 |
|---|---|---|---|
| 数据图标 chip（卡片标题前 28×28 图标块） | 图标 `#2DD4BF`，底 `rgba(19,194,194,0.12)` | 图标 `#0B7A72`，底 `rgba(13,148,136,0.10)` | 暗色图标对 chip 底 **6.73:1**；亮色 **4.62:1** |
| 链接与信息强调 | 见 `colorLink` / `colorLinkHover` 表（由 `colorInfo: '#13C2C2'` seed 派生） | `colorInfo` 保持 `#2F54EB`（链接走靛蓝，避免亮青在白底不清） | 见 2.4.1 |
| 输入 focus 边框与壳层图标按钮 focus outline | `#2DD4BF`（壳层 `.shell-icon-button` / `.shell-user-button` 的 `:focus-visible` `outline: 2px solid` 同色） | Input 用 `#0B7A72`；壳层按钮 focus outline 用 `#2F54EB` 或 `#0B7A72`（对亮壳 `#0B7A72` **5.20:1**） | 均 ≥5:1 |

**动能色禁入清单**：Sider/Menu 选中态文字或选中底色、主按钮填充、普通页面大标题颜色、卡片边框常态色。

#### 2.4.3 图表色板扩展约束（本期只立原则不立表）

本期规范不给出多系列图表色值。未来引入图表组件时需满足：
- 首序列（主数据序列）优先用动能青系，品牌对照序列用靛蓝主色系；
- 任何承载数值含义的系列色、图例色点或折线，对所在卡片底色 `#1D2432` 的非文字对比度须 **≥ 3:1**，且不能仅靠颜色区分系列（辅以线型/标记形状或直接标签）；
- 届时单独立一个代码原型 ticket，用 Playwright 截图与对比度脚本核验后再追加到本规范。

### 2.5 文字墨色阶梯（含 AA 禁线）

| 语义 token（CSS 变量） | 暗色值 | 亮色值 | 允许用途与实测对比度 |
|---|---|---|---|
| 一级墨色 `--ant-color-text`（`colorText`） | `rgba(255,255,255,0.85)` | `rgba(0,0,0,0.88)` | 标题、正文、卡片标题、表单 label、菜单选中文字、Alert message 正文。对卡片底：暗 **11.57:1**、亮 **16.56:1** |
| 二级墨色 `--ant-color-text-secondary`（`colorTextSecondary`） | `rgba(255,255,255,0.65)` | `rgba(0,0,0,0.65)` | 副标题、说明文字、驱动版本/次要元数据、普通菜单项文字、密码策略列表文字。**正文级文字允许使用的最浅墨色**：对卡片/画布底，暗色 **7.35–7.93:1**、亮色 **6.76–6.98:1** |
| 三级墨色 `--ant-color-text-tertiary`（`colorTextTertiary`） | `rgba(255,255,255,0.45)` | `rgba(0,0,0,0.45)` | **只允许用于装饰性图标、非信息图形符号**。禁止用于正文、副标题、说明段落、链接（实测正文副标题对比度暗仅 **4.47:1**、亮仅 **3.31:1**，不达 AA） |
| 四级/禁用墨色 `--ant-color-text-quaternary` / `--ant-color-text-disabled` | `rgba(255,255,255,0.25)` | `rgba(0,0,0,0.25)` | 禁用按钮文字、空态统计占位短横 `—`（WCAG 非活跃/占位豁免） |
| 输入框 placeholder | 默认继承色或 `colorTextQuaternary` | 同左 | 若 placeholder 承载示例格式等信息，必须用 `--ant-color-text-secondary` 覆盖默认淡色（`colorTextQuaternary` 在输入底上仅 2.27/1.83）。**placeholder 永远不单独充当字段 label**（字段 label 由 `Form.Item label` 提供） |

> **现有代码实测坑**：`OverviewPage.tsx` 的 `<Typography.Paragraph type="secondary" className="overview-header-subtitle">` 在当前 antd 版本下 computed `color` 解析为 `rgba(...,0.45)`（三级墨色），而非 0.65。因此规范硬性要求：所有 `Typography` 副标题/说明段落显式声明 `color: var(--ant-color-text-secondary, ...)`（写在并置 CSS 中，见第 4.2 节），不能假定 `type="secondary"` 一定给出 `colorTextSecondary`。

### 2.6 状态色板

把「组件级状态 token（给 Alert 底色/边框/图标）」与「状态点图形色」分开定义，避免状态点误用深色块色。

**（a）antd 组件状态 token（`Alert` 等组件默认消费，算法派生，不覆盖）**

| 状态 | token 键 | 暗色解析值（main / bg / border） | 亮色解析值（main / bg / border） |
|---|---|---|---|
| success | `colorSuccess` / `colorSuccessBg` / `colorSuccessBorder` | `#49aa19` / `#162312` / `#274916` | `#52c41a` / `#f6ffed` / `#b7eb8f` |
| error | `colorError` / `colorErrorBg` / `colorErrorBorder` | `#dc4446` / `#2c1618` / `#5b2526` | `#ff4d4f` / `#fff2f0` / `#ffccc7` |
| warning | `colorWarning` / `colorWarningBg` / `colorWarningBorder` | `#d89614` / `#2b2111` / `#594214` | `#faad14` / `#fffbe6` / `#ffe58f` |
| info（暗色为动能青派生） | `colorInfo` / `colorInfoBg` / `colorInfoBorder` | `#13a8a8` / `#112123` / `#144848` | `#2f54eb` / `#f0f5ff` / `#adc6ff` |

状态图标（Alert `showIcon` 的图标）使用上表 `main` 色：暗色 error 图标在 `errorBg` 上对比度 **4.01:1**（过 3:1），亮色 error 图标为 **2.99:1**（亮基线可接受）。`Alert` 的 `message` 文字色必须保持 `colorText`（详见 4.9），**不要**改成 `colorErrorText`（暗色 `#dc4446` 在卡片上只有 3.67:1）。

**（b）状态点图形色（自绘圆点 `8×8px` 专用色）**

| 状态值（`data-status` / 业务枚举） | 暗色点色 | 亮色点色 | 非文字对比度（对卡片底） | 并排文字色 |
|---|---|---|---|---|
| `online`（在线） | `#6CCF8E` | `#389E0D` | 暗 **8.11:1**、亮 **3.46:1**（均 ≥3:1） | 设备/节点名称用 `colorText`；计数摘要「N 在线」用 `colorTextSecondary` |
| `offline`（离线） | `#64748B` | `#64748B`（双主题同一 slate 灰） | 暗 **3.27:1**、亮 **4.76:1** | 名称仍用 `colorText`（离线不等于文字禁用），可在名称旁附 `colorTextSecondary` 说明 |
| 预留：未来故障态（未实现枚举前禁用） | `#FF5286` | `#CF1322` | 故障语义专用，**不得**提前用于 `offline` | — |
| 预留：未来降级/告警态 | `#FBAD37` | `#D48806` | 仅未来 `degraded` 状态引入时启用 | — |

### 2.7 阴影、圆角、字体与数字对齐

| 项 | 暗色旗舰值 | 亮色基线值 | token 落点 / 规则 |
|---|---|---|---|
| 圆角 | 控件 `6px`（`borderRadius: 6`），卡片 `8px`（`--ant-border-radius-lg`） | 同左 | 双主题共用 seed `borderRadius: 6`；卡片沿用 `--ant-border-radius-lg` |
| 卡片阴影 | `box-shadow: none` | `box-shadow: none` | 卡片只有 1px `colorBorderSecondary` 边框（避免词表「明度阶梯」 Avoid 的阴影分层） |
| 登录/改密独立页表单卡阴影 | `0 1px 2px rgba(0,0,0,0.5)` | `0 2px 8px rgba(15,23,42,0.05)` | `.login-card`、`.change-password-page` 内卡片类（当前改密页使用 antd Card，给对应类名一并加规则） |
| 浮层阴影（`boxShadow` / `boxShadowSecondary`） | `0 6px 16px 0 rgba(0,0,0,0.48), 0 3px 6px -4px rgba(0,0,0,0.40), 0 9px 28px 8px rgba(0,0,0,0.32)`（**map 覆盖**） | 保持 antd 默认 `boxShadow`（`rgba(0,0,0,0.08/0.12/0.05)`） | 不覆盖时 antd 亮色透明度的阴影在暗色浮层 `#252E40` 上几乎不可见（原型实测 Modal 阴影就是默认 0.08）。只作用于 Modal / Drawer / Dropdown / Popover 等浮层，不影响卡片（卡片 `box-shadow: none` 显式压掉） |
| Modal / Dropdown 浮层描边 | 1px `solid` `var(--ant-color-border-secondary)` | 1px `solid` `var(--ant-color-border-secondary)`（或 0px） | 并置全局规则给 `.ant-modal-content`、`.ant-dropdown .ant-dropdown-menu` 加 1px 发线，暗色浮层边界更利落 |
| 字体栈（`--ant-font-family`） | `'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif` | 同左 | 写进 `brand.ts` seed `fontFamily`；`@fontsource-variable/inter` 自托管；中文显式补中文字体族（antd 默认栈缺中文族） |
| 数字等宽 `.tnum` | `font-variant-numeric: tabular-nums;` | 同左 | antd 5 不代管 `tabular-nums`。在 `global.css` 建 `.tnum` 工具类（或目标选择器组），点射到：指标大数字（`.overview-stats-tile-value`）、GPU 驱动版本（`.overview-gpu-driver`）、汇总计数（`.overview-gpu-summary`）、未来表格数值列、时间戳/倒计时秒数/ID。**禁止全局 body 开启**。数字格式化用 `Intl.NumberFormat`（配合当前语言），时间用 `Intl.DateTimeFormat` |
| 遮罩色（`--ant-color-bg-mask`） | `rgba(0,0,0,0.45)`（算法默认派生） | `rgba(0,0,0,0.45)` | Modal / Drawer 遮罩，无需手改 |

### 2.8 `brandThemeFor(scheme)` 参考配置（实现期直接对照的施工蓝本）

以下代码块汇总 2.1–2.7 的全部 antd 可表达 token，已用仓库 `antd@5.29.3` `theme.getDesignToken` 跑通验证键名与派生结果。实现期将其写入 `src/theme/brand.ts`（**本规范文档本身不改动该代码文件**）：

```ts
import { theme, type ThemeConfig } from 'antd';

export type ColorScheme = 'light' | 'dark';

export const brandSeeds = {
  colorPrimary: '#2F54EB',
  colorInfo: '#2F54EB',
  borderRadius: 6,
  fontSize: 14,
  sizeUnit: 4,
  sizeStep: 4,
} as const;

export const consoleFontFamily =
  "'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";

export const CSS_VAR_KEY = 'modelgo-css-vars';

export function brandThemeFor(scheme: ColorScheme): ThemeConfig {
  const isDark = scheme === 'dark';
  return {
    cssVar: { key: CSS_VAR_KEY },
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      ...brandSeeds,
      fontFamily: consoleFontFamily,
      colorBgLayout: isDark ? '#151A23' : '#F3F5F9',
      colorBgContainer: isDark ? '#1D2432' : '#FFFFFF',
      colorBgElevated: isDark ? '#252E40' : '#FFFFFF',
      colorBorderSecondary: isDark ? 'rgba(148,163,184,0.12)' : '#E6EAF2',
      colorBorder: isDark ? 'rgba(148,163,184,0.22)' : '#D5DCE8',
      colorPrimaryHover: isDark ? '#3D5AF1' : '#3B5BDB',
      colorLinkHover: isDark ? '#2DD4BF' : '#1D39C4',
      ...(isDark
        ? {
            colorBgBase: '#0D1117',
            colorInfo: '#13C2C2',
            colorLinkActive: '#5EEAD4',
            boxShadow:
              '0 6px 16px 0 rgba(0,0,0,0.48), 0 3px 6px -4px rgba(0,0,0,0.40), 0 9px 28px 8px rgba(0,0,0,0.32)',
            boxShadowSecondary:
              '0 6px 16px 0 rgba(0,0,0,0.48), 0 3px 6px -4px rgba(0,0,0,0.40), 0 9px 28px 8px rgba(0,0,0,0.32)',
          }
        : {}),
    },
    components: {
      Input: {
        colorBgContainer: isDark ? '#151A23' : '#FFFFFF',
        ...(isDark
          ? {
              colorBorder: 'rgba(148,163,184,0.66)',
              hoverBorderColor: '#8FA8FF',
              activeBorderColor: '#2DD4BF',
              activeShadow: '0 0 0 2px rgba(45,212,191,0.20)',
            }
          : {
              hoverBorderColor: '#2F54EB',
              activeBorderColor: '#0B7A72',
              activeShadow: '0 0 0 2px rgba(13,148,136,0.14)',
            }),
      },
      Button: {
        defaultBorderColor: isDark ? 'rgba(148,163,184,0.66)' : '#D5DCE8',
        defaultHoverColor: isDark ? '#85A5FF' : '#2F54EB',
        defaultHoverBorderColor: isDark ? '#85A5FF' : '#2F54EB',
        defaultActiveColor: isDark ? '#ADC6FF' : '#1D39C4',
        defaultActiveBorderColor: isDark ? '#ADC6FF' : '#1D39C4',
      },
    },
  };
}

export const brandTheme: ThemeConfig = brandThemeFor('light');
```

> 壳层菜单 token 不放上面全局 `components.Menu`，因为壳层 Menu 自带嵌套 `ConfigProvider`（`AppShell.tsx` 现状）——壳层菜单全部走第 3.2 节的 `chromeMenuTokensFor(scheme)`。

---

## 3. 壳层与区域分隔

### 3.1 Sider / Header / Content 的层级与分隔处理

- **结构不变**：保留 `AppShell.tsx` 现有 antd `Layout` 结构：桌面端左侧固定 `Sider`（宽 200px，tablet 折叠 `collapsedWidth=80`，mobile 切 `Drawer`）+ 右侧 `Header`（`.shell-header`）+ `Content`（`.shell-content`）。本期不改信息架构和栅格断点。
- **壳层底色**：Sider、Header、移动 Drawer 内容面统一用**壳层一级底色**（暗 `#0D1117`、亮 `#FFFFFF`），不要继续用 `AppShell.css` 现在的 `background-color: var(--ant-color-primary)`。把 `AppShell.css` 中 `.ant-layout-header.shell-chrome, .ant-layout-sider.shell-chrome` 的背景改为 `background-color: var(--shell-bg)`（在 `AppShell` 注入 `--shell-bg: #0D1117` 或 `#FFFFFF`），或用等价内联 token。
- **内容区底色**：内层 `Layout` 与 `Content` 区域露出 `colorBgLayout`（暗 `#151A23`、亮 `#F3F5F9`）。在 `AppShell.css` 显式写 `.ant-layout { background: var(--ant-color-bg-layout); }` 或确保内层 `Layout` 背景透明让 `body`（`var(--ant-color-bg-layout)`）透出（全局 cssVar 已挂 `<html>`，两者等价；显式 `.shell-content` 外层无独立深色块即可）。
- **通长 1px 发线**（克制派分隔的核心细节）：
  - Header 底边：`border-bottom: 1px solid var(--ant-color-border-secondary)`；
  - Sider 右边：`border-right: 1px solid var(--ant-color-border-secondary)`；
  - **必须去掉菜单自带的半截边框**：`AppShell.css` 的 `.shell-chrome ul.ant-menu-inline` 当前有 `border-inline-end: 1px solid var(--shell-hairline)`，它只画到菜单项末尾（约 91px 处断掉）。改为 `border-inline-end: none;`，让分隔线由 Sider 容器右边的通长发线承担。
- **Header 与 Sider 的关系**：Sider 顶部直接接菜单第一项，Header 在右侧与之同高对齐（antd 默认 Header 64px）。Header 右侧操作区（`中 / EN` Segmented + 用户按钮）靠右排列，间距沿用 `.shell-header-actions { gap: 16px }`。

### 3.2 `chromeInk` 与 `chromeMenuTokens` 双主题映射（`chromeTokens.ts` 落地口径）

将 `src/shell/chromeTokens.ts` 中的静态常量改为按 `ColorScheme` 取值（例如导出 `chromeInkFor(scheme)`、`chromeInkVarsFor(scheme)`、`chromeMenuTokensFor(scheme)`；为少改引用，也可让 `chromeInk` 继续等于 `chromeInkFor('light')` 供测试兼容，但 `AppShell.tsx` 必须改用 `For(scheme)` 版本）：

**（a）`chromeInk` 墨色表（映射为 `--shell-ink`、`--shell-ink-dim`、`--shell-ink-hover`、`--shell-ink-active`、`--shell-hairline` 5 个内联 CSS 变量）**

| 变量键 / `chromeInk` 字段 | 暗色壳面（`#0D1117`） | 亮色壳面（`#FFFFFF`） | 暗色壳上文字对比度 |
|---|---|---|---|
| `base` / `--shell-ink` | `rgba(230,237,243,0.94)` | `rgba(15,23,42,0.88)` | 品牌标题字与图标 >12:1 |
| `dim` / `--shell-ink-dim` | `rgba(230,237,243,0.68)` | `rgba(15,23,42,0.65)` | 普通菜单文字（菜单覆盖用 `itemColor` 同值） |
| `hover` / `--shell-ink-hover` | `rgba(148,163,184,0.12)` | `rgba(15,23,42,0.05)` | 壳上按钮/图标 hover 背景 |
| `active` / `--shell-ink-active` | `rgba(148,163,184,0.18)` | `rgba(15,23,42,0.08)` | 按压/激活底色（注意：Menu 选中底色不走它，走下方 `itemSelectedBg`） |
| `hairline` / `--shell-hairline` | `rgba(148,163,184,0.12)` | `#E6EAF2` | Drawer 内部分隔线（壳层 Header/Sider 外边界用 `--ant-color-border-secondary`） |

**（b）`chromeMenuTokensFor(scheme)` 表（传给 Menu 外层嵌套 `ConfigProvider` 的 `theme={{ components: { Menu: ... } }}`）**

| antd Menu 组件 token 键 | 暗色值 | 亮色值 | 说明与实测对比度 |
|---|---|---|---|
| `itemBg` / `subMenuItemBg` | `'transparent'` | `'transparent'` | 露出壳面一级底色 |
| `itemColor` | `rgba(230,237,243,0.68)` | `rgba(15,23,42,0.65)` | 普通菜单项：暗色实测 **7.75:1**、亮色 **5.57:1** |
| `itemHoverColor` | `rgba(230,237,243,0.95)` | `rgba(15,23,42,0.88)` | hover 提亮文字（实测 hover 前景） |
| `itemHoverBg` | `rgba(148,163,184,0.12)` | `rgba(15,23,42,0.05)` | hover 底色与 ink hover 一致 |
| `itemSelectedColor` | `'#FFFFFF'` | `'#FFFFFF'` | 选中文字纯白 |
| `itemSelectedBg` | `'#2b4acb'`（与 `colorPrimary` 解析值一致，或直接写 `'var(--ant-color-primary)'`） | `'#2F54EB'` | **靛蓝主色实心选中**，动能青不出现。白字对比度暗 **7.13:1**、亮 **5.85:1**（若直接写 hex `#2b4acb` 就与 2.8 表中的解析值同源；若传 `'var(--ant-color-primary)'` 也已在 Menu 根节点作用域内） |
| `itemBorderRadius` | `6` | `6` | 沿用现有几何 |

同时把 `chromeMenuTokens` 中的菜单 CSS 微调收敛为：
- 壳层菜单项 normal/hover/selected 颜色尽量由上面 `chromeMenuTokensFor` 承担（antd `Menu` 组件 token 对选中项有内建样式）。若原 CSS 中有硬编码覆盖 `.ant-menu-item-selected`，需同步改为 `background: var(--ant-color-primary)` 或删除让组件 token 生效；验收时以浏览器 computed 背景为 `rgb(43,74,203)`（暗）/`rgb(47,84,235)`（亮）为准。
- 嵌套 `ConfigProvider` 在 portal 中的影响已验证无冲突：Drawer 内 Menu 也在同一个 `chromeMenuTokensFor(scheme)` 的嵌套 `ConfigProvider` 中，行为一致。

### 3.3 壳层头像与品牌字

| 元素 | 暗色值 | 亮色值 | 备注 |
|---|---|---|---|
| `.shell-user-button` 文字与图标 | `var(--shell-ink)`，hover 背景 `var(--shell-ink-hover)` | 同左（变量值随 scheme 换） | 用户名 `.shell-user-name` 保留 `max-width: 160px` 省略截断；触发器为原生 `<button type="button">`（现状已符合） |
| `.shell-avatar`（28px） | 背景 `rgba(47,84,235,0.34)`，文字 `#D6E0FF` | 背景 `#EEF2FF`，文字 `#2F54EB` | 需覆盖 `.shell-user-button .shell-avatar` 当前 `background-color: var(--shell-ink); color: var(--ant-color-primary)`（暗色若直接吃 `--shell-ink` 会变成浅白圆球，对比不协调）。`color: #D6E0FF` 在 `#2F54EB` 系雾底上清晰可读 |
| `.shell-brand`（Header 内 `<Typography.Title level={4}>`） | 签名渐变字（见 5.2），字号/行高沿用 antd `Title level={4}`，`margin: 0` | 签名渐变字（亮色变体） | 品牌文字当前是「ModelGo 控制台」，不换文案 |

---

## 4. 组件规则

本章覆盖 #45 定案的现有全部 antd 组件与自绘模式。每个组件给出「结构/状态规则 + 双主题 token 或 CSS 取值 + 必须覆盖的 antd 默认值（AA 修正项用 ⚠️ 标出）」。所有组件默认继承 2.8 的 `brandThemeFor(scheme)`，表内未特别说明即**无需额外写 CSS**，antd 吃对应 token 即可。

### 4.1 Button 按钮

| 状态 / 类型 | 暗色值（token 或色值） | 亮色值 | 说明 |
|---|---|---|---|
| `type="primary"` 常态填充 / 文字 | `colorPrimary` `#2b4acb` / `#FFFFFF` | `colorPrimary` `#2f54eb` / `#FFFFFF` | 白字对比度 7.13 / 5.85。用于登录提交、改密提交、403/404 返回首页、Modal 确定键 |
| `type="primary"` hover 填充 | ⚠️ `colorPrimaryHover` 已全局 map 覆盖为 `#3D5AF1`（白字 5.34） | ⚠️ `#3B5BDB`（白字 5.67） | 已写入 2.8 全局 map 覆盖，**不要回退成算法默认 `#5273e0` / `#597ef7`**（白字不达标） |
| `type="primary"` active / loading | active `#263ea0`（白字 9.21）；loading 态文字与 spinner 白字、保持原填充并禁重复提交 | active `#1d39c4`（白字 8.63） | loading 用 antd `loading` prop 自带 spinner；文案如「登录中…」「保存中…」可用省略号 `…` |
| `default` 常态文字 / 底 / 边 | `colorText`（对卡 11.57） / `colorBgContainer`（在卡片内即与卡同色） / `components.Button.defaultBorderColor` `rgba(148,163,184,0.66)` | `colorText`（16.56） / `#FFFFFF` / `#D5DCE8` | 默认按钮在暗色卡片上底色可与卡同色，靠 3.46:1 控件边框区分边界 |
| `default` hover / active | ⚠️ hover 文字与边框 `#85A5FF`（6.53）、active `#ADC6FF`（9.11），hover 背景保持 `colorBgContainer` 或微提亮 `colorFillQuaternary` | ⚠️ hover 文字与边框 `#2F54EB`（5.85）、active `#1D39C4`（8.63） | **已写入 2.8 `components.Button`**（`defaultHoverColor` 等四键）。不覆盖时 antd 默认 `colorPrimaryHover` 会让按钮 hover 文字跌到暗 3.62 / 亮 3.65 |
| `type="link"` 文字链接按钮 | 文字 `colorLink` `#13a8a8`、hover `colorLinkHover` `#2DD4BF`、active `colorLinkActive` `#5EEAD4` | 文字 `#2F54EB`、hover/active `#1D39C4` | 文字对比度 5.33/8.35/10.51（暗）、5.85/8.63（亮）全部过 AA |
| `type="text"` / 危险 `danger` | `type="text"` 默认文字 `colorText`；`danger` 实心按钮不在本期样本页面内使用，未来引入时须单独核验白字 ≥4.5（antd 默认 `colorError #dc4446` 配白字仅 **4.24:1**，不能直接默认上线） | 同左 | 本期页面未使用 `danger` 实心按钮，故不立新色值；文字链接式危险操作若未来出现也需单独定 AA 红字 |
| 禁用态 `disabled` | 文字 `colorTextDisabled`（`rgba(255,255,255,0.25)`），背景 `colorFillTertiary` 派生（实测快捷入口禁用按钮字色即此值） | 文字 `rgba(0,0,0,0.25)` | 仅用于「即将上线」等不可交互入口；WCAG 非活跃豁免，正常可用按钮不得滥用 disabled 样式。**提交按钮在请求未发出前保持可用**（`submitting` 时才 `loading`；429 冷却倒计时期间允许 `disabled` 并显示剩余秒数，这是登录安全业务规则，属功能禁用） |
| 尺寸、图标间距与可访问性 | 快捷入口按钮 `size="large"`（现状），表单底部主按钮块级 `block`（登录页）或 `Flex justify="flex-end" gap="small"`（Modal） | 同左 | 纯图标按钮（如 mobile 汉堡 `.shell-icon-button`）必须有 `aria-label`；`:focus-visible` 有 2px 可见 outline（不删除默认 outline 而不补替代） |

### 4.2 Typography 文字排版

- 标题层级沿用现有语义：页面主标题 `Title level={3}`（`.overview-header-title`），登录卡内主标题 `Title level={1}`（`.login-title`），登录品牌欢迎语 `Title level={2}`（`.login-brand-title`），壳层品牌 `Title level={4}`（`.shell-brand`），弹窗标题用 Modal 自带 `.ant-modal-title`。保持 DOM 标题层级基本递进，不跳级用样式造假。
- **墨色硬性规则**（写进并置 CSS，修正 `type="secondary"` 实测落 tertiary 的问题）：
  ```css
  .overview-header-subtitle.ant-typography,
  .login-brand-tagline,
  .overview-empty-desc {
    color: var(--ant-color-text-secondary);
  }
  ```
  卡片内辅助说明（如密码策略列表 `PasswordPolicyList`）若用 `Typography.Text type="secondary"`，同样显式设置 `color: var(--ant-color-text-secondary)` 并自查浏览器 computed 值确实为 `rgba(...,0.65)`。
- 文案与数字细节：省略号统一用单字符 `…` 而非 `...`；数字计数用阿拉伯数字（「8 个模型」语义，非「八个」）；按钮文案用具体动词短语（现有「修改密码」「返回首页」符合）；页面标题/卡片标题不加装饰色（除 `.shell-brand` 与 `.login-brand-title` 两处签名渐变字外，其余标题一律 `colorText`）。

### 4.3 Card 卡片与自绘统计小格

- 表面与边界：antd `Card` 背景自动吃 `colorBgContainer`（暗 `#1D2432` / 亮 `#FFFFFF`）。在 `OverviewPage.css` 给 `.overview-card.ant-card` 明确：
  ```css
  .overview-card.ant-card {
    background: var(--ant-color-bg-container);
    border: 1px solid var(--ant-color-border-secondary);
    box-shadow: none; /* 覆盖 antd 默认 Card 或 hover 阴影 */
  }
  ```
  Card 的 `.ant-card-head` 下边框与分割线同样用 `--ant-color-border-secondary`（antd 默认消费 `colorBorderSecondary`，已是该值）。
- 卡片标题行（`.overview-card-title`）：图标 chip 28×28px，圆角 `var(--ant-border-radius)`，图标色与 chip 底按 2.4.2 表（暗 `#2DD4BF` on `rgba(19,194,194,0.12)`；亮 `#0B7A72` on `rgba(13,148,136,0.10)`）；标题文字 `colorText`。
- 卡片 extra 摘要（`.overview-gpu-summary`，如「2 在线 · 1 离线」）：字号 `var(--ant-font-size-sm)`（12px），颜色 `var(--ant-color-text-secondary)`（对卡片 7.35:1），加 `font-variant-numeric: tabular-nums`（或挂 `.tnum`）。
- 资源水位小格 `.overview-stats-tile`：普通 `div`，背景 `var(--ant-color-fill-quaternary)`（暗色全局变量生效后为白 0.04 alpha，不再是 fallback 0.02 黑；亮为黑 0.02），圆角 `8px`，内边距 16px；数值 `.overview-stats-tile-value` 24px/600 字重、`colorText`、带 `.tnum`；标签 `.overview-stats-tile-label` 12px、`colorTextSecondary`。
- 栅格与间距：沿用 `OverviewPage.css` 现有 12 栅格（GPU 卡 span 8、资源水位卡 span 4、快捷入口卡 span 12，小于 991px 收为 span 12）与 `24px` 卡片间距、`24px` 页边距（mobile `16px`），全部保持 4px 网格。卡片本身不做 hover 上浮、放大或发光。

### 4.4 Menu 导航菜单

- 视觉值全部由第 3.2 节（b）`chromeMenuTokensFor(scheme)` 给出，容器透明、圆角 6px。菜单项普通/hover/selected 颜色不通过装饰性青色条表达（A 基座为**整行靛蓝实心块 + 白字**，无左侧青条）。
- 菜单项右端分隔：删掉 `ul.ant-menu-inline` 的 `border-inline-end`，Sider 右边界通长发线见 3.1。
- 可访问性：Menu item 键盘可达沿用 antd Menu 默认行为；选中项与当前路由同步（现有 `selectedKeys = location.pathname === '/' ? ['/'] : []` 逻辑保留）；icon 为装饰时 `aria-hidden="true"`（当前自定义 SVG 图标在文字左侧，旁边有可见文字标签，不构成纯图标按钮）。
- 抽屉内 Menu（mobile `Drawer`）：与 Sider 共用同一 `chromeMenuTokensFor(scheme)`，抽屉头部与操作区底部分隔线用 `var(--shell-hairline)`。

### 4.5 Dropdown 用户菜单浮层

`UserMenu.tsx` 使用 `trigger={['click']}` 的 `Dropdown`（点击触发，键盘可通过触发按钮 Enter/Space 打开）。其菜单 portal 到 `<body>` 下——这正是第 2.1 节要求把 cssVar 类挂到 `<html>` 的原因之一。

| 项 | 暗色值 | 亮色值 | 规则 |
|---|---|---|---|
| 菜单面底色 | `colorBgElevated` `#252E40`（实测 `rgb(37,46,64)`） | `colorBgElevated` `#FFFFFF` | antd 自动消费 `colorBgElevated` |
| 菜单面边框与阴影 | 1px `var(--ant-color-border-secondary)` + 2.7 节暗色深阴影覆盖 | 1px `var(--ant-color-border-secondary)`（或 antd 默认无边框）+ antd 默认浅阴影 | 用并置 CSS：`.ant-dropdown .ant-dropdown-menu { border: 1px solid var(--ant-color-border-secondary); }`（选择器按 antd 实际类层级验证生效） |
| 菜单项常态文字与图标 | `colorText` `rgba(255,255,255,0.85)` | `colorText` `rgba(0,0,0,0.88)` | 实测常态字色即此值；当前菜单项为「修改密码」与「退出登录」，均为普通操作非立即危险动作，保持常规色 |
| 菜单项 hover 背景与文字 | 背景 `rgba(255,255,255,0.08)`（`colorFillTertiary` 系表现），文字 `colorText`（合成底上对比度 **8.20:1**） | 背景 `rgba(0,0,0,0.04)`，文字 `colorText`（对比度 **>14:1**） | antd Dropdown 默认 itemHover 表现即可，无需覆盖；若需要显式键可核对 `Menu.itemHoverBg` 在 Dropdown 菜单上的作用域（Dropdown 内嵌 Menu，注意全局 Menu 覆盖勿污染 Dropdown：把壳层 Menu 覆盖严格限制在 `.shell-chrome` 选择器下） |
| 分割线 `type: 'divider'` | `var(--ant-color-border-secondary)` | 同左 | antd 自动消费 |

### 4.6 Segmented 语言切换（Header 中 `中 / EN`）

`LanguageSwitch.tsx` 的 `Segmented` 直接放在 Header `.shell-header` 上（壳层内），实测 `brandThemeFor` 下表现如下（原型 A 浏览器实测值）：

| 项 | 暗色实测值 | 亮色实测值 | 规则说明 |
|---|---|---|---|
| 轨道底色 `trackBg` | `#151A23`（antd 默认引用 `colorBgLayout`） | `#F3F5F9` | 在暗壳 `#0D1117` 上轨道比壳亮一档，自然嵌入；在亮白壳 `#FFFFFF` 上轨道为浅灰蓝，对比柔和但可用 |
| 未选中项文字 | `colorTextSecondary`（`rgba(255,255,255,0.65)`，对轨道 **7.93:1**） | `colorTextSecondary`（对轨道 **6.76:1**） | antd 默认即此表现，达标 |
| 选中块底色 / 文字 | `#252E40`（`colorBgElevated`） / `colorText`（**10.26:1**） | `#FFFFFF` / `colorText`（**16.56:1**） | antd 默认选中块抬升一档，无青色；选中块圆角跟随品牌圆角 |

结论：**Segmented 不需要任何自定义 token 或 CSS 覆盖**，只要 `brandThemeFor` 的 `colorBgLayout` / `colorBgElevated` / `colorText` 按表配置即可。若后续觉得亮色轨道在 `#FFFFFF` 壳面上过于浅淡需要加强，只允许改 `components.Segmented.trackBg` 一档到 `colorFillSecondary`，且需复测未选中文字对比度 ≥4.5（本期不作为必做项）。Segmented 已有 `aria-label`（现状已具备）。

### 4.7 Drawer 移动端壳层抽屉

- 抽屉内容面 `.shell-drawer div.ant-drawer-content`：背景与壳面一致（暗 `#0D1117`、亮 `#FFFFFF`），并注入与桌面壳相同的 `chromeInkVarsFor(scheme)`（`AppShell.tsx` 已在 Drawer `style` 注入变量，改造后同样调用 `For(scheme)` 版本）。
- 抽屉头部 `.ant-drawer-header`：背景透明，底边 `1px solid var(--shell-hairline)`；关闭按钮 `color: var(--shell-ink)`；标题文字 `color: var(--shell-ink)`。
- 抽屉遮罩与阴影：遮罩 `colorBgMask` `rgba(0,0,0,0.45)`；Drawer 为浮层，吃 2.7 节暗色深阴影 `boxShadow`（Drawer 右侧投影由 antd `boxShadow` 类 token 应用，必要时对 `.ant-drawer-content` 补 `box-shadow: var(--ant-box-shadow)`）。
- 抽屉内滚动：给抽屉内容加 `overscroll-behavior: contain`，避免抽屉滚到底后带动背后页面滚动。

### 4.8 Form 表单与 Input / Input.Password 输入框

| 部位 | 暗色规则与取值 | 亮色规则与取值 | 落点说明 |
|---|---|---|---|
| 表单方向与 label | 现有均为 `layout="vertical"`；label 文字 `colorText`（实测 `rgba(255,255,255,0.85)`） | label 文字 `colorText`（`rgba(0,0,0,0.88)`） | antd 自动消费 `colorText` |
| 必填星号 `*` | `colorError` `#dc4446`（对卡片非文字对比度 **3.67:1** ≥3:1） | `colorError` `#ff4d4f`（**3.27:1** ≥3:1） | antd Form 默认消费 `colorError`，星号是装饰性必填提示，label 本身用 `colorText` 保证可读 |
| Input 常态底 / 文字 / 边框 | 底 `colorBgContainer`（组件覆盖为 `#151A23`）、文字 `colorText`（对内嵌底 **12.79:1**）、边框 `rgba(148,163,184,0.66)`（**3.70:1**） | 底 `#FFFFFF`、文字 `colorText`（**16.56:1**）、边框 `#D5DCE8` | 全部由 2.8 `components.Input` 给出；普通 `<input class="ant-input">` 直接吃 token，`.ant-input-affix-wrapper` 同理 |
| Input hover / focus | hover 边框 `#8FA8FF`；focus 边框 `#2DD4BF` + 外环 `0 0 0 2px rgba(45,212,191,0.20)` | hover 边框 `#2F54EB`；focus 边框 `#0B7A72` + 外环 `0 0 0 2px rgba(13,148,136,0.14)` | 已写入 `components.Input` 的 `hoverBorderColor` / `activeBorderColor` / `activeShadow`（实测覆盖键名在 antd `Input/style/token.d.ts` 中存在） |
| 密码可见性切换眼睛图标 | 默认 tertiary 图标色 hover 提亮至 `colorText`（对输入底 ≥6:1） | 同左 | antd Input.Password 默认图标色；不把它当正文文字验收 |
| 输入校验错误边框与阴影 | 错误态边框 `colorError`（`#dc4446`，非文字 **3.67:1** 达标） | 错误态边框 `colorError`（`#ff4d4f`，**3.27:1** 达标） | antd `status="error"` 默认行为保留 |
| **⚠️ 字段错误提示文字（AA 修正项）** | 覆盖 `.ant-form-item-explain-error` 颜色为 **`#FF7A8A`**（对卡片 `#1D2432` **6.22:1**、对错误底 `#2c1618` **6.80:1**） | 覆盖为 **`#CF1322`**（对白底 **5.57:1**） | **必须覆盖**：antd 默认错误提示文字取 `colorError`（暗 `#dc4446` 在卡片上只有 **3.67:1**、亮 `#ff4d4f` 在白底上只有 **3.27:1**），不达正文 4.5。用下面 CSS 规则覆盖（优先级高于 antd 单类规则） |
| 策略说明 `PasswordPolicyList` | 列表文字 `var(--ant-color-text-secondary)`，字号沿用 12px | 同左（亮色 secondary） | 用并置 CSS 给 `.password-policy-list` 设 `color: var(--ant-color-text-secondary)`，不要落在 tertiary |

字段错误文字 CSS（放入 `global.css` 或 antd 覆盖样式入口，依赖 `<html data-color-scheme="dark|light">`）：

```css
html[data-color-scheme='dark'] .ant-form-item .ant-form-item-explain-error {
  color: #ff7a8a;
}
html[data-color-scheme='light'] .ant-form-item .ant-form-item-explain-error {
  color: #cf1322;
}
```

**表单通用交互与无障碍规则**（与 Vercel Web Interface Guidelines 对齐）：

- 字段 label 可点击聚焦输入框（`Form.Item` 的 `label` + `name` 自动关联 `htmlFor`/`id`，保持现有写法不拆散）；输入框 `name` 与 `autoComplete` 保留语义值（登录 `username` / `current-password`，改密 `current-password` / `new-password`）。
- 允许密码管理器与粘贴：禁止 `onPaste` 阻止默认粘贴；用户名输入框可加 `spellCheck={false}`。
- 错误内联展示在对应字段正下方；提交校验失败时聚焦第一个错误字段；服务端返回的字段错误映射到具体 `Form.Item`（改密弹窗已实现此映射，保持）。
- 提交按钮在点击发起请求前保持可用，请求中 `loading` 显示 spinner；仅在安全冷却（429 倒计时）时禁用并文案显示剩余秒数（倒计时数字加 `.tnum`）。

### 4.9 Alert 提示条

`Alert` 在登录页（登录失败错误，常带 `closable` 与 `.login-error-shake`）和改密弹窗（429 限流错误、网络/未知错误、成功 `type="success"`）中使用。

| 部位 | 暗色取值 | 亮色取值 | 规则说明 |
|---|---|---|---|
| 背景 / 边框 / 图标色 | 按 2.6 节（a）表自动消费：`error` 底 `#2c1618` / 边 `#5b2526` / 图标 `#dc4446`；`success` 底 `#162312` / 边 `#274916` / 图标 `#49aa19`；`info` 底 `#112123` / 边 `#144848` / 图标 `#13a8a8` | 按 2.6 节（a）表自动消费：`error` 底 `#fff2f0` / 边 `#ffccc7` / 图标 `#ff4d4f` 等 | 无需写背景/边框 CSS，antd `Alert` 全部消费 2.6（a）派生 token；暗色 error 图标对底 **4.01:1** |
| `message` / `description` 正文 | **`colorText` `rgba(255,255,255,0.85)`**（在 error 底 `#2c1618` 上实测 **12.49:1**） | **`colorText` `rgba(0,0,0,0.88)`**（在 error 底 `#fff2f0` 上实测 **15.36:1**） | 浏览器实测 antd Alert message 默认就是 `colorText`。**禁止**为了「状态色统一」把 message 覆盖成 `colorErrorText`（暗色 3.67:1 不达标） |
| 关闭图标 `closable` | 默认图标色并保证 hover 可见 | 同左 | 可关闭 Alert 不加其他动画；`showIcon` 开启时图标 `aria-hidden` 由 antd 处理 |

错误抖动动画 `.login-error-shake`（0.4s `ease-in-out` 横向位移）保留，属于功能性反馈动效，受 `prefers-reduced-motion` 全局规则自动压平。

### 4.10 Modal 弹窗

两处使用：`ChangePasswordModal`（改密弹窗，`width={400}`、`footer={null}` 自定义底部按钮）和 `UserMenu` 登出确认弹窗（默认 footer，带 `okText`/`cancelText`、`confirmLoading`）。

| 项 | 暗色值 | 亮色值 | 规则说明 |
|---|---|---|---|
| 内容容器 `.ant-modal-content` 底色 | `colorBgElevated` `#252E40`（浏览器实测值） | `colorBgElevated` `#FFFFFF` | antd Modal 默认吃 `colorBgElevated`（不是卡片的 `colorBgContainer`，符合浮层抬升规则） |
| 标题 `.ant-modal-title` / 正文 | `colorText`（在 `#252E40` 上对字 **10.26:1**） | `colorText`（对白底 **16.56:1**） | antd 默认消费 `colorText` |
| 浮层描边与阴影 | 1px `var(--ant-color-border-secondary)` + 2.7 暗色深阴影 `boxShadow` | antd 默认阴影（或 1px 浅发线） | 全局浮层 CSS 统一处理；关闭图标色保持可辨 |
| 遮罩 | `rgba(0,0,0,0.45)`（实测 `colorBgMask`） | 同左 | Modal 自带遮罩 |
| 底部按钮布局 | 自定义 footer 用 `Flex justify="flex-end" gap="small"`（改密弹窗现状），取消按钮 `default` 在左、主按钮 `type="primary"` 在右；主按钮 `colorPrimary`（白字 7.13/5.85） | 同左 | 登出确认 Modal 的 `ok` 按钮保持默认主按钮（非 danger 破坏性立即删除；如需强调退出可用默认主按钮即可） |
| 行为规则 | 打开动画完成后聚焦首个输入（改密弹窗已在 `afterOpenChange` 实现），Esc 可关闭（提交中 `submitting` 阻止误关闭可保留）；关闭后焦点归还触发按钮 | 同左 | 保留现有 `destroyOnHidden` 与关闭重置表单逻辑 |

### 4.11 Tag 标签

用于快捷入口「即将上线」徽标（`.overview-shortcut-tag`，放在 disabled 按钮内右侧）。

- 暗色实测表现：默认 Tag 底色为 `rgb(38,45,58)`（`#262D3A` 系），边框 `colorBorder`（`rgba(148,163,184,0.22)`），文字 `colorText`（`rgba(255,255,255,0.85)`，在 Tag 底上对比度 **10.42:1**）。
- 亮色实测表现：底色 `#FAFAFA`、边框 `#D5DCE8`（`colorBorder`），文字 `colorText`（**>15:1**）。
- 规则：继续使用无 `color` 属性的默认 `<Tag className="overview-shortcut-tag">`，**不给它加青色或蓝色预设色**，因为它附着在禁用按钮上表达「未开放」，用中性默认 Tag 最克制。Tag 与左侧文案的间距由 `.overview-shortcut-tag { margin-left: auto; }` 保证。
- 注意：全局 `colorBorder` 在暗色保持 `rgba(148,163,184,0.22)`（没有在全局抬到 0.66），所以 Tag 边框不会变粗重；0.66 边框只通过 `components.Input` 和 `components.Button.defaultBorderColor` 作用到输入框与默认按钮。

### 4.12 Avatar 头像

- 用于壳层 Header 右侧 `.shell-avatar`（`size={28}`，首字母/首汉字缩写 `getInitials`），配色按第 3.3 节表覆盖（暗色 `rgba(47,84,235,0.34)` 底 + `#D6E0FF` 字；亮色 `#EEF2FF` 底 + `#2F54EB` 字），不再沿用 `background-color: var(--shell-ink)` 导致暗色下变浅色圆球的旧规则。
- 文字粗细 `font-weight: 600`（沿用 `AppShell.css` 现状），圆角为 antd Avatar 默认圆形。头像不单独承载操作，交互在外层 `button.shell-user-button` 上。

### 4.13 空态（自绘 OverviewEmpty 与 antd Empty）

概览卡片的空态目前用自绘组件 `OverviewEmpty`（图标圆形容器 `.overview-empty-icon` + 标题 `.overview-empty-title` + 描述 `.overview-empty-desc`），未引入 antd `Empty` 到页面主体；规则同时覆盖自绘与 antd `Empty`（避免未来换用组件库时失守）：

| 元素 | 暗色值 | 亮色值 | 对比度与说明 |
|---|---|---|---|
| 容器内边距 | `padding: 24px 16px`（统计卡内嵌可 `16px 8px 0`，沿用 `OverviewPage.css`） | 同左 | 布局留白不改 |
| 图标容器 `.overview-empty-icon`（48px 圆） | 底 `var(--ant-color-fill-quaternary)`，图标色可用 `var(--ant-color-text-tertiary)`（装饰图标允许 tertiary） | 底 `var(--ant-color-fill-quaternary)`，图标 `colorTextTertiary` | 图标是装饰性图形，含义由标题文字承载（与现有 `OverviewEmpty` 注释「Icon stays decorative」一致） |
| 空态标题 `.overview-empty-title` | `colorText`（对卡片 **11.57:1**） | `colorText`（**16.56:1**） | 字号 `var(--ant-font-size-lg)`（16px） |
| 空态描述 `.overview-empty-desc` | **`var(--ant-color-text-secondary)`**（**7.35:1**） | **`var(--ant-color-text-secondary)`**（**6.98:1**） | 不要用 tertiary；如改用 antd `Empty`，给 `.ant-empty-description` 同样设 `color: var(--ant-color-text-secondary)` |
| 统计占位短横 `—`（`.overview-stats-tile-value-empty`） | `colorTextQuaternary`（`rgba(255,255,255,0.25)`） | `colorTextQuaternary` | 占位符豁免，仅用于表示「暂无数据」的 `—`，不要替换为有语义的状态文字 |

### 4.14 加载态（Spin / GuardLoading）

- `GuardLoading`（路由守卫首次解析 `/auth/me` 的全屏 loading）：外层 `.guard-loading` 背景应露出 `colorBgLayout`（全屏容器确保背景 `var(--ant-color-bg-layout)` 或透明透出 body 全局底色，避免暗色启动瞬间闪白屏——刷新时首屏 `body` 底色已由 `global.css` 的 `var(--ant-color-bg-layout)` 提供）。
- `Spin` 旋转指示器颜色吃 `colorPrimary`（暗 `#2b4acb`、亮 `#2f54eb`）或 antd `Spin` 默认主色 token，不为 loading spinner 引入青色。`size="large"` 居中（`min-height: 100vh` flex 居中保持现状）。
- 按钮内 loading 由 Button `loading` prop 提供；若页面上出现异步加载文案（如「加载中…」），文字用 `colorTextSecondary` 并以 `…` 结尾，动态插入的提示容器加 `aria-live="polite"`。

### 4.15 Result 结果页（403 / 404）

- `ForbiddenPage`（`status="403"`，带 3 秒倒计时文案和「返回首页」主按钮）与 `NotFoundPage`（`status="404"`，带返回主按钮）均使用 antd `<Result>`。
- 背景：外层容器当前只设了 `minHeight: 100vh` 透明背景，透出 `body` 的 `var(--ant-color-bg-layout)`（暗 `#151A23`、亮 `#F3F5F9`）——保持透明或显式写 `background: var(--ant-color-bg-layout)`，确保不在暗色下露出白底。**实现时检查内联 style**：`ForbiddenPage` / `NotFoundPage` 内联样式只有布局属性，无颜色硬编码，保留即可。
- 文字与按钮：Result `title` 用 `colorText`（或 antd Result 默认标题色，需实测确认对 `colorBgLayout` ≥4.5；若 antd Result title 默认吃 `colorTextHeading` 即等价 `colorText`，直接用默认并核验）、`subTitle` 强制检查吃 `colorTextSecondary`（与第 2.5 节同样防范 `0.45` tertiary 墨色；若 computed 为 `rgba(...,0.45)` 则显式 CSS 覆盖 `.ant-result-subtitle { color: var(--ant-color-text-secondary); }`）。
- 倒计时秒数数字（403 的 `${seconds} 秒`）加 `.tnum`（在 `forbidden.countdown` 外层 span 或 Result subTitle 容器加 `font-variant-numeric: tabular-nums`），避免每秒跳动时文字左右抖动。
- 结果页主按钮 `type="primary"` 吃 `colorPrimary`，对比度 7.13 / 5.85。403 的 3 秒自动倒计时跳转保留现有业务逻辑不变。

### 4.16 GPU 状态点模式（自绘状态指示）

概览页 GPU 列表项 `.overview-gpu-item` 每行结构为「状态点 `.overview-gpu-dot` + 名称 `.overview-gpu-name` + 右侧驱动版本 `.overview-gpu-driver`」。

- 行容器：背景透明（露出卡片 `colorBgContainer`）或极浅填充，边框 `1px solid var(--ant-color-border-secondary)`，圆角 `8px`，内边距 `12px 16px`，行间间距 `12px`（沿用 `OverviewPage.css` 现状）。
- 状态点 `8×8px` 圆点：颜色严格按 2.6（b）表用 `data-status` 属性选择器设置（正式写入并置 CSS 时统一使用小写 hex）：

  ```css
  .overview-gpu-dot[data-status='online'] {
    background-color: #6ccf8e;
  }
  .overview-gpu-dot[data-status='offline'] {
    background-color: #64748b;
  }
  html[data-color-scheme='light'] .overview-gpu-dot[data-status='online'] {
    background-color: #389e0d;
  }
  ```

  在线为绿、离线为双主题统一 slate 灰 `#64748b`（`#64748b` 对暗卡 `#1d2432` 非文字对比度 3.27:1、对白卡 4.76:1）。**离线色禁止沿用 antd 默认灰 `--ant-color-text-disabled`**（0.25 alpha 在暗卡上只有约 2.02:1，不达 3:1 非文字标准，且缺乏状态辨识度）。
- 名称 `.overview-gpu-name`：`colorText`（卡片上 11.57:1）；右侧驱动版本 `.overview-gpu-driver`：`colorTextSecondary`（7.35:1）+ `.tnum` 对齐版本号数字。

### 4.17 克制动效基线

按 #45 定案的三条规则执行，所有交互反馈遵守以下约束：

1. **时长与曲线走 antd token**：优先使用 `motionDurationFast`（0.1s）、`motionDurationMid`（0.2s）、`motionDurationSlow`（0.3s）。自定义 hover / focus 过渡时长 **≤ 0.2s**，曲线 `ease-out`。
   - **禁止 `transition: all`**：需要过渡时显式列出属性（如 `transition: border-color 0.2s ease-out, color 0.2s ease-out, background-color 0.2s ease-out`）；主要动画优先作用于 `transform` / `opacity`（不引起重排）。
2. **只允许功能性反馈动效**：
   - 允许：登录错误横向抖动 `login-error-shake`（0.4s `ease-in-out`）、Modal / Drawer / Dropdown / Tooltip 的 antd 原生进出场过渡、Menu 选中背景过渡、Segmented 选中块滑动；
   - 禁止：装饰性循环/呼吸发光、卡片 hover 位移（translateY）/ 缩放（scale）/ 发光扩散、壳层渐变流光动画。
3. **减少动态效果无障碍**：`global.css` 现有的 `@media (prefers-reduced-motion: reduce)` 全局规则（将 `animation-duration`、`transition-duration` 压至 `0.01ms !important`）保留为强制验收项，不针对特定动效开后门豁免。

---

## 5. 双主题与签名时刻

### 5.1 双主题切换架构（单源函数 + CSS 变量重写）

- **单源入口**：全站只有 `src/theme/brand.ts` 的 `brandThemeFor(scheme)` 产出 antd `ThemeConfig`。组件不自行判断 `scheme` 去写死颜色分支；需要感知当前明暗的只有：① 根 `ThemeProvider`（把 `scheme` 传给 `brandThemeFor`、写入 `<html>` 的 class / `data-color-scheme` / `style.colorScheme`、持久化 `localStorage`），② `AppShell.tsx`（把 `scheme` 传给 `chromeInkFor` / `chromeMenuTokensFor`）。
- **CSS 变量生效链路**：
  1. `brandThemeFor` 返回 `cssVar: { key: 'modelgo-css-vars' }`；
  2. antd 生成一条形如 `.modelgo-css-vars { --ant-color-primary: ...; ... }` 的样式规则（切换 scheme 时 antd 原地重写这条规则内的变量值，不重建组件样式表、hash 不变）；
  3. `<html class="modelgo-css-vars" data-color-scheme="dark" style="color-scheme: dark">` 命中该规则，因此从 `<html>` 到普通 `<div>` 再到 portal 到 `<body>` 末端的 Modal/Dropdown 全部能读到 `var(--ant-*)`。
- **切主题方式**：只更换根 `ConfigProvider` 的 `theme={brandThemeFor(scheme)}` prop，不使用 `data-theme` 双样式表，不使用自定义 algorithm，不使用两套 token CSS 文件。`cssVar.key` 固定为同一个字符串 `'modelgo-css-vars'`（`key` 在这里的作用就是 CSS 类名与样式块标识，保持固定才能让 `<html>` 静态挂类持续命中）。
- **注意 `.ant-*` 组件根节点自带的 hash/key 类**：antd 组件仍会在各自根节点挂同名类，由于它们本来就是祖先 `html.modelgo-css-vars` 的后代，变量值一致，不会冲突。

### 5.2 标志性视觉时刻：靛蓝 → 青渐变品牌字

这是全站**唯一**允许的装饰性渐变，只出现在两处：
1. 登录页品牌标题 `.login-brand .login-brand-title`（`LoginPage.tsx` 中的 `<Typography.Title level={2}>`）；
2. 壳层 Header 品牌标题 `.shell-header .shell-brand`（`AppShell.tsx` 中的 `<Typography.Title level={4}>`）。

**CSS 规范值（写入 `LoginPage.css` 与 `AppShell.css` 或共享一条规则，用 `<html data-color-scheme>` 区分明暗）**：

```css
html[data-color-scheme='dark'] .login-brand .login-brand-title,
html[data-color-scheme='dark'] .shell-header .shell-brand {
  background-image: linear-gradient(90deg, #8fa8ff 0%, #2dd4bf 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}

html[data-color-scheme='light'] .login-brand .login-brand-title,
html[data-color-scheme='light'] .shell-header .shell-brand {
  background-image: linear-gradient(90deg, #2f54eb 0%, #0e7c86 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}
```

| 检查项 | 暗色 | 亮色 |
|---|---|---|
| 渐变方向与角度 | 水平 `90deg`（左靛蓝右青） | 同左 |
| 左端 / 右端色值 | `#8fa8ff` → `#2dd4bf` | `#2f54eb` → `#0e7c86` |
| 各端点对背景对比度 | 左端对壳底 8.30:1 / 对登录画布 7.65:1；右端对壳底 10.17:1 / 对登录画布 9.37:1 | 左端对白底 5.85:1 / 对亮画布 5.36:1；右端对白底 4.95:1 / 对亮画布 4.53:1（**亮色右端必须用深青 `#0e7c86`，不能沿用暗色亮青 `#2dd4bf`**——亮青在白底仅约 2:1） |
| 视觉禁区 | 不加 `text-shadow` 外发光、不加底色光晕块、不做渐变流动动画；除这两处外，卡片标题/页面标题/按钮文字/背景块/边框一律禁止渐变 | 同左 |

### 5.3 亮色「保持可用」基线验收口径

亮色不与暗色做「对等美术设计」，但必须满足「同一套规则结构 + 同一套对比度底线」：

1. **结构同源**：三级表面映射完整（白壳 `#FFFFFF` → 浅灰内容底 `#F3F5F9` → 白卡 `#FFFFFF`），控件/输入框与卡片靠边框和明度关系可辨；导航选中与暗色同样为靛蓝实心 `#2F54EB` + 白字（不在亮色里改成浅蓝底蓝字，保持跨主题心智一致）。
2. **差异点白名单**（除以下列出的差异外，其余 token 语义和组件规则两主题完全一致）：
   - 壳面、墨色与壳上 menu token 映射（`chromeInkFor` / `chromeMenuTokensFor` 的 light 分支）；
   - 输入框常态底色为 `#FFFFFF`（不在卡片内额外下沉一档）、常态边框 `#D5DCE8`、focus 色深青 `#0B7A72`；
   - 链接色改为靛蓝主色家族（`#2F54EB` / hover `#1D39C4`）而非青色，因为青色亮档在白底上对比度不足；数据图标 chip 用深青 `#0B7A72` 保留动能色存在感；
   - 签名渐变右端用深青 `#0E7C86`、左端用原主色 `#2F54EB`；
   - 在线状态点用深绿 `#389e0d`，离线点用同一 `#64748b`；卡片阴影保持近零/极轻。
3. **亮色验收阈值**：所有正文/标题/按钮/菜单/链接文字对比度实测 **≥ 4.5:1**（第 6.3 节表内给出已测最低值均 ≥4.62 或 ≥5.20）；非文字状态点 **≥ 3:1**（在线点最低 3.46、离线点 4.76）；禁用态/占位符按 WCAG 豁免口径；壳面与卡片视觉关系在真实浏览器截图下清晰可辨、无白底上误用白字/无色块不可见现象。

---

## 6. 验证样本页应用检查清单与验收

### 6.1 五个验证样本页逐页落地检查表

实现完成后，逐页在暗色与亮色下核对以下条目（建议配合 Playwright 截图 + computed style 断言）：

**（1）登录页 `/login`（验证重点：未登录独立页、卡片三级阶梯、签名渐变、表单控件 AA、错误 Alert）**

- 整页背景为 `colorBgLayout`（暗 `#151A23`、亮 `#F3F5F9`），**不是** fallback 亮色或白色（验证 `<html>` 全局 cssVar 类生效）；
- 品牌标题 `.login-brand-title` 为对应主题的渐变字（5.2），tagline `.login-brand-tagline` 颜色为 `colorTextSecondary`（对比度 ≥6.76）；
- 登录卡 `.login-card` 是普通 `<div>`：背景取到 `colorBgContainer`（暗 `#1D2432`、亮 `#FFFFFF`），有 `1px solid colorBorderSecondary` 边框与第 2.7 节轻阴影，圆角 8px；卡内标题 `.login-title` `colorText`；
- 两个输入框：暗色内嵌底 `#151A23`、常态边框 ≥3:1（`rgba(148,163,184,0.66)`）、focus 青色边框 `#2DD4BF`；未聚焦的第二个密码框与聚焦框视觉可区分；
- 主提交按钮 `.login-card button[type="primary"]`：填充 `#2b4acb`（暗）/`#2f54eb`（亮），hover 填充 `#3D5AF1` / `#3B5BDB`（白字 hover 也 ≥5.34）；
- 输入错误账号密码触发 401 后：出现 `Alert`（`type="error"`）背景/边框/图标为状态色，message 文字为 `colorText`（≥12:1），表单错误文字（若有 field error）为 `#ff7a8a`（暗）/`#cf1322`（亮）；抖动动画受 `prefers-reduced-motion` 抑制。

**（2）概览页 `/`（验证重点：壳层分隔、Menu 选中主色、卡片零阴影、统计数字 `.tnum`、状态点、Segmented、Dropdown、空态）**

- Sider 与 Header 同为壳面一级底色（暗 `#0D1117`、亮 `#FFFFFF`），内容区为 `colorBgLayout`（`#151A23` / `#F3F5F9`）；Header 底边和 Sider 右边为 **1px 通长** `colorBorderSecondary` 发线，菜单下方没有半截断线（`ul.ant-menu-inline` 的 `border-inline-end` 已移除）；
- 选中菜单「控制台」：底色为主色（暗 `#2b4acb` / 亮 `#2F54EB`）、文字纯白（对比度 ≥5.85），无左侧青色竖条；普通项「修改密码」hover 底色与文字符合 3.2（b）表且文字 ≥4.5；
- `.shell-brand` 为渐变字，`.shell-avatar` 为靛蓝雾底浅字（暗）/ 浅靛蓝底靛蓝字（亮）；Header 中/EN `Segmented` 表现符合 4.6；
- 用户菜单 Dropdown 点击展开：浮层底色 `colorBgElevated`、有边框发线与暗色深阴影，item 文字 `colorText`；点退出登录弹出确认 Modal：容器底色 `#252E40`（暗）、标题与正文 `colorText`、遮罩 0.45 黑；
- 有数据与空态（无数据）两种情形都检查：三张卡片均为白/深卡色 + 1px 发线 + `box-shadow: none`；卡片标题前 icon chip 为青色 chip（2.4.2）；统计小格底色取到 `--ant-color-fill-quaternary`，大数字带 `tabular-nums` 且颜色 `colorText`；
- 状态点：在线点 `#6ccf8e`（暗）/`#389e0d`（亮）、离线点 `#64748b`（双主题）——**离线点不呈粉红/红色**；空态标题 `colorText`、描述 `colorTextSecondary`（非 0.45 tertiary）；页面副标题 `.overview-header-subtitle` 为 `colorTextSecondary`；
- 快捷入口：可用按钮「修改密码」常态边框为 0.66 alpha 可见边框、hover 文字与边框 `#85A5FF`（暗）/`#2F54EB`（亮）；禁用按钮「即将上线」文字为禁用色（豁免），右侧默认 Tag 文字清晰（对比度 ≥10）；

**（3）修改密码（双入口：`/change-password` 独立页 + 壳层触发的 `ChangePasswordModal`）**

- `/change-password` 独立页背景 `var(--ant-color-bg-layout)`（现有 `.change-password-page` CSS 在全局变量挂载后即自动生效），内部卡片白/深卡色与三级明度一致；
- 三个密码框 `Input.Password`：内嵌底色、focus 青色边框与 hover 边框符合 4.8；眼睛切换图标 hover 可读；浏览器密码管理器与粘贴不被阻止；
- 密码策略列表 `PasswordPolicyList` 文字色为 `colorTextSecondary`（≥6.76）；
- 服务端字段错误（当前密码错误落第一个字段、新密码策略不符落第二个字段）的 `.ant-form-item-explain-error` 文字色为 `#ff7a8a` / `#cf1322`（≥5.57）；429 限流时上方 `Alert` 显示倒计时秒数且数字带 `.tnum`，提交按钮冷却期间禁用、倒计时结束恢复可用；成功 `Alert type="success"` 底色 `#162312` / 文字 `colorText`；
- Modal 版本（`footer={null}`）：容器底色 `colorBgElevated`，底部按钮右对齐（`Flex gap="small"`），取消 default / 提交 primary 配色同 4.1；打开动画完成后焦点进入当前密码输入框，提交中不可误关。

**（4）403 页 `/403`**

- 页面背景为 `colorBgLayout`（无白底透出）；Result 的标题 `colorText`、副标题（含倒计时文案）为 `colorTextSecondary`（若 antd Result subtitle 默认落 tertiary 必须按 4.15 覆盖）；倒计时数字无跳动抖动（`.tnum`）；
- 「返回首页」主按钮为 `colorPrimary` 填充白字，3 秒自动跳转与点击跳转行为不变。

**（5）404 页（任意未知路由 `*`）**

- 页面背景与卡片外表面一致使用 `colorBgLayout`；Result `title` / `subTitle` 墨色符合 4.15（文字对比度 ≥4.5）；「返回」主按钮 `colorPrimary` 填充白字，点击回 `/` 行为不变。

### 6.2 未来新增组件的三条准入底线（留给后续页面立项）

后续引入本规范未列明的组件（Table、Select、Tabs、Pagination 等）时，单独立规则前至少必须先满足以下三条底线：

1. **表面与墨色变量全局可达**：必须消费在 `<html>` 上可见的 `--ant-*` CSS 变量或 `theme` token 值，**禁止**依赖仅在 antd 组件根节点类上才有的局部变量却不做全局挂载，更禁止在普通 `div` 上写不带兜底的 `var(--ant-*)` 或亮色硬编码 hex 背景；
2. **文字与边界对比度底线**：正文与副标题墨色不得低于 `colorTextSecondary`（文字对比度 **≥4.5:1**），交互控件常态边界和选中态图形达到非文字 **≥3:1**（装饰性分隔线除外）；若使用 antd 派生的默认 hover/error/link 颜色，必须先实测该状态下的文字对比度再决定是否写覆盖；
3. **数值与动效底线**：数值列、指标值、时间戳、时长、ID 统一加 `tabular-nums`（`.tnum`），数字格式化走 `Intl.NumberFormat`；动效遵守 4.17 节（时长走 motion token、无 `transition: all`、无装饰循环光效、受 `prefers-reduced-motion` 约束）。

### 6.3 WCAG AA 实测核验总表与工程验收方式

**（a）胜出方案 A 在原型 + 规范修正 token 下的核验汇总**

| 检查项 | 暗色实测/计算对比度 | 亮色实测/计算对比度 | AA 门槛 | 结论 |
|---|---|---|---|---|
| 页面标题 / 卡片标题 / 正文 | 11.57 – 12.79 | 15.38 – 16.56 | 4.5 | 通过 |
| 副标题 / 次要说明（`colorTextSecondary`） | 7.35 – 7.93 | 6.76 – 6.98 | 4.5 | 通过 |
| 登录品牌 tagline | 7.93 | 6.76 | 4.5 | 通过 |
| 实心主按钮文字（常态 / hover / active） | 7.13 / 5.34 / 9.21（`#3D5AF1` 为 map 覆盖） | 5.85 / 5.67 / 8.63（`#3B5BDB` 为 map 覆盖） | 4.5 | 通过（覆盖后） |
| 默认按钮文字（常态 / hover / active） | 11.57 / 6.53 / 9.11（后三项为组件覆盖） | 16.56 / 5.85 / 8.63（组件覆盖） | 4.5 | 通过（覆盖后） |
| 导航菜单选中 / 普通项 | 7.13（统一主色 `#2b4acb`；原型写 `#2F54EB` 时为 5.85）/ 7.75 | 5.85 / 5.57 | 4.5 | 通过 |
| 链接文字（常态 / hover / active，对卡片） | 5.33 / 8.35 / 10.51 | 5.85 / 8.63 / 8.63（`colorLinkHover` 覆盖后） | 4.5 | 通过（覆盖后） |
| 输入框文字 / 常态边框 / focus 边框 | 12.79 / 3.70 / 9.37 | 16.56 / 1.38（亮色可用基线，边框文字独立清晰）/ 5.20 | 文字 4.5；边框暗色 3.0 | 暗色全过；亮色属可用基线 |
| 表单错误提示文字（修正色 `#FF7A8A` / `#CF1322`） | 6.22（对卡片）/ 6.80（对错误底） | 5.57 | 4.5 | 通过（修正后） |
| 必填星号（装饰性提示） | 3.67 | 3.27 | 非文字 3.0 | 通过 |
| Alert message 文字（在 error 状态底上） | 12.49 | 15.36 | 4.5 | 通过 |
| Alert 状态图标 | error 图标 4.01 | error 图标 2.99（亮基线，图标旁有文字承载语义） | 3.0 | 暗色通过；亮色记录为基线表现 |
| 数据图标 chip 图标 | 6.73 | 4.62 | 3.0 | 通过 |
| 状态点（在线 / 离线）对卡片底 | 8.11 / 3.27 | 3.46 / 4.76 | 3.0 | 通过 |
| Segmented 未选中 / 选中文字 | 7.93 / 10.26 | 6.76 / 16.56 | 4.5 | 通过 |
| Tag 文字（默认 Tag 底上） | 10.42 | >15 | 4.5 | 通过 |
| Dropdown 菜单项常态 / hover | >10 / 8.20 | >16 / >14 | 4.5 | 通过 |
| Modal 标题与正文 | 10.26 | 16.56 | 4.5 | 通过 |
| 签名渐变字最差一端 | 7.65 | 4.53 | 4.5 | 通过 |
| 禁用文字 / 空态占位短横 `—` | 2.02（`colorTextDisabled`）/ 2.24 | 1.83 – 2.4 | WCAG 非活跃豁免 | 豁免（仅限禁用与占位 `—`） |

**（b）实现验收的自动化与人工核验手段**

1. **浏览器 computed style 抽查**：用 Playwright 启动生产构建（参照仓库 `e2e/fixtures.ts` 的 `page.route` 网络层 mock 认证方式，不需要真实后端；概览有数据态可在原型验证方式基础上注入演示数据，或直接验证空态）。逐页断言 `document.documentElement.classList.contains('modelgo-css-vars')` 为真、`<html>` computed `--ant-color-bg-container` 在暗色下等于 `#1D2432`，且普通 `.login-card` computed 背景为 `rgb(29, 36, 50)`（不再退回 `rgb(255,255,255)`）。
2. **既有 E2E 与单测兼容注意**：antd 组件根节点仍会保留 cssVar 类（只是 `<html>` 也加了同名类），因此 `e2e/smoke.spec.ts` 中读取组件根节点 CSS 变量或 computed 颜色的断言仍然成立；但原 smoke 测试若断言亮色默认主题或固定 `--ant-color-bg-container: #141414` / `#ffffff` 之类的具体值，需按新暗色默认（`#1D2432`）与 `brandThemeFor('light')`（`#FFFFFF`）同步更新断言目标。实现 PR 应运行 console 的 `typecheck`、`test`、`lint` 与既有 E2E。
3. **伪状态抽检**：用 Playwright 对默认按钮、输入框、链接分别执行 `hover()` / `focus()` 后读取 computed `color` 与 `border-color`，确认没有因为后续样式表顺序覆盖掉 `components` token 修正而回落到 antd 默认低对比色（本规范给出的 `components.Button` 四键与 `components.Input` 键已按 antd 组件 token 机制生效，但若有人在 `.overview-shortcut` 等并置 CSS 中手写了 `:hover { color: ... }` 需同步清理）。
4. **视觉评审对照**：实现 PR 附暗色与亮色的 5 页 Playwright 截图（含登录错误 Alert 态与概览有数据/空态），对照本规范 5.2 签名时刻禁区和第 6.1 节检查表逐项走查（可对照 Vercel Web Interface Guidelines 的 focus-visible、表单 label/autocomplete、reduced-motion、`tabular-nums`、`color-scheme` 条款）。
