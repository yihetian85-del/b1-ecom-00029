import currentUser from './data/current-user.json'
import categoriesData from './data/categories.json'
import productsData from './data/products.json'
import promoCodes from './data/promo-codes.json'
import seedOrdersData from './data/orders.seed.json'

export const CURRENT_USER = currentUser
export const categories = categoriesData
export const products = productsData
export const PROMO_CODES = promoCodes
export const seedOrders = seedOrdersData

export const productById = Object.fromEntries(products.map((product) => [product.id, product]))
export const categoryById = Object.fromEntries(categories.map((category) => [category.id, category]))

export const defaultCart = []

export const shippingThreshold = 199
export const flatShipping = 12

export function shippingFor(subtotal) {
  return subtotal >= shippingThreshold ? 0 : flatShipping
}

export function money(value) {
  return `¥${Number(value).toFixed(0)}`
}
