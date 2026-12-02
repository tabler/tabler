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
