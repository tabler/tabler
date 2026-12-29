import { describe, expect, it } from 'vitest'
import {
  alerts,
  APPROVAL_THRESHOLD,
  billingEntities,
  deliveries,
  flowPeriods,
  formatEta,
  formatMovementDate,
  formatQuantity,
  mostOrdered,
  movements,
  needsReorder,
  stock,
  stockStatus,
  stockValue,
  isOnShift,
  needsApproval,
  nextOrderId,
  onShiftNow,
  orderTotals,
  shippingRates,
  staff,
  suggestedQuantity,
  suppliers,
  totalUnits,
  zones,
  zoneUsage,
} from './warehouse'

describe('stock', () => {
  it('lists each product once', () => {
    expect(new Set(stock.map((item) => item.product.id)).size).toBe(stock.length)
  })

  it('never reserves more than is on hand', () => {
    for (const item of stock) {
      expect(item.reserved).toBeLessThanOrEqual(item.on_hand)
    }
  })

  it('keeps every zone within its capacity', () => {
    for (const zone of zones) {
      expect(zone.used).toBeLessThanOrEqual(zone.capacity)
    }
  })
})

describe('stockStatus', () => {
  it('flags empty, low and healthy stock', () => {
    expect(stockStatus(0, 10)).toBe('out')
    expect(stockStatus(10, 10)).toBe('low')
    expect(stockStatus(11, 10)).toBe('in-stock')
  })
})

describe('needsReorder', () => {
  it('puts the emptiest items first and skips healthy ones', () => {
    const list = needsReorder(stock)
    expect(list.length).toBeGreaterThan(0)
    expect(list.every((item) => item.status !== 'in-stock')).toBe(true)
    expect(list[0]?.on_hand).toBe(Math.min(...list.map((item) => item.on_hand)))
  })
})

describe('totals', () => {
  it('sums units and value', () => {
    expect(totalUnits([{ on_hand: 2 }, { on_hand: 3 }])).toBe(5)
    expect(stockValue([{ on_hand: 2, unit_cost: 1.5 }])).toBe(3)
  })

  it('rounds zone usage to a whole percent', () => {
    expect(zoneUsage({ used: 1, capacity: 3 })).toBe(33)
  })
})

describe('movements and deliveries', () => {
  it('resolves every product and operator', () => {
    expect(movements.length).toBeGreaterThan(0)
    expect(deliveries.length).toBeGreaterThan(0)
    for (const movement of movements) {
      expect(movement.product.name).toBeTruthy()
      expect(movement.operator.full_name).toBeTruthy()
    }
  })

  it('shows receipts as positive and shipments as negative', () => {
    for (const movement of movements) {
      if (movement.type === 'receipt') expect(movement.quantity).toBeGreaterThan(0)
      if (movement.type === 'shipment') expect(movement.quantity).toBeLessThan(0)
    }
  })
})

describe('formatting', () => {
  it('formats dates in UTC', () => {
    expect(formatMovementDate('2026-06-02 15:42')).toBe('2 Jun, 15:42')
    expect(formatEta('2026-06-04')).toBe('4 Jun')
  })

  it('signs quantities', () => {
    expect(formatQuantity(60)).toBe('+60')
    expect(formatQuantity(-3)).toBe('−3')
    expect(formatQuantity(0)).toBe('0')
  })
})

describe('mostOrdered', () => {
  it('lists the products with the most units first', () => {
    const list = mostOrdered()
    expect(list.length).toBeGreaterThan(0)
    for (let i = 1; i < list.length; i++) {
      expect(list[i - 1]?.units).toBeGreaterThanOrEqual(list[i]?.units ?? 0)
    }
  })

  it('respects the limit and joins the stock of each product', () => {
    const list = mostOrdered(undefined, undefined, 3)
    expect(list.length).toBeLessThanOrEqual(3)
    for (const entry of list) {
      expect(entry.stock?.product.id).toBe(entry.product.id)
    }
  })
})

