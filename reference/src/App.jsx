import { useEffect, useMemo, useState } from 'react'
import {
  CURRENT_USER,
  PROMO_CODES,
  categories,
  categoryById,
  defaultCart,
  money,
  productById,
  products,
  seedOrders,
  shippingFor
} from './data'

const STORAGE_KEY = 'muxu-store-v1'
const CART_KEY = `${STORAGE_KEY}:cart`
const ORDERS_KEY = `${STORAGE_KEY}:orders`
const WISHLIST_KEY = `${STORAGE_KEY}:wishlist`
const STOCK_KEY = `${STORAGE_KEY}:stock`
const initialStock = Object.fromEntries(products.map((product) => [product.id, product.stock  ?? 0]))

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // localStorage may be unavailable in restricted contexts; the demo still works in memory.
  }
}

function emptyCheckout() {
  return {
    name: CURRENT_USER.name,
    phone: CURRENT_USER.phone,
    address: CURRENT_USER.address,
    delivery: 'standard',
    payment: 'online',
    promo1: '',
    promo2: '',
    consent: false
  }
}

function formatOrderDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function formatDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day} ${hour}:${minute}`
}

function orderTimeline(order) {
  if (Array.isArray(order.timeline) && order.timeline.length > 0) return order.timeline
  return [{ status: order.status, at: order.createdAt }]
}

function evaluatePromos(form, subtotal) {
  const entries = [
    { field: 'promo1', code: form.promo1.trim().toUpperCase() },
    { field: 'promo2', code: form.promo2.trim().toUpperCase() }
  ].filter((entry) => entry.code)
  const errors = {}
  const applied = []
  let discount = 0
  const seen = new Set()
  for (const entry of entries) {
    if (seen.has(entry.code)) {
      errors[entry.field] = '同一优惠码不能重复使用。'
      continue
    }
    seen.add(entry.code)
    const promo = PROMO_CODES[entry.code]
    if (!promo) {
      errors[entry.field] = '优惠码无效，请检查后重试。'
      continue
    }
    if (promo.minSubtotal && subtotal < promo.minSubtotal) {
      errors[entry.field] = `该优惠码满 ¥${promo.minSubtotal} 可用。`
      continue
    }
    discount += promo.amount
    applied.push(entry.code)
  }
  return { discount: Math.min(discount, subtotal), applied, errors }
}

function Modal({ title, onClose, children, testId }) {
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-label={title} data-testid={testId}>
        <header className="modal__head">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="关闭弹窗">
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}

function ProductArt({ product, large = false }) {
  return (
    <div
      className={`product-art ${large ? 'product-art--large' : ''}`}
      style={{ background: `linear-gradient(145deg, ${product.art[0]}, ${product.art[1]})` }}
      aria-hidden="true"
    >
      <span className="product-art__shape" />
      <span className="product-art__glyph">{product.glyph}</span>
      <span className="product-art__caption">{product.subtitle}</span>
    </div>
  )
}

function Drawer({ onClose, children, testId }) {
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="购物车" data-testid={testId}>
        {children}
      </aside>
    </div>
  )
}

export default function App() {
  const [tab, setTab] = useState('shop')
  const [cart, setCart] = useState(() => readStorage(CART_KEY, defaultCart))
  const [orders, setOrders] = useState(() => readStorage(ORDERS_KEY, seedOrders))
  const [stockMap, setStockMap] = useState(() => ({ ...initialStock, ...readStorage(STOCK_KEY, {}) }))
  const [wishlist, setWishlist] = useState(() => readStorage(WISHLIST_KEY, []))
  const [compareIds, setCompareIds] = useState([])
  const [filter, setFilter] = useState({ category: 'all', search: '', price: 'all', sort: 'recommended' })
  const [productModal, setProductModal] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [wishlistOpen, setWishlistOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  const [checkoutForm, setCheckoutForm] = useState(emptyCheckout)
  const [checkoutErrors, setCheckoutErrors] = useState({})
  const [checkoutStep, setCheckoutStep] = useState(1)
  const [successOrder, setSuccessOrder] = useState(null)
  const [returnModal, setReturnModal] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(() => writeStorage(CART_KEY, cart), [cart])
  useEffect(() => writeStorage(ORDERS_KEY, orders), [orders])
  useEffect(() => writeStorage(STOCK_KEY, stockMap), [stockMap])
  useEffect(() => writeStorage(WISHLIST_KEY, wishlist), [wishlist])
  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  const filteredProducts = useMemo(() => {
    const query = filter.search.trim().toLowerCase()
    return products
      .filter((product) => filter.category === 'all' || product.categoryId === filter.category)
      .filter((product) => {
        if (filter.price === 'under100') return product.price < 100
        if (filter.price === 'mid') return product.price >= 100 && product.price < 200
        if (filter.price === 'over200') return product.price >= 200
        return true
      })
      .filter((product) => {
        if (!query) return true
        return `${product.name} ${product.subtitle}`.toLowerCase().includes(query)
      })
      .sort((left, right) => {
        if (filter.sort === 'price-asc') return left.price - right.price
        if (filter.sort === 'price-desc') return right.price - left.price
        if (filter.sort === 'rating') return right.rating - left.rating
        return right.reviews - left.reviews
      })
  }, [filter])

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0)
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const cartShipping = shippingFor(subtotal)
  const promoReview = evaluatePromos(checkoutForm, subtotal)
  const discount = promoReview.discount
  const checkoutShipping = shippingFor(subtotal)
  const total = Math.max(0, subtotal + checkoutShipping - discount)
  const wishlistProducts = wishlist.map((id) => productById[id]).filter(Boolean)
  const compareProducts = compareIds.map((id) => productById[id]).filter(Boolean)
  const stockFor = (productId) => stockMap[productId] ?? productById[productId]?.stock ?? 0

  function resetCheckout() {
    setCheckoutForm(emptyCheckout())
    setCheckoutErrors({})
    setCheckoutStep(1)
  }

  function openProduct(product) {
    const available = stockFor(product.id)
    setProductModal({ productId: product.id, color: product.colors[0].name, qty: Math.min(1, available) || 1 })
  }

  function addToCart(product, color, qty = 1) {
    const available = stockFor(product.id)
    const existingQty = cart
      .filter((item) => item.productId === product.id)
      .reduce((sum, item) => sum + item.qty, 0)
    const room = available - existingQty
    if (room <= 0) {
      setToast(available <= 0 ? `「${product.name}」暂时缺货。` : `「${product.name}」库存不足。`)
      return
    }
    const requested = Math.max(1, Number(qty) || 1)
    const amount = Math.min(requested, room)
    setCart((current) => {
      const index = current.findIndex(
        (item) => item.productId === product.id && item.color === color
      )
      if (index >= 0) {
        return current.map((item, itemIndex) =>
          itemIndex === index ? { ...item, qty: item.qty + amount } : item
        )
      }
      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          color,
          price: product.price,
          qty: amount,
          glyph: product.glyph,
          art: product.art
        }
      ]
    })
    setToast(amount < requested ? `库存有限，已加入 ${amount} 件。` : `已把「${product.name}」加入购物袋。`)
  }

  function addFromModal() {
    if (!productModal) return
    const product = productById[productModal.productId]
    if (!product) return
    addToCart(product, productModal.color, productModal.qty)
    setProductModal(null)
  }

  function updateCartQty(index, delta) {
    setCart((current) =>
      current.map((item, itemIndex) => {
        if (itemIndex !== index) return item
        const available = stockFor(item.productId)
        const totalForProduct = current
          .filter((line) => line.productId === item.productId)
          .reduce((sum, line) => sum + line.qty, 0)
        const next = Math.max(1, Math.min(available, item.qty + delta))
        if (delta > 0 && totalForProduct >= available) return item
        return { ...item, qty: next }
      })
    )
  }

  function removeCartItem(index) {
    setCart((current) => current.filter((_, itemIndex) => itemIndex !== index))
  }

  function goCheckout() {
    if (cart.length === 0) return
    setCartOpen(false)
    resetCheckout()
    setTab('checkout')
    setCheckoutStep(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function validateStepOne() {
    const errors = {}
    if (checkoutForm.name.trim().length < 2) errors.name = '请输入至少 2 个字的收货人姓名。'
    if (!/^1\d{10}$/.test(checkoutForm.phone.trim())) errors.phone = '请输入 11 位中国大陆手机号。'
    if (checkoutForm.address.trim().length < 8) errors.address = '请填写完整收货地址（至少 8 个字）。'
    return errors
  }

  function validateStepTwo() {
    return evaluatePromos(checkoutForm, subtotal).errors
  }

  function validateCheckout() {
    const errors = { ...validateStepOne(), ...validateStepTwo() }
    if (!checkoutForm.consent) errors.consent = '请阅读并同意购买与配送须知。'
    if (cart.length === 0) errors.cart = '购物车是空的。'
    const outOfStock = cart.find((item) => item.qty > stockFor(item.productId))
    if (outOfStock) errors.cart = `「${outOfStock.name}」库存不足，请调整数量。`
    return errors
  }

  function goNextCheckout() {
    if (checkoutStep === 1) {
      const errors = validateStepOne()
      setCheckoutErrors(errors)
      if (Object.keys(errors).length === 0) setCheckoutStep(2)
      return
    }
    if (checkoutStep === 2) {
      const errors = validateStepTwo()
      setCheckoutErrors(errors)
      if (Object.keys(errors).length === 0) setCheckoutStep(3)
    }
  }

  function goBackCheckout() {
    setCheckoutErrors({})
    setCheckoutStep((current) => Math.max(1, current - 1))
  }

  function submitOrder(event) {
    event.preventDefault()
    const errors = validateCheckout()
    setCheckoutErrors(errors)
    if (Object.keys(errors).length > 0) {
      if (errors.name || errors.phone || errors.address) setCheckoutStep(1)
      else if (errors.promo1 || errors.promo2) setCheckoutStep(2)
      return
    }
    const now = new Date().toISOString()
    const order = {
      id: `MX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
      items: cart.map((item) => ({ ...item })),
      subtotal,
      shipping: checkoutShipping,
      discount,
      total,
      promoCodes: promoReview.applied,
      status: '待发货',
      createdAt: now,
      timeline: [{ status: '待发货', at: now }],
      customer: {
        name: checkoutForm.name.trim(),
        phone: checkoutForm.phone.trim(),
        address: checkoutForm.address.trim()
      },
      delivery: checkoutForm.delivery,
      payment: checkoutForm.payment
    }
    setOrders((current) => [order, ...current])
    setStockMap((current) => {
      const next = { ...current }
      for (const item of cart) {
        next[item.productId] = Math.max(0, (next[item.productId] ?? 0) - item.qty)
      }
      return next
    })
    setCart([])
    setSuccessOrder(order)
    setTab('orders')
    setCheckoutErrors({})
  }

  function closeSuccess(goTo) {
    setSuccessOrder(null)
    if (goTo) setTab(goTo)
  }

  function toggleWishlist(productId) {
    setWishlist((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    )
  }

  function toggleCompare(productId) {
    if (compareIds.includes(productId)) {
      setCompareIds(compareIds.filter((id) => id !== productId))
      return
    }
    if (compareIds.length >= 3) {
      setToast('最多对比 3 件商品。')
      return
    }
    setCompareIds([...compareIds, productId])
  }

  function confirmReceipt(orderId) {
    const now = new Date().toISOString()
    setOrders((current) =>
      current.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: '已完成',
              timeline: [...orderTimeline(order), { status: '已完成', at: now }]
            }
          : order
      )
    )
    setToast('已确认收货。')
  }

  function openReturnModal(orderId) {
    setReturnModal({ orderId, reason: '', error: '' })
  }

  function submitReturn(event) {
    event.preventDefault()
    if (!returnModal) return
    const reason = returnModal.reason.trim()
    if (reason.length < 5) {
      setReturnModal({ ...returnModal, error: '请填写至少 5 个字的退货原因。' })
      return
    }
    const now = new Date().toISOString()
    setOrders((current) =>
      current.map((order) =>
        order.id === returnModal.orderId
          ? {
              ...order,
              status: '退货申请中',
              returnRequest: { reason, requestedAt: now },
              timeline: [...orderTimeline(order), { status: '退货申请中', at: now }]
            }
          : order
      )
    )
    setReturnModal(null)
    setToast('退货申请已提交。')
  }

  const productModalProduct = productModal ? productById[productModal.productId] : null

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__inner">
          <a
            className="brand"
            href="#top"
            onClick={(event) => {
              event.preventDefault()
              setTab('shop')
            }}
          >
            <span className="brand__mark" aria-hidden="true">
              <span />
            </span>
            <span>
              <strong>木序家居</strong>
              <small>MUXU HOME</small>
            </span>
          </a>
          <nav className="nav" aria-label="主导航">
            <button
              className={`nav-link ${tab === 'shop' ? 'is-active' : ''}`}
              onClick={() => setTab('shop')}
              aria-current={tab === 'shop' ? 'page' : undefined}
            >
              商店
            </button>
            <button
              className={`nav-link ${tab === 'orders' ? 'is-active' : ''}`}
              onClick={() => setTab('orders')}
              aria-current={tab === 'orders' ? 'page' : undefined}
            >
              我的订单
              {orders.length > 0 && <span className="nav-badge">{orders.length}</span>}
            </button>
          </nav>
          <div className="topbar__right">
            <span className="demo-pill">演示数据</span>
            <button
              className="top-action"
              onClick={() => setWishlistOpen(true)}
              data-testid="wishlist-button"
              aria-label={`打开心愿单，共 ${wishlist.length} 件`}
            >
              <span aria-hidden="true">♡</span>
              <span className="top-action__count">{wishlist.length}</span>
            </button>
            <button className="cart-button" onClick={() => setCartOpen(true)} data-testid="cart-button">
              <span aria-hidden="true">购物袋</span>
              <span className="cart-button__count">{cartCount}</span>
            </button>
            <span className="avatar avatar--small">{CURRENT_USER.name.slice(0, 1)}</span>
          </div>
        </div>
      </header>

      <main id="top" className="shell">
        {tab === 'shop' && (
          <>
            <section className="hero">
              <div className="hero__copy">
                <p className="eyebrow">MUXU HOME · 全屋收纳</p>
                <h1>
                  把家，
                  <br />
                  收得刚刚好。
                </h1>
                <p className="hero__lede">
                  从玄关到床底，从厨房到书桌。木序家居用合适的容器、顺手的动线与耐看的材质，让每一件物品都有位置。
                </p>
                <div className="hero__row">
                  <button className="button button--primary" onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}>
                    看看本季收纳
                  </button>
                  <span className="hero__note">满 ¥199 免运费 · 30 天无忧退换</span>
                </div>
              </div>
              <div className="hero__visual" aria-hidden="true">
                <div className="hero__stamp">有序生活</div>
                <div className="hero__poster">
                  <ProductArt product={productById['woven-basket'] ?? products[0]} large />
                </div>
                <div className="hero__postcard">
                  <span>本季主题</span>
                  <strong>收好每一件，日子就宽了一点。</strong>
                  <small>木序家居 · 2026 冬季</small>
                </div>
              </div>
            </section>

            <section className="manifesto" aria-label="品牌主张">
              <div>
                <span className="manifesto__number">01</span>
                <strong>先分类，再收纳</strong>
                <p>从玄关、厨房到床底，用对的尺寸和清晰的分区，让物品各归其位。</p>
              </div>
              <div>
                <span className="manifesto__number">02</span>
                <strong>顺手，才留得住</strong>
                <p>把常用的东西放在伸手可及的位置，不为了整齐牺牲日常效率。</p>
              </div>
              <div>
                <span className="manifesto__number">03</span>
                <strong>耐看，也耐用</strong>
                <p>不追逐一次性潮流，只做可以陪伴很久、经得起反复使用的收纳器物。</p>
              </div>
            </section>

            <section className="catalog" id="catalog" aria-labelledby="catalog-title">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">本季选品</p>
                  <h2 id="catalog-title">慢慢挑一件，带回家</h2>
                </div>
                <span className="section-heading__hint">共 {products.length} 件好物</span>
              </div>

              <div className="catalog__filters">
                <div className="category-tabs" role="group" aria-label="按品类筛选">
                  <button
                    className={`category-chip ${filter.category === 'all' ? 'is-active' : ''}`}
                    onClick={() => setFilter({ ...filter, category: 'all' })}
                    data-testid="category-all"
                  >
                    全部
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      className={`category-chip ${filter.category === category.id ? 'is-active' : ''}`}
                      onClick={() => setFilter({ ...filter, category: category.id })}
                      data-testid={`category-${category.id}`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
                <div className="filter-row">
                  <label className="search-field">
                    <span className="sr-only">搜索商品</span>
                    <input
                      value={filter.search}
                      onChange={(event) => setFilter({ ...filter, search: event.target.value })}
                      placeholder="搜索香氛、织物、餐厨…"
                      data-testid="search-input"
                    />
                  </label>
                  <label className="inline-filter">
                    <span>价格</span>
                    <select
                      value={filter.price}
                      onChange={(event) => setFilter({ ...filter, price: event.target.value })}
                      data-testid="price-filter"
                    >
                      <option value="all">全部</option>
                      <option value="under100">¥100 以下</option>
                      <option value="mid">¥100–199</option>
                      <option value="over200">¥200 以上</option>
                    </select>
                  </label>
                  <label className="inline-filter">
                    <span>排序</span>
                    <select
                      value={filter.sort}
                      onChange={(event) => setFilter({ ...filter, sort: event.target.value })}
                      data-testid="sort-select"
                    >
                      <option value="recommended">推荐</option>
                      <option value="price-asc">价格从低到高</option>
                      <option value="price-desc">价格从高到低</option>
                      <option value="rating">好评优先</option>
                    </select>
                  </label>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-state__icon">⌕</span>
                  <h3>没有找到匹配的好物</h3>
                  <p>换一个关键词，或者放宽品类与价格条件。</p>
                  <button
                    className="button button--ghost"
                    onClick={() => setFilter({ category: 'all', search: '', price: 'all', sort: 'recommended' })}
                  >
                    清空筛选
                  </button>
                </div>
              ) : (
                <div className="product-grid">
                  {filteredProducts.map((product) => (
                    <article className="product-card" key={product.id} data-testid={`product-${product.id}`}>
                      <button
                        className="product-card__visual"
                        onClick={() => openProduct(product)}
                        aria-label={`查看${product.name}详情`}
                      >
                        <ProductArt product={product} />
                      </button>
                      <div className="product-card__body">
                        <div className="product-card__meta">
                          <span>{categoryById[product.categoryId]?.name}</span>
                          <span className="rating">★ {product.rating.toFixed(1)}</span>
                        </div>
                        <h3>
                          <button className="text-button" onClick={() => openProduct(product)}>
                            {product.name}
                          </button>
                        </h3>
                        <p>{product.subtitle}</p>
                        <div className="product-card__tools">
                          <button
                            className={`mini-toggle ${wishlist.includes(product.id) ? 'is-active' : ''}`}
                            onClick={() => toggleWishlist(product.id)}
                            aria-pressed={wishlist.includes(product.id)}
                            aria-label={`${wishlist.includes(product.id) ? '移出' : '加入'}心愿单：${product.name}`}
                            data-testid={`wish-toggle-${product.id}`}
                          >
                            <span aria-hidden="true">{wishlist.includes(product.id) ? '♥' : '♡'}</span>
                            心愿
                          </button>
                          <button
                            className={`mini-toggle ${compareIds.includes(product.id) ? 'is-active' : ''}`}
                            onClick={() => toggleCompare(product.id)}
                            aria-pressed={compareIds.includes(product.id)}
                            aria-label={`${compareIds.includes(product.id) ? '移出' : '加入'}对比：${product.name}`}
                            data-testid={`compare-toggle-${product.id}`}
                          >
                            <span aria-hidden="true">⇄</span>
                            对比
                          </button>
                          <span
                            className={`stock-note ${stockFor(product.id) <= 5 ? 'is-low' : ''}`}
                            data-testid={`stock-${product.id}`}
                          >
                            {stockFor(product.id) <= 0 ? '暂时缺货' : stockFor(product.id) <= 5 ? `仅剩 ${stockFor(product.id)} 件` : '现货'}
                          </span>
                        </div>
                        <div className="product-card__foot">
                          <div className="price">
                            <strong>{money(product.price)}</strong>
                            <s>{money(product.originalPrice)}</s>
                          </div>
                          <button
                            className="button button--small"
                            onClick={() => addToCart(product, product.colors[0].name, 1)}
                            data-testid={`quick-add-${product.id}`}
                            disabled={stockFor(product.id) <= 0}
                          >
                            {stockFor(product.id) <= 0 ? '暂时缺货' : '加入购物袋'}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'checkout' && (
          <section className="checkout-view">
            <button className="back-link" onClick={() => setTab('shop')}>
              ← 继续逛逛
            </button>
            <div className="section-heading">
              <div>
                <p className="eyebrow">确认订单</p>
                <h1>分三步，把订单确认好</h1>
              </div>
            </div>
            {cart.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state__icon">袋</span>
                <h3>购物袋是空的</h3>
                <p>先去挑几件喜欢的日常好物吧。</p>
                <button className="button button--primary" onClick={() => setTab('shop')}>
                  去逛逛
                </button>
              </div>
            ) : (
              <div className="checkout-layout">
                <form className="card checkout-form" onSubmit={submitOrder} data-testid="checkout-form">
                  <ol className="checkout-steps" aria-label="结算进度">
                    {[
                      ['1', '收货信息'],
                      ['2', '配送与优惠'],
                      ['3', '确认下单']
                    ].map(([number, label]) => {
                      const stepNumber = Number(number)
                      return (
                        <li
                          key={number}
                          className={`checkout-step ${checkoutStep === stepNumber ? 'is-current' : ''} ${checkoutStep > stepNumber ? 'is-done' : ''}`}
                          aria-current={checkoutStep === stepNumber ? 'step' : undefined}
                        >
                          <span>{number}</span>
                          {label}
                        </li>
                      )
                    })}
                  </ol>

                  {checkoutStep === 1 && (
                    <>
                      <div className="form-title">
                        <span>01</span>
                        收货信息
                      </div>
                      <div className="form-grid">
                        <label className="field">
                          <span>收货人</span>
                          <input
                            value={checkoutForm.name}
                            onChange={(event) => setCheckoutForm({ ...checkoutForm, name: event.target.value })}
                            aria-invalid={Boolean(checkoutErrors.name)}
                          />
                          {checkoutErrors.name && <small className="field__error" role="alert">{checkoutErrors.name}</small>}
                        </label>
                        <label className="field">
                          <span>手机号</span>
                          <input
                            value={checkoutForm.phone}
                            onChange={(event) => setCheckoutForm({ ...checkoutForm, phone: event.target.value })}
                            inputMode="numeric"
                            aria-invalid={Boolean(checkoutErrors.phone)}
                          />
                          {checkoutErrors.phone && <small className="field__error" role="alert">{checkoutErrors.phone}</small>}
                        </label>
                      </div>
                      <label className="field">
                        <span>收货地址</span>
                        <input
                          value={checkoutForm.address}
                          onChange={(event) => setCheckoutForm({ ...checkoutForm, address: event.target.value })}
                          aria-invalid={Boolean(checkoutErrors.address)}
                        />
                        {checkoutErrors.address && <small className="field__error" role="alert">{checkoutErrors.address}</small>}
                      </label>
                      <div className="checkout-actions">
                        <button
                          className="button button--primary button--full"
                          type="button"
                          onClick={goNextCheckout}
                          data-testid="checkout-next"
                        >
                          下一步：配送与优惠
                        </button>
                      </div>
                    </>
                  )}

                  {checkoutStep === 2 && (
                    <>
                      <div className="form-title">
                        <span>02</span>
                        配送、支付与优惠
                      </div>
                      <div className="form-grid">
                        <label className="field">
                          <span>配送方式</span>
                          <select
                            value={checkoutForm.delivery}
                            onChange={(event) => setCheckoutForm({ ...checkoutForm, delivery: event.target.value })}
                          >
                            <option value="standard">标准配送（2–4 天）</option>
                            <option value="express">次日配送</option>
                          </select>
                        </label>
                        <label className="field">
                          <span>支付方式</span>
                          <select
                            value={checkoutForm.payment}
                            onChange={(event) => setCheckoutForm({ ...checkoutForm, payment: event.target.value })}
                          >
                            <option value="online">在线支付（演示）</option>
                            <option value="cod">货到付款</option>
                          </select>
                        </label>
                      </div>
                      <div className="form-grid">
                        <label className="field">
                          <span>优惠码 1（可选）</span>
                          <input
                            value={checkoutForm.promo1}
                            onChange={(event) => setCheckoutForm({ ...checkoutForm, promo1: event.target.value })}
                            placeholder="输入 MUXU10"
                            aria-invalid={Boolean(checkoutErrors.promo1)}
                            data-testid="promo-input-1"
                          />
                          {checkoutForm.promo1 && promoReview.applied.includes(checkoutForm.promo1.trim().toUpperCase()) && (
                            <small className="field__hint">{PROMO_CODES[checkoutForm.promo1.trim().toUpperCase()]?.label} 已生效。</small>
                          )}
                          {checkoutErrors.promo1 && <small className="field__error" role="alert">{checkoutErrors.promo1}</small>}
                        </label>
                        <label className="field">
                          <span>优惠码 2（可选）</span>
                          <input
                            value={checkoutForm.promo2}
                            onChange={(event) => setCheckoutForm({ ...checkoutForm, promo2: event.target.value })}
                            placeholder="输入 MUXU20"
                            aria-invalid={Boolean(checkoutErrors.promo2)}
                            data-testid="promo-input-2"
                          />
                          {checkoutForm.promo2 && promoReview.applied.includes(checkoutForm.promo2.trim().toUpperCase()) && (
                            <small className="field__hint">{PROMO_CODES[checkoutForm.promo2.trim().toUpperCase()]?.label} 已生效。</small>
                          )}
                          {checkoutErrors.promo2 && <small className="field__error" role="alert">{checkoutErrors.promo2}</small>}
                        </label>
                      </div>
                      <p className="form-hint">优惠码最多叠加两张：MUXU10 立减 ¥10；MUXU20 需商品小计满 ¥299，立减 ¥20。</p>
                      <div className="checkout-actions">
                        <button className="button button--ghost" type="button" onClick={goBackCheckout} data-testid="checkout-back">
                          上一步
                        </button>
                        <button className="button button--primary" type="button" onClick={goNextCheckout} data-testid="checkout-next">
                          下一步：确认订单
                        </button>
                      </div>
                    </>
                  )}

                  {checkoutStep === 3 && (
                    <>
                      <div className="form-title">
                        <span>03</span>
                        确认订单
                      </div>
                      <dl className="checkout-review">
                        <div><dt>收货人</dt><dd>{checkoutForm.name} · {checkoutForm.phone}</dd></div>
                        <div><dt>收货地址</dt><dd>{checkoutForm.address}</dd></div>
                        <div><dt>配送方式</dt><dd>{checkoutForm.delivery === 'express' ? '次日配送' : '标准配送（2–4 天）'}</dd></div>
                        <div><dt>支付方式</dt><dd>{checkoutForm.payment === 'cod' ? '货到付款' : '在线支付（演示）'}</dd></div>
                        <div><dt>优惠码</dt><dd>{promoReview.applied.length > 0 ? promoReview.applied.join(' + ') : '未使用'}</dd></div>
                      </dl>
                      <label className="consent">
                        <input
                          type="checkbox"
                          checked={checkoutForm.consent}
                          onChange={(event) => setCheckoutForm({ ...checkoutForm, consent: event.target.checked })}
                        />
                        <span>我已阅读购买与配送须知，确认收货信息无误，并同意本演示不产生真实交易。</span>
                      </label>
                      {checkoutErrors.consent && <p className="field__error" role="alert">{checkoutErrors.consent}</p>}
                      {checkoutErrors.cart && <p className="form-error" role="alert">{checkoutErrors.cart}</p>}
                      <div className="checkout-actions">
                        <button className="button button--ghost" type="button" onClick={goBackCheckout} data-testid="checkout-back">
                          上一步
                        </button>
                        <button className="button button--primary" type="submit" data-testid="place-order">
                          提交订单
                        </button>
                      </div>
                    </>
                  )}
                </form>

                <aside className="card order-summary">
                  <p className="eyebrow">订单摘要</p>
                  <div className="summary-items">
                    {cart.map((item) => (
                      <div className="summary-item" key={`${item.productId}-${item.color}`}>
                        <span className="summary-item__art" style={{ background: `linear-gradient(145deg, ${item.art[0]}, ${item.art[1]})` }}>{item.glyph}</span>
                        <span>
                          <strong>{item.name}</strong>
                          <small>{item.color} · ×{item.qty}</small>
                        </span>
                        <span>{money(item.price * item.qty)}</span>
                      </div>
                    ))}
                  </div>
                  <dl className="summary-list">
                    <div><dt>商品小计</dt><dd>{money(subtotal)}</dd></div>
                    <div><dt>运费</dt><dd>{checkoutShipping === 0 ? '免运费' : money(checkoutShipping)}</dd></div>
                    <div><dt>优惠</dt><dd>{discount > 0 ? `−${money(discount)}` : '—'}</dd></div>
                    <div className="summary-list__total"><dt>应付</dt><dd>{money(total)}</dd></div>
                  </dl>
                  <p className="summary-note">满 ¥199 免运费；未满则运费 ¥12。演示环境不发起真实支付。</p>
                </aside>
              </div>
            )}
          </section>
        )}

        {tab === 'orders' && (
          <section className="orders-view">
            <div className="section-heading">
              <div>
                <p className="eyebrow">我的订单</p>
                <h1>已经带回家的好物</h1>
              </div>
              <button className="button button--primary" onClick={() => setTab('shop')}>
                继续逛逛
              </button>
            </div>
            {orders.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state__icon">单</span>
                <h3>还没有订单</h3>
                <p>选一件喜欢的好物，让日常慢一点。</p>
                <button className="button button--primary" onClick={() => setTab('shop')}>
                  去逛逛
                </button>
              </div>
            ) : (
              <div className="order-list">
                {orders.map((order) => (
                  <article className="order-card" key={order.id} data-testid="order-card">
                    <div className="order-card__head">
                      <div>
                        <span className="eyebrow">订单 {formatOrderDate(order.createdAt)}</span>
                        <h3 className="mono">{order.id}</h3>
                      </div>
                      <span className={`status ${order.status === '已完成' ? 'status--done' : order.status === '退货申请中' ? 'status--return' : ''}`} data-testid={`order-status-${order.id}`}>{order.status}</span>
                    </div>
                    <div className="order-card__items">
                      {order.items.map((item) => (
                        <div className="order-item" key={`${order.id}-${item.productId}-${item.color}`}>
                          <span className="summary-item__art" style={{ background: `linear-gradient(145deg, ${item.art[0]}, ${item.art[1]})` }}>{item.glyph}</span>
                          <span>
                            <strong>{item.name}</strong>
                            <small>{item.color} · ×{item.qty}</small>
                          </span>
                          <span>{money(item.price * item.qty)}</span>
                        </div>
                      ))}
                    </div>
                    {order.promoCodes?.length > 0 && (
                      <p className="order-card__promo">优惠码：{order.promoCodes.join(' + ')} · 已减 {money(order.discount)}</p>
                    )}
                    <ol className="order-timeline" aria-label="订单进度" data-testid={`order-timeline-${order.id}`}>
                      {orderTimeline(order).map((event, index) => (
                        <li key={`${order.id}-${index}`} className={index === orderTimeline(order).length - 1 ? 'is-current' : ''}>
                          <span>{event.status}</span>
                          <time>{formatDateTime(event.at)}</time>
                        </li>
                      ))}
                    </ol>
                    <div className="order-card__foot">
                      <span>收货人：{order.customer.name} · {order.customer.phone}</span>
                      <strong>实付 {money(order.total)}</strong>
                    </div>
                    <div className="order-card__actions">
                      {order.status === '已发货' && (
                        <button className="button button--small" onClick={() => confirmReceipt(order.id)} data-testid={`confirm-receipt-${order.id}`}>
                          确认收货
                        </button>
                      )}
                      {order.status === '已完成' && !order.returnRequest && (
                        <button className="button button--small button--ghost" onClick={() => openReturnModal(order.id)} data-testid={`return-request-${order.id}`}>
                          申请退货
                        </button>
                      )}
                      {order.returnRequest && (
                        <p className="return-note" data-testid={`return-note-${order.id}`}>
                          退货申请：{order.returnRequest.reason} · 提交于 {formatDateTime(order.returnRequest.requestedAt)}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {compareIds.length > 0 && (
        <div className="compare-bar" data-testid="compare-bar">
          <span>已选 {compareIds.length}/3 件对比</span>
          <div className="compare-bar__names">
            {compareProducts.map((product) => <span key={product.id}>{product.name}</span>)}
          </div>
          <div className="compare-bar__actions">
            <button className="button button--small button--ghost" onClick={() => setCompareIds([])} data-testid="compare-clear">
              清空
            </button>
            <button className="button button--small button--primary" onClick={() => setCompareOpen(true)} data-testid="compare-open">
              查看对比
            </button>
          </div>
        </div>
      )}

      <footer className="footer">
        <span>木序家居 · MUXU HOME</span>
        <span>全部商品、订单与人物均为虚构演示，不产生真实交易。</span>
      </footer>

      {toast && <div className="toast" role="status">{toast}</div>}

      {productModal && productModalProduct && (
        <Modal title="商品详情" onClose={() => setProductModal(null)} testId="product-modal">
          <div className="product-detail">
            <ProductArt product={productModalProduct} large />
            <div className="product-detail__body">
              <p className="eyebrow">{categoryById[productModalProduct.categoryId]?.name}</p>
              <h3>{productModalProduct.name}</h3>
              <p className="product-detail__subtitle">{productModalProduct.subtitle}</p>
              <div className="product-detail__price">
                <strong>{money(productModalProduct.price)}</strong>
                <s>{money(productModalProduct.originalPrice)}</s>
                <span>★ {productModalProduct.rating.toFixed(1)} · {productModalProduct.reviews} 条评价</span>
              </div>
              <p className={`stock-line ${stockFor(productModalProduct.id) <= 5 ? 'is-low' : ''}`} data-testid="modal-stock">
                {stockFor(productModalProduct.id) <= 0 ? '暂时缺货' : `库存 ${stockFor(productModalProduct.id)} 件`}
              </p>
              <div className="modal-tools">
                <button
                  className={`mini-toggle ${wishlist.includes(productModalProduct.id) ? 'is-active' : ''}`}
                  onClick={() => toggleWishlist(productModalProduct.id)}
                  aria-pressed={wishlist.includes(productModalProduct.id)}
                  data-testid="modal-wishlist-toggle"
                >
                  <span aria-hidden="true">{wishlist.includes(productModalProduct.id) ? '♥' : '♡'}</span>
                  {wishlist.includes(productModalProduct.id) ? '已收藏' : '加入心愿单'}
                </button>
                <button
                  className={`mini-toggle ${compareIds.includes(productModalProduct.id) ? 'is-active' : ''}`}
                  onClick={() => toggleCompare(productModalProduct.id)}
                  aria-pressed={compareIds.includes(productModalProduct.id)}
                  data-testid="modal-compare-toggle"
                >
                  <span aria-hidden="true">⇄</span>
                  {compareIds.includes(productModalProduct.id) ? '已加入对比' : '加入对比'}
                </button>
              </div>
              <p className="product-detail__desc">{productModalProduct.description}</p>
              <ul className="detail-list">
                {productModalProduct.details.map((detail) => <li key={detail}>{detail}</li>)}
              </ul>
              <div className="option-row">
                <span>颜色</span>
                <div className="swatch-row">
                  {productModalProduct.colors.map((color) => (
                    <button
                      key={color.name}
                      className={`swatch ${productModal.color === color.name ? 'is-active' : ''}`}
                      onClick={() => setProductModal({ ...productModal, color: color.name })}
                      aria-pressed={productModal.color === color.name}
                    >
                      <span style={{ background: color.hex }} />
                      {color.name}
                    </button>
                  ))}
                </div>
              </div>
              <label className="quantity-field">
                <span>数量</span>
                <input
                  type="number"
                  min="1"
                  max={Math.max(1, stockFor(productModalProduct.id))}
                  value={productModal.qty}
                  onChange={(event) => setProductModal({
                    ...productModal,
                    qty: Math.max(1, Math.min(Math.max(1, stockFor(productModalProduct.id)), Number(event.target.value) || 1))
                  })}
                />
              </label>
              <button
                className="button button--primary button--full"
                onClick={addFromModal}
                data-testid="modal-add-cart"
                disabled={stockFor(productModalProduct.id) <= 0}
              >
                {stockFor(productModalProduct.id) <= 0
                  ? '暂时缺货'
                  : `加入购物袋 · ${money(productModalProduct.price * productModal.qty)}`}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {cartOpen && (
        <Drawer onClose={() => setCartOpen(false)} testId="cart-drawer">
          <header className="drawer__head">
            <div>
              <p className="eyebrow">购物袋</p>
              <h2>{cartCount} 件好物</h2>
            </div>
            <button className="icon-button" onClick={() => setCartOpen(false)} aria-label="关闭购物车">
              ×
            </button>
          </header>
          {cart.length === 0 ? (
            <div className="drawer__empty">
              <span className="empty-state__icon">袋</span>
              <h3>购物袋还是空的</h3>
              <p>去挑一件能让日常变好的小物吧。</p>
              <button className="button button--primary" onClick={() => setCartOpen(false)}>
                继续逛逛
              </button>
            </div>
          ) : (
            <>
              <div className="cart-items">
                {cart.map((item, index) => (
                  <div className="cart-item" key={`${item.productId}-${item.color}`}>
                    <span className="summary-item__art" style={{ background: `linear-gradient(145deg, ${item.art[0]}, ${item.art[1]})` }}>{item.glyph}</span>
                    <div className="cart-item__info">
                      <strong>{item.name}</strong>
                      <small>{item.color} · {money(item.price)}</small>
                      <div className="qty-control">
                        <button onClick={() => updateCartQty(index, -1)} aria-label={`${item.name} 减少数量`} data-testid={`cart-minus-${index}`}>−</button>
                        <span>{item.qty}</span>
                        <button
                          onClick={() => updateCartQty(index, 1)}
                          aria-label={`${item.name} 增加数量`}
                          data-testid={`cart-plus-${index}`}
                          disabled={cart.filter((line) => line.productId === item.productId).reduce((sum, line) => sum + line.qty, 0) >= stockFor(item.productId)}
                        >
                          +
                        </button>
                        <button className="link-button" onClick={() => removeCartItem(index)}>移除</button>
                      </div>
                    </div>
                    <strong>{money(item.price * item.qty)}</strong>
                  </div>
                ))}
              </div>
              <div className="drawer__summary">
                <div><span>商品小计</span><strong>{money(subtotal)}</strong></div>
                <div><span>运费</span><strong>{cartShipping === 0 ? '免运费' : money(cartShipping)}</strong></div>
                <div className="drawer__total"><span>合计</span><strong>{money(subtotal + cartShipping)}</strong></div>
                <button className="button button--primary button--full" onClick={goCheckout} data-testid="cart-checkout">
                  去结算
                </button>
                <p className="muted-text">满 ¥199 免运费，优惠码在结算页使用。</p>
              </div>
            </>
          )}
        </Drawer>
      )}

      {successOrder && (
        <Modal title="订单已提交" onClose={() => closeSuccess('orders')} testId="order-success">
          <div className="success-body">
            <div className="success-mark" aria-hidden="true">✓</div>
            <p className="eyebrow">请保存订单号</p>
            <h3 className="mono success-code">{successOrder.id}</h3>
            <p>共 {successOrder.items.reduce((sum, item) => sum + item.qty, 0)} 件 · 实付 {money(successOrder.total)}</p>
            <p className="muted-text">这是一个演示订单，不会产生真实支付或发货。</p>
            <div className="modal-actions">
              <button className="button button--primary" onClick={() => closeSuccess('orders')} data-testid="success-view-orders">
                查看我的订单
              </button>
              <button className="button button--ghost" onClick={() => closeSuccess('shop')}>
                继续逛逛
              </button>
            </div>
          </div>
        </Modal>
      )}

      {wishlistOpen && (
        <Modal title="心愿单" onClose={() => setWishlistOpen(false)} testId="wishlist-modal">
          {wishlistProducts.length === 0 ? (
            <div className="empty-state empty-state--modal">
              <span className="empty-state__icon">♡</span>
              <h3>心愿单还是空的</h3>
              <p>在商品卡片上点心形，把喜欢的物品先留在这里。</p>
            </div>
          ) : (
            <div className="wishlist-list">
              {wishlistProducts.map((product) => (
                <div className="wishlist-item" key={product.id}>
                  <span className="summary-item__art" style={{ background: `linear-gradient(145deg, ${product.art[0]}, ${product.art[1]})` }}>{product.glyph}</span>
                  <div className="wishlist-item__info">
                    <strong>{product.name}</strong>
                    <small>{product.subtitle} · {money(product.price)} · {stockFor(product.id) <= 0 ? '暂时缺货' : `库存 ${stockFor(product.id)}`}</small>
                  </div>
                  <div className="wishlist-item__actions">
                    <button
                      className="button button--small"
                      onClick={() => addToCart(product, product.colors[0].name, 1)}
                      disabled={stockFor(product.id) <= 0}
                      data-testid={`wish-add-${product.id}`}
                    >
                      加入购物袋
                    </button>
                    <button
                      className="button button--small button--ghost"
                      onClick={() => toggleWishlist(product.id)}
                      data-testid={`wish-remove-${product.id}`}
                    >
                      移出
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {compareOpen && compareProducts.length > 0 && (
        <Modal title="商品对比" onClose={() => setCompareOpen(false)} testId="compare-modal">
          <div className="compare-scroll">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">对比项</th>
                  {compareProducts.map((product) => <th scope="col" key={product.id}>{product.name}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">价格</th>{compareProducts.map((product) => <td key={product.id}>{money(product.price)}</td>)}</tr>
                <tr><th scope="row">品类</th>{compareProducts.map((product) => <td key={product.id}>{categoryById[product.categoryId]?.name}</td>)}</tr>
                <tr><th scope="row">评分</th>{compareProducts.map((product) => <td key={product.id}>★ {product.rating.toFixed(1)}</td>)}</tr>
                <tr><th scope="row">库存</th>{compareProducts.map((product) => <td key={product.id}>{stockFor(product.id) <= 0 ? '暂时缺货' : `${stockFor(product.id)} 件`}</td>)}</tr>
                <tr><th scope="row">颜色</th>{compareProducts.map((product) => <td key={product.id}>{product.colors.map((color) => color.name).join(' / ')}</td>)}</tr>
                <tr><th scope="row">规格</th>{compareProducts.map((product) => <td key={product.id}>{product.details.slice(0, 2).join('；')}</td>)}</tr>
                <tr><th scope="row">评分数量</th>{compareProducts.map((product) => <td key={product.id}>{product.reviews} 条</td>)}</tr>
              </tbody>
            </table>
          </div>
        </Modal>
      )}

      {returnModal && (
        <Modal title="申请退货" onClose={() => setReturnModal(null)} testId="return-modal">
          <form className="return-form" onSubmit={submitReturn}>
            <p className="muted-text">提交后会进入“退货申请中”，本演示不会产生真实退款。</p>
            <label className="field">
              <span>退货原因</span>
              <textarea
                value={returnModal.reason}
                onChange={(event) => setReturnModal({ ...returnModal, reason: event.target.value, error: '' })}
                rows="4"
                placeholder="请说明原因（至少 5 个字）"
                data-testid="return-reason"
              />
            </label>
            {returnModal.error && <p className="field__error" role="alert">{returnModal.error}</p>}
            <div className="modal-actions">
              <button className="button button--primary" type="submit" data-testid="return-submit">提交退货申请</button>
              <button className="button button--ghost" type="button" onClick={() => setReturnModal(null)}>再想想</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
