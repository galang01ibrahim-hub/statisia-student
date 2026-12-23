export interface DescriptiveSummary {
  n: number
  missing: number
  mean: number
  median: number
  mode: number | null
  sum: number
  min: number
  max: number
  range: number
  sampleVariance: number
  sampleSd: number
  populationVariance: number
  populationSd: number
  standardError: number
  q1: number
  q3: number
}

const quantile = (sorted: number[], p: number): number => {
  const position = (sorted.length - 1) * p
  const lower = Math.floor(position)
  const fraction = position - lower
  if (fraction === 0) return sorted[lower]
  return sorted[lower] + (sorted[lower + 1] - sorted[lower]) * fraction
}

export function describe(values: (string | number | null | undefined)[]): DescriptiveSummary {
  const numbers = values
    .filter((value): value is string | number => value !== null && value !== undefined && String(value).trim() !== '')
    .map(Number)
  if (numbers.some((value) => !Number.isFinite(value))) {
    throw new Error('Kolom berisi nilai non-numerik. Pilih variabel numerik atau perbaiki datanya.')
  }
  if (numbers.length === 0) throw new Error('Tidak ada data numerik yang dapat dianalisis.')
  const sorted = [...numbers].sort((a, b) => a - b)
  const sum = numbers.reduce((total, value) => total + value, 0)
  const mean = sum / numbers.length
  const squared = numbers.reduce((total, value) => total + (value - mean) ** 2, 0)
  const counts = new Map<number, number>()
  numbers.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1))
  const highestFrequency = Math.max(...counts.values())
  const modes = [...counts].filter(([, count]) => count === highestFrequency).map(([value]) => value)
  const median = quantile(sorted, 0.5)
  const populationVariance = squared / numbers.length
  const sampleVariance = numbers.length > 1 ? squared / (numbers.length - 1) : Number.NaN
  return {
    n: numbers.length,
    missing: values.length - numbers.length,
    mean,
    median,
    mode: highestFrequency > 1 ? modes[0] : null,
    sum,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    range: sorted[sorted.length - 1] - sorted[0],
    sampleVariance,
    sampleSd: Math.sqrt(sampleVariance),
    populationVariance,
    populationSd: Math.sqrt(populationVariance),
    standardError: Math.sqrt(sampleVariance) / Math.sqrt(numbers.length),
    q1: quantile(sorted, 0.25),
    q3: quantile(sorted, 0.75),
  }
}
