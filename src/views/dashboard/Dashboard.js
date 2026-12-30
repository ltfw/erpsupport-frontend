import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { Chart } from 'chart.js'
import { Settings } from 'lucide-react'
import { BarChart, LineChart, PieChart } from '../../components/charts/Chart'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/ui/spinner'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import AsyncSelect from 'react-select/async'
import selectStyles from '@/lib/react-select-styles'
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

// dd/mm/yy (hh:mm), for when the figures were read
const formatPosisi = (iso, time) => {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y.slice(2)}${time ? ` (${time})` : ''}`
}

const monthOptions = () => {
  const now = new Date()
  return Array.from({ length: 24 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    return { value, label: `${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}` }
  })
}

// Re-read CSS tokens when the light/dark theme changes, so chart colors follow it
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
        strong: v('--dash-text'),
        critical: v('--dash-critical'),
        group: v('--dash-group'),
        grid: v('--dash-grid'),
        seqStart: v('--dash-seq-start'),
        seqEnd: v('--dash-seq-end'),
        font: s.fontFamily || 'sans-serif',
        onDark: '#fff',
        onLight: v('--dash-text') || '#000',
      })
      // Axis ticks and tooltips use the app typeface too
      Chart.defaults.font.family = s.fontFamily || Chart.defaults.font.family
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      attributes: true,
      // useColorMode toggles .dark on <html>
      attributeFilter: ['class'],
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

const TIPE_JUAL_PARTS = [
  { key: 'reguler', label: 'Reguler' },
  { key: 'eKatalog', label: 'E-Katalog' },
]
const SUBDIST_PARTS = [
  { key: 'nonSubdist', label: 'Non subdist' },
  { key: 'subdist', label: 'Subdist' },
]

// Sales per month, stacked by two parts of the total. parts: [bottom, top], each { key, label }
const SalesTrend = ({ title, note, parts, trend, isCurrentMonth, asOfDate, tokens }) => {
  const [showTable, setShowTable] = useState(false)
  const [bottom, top] = parts
  const totalOf = (t) => t[bottom.key] + t[top.key]
  const lastIdx = trend.length - 1
  // Axis unit follows the scale: miliar for company-wide, juta for a small cabang
  const peak = Math.max(0, ...trend.map(totalOf))
  const axisTick = (v) => {
    if (v === 0) return '0'
    return peak >= 2e9 ? `Rp ${nf(0).format(v / 1e9)} M` : `Rp ${nf(0).format(v / 1e6)} jt`
  }
  // The running month says how far its sales go
  const day = Number(asOfDate.slice(8))
  const isRunning = (i) => i === lastIdx && isCurrentMonth
  const labelOf = (t, i) => `${BULAN[t.bulan - 1]}${isRunning(i) ? ` (s.d. ${day})` : ''}`

  const data = {
    // On two lines, so the months stay upright in a half-width card
    labels: trend.map((t, i) =>
      isRunning(i) ? [BULAN[t.bulan - 1], day === 1 ? '1' : `1–${day}`] : BULAN[t.bulan - 1],
    ),
    datasets: [
      {
        label: bottom.label,
        data: trend.map((t) => t[bottom.key]),
        backgroundColor: tokens.series1,
        borderColor: tokens.surface,
        borderWidth: { top: 2 },
        borderSkipped: 'bottom',
        borderRadius: { bottomLeft: 4, bottomRight: 4 },
        stack: 'sales',
      },
      {
        label: top.label,
        data: trend.map((t) => t[top.key]),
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
          title: ([item]) => labelOf(trend[item.dataIndex], item.dataIndex),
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
      title={title}
      note={note}
      className="dash-panel--trend"
      action={
        <Button variant="link" size="sm" onClick={() => setShowTable((v) => !v)}>
          {showTable ? 'Tampilkan grafik' : 'Tampilkan tabel'}
        </Button>
      }
    >
      <div className="dash-legend">
        <span className="dash-legend__item">
          <span className="dash-swatch dash-swatch--1" />
          {bottom.label}
        </span>
        <span className="dash-legend__item">
          <span className="dash-swatch dash-swatch--2" />
          {top.label}
        </span>
      </div>
      {showTable ? (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th scope="col">Bulan</th>
                <th scope="col" className="num">
                  {bottom.label}
                </th>
                <th scope="col" className="num">
                  {top.label}
                </th>
                <th scope="col" className="num">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {trend.map((t, i) => (
                <tr key={t.bulan}>
                  <td>{labelOf(t, i)}</td>
                  <td className="num">{rupiahFull(t[bottom.key])}</td>
                  <td className="num">{rupiahFull(t[top.key])}</td>
                  <td className="num">{rupiahFull(totalOf(t))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="dash-chart">
          <BarChart data={data} options={options} />
        </div>
      )}
    </Panel>
  )
}

// Draws each slice's share inside the pie; slices under ~4% are left to the tooltip
const pieSliceLabels = {
  id: 'dashPieSliceLabels',
  afterDatasetsDraw(chart, _args, opts) {
    const meta = chart.getDatasetMeta(0)
    const values = chart.data.datasets[0]?.data || []
    const total = values.reduce((s, v) => s + (v > 0 ? v : 0), 0)
    if (!meta || total <= 0) return
    const { ctx } = chart
    ctx.save()
    ctx.font = `700 14px ${opts.font}`
    ctx.fillStyle = opts.color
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

// Prints each line's value at its last point, the chosen month: above it, or below for the lower of
// two lines that end close together
const lineEndLabel = {
  id: 'dashLineEndLabel',
  afterDatasetsDraw(chart, _args, opts) {
    const ends = chart.data.datasets
      .map((_, i) => ({ point: chart.getDatasetMeta(i).data.at(-1), text: opts.texts?.[i] }))
      .filter((e) => e.point && e.text)
      .map((e) => ({ ...e.point.getProps(['x', 'y'], true), text: e.text }))
      .sort((a, b) => a.y - b.y)
    const { ctx } = chart
    ctx.save()
    ctx.font = `700 13px ${opts.font}`
    ctx.fillStyle = opts.color
    ctx.textAlign = 'right'
    ends.forEach(({ x, y, text }, i) => {
      const below = i > 0 && y - ends[i - 1].y < 26
      ctx.textBaseline = below ? 'top' : 'bottom'
      ctx.fillText(text, x + 6, below ? y + 9 : y - 9)
    })
    ctx.restore()
  },
}

// Small line chart, January to the chosen month, that fills the rest of its card.
// lines: [{ label, color, points: [{ bulan, value, detail }] }], over the same months; needs two
// months with a value to be a trend.
const MonthLine = ({ title, change, lines, format, tick, max, tokens }) => {
  const { points } = lines[0]
  if (points.filter((d) => d.value !== null).length < 2) return null
  const last = points.length - 1

  const data = {
    labels: points.map((d) => BULAN[d.bulan - 1]),
    datasets: lines.map((line) => ({
      label: line.label,
      data: line.points.map((d) => d.value),
      borderColor: line.color,
      backgroundColor: line.color,
      borderWidth: 2,
      pointRadius: line.points.map((_, i) => (i === last ? 4 : 2)),
      pointHoverRadius: 5,
      clip: false,
    })),
  }

  const options = {
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    layout: { padding: { top: 24, right: 8 } },
    plugins: {
      dashLineEndLabel: {
        color: tokens.strong,
        font: tokens.font,
        texts: lines.map(({ points: p }) => (p[last].value === null ? '' : format(p[last].value))),
      },
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) =>
            lines.length > 1
              ? `${ctx.dataset.label}: ${format(ctx.parsed.y)}`
              : format(ctx.parsed.y),
          afterLabel: (ctx) => lines[ctx.datasetIndex].points[ctx.dataIndex].detail,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: tokens.text },
        border: { display: false },
      },
      y: {
        beginAtZero: true,
        max,
        border: { display: false },
        grid: { color: tokens.grid },
        ticks: { color: tokens.text, maxTicksLimit: 4, callback: tick },
      },
    },
  }

  return (
    <div className="dash-share">
      <div className="dash-share__head">
        <h3 className="dash-share__title">{title}</h3>
        {change && <span className="dash-share__change">{change}</span>}
      </div>
      <div className="dash-share__chart">
        <LineChart
          data={data}
          options={options}
          plugins={[lineEndLabel]}
          aria-label={`${title}. ${lines
            .map(
              (line) =>
                `${line.label}: ${line.points
                  .map(
                    (d) =>
                      `${BULAN[d.bulan - 1]} ${d.value === null ? 'tidak ada' : format(d.value)}`,
                  )
                  .join(', ')}`,
            )
            .join('. ')}`}
        />
      </div>
    </div>
  )
}

// "Naik 2,3 poin dari Oktober", from the last two months; null when either has no value.
// Compares the rounded figures, so the text agrees with the numbers on screen.
const changeText = (points, digits, unit) => {
  const [before, now] = points.slice(-2)
  if (!now || now.value === null || before.value === null) return null
  const scale = 10 ** digits
  const diff = (Math.round(now.value * scale) - Math.round(before.value * scale)) / scale
  const prevMonth = BULAN_PANJANG[before.bulan - 1]
  if (diff === 0) return `Sama dengan ${prevMonth}`
  return `${diff > 0 ? 'Naik' : 'Turun'} ${nf(digits).format(Math.abs(diff))} ${unit} dari ${prevMonth}`
}

// Reguler's and E-Katalog's share of sales month by month. The two always move by the same number of
// points in opposite directions, so the change is told for E-Katalog only.
const TipeJualShare = ({ trend, tokens }) => {
  const shareOfMonth = (key) =>
    trend.map((t) => {
      const total = t.reguler + t.eKatalog
      return {
        bulan: t.bulan,
        value: total > 0 ? (t[key] / total) * 100 : null,
        detail: rupiahShort(t[key]),
      }
    })
  const reguler = shareOfMonth('reguler')
  const eKatalog = shareOfMonth('eKatalog')
  const change = changeText(eKatalog, 1, 'poin')
  return (
    <MonthLine
      title="Porsi per bulan"
      change={change && `E-Katalog ${change[0].toLowerCase()}${change.slice(1)}`}
      lines={[
        { label: 'Reguler', color: tokens.series1, points: reguler },
        { label: 'E-Katalog', color: tokens.series2, points: eKatalog },
      ]}
      format={(v) => pct(v)}
      tick={(v) => `${nf(0).format(v)}%`}
      max={100}
      tokens={tokens}
    />
  )
}

const DOAR_BASIS_OPTIONS = [
  { value: 'dpp', label: 'DPP' },
  { value: 'net', label: 'NET+PPN' },
]

const DOAR_BASIS = {
  dpp: { piutang: 'Piutang DPP', penjualan: 'Penjualan HNA' },
  net: { piutang: 'Piutang DPP + PPN', penjualan: 'Penjualan NET + PPN' },
}

// Whether the Satoria group and the invoices under Outlet bermasalah count
const DOAR_SCOPE_OPTIONS = [
  { value: 'include', label: 'Include' },
  { value: 'exclude', label: 'Exclude' },
]

const DOAR_SCOPE_NOTE = {
  include: 'termasuk Satoria Group dan outlet bermasalah',
  exclude: 'di luar Satoria Group dan faktur outlet bermasalah',
}

const DOAR_VIEW_OPTIONS = [
  { value: 'chart', label: 'Grafik' },
  { value: 'table', label: 'Tabel' },
]

// Every month's DOAR and the figures behind it, the chosen month on top
const DoarTable = ({ doar, basis, isCurrentMonth, asOfDate }) => (
  <div className="dash-table-wrap dash-doar-table" id="dash-doar" tabIndex={0}>
    <table className="dash-table">
      <thead>
        <tr>
          <th scope="col">Bulan</th>
          <th scope="col" className="num">
            DOAR (hari)
          </th>
          <th scope="col" className="num">
            {basis.piutang}
          </th>
          <th scope="col" className="num">
            {basis.penjualan}
          </th>
          <th scope="col" className="num">
            Hari
          </th>
        </tr>
      </thead>
      <tbody>
        {[...doar].reverse().map((d, i) => (
          <tr key={d.bulan}>
            <td>
              {BULAN[d.bulan - 1]}
              {i === 0 && isCurrentMonth && ` (s.d. ${Number(asOfDate.slice(8))})`}
            </td>
            <td className="num dash-doar-table__value">
              {d.hari === null ? '–' : nf(1).format(d.hari)}
            </td>
            <td className="num">{d.piutang === null ? '–' : rupiahFull(d.piutang)}</td>
            <td className="num">{rupiahFull(d.penjualan)}</td>
            <td className="num">{d.jumlahHari}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

// DOAR (days of outstanding receivable) of the chosen month, with the figures behind it
const DoarCard = ({ doar: months, month, isCurrentMonth, asOfDate, tokens }) => {
  const [basisKey, setBasisKey] = useState('dpp')
  const [scope, setScope] = useState('exclude')
  const [view, setView] = useState('chart')
  const basis = DOAR_BASIS[basisKey]
  const doar = months.map((d) => ({
    bulan: d.bulan,
    jumlahHari: d.jumlahHari,
    ...d[scope][basisKey],
  }))
  const now = doar[doar.length - 1]
  const year = month.slice(0, 4)
  const monthLabel = `${BULAN_PANJANG[now.bulan - 1]} ${year}`
  const posisi = isCurrentMonth
    ? formatTanggal(asOfDate)
    : formatTanggal(`${month}-${now.jumlahHari}`)
  const hari = (v) => `${nf(1).format(v)} hari`
  const points = doar.map((d) => ({
    bulan: d.bulan,
    value: d.hari,
    detail:
      d.hari === null
        ? ''
        : [
            `${basis.piutang} ${rupiahShort(d.piutang)}`,
            `${basis.penjualan} ${rupiahShort(d.penjualan)}`,
          ],
  }))

  return (
    <Panel
      title="DOAR"
      note={`${monthLabel}, ${DOAR_SCOPE_NOTE[scope]}`}
      className="dash-panel--mix"
      action={
        <div className="dash-doar-switches">
          <PillTabs
            items={DOAR_VIEW_OPTIONS}
            value={view}
            onChange={setView}
            label="Tampilan DOAR"
            controls="dash-doar"
            compact
          />
          <PillTabs
            items={DOAR_BASIS_OPTIONS}
            value={basisKey}
            onChange={setBasisKey}
            label="Dasar perhitungan DOAR"
            controls="dash-doar"
            compact
          />
          <PillTabs
            items={DOAR_SCOPE_OPTIONS}
            value={scope}
            onChange={setScope}
            label="Satoria Group dan outlet bermasalah"
            controls="dash-doar"
            compact
          />
        </div>
      }
    >
      {view === 'table' ? (
        <DoarTable doar={doar} basis={basis} isCurrentMonth={isCurrentMonth} asOfDate={asOfDate} />
      ) : (
        <>
          <div className="dash-doar" id="dash-doar">
            <p className="dash-doar__value">
              {now.hari === null ? '–' : nf(1).format(now.hari)}
              {now.hari !== null && <span> hari</span>}
            </p>
            <dl className="dash-doar__parts">
              <div>
                <dt>
                  {basis.piutang} per {posisi}
                </dt>
                <dd title={now.piutang === null ? undefined : rupiahFull(now.piutang)}>
                  {now.piutang === null ? '–' : rupiahShort(now.piutang)}
                </dd>
              </div>
              <div>
                <dt>{basis.penjualan}</dt>
                <dd title={rupiahFull(now.penjualan)}>{rupiahShort(now.penjualan)}</dd>
              </div>
              <div>
                <dt>Jumlah hari</dt>
                <dd>{now.jumlahHari}</dd>
              </div>
            </dl>
            {now.hari === null && (
              <p className="dash-doar__note">
                {now.piutang === null
                  ? 'Data piutang baru tersedia mulai Maret 2025.'
                  : 'Belum ada penjualan di bulan ini.'}
              </p>
            )}
          </div>
          <MonthLine
            title="DOAR per bulan"
            // A running month has sales for part of its days only, so it isn't comparable yet
            change={
              isCurrentMonth
                ? `Sementara, penjualan s.d. ${Number(asOfDate.slice(8))} ${BULAN[now.bulan - 1]}`
                : changeText(points, 1, 'hari')
            }
            lines={[{ label: 'DOAR', color: tokens.series1, points }]}
            format={hari}
            tick={(v) => nf(0).format(v)}
            tokens={tokens}
          />
        </>
      )}
    </Panel>
  )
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
      dashPieSliceLabels: { color: tokens.onDark, font: tokens.font },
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
      className="dash-panel--mix"
      action={
        <Button
          variant="link"
          size="sm"
          onClick={() => setRange((v) => (v === 'bulan' ? 'tahun' : 'bulan'))}
        >
          {range === 'bulan' ? 'Lihat s.d. bulan ini' : 'Lihat bulan ini saja'}
        </Button>
      }
    >
      {total <= 0 ? (
        <p className="dash-empty">Belum ada penjualan di periode ini.</p>
      ) : (
        <div className="dash-mix">
          <div className="dash-mix__chart">
            <PieChart data={data} options={options} plugins={[pieSliceLabels]} />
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
      <TipeJualShare trend={trend} tokens={tokens} />
    </Panel>
  )
}

// ---- Penjualan per cabang: ranked bars ----

const hexToRgb = (hex) => {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// Rank-ordered shades between two theme colours, darkest for the largest cabang
const shadeScale = (start, end, count) => {
  const a = hexToRgb(start)
  const b = hexToRgb(end)
  return Array.from({ length: count }, (_, i) => {
    const t = count > 1 ? i / (count - 1) : 0
    const c = a.map((v, k) => Math.round(v + (b[k] - v) * t))
    return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
  })
}

// Dark text on light shades, white on dark ones
const labelColorOn = (hex, onLight, onDark) => {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? onLight : onDark
}

// Shortens text with an ellipsis until it fits the given canvas width
const fitText = (ctx, text, maxWidth) => {
  if (ctx.measureText(text).width <= maxWidth) return text
  let lo = 0
  let hi = text.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (ctx.measureText(`${text.slice(0, mid)}…`).width <= maxWidth) lo = mid
    else hi = mid - 1
  }
  return `${text.slice(0, lo)}…`
}

// Value inside the bar end (or just past it when the bar is short), then a muted note after it
const barEndLabels = {
  id: 'dashBarEndLabels',
  afterDatasetsDraw(chart, _args, opts) {
    const meta = chart.getDatasetMeta(0)
    const values = chart.data.datasets[0]?.data || []
    const insideColors = chart.data.datasets[0]?.labelColors || []
    const afterLabels = chart.data.datasets[0]?.afterLabels || []
    const { ctx } = chart
    ctx.save()
    ctx.textBaseline = 'middle'
    meta.data.forEach((bar, i) => {
      const { x, y, base } = bar.getProps(['x', 'y', 'base'], true)
      const value = rupiahShort(values[i])
      ctx.font = `700 13px ${opts.font}`
      const valueWidth = ctx.measureText(value).width
      let after = x + 8
      if (x - base > valueWidth + 20) {
        ctx.textAlign = 'right'
        ctx.fillStyle = insideColors[i] || opts.onDark
        ctx.fillText(value, x - 10, y)
      } else {
        ctx.textAlign = 'left'
        ctx.fillStyle = opts.strong
        ctx.fillText(value, x + 8, y)
        after = x + 8 + valueWidth + 8
      }
      ctx.textAlign = 'left'
      ctx.font = `600 13px ${opts.font}`
      ctx.fillStyle = opts.muted
      if (afterLabels[i]) ctx.fillText(afterLabels[i], after, y)

      // Long names (products, customers) sit above their bar, using the full card width
      if (opts.labelsAbove) {
        const { height } = bar.getProps(['height'], true)
        const maxWidth = chart.chartArea.right - chart.chartArea.left
        ctx.font = `600 13px ${opts.font}`
        ctx.fillStyle = opts.strong
        ctx.textBaseline = 'bottom'
        ctx.fillText(fitText(ctx, chart.data.labels[i], maxWidth), base, y - height / 2 - 4)
        ctx.textBaseline = 'middle'
      }
    })
    ctx.restore()
  },
}

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

// Horizontal ranked bars shared by the dashboard cards. Each row:
//   { key, label, value, after?, detail?, color? }
// after = muted note past the bar (share, customer count); detail = extra tooltip line;
// color overrides the rank shade (e.g. critical receivables).
const RankBars = ({
  rows,
  tokens,
  caption,
  afterHeader = 'Keterangan',
  labelMax = 24,
  labelsAbove = false,
  id,
}) => {
  const colors = shadeScale(tokens.seqStart, tokens.seqEnd, rows.length).map(
    (c, i) => rows[i].color || c,
  )
  const peak = Math.max(0, ...rows.map((r) => r.value))
  const axisTick = (v) => {
    if (v === 0) return 'Rp 0'
    if (peak >= 2e9) return `Rp ${nf(0).format(v / 1e9)} M`
    if (peak >= 2e6) return `Rp ${nf(0).format(v / 1e6)} jt`
    return `Rp ${nf(0).format(v)}`
  }

  const data = {
    labels: rows.map((r) => r.label),
    datasets: [
      {
        data: rows.map((r) => r.value),
        backgroundColor: colors,
        // Read by barEndLabels; kept on the dataset so Chart.js doesn't treat them as indexable
        labelColors: colors.map((c) => labelColorOn(c, tokens.onLight, tokens.onDark)),
        afterLabels: rows.map((r) => r.after || ''),
        borderRadius: 6,
        borderSkipped: 'start',
        barPercentage: labelsAbove ? 0.46 : 0.78,
        categoryPercentage: 1,
      },
    ],
  }

  const options = {
    indexAxis: 'y',
    maintainAspectRatio: false,
    layout: { padding: { right: 4 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items) => rows[items[0].dataIndex].label,
          label: (ctx) => {
            const r = rows[ctx.dataIndex]
            return `${rupiahFull(ctx.parsed.x)}${r.after ? ` (${r.after})` : ''}`
          },
          afterLabel: (ctx) => rows[ctx.dataIndex].detail || '',
        },
      },
      dashBarEndLabels: {
        strong: tokens.strong,
        muted: tokens.text,
        onDark: tokens.onDark,
        font: tokens.font,
        labelsAbove,
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        // Room past the longest bar for its note
        grace: '22%',
        border: { display: false },
        grid: { color: tokens.grid },
        ticks: { color: tokens.text, maxTicksLimit: 6, callback: axisTick },
      },
      y: {
        grid: { display: false },
        border: { color: tokens.grid },
        ticks: {
          display: !labelsAbove,
          color: tokens.strong,
          font: { size: 13, family: tokens.font },
          callback(value) {
            return truncate(this.getLabelForValue(value), labelMax)
          },
        },
      },
    },
  }

  return (
    <>
      <div
        id={id}
        className="dash-bars"
        style={{ height: rows.length * (labelsAbove ? 64 : 46) + 36 }}
        aria-hidden="true"
      >
        <BarChart data={data} options={options} plugins={[barEndLabels]} />
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Nama</th>
            <th scope="col">Nilai</th>
            <th scope="col">{afterHeader}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row">
                {r.label}
                {r.detail ? `, ${r.detail}` : ''}
              </th>
              <td>{rupiahFull(r.value)}</td>
              <td>{r.after || '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

const shareOf = (value, total) => (total > 0 ? pct((value / total) * 100) : '')

const CabangSales = ({ perCabang, total, monthLabel, tokens, className }) => {
  const rows = [...perCabang]
    .sort((a, b) => b.penjualan - a.penjualan)
    .map((c) => ({
      key: c.kode,
      label: c.nama,
      value: c.penjualan,
      after: shareOf(c.penjualan, total),
    }))

  return (
    <Panel
      title="Penjualan per cabang"
      className={className}
      note={
        <>
          {monthLabel}
          <span className="dash-note-sep" aria-hidden="true">
            |
          </span>
          Total penjualan: {rupiahShort(total)}
        </>
      }
    >
      {rows.length === 0 ? (
        <p className="dash-empty">Belum ada penjualan di periode ini.</p>
      ) : (
        <RankBars
          rows={rows}
          tokens={tokens}
          caption={`Penjualan per cabang, ${monthLabel}`}
          afterHeader="Porsi"
        />
      )}
    </Panel>
  )
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Pill tabs: the highlight slides to the chosen pill. Arrow keys move focus,
// Enter/Space picks, so browsing does not refetch on every key.
// items: [{ value, label }]
const PillTabs = ({ items, value, onChange, label, controls, compact = false }) => {
  const listRef = useRef(null)
  const [indicator, setIndicator] = useState(null)
  const [ready, setReady] = useState(false)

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
      className={`dash-pills ${compact ? 'dash-pills--compact' : ''} ${ready ? 'is-ready' : ''}`}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {indicator && (
        <span
          className="dash-pills__indicator"
          aria-hidden="true"
          style={{ width: indicator.width, transform: `translateX(${indicator.left}px)` }}
        />
      )}
      {items.map((item) => {
        const selected = item.value === value
        return (
          <button
            key={item.value === '' ? '__all' : item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={controls}
            tabIndex={selected ? 0 : -1}
            className={`dash-pills__tab ${selected ? 'is-active' : ''}`}
            onClick={() => onChange(item.value)}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}

const TOP_N_OPTIONS = [
  { value: 5, label: '5 teratas' },
  { value: 10, label: '10 teratas' },
]

// Branch picker: "Semua cabang" followed by every cabang
const CabangTabs = ({ value, options, onChange, controls }) => {
  const items = useMemo(
    () => [
      { value: '', label: 'Semua cabang' },
      ...options.map((c) => ({ value: c.kode, label: c.nama })),
    ],
    [options],
  )
  return (
    <PillTabs items={items} value={value} onChange={onChange} label="Cabang" controls={controls} />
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
    <Dialog open={visible} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="dash-target-modal max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Target {monthLabel}</DialogTitle>
          <DialogDescription className="sr-only">
            Atur target sales dan collection per cabang.
          </DialogDescription>
        </DialogHeader>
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
                        <Input
                          type="text"
                          inputMode="numeric"
                          className="h-8 text-right tabular-nums"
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
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save} disabled={status !== 'idle' || rows.length === 0}>
            {status === 'saving' && <Spinner data-icon="inline-start" />}
            Simpan target
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---- Outlet bermasalah ----

const hariLewatText = (h) => {
  if (h === null || h === undefined) return ''
  if (h <= 0) return 'belum jatuh tempo'
  return `lewat ${count(h)} hari`
}

const ProblemOutlets = ({ data, onEdit }) => {
  const outlets = data.outlets
  const total = outlets.reduce((s, o) => s + o.sisa, 0)
  return (
    <Panel
      title="Outlet bermasalah"
      note={
        outlets.length > 0
          ? `${count(outlets.length)} outlet, sisa piutang ${rupiahShort(total)}`
          : 'Diisi manual oleh admin'
      }
      action={
        data.canEdit && (
          <Button
            variant="outline"
            size="icon"
            onClick={onEdit}
            aria-label="Atur outlet bermasalah"
            title="Atur outlet bermasalah"
          >
            <Settings />
          </Button>
        )
      }
    >
      {outlets.length === 0 ? (
        <div className="dash-empty">
          Belum ada outlet bermasalah.
          {data.canEdit && (
            <>
              {' '}
              <Button variant="link" size="sm" onClick={onEdit}>
                Tambah outlet
              </Button>
            </>
          )}
        </div>
      ) : (
        <ul className="dash-outlets">
          {outlets.map((o) => (
            <li key={o.kodeLgn}>
              <details className="dash-outlet">
                <summary className="dash-outlet__head">
                  <span className="dash-outlet__name">
                    <strong title={o.namaLgn}>{o.namaLgn}</strong>
                    <small>
                      {o.kodeLgn}
                      {o.cabangNama ? `, ${o.cabangNama}` : ''}
                    </small>
                  </span>
                  <span className="dash-outlet__value">
                    <strong title={rupiahFull(o.sisa)}>
                      {o.fakturOutstanding > 0 ? rupiahShort(o.sisa) : 'Lunas'}
                    </strong>
                    <small className={o.hariLewatMax > 90 ? 'is-critical' : ''}>
                      {count(o.fakturOutstanding)} dari {count(o.faktur.length)} faktur
                      {o.fakturOutstanding > 0 ? `, ${hariLewatText(o.hariLewatMax)}` : ''}
                    </small>
                  </span>
                </summary>
                {o.catatan && <p className="dash-outlet__note">{o.catatan}</p>}
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th scope="col">No. faktur</th>
                        <th scope="col">Jatuh tempo</th>
                        <th scope="col" className="num">
                          Sisa
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {o.faktur.map((f) => (
                        <tr key={f.noFaktur}>
                          <td>{f.noFaktur}</td>
                          <td>
                            {f.tglJatuhTempo ? formatTanggal(f.tglJatuhTempo) : '–'}
                            {f.sisa > 0 && f.hariLewat > 0 && (
                              <small className={f.hariLewat > 90 ? 'is-critical' : ''}>
                                {' '}
                                ({hariLewatText(f.hariLewat)})
                              </small>
                            )}
                          </td>
                          <td className="num">
                            {f.sisa > 0 ? (
                              rupiahFull(f.sisa)
                            ) : (
                              <span className="dash-paid">Lunas</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

const emptyDraft = {
  customer: null,
  invoices: [],
  selected: [],
  catatan: '',
  editing: false,
  search: '',
}

const ProblemOutletSettings = ({ visible, onClose, onSaved }) => {
  const [rows, setRows] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | saving
  const [error, setError] = useState('')
  const [draft, setDraft] = useState(emptyDraft)
  const [invoiceStatus, setInvoiceStatus] = useState('idle') // idle | loading
  const searchTimer = useRef(null)

  useEffect(() => {
    if (!visible) return
    setStatus('loading')
    setError('')
    setDraft(emptyDraft)
    axios
      .get(`${ENDPOINT_URL}dashboard/problem-outlets`)
      .then((res) =>
        setRows(
          res.data.outlets.map((o) => ({
            kodeLgn: o.kodeLgn,
            namaLgn: o.namaLgn,
            cabangNama: o.cabangNama,
            catatan: o.catatan,
            faktur: o.faktur,
          })),
        ),
      )
      .catch((err) =>
        setError(err.response?.data?.error || 'Daftar outlet bermasalah tidak dapat dimuat.'),
      )
      .finally(() => setStatus('idle'))
  }, [visible])

  // Debounced so typing a name sends one search, not one per key
  const loadCustomers = (input) =>
    new Promise((resolve) => {
      clearTimeout(searchTimer.current)
      if (input.trim().length < 2) return resolve([])
      searchTimer.current = setTimeout(() => {
        axios
          .get(`${ENDPOINT_URL}dashboard/problem-outlets/customers`, {
            params: { q: input.trim() },
          })
          .then((res) =>
            resolve(
              res.data.customers.map((c) => ({
                value: c.kodeLgn,
                label: `${c.namaLgn} (${c.kodeLgn})`,
                customer: c,
              })),
            ),
          )
          .catch(() => resolve([]))
      }, 300)
    })

  // Stored invoices that are paid by now still show, so they can be unticked
  const openInvoices = async (customer, selected, catatan, editing) => {
    setDraft({ ...emptyDraft, customer, selected, catatan, editing })
    setInvoiceStatus('loading')
    setError('')
    try {
      const res = await axios.get(`${ENDPOINT_URL}dashboard/problem-outlets/invoices`, {
        params: { customer: customer.kodeLgn },
      })
      const open = res.data.invoices
      const paid = selected
        .filter((no) => !open.some((f) => f.noFaktur === no))
        .map((no) => ({
          noFaktur: no,
          tglFaktur: null,
          tglJatuhTempo: null,
          sisa: 0,
          hariLewat: null,
        }))
      setDraft((d) => ({ ...d, invoices: [...open, ...paid] }))
    } catch (err) {
      setError(err.response?.data?.error || 'Faktur outstanding tidak dapat dimuat.')
    } finally {
      setInvoiceStatus('idle')
    }
  }

  const pickCustomer = (option) => {
    if (!option) return setDraft(emptyDraft)
    const existing = rows.find((r) => r.kodeLgn === option.value)
    if (existing) {
      editRow(existing)
      return
    }
    openInvoices(option.customer, [], '', false)
  }

  const editRow = (row) =>
    openInvoices(
      { kodeLgn: row.kodeLgn, namaLgn: row.namaLgn, cabangNama: row.cabangNama },
      row.faktur.map((f) => f.noFaktur),
      row.catatan,
      true,
    )

  const toggle = (no) =>
    setDraft((d) => ({
      ...d,
      selected: d.selected.includes(no) ? d.selected.filter((x) => x !== no) : [...d.selected, no],
    }))

  // The search only narrows what is shown; ticks on hidden invoices are kept
  const term = draft.search.trim().toLowerCase()
  const visibleInvoices = term
    ? draft.invoices.filter((f) => f.noFaktur.toLowerCase().includes(term))
    : draft.invoices
  const allSelected =
    visibleInvoices.length > 0 && visibleInvoices.every((f) => draft.selected.includes(f.noFaktur))
  // "Pilih semua" acts on the invoices currently shown
  const toggleAll = () =>
    setDraft((d) => {
      const shown = visibleInvoices.map((f) => f.noFaktur)
      return {
        ...d,
        selected: allSelected
          ? d.selected.filter((no) => !shown.includes(no))
          : [...new Set([...d.selected, ...shown])],
      }
    })

  const commitDraft = () => {
    const { customer, invoices, selected, catatan } = draft
    const faktur = invoices.filter((f) => selected.includes(f.noFaktur))
    const row = {
      kodeLgn: customer.kodeLgn,
      namaLgn: customer.namaLgn,
      cabangNama: customer.cabangNama,
      catatan: catatan.trim(),
      faktur,
    }
    setRows((prev) =>
      prev.some((r) => r.kodeLgn === row.kodeLgn)
        ? prev.map((r) => (r.kodeLgn === row.kodeLgn ? row : r))
        : [...prev, row],
    )
    setDraft(emptyDraft)
  }

  const removeRow = (kodeLgn) => {
    setRows((prev) => prev.filter((r) => r.kodeLgn !== kodeLgn))
    if (draft.customer?.kodeLgn === kodeLgn) setDraft(emptyDraft)
  }

  const save = async () => {
    if (draft.customer) {
      setError('Selesaikan dulu outlet yang sedang diisi: klik Simpan ke daftar atau Batal.')
      return
    }
    setStatus('saving')
    setError('')
    try {
      await axios.put(`${ENDPOINT_URL}dashboard/problem-outlets`, {
        outlets: rows.map((r) => ({
          kodeLgn: r.kodeLgn,
          faktur: r.faktur.map((f) => f.noFaktur),
          catatan: r.catatan,
        })),
      })
      onSaved()
    } catch (err) {
      setError(err.response?.data?.error || 'Daftar gagal disimpan. Coba lagi.')
    } finally {
      setStatus('idle')
    }
  }

  const selectedSisa = draft.invoices
    .filter((f) => draft.selected.includes(f.noFaktur))
    .reduce((s, f) => s + f.sisa, 0)

  return (
    <Dialog open={visible} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="dash-target-modal max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Outlet bermasalah</DialogTitle>
          <DialogDescription className="sr-only">
            Atur daftar outlet dan faktur bermasalah.
          </DialogDescription>
        </DialogHeader>
        <p className="dash-target-form__hint">
          Cari customer, lalu centang faktur outstanding yang bermasalah. Daftar berlaku untuk semua
          periode sampai outletnya dihapus dari daftar.
        </p>
        {error && (
          <div className="dash-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {status === 'loading' ? (
          <div className="dash-loading">Memuat daftar…</div>
        ) : (
          <>
            <section className="dash-outlet-form" aria-label="Tambah atau ubah outlet">
              <label className="dash-outlet-form__label" htmlFor="dash-outlet-customer">
                {draft.editing ? 'Ubah outlet' : 'Tambah outlet'}
              </label>
              {draft.editing ? (
                <div className="dash-outlet-form__picked">
                  <strong>{draft.customer.namaLgn}</strong>
                  <small>
                    {draft.customer.kodeLgn}
                    {draft.customer.cabangNama ? `, ${draft.customer.cabangNama}` : ''}
                  </small>
                </div>
              ) : (
                <AsyncSelect
                  inputId="dash-outlet-customer"
                  cacheOptions
                  loadOptions={loadCustomers}
                  value={
                    draft.customer
                      ? {
                          value: draft.customer.kodeLgn,
                          label: `${draft.customer.namaLgn} (${draft.customer.kodeLgn})`,
                        }
                      : null
                  }
                  onChange={pickCustomer}
                  isClearable
                  placeholder="Ketik nama atau kode customer…"
                  noOptionsMessage={({ inputValue }) =>
                    inputValue.trim().length < 2
                      ? 'Ketik minimal 2 huruf'
                      : 'Tidak ada customer dengan faktur outstanding'
                  }
                  loadingMessage={() => 'Mencari…'}
                  formatOptionLabel={(o, { context }) =>
                    context === 'menu' && o.customer ? (
                      <div className="dash-outlet-option">
                        <span>{o.label}</span>
                        <small>
                          {o.customer.cabangNama}, {count(o.customer.faktur)} faktur,{' '}
                          {rupiahShort(o.customer.sisa)}
                        </small>
                      </div>
                    ) : (
                      o.label
                    )
                  }
                  styles={selectStyles}
                />
              )}

              {draft.customer && (
                <div className="dash-outlet-form__invoices">
                  {invoiceStatus === 'loading' ? (
                    <div className="dash-loading">Memuat faktur outstanding…</div>
                  ) : draft.invoices.length === 0 ? (
                    <p className="dash-empty">Customer ini tidak punya faktur outstanding.</p>
                  ) : (
                    <>
                      <label className="sr-only" htmlFor="dash-outlet-faktur-search">
                        Cari nomor faktur
                      </label>
                      <Input
                        id="dash-outlet-faktur-search"
                        type="search"
                        className="dash-outlet-form__search"
                        value={draft.search}
                        onChange={(e) => setDraft((d) => ({ ...d, search: e.target.value }))}
                        placeholder={`Cari nomor faktur (${count(draft.invoices.length)} faktur)…`}
                        autoComplete="off"
                      />
                      {visibleInvoices.length === 0 ? (
                        <p className="dash-empty">
                          Tidak ada faktur dengan nomor “{draft.search.trim()}”.
                        </p>
                      ) : (
                        <div className="dash-table-wrap">
                          <table className="dash-table">
                            <thead>
                              <tr>
                                <th scope="col" className="dash-check">
                                  <input
                                    type="checkbox"
                                    className="size-4 cursor-pointer accent-primary"
                                    checked={allSelected}
                                    onChange={toggleAll}
                                    aria-label={
                                      term ? 'Pilih semua faktur yang tampil' : 'Pilih semua faktur'
                                    }
                                  />
                                </th>
                                <th scope="col">No. faktur</th>
                                <th scope="col">Jatuh tempo</th>
                                <th scope="col" className="num">
                                  Sisa
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {visibleInvoices.map((f) => (
                                <tr key={f.noFaktur}>
                                  <td className="dash-check">
                                    <input
                                      type="checkbox"
                                      className="size-4 cursor-pointer accent-primary"
                                      id={`faktur-${f.noFaktur}`}
                                      checked={draft.selected.includes(f.noFaktur)}
                                      onChange={() => toggle(f.noFaktur)}
                                    />
                                  </td>
                                  <td>
                                    <label htmlFor={`faktur-${f.noFaktur}`}>{f.noFaktur}</label>
                                  </td>
                                  <td>
                                    {f.tglJatuhTempo ? formatTanggal(f.tglJatuhTempo) : '–'}
                                    {f.hariLewat > 0 && (
                                      <small className={f.hariLewat > 90 ? 'is-critical' : ''}>
                                        {' '}
                                        ({hariLewatText(f.hariLewat)})
                                      </small>
                                    )}
                                  </td>
                                  <td className="num">
                                    {f.sisa > 0 ? (
                                      rupiahFull(f.sisa)
                                    ) : (
                                      <span className="dash-paid">Lunas</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}
                  <label className="dash-outlet-form__label" htmlFor="dash-outlet-catatan">
                    Catatan (opsional)
                  </label>
                  <Textarea
                    id="dash-outlet-catatan"
                    rows={2}
                    maxLength={500}
                    value={draft.catatan}
                    onChange={(e) => setDraft((d) => ({ ...d, catatan: e.target.value }))}
                    placeholder="Misalnya: retur belum selesai, sedang negosiasi pembayaran"
                  />
                  <div className="dash-outlet-form__actions">
                    <span>
                      {count(draft.selected.length)} faktur dipilih
                      {selectedSisa > 0 ? `, ${rupiahFull(selectedSisa)}` : ''}
                    </span>
                    <Button variant="ghost" onClick={() => setDraft(emptyDraft)}>
                      Batal
                    </Button>
                    <Button
                      variant="outline"
                      onClick={commitDraft}
                      disabled={invoiceStatus === 'loading' || draft.selected.length === 0}
                    >
                      Simpan ke daftar
                    </Button>
                  </div>
                </div>
              )}
            </section>

            <h3 className="dash-outlet-form__label">Daftar outlet ({count(rows.length)})</h3>
            {rows.length === 0 ? (
              <p className="dash-empty">Belum ada outlet di daftar.</p>
            ) : (
              <ul className="dash-outlet-list">
                {rows.map((r) => (
                  <li key={r.kodeLgn}>
                    <span className="dash-outlet__name">
                      <strong>{r.namaLgn}</strong>
                      <small>
                        {r.kodeLgn}
                        {r.cabangNama ? `, ${r.cabangNama}` : ''}, {count(r.faktur.length)} faktur
                        {r.catatan ? ` · ${r.catatan}` : ''}
                      </small>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => editRow(r)}
                      aria-label={`Ubah ${r.namaLgn}`}
                    >
                      Ubah
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => removeRow(r.kodeLgn)}
                      aria-label={`Hapus ${r.namaLgn}`}
                    >
                      Hapus
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save} disabled={status !== 'idle'}>
            {status === 'saving' && <Spinner data-icon="inline-start" />}
            Simpan daftar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
  const [showOutlets, setShowOutlets] = useState(false)
  // 10 by default, the same height as Pelanggan teratas beside it
  const [topProdukN, setTopProdukN] = useState(10)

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

  // Satoria group receivable (from the backend) as its own aging row, when there is any
  const satoria = ar?.grupSatoria?.total > 0 ? ar.grupSatoria : null
  const satoriaCodes = new Set(ar?.grupSatoria?.customers || [])

  // Problem outlets as an extra aging row; shown whenever the list has entries.
  // Satoria customers on the list already sit in the Satoria row, so they are left out here.
  const watchedOutlets = (data?.outletBermasalah?.outlets || []).filter(
    (o) => !satoria || !satoriaCodes.has(o.kodeLgn),
  )
  const watchlist = data?.outletBermasalah?.outlets?.length
    ? {
        outlets: watchedOutlets.length,
        faktur: watchedOutlets.reduce((s, o) => s + o.fakturOutstanding, 0),
        sisa: watchedOutlets.reduce((s, o) => s + o.sisa, 0),
      }
    : null

  // Satoria and watched invoices move out of their aging bucket into their own rows, so each
  // rupiah is counted once and the rows still add up to the total receivable.
  const agingRows = (() => {
    if (!ar) return []
    const rows = ar.aging.map((a) => ({ ...a }))
    if (satoria) satoria.aging.forEach((v, i) => (rows[i].value -= v))
    const bucketOf = (h) => (h <= 0 ? 0 : h <= 30 ? 1 : h <= 60 ? 2 : h <= 90 ? 3 : 4)
    watchedOutlets.forEach((o) =>
      o.faktur.forEach((f) => {
        if (f.sisa > 0) rows[bucketOf(f.hariLewat ?? 0)].value -= f.sisa
      }),
    )
    // Guard against rounding pushing a bucket a little below zero
    return rows.map((r) => ({ ...r, value: Math.max(r.value, 0) }))
  })()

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

  // An older backend sends no subdist figures
  const hasSubdist = p?.trend[0]?.subdist !== undefined

  // Produk terlaris and Pelanggan teratas share the last row. When the cards above that row are an
  // odd number, the last of them takes the full width.
  const showCabang = data?.scope.cabang.length !== 1
  const oddCards =
    [
      true,
      true,
      hasSubdist,
      data?.doarPerBulan,
      ar,
      data?.outletBermasalah,
      true,
      showCabang,
    ].filter(Boolean).length %
      2 ===
    1

  const scopeName = (() => {
    if (!data) return ''
    if (data.scope.cabang.length === 0) return 'Semua cabang'
    const found = cabangList.find((c) => c.kode === data.scope.cabang[0])
    return found?.nama || p?.perCabang[0]?.nama || `Cabang ${data.scope.cabang.join(', ')}`
  })()

  return (
    <div data-slot="page" className="dash" ref={rootRef}>
      <div className="dash-top">
        <div>
          <h1 className="dash-title">Ringkasan bisnis</h1>
          <p className="dash-subtitle">{user?.FullName ? `Halo, ${user.FullName}. ` : ''}</p>
        </div>
        <div className="dash-filters">
          <div className="dash-filter">
            <span id="dash-periode-label">Periode</span>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="w-full" aria-labelledby="dash-periode-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {months.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {canChooseCabang && (
        <CabangTabs value={cabang} options={cabangList} onChange={setCabang} controls="dash-body" />
      )}

      {error && (
        <div className="dash-error" role="alert">
          <span>{error}</span>
          <Button variant="link" size="sm" onClick={load}>
            Coba lagi
          </Button>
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
                    Target vs Pencapaian
                  </h2>
                  <p className="dash-panel__note">
                    {data
                      ? ` Data per ${formatPosisi(data.period.asOfDate, data.period.asOfTime)}`
                      : 'Memuat data…'}
                  </p>
                </div>
                {target.canEdit && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setShowTargets(true)}
                    aria-label="Atur target bulanan"
                    title="Atur target bulanan"
                  >
                    <Settings />
                  </Button>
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
              title={`Tren penjualan ${data.period.month.slice(0, 4)}`}
              note="Total penjualan per bulan, dipisah menurut tipe jual"
              parts={TIPE_JUAL_PARTS}
              trend={p.trend}
              isCurrentMonth={data.period.isCurrentMonth}
              asOfDate={data.period.asOfDate}
              tokens={tokens}
            />

            <SalesMix trend={p.trend} month={data.period.month} tokens={tokens} />

            {hasSubdist && (
              <SalesTrend
                title="Tren penjualan subdist dan non subdist"
                note="Total penjualan per bulan. Subdist = grup pelanggan FAS dan SDP."
                parts={SUBDIST_PARTS}
                trend={p.trend}
                isCurrentMonth={data.period.isCurrentMonth}
                asOfDate={data.period.asOfDate}
                tokens={tokens}
              />
            )}

            {data.doarPerBulan && (
              <DoarCard
                doar={data.doarPerBulan}
                month={data.period.month}
                isCurrentMonth={data.period.isCurrentMonth}
                asOfDate={data.period.asOfDate}
                tokens={tokens}
              />
            )}

            {ar && (
              <Panel
                title="Umur piutang"
                note={`Menurut hari lewat jatuh tempo, posisi ${formatPosisi(ar.asOf, data.period.asOfTime)}. ${count(ar.faktur)} faktur belum lunas.`}
              >
                <RankBars
                  rows={[
                    ...agingRows.map((a) => ({
                      key: a.bucket,
                      label:
                        a.bucket === '> 90 hari' && a.value > 0
                          ? `${a.bucket} (perlu ditagih)`
                          : a.bucket,
                      value: a.value,
                      after: shareOf(a.value, ar.total),
                      color: a.bucket === '> 90 hari' && a.value > 0 ? tokens.critical : undefined,
                    })),
                    ...(satoria
                      ? [
                          {
                            key: '__satoria',
                            label: 'Piutang Satoria Group',
                            value: satoria.total,
                            after: shareOf(satoria.total, ar.total),
                            detail: `${count(satoria.faktur)} faktur outstanding`,
                            color: tokens.group,
                          },
                        ]
                      : []),
                    ...(watchlist
                      ? [
                          {
                            key: '__pantauan',
                            label: 'Outlet dalam pantauan',
                            value: watchlist.sisa,
                            after: shareOf(watchlist.sisa, ar.total),
                            detail: `${count(watchlist.outlets)} outlet, ${count(watchlist.faktur)} faktur outstanding`,
                            color: tokens.series2,
                          },
                        ]
                      : []),
                  ]}
                  labelMax={28}
                  tokens={tokens}
                  caption={`Umur piutang, posisi ${formatPosisi(ar.asOf, data.period.asOfTime)}`}
                  afterHeader="Porsi dari piutang"
                />
                <p className="dash-foot">
                  Total lewat jatuh tempo {rupiahShort(overdueAll)} (
                  {ar.total > 0 ? pct((overdueAll / ar.total) * 100) : '0%'} dari piutang).
                  {(satoria || watchlist) &&
                    ` ${[satoria && 'Piutang Satoria Group', watchlist && 'faktur outlet dalam pantauan'].filter(Boolean).join(' dan ')} dipisahkan dari baris umurnya, jadi tidak terhitung dua kali. Total lewat jatuh tempo tetap termasuk piutang tersebut.`}
                </p>
              </Panel>
            )}

            {data.outletBermasalah && (
              <ProblemOutlets data={data.outletBermasalah} onEdit={() => setShowOutlets(true)} />
            )}

            <Panel
              title="Penjualan per grup pelanggan"
              note={monthLabel}
              className={!showCabang && oddCards ? 'dash-panel--wide' : ''}
            >
              {grupRows.length === 0 ? (
                <p className="dash-empty">Belum ada penjualan di periode ini.</p>
              ) : (
                <RankBars
                  rows={grupRows.map((g) => ({
                    key: g.key,
                    label: g.label,
                    value: g.value,
                    after: `${count(g.pelanggan)} plg`,
                  }))}
                  tokens={tokens}
                  caption={`Penjualan per grup pelanggan, ${monthLabel}`}
                  afterHeader="Jumlah pelanggan"
                />
              )}
            </Panel>

            {showCabang && (
              <CabangSales
                perCabang={p.perCabang}
                total={p.penjualan}
                monthLabel={monthLabel}
                tokens={tokens}
                className={oddCards ? 'dash-panel--wide' : ''}
              />
            )}

            <Panel
              title="Produk terlaris"
              note={`${topProdukN} teratas menurut nilai penjualan, ${monthLabel}`}
              action={
                p.topProduk.length > 5 && (
                  <PillTabs
                    items={TOP_N_OPTIONS}
                    value={topProdukN}
                    onChange={setTopProdukN}
                    label="Jumlah produk"
                    controls="dash-top-produk"
                    compact
                  />
                )
              }
            >
              {p.topProduk.length === 0 ? (
                <p className="dash-empty">Belum ada penjualan di periode ini.</p>
              ) : (
                <RankBars
                  id="dash-top-produk"
                  rows={p.topProduk.slice(0, topProdukN).map((r, i) => ({
                    key: r.kode,
                    label: `${i + 1}. ${r.nama}`,
                    value: r.penjualan,
                    after: shareOf(r.penjualan, p.penjualan),
                    detail: `Kode ${r.kode}`,
                  }))}
                  tokens={tokens}
                  caption={`Produk terlaris, ${monthLabel}`}
                  labelsAbove
                  afterHeader="Porsi dari total penjualan"
                />
              )}
            </Panel>

            <Panel
              title="Pelanggan teratas"
              note={`10 teratas menurut nilai penjualan, ${monthLabel}`}
            >
              {p.topPelanggan.length === 0 ? (
                <p className="dash-empty">Belum ada penjualan di periode ini.</p>
              ) : (
                <RankBars
                  rows={p.topPelanggan.map((r, i) => ({
                    key: `${r.kode}-${r.cabang}`,
                    label: `${i + 1}. ${r.nama}`,
                    value: r.penjualan,
                    after: shareOf(r.penjualan, p.penjualan),
                    detail: `Kode ${r.kode}${r.cabang ? `, ${r.cabang}` : ''}`,
                  }))}
                  tokens={tokens}
                  caption={`Pelanggan teratas, ${monthLabel}`}
                  labelsAbove
                  afterHeader="Porsi dari total penjualan"
                />
              )}
            </Panel>
          </div>

          <p className="dash-footnote">
            Nilai penjualan = harga jual × qty sebelum PPN, sama dengan Total Penjualan di Laporan
            PNL. {monthLabel}: Total Penjualan {rupiahFull(p.penjualan)} − retur{' '}
            {rupiahFull(p.retur)} − diskon distributor {rupiahFull(p.diskonDistributor)} = Penjualan
            Bersih {rupiahFull(p.penjualanBersih)}. Faktur klaim diskon (DSI) tidak ikut dihitung.
            {data.doarPerBulan &&
              ' DOAR DPP = DPP piutang yang belum lunas di akhir bulan ÷ Value HNA Laporan Penjualan × jumlah hari di bulan itu. DOAR NET+PPN = (DPP piutang + PPN 11%) ÷ (Value NET Laporan Penjualan + PPN 11%) × jumlah hari. DPP piutang = Pendapatan Usaha − diskon dari faktur yang belum lunas, sebesar bagian yang belum dibayar. Exclude = tanpa Satoria Group dan faktur outlet bermasalah, baik di piutang maupun penjualannya.'}
            {target &&
              ' Pencapaian sales = total penjualan − retur, sama dengan Laporan Penjualan. Pencapaian collection = pelunasan piutang di bulan ini termasuk SSP, tanpa pembayaran faktur klaim diskon (DSI).'}
          </p>
        </div>
      )}

      {data?.outletBermasalah?.canEdit && (
        <ProblemOutletSettings
          visible={showOutlets}
          onClose={() => setShowOutlets(false)}
          onSaved={() => {
            setShowOutlets(false)
            load()
          }}
        />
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

export default Dashboard
