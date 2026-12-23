import { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowRight, BarChart3, BookOpen, Check, ChevronRight,
  CircleHelp, ClipboardList, Clock3, Database, FileChartColumn, FileSpreadsheet,
  FlaskConical, Grid2X2, LayoutDashboard, LineChart, Menu, Settings2,
  ShieldCheck, Sigma, Sparkles, Table2, Trash2, Upload, X,
} from 'lucide-react'
import DataEditor from './DataEditor'
import { describe, type DescriptiveSummary } from './lib/statistics'
import { clearHistory, deleteDataset, getDatasets, getHistory, saveDataset, saveHistory } from './lib/storage'
import { makeDataset, type Dataset } from './lib/types'
import './App.css'

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'editor', label: 'Editor Data', icon: Table2 },
  { id: 'descriptive', label: 'Statistik Deskriptif', icon: BarChart3 },
  { id: 'frequency', label: 'Distribusi Frekuensi', icon: Activity },
  { id: 'validity', label: 'Uji Validitas', icon: Check },
  { id: 'reliability', label: 'Uji Reliabilitas', icon: ShieldCheck },
  { id: 'normality', label: 'Uji Normalitas', icon: Sigma },
  { id: 'homogeneity', label: 'Uji Homogenitas', icon: Grid2X2 },
  { id: 'hypothesis', label: 'Uji Hipotesis', icon: FlaskConical },
  { id: 'correlation', label: 'Analisis Korelasi', icon: LineChart },
  { id: 'regression', label: 'Analisis Regresi', icon: FileChartColumn },
  { id: 'nonparametric', label: 'Uji Nonparametrik', icon: Settings2 },
  { id: 'guide', label: 'Panduan Statistik', icon: BookOpen },
  { id: 'history', label: 'Riwayat Analisis', icon: Clock3 },
]

const methods = [
  { id: 'descriptive', title: 'Statistik Deskriptif', category: 'RINGKASAN DATA', icon: BarChart3, description: 'Ringkas data dengan ukuran pemusatan dan penyebaran.' },
  { id: 'frequency', title: 'Distribusi Frekuensi', category: 'RINGKASAN DATA', icon: Activity, description: 'Lihat sebaran nilai dan frekuensi setiap kategori.' },
  { id: 'validity', title: 'Uji Validitas', category: 'UJI INSTRUMEN', icon: Check, description: 'Evaluasi korelasi item dengan skor total.' },
  { id: 'reliability', title: 'Uji Reliabilitas', category: 'UJI INSTRUMEN', icon: ShieldCheck, description: 'Ukur konsistensi internal menggunakan Cronbach’s Alpha.' },
  { id: 'normality', title: 'Uji Normalitas', category: 'UJI ASUMSI', icon: Sigma, description: 'Periksa kesesuaian distribusi data dengan distribusi normal.' },
  { id: 'homogeneity', title: 'Uji Homogenitas', category: 'UJI ASUMSI', icon: Grid2X2, description: 'Bandingkan kesamaan varians antar kelompok.' },
  { id: 'hypothesis', title: 'Uji Hipotesis', category: 'UJI HIPOTESIS', icon: FlaskConical, description: 'Pilih uji parametrik sesuai tujuan penelitian.' },
  { id: 'correlation', title: 'Analisis Korelasi', category: 'HUBUNGAN', icon: LineChart, description: 'Ukur arah dan kekuatan hubungan antarvariabel.' },
  { id: 'regression', title: 'Analisis Regresi', category: 'PREDIKSI', icon: FileChartColumn, description: 'Modelkan hubungan variabel prediktor dan respons.' },
  { id: 'nonparametric', title: 'Uji Nonparametrik', category: 'ALTERNATIF', icon: Settings2, description: 'Analisis data tanpa asumsi distribusi parametrik.' },
]

const formatNumber = (value: number | null) => value === null || Number.isNaN(value) ? '—' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }).format(value)

