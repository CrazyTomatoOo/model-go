# CODING_STANDARDS.md

评审阶段读本文件（实现阶段不加载）。机械可检的规则已由工具把关（eslint / stylelint / knip / tsc / CI，见 `web/README.md` 的 CI 门一节），这里只放**工具替代不了的真判断项**。按 retro 惯例逐条给出依据；发现新 judgement call 时增补，机械违规一律落检查器、不写进这里。

## 1. 注释与代码必须一致（comment-code coherence）

**规则**：注释声明的行为（时机、机制、归属）必须与相邻代码的实际行为一致；写注释时验证，改代码时同步改注释。 reviewer 评审 diff 时对每条"行为声明型"注释（描述何时执行、谁负责、为什么能成立）核对相邻实现。

**为什么是判断项**：`#52` 评审中 `ColorSchemeProvider` 的注释写 "useLayoutEffect timing" 而代码是 `useEffect`——post-paint 时序差异直接造成暗色首帧闪白，且两轴评审独立命中同一处才被确认。任何 linter 都无法比对注释语义与实现语义，这是纯人工核对。

**反例**（真实案例）：注释 "Sync before paint (useLayoutEffect timing)…"，实现 `useEffect(() => …)`。首帧挂载前 class 未落 `<html>`，普通 div 面 fallback 闪亮。

**判断要点**：只盯声明**行为/时序/责任方**的注释；纯"这是什么"的描述型注释不必逐字对齐实现细节。

## 2. 术语遵循 glossary（reviewer 核对项）

用户可见文案、注释、测试描述遵循 `docs/glossary/` 对应语境的词表（含 Avoid 项，如「旗舰暗色主题」而非"暗黑模式/深色模式"）。术语是语义级判断，无检查器；spec 评审轴已实际抓过此类风险（本轮为通过项，列为常规核对而非新增）。
