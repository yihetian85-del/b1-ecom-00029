# Verification log · B1-ECOM-00029（专家）

- 日期：2026-12-26（Asia/Shanghai）
- 参考成品：`reference/`
- 验证方式：只复制源码（不含 `node_modules`、`dist`、`test-results`），在全新目录执行安装、构建和 E2E 测试。

## 环境 A：本机（Linux arm64，Chromium）

- 设备/系统：Android 手机上的 Ubuntu 24.04 环境，arm64
- Node.js：`v24.22.1`
- npm：`11.19.1`
- 浏览器：Playwright Chromium 161.0.8219.4（`npx playwright install chromium`）
- 干净目录：`/tmp/muxu-clean-ZSMXnQ`（只解压 `reference/`）

```text
$ npm ci --no-audit --no-fund --loglevel=error
added 65 packages in 2s

$ npm run build
vite v5.4.21 building for production...
✓ 37 modules transformed.
dist/index.html                   0.53 kB │ gzip:   0.40 kB
dist/assets/index-DEYFRX-C.css   26.70 kB │ gzip:   5.89 kB
dist/assets/index-D8hmYZWz.js   186.36 kB │ gzip:  61.89 kB
✓ built in 731ms

$ PLAYWRIGHT_CHANNEL=none npx playwright test --reporter=line
Running 12 tests using 1 worker
  12 passed (15.6s)
```

## 环境 B：云电脑（Windows 11，Microsoft Edge）

- 设备/系统：Windows 11 云电脑 4C/8G
- Node.js：`v24.24.0`
- npm：`11.21.3`
- 浏览器：系统 Microsoft Edge（Playwright 默认 `channel: 'msedge'`）
- 干净目录：`D:\workspace\tmp\muxu-ref-edge-20261226-2149`（从 `reference/` 打包解压）

```text
$ npm ci --no-audit --no-fund --loglevel=error
added 66 packages in 8s

$ npm run build
vite v5.4.21 building for production...
✓ 37 modules transformed.
dist/assets/index-DEYFRX-C.css   26.70 kB │ gzip:   5.89 kB
dist/assets/index-D8hmYZWz.js   186.36 kB │ gzip:  61.89 kB
✓ built in 989ms

$ npx playwright test --reporter=line
Running 12 tests using 1 worker
  12 passed (21.1s)
```

## 覆盖检查

| 检查 | 结果 | 说明 |
|---|---|---|
| 全新目录 `npm ci` | 通过 | 环境 A 65 packages；环境 B 66 packages（平台差异） |
| `npm run build` | 通过 | Vite 5.4.21，37 modules |
| E2E 数量 | 12 条通过 | 环境 A 与 B 均通过 |
| 筛选/搜索/价格/排序 | 通过 | 24 个商品、5 个品类与空结果 |
| 详情/颜色/数量/库存夹取 | 通过 | stock=2 商品数量被夹取，并验证超量提示 |
| 心愿单 | 通过 | 添加、移出、刷新后保留 |
| 对比 | 通过 | 3 件上限、对比表、清空 |
| 购物袋 | 通过 | 数量、移除、刷新后保留 |
| 三步结算 | 通过 | 字段/优惠码校验、返回保留、确认与提交 |
| 优惠码叠加与门槛 | 通过 | `MUXU10 + MUXU20`、满 ¥299 门槛、金额核对 |
| 订单创建与持久化 | 通过 | 订单号、订单列表、刷新后订单仍在 |
| 下单扣库存 | 通过 | 2 件下单后库存归零、售罄禁用、刷新保留 |
| 订单追踪/确认收货/退货 | 通过 | 时间线、已完成、退货原因校验与“退货申请中” |
| 未捕获错误 | 通过 | E2E 监听 console error / pageerror |
| 390px 横向滚动 | 通过 | `scrollWidth <= innerWidth + 1` |
| 运行时外网 | 无 | 无外部图片/字体/CDN；测试只用本地服务 |

## 截图生成

由参考成品实际运行生成 8 张参考界面：

```text
$ npm run build
$ node scripts/capture-screenshots.cjs
e-commerce expert screenshots written to .../design/screens
```

输出：

- `design/screens/01-shop.png`
- `design/screens/02-product.png`
- `design/screens/03-checkout.png`
- `design/screens/04-orders.png`
- `design/screens/05-mobile-shop.png`
- `design/screens/06-mobile-cart.png`
- `design/screens/07-mobile-checkout.png`
- `design/screens/08-mobile-orders.png`

## 备注

- 环境 B 使用默认 Edge 渠道；环境 A 使用 `PLAYWRIGHT_CHANNEL=none` 的 Chromium 渠道，配置在 `reference/playwright.config.js` 中可切换。
- `reference/src/data/` 是 `data/` 的运行副本，结构一致；参考成品不依赖外部网络或后端。
- 截图来自真实运行，不是占位图；页面视觉由 CSS 渐变和字符构成。
- 本记录中的命令与输出来自实际执行；没有使用模拟数据或口头声明代替。
