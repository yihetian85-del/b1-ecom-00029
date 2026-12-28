# 木序家居 · 全屋收纳商店（参考成品）

这是 `B1-ECOM-00029` 的参考成品，用来验证题目可解、视觉目标可复现、rubric 可判定。评测时不要把本目录展示给解题者。

## 环境

- Node.js 20/24
- npm 10/11
- 默认使用系统 Microsoft Edge（Playwright 配置 `channel: 'msedge'`）
- 运行时不依赖后端、外网、数据库或真实交易数据

## 启动

```bash
npm ci
npm run dev
```

构建与测试：

```bash
npm run build
npm run test:e2e
```

`npm run test:e2e` 会先构建，再运行 `tests/e2e.spec.js` 的 12 条 Playwright 测试。默认使用系统 Edge；如果评分环境没有 Edge：

```bash
npx playwright install chromium
PLAYWRIGHT_CHANNEL=none npm run test:e2e
```

也可以把 `PLAYWRIGHT_CHANNEL=chrome` 指定为本机 Chrome。Playwright 的浏览器版本与锁定依赖见 `package-lock.json` 和 `../verification-log.md`。

## 参考功能

- 5 个品类、24 个商品；品类/搜索/价格/排序筛选；商品视觉由 CSS 渐变和字符构成。
- 商品详情：颜色、数量、库存、加购；数量夹取到库存。
- 心愿单：收藏/取消、顶部数量、弹窗加购/移出、`localStorage` 持久化。
- 对比：最多 3 件、底部对比栏、对比表、清空；第 4 件提示。
- 购物袋：数量增减、移除、运费门槛（满 ¥199 免运，否则 ¥12）、小计/合计。
- 三步结算：收货信息校验、配送/支付、两张优惠码输入与叠加；进度指示、返回保留已填信息。
- 优惠：`MUXU10` 立减 ¥10，`MUXU20` 满 ¥299 立减 ¥20；可叠加但不可重复；无效/未达门槛有提示。
- 订单：`MX-YYYYMMDD-四位数字` 订单号、成功弹窗、订单列表、`localStorage` 持久化；下单扣减库存。
- 订单时间线、确认收货、退货申请（原因至少 5 字、持久化）。
- 390px 移动端、键盘焦点、Esc 关闭弹窗/抽屉。
- 12 条 E2E：筛选排序、详情/库存夹取、心愿单、对比、购物袋、分步结算校验、优惠叠加与订单持久化、下单扣库存、订单追踪/确认收货/退货、无未捕获错误、390px 无横向滚动、弹窗/抽屉 Esc。

## 数据

`src/data/` 是 `../data/` 中 JSON 的运行副本（React/Vite 应用保持自包含）。修改数据时请同时更新这两处并重跑构建与测试。

## 截图

`../design/screens/` 中的 8 张图片由以下命令生成（依赖已构建 `dist/` 和 Playwright Chromium）：

```bash
npm run build
node scripts/capture-screenshots.cjs
```

截图脚本只用于本包制作者复现参考图，不是运行时依赖。

## 数据与授权

全部商品、订单与人物均为虚构演示数据；品牌“木序家居”为虚构；代码与设计为本包原创，MIT。详见上级目录的 `provenance.md`、`uniqueness.md`、`LICENSE`。
