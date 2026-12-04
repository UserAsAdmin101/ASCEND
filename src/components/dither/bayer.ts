/** n x n Bayer ordered-dither matrix (n power of two), values 0..n*n-1. */
export function bayerMatrix(n: number): number[][] {
  if (n === 1) return [[0]]
  const h = bayerMatrix(n / 2)
  const m: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  for (let y = 0; y < n / 2; y++) {
    for (let x = 0; x < n / 2; x++) {
      const v = h[y]![x]! * 4
      m[y]![x] = v
      m[y]![x + n / 2] = v + 2
      m[y + n / 2]![x] = v + 3
      m[y + n / 2]![x + n / 2] = v + 1
    }
  }
  return m
}

export const BAYER8 = bayerMatrix(8)
export const threshold = (x: number, y: number): number => (BAYER8[y & 7]![x & 7]! + 0.5) / 64

export function cssColor(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}
