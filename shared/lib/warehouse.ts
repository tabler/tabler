// Demo-data access for the warehouse pages. The json→type assertions live here, once.
import charts from '../data/charts.json'
import warehouseData from '../data/warehouse.json'
import { personById, type Person } from './people'
import { orders, productById, topProducts, type Order, type Product } from './store'
import { formatShortDate } from './date-format'

export type MovementType = 'receipt' | 'shipment' | 'transfer' | 'adjustment'
export type DeliveryStatus = 'expected' | 'in-transit' | 'delayed' | 'received'
export type StockStatus = 'in-stock' | 'low' | 'out'
export type AlertSeverity = 'danger' | 'warning' | 'info'
export type AlertType = 'out-of-stock' | 'late-delivery' | 'discrepancy' | 'damage' | 'capacity' | 'count-due'

interface StockRecord {
  product_id: number
  location: string
  zone: string
  on_hand: number
  reserved: number
  reorder_point: number
  unit_cost: number
}

interface MovementRecord {
  id: string
  /** "YYYY-MM-DD HH:MM", UTC */
  date: string
  type: MovementType
  product_id: number
  /** signed: positive adds to the warehouse or the target bin, negative takes away */
  quantity: number
  from: string
  to: string
  reference: string
  operator: number
}

interface DeliveryRecord {
  id: string
  supplier: string
  /** ISO date */
  eta: string
  status: DeliveryStatus
  product_id: number
  quantity: number
}

interface StaffRecord {
  person_id: number
  role: string
  zone: string
  /** "HH:MM"; a shift that ends before it starts runs overnight */
  shift_start: string
  shift_end: string
}

interface AlertRecord {
  id: string
  type: AlertType
  severity: AlertSeverity
  title: string
  description: string
  /** "YYYY-MM-DD HH:MM", UTC */
  date: string
  product_id?: number
}

export interface Zone {
  id: string
  name: string
  used: number
  capacity: number
  color: string
}

export interface StockItem extends Omit<StockRecord, 'product_id'> {
  product: Product
  available: number
  status: StockStatus
}

export interface Movement extends Omit<MovementRecord, 'product_id' | 'operator'> {
  product: Product
  operator: Person
}

export interface Delivery extends Omit<DeliveryRecord, 'product_id'> {
  product: Product
}

export interface StaffMember extends Omit<StaffRecord, 'person_id' | 'zone'> {
  person: Person
  zone: string
}

export interface WarehouseAlert extends Omit<AlertRecord, 'product_id'> {
  product?: Product
}

export interface StatusBadge {
  label: string
  color: string
}

function requireProduct(id: number): Product {
  const product = productById(id)
  if (product === undefined) {
    throw new Error(`Expected a product with id ${id}`)
  }
  return product
}

export function stockStatus(onHand: number, reorderPoint: number): StockStatus {
  if (onHand <= 0) {
    return 'out'
  }
  return onHand <= reorderPoint ? 'low' : 'in-stock'
}

export const stockStatuses: Record<StockStatus, StatusBadge> = {
  'in-stock': { label: 'In stock', color: 'green' },
  'low': { label: 'Low stock', color: 'orange' },
  'out': { label: 'Out of stock', color: 'red' },
}

export const movementTypes: Record<MovementType, StatusBadge & { icon: string }> = {
  receipt: { label: 'Receipt', color: 'green', icon: 'arrow-down-left' },
  shipment: { label: 'Shipment', color: 'azure', icon: 'arrow-up-right' },
  transfer: { label: 'Transfer', color: 'purple', icon: 'arrows-exchange' },
  adjustment: { label: 'Adjustment', color: 'orange', icon: 'adjustments' },
}

export const deliveryStatuses: Record<DeliveryStatus, StatusBadge> = {
  'expected': { label: 'Expected', color: 'secondary' },
  'in-transit': { label: 'In transit', color: 'azure' },
  'delayed': { label: 'Delayed', color: 'red' },
  'received': { label: 'Received', color: 'green' },
}

export const zones = warehouseData.zones as Zone[]

export const stock: StockItem[] = (warehouseData.stock as StockRecord[]).map(({ product_id, ...record }) => ({
  ...record,
  product: requireProduct(product_id),
  available: Math.max(record.on_hand - record.reserved, 0),
  status: stockStatus(record.on_hand, record.reorder_point),
}))

export const movements: Movement[] = (warehouseData.movements as MovementRecord[]).map(({ product_id, operator, ...record }) => {
  const person = personById(operator)
  if (person === undefined) {
    throw new Error(`Expected a person with id ${operator}`)
  }
  return { ...record, product: requireProduct(product_id), operator: person }
})

