# web/ — Console 前端

pnpm workspace。唯一的可部署前端是 [`apps/console`](apps/console/)（React 18 + antd 5 + Vite）。

## 常用命令

一律从 `web/` 目录执行，filter 名**只有一种写法**：`@model-go/console`（`pnpm --filter @model-go/console lint|test|build`）。不要写 `--filter console`。

```bash
pnpm install --frozen-lockfile   # 安装
pnpm --filter @model-go/console dev        # 开发（5173，/api 代理到 127.0.0.1:8080）
pnpm --filter @model-go/console lint       # eslint + stylelint（CSS）
pnpm --filter @model-go/console knip       # 未使用导出/依赖检查
pnpm --filter @model-go/console test       # vitest 单测
pnpm --filter @model-go/console build      # tsc --noEmit && vite build
```

## 布局速查（apps/console/）

| 位置 | 内容 |
|---|---|
| `src/theme/` | 主题单源：`brand.ts`（`brandThemeFor(scheme)`，规范 §2.8 蓝本）、`ColorSchemeProvider.tsx`、`contrast.ts`（WCAG 纯函数，测试/E2E 共用） |
| `src/shell/` | 壳层：`AppShell`、`chromeTokens.ts`（`chromeInkFor/VarsFor/MenuTokensFor(scheme)`）、`UserMenu` |
| `src/features/overview/` | 概览：`api.ts`（`fetchOverviewSnapshot` 暂返回 null，类型即 API 契约）、`statusDotColors.ts`（状态点色值单源） |
| `src/features/auth/` | 改密弹窗、密码策略 |
| `src/pages/` | 登录 / 改密 / 403 / 404 / 壳容器页 |
| `e2e/` | Playwright；**认证 stub 与共享 helper 全部在 `e2e/fixtures.ts`**（`mockAuthApi`/`signedInMe`/`useScheme`/`schemeSurfaceColor`）——新 spec 一律从这里取，不要复制定义 |
| `docs/specs/console-visual-design.md`（仓库根） | 视觉数值唯一权威；改样式前先读对应章节 |

## 约定

- 测试与组件同目录同名的 `.test.tsx`；CSS 与页面同目录同名 `.css`（并置样式）。
- localStorage 键：`modelgo-color-scheme`（主题）、`model-go-console-locale`（语言）；常量从 `src/theme/colorScheme.ts` / `src/i18n/constants.ts` 导入，不要写字符串字面量。
- 生产代码禁止引用 `src/prototype/` 或任何 `prototype/*` 分支资产。

## CI 门

`.github/workflows/ci.yml` frontend job：lint（eslint+stylelint）→ knip → test → build。`console-e2e.yml`：全量 Playwright + Lighthouse（`/login` performance ≥0.9 是唯一 error 级门）。E2E 本机跑前若缺浏览器：`pnpm --filter @model-go/console exec playwright install chromium`。
