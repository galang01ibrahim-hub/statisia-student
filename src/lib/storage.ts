import { openDB } from 'idb'
import type { Dataset } from './types'

const database = openDB('statisia-student', 1, {
  upgrade(db) {
    db.createObjectStore('datasets', { keyPath: 'id' })
    db.createObjectStore('history', { keyPath: 'id' })
  },
})

export async function getDatasets(): Promise<Dataset[]> {
  return (await database).getAll('datasets')
}

export async function saveDataset(dataset: Dataset): Promise<void> {
  await (await database).put('datasets', dataset)
}

export async function deleteDataset(id: string): Promise<void> {
  await (await database).delete('datasets', id)
}

export async function getHistory(): Promise<{ id: string; title: string; date: number }[]> {
  return (await database).getAll('history')
}

export async function clearHistory(): Promise<void> {
  await (await database).clear('history')
}

export async function saveHistory(title: string): Promise<void> {
  await (await database).put('history', { id: crypto.randomUUID(), title, date: Date.now() })
}
