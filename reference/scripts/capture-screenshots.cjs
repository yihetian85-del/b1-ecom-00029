const http = require('http')
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright-core')

const root = path.resolve(__dirname, '..', 'dist')
const outDir = path.resolve(__dirname, '..', '..', 'design', 'screens')
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
}

fs.mkdirSync(outDir, { recursive: true })

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0])
  let filePath = path.join(root, urlPath === '/' ? 'index.html' : urlPath)
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(root, 'index.html')
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' })
  fs.createReadStream(filePath).pipe(res)
})

server.listen(4173, '127.0.0.1', async () => {
  const browser = await chromium.launch({ headless: true })
  try {
    const desktop = () => browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: 'zh-CN',
      reducedMotion: 'reduce',
      deviceScaleFactor: 1
    })
    const mobile = () => browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: 'zh-CN',
      reducedMotion: 'reduce',
      deviceScaleFactor: 1,
      isMobile: true
    })

    let ctx = await desktop()
    let page = await ctx.newPage()
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    await page.screenshot({ path: path.join(outDir, '01-shop.png'), fullPage: true })

    await page.getByTestId('product-moss-candle').locator('.product-card__visual').click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(outDir, '02-product.png'), fullPage: false })
    await ctx.close()

    ctx = await desktop()
    page = await ctx.newPage()
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
    await page.getByTestId('quick-add-linen-throw').click()
    await page.getByTestId('cart-button').click()
    await page.getByTestId('cart-checkout').click()
    await page.getByTestId('checkout-next').click()
    await page.getByTestId('promo-input-1').fill('MUXU10')
    await page.getByTestId('promo-input-2').fill('MUXU20')
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(outDir, '03-checkout.png'), fullPage: true })
    await ctx.close()

    ctx = await desktop()
    page = await ctx.newPage()
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /我的订单/ }).click()
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(outDir, '04-orders.png'), fullPage: true })
    await ctx.close()

    ctx = await mobile()
    page = await ctx.newPage()
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    await page.screenshot({ path: path.join(outDir, '05-mobile-shop.png'), fullPage: true })

    await page.getByTestId('quick-add-moss-candle').click()
    await page.getByTestId('cart-button').click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(outDir, '06-mobile-cart.png'), fullPage: false })
    await ctx.close()

    ctx = await mobile()
    page = await ctx.newPage()
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
    await page.getByTestId('quick-add-linen-throw').click()
    await page.getByTestId('cart-button').click()
    await page.getByTestId('cart-checkout').click()
    await page.getByTestId('checkout-next').click()
    await page.getByTestId('promo-input-1').fill('MUXU10')
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(outDir, '07-mobile-checkout.png'), fullPage: true })
    await ctx.close()

    ctx = await mobile()
    page = await ctx.newPage()
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /我的订单/ }).click()
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(outDir, '08-mobile-orders.png'), fullPage: true })
    await ctx.close()

    console.log('e-commerce expert screenshots written to', outDir)
  } finally {
    await browser.close()
    server.close()
  }
})
