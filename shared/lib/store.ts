// Demo-data access for the e-commerce pages. The json→Product assertion lives here, once;
// pages import the typed `products` array and the formatting helpers below.
import paymentsData from '../data/payments.json'
import productsData from '../data/products.json'
import ordersData from '../data/store-orders.json'
import { formatShortDate } from './date-format'
import { personById, type Person } from './people'
import type { PaymentProvider } from '@tabler/astro/lib/tokens'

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

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
export type PaymentStatus = 'paid' | 'unpaid' | 'refunded'
export type DeliveryMethod = 'standard' | 'express'

interface OrderRecord {
  id: string
  /** ISO date, e.g. "2026-06-02" */
  date: string
  /** 1-based id in people.json */
  customer: number
  status: OrderStatus
  payment: PaymentStatus
  payment_method: PaymentProvider
  delivery: DeliveryMethod
  discount?: number
  items: { product: number; quantity: number; variant: string }[]
}

export interface Order extends Omit<OrderRecord, 'customer' | 'items'> {
  customer: Person
  lines: CartLine[]
  /** number of units across all lines */
  units: number
  totals: OrderTotals
}

export interface StatusBadge {
  label: string
  color: string
}

export const orderStatuses: Record<OrderStatus, StatusBadge> = {
  pending: { label: 'Pending', color: 'yellow' },
  // Not "Paid": the payment has a badge of its own, and one word should not have two colors
  paid: { label: 'Processing', color: 'blue' },
  shipped: { label: 'Shipped', color: 'azure' },
  delivered: { label: 'Delivered', color: 'green' },
  cancelled: { label: 'Cancelled', color: 'secondary' },
  refunded: { label: 'Refunded', color: 'red' },
}

export const paymentStatuses: Record<PaymentStatus, StatusBadge> = {
  paid: { label: 'Paid', color: 'green' },
  unpaid: { label: 'Unpaid', color: 'yellow' },
  refunded: { label: 'Refunded', color: 'red' },
}

/** The brand name of a payment provider, for the accessible name of its logo. */
export function paymentProviderName(provider: PaymentProvider): string {
  return paymentsData.find((item) => item.logo === provider)?.name ?? provider
}

export const deliveryMethods: Record<DeliveryMethod, { label: string; fee: number; freeFrom: number }> = {
  standard: { label: 'Standard, 3–5 business days', fee: cartPricing.shippingFee, freeFrom: cartPricing.freeShippingFrom },
  express: { label: 'Express, next business day', fee: 14, freeFrom: Infinity },
}

function resolveOrder(record: OrderRecord): Order {
  const customer = personById(record.customer)
  if (customer === undefined) {
    throw new Error(`Order ${record.id}: expected a person with id ${record.customer}`)
  }
  const { customer: _customer, items, ...rest } = record
  const lines = items.map((item) => cartLine(item.product, item.variant, item.quantity))
  const delivery = deliveryMethods[record.delivery]
  return {
    ...rest,
    customer,
    lines,
    units: lines.reduce((sum, line) => sum + line.quantity, 0),
    totals: orderTotals(lines, { discount: record.discount ?? 0, shippingFee: delivery.fee, freeShippingFrom: delivery.freeFrom, taxRate: cartPricing.taxRate }),
  }
}

/** Shop orders, newest first, with the customer and the products resolved. */
export const orders: Order[] = (ordersData as OrderRecord[]).map(resolveOrder)

export function orderById(id: string): Order | undefined {
  return orders.find((order) => order.id === id)
}