export const deliveries: Delivery[] = (warehouseData.deliveries as DeliveryRecord[]).map(({ product_id, ...record }) => ({
  ...record,
  product: requireProduct(product_id),
}))

/** Whole units on the shelves across all SKUs. */
export function totalUnits(items: readonly Pick<StockItem, 'on_hand'>[]): number {
  return items.reduce((sum, item) => sum + item.on_hand, 0)
}

/** Value of the stock at unit cost. */
export function stockValue(items: readonly Pick<StockItem, 'on_hand' | 'unit_cost'>[]): number {
  return items.reduce((sum, item) => sum + item.on_hand * item.unit_cost, 0)
}

/** Items that need a reorder: out of stock first, then the lowest stock. */
export function needsReorder(items: readonly StockItem[]): StockItem[] {
  return items.filter((item) => item.status !== 'in-stock').sort((a, b) => a.on_hand - b.on_hand)
}

/** Percent of a zone's capacity in use, rounded. */
export function zoneUsage(zone: Pick<Zone, 'used' | 'capacity'>): number {
  return Math.round((zone.used / zone.capacity) * 100)
}

/** "2026-06-02 15:42" → "2 Jun, 15:42". */
export function formatMovementDate(date: string): string {
  const [day = '', time = ''] = date.split(' ')
  return `${formatShortDate(new Date(`${day}T00:00:00Z`))}, ${time}`
}

/** "2026-06-04" → "4 Jun". */
export function formatEta(date: string): string {
  return formatShortDate(new Date(`${date}T00:00:00Z`))
}

/** Signed quantity as written in a list: "+60", "−3". */
export function formatQuantity(value: number): string {
  return value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0'
}

export interface OrderedProduct {
  product: Product
  /** units customers ordered in the paid orders */
  units: number
  stock: StockItem | undefined
}

/** Products customers ordered the most, by units, with the stock that backs them. */
export function mostOrdered(list: readonly Order[] = orders, items: readonly StockItem[] = stock, limit = 5): OrderedProduct[] {
  return topProducts(list, Infinity)
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
    .slice(0, limit)
    .map(({ product, units }) => ({ product, units, stock: items.find((item) => item.product.id === product.id) }))
}

export const alertSeverities: Record<AlertSeverity, StatusBadge> = {
  danger: { label: 'Critical', color: 'red' },
  warning: { label: 'Warning', color: 'orange' },
  info: { label: 'Info', color: 'azure' },
}

export const alertTypes: Record<AlertType, { icon: string }> = {
  'out-of-stock': { icon: 'package-off' },
  'late-delivery': { icon: 'truck-off' },
  'discrepancy': { icon: 'arrows-diff' },
  'damage': { icon: 'alert-triangle' },
  'capacity': { icon: 'building-warehouse' },
  'count-due': { icon: 'clipboard-check' },
}

/** The moment the demo treats as "now": the same afternoon as the newest movement. */
export const DEMO_NOW = '15:45'

/** Whether a "HH:MM" moment falls inside the shift; a shift that ends before it starts runs past midnight. */
export function isOnShift(member: Pick<StaffMember, 'shift_start' | 'shift_end'>, now: string = DEMO_NOW): boolean {
  const { shift_start: start, shift_end: end } = member
  return start <= end ? now >= start && now < end : now >= start || now < end
}

export const staff: StaffMember[] = (warehouseData.staff as StaffRecord[]).map(({ person_id, zone, ...record }) => {
  const person = personById(person_id)
  if (person === undefined) {
    throw new Error(`Expected a person with id ${person_id}`)
  }
  return { ...record, person, zone: (zones.find((entry) => entry.id === zone)?.name ?? zone).split(' – ')[0] ?? zone }
})

/** People who are at work at the given moment. */
export function onShiftNow(members: readonly StaffMember[] = staff, now: string = DEMO_NOW): StaffMember[] {
  return members.filter((member) => isOnShift(member, now))
}

export const alertDetails: Record<AlertType, { action: string; href: string }> = {
  'out-of-stock': { action: 'Go to stock levels', href: './warehouse-stock.html' },
  'late-delivery': { action: 'Go to deliveries', href: './warehouse-deliveries.html' },
  'discrepancy': { action: 'See movements', href: './warehouse-movements.html' },
  'damage': { action: 'See movements', href: './warehouse-movements.html' },
  'capacity': { action: 'Go to stock levels', href: './warehouse-stock.html' },
  'count-due': { action: 'Go to stock levels', href: './warehouse-stock.html' },
}

