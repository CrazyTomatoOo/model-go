# 调研：antd 5 双主题落地机制（darkAlgorithm + cssVar + token 覆盖）

> Wayfinder 调研票 issue #43。产出 token → antd 映射方案，供原型票直接施工。
> 版本基线：antd 5.29.3 / @ant-design/cssinjs 1.24.0（web/pnpm-lock.yaml 钉死，package.json 声明 `^5.21.0`）、vite 7、react 18.3.1。
> 源码事实均在本仓库 `web/node_modules` 实际安装版本上验证。

## 结论速览

1. **双主题 = 共享 `brandSeeds` + 按 scheme 换 `algorithm`**：`theme.darkAlgorithm` 只换派生函数，seed 不动（#26 已定、brand.ts 注释已预留）。暗色下 `#2F54EB` 主色会被 darkAlgorithm 重新生成暗色 10 级色阶，无需手工调。
2. **切换方式选 ConfigProvider 换 `theme` prop，不选 `data-theme`**：cssVar 模式下组件样式的 hash 固定，切换只重写一段 CSS 变量块，零重序列化；antd 5 没有 data-theme 双样式表机制。
3. **覆盖优先级**（源码验证）：seed 定制 → 算法派生 map → alias 派生 → `token` 里的 map/alias 键在最终阶段重新应用（赢过算法输出）→ `components.<Comp>` 组件 token 最后并入。暗色微调优先走 seed（`colorBgBase`/`colorTextBase`）或 `components`，不需要自定义算法。
4. **壳层保持混合归属**：表面色继续吃 antd 主题（`var(--ant-color-primary)` 已随主题走），墨色保持独立 token 层 `chromeInk`（antd 没有 on-primary 五级墨色概念）。暗色旗舰下壳层维持靛蓝，CSS 零改动。
5. **字体**：`@fontsource-variable/inter` 自托管（Vite 自动指纹化）；中文栈声明进 `fontFamily` seed；`tabular-nums` antd 5 不代管，需自建工具类。

---

## 1. `theme.darkAlgorithm` 机制与覆盖优先级

### 1.1 管道（antd@5.29.3 源码逐段验证）

ConfigProvider 的 `theme` prop 经 `memoTheme` 归一化后进入 `useCacheToken`：

```
defaultSeedToken ← themeConfig.token（Object.assign 合并，seed 层覆盖）
  → theme.getDerivativeToken(mergedToken)     # 算法链按序 reduce
  → formatToken（alias 派生）
  → overrideTokens 重新应用（用户 token 里的非 seed 键 + components）
```

关键源码：

- `antd/es/config-provider/index.js`（memoTheme）：`mergedToken = {...defaultSeedToken, ...token}`；`override: { override: mergedToken, ...parsedComponents }`。
- `@ant-design/cssinjs/es/hooks/useCacheToken.js`：`mergedToken = Object.assign({}, ...tokens)` 先行，`compute()` 后跑算法。
- `antd/es/theme/useToken.js`（getComputedToken）：`derivativeToken = theme.getDerivativeToken(originToken)`，随后并入 `override` 与 `components`。
- `antd/es/theme/util/alias.js`（formatToken）：`overrideTokens` 删除 seed 键后，**最后** `Object.assign(aliasToken, overrideTokens)`。

### 1.2 优先级表（原型施工直接可用）

| 层 | 写法 | 生效时机 | 优先级 |
|---|---|---|---|
| Seed 定制 | `token: { colorPrimary, borderRadius, ... }` | 算法**之前**并入，驱动全部派生 | 被算法输出覆盖（同名派生键），但作为输入生效 |
| 算法 | `algorithm: theme.darkAlgorithm`（或数组/自定义函数） | seed 之后 | 产出全部 map token |
| Map/Alias 覆盖 | `token: { colorBgContainer: ... }` 等非 seed 键 | 经 `override.override` 在 alias 派生**之后**重新应用 | 赢过算法输出 |
| 组件 token | `components: { Menu: { ... } }` | 最后并入组件命名空间 | 最高（组件级）；`algorithm: true`（≥5.8.0）可让组件 token 从全局算法重新派生 |

来源：上述源码 + 官方文档 API 表（algorithm / token / components / cssVar）与「component tokens support the `algorithm` property in version >= 5.8.0」（https://ant.design/docs/react/customize-theme/ ）。

注意：`token` 里放 map 键**能**生效，靠的是 ConfigProvider 把 `mergedToken` 塞进 `override.override`、formatToken 删掉 seed 键后在最终阶段重新铺开（`antd/es/theme/util/alias.js:19-26,174`）。这是 5.29.3 的实测行为，不是文档承诺的显式契约——跨版本升级时值得用一条单测守住。

