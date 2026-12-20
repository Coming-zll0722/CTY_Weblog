# 设计依据与适用边界

核对日期 2026-12-13。这里记录决策理由，供更新和争议复核。Apple 原生平台指导提供设计思路；Web 上可测试的要求依据 W3C；本项目的像素、断点与动作时长是本地选择。社区文章可供比较，不能覆盖用户需求或项目约束。

## Apple 一手资料

| 来源与核对重点 | 适用于从头越的决定 | 不直接迁移的部分 |
| --- | --- | --- |
| HIG [Typography](https://developer.apple.com/design/human-interface-guidelines/typography) 与 [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) | 用少量字族、字重和位置建立层次。长标题、旋转和窗口变化时保留任务顺序 | 各原生平台字体和尺寸分级不同，17pt 不换算为本站统一字号。以浏览器缩放和中文实排为准 |
| HIG [Color](https://developer.apple.com/design/human-interface-guidelines/color) 与 [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) | 按角色配对前景和背景，分别量浅色、深色、选中和高亮，避免靠色相区分状态 | 原生动态颜色与系统符号没有自动替网页处理对比度。手工核对 CSS 变量和图片 |
| HIG [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) 与 [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) | 导航和内容分层。动效只辅助识别空间关系与状态；始终保留静态线索 | 毛玻璃不承担内容分组或对比保证。无需给每个交互加弹簧 |
| WWDC26 [Principles of great design](https://developer.apple.com/videos/play/wwdc2026/250/) | 用顺序、距离和对比说明重点。管理端对高代价操作说明后果；一般浏览避免重复确认 | 简约不等于把常用操作藏到菜单。窄屏不能省掉退出入口 |
| WWDC25 [Design foundations from idea to interface](https://developer.apple.com/videos/play/wwdc2025/359/) | 从读者目标和内容结构开始，再用标题、留白和图形引导视线。比较两版时一次改变一个主要变量 | 不用统一大标题掩盖主题不清。首页与工作台的密度可以不同 |
| WWDC25 [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) | 上层导航随底下内容滚动仍须可辨，避免透明层互叠。实色导航是稳定基线 | 系统级折射与动态光照不能由单个 CSS 滤镜等价实现 |
| WWDC18 [Designing Fluid Interfaces](https://developer.apple.com/videos/play/wwdc2018/803/) | 输入随时可打断和改向。用“打开设置、立即关闭、再打开”验证最终状态和焦点 | 原生多任务手势的速度曲线不能直接移植到博客；保留原生滚动 |

## 开源实现与社区规则

同名仓库独立维护。以下标注实际核对的文件与取舍，规则经过本项目重新表述，未引入第三方插件、字体、脚本或 CSS。

| 样本 | 借鉴 | 取舍 |
| --- | --- | --- |
| [chaos-xxl · CLAUDE.md](https://github.com/chaos-xxl/apple-design-skill/blob/main/CLAUDE.md) | 多语种回退、色彩角色、间距分档 | 48–80px 营销大标题和 80–120px 分区留白会压低文章密度。其三级灰 #86868B 在本站 #F5F5F7 上约 3.33∶1，保留本站次文字 |
| [KanishkRanjan · SKILL.md](https://github.com/KanishkRanjan/apple-design-skill/blob/main/SKILL.md) | 先回答页面目的、主操作与可删内容；保留文字缩放和动效回退 | 不导入整包组件，不给中文套用 SF 字距，也不以作者测量值替代官方标准 |
| [tzzs · SKILL.md](https://github.com/tzzs/apple-design-skill/blob/main/SKILL.md) 与 [dickwu · README](https://github.com/dickwu/apple-design-skill) | 分专题取材，审查落实到元素、依据与可重复检查 | 过滤原生平台专属 API、平台审核和全量问卷，局部任务只取相关专题 |
| [MrRoam · README](https://github.com/MrRoam/apple-design-skill) 与 [emilkowalski · SKILL.md](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md) | 中文网页场景、运动连续性、中途改向和减少动态效果 | 无拖拽需求不引入物理动画库。未运行第三方演示 |
| [naplesblue · README](https://github.com/naplesblue/apple-design-skill) | 同类内容共用表面，以细线和空间分组 | 项目可以有独立边界。单一蓝色不能替代错误与成功语义 |
| [rdev · React 源码](https://github.com/rdev/liquid-glass-react/blob/master/src/index.tsx) 与 [兼容性说明](https://github.com/rdev/liquid-glass-react) | 通过分通道位移理解玻璃效果成本；作者提示部分浏览器无法显示位移 | 仅作为效果研究，本项目不以滤镜支持为导航前提。这里没有独立验证 Safari 和 Firefox |
| [Swift Blog](https://www.swift.org/blog/) 与 [站点仓库](https://github.com/swiftlang/swift-org-website)、[DocC Render](https://github.com/swiftlang/swift-docc-render) | 技术文章用主题、日期、摘要解释阅读价值；技术文档保留章节定位 | 参考内容组织，沿用 Vinext、React、TypeScript 和 FastAPI，保留已有 SSR |

## Web 验收依据

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) 适用于网页；[对比度](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)基于最终显示色和[相对亮度](https://www.w3.org/WAI/WCAG22/Understanding/relative-luminance.html)。计算式为 `(较亮亮度 + 0.05) / (较暗亮度 + 0.05)`。
- [重排](https://www.w3.org/TR/WCAG22/#reflow)、[最小目标尺寸](https://www.w3.org/TR/WCAG22/#target-size-minimum)与[焦点可见](https://www.w3.org/TR/WCAG22/#focus-visible)按实际内容验收。对话框行为参考 [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)，它是实现参考。
- 复核时先确认来源是否仍支持该结论，再实测相应组件。若来源互相冲突，记录受影响的设备、内容、版本和选择理由，优先解决可重复的用户障碍。
