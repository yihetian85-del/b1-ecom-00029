# Provenance 与授权

## 包标识

- 任务编号：`B1-ECOM-00029`
- 场景：电商店铺 / Visual Coding 网站开发 / 专家
- 制作日期：2026-12-26
- 制作方式：本包代码、设计、合成数据、需求与文档均在本项目内原创制作；参考截图来自本包的 `reference/` 实现。

## 素材与代码来源

| 内容 | 来源 | 授权 |
|---|---|---|
| `reference/` React + Vite 商店代码 | 本包原创（沿用我方自建工程结构后重写） | MIT |
| `reference/tests/` 12 条 Playwright E2E | 本包原创 | MIT |
| `design/screens/*.png`（8 张） | 由 `reference/` 实际运行后截图生成 | MIT（随本包） |
| `design/design-tokens.json`、`flow.md` | 本包原创 | MIT |
| `data/*.json` | 本包生成的合成数据（5 品类、24 商品、2 优惠码、2 种子订单） | MIT |
| 商品视觉 | CSS 渐变、字符和几何形状，未使用外部图片 | 本包原创/无需外部许可 |
| 字体 | 只用系统字体/系统回退字体，未打包字体文件 | 不适用 |
| npm 依赖 | 直接和间接开源包；清单与许可证见 `THIRD_PARTY_NOTICES.md`、`reference/package-lock.json` | MIT / Apache-2.0 / ISC 等，逐包见 LICENSE |

## 隐私与合规

- 品牌“木序家居”为虚构；商品、品类、订单、顾客姓名、手机号、地址全部为合成演示数据。
- 未使用真实商家、真实商品数据、真实交易记录、真实支付信息、真实图片或任何个人隐私。
- 运行时不调用真实支付、真实发货、短信、电话或任何交易系统；不需要外网和真实凭证。
- 代码、设计、数据和参考成品可用于 AI 模型训练与评测，并允许改写加工（MIT）。
- 8 张参考图由本包 `reference/` 实际运行截图生成，避免参考图与实现脱节。

## 参考图与参考成品关系

`design/screens/` 的目标视觉由参考成品生成。参考成品是评测方的达标样例，不是解题者需要复制的模板；解题者应依据 `task.md`、设计目标与 rubric 实现自己的版本。评测时应只提供 `task.md`、`design/`、`data/`，不要泄露 `reference/` 与 `rubric.md`。

## 工具链与验证

- 建议运行时：Node.js 20/24、npm 10/11；参考 `reference/package-lock.json` 锁定依赖。
- 参考实现：React 18.3.1、ReactDOM 18.3.1、Vite 5.4.21、Playwright Test 1.66.x。
- 本包本地验证环境：Node.js 24.22.1、npm 11.19.1、Playwright 1.66.1、随 Playwright 安装的 Chromium 161.0.8219.4（Linux arm64）；命令与结果见 `verification-log.md`。
- `reference/` 默认使用系统 Edge（`channel: 'msedge'`）；没有 Edge 时可 `npx playwright install chromium` 后使用 `PLAYWRIGHT_CHANNEL=none`。
- 运行时不访问外网；参考成品的商品数据存放在 `reference/src/data/` 的本地运行副本中，与 `data/` 对应同一批 JSON。

## 版本与构建

- `reference/package-lock.json` 随包提供。
- `reference/dist/` 是 `npm run build` 的产物，便于预览；评测方也可删除后重新构建。
- 构建与测试命令见 `reference/README.md` 和 `verification-log.md`。
