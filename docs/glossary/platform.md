# Platform

跨切面平台术语：集群注册、配额、租户，以及 Console（平台唯一的操作端 Web UI）的视觉体系语言。

## Console 视觉体系

**Console（控制台）**:
平台唯一的操作端 Web UI，承载概览、集群管理、训练与推理等工作入口。
_Avoid_: 后台、管理界面、admin panel

**旗舰暗色主题 (flagship dark theme)**:
Console 的主视觉主题，设计以它为旗舰；亮色主题保持可用基线而非对等设计。
_Avoid_: 暗黑模式、深色模式（作为开关功能的表述）

**动能色 (energy accent)**:
与靛蓝主色并置的青色第二点缀色，专用于数据、状态与关键强调；主色负责品牌与主操作，动能色负责「活」的信息。
_Avoid_: 辅助色、secondary color

**明度阶梯 (luminance tiers)**:
壳层 / 内容区 / 卡片三级背景以明度递进分隔的手段，是区域分隔的主要语言。
_Avoid_: 阴影分层、描边分隔

**标志性视觉时刻 (signature moment)**:
全站唯一允许的一处渐变/光效，位于登录页与壳层品牌区；工作区不使用装饰性特效。
_Avoid_: 特效、装饰动画

**设计规范 (design spec)**:
`docs/specs/` 下可交接给实现的 UI 视觉设计规范文档，覆盖 token 体系与组件规则。
_Avoid_: 设计稿、mockup