### 1.3 darkAlgorithm 具体做了什么

`antd/es/theme/themes/dark/index.js` + `dark/colors.js`：

- 对 `defaultPresetColors` 每个色板用 `generate(color, { theme: 'dark' })` 重算 10 级色阶（品牌色 `#2F54EB` 会自动得到暗色适配色阶，**不需要手工调主色**）。
- 中性色板：`colorBgBase` 缺省 `#000`、`colorTextBase` 缺省 `#fff`；派生 `colorBgContainer = lighten(bgBase, 8)`（即 `#141414`）、`colorBgElevated = 12`、`colorBgLayout = 0`（纯黑）、`colorBgSpotlight = 26`；文字透明度 0.85/0.65/0.45/0.25；填充 0.18/0.12/0.08/0.04；边框 26/19。
- 特例覆盖：`colorPrimaryBg = colorPrimaryBorder`、`colorPrimaryBgHover = colorPrimaryBorderHover`（antd#30524）。

推论：暗色下若觉得纯黑 layout 太硬，**seed 层**给 `token.colorBgBase = '#0f1115'`（或类似）即可让整套中性色板联动偏移，这是成本最低的暗色调校点；`colorTextBase` 同理。

## 2. `cssVar: true` 与亮暗切换：ConfigProvider vs data-theme

### 2.1 cssVar 模式的行为（源码验证）

- `cssVar` 配置项 `@since 5.12.0`，类型 `boolean | { prefix?: string; key?: string }`，prefix 缺省 `ant`（生成 `--ant-*`）。来源：antd RFC #54324 引用的类型注释（https://github.com/ant-design/ant-design/discussions/54324 ）+ `@ant-design/cssinjs/es/util/css-variables.js`（token2CSSVar）。
- 开启后 `transformToken` 把每个 token 值替换为 `var(--ant-x)` 引用，另生成一段变量声明样式表注入。因为组件样式里的值全部变成 var 引用，**tokenKey/hash 与具体色值脱钩而固定**；切换主题只重写那段 CSS 变量块，组件样式不重序列化。官方博客原文结论一致：「the hash calculation for theme isolation becomes fixed… switching themes only requires replacing the corresponding CSS variables」（https://ant.design/docs/blog/css-var-plan/ ，中文版 /docs/blog/css-var-plan-cn/）。
- 变量块**不是挂在 `:root`**，而是一个按 themeKey 命名的包装类（`serializeCSSVar` 产出 `.{key}{…}`）。本仓库 e2e 已实测记录：「antd 5.29 scopes cssVar tokens under a themed wrapper class rather than :root」（`web/apps/console/e2e/smoke.spec.ts:11-13`）。brand.ts 注释里「`--ant-*` on :root」的说法过时，施工时顺手修正。

### 2.2 切换方式决策：ConfigProvider 换 theme prop

官方立场：「In v5, dynamically switching themes is very simple for users」——直接改 ConfigProvider 的 `theme` prop（https://ant.design/docs/react/customize-theme/ ）。`cssVar.key` 的用途是**多主题并存**（多个 ConfigProvider 各挂一份变量），不是切换。

`data-theme` 属性方案（两份变量块 + 属性选择器）属于 antd 4 时代的玩法；在 5 的 cssVar 模式下要手工接管 antd 注入的变量块，等于和框架抢同一段样式表，没有收益。**决策：ConfigProvider 换 `theme` prop。**

切换代价（cssVar 双开时）：React 重渲染一次 + 重写一段变量块；组件 CSS-in-JS 零重算（hash 不变）。scheme 状态建议：`useSyncExternalStore` 订阅 `matchMedia('(prefers-color-scheme: dark)')` + localStorage 手动覆盖（AppShell 已有同款 matchMedia hook 模式可复用，`src/shell/AppShell.tsx:29-36`）。

### 2.3 `color-scheme` 同步

`global.css:4-9` 已按 B6 预声明 `:root { color-scheme: light dark }`（让 UA 自选）。暗色上线后应改由激活 scheme 驱动（`document.documentElement.style.colorScheme = scheme`），否则系统亮色 + 手动暗色时原生控件/滚动条仍是亮色。

## 3. 现有单源架构的双主题扩展

现状（均已读源码确认）：

