import { describe, expect, it } from 'vitest'

import { changeDirection, formatCurrency, formatPercent } from './format'

describe('format helpers', () => {
  it('formats currency with two decimals', () => {
    expect(formatCurrency(1234.5)).toBe('$1,234.50')
  })

  it('formats percent with an explicit sign', () => {
    expect(formatPercent(2.5)).toBe('+2.50%')
    expect(formatPercent(-1)).toBe('-1.00%')
    expect(formatPercent(0)).toBe('0.00%')
  })

  it('classifies change direction', () => {
    expect(changeDirection(1)).toBe('up')
    expect(changeDirection(-1)).toBe('down')
    expect(changeDirection(0)).toBe('flat')
  })
})