export const alerts: WarehouseAlert[] = (warehouseData.alerts as AlertRecord[]).map(({ product_id, ...record }) => {
  const product = product_id === undefined ? undefined : requireProduct(product_id)
  return product === undefined ? record : { ...record, product }
})

export interface FlowPeriod {
  key: string
  label: string
  subtitle: string
  categories: string[]
  received: number[]
  shipped: number[]
}

function chartDay(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

const lastEight = charts['warehouse-flow']
const lastEightReceived = lastEight.series[0]?.data ?? []
const lastEightShipped = lastEight.series[1]?.data ?? []

/** Days May 4 – May 25 are generated; the last eight days are the ones the chart shows by default. */
const earlierDays = Array.from({ length: 22 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 4, 4 + index))
  const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6
  return {
    label: chartDay(date),
    received: index % 3 === 1 ? 60 + ((index * 37) % 150) : 0,
    shipped: weekend ? 20 + ((index * 7) % 25) : 70 + ((index * 13) % 40),
  }
})

/** The ranges of the goods flow chart; "8d" matches the `warehouse-flow` entry of charts.json. */
export const flowPeriods: FlowPeriod[] = [
  {
    key: '8d',
    label: 'Last 8 days',
    subtitle: 'Units received and shipped per day, May 26 – Jun 2, 2026',
    categories: lastEight.categories,
    received: lastEightReceived,
    shipped: lastEightShipped,
  },
  {
    key: '30d',
    label: 'Last 30 days',
    subtitle: 'Units received and shipped per day, May 4 – Jun 2, 2026',
    categories: [...earlierDays.map((day) => day.label), ...lastEight.categories],
    received: [...earlierDays.map((day) => day.received), ...lastEightReceived],
    shipped: [...earlierDays.map((day) => day.shipped), ...lastEightShipped],
  },
  {
    key: 'year',
    label: 'This year',
    subtitle: 'Units received and shipped per month, Jan 1 – Jun 2, 2026',
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    received: [1850, 1720, 2010, 1940, 2260, 134],
    shipped: [1620, 1580, 1790, 1860, 1975, 88],
  },
]

export type PaymentTerms = 'prepaid' | 'net-14' | 'net-30' | 'net-45'
export type Currency = 'USD' | 'EUR' | 'GBP'

export interface Supplier {
  id: string
  name: string
  contact: string
  email: string
  lead_days: number
  payment_terms: PaymentTerms
  currency: Currency
}

export const suppliers = warehouseData.suppliers as Supplier[]

export const paymentTerms: Record<PaymentTerms, string> = {
  'prepaid': 'Prepaid',
  'net-14': 'Net 14 days',
  'net-30': 'Net 30 days',
  'net-45': 'Net 45 days',
}

export const currencies: readonly Currency[] = ['USD', 'EUR', 'GBP']

export const APPROVAL_THRESHOLD = 1000

export interface OrderLine {
  quantity: number
  unitCost: number
}

export interface OrderTotals {
  subtotal: number
  tax: number
  shipping: number
  total: number
}

/** Rounds to cents so the totals match what an input shows. */
function roundCents(value: number): number {
  return Math.round(value * 100) / 100
}

export function orderTotals(lines: readonly OrderLine[], shipping: number, taxRate: number): OrderTotals {
  const subtotal = roundCents(lines.reduce((sum, line) => sum + line.quantity * line.unitCost, 0))
  const tax = roundCents(((subtotal + shipping) * taxRate) / 100)
  const total = roundCents(subtotal + shipping + tax)
  return { subtotal, tax, shipping, total }
}

export const shippingRates = { standard: 15, urgent: 35 } as const

export type OrderPriority = keyof typeof shippingRates

export const costCenters = ['Operations', 'Procurement', 'Retail', 'Maintenance'] as const

export const billingEntities = [
  { name: 'Northgate Logistics Ltd.', taxRate: 20 },
  { name: 'Northgate Retail GmbH', taxRate: 19 },
] as const

export function needsApproval(total: number): boolean {
  return total > APPROVAL_THRESHOLD
}

/** Enough units to bring a SKU back to twice its reorder point, in whole tens. */
export function suggestedQuantity(item: Pick<StockItem, 'on_hand' | 'reorder_point'>): number {
  const missing = Math.max(item.reorder_point * 2 - item.on_hand, 0)
  return Math.max(Math.ceil(missing / 10) * 10, 10)
}

/** The PO number that follows the highest one already in the list. */
export function nextOrderId(list: readonly Pick<Delivery, 'id'>[] = deliveries): string {
  const highest = list.reduce((max, entry) => Math.max(max, Number(entry.id.replace(/\D/g, ''))), 0)
  return `PO-${highest + 1}`
}
