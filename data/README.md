# 合成数据说明

本目录是 `B1-ECOM-00029` 的全部输入数据，均为虚构演示数据，不含真实商家、真实商品交易或个人信息。

| 文件 | 内容 | 关键字段 |
|---|---|---|
| `categories.json` | 5 个家居/收纳品类 | `id`, `name`, `note` |
| `products.json` | 24 个虚构商品 | `id`, `name`, `subtitle`, `categoryId`, `price`, `originalPrice`, `glyph`, `art`, `rating`, `reviews`, `sales`, `stock`, `description`, `details`, `colors` |
| `promo-codes.json` | 2 个演示优惠码 | `MUXU10`（立减 ¥10）、`MUXU20`（满 ¥299 立减 ¥20） |
| `orders.seed.json` | 2 条种子订单 | `id`, `items`, `subtotal`, `shipping`, `discount`, `total`, `promoCodes`, `status`, `createdAt`, `timeline`, `customer` |
| `current-user.json` | 演示当前用户 | `name`, `phone`, `address` |

## 商品字段

```json
{
  "id": "moss-candle",
  "name": "苔原香氛蜡烛",
  "subtitle": "雪松 · 苔藓 · 湿润泥土",
  "categoryId": "scent",
  "price": 128,
  "originalPrice": 168,
  "glyph": "烛",
  "art": ["#415a48", "#a8b59a"],
  "rating": 4.8,
  "reviews": 126,
  "sales": 860,
  "stock": 18,
  "description": "手工灌装的植物蜡香氛蜡烛……",
  "details": ["大豆植物蜡", "约 45 小时燃烧", "200g 玻璃杯", "含棉质烛芯"],
  "colors": [{ "name": "苔绿", "hex": "#5f7558" }]
}
```

- `art` 是两枚渐变颜色，用于 CSS 商品视觉；没有外部图片。
- `colors` 是可选择的颜色名称与色值。
- `stock` 是当前可售库存；同一商品不同颜色的数量合计不得超过该库存；库存为 0 时显示缺货。
- `price`/`originalPrice` 为人民币整数；不涉及真实价格数据。
- 5 个品类：香氛、织物、餐厨、收纳、照明；共 24 个商品。

## 订单、优惠与库存

- 当前用户：许知夏，手机号 `13800000000`，地址为虚构地址。
- 满 ¥199 免运费；未满则运费 ¥12。
- `MUXU10`：立减 ¥10；`MUXU20`：商品小计满 ¥299 立减 ¥20；两张可叠加，同一码不可重复。
- 应付金额：`商品小计 + 运费 − 优惠`，优惠不超过商品小计。
- 种子订单 `MX-20261220-001` 当前状态为“已发货”；`MX-20261215-002` 当前状态为“已完成”，用于演示确认收货和退货申请。
- 新建订单状态从“待发货”开始，时间线记录状态与时间；提交订单后按商品数量扣减库存。
- 订单、购物袋、心愿单和库存变化使用 `localStorage` 保存（具体键名由实现自行决定）。

所有商品、品牌、订单、地址和人物均为虚构；不得替换成真实商家或真实交易数据。参考成品内的 `reference/src/data/` 是本目录同一批 JSON 的运行副本。
