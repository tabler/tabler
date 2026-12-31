import { describe, expect, it } from 'vitest'
import charts from '../data/charts.json'
import { cartLines, cartTotals, customers, customersFrom, discountPercent, formatOrderDate, formatPrice, orderById, orders, orderTotals, paymentProviderName, productById, productCategories, products, revenueByDay, salesByCountry, salesSummary, stockLevel, topProducts } from './store'

describe('products', () => {
  it('has unique ids and skus', () => {
    expect(new Set(products.map((product) => product.id)).size).toBe(products.length)
    expect(new Set(products.map((product) => product.sku)).size).toBe(products.length)
  })

  it('never lists an old price at or below the current one', () => {
    for (const product of products) {
      if (product.old_price !== undefined) {
        expect(product.old_price).toBeGreaterThan(product.price)
      }
    }
  })
})

describe('productById', () => {
  it('finds a product by its id', () => {
    expect(productById(1)?.id).toBe(1)
  })

  it('returns undefined for an unknown id', () => {
    expect(productById(9999)).toBeUndefined()
  })
})

describe('paymentProviderName', () => {
  it('returns the brand name, not the logo key', () => {
    expect(paymentProviderName('americanexpress')).toBe('American Express')
    expect(paymentProviderName('applepay')).toBe('Apple Pay')
  })
})

describe('formatPrice', () => {
  it('keeps two decimals', () => {
    expect(formatPrice(12.5)).toBe('$12.50')
    expect(formatPrice(0)).toBe('$0.00')
  })

  it('groups thousands', () => {
    expect(formatPrice(1299)).toBe('$1,299.00')
    expect(formatPrice(1234567.891)).toBe('$1,234,567.89')
  })

  it('puts the minus sign before the currency', () => {
    expect(formatPrice(-20)).toBe('−$20.00')
  })
})

describe('discountPercent', () => {
  it('rounds to a whole percent', () => {
    expect(discountPercent({ price: 49, old_price: 65 })).toBe(25)
  })

  it('is 0 without a higher old price', () => {
    expect(discountPercent({ price: 49 })).toBe(0)
    expect(discountPercent({ price: 49, old_price: 49 })).toBe(0)
  })
})

describe('stockLevel', () => {
  it('maps a stock count to a level', () => {
    expect(stockLevel(0)).toBe('out-of-stock')
    expect(stockLevel(5)).toBe('low-stock')
    expect(stockLevel(6)).toBe('in-stock')
  })
})

describe('productCategories', () => {
  it('lists each category once, sorted', () => {
    expect(productCategories([{ category: 'Home' }, { category: 'Accessories' }, { category: 'Home' }])).toEqual(['Accessories', 'Home'])
  })
})

describe('orderTotals', () => {
  const lines = [
    { price: 50, quantity: 2 },
    { price: 25, quantity: 1 },
  ]

  it('sums the lines when there are no options', () => {
    expect(orderTotals(lines)).toEqual({ subtotal: 125, discount: 0, shipping: 0, tax: 0, total: 125 })
  })

  it('charges shipping below the free-shipping threshold', () => {
    expect(orderTotals(lines, { shippingFee: 9, freeShippingFrom: 150 }).shipping).toBe(9)
    expect(orderTotals(lines, { shippingFee: 9, freeShippingFrom: 100 }).shipping).toBe(0)
  })

  it('taxes the discounted subtotal', () => {
    const totals = orderTotals(lines, { discount: 25, taxRate: 0.1 })
    expect(totals.tax).toBe(10)
    expect(totals.total).toBe(110)
  })
})

describe('cartTotals', () => {
  it('matches the demo cart', () => {
    expect(cartLines).toHaveLength(4)
    expect(formatPrice(cartTotals.total)).toBe('$258.12')
  })
})

describe('orders', () => {
  it('have unique ids', () => {
    expect(new Set(orders.map((order) => order.id)).size).toBe(orders.length)
  })

  it('resolve the customer and the lines', () => {
    for (const order of orders) {
      expect(order.customer.full_name).toBeTruthy()
      expect(order.lines.length).toBeGreaterThan(0)
      expect(order.totals.total).toBeGreaterThan(0)
    }
  })

  it('keep the latest order in step with the demo cart', () => {
    expect(orderById('TB-10482')?.totals).toEqual(cartTotals)
  })

  it('charge the express fee whatever the subtotal', () => {
    const express = orders.find((order) => order.delivery === 'express')
    expect(express?.totals.shipping).toBe(14)
  })
})

describe('formatOrderDate', () => {
  it('formats an ISO date', () => {
    expect(formatOrderDate('2026-06-02')).toBe('Jun 2, 2026')
  })
})

describe('customers', () => {
  it('lists every person who ordered once, biggest spender first', () => {
    expect(new Set(customers.map((customer) => customer.person)).size).toBe(customers.length)
    expect(customers.reduce((sum, customer) => sum + customer.orders, 0)).toBe(orders.length)
    expect(customers[0]?.person.full_name).toBe('Ban Rzehor')
    expect(customers[0]?.orders).toBe(2)
    expect(customers[0]?.lastOrder).toBe('2026-06-02')
  })

  it('does not count unpaid or refunded orders as spending', () => {
    const unpaid = orders.filter((order) => order.payment !== 'paid')
    expect(customersFrom(unpaid).every((customer) => customer.spent === 0)).toBe(true)
  })
})

describe('salesSummary', () => {
  it('sums the paid orders', () => {
    const summary = salesSummary(orders)
    expect(summary.orders).toBe(8)
    expect(summary.revenue).toBeCloseTo(1555.08)
    expect(summary.averageOrderValue).toBeCloseTo(194.385)
  })

  it('returns zeros for an empty list', () => {
    expect(salesSummary([])).toEqual({ revenue: 0, orders: 0, averageOrderValue: 0 })
  })
})

describe('topProducts', () => {
  it('ranks products by revenue and respects the limit', () => {
    const top = topProducts(orders, 3)
    expect(top.map((sales) => sales.product.name)).toEqual(['Wool scarf', 'Charcoal bow tie', 'Wireless headphones'])
    expect(top[0]?.units).toBe(3)
  })
})

describe('salesByCountry', () => {
  it('groups revenue by country with shares that add up to 100', () => {
    const countries = salesByCountry(orders)
    expect(countries[0]).toMatchObject({ country: 'United States', code: 'us', orders: 3 })
    expect(countries.reduce((sum, country) => sum + country.share, 0)).toBeCloseTo(100)
  })
})

describe('revenueByDay', () => {
  it('covers every day between the oldest and the newest order', () => {
    const days = revenueByDay(orders)
    expect(days[0]?.date).toBe('2026-05-26')
    expect(days).toHaveLength(8)
    expect(days.reduce((sum, day) => sum + day.revenue, 0)).toBeCloseTo(salesSummary(orders).revenue)
  })

  it('matches the store-revenue chart in charts.json', () => {
    const chart = charts['store-revenue']
    expect(chart.data.series[0]?.values).toEqual(revenueByDay(orders).map((day) => Math.round(day.revenue * 100) / 100))
  })
})
