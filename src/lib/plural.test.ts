import { describe, expect, it } from 'vitest'
import { countLabel } from './plural'

describe('countLabel', () => {
  it('uses the singular for exactly one', () => {
    expect(countLabel(1, 'pattern')).toBe('1 pattern')
    expect(countLabel(1, 'list')).toBe('1 list')
  })

  it('uses the plural for zero and for more than one', () => {
    expect(countLabel(0, 'word')).toBe('0 words')
    expect(countLabel(2, 'word')).toBe('2 words')
  })

  it('accepts an explicit plural for nouns that do not take a plain s', () => {
    expect(countLabel(1, 'class', 'classes')).toBe('1 class')
    expect(countLabel(3, 'class', 'classes')).toBe('3 classes')
  })
})
