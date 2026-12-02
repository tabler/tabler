// Demo-data access for the e-commerce pages. The json→Product assertion lives here, once;
// pages import the typed `products` array and the formatting helpers below.
import productsData from '../data/products.json'

export type ProductStatus = 'active' | 'draft' | 'archived'

export interface Product {
  id: number
  sku: string
  image: string
  name: string
  category: string
  price: number
  /** price before the discount; absent when the product is not on sale */
  old_price?: number
  rating: number
  reviews: number
  stock: number
  status: ProductStatus
  /** Tabler color names, e.g. "red" */
  colors: string[]
  sizes?: string[]
}

export const products = productsData as Product[]

/** Products at or below this stock count as "low stock". */
export const LOW_STOCK_THRESHOLD = 5

export function productById(id: number): Product | undefined {
  return products.find((product) => product.id === id)
}

/** Formats a number as US dollars with two decimals, e.g. 1299 -> "$1,299.00". */
export function formatPrice(value: number): string {
  const [whole = '0', cents = '00'] = Math.abs(value).toFixed(2).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${value < 0 ? '−' : ''}$${grouped}.${cents}`
}

/** Whole-percent discount between the old and the current price; 0 when there is none. */
export function discountPercent(product: Pick<Product, 'price' | 'old_price'>): number {
  if (product.old_price === undefined || product.old_price <= product.price) {
    return 0
  }
  return Math.round((1 - product.price / product.old_price) * 100)
}

export type StockLevel = 'in-stock' | 'low-stock' | 'out-of-stock'

export function stockLevel(stock: number): StockLevel {
  if (stock <= 0) {
    return 'out-of-stock'
  }
  return stock <= LOW_STOCK_THRESHOLD ? 'low-stock' : 'in-stock'
}

/** Category names in alphabetical order, each one once. */
export function productCategories(items: readonly Pick<Product, 'category'>[]): string[] {
  return [...new Set(items.map((item) => item.category))].sort((a, b) => a.localeCompare(b))
}

export interface CartLine extends Product {
  /** the chosen variant, as shown under the product name */
  variant: string
  quantity: number
}

function cartLine(id: number, variant: string, quantity: number): CartLine {
  const product = productById(id)
  if (product === undefined) {
    throw new Error(`Expected a product with id ${id}`)
  }
  return { ...product, variant, quantity }
}

/** The demo cart, shared by the cart, checkout and order pages. Fixed, so the totals never move between builds. */
export const cartLines: CartLine[] = [cartLine(2, 'Black, one size', 1), cartLine(3, 'Gold, 2-pack', 2), cartLine(6, 'Natural wood', 1), cartLine(9, 'Set of 4', 4)]

export interface OrderTotalsOptions {
  /** flat discount taken off the subtotal */
  discount?: number
  /** standard shipping fee, waived from `freeShippingFrom` */
  shippingFee?: number
  freeShippingFrom?: number
  /** e.g. 0.08 for 8% */
  taxRate?: number
}

export interface OrderTotals {
  subtotal: number
  discount: number
  shipping: number
  tax: number
  total: number
}

/** Sums the lines, then applies the discount, shipping and tax in that order. */
export function orderTotals(lines: readonly Pick<CartLine, 'price' | 'quantity'>[], options: OrderTotalsOptions = {}): OrderTotals {
  const { discount = 0, shippingFee = 0, freeShippingFrom = Infinity, taxRate = 0 } = options
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
  const discounted = subtotal - discount
  const shipping = discounted >= freeShippingFrom ? 0 : shippingFee
  const tax = discounted * taxRate
  return { subtotal, discount, shipping, tax, total: discounted + shipping + tax }
}

/** The pricing rules of the demo shop. */
export const cartPricing = { discount: 20, promoCode: 'SPRING20', shippingFee: 9, freeShippingFrom: 150, taxRate: 0.08 } as const

export const cartTotals = orderTotals(cartLines, cartPricing)
