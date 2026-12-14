import { describe, it, expect } from 'vitest'
import { formatCLP, parsePrice } from '@/lib/format'

describe('formatCLP', () => {
  it('usa punto de miles y signo peso, sin decimales', () => {
    expect(formatCLP(12990)).toBe('$12.990')
    expect(formatCLP(1500000)).toBe('$1.500.000')
    expect(formatCLP(990)).toBe('$990')
  })
})

describe('parsePrice', () => {
  it('acepta formatos pegados a mano', () => {
    expect(parsePrice('$12.990')).toBe(12990)
    expect(parsePrice('12,990')).toBe(12990)
    expect(parsePrice(' 5 000 ')).toBe(5000)
    expect(parsePrice('7990')).toBe(7990)
  })
  it('rechaza vacíos, cero, texto y montos absurdos', () => {
    expect(parsePrice('0')).toBeNull()
    expect(parsePrice('')).toBeNull()
    expect(parsePrice('abc')).toBeNull()
    expect(parsePrice('-500')).toBeNull()
    expect(parsePrice('100000000')).toBeNull()
  })
})
