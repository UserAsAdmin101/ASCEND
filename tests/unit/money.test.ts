import { describe, expect, it } from 'vitest'
import {
  formatCompactINR,
  formatINR,
  formatINRWhole,
  formatScaled,
  paiseToDecimal,
  parseRupees,
  parseScaled,
  valueInPaise,
} from '../../src/lib/money'

describe('money', () => {
  it('parses rupee strings to integer paise', () => {
    expect(parseRupees('1,234.50')).toBe(123450)
    expect(parseRupees('₹ 10')).toBe(1000)
    expect(parseRupees('0.1')).toBe(10)
    expect(parseRupees('-5.05')).toBe(-505)
    expect(parseRupees('abc')).toBeNull()
    expect(parseRupees('1.234')).toBeNull()
  })
  it('formats with Indian grouping', () => {
    expect(formatINR(123456789)).toBe('₹12,34,567.89')
    expect(formatINR(-505)).toBe('-₹5.05')
    expect(formatINR(0)).toBe('₹0.00')
  })
  it('multiplies quantity by price exactly and rounds half up', () => {
    // 12.345 units x Rs 50.1234 = Rs 618.7733... -> 61877 paise
    expect(valueInPaise(12_345_000, 501_234)).toBe(61877)
    expect(valueInPaise(1_000_000, 1_000_000)).toBe(10000) // 1 unit at Rs 100
    expect(valueInPaise(500_000, 3)).toBe(0)
  })
  it('parses and formats scaled decimals exactly', () => {
    expect(parseScaled('12.345', 6)).toBe(12_345_000)
    expect(parseScaled('0.000001', 6)).toBe(1)
    expect(parseScaled('1,000', 4)).toBe(10_000_000)
    expect(parseScaled('1.1234567', 6)).toBeNull()
    expect(parseScaled('-1', 6)).toBeNull()
    expect(parseScaled('abc', 6)).toBeNull()
    expect(formatScaled(12_345_000, 6)).toBe('12.345')
    expect(formatScaled(10_000_000, 6)).toBe('10')
    expect(formatScaled(1, 6)).toBe('0.000001')
  })
  it('formats whole rupees and CSV decimals', () => {
    expect(formatINRWhole(123456789)).toBe('₹12,34,568')
    expect(formatINRWhole(-50)).toBe('-₹1')
    expect(formatINRWhole(49)).toBe('₹0')
    expect(paiseToDecimal(123450)).toBe('1234.50')
    expect(paiseToDecimal(-5)).toBe('-0.05')
  })
  it('formats compact chart labels', () => {
    expect(
      [95000, 450000, 1_250_000, 12_000_000, 3_400_000_000, -450000, 0, 340_000_000].map(formatCompactINR),
    ).toEqual(['₹950', '₹4.5k', '₹12.5k', '₹1.2L', '₹3.4Cr', '-₹4.5k', '₹0', '₹34L'])
  })
})
