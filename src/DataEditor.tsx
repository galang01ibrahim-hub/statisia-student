import { useRef, useState, type ClipboardEvent } from 'react'
import Papa from 'papaparse'
import * as XLSX from '@e965/xlsx'
import { Check, ChevronDown, Clipboard, Download, FileSpreadsheet, Plus, Search, Trash2, Upload, X } from 'lucide-react'
import { makeVariable, touchDataset, type Dataset, type Variable } from './lib/types'

interface Props {
  dataset: Dataset
  onChange: (dataset: Dataset) => void
  onSave: (dataset: Dataset) => void
}

type Preview = { columns: string[]; rows: string[][]; fileName: string }

export default function DataEditor({ dataset, onChange, onSave }: Props) {
  const [tab, setTab] = useState<'data' | 'variables'>('data')
  const [search, setSearch] = useState('')
  const [selectedRows, setSelectedRows] = useState<number[]>([])
  const [history, setHistory] = useState<Dataset[]>([])
  const [future, setFuture] = useState<Dataset[]>([])
  const [preview, setPreview] = useState<Preview | null>(null)
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null)
  const [selectedSheet, setSelectedSheet] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const update = (next: Dataset, track = true) => {
    if (track) {
      setHistory((items) => [...items.slice(-39), dataset])
      setFuture([])
    }
    const updated = touchDataset(next)
    onChange(updated)
    onSave(updated)
  }

  const updateCell = (rowIndex: number, columnIndex: number, value: string) => {
    const rows = dataset.rows.map((row) => [...row])
    while (rows.length <= rowIndex) rows.push(dataset.columns.map(() => ''))
    rows[rowIndex][columnIndex] = value
    update({ ...dataset, rows })
  }

  const undo = () => {
    const previous = history.at(-1)
    if (!previous) return
    setHistory((items) => items.slice(0, -1))
    setFuture((items) => [...items, dataset])
    update(previous, false)
  }
  const redo = () => {
    const next = future.at(-1)
    if (!next) return
    setFuture((items) => items.slice(0, -1))
    setHistory((items) => [...items, dataset])
    update(next, false)
  }

  const renameVariable = (index: number, name: string) => {
    const safeName = name.trim() || `Variabel${index + 1}`
    const columns = [...dataset.columns]
    columns[index] = safeName
    const variables = [...dataset.variables]
    variables[index] = { ...variables[index], name: safeName }
    update({ ...dataset, columns, variables })
  }
  const changeVariable = (index: number, property: keyof Variable, value: string | number) => {
    const variables = [...dataset.variables]
    variables[index] = { ...variables[index], [property]: value }
    update({ ...dataset, variables })
  }

  const setPreviewFromRows = (rows: unknown[][], fileName: string) => {
    if (rows.length < 1) throw new Error('File tidak memiliki baris header.')
    const columns = rows[0].map((value, index) => String(value ?? '').trim() || `Variabel${index + 1}`)
    const body = rows.slice(1).filter((row) => row.some((cell) => cell !== null && cell !== undefined && String(cell) !== ''))
      .map((row) => columns.map((_, index) => String(row[index] ?? '')))
    if (!columns.length) throw new Error('Tidak ditemukan kolom pada file.')
    setPreview({ columns, rows: body, fileName })
  }
  const importFile = async (file?: File) => {
    if (!file) return
    try {
      if (file.name.toLowerCase().endsWith('.csv')) {
        const parsed = Papa.parse<unknown[]>(await file.text(), { skipEmptyLines: 'greedy' })
        if (parsed.errors.length) throw new Error(parsed.errors[0].message)
        setPreviewFromRows(parsed.data, file.name)
      } else {
        const data = await file.arrayBuffer()
        const parsedWorkbook = XLSX.read(data, { type: 'array' })
        const firstSheet = parsedWorkbook.SheetNames[0]
        if (!firstSheet) throw new Error('Workbook tidak memiliki sheet.')
        setWorkbook(parsedWorkbook)
        setSelectedSheet(firstSheet)
        setPreviewFromRows(XLSX.utils.sheet_to_json(parsedWorkbook.Sheets[firstSheet], { header: 1, defval: '' }) as unknown[][], file.name)
      }
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'File tidak dapat dibaca.')
    }
    if (inputRef.current) inputRef.current.value = ''
  }
  const selectSheet = (sheetName: string) => {
    if (!workbook) return
    try {
      setSelectedSheet(sheetName)
      const worksheet = workbook.Sheets[sheetName]
      if (!worksheet) throw new Error('Sheet yang dipilih tidak ditemukan.')
      setPreviewFromRows(XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as unknown[][], `${preview?.fileName.split(' · ')[0] ?? 'Berkas'} · ${sheetName}`)
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Sheet tidak dapat dibaca.')
    }
  }
  const confirmImport = () => {
    if (!preview) return
    const variables = preview.columns.map(makeVariable)
    update({ ...dataset, name: preview.fileName.replace(/\.[^.]+$/, ''), columns: preview.columns, rows: preview.rows, variables })
    setPreview(null)
    setWorkbook(null)
  }
  const exportFile = (format: 'csv' | 'xlsx') => {
    const table = [dataset.columns, ...dataset.rows]
    if (format === 'csv') {
      const csv = Papa.unparse(table)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      link.download = `${dataset.name || 'dataset'}.csv`
      link.click()
      URL.revokeObjectURL(link.href)
      return
    }
    const sheet = XLSX.utils.aoa_to_sheet(table)
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, sheet, 'Data')
    XLSX.writeFile(book, `${dataset.name || 'dataset'}.xlsx`)
  }
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>, rowIndex: number, columnIndex: number) => {
    const pasted = event.clipboardData.getData('text')
    if (!pasted.includes('\t') && !pasted.includes('\n')) return
    event.preventDefault()
    const lines = pasted.replace(/\r/g, '').split('\n').filter((line, index, all) => line || index < all.length - 1)
    const rows = dataset.rows.map((row) => [...row])
    lines.forEach((line, rowOffset) => {
      const values = line.split('\t')
      while (rows.length <= rowIndex + rowOffset) rows.push(dataset.columns.map(() => ''))
      values.forEach((value, columnOffset) => {
        if (columnIndex + columnOffset < dataset.columns.length) rows[rowIndex + rowOffset][columnIndex + columnOffset] = value
      })
    })
    update({ ...dataset, rows })
  }
  const visibleRows = dataset.rows.map((row, index) => ({ row, index }))
    .filter(({ row }) => !search || row.some((cell) => cell.toLowerCase().includes(search.toLowerCase())))
  const displayedRows = [...visibleRows, ...Array.from({ length: Math.max(0, 10 - visibleRows.length) }, (_, i) => ({ row: [], index: dataset.rows.length + i }))]
  const toggleRow = (index: number) => setSelectedRows((current) => current.includes(index) ? current.filter((row) => row !== index) : [...current, index])
  const pasteCell = async (value: string) => {
    try { await navigator.clipboard.writeText(value) } catch { window.alert('Clipboard tidak tersedia di browser ini.') }
  }

  return (
    <section className="workspace-card editor-card">
      <div className="editor-toolbar">
        <div className="editor-tabs">
          <button className={tab === 'data' ? 'editor-tab active' : 'editor-tab'} onClick={() => setTab('data')}>Tampilan Data</button>
          <button className={tab === 'variables' ? 'editor-tab active' : 'editor-tab'} onClick={() => setTab('variables')}>Tampilan Variabel</button>
        </div>
        <div className="editor-actions">
          <input ref={inputRef} hidden type="file" accept=".csv,.xlsx" onChange={(event) => void importFile(event.target.files?.[0])} />
          <button className="button button-subtle" onClick={() => inputRef.current?.click()}><Upload size={15} /> Impor</button>
          <button className="button button-subtle" onClick={() => exportFile('csv')}><Download size={15} /> CSV</button>
          <button className="button button-subtle" onClick={() => exportFile('xlsx')}><FileSpreadsheet size={15} /> Excel</button>
        </div>
      </div>
      <div className="dataset-title-row">
        <input className="dataset-name" aria-label="Nama dataset" value={dataset.name} onChange={(event) => update({ ...dataset, name: event.target.value })} />
        <span className="saved-indicator"><span /> Tersimpan lokal</span>
      </div>
      {tab === 'data' ? (
        <>
          <div className="grid-toolbar">
            <div className="search-box"><Search size={15} /><input aria-label="Cari data" placeholder="Cari di seluruh data..." value={search} onChange={(event) => setSearch(event.target.value)} /></div>
            <div className="grid-actions">
              <button className="button button-quiet" onClick={undo} disabled={!history.length} title="Urungkan"><span className="undo-icon">↶</span></button>
              <button className="button button-quiet" onClick={redo} disabled={!future.length} title="Ulangi"><span className="undo-icon">↷</span></button>
              <button className="button button-quiet" onClick={() => update({ ...dataset, rows: [...dataset.rows, dataset.columns.map(() => '')] })}><Plus size={15} /> Tambah baris</button>
              <button className="button button-quiet" onClick={() => {
                const name = `Variabel${dataset.columns.length + 1}`
                update({ ...dataset, columns: [...dataset.columns, name], rows: dataset.rows.map((row) => [...row, '']), variables: [...dataset.variables, makeVariable(name)] })
              }}><Plus size={15} /> Tambah kolom</button>
              <button className="button button-quiet danger-quiet" disabled={!selectedRows.length} onClick={() => {
                update({ ...dataset, rows: dataset.rows.filter((_, index) => !selectedRows.includes(index)) })
                setSelectedRows([])
              }}><Trash2 size={15} /> Hapus baris</button>
            </div>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th className="row-number">#</th>{dataset.columns.map((column, index) => <th key={`${column}-${index}`}><span>{column}</span><button className="column-menu" title={`Hapus ${column}`} onClick={() => {
                if (dataset.columns.length === 1) return
                update({ ...dataset, columns: dataset.columns.filter((_, i) => i !== index), rows: dataset.rows.map((row) => row.filter((_, i) => i !== index)), variables: dataset.variables.filter((_, i) => i !== index) })
              }}><X size={12} /></button></th>)}</tr></thead>
              <tbody>{displayedRows.map(({ row, index }) => (
                <tr key={index}>
                  <td className={`row-number ${selectedRows.includes(index) ? 'row-selected' : ''}`} onClick={() => index < dataset.rows.length && toggleRow(index)}>{String(index + 1).padStart(2, '0')}</td>
                  {dataset.columns.map((_, columnIndex) => <td key={columnIndex}>
                    <input aria-label={`Baris ${index + 1}, ${dataset.columns[columnIndex]}`} value={row[columnIndex] ?? ''} onChange={(event) => updateCell(index, columnIndex, event.target.value)} onPaste={(event) => handlePaste(event, index, columnIndex)} onDoubleClick={() => void pasteCell(row[columnIndex] ?? '')} />
                  </td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="editor-footer"><span>{dataset.rows.length} kasus <span className="footer-dot">·</span> {dataset.columns.length} variabel</span><span>Tip: tempel data dari Excel langsung ke sel pertama</span></div>
        </>
      ) : (
        <div className="table-scroll variable-scroll">
          <table className="data-table variable-table"><thead><tr><th>Nama variabel</th><th>Tipe</th><th>Label</th><th>Desimal</th><th>Label nilai</th><th>Nilai hilang</th><th>Pengukuran</th></tr></thead>
            <tbody>{dataset.columns.map((column, index) => <tr key={index}>
              <td><input aria-label="Nama variabel" value={column} onChange={(event) => renameVariable(index, event.target.value)} /></td>
              <td><select value={dataset.variables[index]?.type ?? 'Numeric'} onChange={(event) => changeVariable(index, 'type', event.target.value)}><option>Numeric</option><option>Text</option></select></td>
              <td><input aria-label="Label variabel" placeholder="Tambahkan label" value={dataset.variables[index]?.label ?? ''} onChange={(event) => changeVariable(index, 'label', event.target.value)} /></td>
              <td><input aria-label="Jumlah desimal" type="number" min="0" max="10" value={dataset.variables[index]?.decimals ?? 2} onChange={(event) => changeVariable(index, 'decimals', Number(event.target.value))} /></td>
              <td><input aria-label="Label nilai" placeholder="1 = Ya; 0 = Tidak" value={dataset.variables[index]?.valueLabels ?? ''} onChange={(event) => changeVariable(index, 'valueLabels', event.target.value)} /></td>
              <td><input aria-label="Nilai hilang" placeholder="Contoh: 99" value={dataset.variables[index]?.missing ?? ''} onChange={(event) => changeVariable(index, 'missing', event.target.value)} /></td>
              <td><select value={dataset.variables[index]?.measure ?? 'Scale'} onChange={(event) => changeVariable(index, 'measure', event.target.value)}><option>Nominal</option><option>Ordinal</option><option>Scale</option></select></td>
            </tr>)}</tbody>
          </table>
          {!dataset.columns.length && <div className="empty-table">Belum ada variabel. Tambahkan kolom dari Tampilan Data.</div>}
        </div>
      )}
      {preview && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) { setPreview(null); setWorkbook(null) } }}>
        <div className="import-modal" role="dialog" aria-modal="true" aria-labelledby="import-title">
          <div className="modal-title-row"><div><span className="eyebrow">IMPOR DATA</span><h2 id="import-title">Pratinjau dataset</h2><p>{preview.fileName}</p></div><button className="icon-button" onClick={() => { setPreview(null); setWorkbook(null) }} aria-label="Tutup"><X size={18} /></button></div>
          {workbook && <label className="sheet-picker">Pilih sheet <select value={selectedSheet} onChange={(event) => selectSheet(event.target.value)}>{workbook.SheetNames.map((sheet) => <option key={sheet}>{sheet}</option>)}</select><ChevronDown size={14} /></label>}
          <div className="preview-table-wrap"><table className="data-table"><thead><tr>{preview.columns.map((column, index) => <th key={index}>{column}</th>)}</tr></thead><tbody>{preview.rows.slice(0, 5).map((row, index) => <tr key={index}>{preview.columns.map((_, col) => <td key={col}>{row[col]}</td>)}</tr>)}</tbody></table></div>
          <p className="preview-note"><Check size={14} /> {preview.rows.length} baris dan {preview.columns.length} kolom ditemukan. Kolom pertama digunakan sebagai nama variabel.</p>
          <div className="modal-actions"><button className="button button-subtle" onClick={() => { setPreview(null); setWorkbook(null) }}>Batal</button><button className="button button-primary" onClick={confirmImport}><Clipboard size={15} /> Gunakan dataset</button></div>
        </div>
      </div>}
    </section>
  )
}