describe('staff', () => {
  it('knows who is at work, also on a night shift', () => {
    expect(isOnShift({ shift_start: '08:00', shift_end: '16:00' }, '15:45')).toBe(true)
    expect(isOnShift({ shift_start: '08:00', shift_end: '16:00' }, '16:00')).toBe(false)
    expect(isOnShift({ shift_start: '22:00', shift_end: '06:00' }, '23:30')).toBe(true)
    expect(isOnShift({ shift_start: '22:00', shift_end: '06:00' }, '05:59')).toBe(true)
    expect(isOnShift({ shift_start: '22:00', shift_end: '06:00' }, '12:00')).toBe(false)
  })

  it('lists only people on shift and leaves some out', () => {
    const present = onShiftNow()
    expect(present.length).toBeGreaterThan(0)
    expect(present.length).toBeLessThan(staff.length)
  })

  it('resolves every person and zone', () => {
    for (const member of staff) {
      expect(member.person.full_name).toBeTruthy()
      expect(member.zone).toMatch(/^Zone /)
    }
  })
})

describe('alerts', () => {
  it('has unique ids and lists the newest first', () => {
    expect(new Set(alerts.map((alert) => alert.id)).size).toBe(alerts.length)
    for (let i = 1; i < alerts.length; i++) {
      expect((alerts[i - 1]?.date ?? '') >= (alerts[i]?.date ?? '')).toBe(true)
    }
  })
})

describe('flowPeriods', () => {
  it('keeps every series as long as its categories', () => {
    for (const period of flowPeriods) {
      expect(period.received).toHaveLength(period.categories.length)
      expect(period.shipped).toHaveLength(period.categories.length)
    }
  })

  it('ends the 30-day range with the 8-day range', () => {
    const [short, long] = flowPeriods
    expect(long?.received.slice(-8)).toEqual(short?.received)
    expect(long?.categories).toHaveLength(30)
  })
})

describe('purchase order helpers', () => {
  it('sums lines, shipping and tax in cents', () => {
    const totals = orderTotals(
      [
        { quantity: 10, unitCost: 6.2 },
        { quantity: 3, unitCost: 21.5 },
      ],
      15,
      8,
    )
    expect(totals.subtotal).toBe(126.5)
    expect(totals.tax).toBe(11.32)
    expect(totals.total).toBe(152.82)
  })

  it('taxes every billing entity', () => {
    billingEntities.forEach((entity) => expect(entity.taxRate).toBeGreaterThan(0))
  })

  it('charges more to ship an urgent order', () => {
    expect(shippingRates.urgent).toBeGreaterThan(shippingRates.standard)
  })

  it('returns zeros for an empty order', () => {
    expect(orderTotals([], 0, 23)).toEqual({ subtotal: 0, tax: 0, shipping: 0, total: 0 })
  })

  it('asks for approval only above the threshold', () => {
    expect(needsApproval(APPROVAL_THRESHOLD)).toBe(false)
    expect(needsApproval(APPROVAL_THRESHOLD + 0.01)).toBe(true)
  })

  it('suggests whole tens that restore twice the reorder point', () => {
    expect(suggestedQuantity({ on_hand: 12, reorder_point: 20 })).toBe(30)
    expect(suggestedQuantity({ on_hand: 0, reorder_point: 15 })).toBe(30)
    expect(suggestedQuantity({ on_hand: 90, reorder_point: 20 })).toBe(10)
  })

  it('numbers the next PO after the highest existing one', () => {
    expect(nextOrderId([{ id: 'PO-3312' }, { id: 'PO-3321' }, { id: 'PO-3300' }])).toBe('PO-3322')
    expect(nextOrderId([])).toBe('PO-1')
  })

  it('knows every supplier that has a delivery', () => {
    const names = new Set(suppliers.map((supplier) => supplier.name))
    deliveries.forEach((delivery) => expect(names.has(delivery.supplier)).toBe(true))
  })
})