function App() {
  const [page, setPage] = useState('dashboard')
  const [dataset, setDataset] = useState<Dataset>(() => makeDataset())
  const [datasets, setDatasets] = useState<Dataset[]>([])
  const [history, setHistory] = useState<{ id: string; title: string; date: number }[]>([])
  const [activeVariable, setActiveVariable] = useState('')
  const [summary, setSummary] = useState<DescriptiveSummary | null>(null)
  const [error, setError] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    void Promise.all([getDatasets(), getHistory()]).then(([saved, recent]) => {
      setDatasets(saved.sort((a, b) => b.updatedAt - a.updatedAt))
      setHistory(recent.sort((a, b) => b.date - a.date))
      if (saved[0]) setDataset(saved[0])
      setLoaded(true)
    }).catch(() => {
      setLoaded(true)
      setError('Penyimpanan lokal tidak dapat dibuka. Periksa pengaturan browser Anda.')
    })
  }, [])

  const currentPage = navigation.find((item) => item.id === page)
  const currentMethod = methods.find((method) => method.id === page)
  const variableNames = dataset.columns
  const sortedDatasets = useMemo(() => [...datasets].sort((a, b) => b.updatedAt - a.updatedAt), [datasets])

  const persistDataset = async (next: Dataset) => {
    await saveDataset(next)
    setDatasets((items) => [next, ...items.filter((item) => item.id !== next.id)].sort((a, b) => b.updatedAt - a.updatedAt))
  }
  const createDataset = () => {
    const next = makeDataset()
    setDataset(next)
    setPage('editor')
  }
  const runDescriptive = async () => {
    setError('')
    try {
      const index = dataset.columns.indexOf(activeVariable)
      if (index < 0) throw new Error('Pilih satu variabel untuk dianalisis.')
      const result = describe(dataset.rows.map((row) => row[index] ?? ''))
      setSummary(result)
      await saveHistory(`Statistik Deskriptif · ${dataset.name} · ${activeVariable}`)
      setHistory(await getHistory().then((items) => items.sort((a, b) => b.date - a.date)))
    } catch (problem) {
      setSummary(null)
      setError(problem instanceof Error ? problem.message : 'Analisis tidak dapat dijalankan.')
    }
  }
  const removeDataset = async (item: Dataset) => {
    if (!window.confirm(`Hapus dataset “${item.name}” dari browser ini?`)) return
    await deleteDataset(item.id)
    setDatasets((current) => current.filter((entry) => entry.id !== item.id))
    if (dataset.id === item.id) setDataset(makeDataset())
  }
  const clearAnalysisHistory = async () => {
    await clearHistory()
    setHistory([])
  }
  const navigate = (id: string) => {
    setPage(id)
    setMobileNav(false)
    setError('')
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark"><Sigma size={21} strokeWidth={2.2} /></div>
          <div className="brand-copy"><strong>STATISIA</strong><span>STUDENT</span></div>
          <button className="mobile-close icon-button" onClick={() => setMobileNav(false)} aria-label="Tutup menu"><X size={18} /></button>
        </div>
        <div className="side-workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Navigasi utama">
          {navigation.slice(0, 2).map((item) => <NavItem key={item.id} item={item} active={page === item.id} onClick={() => navigate(item.id)} />)}
          <div className="nav-divider" />
          <div className="side-workspace-label methods-label">ANALISIS STATISTIK</div>
          {navigation.slice(2, 12).map((item) => <NavItem key={item.id} item={item} active={page === item.id} onClick={() => navigate(item.id)} />)}
          <div className="nav-divider" />
          {navigation.slice(12).map((item) => <NavItem key={item.id} item={item} active={page === item.id} onClick={() => navigate(item.id)} />)}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-side-icon"><ShieldCheck size={16} /><span>Data Anda tetap pribadi</span></div>
          <div className="sidebar-version">STATISIA Student <span>v1.0</span></div>
        </div>
      </aside>
      {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Tutup navigasi" />}
      <main className="main-shell">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileNav(true)} aria-label="Buka menu"><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{currentPage?.label ?? 'Analisis'}</strong></div>
          <div className="topbar-right">
            <button className="help-button" onClick={() => navigate('guide')}><CircleHelp size={16} /><span>Pusat bantuan</span></button>
            <div className="topbar-divider" />
            <div className="local-badge"><span className="online-dot" /> Lokal & privat</div>
          </div>
        </header>
        <div className="page-content">
          {page === 'dashboard' && <Dashboard
            datasets={sortedDatasets}
            history={history}
            onStart={createDataset}
            onOpen={(item) => { setDataset(item); navigate('editor') }}
            onAnalyze={(id) => navigate(id)}
            onRemove={(item) => void removeDataset(item)}
          />}
          {page === 'editor' && <DataEditor dataset={dataset} onChange={setDataset} onSave={(next) => void persistDataset(next)} />}
          {page === 'descriptive' && <section className="method-page">
            <PageHeading eyebrow="RINGKASAN DATA" title="Statistik Deskriptif" subtitle="Gambarkan karakteristik utama data Anda dengan ukuran statistik yang mudah dipahami." />
            <div className="analysis-config workspace-card">
              <div className="config-step"><span>01</span><div><strong>Pilih dataset</strong><p>Dataset tersimpan di browser ini</p></div></div>
              <div className="select-wrap"><Database size={16} /><select aria-label="Pilih dataset" value={dataset.id} onChange={(event) => {
                const next = datasets.find((item) => item.id === event.target.value)
                if (next) { setDataset(next); setSummary(null) }
              }}><option value={dataset.id}>{dataset.name} {datasets.some((item) => item.id === dataset.id) ? '' : '(saat ini)'}</option>{datasets.filter((item) => item.id !== dataset.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
              <div className="config-step"><span>02</span><div><strong>Pilih variabel</strong><p>Gunakan kolom dengan data numerik</p></div></div>
              <div className="select-wrap"><Table2 size={16} /><select aria-label="Pilih variabel" value={activeVariable} onChange={(event) => { setActiveVariable(event.target.value); setSummary(null) }}><option value="">Pilih variabel</option>{variableNames.map((name, index) => <option key={`${name}-${index}`} value={name}>{name}</option>)}</select></div>
              <div className="run-row"><span>Nilai kosong akan dikecualikan. Varians sampel menggunakan pembagi n − 1.</span><button className="button button-primary" onClick={() => void runDescriptive()}><Sparkles size={15} /> Jalankan analisis</button></div>
            </div>
            {error && <div className="error-message">{error}</div>}
            {summary ? <DescriptiveResults summary={summary} variable={activeVariable} dataset={dataset} onNewAnalysis={() => setSummary(null)} /> :
              <div className="analysis-empty workspace-card"><div className="empty-icon"><BarChart3 size={23} /></div><h3>Hasil analisis akan tampil di sini</h3><p>Pilih variabel di atas, lalu jalankan analisis untuk melihat ringkasan statistik yang dihitung dari data Anda.</p></div>}
          </section>}
          {page === 'history' && <HistoryPage history={history} onClear={() => void clearAnalysisHistory()} onOpen={(id) => navigate(id)} />}
          {page === 'guide' && <GuidePage onOpen={(id) => navigate(id)} />}
          {currentMethod && page !== 'descriptive' && <ComingSoon method={currentMethod} onOpenEditor={() => navigate('editor')} />}
          {!currentPage && <ComingSoon method={{ title: 'Analisis', category: 'STATISTIK', icon: BarChart3, description: '' }} onOpenEditor={() => navigate('editor')} />}
          {!loaded && <div className="loading-toast"><span className="spinner" /> Memuat penyimpanan lokal…</div>}
        </div>
        <footer className="page-footer"><span>STATISIA Student <span className="footer-dot">·</span> Analisis statistik untuk semua</span><span><ShieldCheck size={13} /> Data diproses di perangkat Anda</span></footer>
      </main>
    </div>
  )
}

function NavItem({ item, active, onClick }: { item: typeof navigation[number]; active: boolean; onClick: () => void }) {
  const Icon = item.icon
  return <button className={`nav-item ${active ? 'nav-active' : ''}`} onClick={onClick}><Icon size={16} strokeWidth={active ? 2 : 1.8} /><span>{item.label}</span>{active && <span className="active-indicator" />}</button>
}

function Dashboard({ datasets, history, onStart, onOpen, onAnalyze, onRemove }: {
  datasets: Dataset[]
  history: { id: string; title: string; date: number }[]
  onStart: () => void
  onOpen: (dataset: Dataset) => void
  onAnalyze: (id: string) => void
  onRemove: (dataset: Dataset) => void
}) {
  return <div className="dashboard-page">
    <div className="welcome-row"><div><div className="eyebrow">WORKSPACE PENELITIAN</div><h1>Selamat datang di ruang analisis Anda.</h1><p>Olah data penelitian dengan lebih fokus. Semua data tetap berada di perangkat Anda.</p></div><button className="button button-primary start-button" onClick={onStart}><PlusSymbol /> Mulai analisis baru <ArrowRight size={15} /></button></div>
    <div className="privacy-banner"><div className="privacy-icon"><ShieldCheck size={18} /></div><div><strong>Riset Anda, tetap milik Anda.</strong><span>Data disimpan secara lokal di browser ini dan tidak dikirim ke server mana pun.</span></div><button className="banner-link" onClick={() => document.getElementById('privacy-details')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Pelajari <ArrowRight size={14} /></button></div>
    <div className="overview-grid">
      <section className="workspace-card recent-datasets">
        <div className="section-head"><div><span className="eyebrow">RUANG KERJA</span><h2>Dataset terbaru</h2></div><button className="text-link" onClick={() => onAnalyze('editor')}>Buka editor <ArrowRight size={14} /></button></div>
        {datasets.length ? <div className="dataset-list">{datasets.slice(0, 4).map((item) => {
          const filled = item.rows.reduce((sum, row) => sum + row.filter(Boolean).length, 0)
          return <div className="dataset-row" key={item.id}><div className="file-icon"><FileSpreadsheet size={17} /></div><button className="dataset-main" onClick={() => onOpen(item)}><strong>{item.name}</strong><span>{item.rows.length} kasus <span className="footer-dot">·</span> {item.columns.length} variabel <span className="footer-dot">·</span> Diperbarui {relativeDate(item.updatedAt)}</span></button><div className="dataset-completion"><span>{item.rows.length ? `${filled} nilai` : 'Kosong'}</span><div className="completion-track"><i style={{ width: `${item.rows.length ? Math.min(100, Math.round(filled / (item.rows.length * Math.max(item.columns.length, 1)) * 100)) : 0}%` }} /></div></div><button className="row-delete" aria-label={`Hapus ${item.name}`} onClick={() => onRemove(item)}><Trash2 size={15} /></button><ChevronRight size={16} className="row-chevron" /></div>
        })}</div> : <EmptyDashboard icon={Database} title="Belum ada dataset" copy="Mulai dari lembar kosong atau impor file CSV dan Excel Anda." action="Buat dataset pertama" onClick={onStart} />}
      </section>
      <section className="workspace-card history-card">
        <div className="section-head"><div><span className="eyebrow">AKTIVITAS</span><h2>Riwayat analisis</h2></div><span className="count-pill">{history.length}</span></div>
        {history.length ? <div className="history-list">{history.slice(0, 4).map((item) => <div className="history-row" key={item.id}><div className="history-mark"><BarChart3 size={15} /></div><div className="history-copy"><strong>{item.title}</strong><span>{relativeDate(item.date)}</span></div><ChevronRight size={15} /></div>)}</div> : <EmptyDashboard icon={Clock3} title="Belum ada analisis" copy="Hasil yang Anda jalankan akan tersimpan di sini." action="Jelajahi metode" onClick={() => onAnalyze('descriptive')} compact />}
      </section>
    </div>
    <div className="section-head methods-heading"><div><span className="eyebrow">MULAI DARI SINI</span><h2>Metode statistik</h2><p>Pilih analisis sesuai pertanyaan penelitian Anda.</p></div><button className="text-link" onClick={() => onAnalyze('guide')}>Panduan statistik <ArrowRight size={14} /></button></div>
    <div className="method-grid">{methods.slice(0, 6).map((method) => {
      const Icon = method.icon
      return <button className="method-card" key={method.id} onClick={() => onAnalyze(method.id)}><div className="method-card-top"><div className="method-icon"><Icon size={17} /></div><ArrowRight size={15} className="method-arrow" /></div><span className="method-category">{method.category}</span><strong>{method.title}</strong><p>{method.description}</p></button>
    })}</div>
    <div className="bottom-grid"><section className="workspace-card tip-card"><div className="tip-icon"><Sparkles size={16} /></div><div><span className="eyebrow">CATATAN METODOLOGI</span><h3>Kenali data sebelum memilih uji.</h3><p>Periksa jenis variabel, desain penelitian, dan asumsi analisis. Uji statistik yang tepat dimulai dari pertanyaan penelitian yang jelas.</p><button className="text-link" onClick={() => onAnalyze('guide')}>Baca panduan statistik <ArrowRight size={14} /></button></div></section><section className="workspace-card storage-card" id="privacy-details"><div className="storage-title"><ShieldCheck size={17} /><strong>Penyimpanan lokal</strong><span className="local-chip">AKTIF</span></div><p>Dataset dan riwayat tersimpan di browser pada perangkat ini. Data dapat hilang jika penyimpanan browser dihapus.</p><div className="storage-bar"><span /></div><div className="storage-caption">Penyimpanan browser <span>terkelola oleh perangkat Anda</span></div></section></div>
  </div>
}

function EmptyDashboard({ icon: Icon, title, copy, action, onClick, compact = false }: { icon: typeof Database; title: string; copy: string; action: string; onClick: () => void; compact?: boolean }) {
  return <div className={`empty-dashboard ${compact ? 'compact-empty' : ''}`}><div className="empty-icon"><Icon size={20} /></div><strong>{title}</strong><p>{copy}</p><button className="text-link" onClick={onClick}>{action} <ArrowRight size={13} /></button></div>
}

function PageHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return <div className="page-heading"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>
}

function DescriptiveResults({ summary, variable, dataset, onNewAnalysis }: { summary: DescriptiveSummary; variable: string; dataset: Dataset; onNewAnalysis: () => void }) {
  const rows: [string, number | null][] = [
    ['Jumlah data valid', summary.n], ['Data hilang', summary.missing], ['Rata-rata', summary.mean],
    ['Median', summary.median], ['Modus', summary.mode], ['Jumlah', summary.sum],
    ['Minimum', summary.min], ['Maksimum', summary.max], ['Rentang', summary.range],
    ['Varians sampel', summary.sampleVariance], ['Simpangan baku sampel', summary.sampleSd],
    ['Varians populasi', summary.populationVariance], ['Simpangan baku populasi', summary.populationSd],
    ['Standard error', summary.standardError], ['Kuartil 1 (Q1)', summary.q1], ['Kuartil 3 (Q3)', summary.q3],
  ]
  const exportCsv = () => {
    const text = [['Statistik', 'Nilai'], ...rows.map(([label, value]) => [label, value === null ? 'Tidak ada modus' : String(value)])].map((row) => row.join(',')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
    link.download = `statistik-deskriptif-${variable}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }
  const copy = async () => {
    await navigator.clipboard.writeText(rows.map(([label, value]) => `${label}\t${value ?? 'Tidak ada modus'}`).join('\n'))
  }
  return <div className="results-card workspace-card">
    <div className="results-header"><div><span className="eyebrow">HASIL ANALISIS</span><h2>Ringkasan statistik</h2><p>{dataset.name} <span className="footer-dot">·</span> Variabel <strong>{variable}</strong> <span className="footer-dot">·</span> n = {summary.n}</p></div><div className="results-actions"><button className="button button-subtle" onClick={() => void copy()}><ClipboardList size={14} /> Salin</button><button className="button button-subtle" onClick={exportCsv}><Upload size={14} /> Ekspor CSV</button><button className="icon-button" onClick={onNewAnalysis} aria-label="Tutup hasil"><X size={17} /></button></div></div>
    <div className="summary-stats"><SummaryTile label="Rata-rata" value={formatNumber(summary.mean)} accent /><SummaryTile label="Median" value={formatNumber(summary.median)} /><SummaryTile label="Simpangan baku sampel" value={formatNumber(summary.sampleSd)} /><SummaryTile label="Rentang" value={formatNumber(summary.range)} /></div>
    <div className="results-table-wrap"><table className="results-table"><thead><tr><th>Statistik</th><th>Nilai</th></tr></thead><tbody>{rows.map(([label, value]) => <tr key={label}><td>{label}</td><td>{label === 'Modus' && value === null ? 'Tidak ada modus' : formatNumber(value)}</td></tr>)}</tbody></table></div>
    <div className="interpretation-box"><div className="interpretation-mark"><Sparkles size={15} /></div><div><span className="eyebrow">INTERPRETASI</span><p>Variabel <strong>{variable}</strong> memiliki rata-rata {formatNumber(summary.mean)} dan simpangan baku sampel {formatNumber(summary.sampleSd)} pada {summary.n} pengamatan valid. Nilai minimum adalah {formatNumber(summary.min)} dan maksimum {formatNumber(summary.max)}. Ringkasan ini bersifat deskriptif dan tidak menyimpulkan hubungan sebab-akibat.</p></div></div>
    <p className="formula-note"><Sigma size={14} /> Varians sampel dihitung dengan pembagi n − 1; varians populasi menggunakan pembagi n. Kuartil dihitung melalui interpolasi linear.</p>
  </div>
}

function SummaryTile({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return <div className={`summary-tile ${accent ? 'summary-accent' : ''}`}><span>{label}</span><strong>{value}</strong></div>
}

function HistoryPage({ history, onClear, onOpen }: { history: { id: string; title: string; date: number }[]; onClear: () => void; onOpen: (id: string) => void }) {
  return <div className="method-page"><PageHeading eyebrow="AKTIVITAS" title="Riwayat analisis" subtitle="Tinjau analisis yang pernah Anda jalankan di browser ini." />
    <section className="workspace-card history-page-card"><div className="section-head"><div><h2>Analisis terbaru</h2><p>Riwayat hanya tersedia pada perangkat dan browser ini.</p></div>{history.length > 0 && <button className="button button-subtle danger-quiet" onClick={() => { if (window.confirm('Hapus seluruh riwayat analisis?')) onClear() }}><Trash2 size={14} /> Hapus riwayat</button>}</div>
      {history.length ? <div className="history-list full-history">{history.map((item) => <div className="history-row" key={item.id}><div className="history-mark"><BarChart3 size={15} /></div><div className="history-copy"><strong>{item.title}</strong><span>{new Date(item.date).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</span></div></div>)}</div> : <EmptyDashboard icon={Clock3} title="Belum ada analisis tersimpan" copy="Jalankan statistik deskriptif pada dataset Anda untuk memulai riwayat." action="Buka statistik deskriptif" onClick={() => onOpen('descriptive')} />}
    </section>
  </div>
}

function GuidePage({ onOpen }: { onOpen: (id: string) => void }) {
  return <div className="method-page"><PageHeading eyebrow="PUSAT BELAJAR" title="Panduan statistik" subtitle="Pahami tujuan dan kebutuhan dasar tiap metode sebelum menganalisis data." />
    <div className="guide-callout"><BookOpen size={19} /><p>Memilih metode dimulai dari pertanyaan penelitian, jenis data, dan desain studi. Jangan hanya memilih uji berdasarkan hasil yang diharapkan.</p></div>
    <div className="guide-grid">{methods.map((method) => { const Icon = method.icon; return <button key={method.id} className="guide-method workspace-card" onClick={() => onOpen(method.id)}><div className="method-icon"><Icon size={17} /></div><span className="method-category">{method.category}</span><strong>{method.title}</strong><p>{method.description}</p><span className="guide-open">Buka metode <ArrowRight size={13} /></span></button> })}</div>
    <div className="guide-footnote"><CircleHelp size={15} /><span>Metode yang belum tersedia ditandai dengan jelas. Selalu konsultasikan pemilihan uji dengan pembimbing atau ahli statistik.</span></div>
  </div>
}

function ComingSoon({ method, onOpenEditor }: { method: { title: string; category: string; description: string; icon: typeof BarChart3 }; onOpenEditor: () => void }) {
  const Icon = method.icon
  return <div className="method-page"><PageHeading eyebrow={method.category} title={method.title} subtitle={method.description} />
    <div className="coming-card workspace-card"><div className="coming-icon"><Icon size={24} /></div><span className="coming-pill">SEGERA HADIR</span><h2>Metode ini sedang dikembangkan.</h2><p>Kami belum menyediakan perhitungan untuk metode ini. STATISIA akan menampilkan hasil hanya ketika implementasi statistiknya telah diuji dan tervalidasi.</p><button className="button button-primary" onClick={onOpenEditor}><Table2 size={15} /> Buka editor data</button></div>
    <div className="method-note"><ShieldCheck size={16} /><span>Data Anda tetap tersimpan secara lokal di browser. Tidak ada data yang dikirim saat Anda mengunjungi halaman ini.</span></div>
  </div>
}

function relativeDate(timestamp: number) {
  const days = Math.floor((Date.now() - timestamp) / 86_400_000)
  if (days <= 0) return 'hari ini'
  if (days === 1) return 'kemarin'
  if (days < 30) return `${days} hari lalu`
  return new Date(timestamp).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function PlusSymbol() { return <span className="plus-symbol">+</span> }

export default App
