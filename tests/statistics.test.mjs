import assert from 'node:assert/strict'
import test from 'node:test'
import { describe } from '../src/lib/statistics.ts'

test('computes sample and population summaries using their correct denominators', () => {
  const result = describe([1, 2, 3, 4])
  assert.equal(result.n, 4)
  assert.equal(result.mean, 2.5)
  assert.equal(result.median, 2.5)
  assert.equal(result.sum, 10)
  assert.equal(result.sampleVariance, 5 / 3)
  assert.equal(result.populationVariance, 1.25)
  assert.equal(result.q1, 1.75)
  assert.equal(result.q3, 3.25)
})

test('handles one observation without inventing quartile values', () => {
  const result = describe(['7'])
  assert.equal(result.mean, 7)
  assert.equal(result.median, 7)
  assert.equal(result.q1, 7)
  assert.equal(result.q3, 7)
  assert.ok(Number.isNaN(result.sampleVariance))
  assert.equal(result.populationVariance, 0)
})

test('excludes missing values and reports their count', () => {
  const result = describe(['2', '', null, '4'])
  assert.equal(result.n, 2)
  assert.equal(result.missing, 2)
  assert.equal(result.mean, 3)
})

test('reports a repeated value as the mode and leaves unique data without a mode', () => {
  assert.equal(describe([1, 2, 2, 3]).mode, 2)
  assert.equal(describe([1, 2, 3]).mode, null)
})

test('rejects empty and invalid numeric data', () => {
  assert.throws(() => describe([]), /Tidak ada data numerik/)
  assert.throws(() => describe(['1', 'teks']), /nilai non-numerik/)
})
