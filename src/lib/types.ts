export type Measurement = 'Nominal' | 'Ordinal' | 'Scale'
export type ValueType = 'Numeric' | 'Text'

export interface Variable {
  name: string
  type: ValueType
  label: string
  decimals: number
  measure: Measurement
  valueLabels: string
  missing: string
}

export interface Dataset {
  id: string
  name: string
  columns: string[]
  rows: string[][]
  variables: Variable[]
  updatedAt: number
}

export const makeVariable = (name: string): Variable => ({
  name,
  type: 'Numeric',
  label: '',
  decimals: 2,
  measure: 'Scale',
  valueLabels: '',
  missing: '',
})

export const makeDataset = (name = 'Dataset tanpa judul', columns = ['Variabel1', 'Variabel2', 'Variabel3'], rows: string[][] = []): Dataset => ({
  id: crypto.randomUUID(),
  name,
  columns,
  rows,
  variables: columns.map(makeVariable),
  updatedAt: Date.now(),
})

export const touchDataset = (dataset: Dataset): Dataset => ({
  ...dataset,
  updatedAt: Date.now(),
})
