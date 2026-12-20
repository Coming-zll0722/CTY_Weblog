# 晨光与月夜

[app/tokens.css](../../app/tokens.css) 是全站变量入口。根布局先导入 globals（含 Tailwind、tokens），再导入 minimal（阅读与工作台基础）、hero、home-v2、navigation 和 interactive。旧 home.css 不再参与级联。新模块使用局部选择器，避免为全站 h1、button 或 header 添加页面样式。

## 色彩与状态

| 语义变量 | 晨光 | 月夜 | 用途 |
| --- | --- | --- | --- |
| --paper / --surface | #fffefa / #fff | #091626 / #102236 | 画布、独立面板 |
| --soft / --tint | #f0f4f6 / #eaf1f6 | #16293e / #152c43 | 次级表面、首个案例 |
| --sky | #fbeedb | #03132a | 图片加载前和失败后的天空 |
| --ink / --text | #112a40 / #384f61 | #f2f6fc / #c5d3e0 | 品牌与标题、内容与说明 |
| --muted | #53677a | #a6bbcc | 日期、元数据与次要信息 |
| --accent / --sun | #ab3715 / #e7491c | #ffad79 / #ffab6c | 文字链接、日轮与装饰线。日轮色不用于小字 |
| --action / --on-action | #b63b19 / #fff | #ffb07c / #152435 | 主动作及其文字 |
| --line / --edge | #dce3e6 / #768797 | #273b50 / #8499ac | 轻分组、必要边界 |
| --focus | #00659b | #8ed7ff | 键盘轮廓 |
| --success / --warning | #146741 / #825000 | #8ae1b2 / #ffcf80 | 完成、注意 |
| --error / --info | #ad232e / #115c96 | #ffacae / #93d4ff | 失败、提示 |
| --glass | 255 254 250 | 10 26 43 | 导航 RGB，透明度由滚动控制 |
| --code-bg / --code-text | #172033 / #e4eaff | #0c1120 / #dce5ff | 代码，语法高亮须分别检查 |

--brand 引用 --ink，--link 引用 --accent。--hover、--pressed 在本色背景上叠加 8% 或 14% 墨色，--selected 在表面加入 8% 强调色。--bg、--accent-text、--accent-ink、--accent-soft、--surface-muted 供原有内页沿用。状态还须有文案、形状或可访问状态。玻璃与插图上的检查应采样实际合成背景，详见[验收记录](../reviews/home-v2-2026-12-15/README.md)。

## 尺度与层级

以 --unit 4px 为起点。面板常用 24px，分区 60px，手机分区 34px。--width 控制首页与导航的 1160px 内容宽，--ui-site-width 保留内页 1320px 外框，阅读长度由 --measure 控制。--gutter 取 20px 与容器宽 5.5% 中较大者。[布局](layout.md)列出切换条件。

控件、内容容器、浮层的基础圆角依次为 10、16、24px。文章行只用分隔，面板使用 --shadow-panel 与 --scrim。工具图标以 20px 为基准，保留 --target 44px 操作范围。导航层 50、阅读进度 60、恢复布局 90、跳到正文 1000。模态框使用浏览器顶层，避免用更大 z-index 争抢焦点。