/** Formats an ISO date as "Jun 2, 2026". */
export function formatOrderDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`)
  return `${formatShortDate(parsed).split(' ').reverse().join(' ')}, ${parsed.getUTCFullYear()}`
}

/** Where the demo orders ship to; the checkout form starts with the same values. */
export const shippingAddress = { street: '2118 Thornridge Circle', city: 'Denver', postalCode: '80202', country: 'United States' } as const

export interface Customer {
  person: Person
  /** number of orders placed, whatever their status */
  orders: number
  /** total of the orders that count as revenue */
  spent: number
  /** ISO date of the newest order */
  lastOrder: string
}

/** Revenue follows the payment, not the order status: only `paid` counts, a refund sets the payment to `refunded`. */
const isRevenue = (order: Order): boolean => order.payment === 'paid'

/** One entry per person who ordered, biggest spender first. */
export function customersFrom(list: readonly Order[]): Customer[] {
  const byPerson = new Map<Person, Customer>()
  for (const order of list) {
    const customer = byPerson.get(order.customer) ?? { person: order.customer, orders: 0, spent: 0, lastOrder: order.date }
    customer.orders += 1
    customer.spent += isRevenue(order) ? order.totals.total : 0
    customer.lastOrder = order.date > customer.lastOrder ? order.date : customer.lastOrder
    byPerson.set(order.customer, customer)
  }
  return [...byPerson.values()].sort((a, b) => b.spent - a.spent)
}

export const customers = customersFrom(orders)

export interface SalesSummary {
  revenue: number
  /** orders that count as revenue */
  orders: number
  averageOrderValue: number
}

export function salesSummary(list: readonly Order[]): SalesSummary {
  const paid = list.filter(isRevenue)
  const revenue = paid.reduce((sum, order) => sum + order.totals.total, 0)
  return { revenue, orders: paid.length, averageOrderValue: paid.length === 0 ? 0 : revenue / paid.length }
}

export interface ProductSales {
  product: Product
  units: number
  /** units times the list price, before order-level discount, shipping and tax */
  revenue: number
}

/** Best-selling products of the paid orders, highest revenue first. */
export function topProducts(list: readonly Order[], limit = 5): ProductSales[] {
  const byId = new Map<number, ProductSales>()
  for (const line of list.filter(isRevenue).flatMap((order) => order.lines)) {
    const sales = byId.get(line.id) ?? { product: productById(line.id) ?? line, units: 0, revenue: 0 }
    sales.units += line.quantity
    sales.revenue += line.price * line.quantity
    byId.set(line.id, sales)
  }
  return [...byId.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit)
}

export interface CountrySales {
  country: string
  /** lowercase ISO code, as the flag classes use it */
  code: string
  orders: number
  revenue: number
  /** part of the whole revenue, 0–100 */
  share: number
}

/** Revenue of the paid orders grouped by the customer's country, highest first. */
export function salesByCountry(list: readonly Order[]): CountrySales[] {
  const paid = list.filter(isRevenue)
  const total = paid.reduce((sum, order) => sum + order.totals.total, 0)
  const byCode = new Map<string, CountrySales>()
  for (const order of paid) {
    const code = (order.customer.country_code ?? '').toLowerCase()
    const sales = byCode.get(code) ?? { country: order.customer.country ?? code, code, orders: 0, revenue: 0, share: 0 }
    sales.orders += 1
    sales.revenue += order.totals.total
    byCode.set(code, sales)
  }
  return [...byCode.values()].map((sales) => ({ ...sales, share: total === 0 ? 0 : (sales.revenue / total) * 100 })).sort((a, b) => b.revenue - a.revenue)
}

const DAY = 24 * 60 * 60 * 1000

/** Revenue of the paid orders for every day between the oldest and the newest order, oldest first. */
export function revenueByDay(list: readonly Order[]): { date: string; revenue: number }[] {
  const dates = list.map((order) => order.date).sort()
  const first = dates[0]
  const last = dates[dates.length - 1]
  if (first === undefined || last === undefined) {
    return []
  }
  const days: { date: string; revenue: number }[] = []
  for (let time = Date.parse(`${first}T00:00:00Z`); time <= Date.parse(`${last}T00:00:00Z`); time += DAY) {
    const date = new Date(time).toISOString().slice(0, 10)
    days.push({ date, revenue: list.filter((order) => order.date === date && isRevenue(order)).reduce((sum, order) => sum + order.totals.total, 0) })
  }
  return days
}