- `src/theme/brand.ts`：`brandSeeds`（#2F54EB / borderRadius 6 / fontSize 14 / sizeUnit 4 / sizeStep 4）+ `brandTheme = { cssVar: true, token: brandSeeds }`；注释明确预留「dark swaps the algorithm, never the seeds (#26)」。
- `src/App.tsx:24`：全应用唯一主题入口 `<ConfigProvider theme={brandTheme}>`（LocaleProvider 只叠 locale，不碰 theme）。
- 并置 CSS 消费 `--ant-*` 的面：`OverviewPage.css`（约 28 处：color/font-size/background/border-radius/border）、`LoginPage.css`（含 `var(--ant-box-shadow, …)`）、`ChangePasswordPage.css`、`global.css`（`--ant-color-bg-layout`、`--ant-font-family`）、`AppShell.css`（`--ant-color-primary`、`--ant-border-radius`）。全部带 fallback 值，cssVar 关闭时也不炸。

扩展方案（brand.ts 改为按 scheme 出参，其他文件零改动）：

```ts
import { theme, type ThemeConfig } from 'antd';

export const brandSeeds = { /* 不动，#28 决策 */ } as const;

export type ColorScheme = 'light' | 'dark';

export const brandThemeFor = (scheme: ColorScheme): ThemeConfig => ({
  cssVar: true,                       // 双开，hash 固定（#26）
  algorithm: scheme === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
  token: { ...brandSeeds },           // seed 永远共享
});
```

App.tsx 持 scheme state，`theme={brandThemeFor(scheme)}`。

**为什么不破坏 `--ant-*` 消费**：并置 CSS 读的是 `var(--ant-color-bg-layout)` 等变量**引用**，cssVar 模式下变量名集合与 scheme 无关（同一 token 表、同一 prefix），切换只改变量值。fallback 值（如 `#f5f5f5`）只在变量缺失时生效，行为不变。E2E 断言方式（从已 themed 组件读 computed 变量）天然兼容双主题，加一条暗色断言即可。

暗色专属微调的三条合规路径（按成本排序）：

1. seed 层：`token.colorBgBase` / `colorTextBase`（联动整套中性板，见 1.3）。
2. map/alias 层：`token` 里放非 seed 键（最终阶段重应用，见 1.2；建议只放确有必要项并加注释）。
3. 组件层：`components.<Comp>`（如暗色下 Menu/Table 的个别键）。

不要写自定义 algorithm 包 darkAlgorithm——除非以上三层都够不着，那是把派生逻辑的维护成本揽到自己身上。

## 4. 壳层（Sider/Header/Drawer）暗色归属

现状：壳层是**品牌面上的深色区**（indigo 底 + 白墨），与「暗色主题」无关；`chromeTokens.ts` 注释已自认是暗色交接点（「When T7 ships the real dark mode, these constants … are its handoff point」）。

决策：**混合归属，维持现状**。

- **表面色吃 antd 主题**：`AppShell.css` 的壳层背景是 `var(--ant-color-primary)`，双主题下主色不变（seed 共享），壳层在两套主题下都是靛蓝——品牌旗舰感成立，且 Content 区背景 `var(--ant-color-bg-layout)` 会自动变暗，对比关系由算法保证。
- **墨色保持独立 token 层**：antd token 体系没有 on-primary 五级墨色（base/dim/hover/active/hairline）概念，最近的 `colorTextLightSolid` 只有一档纯白。`--shell-ink-*` 继续由 `chromeInk`/`chromeInkVars` 单源供给，`AppShell.css` 只消费变量。若未来暗色旗舰要把壳层改成中性深面，只需把 `chromeInk` 改成按 scheme 取值（values 换，结构与 CSS 选择器不动）。
- **Menu 组件 token 归属不变**：嵌套 ConfigProvider + `chromeMenuTokens`（透明底 + 墨色）在暗色下依然正确——它覆盖的是「品牌面上的菜单」，与全局明暗无关。React context 穿透 portal，Drawer 的 Menu 同样吃到。
- Drawer portal 到 body 后的 `--ant-*` 消费（`AppShell.css` 的 `.shell-drawer` 背景）今天已工作（变量挂在 themed 包装类上，是 body 的祖先），双主题切换只改变量值，不受影响。

## 5. 字体落地

### 5.1 Inter 自托管（Vite）

用 fontsource 变量字重包：

```bash
pnpm add @fontsource-variable/inter   # web/apps/console
```

```ts
// src/main.tsx 顶部
import '@fontsource-variable/inter';        // 全字重轴；可再按需 import wght-italic 等
```

