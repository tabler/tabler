import { describe, expect, it } from 'vitest'
import { discountPercent, formatPrice, productById, productCategories, products, stockLevel } from './store'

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
