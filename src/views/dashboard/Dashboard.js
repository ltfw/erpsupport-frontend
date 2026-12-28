import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { CChartBar, CChartPie } from '@coreui/react-chartjs'
import {
  CButton,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilSettings } from '@coreui/icons'
import { useAuth } from '../../contexts/AuthContext'
import './Dashboard.scss'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const BULAN_PANJANG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

const nf = (digits) =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })

// Compact rupiah: M = miliar, jt = juta
const rupiahShort = (v) => {
  const abs = Math.abs(v)
  if (abs >= 1e12) return `Rp ${nf(2).format(v / 1e12)} T`
  if (abs >= 1e9) return `Rp ${nf(abs >= 1e11 ? 1 : 2).format(v / 1e9)} M`
  if (abs >= 1e6) return `Rp ${nf(abs >= 1e8 ? 0 : 1).format(v / 1e6)} jt`
  return `Rp ${nf(0).format(v)}`
}
const rupiahFull = (v) => `Rp ${nf(0).format(v)}`
const count = (v) => nf(0).format(v)
const pct = (v, digits = 1) => `${nf(digits).format(v)}%`

const formatTanggal = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${BULAN_PANJANG[m - 1]} ${y}`
}

const monthOptions = () => {
  const now = new Date()
  return Array.from({ length: 24 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    return { value, label: `${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}` }
  })
}

// Re-read CSS tokens when the CoreUI light/dark theme changes, so chart colors follow it
const useThemeTokens = (ref) => {
  const [tokens, setTokens] = useState(null)
  useEffect(() => {
    const read = () => {
      if (!ref.current) return
      const s = getComputedStyle(ref.current)
      const v = (name) => s.getPropertyValue(name).trim()
      setTokens({
        series1: v('--dash-series-1'),
        series2: v('--dash-series-2'),
        surface: v('--dash-surface'),
        text: v('--dash-text-secondary'),
        grid: v('--dash-grid'),
      })
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-coreui-theme'],
    })
    return () => observer.disconnect()
  }, [ref])
  return tokens
}

const Panel = ({ title, note, action, children, className = '' }) => (
  <section className={`dash-panel ${className}`}>
    <header className="dash-panel__head">
      <div>
        <h2 className="dash-panel__title">{title}</h2>
        {note && <p className="dash-panel__note">{note}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>
)

const RankList = ({ rows, max, renderValue, highlight }) => (
  <ul className="dash-rank">
    {rows.map((r) => (
      <li key={r.key} className={`dash-rank__row ${highlight?.(r) ? 'is-critical' : ''}`}>
        <span className="dash-rank__label" title={r.label}>
          {r.label}
        </span>
        <span className="dash-rank__value">{renderValue(r)}</span>
        <span className="dash-rank__track" aria-hidden="true">
          <span
            className="dash-rank__bar"
            style={{ width: `${max > 0 ? Math.max((Math.max(r.value, 0) / max) * 100, 0.5) : 0}%` }}
          />
        </span>
      </li>
    ))}
  </ul>
)

const SalesTrend = ({ trend, month, isCurrentMonth, asOfDate, tokens }) => {
  const [showTable, setShowTable] = useState(false)
  const year = month.slice(0, 4)
  const lastIdx = trend.length - 1
  // Axis unit follows the scale: miliar for company-wide, juta for a small cabang
  const peak = Math.max(0, ...trend.map((t) => t.reguler + t.eKatalog))
  const axisTick = (v) => {
    if (v === 0) return '0'
    return peak >= 2e9 ? `Rp ${nf(0).format(v / 1e9)} M` : `Rp ${nf(0).format(v / 1e6)} jt`
  }
  const labels = trend.map((t, i) =>
    i === lastIdx && isCurrentMonth
      ? `${BULAN[t.bulan - 1]} (s.d. ${Number(asOfDate.slice(8))})`
      : BULAN[t.bulan - 1],
  )

  const data = {
    labels,
    datasets: [
      {
        label: 'Reguler',
        data: trend.map((t) => t.reguler),
        backgroundColor: tokens.series1,
        borderColor: tokens.surface,
        borderWidth: { top: 2 },
        borderSkipped: 'bottom',
        borderRadius: { bottomLeft: 4, bottomRight: 4 },
        stack: 'sales',
      },
      {
        label: 'E-Katalog',
        data: trend.map((t) => t.eKatalog),
        backgroundColor: tokens.series2,
        borderWidth: 0,
        borderRadius: { topLeft: 4, topRight: 4 },
        borderSkipped: false,
        stack: 'sales',
      },
    ],
  }

  const options = {
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    datasets: { bar: { maxBarThickness: 40, categoryPercentage: 0.7 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${rupiahShort(ctx.parsed.y)}`,
          footer: (items) => `Total: ${rupiahShort(items.reduce((s, i) => s + i.parsed.y, 0))}`,
        },
      },
    },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: { color: tokens.text },
        border: { display: false },
      },
      y: {
        stacked: true,
        border: { display: false },
        grid: { color: tokens.grid },
        ticks: {
          color: tokens.text,
          maxTicksLimit: 5,
          callback: axisTick,
        },
      },
    },
  }

  return (
    <Panel
      title={`Tren penjualan ${year}`}
      note="Total penjualan per bulan, dipisah menurut tipe jual"
      className="dash-panel--trend"
      action={
        <button type="button" className="dash-link" onClick={() => setShowTable((v) => !v)}>
          {showTable ? 'Tampilkan grafik' : 'Tampilkan tabel'}
        </button>
      }
    >
      <div className="dash-legend">
        <span className="dash-legend__item">
          <span className="dash-swatch dash-swatch--1" />
          Reguler
        </span>
        <span className="dash-legend__item">
          <span className="dash-swatch dash-swatch--2" />
          E-Katalog
        </span>
      </div>
      {showTable ? (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th scope="col">Bulan</th>
                <th scope="col" className="num">
                  Reguler
                </th>
                <th scope="col" className="num">
                  E-Katalog
                </th>
                <th scope="col" className="num">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {trend.map((t, i) => (
                <tr key={t.bulan}>
                  <td>{labels[i]}</td>
                  <td className="num">{rupiahFull(t.reguler)}</td>
                  <td className="num">{rupiahFull(t.eKatalog)}</td>
                  <td className="num">{rupiahFull(t.reguler + t.eKatalog)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="dash-chart">
          <CChartBar data={data} options={options} />
        </div>
      )}
    </Panel>
  )
}

// Draws each slice's share inside the pie; slices under ~4% are left to the tooltip
const pieSliceLabels = {
  id: 'dashPieSliceLabels',
  afterDatasetsDraw(chart) {
    const meta = chart.getDatasetMeta(0)
    const values = chart.data.datasets[0]?.data || []
    const total = values.reduce((s, v) => s + (v > 0 ? v : 0), 0)
    if (!meta || total <= 0) return
    const { ctx } = chart
    ctx.save()
    ctx.font = "700 14px 'Nunito Sans', sans-serif"
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    meta.data.forEach((arc, i) => {
      if (!chart.getDataVisibility(i)) return
      const { x, y, startAngle, endAngle, outerRadius } = arc.getProps(
        ['x', 'y', 'startAngle', 'endAngle', 'outerRadius'],
        true,
      )
      const sweep = endAngle - startAngle
      if (sweep < 0.25) return
      const mid = (startAngle + endAngle) / 2
      // A slice that fills the whole pie gets its label in the centre
      const r = sweep > 6.2 ? 0 : outerRadius * 0.62
      ctx.fillText(pct((values[i] / total) * 100, 1), x + Math.cos(mid) * r, y + Math.sin(mid) * r)
    })
    ctx.restore()
  },
}

// Share of sales by tipe jual, for the chosen month or the year to that month
const SalesMix = ({ trend, month, tokens }) => {
  const [range, setRange] = useState('bulan')
  const bulan = Number(month.slice(5))
  const year = month.slice(0, 4)
  const rows =
    range === 'bulan'
      ? trend.filter((t) => t.bulan === bulan)
      : trend.filter((t) => t.bulan <= bulan)
  const reguler = rows.reduce((s, t) => s + t.reguler, 0)
  const eKatalog = rows.reduce((s, t) => s + t.eKatalog, 0)
  const total = reguler + eKatalog
  const slices = [
    { key: 'reguler', label: 'Reguler', value: reguler, color: tokens.series1, swatch: 1 },
    { key: 'ekatalog', label: 'E-Katalog', value: eKatalog, color: tokens.series2, swatch: 2 },
  ]
  const periodLabel =
    range === 'bulan'
      ? `${BULAN_PANJANG[bulan - 1]} ${year}`
      : bulan === 1
        ? `Januari ${year}`
        : `Januari–${BULAN_PANJANG[bulan - 1]} ${year}`

  const data = {
    labels: slices.map((s) => s.label),
    datasets: [
      {
        data: slices.map((s) => s.value),
        backgroundColor: slices.map((s) => s.color),
        borderColor: tokens.surface,
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  }

  const options = {
    maintainAspectRatio: false,
    layout: { padding: 8 },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) =>
            `${ctx.label}: ${rupiahShort(ctx.parsed)} (${total > 0 ? pct((ctx.parsed / total) * 100) : '–'})`,
        },
      },
    },
  }

  return (
    <Panel
      title="Tren penjualan per tipe jual"
      note={`Porsi Reguler dan E-Katalog, ${periodLabel}`}
      action={
        <button
          type="button"
          className="dash-link"
          onClick={() => setRange((v) => (v === 'bulan' ? 'tahun' : 'bulan'))}
        >
          {range === 'bulan' ? 'Lihat s.d. bulan ini' : 'Lihat bulan ini saja'}
        </button>
      }
    >
      {total <= 0 ? (
        <p className="dash-empty">Belum ada penjualan di periode ini.</p>
      ) : (
        <div className="dash-mix">
          <div className="dash-mix__chart">
            <CChartPie data={data} options={options} plugins={[pieSliceLabels]} />
          </div>
          <ul className="dash-mix__legend">
            {slices.map((s) => (
              <li key={s.key}>
                <span className={`dash-swatch dash-swatch--${s.swatch}`} aria-hidden="true" />
                <span className="dash-mix__label">{s.label}</span>
                <strong title={rupiahFull(s.value)}>{rupiahShort(s.value)}</strong>
              </li>
            ))}
            <li className="dash-mix__total">
              <span className="dash-mix__label">Total</span>
              <strong title={rupiahFull(total)}>{rupiahShort(total)}</strong>
            </li>
          </ul>
        </div>
      )}
    </Panel>
  )
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Branch picker as pills: the highlight slides to the chosen branch. Arrow keys
// move focus, Enter/Space picks, so browsing does not refetch on every key.
const CabangTabs = ({ value, options, onChange, controls }) => {
  const listRef = useRef(null)
  const [indicator, setIndicator] = useState(null)
  const [ready, setReady] = useState(false)
  const items = useMemo(() => [{ kode: '', nama: 'Semua cabang' }, ...options], [options])

  const measure = useCallback(() => {
    const active = listRef.current?.querySelector('[aria-selected="true"]')
    if (!active) return
    setIndicator({ left: active.offsetLeft, width: active.offsetWidth })
  }, [])

  useLayoutEffect(() => {
    measure()
  }, [measure, value, items])

  // First placement jumps; only later moves animate
  useEffect(() => {
    if (!indicator || ready) return
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [indicator, ready])

  // Re-measure when fonts load or the layout resizes
  useEffect(() => {
    const list = listRef.current
    if (!list || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(list)
    Array.from(list.children).forEach((el) => ro.observe(el))
    return () => ro.disconnect()
  }, [measure, items])

  // Keep the chosen pill visible when the row scrolls sideways
  useEffect(() => {
    const list = listRef.current
    const active = list?.querySelector('[aria-selected="true"]')
    if (!list || !active) return
    const left = active.offsetLeft - 8
    const right = active.offsetLeft + active.offsetWidth + 8
    let target = null
    if (left < list.scrollLeft) target = left
    else if (right > list.scrollLeft + list.clientWidth) target = right - list.clientWidth
    if (target !== null) {
      list.scrollTo({ left: target, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    }
  }, [value])

  const onKeyDown = (e) => {
    const tabs = Array.from(listRef.current.querySelectorAll('[role="tab"]'))
    const i = tabs.indexOf(document.activeElement)
    if (i < 0) return
    let next = null
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = tabs.length - 1
    if (next === null) return
    e.preventDefault()
    tabs[next].focus()
  }

  return (
    <div
      ref={listRef}
      className={`dash-pills ${ready ? 'is-ready' : ''}`}
      role="tablist"
      aria-label="Cabang"
      onKeyDown={onKeyDown}
    >
      {indicator && (
        <span
          className="dash-pills__indicator"
          aria-hidden="true"
          style={{ width: indicator.width, transform: `translateX(${indicator.left}px)` }}
        />
      )}
      {items.map((c) => {
        const selected = c.kode === value
        return (
          <button
            key={c.kode || '__all'}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={controls}
            tabIndex={selected ? 0 : -1}
            className={`dash-pills__tab ${selected ? 'is-active' : ''}`}
            onClick={() => onChange(c.kode)}
          >
            {c.nama}
          </button>
        )
      })}
    </div>
  )
}

const Kpi = ({ label, value, title, children }) => (
  <div className="dash-kpi">
    <p className="dash-kpi__label">{label}</p>
    <p className="dash-kpi__value" title={title}>
      {value}
    </p>
    <div className="dash-kpi__meta">{children}</div>
  </div>
)

// Rupiah input: digits only, shown with thousand separators
const parseRupiah = (text) => {
  const digits = String(text).replace(/\D/g, '')
  return digits === '' ? null : Number(digits)
}
const formatInput = (v) => (v === null || v === undefined ? '' : nf(0).format(v))

const TargetSettings = ({ visible, month, monthLabel, onClose, onSaved }) => {
  const [rows, setRows] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | saving
  const [error, setError] = useState('')

  useEffect(() => {
    if (!visible) return
    setStatus('loading')
    setError('')
    axios
      .get(`${ENDPOINT_URL}dashboard/targets?month=${month}`)
      .then((res) => setRows(res.data.cabang))
      .catch((err) => setError(err.response?.data?.error || 'Target tidak dapat dimuat.'))
      .finally(() => setStatus('idle'))
  }, [visible, month])

  const update = (kode, key, text) =>
    setRows((prev) => prev.map((r) => (r.kode === kode ? { ...r, [key]: parseRupiah(text) } : r)))

  const total = (key) => rows.reduce((s, r) => s + (r[key] || 0), 0)

  const save = async () => {
    setStatus('saving')
    setError('')
    try {
      await axios.put(`${ENDPOINT_URL}dashboard/targets`, {
        month,
        targets: rows.map(({ kode, sales, collection }) => ({ kode, sales, collection })),
      })
      onSaved()
    } catch (err) {
      setError(err.response?.data?.error || 'Target gagal disimpan. Coba lagi.')
    } finally {
      setStatus('idle')
    }
  }

  return (
    <CModal
      visible={visible}
      onClose={onClose}
      size="lg"
      alignment="center"
      className="dash-target-modal"
    >
      <CModalHeader>
        <CModalTitle>Target {monthLabel}</CModalTitle>
      </CModalHeader>
      <CModalBody>
        <p className="dash-target-form__hint">
          Isi target per cabang dalam rupiah. Kosongkan cabang yang tidak punya target. Target semua
          cabang adalah jumlah dari target per cabang.
        </p>
        {error && (
          <div className="dash-error" role="alert">
            <span>{error}</span>
          </div>
        )}
        {status === 'loading' ? (
          <div className="dash-loading">Memuat target…</div>
        ) : (
          <div className="dash-target-form">
            <table className="dash-table">
              <thead>
                <tr>
                  <th scope="col">Cabang</th>
                  <th scope="col" className="num">
                    Target sales (Rp)
                  </th>
                  <th scope="col" className="num">
                    Target collection (Rp)
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.kode}>
                    <td>{r.nama}</td>
                    {['sales', 'collection'].map((key) => (
                      <td key={key} className="num">
                        <input
                          type="text"
                          inputMode="numeric"
                          className="form-control"
                          aria-label={`Target ${key} ${r.nama}`}
                          value={formatInput(r[key])}
                          onChange={(e) => update(r.kode, key, e.target.value)}
                          placeholder="Belum diset"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Semua cabang</th>
                  <td className="num">{rupiahFull(total('sales'))}</td>
                  <td className="num">{rupiahFull(total('collection'))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </CModalBody>
      <CModalFooter>
        <CButton color="secondary" variant="ghost" onClick={onClose}>
          Batal
        </CButton>
        <CButton color="primary" onClick={save} disabled={status !== 'idle' || rows.length === 0}>
          {status === 'saving' && <CSpinner size="sm" className="me-2" />}
          Simpan target
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

const TargetKpi = ({ label, metric, canEdit }) => {
  const { target } = metric
  return (
    <Kpi
      label={label}
      value={target === null ? 'Belum diset' : rupiahShort(target)}
      title={target === null ? undefined : rupiahFull(target)}
    >
      {target === null ? (
        <span>{canEdit ? 'Atur lewat tombol pengaturan' : 'Target belum ditetapkan'}</span>
      ) : metric.pencapaian >= target ? (
        <span className="is-up">Terlampaui {rupiahShort(metric.pencapaian - target)}</span>
      ) : (
        <span>Kurang {rupiahShort(target - metric.pencapaian)} lagi</span>
      )}
    </Kpi>
  )
}

const AchievementKpi = ({ label, metric }) => {
  const { target, pencapaian } = metric
  const ratio = target > 0 ? (pencapaian / target) * 100 : null
  return (
    <Kpi label={label} value={rupiahShort(pencapaian)} title={rupiahFull(pencapaian)}>
      {ratio === null ? (
        <span>Belum ada target pembanding</span>
      ) : (
        <>
          <span className={ratio >= 100 ? 'is-up' : ''}>{pct(ratio, 2)} dari target</span>
          <span
            className={`dash-progress ${ratio >= 100 ? 'is-done' : ''}`}
            role="progressbar"
            aria-label={`${label}: ${pct(ratio, 2)} dari target`}
            aria-valuenow={Math.round(ratio)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${Math.min(ratio, 100)}%` }} />
          </span>
        </>
      )}
    </Kpi>
  )
}

const Dashboard = () => {
  const { user } = useAuth()
  const rootRef = useRef(null)
  const tokens = useThemeTokens(rootRef)
  const months = useMemo(monthOptions, [])

  const [month, setMonth] = useState(months[0].value)
  const [cabang, setCabang] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showTargets, setShowTargets] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ month })
      if (cabang) params.set('cabang', cabang)
      const res = await axios.get(`${ENDPOINT_URL}dashboard/summary?${params}`)
      setData(res.data)
    } catch (err) {
      setError(
        err.response?.data?.error ||
          'Data dashboard tidak dapat dimuat. Periksa koneksi lalu coba lagi.',
      )
    } finally {
      setLoading(false)
    }
  }, [month, cabang])

  useEffect(() => {
    load()
  }, [load])

  const canChooseCabang = data?.scope?.canChooseCabang
  // Comes with the summary, from the same database as the targets
  const cabangList = data?.scope?.cabangList || []

  const p = data?.penjualan
  const ar = data?.piutang
  const target = data?.target
  const monthIdx = Number(month.slice(5)) - 1
  const monthLabel = `${BULAN_PANJANG[monthIdx]} ${month.slice(0, 4)}`

  const overdueAll = ar ? ar.aging.slice(1).reduce((s, a) => s + a.value, 0) : 0

  const grupRows = useMemo(() => {
    if (!p) return []
    const top = p.perGrup.slice(0, 7)
    const rest = p.perGrup.slice(7)
    const rows = top.map((g) => ({
      key: g.grup,
      label: g.grup,
      value: g.penjualan,
      pelanggan: g.pelanggan,
    }))
    if (rest.length > 0) {
      rows.push({
        key: '__lainnya',
        label: `Lainnya (${rest.length} grup)`,
        value: rest.reduce((s, g) => s + g.penjualan, 0),
        pelanggan: rest.reduce((s, g) => s + g.pelanggan, 0),
      })
    }
    return rows
  }, [p])

  const scopeName = (() => {
    if (!data) return ''
    if (data.scope.cabang.length === 0) return 'Semua cabang'
    const found = cabangList.find((c) => c.kode === data.scope.cabang[0])
    return found?.nama || p?.perCabang[0]?.nama || `Cabang ${data.scope.cabang.join(', ')}`
  })()

  return (
    <div className="dash" ref={rootRef}>
      <div className="dash-top">
        <div>
          <h1 className="dash-title">Ringkasan bisnis</h1>
          <p className="dash-subtitle">
            {user?.FullName ? `Halo, ${user.FullName}. ` : ''}
            {data
              ? `${scopeName}, data per ${formatTanggal(data.period.asOfDate)}.`
              : 'Memuat data…'}
          </p>
        </div>
        <div className="dash-filters">
          <label className="dash-filter">
            <span>Periode</span>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="form-select"
            >
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {canChooseCabang && (
        <CabangTabs value={cabang} options={cabangList} onChange={setCabang} controls="dash-body" />
      )}

      {error && (
        <div className="dash-error" role="alert">
          <span>{error}</span>
          <button type="button" className="dash-link" onClick={load}>
            Coba lagi
          </button>
        </div>
      )}

      {!data && loading && <div className="dash-loading">Memuat data dashboard…</div>}

      {data && tokens && (
        <div
          id="dash-body"
          className={`dash-body ${loading ? 'is-loading' : ''}`}
          aria-busy={loading}
        >
          {target && (
            <section className="dash-target" aria-labelledby="dash-target-title">
              <header className="dash-target__head">
                <div>
                  <h2 id="dash-target-title" className="dash-panel__title">
                    Target vs pencapaian
                  </h2>
                  <p className="dash-panel__note">
                    {monthLabel}, {scopeName.toLowerCase()}
                  </p>
                </div>
                {target.canEdit && (
                  <button
                    type="button"
                    className="dash-icon-btn"
                    onClick={() => setShowTargets(true)}
                    aria-label="Atur target bulanan"
                    title="Atur target bulanan"
                  >
                    <CIcon icon={cilSettings} />
                  </button>
                )}
              </header>
              <div className="dash-kpis">
                <TargetKpi label="Target sales" metric={target.sales} canEdit={target.canEdit} />
                <AchievementKpi label="Pencapaian sales" metric={target.sales} />
                <TargetKpi
                  label="Target collection"
                  metric={target.collection}
                  canEdit={target.canEdit}
                />
                <AchievementKpi label="Pencapaian collection" metric={target.collection} />
              </div>
            </section>
          )}

          <div className="dash-grid">
            <SalesTrend
              trend={p.trend}
              month={data.period.month}
              isCurrentMonth={data.period.isCurrentMonth}
              asOfDate={data.period.asOfDate}
              tokens={tokens}
            />

            <SalesMix trend={p.trend} month={data.period.month} tokens={tokens} />

            {data.scope.cabang.length !== 1 && (
              <Panel title="Penjualan per cabang" note={monthLabel}>
                {p.perCabang.length === 0 ? (
                  <p className="dash-empty">Belum ada penjualan di periode ini.</p>
                ) : (
                  <RankList
                    rows={p.perCabang.map((c) => ({
                      key: c.kode,
                      label: c.nama,
                      value: c.penjualan,
                    }))}
                    max={Math.max(...p.perCabang.map((c) => c.penjualan))}
                    renderValue={(r) => (
                      <>
                        {rupiahShort(r.value)}
                        <small>{p.penjualan > 0 ? pct((r.value / p.penjualan) * 100) : '–'}</small>
                      </>
                    )}
                  />
                )}
              </Panel>
            )}

            {ar && (
              <Panel
                title="Umur piutang"
                note={`Menurut hari lewat jatuh tempo, posisi ${formatTanggal(ar.asOf)}. ${count(ar.faktur)} faktur belum lunas.`}
              >
                <RankList
                  rows={ar.aging.map((a) => ({ key: a.bucket, label: a.bucket, value: a.value }))}
                  max={Math.max(...ar.aging.map((a) => a.value))}
                  highlight={(r) => r.key === '> 90 hari' && r.value > 0}
                  renderValue={(r) => (
                    <>
                      {rupiahShort(r.value)}
                      <small>{ar.total > 0 ? pct((r.value / ar.total) * 100) : '–'}</small>
                    </>
                  )}
                />
                <p className="dash-foot">
                  Total lewat jatuh tempo {rupiahShort(overdueAll)} (
                  {ar.total > 0 ? pct((overdueAll / ar.total) * 100) : '0%'} dari piutang).
                </p>
              </Panel>
            )}

            <Panel title="Penjualan per grup pelanggan" note={monthLabel}>
              {grupRows.length === 0 ? (
                <p className="dash-empty">Belum ada penjualan di periode ini.</p>
              ) : (
                <RankList
                  rows={grupRows}
                  max={Math.max(...grupRows.map((g) => g.value))}
                  renderValue={(r) => (
                    <>
                      {rupiahShort(r.value)}
                      <small>{count(r.pelanggan)} plg</small>
                    </>
                  )}
                />
              )}
            </Panel>

            <Panel
              title="Produk terlaris"
              note={`10 teratas menurut nilai penjualan, ${monthLabel}`}
            >
              <TopTable
                rows={p.topProduk.map((r) => ({
                  key: r.kode,
                  primary: r.nama,
                  secondary: r.kode,
                  value: r.penjualan,
                }))}
              />
            </Panel>

            <Panel
              title="Pelanggan teratas"
              note={`10 teratas menurut nilai penjualan, ${monthLabel}`}
            >
              <TopTable
                rows={p.topPelanggan.map((r) => ({
                  key: `${r.kode}-${r.cabang}`,
                  primary: r.nama,
                  secondary: `${r.kode}${r.cabang ? `, ${r.cabang}` : ''}`,
                  value: r.penjualan,
                }))}
              />
            </Panel>
          </div>

          <p className="dash-footnote">
            Nilai penjualan = harga jual × qty sebelum PPN, sama dengan Total Penjualan di Laporan
            PNL. {monthLabel}: Total Penjualan {rupiahFull(p.penjualan)} − retur{' '}
            {rupiahFull(p.retur)} − diskon distributor {rupiahFull(p.diskonDistributor)} = Penjualan
            Bersih {rupiahFull(p.penjualanBersih)}. Faktur klaim diskon (DSI) tidak ikut dihitung.
            {target &&
              ' Pencapaian sales = total penjualan − retur, sama dengan Laporan Penjualan. Pencapaian collection = pelunasan piutang di bulan ini termasuk SSP, tanpa pembayaran faktur klaim diskon (DSI).'}
          </p>
        </div>
      )}

      {target?.canEdit && (
        <TargetSettings
          visible={showTargets}
          month={month}
          monthLabel={monthLabel}
          onClose={() => setShowTargets(false)}
          onSaved={() => {
            setShowTargets(false)
            load()
          }}
        />
      )}
    </div>
  )
}

const TopTable = ({ rows }) => {
  if (rows.length === 0) return <p className="dash-empty">Belum ada penjualan di periode ini.</p>
  const max = Math.max(...rows.map((r) => r.value))
  return (
    <ol className="dash-top-list">
      {rows.map((r, i) => (
        <li key={r.key} className="dash-top-list__row">
          <span className="dash-top-list__rank">{i + 1}</span>
          <span className="dash-top-list__name">
            <span title={r.primary}>{r.primary}</span>
            <small>{r.secondary}</small>
          </span>
          <span className="dash-top-list__value" title={rupiahFull(r.value)}>
            {rupiahShort(r.value)}
          </span>
          <span className="dash-top-list__track" aria-hidden="true">
            <span style={{ width: `${max > 0 ? (Math.max(r.value, 0) / max) * 100 : 0}%` }} />
          </span>
        </li>
      ))}
    </ol>
  )
}

export default Dashboard
