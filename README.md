# B1-ECOM-00029 · 电商店铺 · Visual Coding 网站开发（专家）

一个完整的专家级 Visual Coding 基准题：以虚构家居收纳品牌「木序家居」为题，包含四轮需求演进、8 张参考界面、24 个合成商品、可运行的 React/Vite 参考成品、12 条 E2E 测试和可判定的二元 rubric。

## 包内结构

| 路径 | 内容 |
|---|---|
| `task.md` | 原始需求（四轮演进）、输入素材、交付与验收约定。 |
| `design/screens/` | 8 张参考界面（桌面 4 张 + 390px 移动 4 张）。 |
| `design/design-tokens.json` | 颜色、字体、间距、圆角、组件、库存/优惠码/订单状态 token。 |
| `design/flow.md` | 主流程、状态、库存/优惠规则与四轮演进。 |
| `data/` | 5 个品类、24 个商品（含 `stock`）、2 个优惠码、2 条种子订单和当前用户。 |
| `reference/` | 参考成品：React + Vite 商店、12 条 Playwright E2E、构建与截图脚本。**评测时不要展示给解题者。** |
| `rubric.md` | 视觉/功能/定量/合规的可判定（是/否）评分表（专家版）。 |
| `provenance.md` | 代码、设计、数据来源与授权。 |
| `uniqueness.md` | 指定场景、难度、原创性与不重复说明。 |
| `verification-log.md` | 构建、测试和参考成品的复现记录。 |
| `checksums.txt` | 主要交付文件的 SHA-256。 |

## 参考成品运行

```bash
cd reference
npm ci
npm run dev       # 本地开发
npm run build     # 生产构建
npm run test:e2e  # 构建 + Playwright E2E
```

默认使用系统 Microsoft Edge（Playwright `channel: 'msedge'`）。没有 Edge 的环境：

```bash
cd reference
npx playwright install chromium
PLAYWRIGHT_CHANNEL=none npm run test:e2e
```

`PLAYWRIGHT_CHANNEL=none` 让 Playwright 使用下载的 Chromium；也可以用 `PLAYWRIGHT_CHANNEL=chrome` 等指定本机浏览器。

参考成品当前具有：

- 24 个商品、5 个品类；商品详情、库存显示与库存夹取。
- 品类/搜索/价格/排序筛选，心愿单，最多 3 件商品对比。
- 购物袋数量增减、移除、运费门槛与金额计算。
- 三步结算、姓名/手机号/地址校验、两张优惠码叠加与门槛校验。
- 订单创建、订单号、库存扣减、订单列表与 `localStorage` 持久化。
- 订单时间线、确认收货、退货申请。
- 12 条 E2E 测试，覆盖核心流程、无未捕获错误和 390px 无横向滚动。

## 作为基准题使用

1. 向解题者只提供 `task.md`、`design/`、`data/`。
2. 解题者交付可运行应用与测试；评测者不要预先泄露 `reference/` 与 `rubric.md`。
3. 按 `rubric.md` 逐项判定 Must 项，并用 `reference/` 作为“达标样例”复核。
4. 参考成品与数据均为虚构/合成；不要替换成真实商家、真实交易或真实个人信息。

## 难度来源

专家难度来自库存（跨颜色合计、下单扣减、售罄持久化）、优惠（两张叠加、门槛、重复/无效）、订单（状态时间线、确认收货、退货）和跨页面持久化之间的相互制约，而不是堆页面数量。四轮需求分别覆盖商品浏览/购物袋、检索与对比、分步结算与优惠、交易后状态与质量拉齐。

## 许可与来源

- 代码、设计、商品/订单等数据与文档均为本包原创或合成，MIT。
- 字体使用系统字体；商品视觉由 CSS/SVG 图形构成，不使用外部图片。
- 依赖均为开源 npm 包，直接依赖与许可证见 `THIRD_PARTY_NOTICES.md`。
- 授权覆盖 AI 模型训练、评测与改写；详见 `provenance.md`。