机制：包的 CSS 里 `url()` 引用 woff2，Vite 把字体识别为静态资源并指纹化输出（>4KB 不内联，`assetsInlineLimit` 默认 4096），构建产物自带长缓存友好的 hash 文件名，无需手工拷 `public/`（public 文件不指纹化，应避免）。来源：https://fontsource.org/docs/getting-started/vite 、https://vite.dev/guide/assets 。

### 5.2 中文系统栈声明

antd 缺省 `fontFamily` seed（`antd/es/theme/themes/seed.js:30-32`）是 `-apple-system, …, 'Noto Sans', sans-serif` + emoji 字体，**没有显式中文字体族**，靠系统兜底。Inter 入栈后显式声明中文栈，避免中文落到不可控字体：

```ts
fontFamily: `'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
  'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC',
  sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji'`,
```

放进 `brandSeeds`（seed 键，双主题共享）。中文不下发 webfont（CJK 子集也数百 KB 起），系统栈是唯一务实选择。`global.css` 的 body 已消费 `var(--ant-font-family, …)`，自动跟随。

### 5.3 tabular-nums 作用面

antd 5 **不代管**：`resetComponent` 里 `font-variant` / `font-feature-settings` 两行是注释掉的（`antd/es/style/index.js:15,18`，v4 的 `@font-variant-base: tabular-nums` 遗产）。需要自建：

```css
/* global.css */
.tnum { font-variant-numeric: tabular-nums; }
```

作用面（按需点射，不全局开）：总览页指标卡/统计数字（`OverviewPage.css`）、倒计时（`useCountdown.ts` 消费处）、表格数值列、Badge 计数。Inter 带 `tnum` 特性。全局开会破坏正文的比例数字排版，故工具类而非 body 级。

## 6. 原型施工清单

1. `src/theme/brand.ts`：导出 `brandThemeFor(scheme)`（算法按 scheme 切换，seed 共享，cssVar 双开）；修正「`--ant-*` on :root」注释为 themed 包装类。
2. `src/App.tsx`：scheme state（matchMedia + localStorage 覆盖），`theme={brandThemeFor(scheme)}`；同步 `documentElement.style.colorScheme`。
3. `src/styles/global.css`：`color-scheme: light dark` 静态声明随 #2 移交 JS 驱动；加 `.tnum` 工具类。
4. 壳层：零改动（验证暗色下 `var(--ant-color-primary)` 壳层 + 墨色可读性即可）。
5. 字体：`@fontsource-variable/inter` + `fontFamily` seed 更新。
6. E2E：`smoke.spec.ts` 加暗色断言（从 themed 组件读 `--ant-color-bg-container`，期望 `#141414`；`--ant-color-text` 期望 `rgba(255, 255, 255, 0.85)`，与 1.3 源码一致）。
7. 暗色调校（可选）：`token.colorBgBase` 微调，禁止手写暗色 map 表。

## 出处汇总

- antd 官方文档 · Customize Theme（算法/token/components/cssVar API、组件级 algorithm ≥5.8.0、动态切换推荐）：https://ant.design/docs/react/customize-theme/
- antd 官方博客 · When Ant Design meets CSS Variables（cssVar 固定 hash、切换只换变量）：https://ant.design/docs/blog/css-var-plan/
- antd RFC · Disable Runtime Style Generation in V6（cssVar 类型与 `@since 5.12.0`）：https://github.com/ant-design/ant-design/discussions/54324
- antd 5.x Changelog：https://5x.ant.design/changelog/
- 本仓库 node_modules 实测源码（antd@5.29.3）：`es/theme/useToken.js`（getComputedToken）、`es/config-provider/index.js`（memoTheme）、`es/theme/themes/dark/index.js` + `dark/colors.js`、`es/theme/util/alias.js`、`es/theme/themes/seed.js`、`es/style/index.js`；@ant-design/cssinjs@1.24.0：`es/hooks/useCacheToken.js`、`es/util/css-variables.js`
- fontsource · Vite guide：https://fontsource.org/docs/getting-started/vite ；@fontsource-variable/inter：https://fontsource.org/fonts/inter-variable
- Vite · Static Asset Handling：https://vite.dev/guide/assets
- 仓库 issues：#26（版本钉死 + seed 够用 + cssVar 双开 + 暗色预留共享 brandSeeds 换 darkAlgorithm）、#28（colorPrimary #2F54EB 决策）
- 仓库代码：`web/apps/console/src/theme/brand.ts`、`src/shell/chromeTokens.ts`、`src/shell/AppShell.tsx`、`src/shell/AppShell.css`、`src/styles/global.css`、`src/App.tsx`、`e2e/smoke.spec.ts`
